// Flat turf reads well at a distance. At walking height, rooted blades supply
// overlapping silhouettes and a soft, irregular edge against the paving.
import { groundHeight } from './elevation.js';

const tileSize=4;
const updateDistance=.95;
const closeCut={ name:'Close-cut grass', rows:19, groups:3, blades:4, spread:.069, startFade:4.8, endFade:8.1 };
const longerCut={ wide:true, name:'Lawn blade tips', rows:7, groups:6, blades:3, spread:.205, startFade:9.0, endFade:16.0 };
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));

function randomGenerator(x,z) {
  let state=(Math.imul(x+761,73856093)^Math.imul(z-253,19349663))>>>0;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}

function bladeGeometry(T,layer) {
  const positions=[],normals=[],colors=[],indices=[];
  const random=randomGenerator(layer.rows,17);
  const root=new T.Color('#435735'),leaf=new T.Color('#58753a'),tip=new T.Color('#718846');
  const dry=new T.Color('#929256'),color=new T.Color();
  const wide=layer.wide;
  for(let tuft=0;tuft<layer.groups;tuft++){
    const angle=(tuft+.8*random())*2.4,r=layer.spread*Math.sqrt((tuft+.5)/layer.groups);
    const cx=r*Math.cos(angle),cz=r*Math.sin(angle);
    for(let i=0;i<layer.blades;i++){
      const azimuth=(i+.72*random())*6.283/layer.blades+angle;
      const dx=Math.cos(azimuth),dz=Math.sin(azimuth),rx=-dz,rz=dx;
      const x=cx+(random()-.5)*.021,z=cz+(random()-.5)*.021;
      const length=wide?.041+random()*.036:.030+random()*.043;
      const width=(wide?.0052:.0036)+random()*.0027; // half-width
      const bend=length*(.31+random()*.66),twist=(random()-.5)*.35;
      const shade=.83+random()*.30,straw=random()<.08?random()*.52:0;
      const start=positions.length/3;
      function vertex(side,t,edge,palette){
        const lean=bend*t*t,sideways=side*width*edge;
        positions.push(x+dx*lean+rx*sideways+dx*sideways*twist*t,length*t,
          z+dz*lean+rz*sideways+dz*sideways*twist*t);
        // The blades transmit light on both faces. Orient the shading toward
        // the sky, with a small facet along the fold of the leaf.
        const tilt=.19+.09*side;
        normals.push(dx*tilt,1,dz*tilt);
        color.copy(palette).lerp(dry,straw*t).multiplyScalar(shade);
        colors.push(color.r,color.g,color.b);
      }
      vertex(-1,0,.48,root);vertex(1,0,.48,root);
      vertex(-1,.60,.92,leaf);vertex(1,.60,.92,leaf);
      // A slightly asymmetric point gives the bent ribbon a readable profile.
      vertex(.25,1,.22,tip);
      indices.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4);
    }
  }
  const geometry=new T.InstancedBufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  return geometry;
}

function bladeLayer(T,scene,layer) {
  const geometry=bladeGeometry(T,layer);
  // At most these many stratified cells can intersect the active square,
  // including the safety margin between camera updates.
  const cells=Math.ceil((layer.endFade+updateDistance+1)*2/tileSize)+2;
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array((cells*layer.rows)**2*8),8,1);
  buffer.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('tuftRoot',new T.InterleavedBufferAttribute(buffer,4,0));
  geometry.setAttribute('tuftForm',new T.InterleavedBufferAttribute(buffer,4,4));
  geometry.instanceCount=0;
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute vec4 tuftRoot;\nattribute vec4 tuftForm;');
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      vec2 turn=vec2(cos(tuftRoot.w),sin(tuftRoot.w));
      mat2 swivel=mat2(turn.x,turn.y,-turn.y,turn.x);
      objectNormal.xz=swivel*normal.xz-tuftForm.zw;
      objectNormal=normalize(objectNormal);
    `);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 offset=swivel*position.xz*tuftForm.x;
      float distanceFromEye=distance(cameraPosition,tuftRoot.xyz);
      float emergence=1.0-smoothstep(${layer.startFade.toFixed(2)},${layer.endFade.toFixed(2)},distanceFromEye);
      transformed.xz=tuftRoot.xz+offset;
      transformed.y=tuftRoot.y+dot(offset,tuftForm.zw)+position.y*tuftForm.y*emergence-.004;
    `);
    // Three's standard double-sided lighting inverts the normal on the reverse
    // of a ribbon. Keep the same sky-facing leaf normal on its two thin faces.
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      if(!gl_FrontFacing)normal=-normal;
    `);
  };
  material.customProgramCacheKey=()=>layer.name;
  const mesh=new T.Mesh(geometry,material);
  mesh.name=layer.name;mesh.frustumCulled=false;mesh.visible=false;mesh.receiveShadow=true;
  scene.add(mesh);
  return {layer,geometry,buffer,mesh};
}

function makeTile(sample,ix,iz,layer) {
  const rows=layer.rows,step=tileSize/rows,x0=ix*tileSize,z0=iz*tileSize;
  // Lattice samples supply the tangent plane of each clump, even when a lush
  // bank happens to cross a terrain triangle boundary.
  const divisions=5,stride=divisions+1,spacing=tileSize/divisions;
  const heights=new Float32Array(stride*stride);
  for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
    heights[j*stride+i]=sample(x0+i*spacing,z0+j*spacing)??NaN;
  }
  const tuples=[],random=randomGenerator(ix*31+rows,iz);
  for(let j=0;j<rows;j++)for(let i=0;i<rows;i++){
    const u=(i+.08+.84*random())*step,v=(j+.08+.84*random())*step;
    const x=x0+u,z=z0+v,rotation=random()*6.283,size=.78+random()*.41;
    const localHeight=.76+random()*.48;
    const y=sample(x,z);
    if(!Number.isFinite(y))continue;
    const k=Math.floor(u/spacing)+Math.floor(v/spacing)*stride;
    const a=heights[k],b=heights[k+1],c=heights[k+stride],d=heights[k+stride+1];
    const fractionX=(u%spacing)/spacing,fractionZ=(v%spacing)/spacing;
    let dx=((b-a)*(1-fractionZ)+(d-c)*fractionZ)/spacing;
    let dz=((c-a)*(1-fractionX)+(d-b)*fractionX)/spacing;
    // At a wall, curb or planted border the neighboring square may be on a
    // different level. Only accept clumps whose feet are still in this lawn.
    if(!Number.isFinite(dx+dz)||Math.abs(dx)+Math.abs(dz)>1.65){
      const reach=layer.spread*size;
      const left=sample(x-reach,z),right=sample(x+reach,z),near=sample(x,z-reach),far=sample(x,z+reach);
      if(![left,right,near,far].every(h=>Number.isFinite(h)&&Math.abs(h-y)<reach*1.1+.015))continue;
      dx=(right-left)/(2*reach);dz=(far-near)/(2*reach);
    }
    tuples.push(x,y,z,rotation,size,localHeight,clamp(dx,-1,1),clamp(dz,-1,1));
  }
  return new Float32Array(tuples);
}

// sampleLawn returns a finite rendered height only inside grass. It includes
// the constructed terraces and excludes paths, planting beds and tree wells.
export function addLawnBlades(T,scene,sampleLawn,mobile=false) {
  // Reduce clump density on phones without changing the underlying lawn,
  // fade distances, or the sampling used by foot and tire physics.
  const layers=(mobile ? [{...closeCut,rows:14},{...longerCut,rows:5}] : [closeCut,longerCut])
    .map(layer=>bladeLayer(T,scene,layer));
  const tiles=new Map();
  let lastX=Infinity,lastZ=Infinity,lastEye=Infinity;
  function update(x,z,eyeY=groundHeight(x,z)+1.72) {
    if(eyeY-groundHeight(x,z)>25){
      for(const {mesh} of layers)mesh.visible=false;
      lastEye=Infinity;return;
    }
    if(Math.hypot(x-lastX,z-lastZ)<updateDistance&&Math.abs(eyeY-lastEye)<.8)return;
    lastX=x;lastZ=z;lastEye=eyeY;
    for(const {layer,geometry,buffer,mesh} of layers){
      const reach=layer.endFade+updateDistance+.8;
      const minX=Math.floor((x-reach)/tileSize),maxX=Math.floor((x+reach)/tileSize);
      const minZ=Math.floor((z-reach)/tileSize),maxZ=Math.floor((z+reach)/tileSize);
      let written=0;
      for(let tz=minZ;tz<=maxZ;tz++)for(let tx=minX;tx<=maxX;tx++){
        const cx=clamp(x,tx*tileSize,(tx+1)*tileSize),cz=clamp(z,tz*tileSize,(tz+1)*tileSize);
        if((cx-x)**2+(cz-z)**2>reach*reach)continue;
        const key=tx+','+tz+','+layer.rows;
        let entry=tiles.get(key);
        if(!entry){entry={tx,tz,tuples:makeTile(sampleLawn,tx,tz,layer)};tiles.set(key,entry);}
        const tuples=entry.tuples;
        for(let i=0;i<tuples.length;i+=8){
          if((tuples[i]-x)**2+(tuples[i+1]-eyeY)**2+(tuples[i+2]-z)**2>reach*reach)continue;
          for(let n=0;n<8;n++)buffer.array[written++]=tuples[i+n];
        }
      }
      geometry.instanceCount=written/8;
      mesh.visible=written>0;
      if(written){buffer.clearUpdateRanges();buffer.addUpdateRange(0,written);buffer.needsUpdate=true;}
    }
    // Walking back a few metres reuses the identical instances. Fast travel
    // drops distant tiles, so a long campus visit has bounded memory use.
    if(tiles.size>240){
      for(const [key,t] of tiles)if(Math.abs((t.tx+.5)*tileSize-x)>22||Math.abs((t.tz+.5)*tileSize-z)>22)tiles.delete(key);
    }
  }
  return {update};
}
