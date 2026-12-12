import { campusSun } from './smokies-sky.js';

// Early and late turning broadleaf trees share a hillside in October. Each
// pair gives the sunward twigs of one tree a related second ink.
export const autumnCrowns = [
  ['#697a49', '#818e4c'], ['#869049', '#999747'],
  ['#ac9145', '#bf994b'], ['#aa673b', '#ba7842'],
  ['#71834e', '#839151'], ['#937345', '#a48048'],
  ['#b58146', '#c48d50'], ['#687e50', '#7c8c50']
];

// The left half of the atlas carries printed leaf shapes over an opaque crown.
// Four cutout sprays on the right break the silhouette without extra draw calls.
function leafAtlas(T) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=256;
  const c=canvas.getContext('2d');
  let seed=13873;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

  function leaf(x,y,length,width,angle,lobed) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(length,width);
    c.beginPath(); c.moveTo(0,0);
    if(lobed) {
      c.lineTo(.16,-.38); c.lineTo(.32,-.27); c.lineTo(.43,-.92);
      c.lineTo(.56,-.58); c.lineTo(.74,-.90); c.lineTo(.78,-.48);
      c.lineTo(1,-.32); c.lineTo(1.10,0); c.lineTo(.77,.31);
      c.lineTo(.71,.68); c.lineTo(.54,.45); c.lineTo(.46,.82);
      c.lineTo(.31,.31); c.lineTo(.20,.42);
    } else {
      c.quadraticCurveTo(.42,-1.04,.72,-.54); c.lineTo(1,0);
      c.quadraticCurveTo(.45,.98,0,0);
    }
    c.closePath(); c.fill(); c.restore();
  }
  function sprig(x,y,size,angle,lobed) {
    c.save(); c.translate(x,y); c.rotate(angle);
    c.lineWidth=size*.032; c.lineCap='round'; c.strokeStyle=c.fillStyle;
    c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(size*.68,size*.05,size,0); c.stroke();
    for(let pair=0;pair<3;pair++) {
      const f=.18+pair*.24, len=size*(.57-.055*pair);
      leaf(size*f,0,len,len*.27,-.72-pair*.08,lobed);
      leaf(size*(f+.08),0,len*.94,len*.29,.8+pair*.06,lobed);
    }
    leaf(size*.78,0,size*.48,size*.12,-.09,lobed); c.restore();
  }

  c.save(); c.beginPath(); c.rect(0,0,256,256); c.clip();
  c.fillStyle='#797979'; c.fillRect(0,0,256,256);
  for(let i=0;i<100;i++) {
    const x=random()*256,y=random()*256,size=10+random()*32,angle=random()*Math.PI*2;
    c.fillStyle=['#bababa','#949494','#616161','#474747','#cccccc'][i%5];
    for(const dx of [-256,0,256]) for(const dy of [-256,0,256]) {
      if(x+dx+size*1.4<0 || x+dx-size*1.4>256 || y+dy+size*1.4<0 || y+dy-size*1.4>256) continue;
      sprig(x+dx,y+dy,size,angle,i%3!==0);
    }
  }
  // A few gaps between the printed leaves let light through the outer foliage.
  c.globalCompositeOperation='destination-out'; c.fillStyle='#000';
  for(let i=0;i<155;i++){
    const x=random()*256,y=random()*256,l=6+random()*17;
    leaf(x,y,l,l*(.24+random()*.2),random()*6.28,false);
  }
  c.restore();
  for(let card=0;card<4;card++) {
    c.save(); c.translate(256+(card%2)*128,Math.floor(card/2)*128);
    c.beginPath(); c.rect(3,3,122,122); c.clip();
    for(let i=0;i<17;i++) {
      const a=i*2.4+card*.78,cs=Math.cos(a),sn=Math.sin(a);
      const l=16+random()*13,span=13+random()*14;
      c.fillStyle=['#a7a7a7','#888888','#727272','#a1a1a1','#bfbfbf'][i%5];
      sprig(64+span*cs,62+span*sn,l,a,card%2===0 || i%3===0);
    }
    c.fillStyle='#858585'; c.beginPath();
    for(let j=0;j<24;j++) {
      const a=j/24*Math.PI*2,r=24+random()*9;
      const x=64+r*Math.cos(a),y=62+r*Math.sin(a);
      if(j)c.lineTo(x,y); else c.moveTo(x,y);
    }
    c.closePath(); c.fill();
    for(let i=0;i<9;i++) {
      const a=i*2.4, r=6+random()*10;
      c.fillStyle=i%3?'#b6b6b6':'#686868';
      sprig(63+r*Math.cos(a),61+r*Math.sin(a),10+random()*12,a,card%2===0);
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.NoColorSpace;
  return map;
}

export function canopyMaterial(T) {
  const material=new T.MeshLambertMaterial({map:leafAtlas(T),emissive:0x12241c,alphaTest:.50,side:T.DoubleSide});
  material.name='Screen-printed canopy';
  const movement=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const breeze={value:new T.Vector2()};
  let lastFrame=-1;
  material.onBeforeRender=renderer=>{
    if(renderer.info.render.frame===lastFrame) return;
    lastFrame=renderer.info.render.frame;
    if(movement?.matches) breeze.value.set(0,0);
    else {
      const time=performance.now()*.0008;
      breeze.value.set(Math.sin(time),Math.cos(time));
    }
  };
  const linear=hex=>'vec3('+new T.Color(hex).toArray().map(n=>n.toFixed(5)).join(',')+')';
  material.onBeforeCompile=shader=>{
    shader.uniforms.canopyBreeze=breeze;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying float canopySun;\nattribute vec2 leafFlutter;\nuniform vec2 canopyBreeze;');
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.xz+=vec2(.010,.004)*dot(leafFlutter,canopyBreeze);');
    shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>',
      `#include <defaultnormal_vertex>
      canopySun=dot(normalize(transformedNormal),mat3(viewMatrix)*normalize(vec3(${campusSun.map(n=>n.toFixed(1)).join(',')})));`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying float canopySun;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      `vec4 leafPrint=texture2D(map,vMapUv);
       diffuseColor.a*=leafPrint.a;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nif(!gl_FrontFacing) normal=-normal;\n#endif');
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
       float face=canopySun*.86+(leafPrint.r-.43)*1.36;
       // A second impression of mid-tone leaves carries reflected skylight
       // through the shaded sides of large oaks.
       float fleck=smoothstep(.48,.76,leafPrint.r);
       face=max(face,-.44+fleck*.98);
       vec3 pigment=diffuseColor.rgb;
       vec3 dark=mix(${linear('#33594c')},pigment,.10);
       vec3 halfTone=mix(${linear('#4c7054')},pigment,.36);
       vec3 sunInk=mix(pigment,${linear('#dfbc65')},.46);
       vec3 ink=mix(dark,halfTone,smoothstep(-.31,-.255,face));
       ink=mix(ink,pigment,smoothstep(.22,.275,face));
       diffuseColor.rgb=mix(ink,sunInk,smoothstep(.70,.755,face));`);
  };
  material.customProgramCacheKey=()=>'engraved-leaves-3';
  return material;
}

// A stratum of lobes with a different outline and center on each level gives
// the spreading and upright trees a jagged outline before the cutouts are added.
export function crownGeometry(T,detailed,sprays=detailed?29:14) {
  const p=[],n=[],uv=[],flutter=[],indices=[];
  const sides=detailed?10:5;
  const levels=detailed?[[-.98,.12],[-.75,.54],[-.38,.88],[.10,.98],[.54,.83],[.83,.51],[.99,.13]]:
    [[-.98,.07],[-.30,.91],[.48,.82],[.97,.12]];
  function vertex(x,y,z,nx,ny,nz,u,v,fx=0,fy=0) {
    p.push(x,y,z); n.push(nx,ny,nz); uv.push(u,v); flutter.push(fx,fy);
  }
  for(let row=0;row<levels.length;row++) {
    const [y,r]=levels[row],az=(row%2)*.31+y*.16;
    for(let col=0;col<=sides;col++) {
      const q=col%sides,a=q/sides*Math.PI*2+az,ca=Math.cos(a),sa=Math.sin(a);
      const ripple=1+.13*Math.cos(a*3+y*2.7)+.08*Math.sin(a*5-y*2.3);
      const bx=ca*r*ripple*.91+.085*y, bz=sa*r*ripple*.96-.035*y;
      const by=y+.08*r*Math.sin(4*a+y);
      const len=Math.hypot(bx,by*.88,bz);
      vertex(bx*.62,by*.65,bz*.62,bx/len,by*.88/len,bz/len,(1+col/sides*253)/512,(1+(y+1)*126.5)/256);
      if(row && col) {
        const d=row*(sides+1)+col,a=d-sides-2,b=a+1,c=d-1;
        // A distant treetop only needs a single point at each pole.
        if(!sprays&&row===1) indices.push(0,c,d);
        else if(!sprays&&row===levels.length-1) indices.push(a,row*(sides+1),b);
        else indices.push(a,c,b,c,d,b);
      }
    }
  }
  // Close both ends. These small faces are visible when looking up from a path.
  if(sprays) for(const row of [0,levels.length-1]) {
    const start=row*(sides+1);
    for(let i=1;i<sides-1;i++) {
      if(row) indices.push(start,start+i+1,start+i);
      else indices.push(start,start+i,start+i+1);
    }
  }
  // Overlapping fixed planes follow the actual crown surface. Seen from below
  // or from a flyover, its perimeter consists of clusters of cut leaves.
  // At long range the small leaf cards disappear. Broaden the underlying
  // crown slightly so the treetop silhouette stays full across the swap.
  if (!sprays) for(let i=0;i<p.length;i++) p[i]*=1.18;
  const center=new T.Vector3(),east=new T.Vector3(),north=new T.Vector3(),corner=new T.Vector3();
  for(let i=0;i<sprays;i++) {
    const a=i*2.39996+.6,y=-.91+1.85*((i+.5)/sprays);
    const rr=Math.sqrt(1-y*y),cs=Math.cos(a),sn=Math.sin(a),rx=cs*rr,rz=sn*rr;
    const radial=.77+.075*Math.sin(i*4.19);
    center.set(rx*radial+.045*y,y*.81,rz*radial);
    east.set(-sn,0,cs);
    // Branch-tip leaflets fan out from their insertion in the crown. Alternate
    // the tilt so grazing views show foliage profiles and overlapping leaves.
    const tilt=.48+.19*Math.sin(i*2.81);
    north.set(-cs*y+rx*tilt,rr+y*tilt,-sn*y+rz*tilt).normalize();
    const spin=i*1.37, ca=Math.cos(spin),sa=Math.sin(spin);
    const w=(detailed?1.11:1.39)*(.9+.10*Math.cos(i*5)),h=w*(.86+.13*Math.sin(i));
    const card=i%4,cx=256+(card%2)*128,cy=Math.floor(card/2)*128;
    const start=p.length/3;
    for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]]) {
      const tx=(dx-.5)*w,ty=(.5-dy)*h;
      corner.copy(center).addScaledVector(east,tx*ca-ty*sa).addScaledVector(north,tx*sa+ty*ca);
      // Drape the perimeter into the clump. A flat tangent card used to read
      // as a detached slab when a pedestrian looked straight up through it.
      corner.multiplyScalar(.70+.30*(radial+.14)/corner.length());
      const len=corner.length();
      const flex=(.16+dx*.52+dy*.22);
      vertex(corner.x,corner.y,corner.z,corner.x/len,corner.y/len,corner.z/len,
        (cx+1+dx*126)/512,1-(cy+1+dy*126)/256,Math.cos(spin)*flex,Math.sin(spin)*flex);
    }
    const u=(cx+64)/512,v=1-(cy+64)/256;
    vertex(center.x*1.09,center.y*1.09,center.z*1.09,rx,y,rz,u,v,Math.cos(spin)*.38,Math.sin(spin)*.38);
    indices.push(start,start+1,start+4,start+1,start+3,start+4,start+3,start+2,start+4,start+2,start,start+4);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('leafFlutter',new T.Float32BufferAttribute(flutter,2));
  g.setIndex(indices);
  return g;
}

// All woody segments share a tapered open tube. Overlapping lengths hide the
// joins, and the larger first segment flares into the displayed ground.
export function renderTreeWood(T,scene,segments) {
  const c=document.createElement('canvas'); c.width=128;c.height=256;
  const ctx=c.getContext('2d');ctx.fillStyle='#eee8dd';ctx.fillRect(0,0,128,256);
  for(let i=0;i<38;i++) {
    const x=(i*41.7)%128,y=(i*57.1)%256,len=13+(i*11.7)%71,w=1+(i*1.3)%3;
    ctx.fillStyle=i%3?'#b3a68f':'#fff8e4';
    for(const dy of [-256,0]){
      ctx.beginPath();ctx.moveTo(x,y+dy);ctx.lineTo(x+w*.6,y+dy+len*.16);
      ctx.lineTo(x+w*1.2,y+dy+len*.28);ctx.lineTo(x+w*.45,y+dy+len*.72);
      ctx.lineTo(x+.4,y+dy+len);ctx.lineTo(x-w*.37,y+dy+len*.57);ctx.closePath();ctx.fill();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  const mat=new T.MeshLambertMaterial({map}),geometry=new T.CylinderGeometry(.73,1,1,7,1,true);
  const tiles=new Map();
  for(const segment of segments){
    const a=segment[0],key=Math.floor(a[0]/225)+'/'+Math.floor(a[2]/225);
    if(!tiles.has(key))tiles.set(key,[]);
    tiles.get(key).push(segment);
  }
  const up=new T.Vector3(0,1,0),origin=new T.Vector3(),end=new T.Vector3(),direction=new T.Vector3();
  const shape=new T.Object3D(),tint=new T.Color();
  for(const tile of tiles.values()){
    // The camera recognizes the unnamed trunk cylinders, including on steep banks.
    const mesh=new T.InstancedMesh(geometry,mat,tile.length);
    mesh.userData.treeWood=true;
    tile.forEach(([a,b,width,color],i)=>{
      origin.fromArray(a);end.fromArray(b);direction.subVectors(end,origin);
      shape.position.copy(origin).lerp(end,.5);shape.scale.set(width,direction.length()+width*.26,width);
      shape.quaternion.setFromUnitVectors(up,direction.normalize());shape.updateMatrix();
      mesh.setMatrixAt(i,shape.matrix);mesh.setColorAt(i,tint.set(color));
    });
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
  }
}
