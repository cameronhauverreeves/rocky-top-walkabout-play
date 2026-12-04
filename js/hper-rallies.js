// Rally contacts drive the players, rackets and shuttle from the same timeline.
const kits=[
  ['#cc7138','#223d45','#ae7551','#362724'],['#e8d4ae','#395d61','#d8aa81','#654536'],
  ['#407676','#dfbc8c','#865b43','#2e2927'],['#c9a158','#394952','#ce9169','#452e29'],
  ['#c8d7c4','#734837','#80503c','#282625'],['#8b5342','#354b52','#ca9878','#523d33'],
  ['#47667b','#d4c3a9','#a96d4b','#3c2b27'],
];
const tau=2*Math.PI;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const mod=(n,d)=>((n%d)+d)%d;

function makeGame(c,i) {
  const teamSize=i===0||i===5?2:1,players=[],shots=[];
  for(let end=0;end<2;end++)for(let lane=0;lane<teamSize;lane++){
    const side=end===0?-1:1;
    players.push({side,lane,homeU:c.u+side*(3.4+.55*lane),homeV:c.v+(teamSize===1?.15:lane===0?-1.6:1.6),
      hand:(i+end+lane)%5===3?-1:1,kit:kits[(i*3+end*2+lane)%kits.length],style:(i+end+lane)%4});
  }
  let length=0;
  for(let j=0;j<16;j++){
    const end=j%2,lane=teamSize===2?Math.floor(j/2)%2:0,id=end*teamSize+lane;
    const player=players[id], wave=.5+.5*Math.sin(j*2.65+i*.81);
    const kind=(j+2*i)%6, high=kind===0||kind===3||kind===4;
    const offsetV=teamSize===1?1.9*Math.sin(j*2.03+i*.97):(lane===0?-1.44:1.44)+.58*Math.sin(j*2.05);
    const shot={time:length,id,side:player.side,u:c.u+player.side*(1.8+3.72*wave),v:c.v+offsetV,
      y:high?1.84+.23*wave:1.20+.36*wave,
      duration:[1.45,.98,.82,1.29,1.60,.94][kind]*(.95+.023*i),lift:[2.52,1.38,.9,1.72,2.62,.94][kind]};
    length+=shot.duration;shots.push(shot);
  }
  return {...c,players,shots,length,offset:i*2.49+.39};
}

export const badmintonCourts=[];
for(const v of [-14.2,2.8,18.5])for(const u of [-11.1,-26.5])badmintonCourts.push({u,v});
const games=badmintonCourts.map(makeGame);

// The pair on the back singles court takes its rackets to the south bench
// after two games. The other courts carry on during their water break.
function matchClock(g,time){
  const elapsed=time+g.offset;
  if(g!==games[1])return {rally:mod(elapsed,g.length),rest:-1};
  const playing=g.length*2,phase=mod(elapsed,playing+37);
  return phase<playing?{rally:mod(phase,g.length),rest:-1}:{rally:0,rest:phase-playing};
}

// Audio and animation use the very same contact, position and clock, including
// when a returning player arrives partway through an ongoing rally.
export function racketContacts(from,to,hit){
  if(to<=from||to-from>.4)return;
  for(const g of games){
    const {rally:t,rest}=matchClock(g,to);
    if(rest>=0)continue;
    for(const shot of g.shots){
      const age=mod(t-shot.time,g.length);
      if(age<to-from)hit(shot.u,shot.v,shot.y);
    }
  }
}

function stringMap(T){
  const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');
  ctx.beginPath();ctx.ellipse(32,32,30.5,30.5,0,0,tau);ctx.clip();
  ctx.strokeStyle='#f8ebcf';ctx.lineWidth=1.5;
  for(let i=0;i<65;i+=7){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,64);ctx.moveTo(0,i);ctx.lineTo(64,i);ctx.stroke();}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}

export function addRallies(T,group){
  const courts=badmintonCourts,players=games.reduce((n,g)=>n+g.players.length,0);
  const pigment=new T.MeshLambertMaterial({emissive:0x33251e,emissiveIntensity:.17});
  const light=new T.MeshBasicMaterial({color:0xffffff});
  const threads=new T.MeshBasicMaterial({map:stringMap(T),alphaTest:.12,side:T.DoubleSide});
  const shade=new T.MeshBasicMaterial({color:'#554d41',transparent:true,opacity:.24,depthWrite:false});
  const ball=new T.SphereGeometry(1,8,7),box=new T.BoxGeometry(1,1,1);
  const tube=new T.CylinderGeometry(1,1,1,7);
  const batches=[];
  function batch(name,geometry,limit,material=pigment){
    const mesh=new T.InstancedMesh(geometry,material,limit);mesh.name=name;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
    group.add(mesh);const b={mesh,count:0};batches.push(b);return b;
  }
  const jerseys=batch('HPER player jerseys',ball,players);
  const rounded=batch('HPER players and court shoes',ball,players*17);
  const bars=batch('HPER limbs, socks and racquet shafts',tube,players*20);
  const folds=batch('HPER shorts and shirt markings',box,players*5);
  const hoops=batch('HPER racquet frames',new T.TorusGeometry(1,.061,5,24),players,light);
  const grids=batch('HPER racquet strings',new T.PlaneGeometry(2,2),players,threads);
  const shuttles=batch('HPER rally shuttles',new T.ConeGeometry(1,1,8),courts.length,light);
  const cork=batch('HPER shuttle noses',ball,courts.length,light);
  const shadows=batch('HPER court contact shadows',new T.CircleGeometry(1,16),players+courts.length,shade);
  const obj=new T.Object3D(), up=new T.Vector3(0,1,0),ink=new T.Color(),axis=new T.Vector3();
  const rot=new T.Quaternion(),bodyYaw=new T.Quaternion(),identity=new T.Quaternion();
  const aimX=new T.Vector3(),aimY=new T.Vector3(),aimZ=new T.Vector3(),basis=new T.Matrix4();
  const shadowQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
  let first=true,pu=0,pv=0,side=1,cs=1,sn=0;
  function instance(b,x,y,z,sx,sy,sz,q,color){
    const k=b.count++;obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.quaternion.copy(q);obj.updateMatrix();
    b.mesh.setMatrixAt(k,obj.matrix);
    if(first&&color)b.mesh.setColorAt(k,ink.set(color));
  }
  function part(b,x,y,z,sx,sy,sz,color){
    instance(b,pu+cs*x+sn*z,y,pv-sn*x+cs*z,sx,sy,sz,bodyYaw,color);
  }
  function rod(x0,y0,z0,x1,y1,z1,r,color){
    const du=cs*(x1-x0)+sn*(z1-z0),dy=y1-y0,dv=-sn*(x1-x0)+cs*(z1-z0);axis.set(du,dy,dv);
    const len=axis.length();rot.setFromUnitVectors(up,axis.multiplyScalar(1/(len||1)));
    instance(bars,pu+cs*(x0+x1)/2+sn*(z0+z1)/2,(y0+y1)/2,pv-sn*(x0+x1)/2+cs*(z0+z1)/2,r,len,r,rot,color);
  }
  function playerPose(g,p,id,t,rest){
    let prev,next,elapsed=Infinity,until=Infinity;
    for(const hit of g.shots){
      if(hit.id!==id)continue;
      const after=mod(t-hit.time,g.length),before=mod(hit.time-t,g.length);
      if(after<elapsed){elapsed=after;prev=hit;}
      if(before<until){until=before;next=hit;}
    }
    const recover=smooth(elapsed/.91), move=smooth(1-until/.94);
    const reachZ=.57,reachX=.45*p.hand;
    pu=mix(mix(prev.u+p.side*reachZ,p.homeU,recover),next.u+p.side*reachZ,move);
    pv=mix(mix(prev.v-p.side*reachX,p.homeV,recover),next.v-p.side*reachX,move);
    side=p.side;bodyYaw.setFromAxisAngle(up,-side*Math.PI/2);
    const walking=rest<0?0:Math.max(0,Math.min(12,rest,37-rest));
    const seat=rest<0?0:smooth(Math.min(rest-12,25-rest)/1.1);
    const breakPose=smooth(walking/.8);
    if(rest>=0){
      const edge=smooth(walking/6),along=smooth((walking-6)/6);
      const benchU=-16+(id===0?.20:1.02),benchV=-21.90;
      const nearEdge=mix(pv,-20.55,edge);
      const startU=pu;
      pu=mix(pu,benchU,along);pv=mix(nearEdge,benchV,along);
      const heading=walking<6?Math.PI:Math.atan2(benchU-startU,benchV+20.55);
      const back=rest>25?Math.PI:0;
      bodyYaw.setFromAxisAngle(up,mix(heading+back,0,seat));
    }
    cs=1-2*bodyYaw.y**2;sn=2*bodyYaw.y*bodyYaw.w;
    const [shirt,shorts,skin,hair]=p.kit,hit=elapsed<until?prev:next,d=elapsed<until?elapsed:-until;
    const energy=Math.max(0,Math.sin(Math.PI*clamp(elapsed/.91,0,1)),Math.sin(Math.PI*clamp(until/.94,0,1)));
    const step=rest<0?Math.sin(t*13.2+id*1.5+g.offset)*energy:Math.sin(walking*6+id)*breakPose*(1-seat);
    const crouch=.12+.054*energy-.032*Math.exp(-(d*d)/.018),hip=.91-crouch-seat*.25+breakPose*(1-seat)*.045;
    instance(shadows,pu,.04,pv,.29,.22,1,shadowQ);
    part(jerseys,0,hip+.33,.025,.215,.29,.139,shirt);
    part(folds,0,hip+.035,0,.35,.17,.216,shorts);
    part(folds,0,hip+.108,.008,.344,.032,.224,shirt);
    part(folds,-.075,hip+.40,.15,.073,.032,.012,'#eddcb6');
    part(rounded,0,hip+.587,.041,.065,.074,.064,skin);
    part(rounded,0,hip+.697,.050,.108,.145,.102,skin);
    part(rounded,0,hip+.775,.039,.113,.085,.104,hair);
    part(rounded,0,hip+.684,.144,.032,.03,.025,skin);
    if(p.style===1)part(rounded,0,hip+.746,-.079,.061,.065,.056,hair);
    if(p.style===2)part(rounded,0,hip+.748,.04,.113,.029,.105,'#e7b378');
    for(const s of [-1,1]){
      const heelX=s*(.18+.04*energy),heelZ=s*.20*step-.044+.28*seat;
      const kneeX=s*.15+.031*step,kneeZ=.13+s*.105*step+.23*seat;
      const footY=.082+.070*Math.max(0,s*step),kneeY=.465-crouch*.35;
      rod(s*.10,hip+.008,.005,kneeX,kneeY,kneeZ,.075,skin);
      rod(s*.10,hip+.02,.005,mix(s*.10,kneeX,.45),mix(hip+.02,kneeY,.45),kneeZ*.45,.107,shorts);
      rod(kneeX,kneeY,kneeZ,heelX,footY+.025,heelZ,.050,skin);
      rod(heelX,footY+.15,heelZ+.008,heelX,footY+.025,heelZ,.052,'#e5d6b5');
      part(rounded,heelX,footY,heelZ+.05,.072,.060,.139,'#dfd7bf');
      part(rounded,heelX,footY-.027,heelZ+.057,.074,.030,.141,shorts);
    }
    // Blend ready stance, backswing, contact and follow-through. At contact the
    // racquet's string bed meets the shuttle at its authored court coordinate.
    const hand=p.hand,eff=smooth(1-Math.abs(d)/.50);
    const stroke=clamp(d/.28,-1,1);
    const headX=hand*mix(mix(.55,.45-.43*stroke,eff),.47,breakPose);
    const headY=mix(mix(1.27,hit.y+.13*(1-stroke*stroke)-.13-.18*stroke,eff),.85-seat*.29,breakPose);
    const headZ=mix(.35,reachZ+.30*stroke,eff);
    const dy=mix(mix(.76,hit.y>1.75?.91:.64,eff),-.63,breakPose);
    const dx=hand*(.19-.22*eff*stroke);
    const dz=Math.sqrt(Math.max(.01,1-dy*dy-dx*dx));
    const hx=headX-.52*dx,hy=headY-.52*dy,hz=headZ-.52*dz;
    const elbowX=hand*(.32+.09*eff),elbowY=.5*(hip+.48+hy)-.08,elbowZ=.53*hz-.04;
    const shoulderY=hip+.48;
    rod(hand*.167,shoulderY,.035,elbowX,elbowY,elbowZ,.057,skin);
    rod(hand*.167,shoulderY,.035,mix(hand*.167,elbowX,.48),mix(shoulderY,elbowY,.48),mix(.035,elbowZ,.48),.077,shirt);
    rod(elbowX,elbowY,elbowZ,hx,hy,hz,.043,skin);
    part(rounded,hx,hy,hz,.049,.059,.044,skin);
    rod(hx,hy,hz,headX-.165*dx,headY-.165*dy,headZ-.165*dz,.010,'#d2c4a4');
    rod(hx-.075*dx,hy-.075*dy,hz-.075*dz,hx+.07*dx,hy+.07*dy,hz+.07*dz,.024,shorts);
    const other=-hand,ex=other*(.28+.13*eff),ey=shoulderY-.24,ez=.018-.10*eff;
    rod(other*.17,shoulderY,.03,ex,ey,ez,.060,shirt);
    rod(ex,ey,ez,other*(.29+.21*eff),ey-.085+.17*eff,.22-.35*eff,.045,skin);
    part(rounded,other*(.29+.21*eff),ey-.085+.17*eff,.22-.35*eff,.047,.056,.043,skin);
    aimY.set(cs*dx+sn*dz,dy,-sn*dx+cs*dz);
    aimX.set(cs,0,-sn).addScaledVector(aimY,-dx).normalize();
    aimZ.crossVectors(aimX,aimY).normalize();
    rot.setFromRotationMatrix(basis.makeBasis(aimX,aimY,aimZ));
    for(const b of [hoops,grids])instance(b,pu+cs*headX+sn*headZ,headY,pv-sn*headX+cs*headZ,.118,.164,.105,rot,b===hoops?'#f09a4b':null);
  }
  return function animate(time){
    for(const b of batches)b.count=0;
    for(const g of games){
      const {rally:t,rest}=matchClock(g,time);
      for(let id=0;id<g.players.length;id++)playerPose(g,g.players[id],id,t,rest);
      let index=g.shots.length-1;
      while(index>0&&g.shots[index].time>t)index--;
      const a=g.shots[index],b=g.shots[(index+1)%g.shots.length],f=(t-a.time)/a.duration;
      const s=f+.105*Math.sin(Math.PI*f),rate=1+.105*Math.PI*Math.cos(Math.PI*f);
      const x=mix(a.u,b.u,s),z=mix(a.v,b.v,s),y=rest>=0?Math.max(.065,a.y-5*rest):mix(a.y,b.y,s)+4*a.lift*f*(1-f);
      axis.set((b.u-a.u)*rate,(b.y-a.y)*rate+4*a.lift*(1-2*f),(b.v-a.v)*rate).normalize();
      rot.setFromUnitVectors(up,axis);
      instance(shuttles,x,y,z,.052,.104,.052,rot,'#fff7dc');
      instance(cork,x+.049*axis.x,y+.049*axis.y,z+.049*axis.z,.026,.025,.026,identity,'#c4ab85');
      instance(shadows,x,.041,z,.082,.066,1,shadowQ);
    }
    for(const b of batches){b.mesh.count=b.count;b.mesh.instanceMatrix.needsUpdate=true;}
    first=false;
  };
}
