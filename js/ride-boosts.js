import {campusWays} from './campus-ways.js';
import {makePath,along} from './campus-surfaces.js';
import {neylandApproach} from './neyland-walk.js';
import {trailPoints} from './quarry-connection.js';

// Place the prints on the same surveyed centerlines used to pave the game.
// Positive offsets are on the right in east/south map coordinates.
const way=id=>makePath(campusWays.find(path=>path.id===id));
function strip(id,name,path,station,offset,halfWidth){
  const p=along(path,station);
  return {id,name,station,x:p.x+offset*p.nx,z:p.z+offset*p.nz,ux:p.nz,uz:-p.nx,halfWidth};
}
const track=way('w1474042886'),pedWalk=makePath({points:neylandApproach});
const toClass=makePath({points:trailPoints.slice(0,142).reverse()});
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
  // Residence halls and the west campus.
  strip('presidential','Presidential Court',way('w686926247'),112,0,0.95),
  strip('west-housing','Dogwood and Magnolia',way('w962532638'),88,0,0.95),
  strip('trecs','TRECS',way('w962900070'),70,0,0.95),
  strip('commons','Terrace Avenue',way('w19522097'),190,1.25,1.21),
  strip('cald','Caledonia Avenue',way('w19531012'),136,1.25,1.21),
  strip('lake','South 21st Street at Lake Avenue',way('w608314342'),64,1.25,1.21),
  strip('ag','University Commons Way',way('w830696998'),52,1.25,1.21),
  strip('morgan','Morgan Circle',way('w962879202'),16,0,0.95),
  strip('johnson','Third Creek Greenway at Joe Johnson Drive',way('w244055820'),154,0,1.21),
  strip('helton','Todd Helton Drive',way('w19542138'),340,1.25,1.21),
  strip('creek-east','Third Creek Greenway',way('w244055820'),34,0,1.21),
  // The ride from Publix to Robinson Hall, where a new story begins: north on
  // Volunteer Boulevard, along Andy Holt Avenue, then down 20th Street. These
  // span the whole carriageway, so either lane catches them.
  strip('publix-start','University Commons launch',makePath({points:[[-812.3,418.4],[-761.38,393.22]]}),16,1.5,2.8),
  strip('publix-volunteer','Volunteer Boulevard by Publix',way('w464623962'),440,0,2.6),
  strip('publix-volunteer-2','Volunteer Boulevard north',way('w464623962'),520,0,2.6),
  strip('andy-holt-west','Andy Holt Avenue',way('w1312011829'),200,0,2.6),
  strip('andy-holt-east','Andy Holt Avenue at Robinson',way('w1312011829'),100,0,2.6),
  strip('twentieth','20th Street to Robinson Hall',way('w19546568'),255,0,2.45),

  // The Strip: Cumberland Avenue, where Davy chases the prankster. Three on
  // each carriageway; the wide westbound side takes two prints side by side.
  ...[223,355.5,477].flatMap((station,i)=>[-3,3].map((offset,j)=>
    strip('strip-west-'+(i+1)+(j?'b':'a'),'Cumberland Avenue westbound',way('w203196009'),station,offset,3))),
  ...[141.5,263,396].map((station,i)=>strip('strip-east-'+(i+1),'Cumberland Avenue eastbound',way('w1073661104'),station,0,2.6)),

  // Fort Sanders, the Union and the academic walks.
  strip('laurel','Clinch Avenue sidewalk',way('w963578266'),112,0,0.95),
  strip('white','White Avenue',way('w19547832'),592,1.25,1.21),
  strip('fort','Clinch Avenue in Fort Sanders',way('w830696984'),688,1.25,1.21),
  strip('baker','Baker Center',way('w686988711'),190,0,0.95),
  strip('cumberland','Cumberland at Strong Hall',way('w1351812189'),106,0,0.95),
  strip('law','College of Law',way('w1353249318'),64,0,0.95),
  strip('union-west','Student Union · Volunteer Boulevard',way('w1353246904'),34,0,0.95),
  strip('ped-west','Ped Walkway west',way('w686926248'),136,0,0.95),
  strip('quad','Brown and Music',way('w1474042886'),376,0,1.21),
  strip('art','Volunteer Boulevard at Art and Architecture',way('w686936668'),112,0,0.95),

  // Athletics, the Hill and the river.
  strip('stokely','Johnny Majors Drive at Stokely',way('w515682141'),40,1.25,1.21),
  strip('the-hill','Ayres access',way('w268824113'),64,0,0.95),
  strip('middle','Middle Drive',way('w135678403'),226,1.25,1.21),
  strip('engineering','Tickle Engineering',way('w666187111'),214,0,0.95),
  strip('second-creek','Second Creek Greenway',way('w268646613'),172,0,1.21),
  strip('greenway-east','Neyland Greenway east',way('w244055815'),196,0,1.21),
  strip('river','Vol Navy greenway',way('w1081680111'),178,0,1.21),
  strip('arena','Arena riverfront',way('w947417771'),298,0,1.21),
  strip('ag-greenway','Neyland Greenway south',way('w268825562'),142,0,1.21),
  strip('henley','Henley Bridge approach',way('w635389097'),16,0,0.95),
  strip('riverwalk','Riverwalk Greenway',way('w734020445'),82,0,0.95),

  // From the Cherokee Trail start towards UT. Leave the switchbacks and
  // gate turns clear, including when riding back to Quarry Trail.
  strip('class-launch','Cherokee Trail',toClass,110,0,1.3),
  strip('class-pike','Scottish Pike',toClass,1455,0,1.3),
  strip('class-pike-mid','Scottish Pike',toClass,1576,0,1.3),
  strip('class-pike-north','Scottish Pike',toClass,1704,0,1.3),
  strip('class-blount','West Blount Avenue',toClass,1975,0,1.3),
  strip('class-shore','Henley riverfront walk',toClass,2375,0,.94),
  // A triple boost along the raised bridge walk. Each offset keeps both
  // edges inside the narrow pavement between the curb and the parapet.
  strip('class-bridge-1','Henley Bridge',toClass,2766,.15,.75),
  strip('class-bridge-2','Henley Bridge',toClass,2900,-.13,.75),
  strip('class-bridge-3','Henley Bridge',toClass,3034,.16,.75),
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
      const reach=step+Math.max(halfLength,p.halfWidth);
      if(p===latched||Math.abs(rx)>reach||Math.abs(rz)>reach||Math.abs(heights[i]-y)>.70)continue;
      const forward=dx*p.ux+dz*p.uz;
      if(Math.abs(forward)<step*.5)continue;
      const at=-(rx*p.ux+rz*p.uz)/forward;
      if(at<=0||at>1||Math.abs((rz+at*dz)*p.ux-(rx+at*dx)*p.uz)>p.halfWidth+1e-6)continue;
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

// A rider can hide the entire width of a bridge strip on a portrait phone.
// Batch the nine approach signs as one mesh. Expand the corners in camera
// space so they're readable from either direction and clear the rider.
function addClassBolts(T,scene,campus){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const polygon=points=>{
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();
  };
  ctx.lineJoin='round';
  polygon([[64,9],[119,64],[64,119],[9,64]]);
  ctx.fillStyle=ctx.strokeStyle='#173832';
  ctx.fill();ctx.lineWidth=16;ctx.stroke();
  ctx.strokeStyle='#ff9d2d';ctx.lineWidth=7;ctx.stroke();
  polygon([[67,27],[41,71],[60,71],[51,102],[89,55],[68,55],[80,27]]);
  ctx.fillStyle='#fff1d2';ctx.fill();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const positions=[],uv=[],indices=[];
  for(const pad of rideBoostPads){
    if(!pad.id.startsWith('class-'))continue;
    const i=positions.length/3,y=campus.surfaceHeight(pad.x,pad.z)+3.25;
    for(let j=0;j<4;j++)positions.push(pad.x,y,pad.z);
    uv.push(0,0,1,0,1,1,0,1);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  material.onBeforeCompile=shader=>{
    const fade='varying float vBoltFade;\n';
    shader.vertexShader=fade+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      float gap=length(mvPosition.xyz);
      vBoltFade=smoothstep(7.,13.,gap)*(1.-smoothstep(40.,55.,gap));
      mvPosition.xy+=(uv-.5)*clamp(gap*.06,.82,2.)*min(1.,vBoltFade*2.);
      gl_Position=projectionMatrix*mvPosition;`);
    shader.fragmentShader=fade+shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.a*=vBoltFade;');
  };
  const mesh=new T.Mesh(geometry,material);mesh.name='Quarry boost signs';scene.add(mesh);
}

export function addRideBoosts(T,scene,campus){
  addClassBolts(T,scene,campus);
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
