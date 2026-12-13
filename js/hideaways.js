import {towerRoof} from './buildings-academic.js';

// The Orange Room is a fictional student hideout on the existing mechanical
// roof. Its little lift connects the two sides of McClung without altering
// street-level collision, NPC paths or deliveries.
export function createHideaways(T,scene,campus,{player,resetTraveler,announce,award}){
  if(!Number.isFinite(towerRoof.y))return;
  const {x:cx,z:cz}=towerRoof, floor=towerRoof.y+.31;
  const deck=new T.Group();
  deck.name='McClung Tower · The Orange Room';
  deck.position.set(cx,floor,cz);
  scene.add(deck);
  const trim=0xe9d5ac,iron=0x193735,orange=0xff8324,wood=0xa56039,blue=0x306569;
  const blocks=[],bulbs=[],box=new T.BoxGeometry(),unit=new T.Object3D();
  function piece(x,y,z,w,h,d,color,rx=0,rz=0){
    unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.rotation.set(rx,0,rz);unit.updateMatrix();
    blocks.push([unit.matrix.clone(),color]);
  }
  function wall(x,y,z,w,h,d,color) {
    const mesh=new T.Mesh(box,new T.MeshLambertMaterial({color}));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData.cameraObstacle=true;
    mesh.name='Campus structure';
    deck.add(mesh);
  }
  function sign(parent,x,y,z,angle,w,text,caption){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=288;
    const g=canvas.getContext('2d');
    g.fillStyle='#183531';g.fillRect(0,0,768,288);
    g.strokeStyle='#f6c77c';g.lineWidth=6;g.strokeRect(10,10,748,268);
    g.textAlign='center';g.fillStyle='#ffad3f';g.font='bold 49px monospace';
    g.fillText(caption,384,94,690);g.fillStyle='#fff1d7';g.font='bold 98px Georgia';g.fillText(text,384,207,706);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(w,w*.375),new T.MeshBasicMaterial({map,toneMapped:false}));
    m.rotation.y=angle;m.position.set(x,y,z);parent.add(m);
  }
  wall(0,-.15,0,14,.3,14,wood);
  wall(-3.6,3.84,0,7.3,.26,14,iron);
  wall(-6.9,1.85,0,.2,3.7,14,blue);
  for(let i=0;i<56;i++)piece(0,.004,-6.875+.25*i,14,.008,.243,[0xd49c63,0xc28b58,0xcd9157,0xcc985c][i%4]);
  piece(-3.4,.016,0,6,.013,6.1,iron);
  piece(-3.4,.027,0,5.84,.01,5.94,trim);
  piece(-3.4,.037,0,5.55,.01,5.66,blue);
  for(const s of [-1,1]){
    // Two lift doors and an open, glass-free reading room.
    const z=s*2.75;
    piece(-6.74,1.32,z,.18,2.64,2.2,iron);
    for(const side of [-1,1])piece(-6.61,1.18,z+side*.473,.1,2.36,.927,0x8aa39a);
    sign(deck,-6.54,2.97,z,Math.PI/2,2.42,s<0?'West lift':'East lift','↓   CAMPUS');
    wall(-3.4,.56,s*6.87,6.8,1.12,.23,blue);
    for(let i=0;i<=4;i++)piece(-6.7+i*1.65,2.36,s*6.87,.12,2.64,.12,iron);
    wall(-.11,1.85,s*4.67,.25,3.7,4.57,blue);
    piece(.075,2.22,s*4.7,.14,1.92,1.25,orange);
    for(const [h,w,dy] of [[.18,.85,.49],[.95,.24,-.07]])piece(.156,2.22+dy,s*4.7,.02,h,w,trim);
    // Long couches with piped cushions, a low table and little stacks of books.
    piece(-3.53,.43,s*5.94,4.35,.79,1.07,iron);
    piece(-3.53,1.04,s*6.32,4.35,.83,.31,0xb84d2d);
    for(let i=0;i<4;i++)piece(-5.14+i*1.075,.86,s*5.74,1.04,.19,.85,orange);
    for(const side of [-1,1])piece(-3.53+side*2.1,.91,s*5.91,.27,.57,1.08,0xc55927);
    piece(-3.6,.55,s*4.03,2.42,.09,1,wood);
    for(const side of [-1,1])piece(-3.6+side*.93,.28,s*4.03,.12,.55,.8,iron);
    for(let j=0;j<3;j++)piece(-3.9+j*.035,.64+j*.074,s*4.1,.44,.072,.28,[orange,blue,trim][j]);
    // Outdoor planters, benches and a continuous overlook railing.
    for(const x of [1.2,5.65]){
      piece(x,.29,s*6.07,1.15,.58,1.18,wood);
      for(let i=-3;i<=3;i++)piece(x+.122*i,.84,s*6.07,.22,1.1-Math.abs(i)*.13,.6,i%2?0x466136:0x749447,0,-i*.25);
    }
    for(let i=0;i<6;i++)piece(3.4,.55,s*(5.51+i*.14),2.8,.09,.122,wood);
    for(const x of [2.39,4.41])piece(x,.25,s*5.88,.14,.51,.74,iron);
    for(let i=0;i<=20;i++){
      piece(i*.34,.59,s*6.85,.043,1.18,.043,iron);
      piece(6.85,.59,s*i*.34,.043,1.18,.043,iron);
    }
    piece(3.4,1.19,s*6.85,7,.088,.085,iron);
    piece(6.85,1.68,s*6.85,.094,3.36,.094,iron);
    for(let i=0;i<16;i++){
      const y=k=>3.44-.71*Math.sin(k*Math.PI/16);
      piece(.425*(i+.5),.5*(y(i)+y(i+1)),s*6.83,.47,.028,.03,iron,0,Math.atan((y(i+1)-y(i))/.425));
      if(i%2)bulbs.push([i*.425,y(i)-.06,s*6.83]);
    }
    piece(-3.5,3.6,s*2.4,4.4,.18,.54,wood);
    for(let j=0;j<10;j++)bulbs.push([-5.44+j*.43,3.46,s*2.4]);
  }
  piece(6.85,1.19,0,.085,.088,13.78,iron);
  piece(-.09,3.4,0,.44,.68,13.8,wood);
  sign(deck,-.34,3.31,0,-Math.PI/2,3.24,'Sky Deck','MCCLUNG   /   12');
  sign(deck,.18,3.31,0,Math.PI/2,3.24,'Orange Room','MEMBERS  ONLY');
  sign(deck,-6.73,2,0,Math.PI/2,2.73,'Rocky Top','VOLUNTEER   CLUB');
  const details=new T.InstancedMesh(box,new T.MeshLambertMaterial(),blocks.length);
  blocks.forEach(([m,c],i)=>{details.setMatrixAt(i,m);details.setColorAt(i,new T.Color(c));});
  details.receiveShadow=details.castShadow=true;deck.add(details);
  const lamps=new T.InstancedMesh(new T.SphereGeometry(.088,8,6),new T.MeshBasicMaterial({color:0xffeb9c}),bulbs.length);
  bulbs.forEach((v,i)=>lamps.setMatrixAt(i,new T.Matrix4().makeTranslation(...v)));deck.add(lamps);

  const lifts=[{x:82,z:-20,dir:-1},{x:108,z:3,dir:1}];
  for(const lift of lifts){
    lift.floorY=campus.surfaceHeight(lift.x,lift.z);
    const post=new T.Group();
    post.position.set(lift.x,lift.floorY,lift.z);post.rotation.y=lift.dir===1?.75:.75+Math.PI;
    function slab(y,w,h,d,color){
      const mesh=new T.Mesh(box,new T.MeshLambertMaterial({color}));
      mesh.position.y=y;mesh.scale.set(w,h,d);post.add(mesh);
    }
    slab(1.31,1.85,2.62,.36,iron);slab(2.69,2.08,.15,.83,orange);slab(.15,1.97,.3,.57,trim);
    sign(post,0,1.86,.194,0,1.78,'Sky Deck','↑   LEVEL  12');
    sign(post,0,1.86,-.194,Math.PI,1.78,'Sky Deck','↑   LEVEL  12');
    scene.add(post);
  }
  let inside=false,entered;
  const rewarded=new Set();
  function discover(id,label){
    if(!rewarded.has(id)){rewarded.add(id);award({id,label,points:175});}
  }
  function near(){
    if(!inside)return lifts.find(l=>Math.abs(player.floorY-l.floorY)<2&&Math.hypot(player.x-l.x,player.z-l.z)<4.3);
    return lifts.find(l=>player.x<cx-3.5&&Math.abs(player.z-cz-l.dir*2.75)<2.22);
  }
  function leave(lift=entered){
    if(!inside)return;
    inside=false;
    const {x,z,floorY,dir}=lift;
    Object.assign(player,{x:x+dir*1.7,z:z+dir*1.7,floorY,yaw:dir<0?.77:.77-Math.PI,pitch:.06});
    player.floorY=campus.surfaceHeight(player.x,player.z,floorY);
    resetTraveler();
  }
  function canStand(x,z,feet){
    const u=x-cx,v=Math.abs(z-cz);
    if(u>6.43||v>6.43||u< -6.27||(Math.abs(u)<.44&&v>2.1))return false;
    const height=feet-floor;
    if(u<0){
      if(u> -5.95&&u< -1.12&&v>5.04)return height>=(v>6.05?1.455:.955);
      if(Math.abs(u+3.6)<1.55&&Math.abs(v-4.03)<.76)return height>=.595;
    }
    if(u>0&&u<6.32&&v>5.14){
      if(Math.abs(u-3.4)<1.55)return height>=.595;
      return false;
    }
    return true;
  }
  return {
    get inside(){return inside;},
    canStand,
    surfaceHeight:()=>floor,
    flightCeiling:x=>x-cx<=.05 ? floor+3.71 : undefined,
    dropSupport:()=>floor,
    get name(){return player.x>cx?'McClung · Sky Deck':'McClung · Orange Room';},
    prompt(){const lift=near();return !lift?'':!inside?'Ride to the Sky Deck':lift.dir<0?'West lift to campus':'East lift to campus';},
    interact(){
      const lift=near();if(!lift)return false;
      if(inside){leave(lift);return true;}
      entered=lift;inside=true;
      Object.assign(player,{x:cx-3.15,z:cz,floorY:floor,yaw:-1.57,pitch:.06});
      resetTraveler();discover('lounge','Secret study lounge');
      announce('The Orange Room · Both lifts are behind you');
      return true;
    },
    update(){if(inside&&player.x>cx+1)discover('rooftop','McClung skyline');},
    leave
  };
}
