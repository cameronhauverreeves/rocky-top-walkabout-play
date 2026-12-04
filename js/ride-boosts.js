import {campusWays} from './campus-ways.js';
import {makePath,along} from './campus-surfaces.js';
import {neylandApproach} from './neyland-walk.js';

// Place the prints on the same surveyed centerlines used to pave the game.
// Positive offsets are on the right in east/south map coordinates.
const way=id=>makePath(campusWays.find(path=>path.id===id));
function strip(id,name,path,station,offset,halfWidth){
  const p=along(path,station);
  return {id,name,station,x:p.x+offset*p.nx,z:p.z+offset*p.nz,ux:p.nz,uz:-p.nx,halfWidth};
}
const track=way('w1474042886'),pedWalk=makePath({points:neylandApproach});
export const rideBoostPads=[
  ...[57,126,192,257].map((station,i)=>strip('andy-'+(i+1),'Andy Holt cycle track',track,station,0,1.26)),
  strip('hodges','Pedestrian Walkway',pedWalk,24,0,1.32),
  strip('bridge','Student Union bridge',way('w300521400'),65,1.65,1.24),
  strip('peyton','Peyton Manning Pass',way('w19544372'),52,-1.55,1.14),
  strip('fulmer','Phillip Fulmer Way',way('w1311492331'),44,1.5,1.12),
  strip('circle','Circle Park Drive',way('w19531914'),46,1.45,1.06),
  strip('volunteer','Volunteer Boulevard',way('w464623968'),59,1.55,1.12),
  strip('robinson','20th Street at Robinson Hall',way('w19546568'),162,-1.4,1.14),
  strip('melrose','Melrose Avenue sidewalk',way('w1353386151'),32,0,.86),
  strip('hill','Circle Drive on the Hill',way('w19543664'),210,1.40,1.13),
  strip('summitt','Pat Head Summitt Street',way('w19542360'),139,1.4,1.12),
  strip('fraternity','Fraternity Park Drive',way('w19527323'),153,-1.42,1.12),
  strip('greenway','Third Creek Greenway',way('w1256948446.1'),110,0,1.14),
  strip('gate21','Gate 21 plaza approach',pedWalk,353,0,1.22),
  strip('loudoun','Lake Loudoun Boulevard',way('w1028729953'),32,2.7,1.2),
];

const halfLength=2.05;
export function boostCrossings(pads,heightAt){
  let latched;
  const heights=pads.map(p=>heightAt(p.x,p.z));
  function crossing(ax,az,bx,bz,y){
    const dx=bx-ax,dz=bz-az,step=Math.hypot(dx,dz);
    if(!step||step>5)return;
    // The repeat pass starts outside the painted strip. Resting on it, jittering
    // across the seam or switching vehicles there cannot stack another impulse.
    if(latched&&Math.hypot(ax-latched.x,az-latched.z)>halfLength+2.2)latched=null;
    for(let i=0;i<pads.length;i++){
      const p=pads[i],rx=ax-p.x,rz=az-p.z;
      if(p===latched||Math.abs(rx)>step+halfLength||Math.abs(rz)>step+halfLength||Math.abs(heights[i]-y)>.70)continue;
      const forward=dx*p.ux+dz*p.uz;
      if(Math.abs(forward)<step*.5)continue;
      const at=-(rx*p.ux+rz*p.uz)/forward;
      if(at<=0||at>1||Math.abs((rz+at*dz)*p.ux-(rx+at*dx)*p.uz)>p.halfWidth)continue;
      latched=p;
      return p;
    }
  }
  return {crossing};
}

// A two-ended orange and cream screen print with a checker border. Keep all
// strips in one draw call. A shader lights successive chevrons without uploading textures.
function boostPrint(T){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=512;
  const ctx=canvas.getContext('2d');
  function shape(points,color){
    ctx.fillStyle=color;ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.fill();
  }
  shape([[28,3],[228,3],[251,27],[251,485],[228,509],[28,509],[5,485],[5,27]],'#233e39');
  shape([[29,11],[227,11],[242,28],[242,484],[227,501],[29,501],[14,484],[14,28]],'#e97420');
  for(const flip of [false,true]){
    ctx.save();if(flip){ctx.translate(256,512);ctx.rotate(Math.PI);}
    for(let j=0;j<2;j++)for(let i=0;i<10;i++){
      ctx.fillStyle=(i+j)%2?'#263e38':'#fff0bf';ctx.fillRect(28+i*20,16+j*14,20,14);
    }
    for(const y of [64,121]){
      shape([[32,y+51],[128,y],[224,y+51],[224,y+80],[128,y+30],[32,y+80]],'#fff0bf');
    }
    ctx.restore();
  }
  shape([[148,196],[88,266],[124,266],[109,319],[173,237],[136,237]],'#273b35');
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

export function addRideBoosts(T,scene,campus){
  const positions=[],uv=[],indices=[];
  for(const pad of rideBoostPads){
    const first=positions.length/3,y=campus.surfaceHeight(pad.x,pad.z);
    // Conform each small quad to the actual walkable slope (or bridge deck).
    for(let row=0;row<=8;row++)for(let col=0;col<=4;col++){
      const d=(row/4-1)*halfLength,w=(col/2-1)*pad.halfWidth;
      const x=pad.x+d*pad.ux-w*pad.uz,z=pad.z+d*pad.uz+w*pad.ux;
      positions.push(x,campus.surfaceHeight(x,z,y)+.036,z);uv.push(col/4,row/8);
      const a=first+row*5+col;
      if(row<8&&col<4)indices.push(a,a+1,a+5,a+1,a+6,a+5);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  const material=new T.MeshBasicMaterial({map:boostPrint(T),alphaTest:.5,toneMapped:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const phase={value:0}, moving={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.boostPhase=phase;
    shader.uniforms.movingInk=moving;
    shader.fragmentShader='uniform float boostPhase; uniform float movingInk;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>', `#include <map_fragment>
      float station=abs(vMapUv.y-.5)*2.0;
      float crest=1.0-smoothstep(.02,.30,abs(fract(station+boostPhase)-.5));
      float lane=smoothstep(.18,.26,station)*(1.-smoothstep(.81,.86,station));
      float arrows=smoothstep(.4,.75,diffuseColor.g)*lane;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.77,.29),arrows*.72*(1.-crest)*movingInk);
      diffuseColor.rgb+=vec3(.27,.19,.075)*crest*lane*movingInk;`);
  };
  const mesh=new T.Mesh(geometry,material);mesh.name='Volunteer boost strips';scene.add(mesh);
  const detector=boostCrossings(rideBoostPads,campus.surfaceHeight);
  return {crossing:detector.crossing,animate(time,reducedMotion){
    phase.value=time*.90%1;
    moving.value=reducedMotion?0:1;
  }};
}
