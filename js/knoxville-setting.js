// The real Knoxville skyline and the river's next bend are visible over the tiers.
// This mesh starts at the play area's surveyed boundary.
import {mapBounds} from './aerial.js';
import {trailPosition} from './quarry-connection.js';
import {addHenleyBridge,isHenleyBridgeLine} from './henley-bridge.js';
import {skyline,groves,riverReach,riverBridges,cityStreets} from './knoxville-survey.js';
import {regionalHalfSize as half,regionalGroundHeight as height,regionalRidgeMaterial as ridgeInks} from './knoxville-ridges.js';
export function addKnoxvilleSetting(T,scene,edgeHeight,riverMat){
  const {minX,maxX,minZ,maxZ}=mapBounds;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function grade(x,z){
    const cx=clamp(x,minX,maxX-.01),cz=clamp(z,minZ,maxZ-.01),d=Math.hypot(cx-x,cz-z),w=clamp(d/90,0,1);
    return w>=1?height(x,z):w*height(x,z)+(1-w)*(edgeHeight(cx,cz)??height(x,z));
  }
  function stations(min,max){
    const list=new Set([min,max]);for(let v=-half;v<=half;v+=40)if(Math.abs(v)<=2000||v%80===0)list.add(v);
    return [...list].sort((a,b)=>a-b);
  }
  const xs=stations(minX,maxX),zs=stations(minZ,maxZ),v=[],uv=[],idx=[];
  for(const z of zs)for(const x of xs){v.push(x,grade(x,z),z);uv.push((x+half)/(2*half),1-(z+half)/(2*half));}
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
    if(xs[i]>=minX&&xs[i]<maxX&&zs[j]>=minZ&&zs[j]<maxZ)continue;
    const a=j*xs.length+i,b=a+xs.length;idx.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const map=new T.TextureLoader().load('./assets/knoxville-distance.jpg');map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const ground=new T.Mesh(g,ridgeInks(T,map));ground.name='Regional ridges beyond campus';scene.add(ground);
  for(const polygon of riverReach){
    const rings=[polygon.ring,...polygon.holes].map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
    const tris=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),water=new T.BufferGeometry();
    water.setAttribute('position',new T.Float32BufferAttribute(rings.flat().flatMap(p=>[p.x,6.82,p.y]),3));water.setIndex(tris.flatMap(([a,b,c])=>[a,c,b]));water.computeVertexNormals();
    const mesh=new T.Mesh(water,riverMat);mesh.name='Tennessee River beyond campus';scene.add(mesh);
  }
  // Locate the same triangle used by the regional terrain so road skirts and
  // small roofs stay anchored where the sampled terrain meets the campus edge.
  function interval(stations,value){
    let low=0,high=stations.length-1;
    while(high-low>1){const mid=(low+high)>>1;if(stations[mid]<=value)low=mid;else high=mid;}
    return low;
  }
  function surfaceY(x,z){
    const i=interval(xs,x),j=interval(zs,z),s=xs.length,k=(j*s+i)*3+1,dr=s*3;
    const a=(x-xs[i])/(xs[i+1]-xs[i]),b=(z-zs[j])/(zs[j+1]-zs[j]);
    return a+b<=1?v[k]+a*(v[k+3]-v[k])+b*(v[k+dr]-v[k]):
      v[k+dr+3]+(1-a)*(v[k+dr]-v[k+dr+3])+(1-b)*(v[k+3]-v[k+dr+3]);
  }
  // Keep the far side of town out of the draw list when the player is on foot.
  const districts=new Map(),ink=new Map();
  const tileKey=(x,z)=>Math.floor(x/820)+','+Math.floor(z/820);
  function triangle(a,b,c,tint){
    let rgb=ink.get(tint);if(!rgb){rgb=new T.Color(tint);ink.set(tint,rgb);}const key=tileKey(a[0],a[2]);let tile=districts.get(key);
    if(!tile){tile={walls:[],colors:[]};districts.set(key,tile);}
    tile.walls.push(...a,...b,...c);for(let i=0;i<3;i++)tile.colors.push(rgb.r,rgb.g,rgb.b);
  }
  // The grid, highway approaches, and service aisles are clipped to the outside
  // of the playable survey. Distant asphalt stays defined in an aerial view.
  for(const [width,line] of cityStreets){
    const center=[];
    for(let k=1;k<line.length;k++){
      const [a,b]=[line[k-1],line[k]],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(length<.2)continue;
      const n=Math.max(1,Math.ceil(length/12));
      for(let j=0;j<n;j++)center.push([a[0]+dx*j/n,a[1]+dz*j/n]);
    }
    if(!center.length)continue;
    center.push(line.at(-1));let previous;
    for(let i=0;i<center.length;i++){
      const [x,z]=center[i],a=center[Math.max(0,i-1)],b=center[Math.min(center.length-1,i+1)];
      const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
      const edge=side=>{const xx=x-side*dz/length,zz=z+side*dx/length;return [xx,surfaceY(xx,zz)+.19,zz];};
      const stations=[-width*.55,-width*.48,width*.48,width*.55].map(edge);
      if(previous)for(let k=0;k<3;k++){
        const tint=k===1?width>7?'#676962':'#73756e':'#9c9d8e';
        triangle(previous[k],stations[k],stations[k+1],tint);triangle(previous[k],stations[k+1],previous[k+1],tint);
      }
      previous=stations;
    }
  }
  let sphere;
  skyline.forEach(([name,h,ring,style],index)=>{
    const n=ring.length,cx=ring.reduce((s,p)=>s+p[0]/n,0),cz=ring.reduce((s,p)=>s+p[1]/n,0),floor=surfaceY(cx,cz),top=floor+h;
    if(name==='Sunsphere'){sphere=[cx,floor,cz];return;}
    const house=style==='h';
    const facade=house?['#b3a381','#a08664','#acc0ac','#c1aa78','#9a9072'][index%5]:h>35?['#70918f','#c1ac80','#936b56','#b4936e'][index%4]:['#aa8970','#90796b','#b5a481','#a49173','#a86d4f'][index%5];
    function wall(a,b,y0,y1,col){
      const p=[a[0],y0,a[1]],q=[b[0],y0,b[1]],r=[b[0],y1,b[1]],s=[a[0],y1,a[1]];
      triangle(p,q,r,col);triangle(p,r,s,col);
    }
    for(let i=0;i<n;i++){
      const a=ring[i],b=ring[(i+1)%n];let y=Math.min(floor-2,surfaceY(...a)-.75,surfaceY(...b)-.75);
      if(h>30)for(let story=floor+3.5;story<top-2.5;story+=3.6){wall(a,b,y,story,facade);wall(a,b,story,story+1.35,'#677978');y=story+1.35;}
      wall(a,b,y,top,facade);
      if(h>9&&h<30&&Math.hypot(b[0]-a[0],b[1]-a[1])>12){
        const left=[a[0]*.9+b[0]*.1,a[1]*.9+b[1]*.1],right=[a[0]*.1+b[0]*.9,a[1]*.1+b[1]*.9];
        // Tiny outward offset avoids coplanar windows on the long warehouse fronts.
        const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
        const side=(dx*(cz-a[1])-dz*(cx-a[0]))<0?1:-1;
        for(const pt of [left,right]){pt[0]-=side*.06*dz/l;pt[1]+=side*.06*dx/l;}
        for(let yy=floor+3.1;yy<top-1.7;yy+=4.0)wall(left,right,yy,yy+1.35,'#74807b');
      }
    }
    if(house){
      // A low pitched roof follows each house's longest footprint edge.
      let edge=0,span=0;
      for(let j=0;j<n;j++){const a=ring[j],b=ring[(j+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(l>span){edge=j;span=l;}}
      const a=ring[edge],b=ring[(edge+1)%n],dx=(b[0]-a[0])/span,dz=(b[1]-a[1])/span;
      const along=ring.map(p=>(p[0]-cx)*dx+(p[1]-cz)*dz),halfWidth=Math.max(...ring.map(p=>Math.abs((p[0]-cx)*dz-(p[1]-cz)*dx)));
      const ridge=t=>[cx+t*dx,top+Math.min(3.2,halfWidth*.53),cz+t*dz],lo=Math.min(...along)+1.2,hi=Math.max(...along)-1.2;
      const tint=['#747269','#70695d','#70736f','#81796d'][index%4];
      for(let j=0;j<n;j++){
        const k=(j+1)%n,A=[...ring[j]],B=[...ring[k]],r1=ridge(clamp(along[j],lo,hi)),r2=ridge(clamp(along[k],lo,hi));
        const pa=[A[0],top,A[1]],pb=[B[0],top,B[1]];
        triangle(pa,pb,r2,tint);triangle(pa,r2,r1,tint);
      }
      return;
    }
    const points=ring.map(([x,z])=>new T.Vector2(x,z));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(points,[]))triangle([ring[a][0],top,ring[a][1]],[ring[c][0],top,ring[c][1]],[ring[b][0],top,ring[b][1]],h>40?'#a5a497':['#99988e','#99968d','#8c918d','#a4a297'][index%4]);
  });
  const cubes=[],joint=new T.Object3D();
  function girder(a,b,w,depth,col){
    const direction=new T.Vector3().subVectors(b,a);
    const along=direction.clone().normalize(),across=new T.Vector3(along.z,0,-along.x);
    if(across.lengthSq()<.0001)across.set(1,0,0);else across.normalize();
    joint.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,along,across.clone().cross(along)));
    joint.position.lerpVectors(a,b,.5);joint.scale.set(w,direction.length(),depth);joint.updateMatrix();cubes.push([joint.matrix.clone(),col]);
  }
  if(sphere){
    const [x,y,z]=sphere;
    for(let k=0;k<8;k++){
      const point=(i,h,r)=>new T.Vector3(x+r*Math.cos(i*Math.PI/4),y+h,z+r*Math.sin(i*Math.PI/4));
      girder(point(k,0,6.9),point(k,60,3.9),.85,.85,'#527c77');
      for(let j=0;j<6;j++)girder(point(k,1+j*9.3,6.8-j*.47),point(k+1,10.3+j*9.3,6.3-j*.47),.37,.37,'#72968b');
    }
    const orb=new T.Mesh(new T.SphereGeometry(11.4,24,14),new T.MeshStandardMaterial({color:'#cf9741',roughness:.33,metalness:.29,flatShading:true}));orb.position.set(x,y+69.6,z);orb.name='Knoxville Sunsphere';scene.add(orb);
  }
  for(const [name,line] of riverBridges){
    if(isHenleyBridgeLine(line))continue;
    const deckY=27.8,width=5.5;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],start=new T.Vector3(a[0],deckY,a[1]),end=new T.Vector3(b[0],deckY,b[1]);girder(start,end,width,1.50,'#98958b');
      const len=start.distanceTo(end),n=Math.max(1,Math.ceil(len/39));for(let j=0;j<n;j++){
        const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
        girder(new T.Vector3(x,5.5,z),new T.Vector3(x,deckY,z),2.8,3.5,'#a2947d');
      }
    }
  }
  addHenleyBridge(T,scene,surfaceY);
  const architecture=new T.Group();architecture.name='Downtown Knoxville';scene.add(architecture);
  const townMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const {walls,colors} of districts.values()){
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(walls,3));
    geom.setAttribute('color',new T.Uint8BufferAttribute(colors.map(v=>Math.round(v*255)),3,true));geom.computeVertexNormals();geom.computeBoundingSphere();
    architecture.add(new T.Mesh(geom,townMaterial));
  }
  const structures=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),cubes.length);
  cubes.forEach(([m,c],i)=>{structures.setMatrixAt(i,m);structures.setColorAt(i,new T.Color(c));});structures.computeBoundingSphere();scene.add(structures);
  const treesByTile=new Map(),roadside=[];
  groves.forEach(([x,z],i)=>{
    let nearRoad=false;
    if(x>-250&&x<1260&&z>-130&&z<2200){
      const distance=trailPosition(x,z).distance;
      if(distance<10) return;
      nearRoad=distance<45;
      if(nearRoad)roadside.push([x,z,i]);
    }
    const key=tileKey(x,z);if(!treesByTile.has(key))treesByTile.set(key,[]);
    treesByTile.get(key).push([x,z,i,nearRoad]);
  });
  const crown=new T.IcosahedronGeometry(1,0),leaves=new T.MeshLambertMaterial();
  const forest=new T.Group();forest.name='Wooded ridges beyond the river';scene.add(forest);
  for(const tile of treesByTile.values()){
    const trees=new T.InstancedMesh(crown,leaves,tile.length);
    tile.forEach(([x,z,i,nearRoad],j)=>{
      const a=(i*37%251)/251,r=nearRoad?3.4+a*2.1:5.2+a*5;
      joint.position.set(x,surfaceY(x,z)+(nearRoad?3.8+r*.63:r*.66),z);joint.scale.set(r,r*(.8+.23*a),r*.92);
      joint.rotation.set(.12,a*5,.14);joint.updateMatrix();trees.setMatrixAt(j,joint.matrix);
      trees.setColorAt(j,new T.Color(['#526c58','#80784f','#6e804e','#9c804c','#537060'][i%5]));
    });
    trees.computeBoundingSphere();forest.add(trees);
  }
  if(roadside.length){
    const trunks=new T.InstancedMesh(new T.CylinderGeometry(.18,.31,1,6),new T.MeshLambertMaterial({color:'#6a513d'}),roadside.length);
    roadside.forEach(([x,z],i)=>{
      joint.rotation.set(0,i,0);joint.position.set(x,surfaceY(x,z)+2.65,z);joint.scale.set(1,5.5,1);
      joint.updateMatrix();trunks.setMatrixAt(i,joint.matrix);
    });
    trunks.computeBoundingSphere();forest.add(trunks);
  }
  return surfaceY;
}
