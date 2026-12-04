// Exterior references are retained per building. Coordinates and absolute elevations are
// in campus metres. The reference photographs are never loaded by the renderer.
import {walkObstacles} from './walk-obstacles.js';
import {buildings as footprints,landcover as mappedLandcover} from './geography.js';
import {groundHeight} from './elevation.js';
import {inRing} from './campus-surfaces.js';
import { ROBINSON_ID, ROBINSON_ENTRY_EDGE, ROBINSON_REAR_EDGE } from './robinson-layout.js';
import { drawRobinsonEntrance } from './robinson-exterior.js';

const housing='https://studentlife.utk.edu/housing/housing-options/hall-styles/';
const recreation='https://studentlife.utk.edu/recsports/about/facilities/';
const newHalls='https://news.utk.edu/2025/08/19/ut-celebrates-opening-of-new-residence-halls/';
const museum='https://barbermcmurry.com/portfolio/mcclung-museum-natural-history-culture';
const arena='https://utsports.com/facilities/thompson-boling-arena-at-food-city-center/7';
const parking='https://parking.utk.edu/parking/garages/';
const baseball='https://www.barbermcmurry.com/portfolio/ut-lindsey-nelson-stadium';
const garageRef='https://www.blaineconstruction.com/projects/institutional/';
const orangeBrick='#965537',brownBrick='#805747',cream='#d3c8b0',blue='#50666b',gray='#aaa69d';
const hall=(stories,entry,more={})=>({family:'collegiate',stories,entry,wall:orangeBrick,trim:cream,glass:blue,roof:'flat',bays:3.45,feature:'canopy',source:housing,...more});
const gym=(stories,entry,source,more={})=>({family:'modern',stories,entry,source,wall:brownBrick,trim:'#b6b2a6',glass:'#52666a',roof:'flat',bays:5.6,feature:'canopy',...more});
const garage=(stories,entry,source,more={})=>({family:'garage',stories,entry,source,wall:'#aca18c',trim:'#d4cbb6',glass:blue,roof:'flat',bays:7.0,...more});
export const studentProfiles={
  w155024518:garage(4,38,arena,{survey:false,name:'G10 Garage, arena concourse and Pratt Pavilion'}),
  w310699001:gym(5,[12,.50],arena,{family:'arena',name:'Thompson-Boling Arena at Food City Center',survey:false,wall:'#cabb99',height:31.4}),
  w119068281:{family:'arena',name:'Lindsey Nelson Stadium',view:[47,452,54,470,.25],roof:'flat',skip:true,source:baseball},
  w155024523:hall(8,[5,.73],{family:'tower',wall:'#805241',trim:'#9a8c78',bays:3.7}),
  w155024534:{retired:true,skip:true,name:'Former Massey Hall',source:'https://facilities.utk.edu/our-projects/current-projects/'},
  w155024543:{name:'Rocky North construction site (former Reese Hall)',family:'utility',survey:false,stories:1,height:2.0,entry:30,source:'https://www.utk.edu/news/2026/10/16/board-approves-building-name-new-student-housing/'},
  w155024621:hall(8,[6,.68],{family:'tower',wall:'#995c3f',glass:'#344e57',trim:'#c3b5a3',bays:3.2}),
  w263693878:hall(14,[11,.47],{family:'tower',wall:'#a2593e',trim:'#b9b0a3',feature:'portico',bays:3.4}),
  w393476057:hall(7,[58,.43],{family:'apartment',wall:'#9e634b',feature:'glassAtrium',bays:3.24}),
  w489415656:hall(7,[106,.72],{family:'apartment',wall:'#914f3b',bays:3.3,feature:'arcade'}),
  w515682140:hall(8,[26,.30],{family:'apartment',wall:'#a46046',feature:'portico',height:28.4,survey:false}),
  w515682142:hall(4,[17,.74],{gable:true,survey:false,height:13.2,wall:'#a35e3b'}),
  [ROBINSON_ID]:hall(5,[ROBINSON_ENTRY_EDGE,.5],{gable:true,survey:false,height:16.1,wall:'#ab653f',
    hideFaces:[ROBINSON_ENTRY_EDGE,ROBINSON_REAR_EDGE],customPortal:true,source:'https://studentlife.utk.edu/housing/robinson-hall/'}),
  w833709128:hall(4,[37,.50],{gable:true,survey:false,height:14.0,wall:'#b16b46'}),
  w833709129:hall(4,[27,.5],{gable:true,survey:false,height:14.0,wall:'#ab6845'}),
  w1432368559:hall(7,[12,.65],{gable:true,height:22.4,survey:false,source:newHalls,wall:'#92553d'}),
  w1433410249:hall(8,[0,.48],{gable:true,height:25.6,survey:false,source:newHalls,wall:'#92503d'}),
  w1433410250:hall(8,[2,.46],{gable:true,height:25.6,survey:false,source:newHalls,wall:'#8e4b39'}),
  w1560047825:hall(8,[17,.52],{gable:true,height:26.2,survey:false,source:'https://www.utk.edu/news/2026/08/17/ut-celebrates-opening-of-torchbearer-residence-hall/',wall:'#95553b'}),
  w155024609:hall(2,[12,.82],{family:'cottage',roof:'hip',wall:'#a86443',source:'https://volopedia.lib.utk.edu/entries/temple-hall/',feature:'steps',bays:2.8}),
  w155024608:gym(2,[2,.18],'https://volopedia.lib.utk.edu/entries/presidential-court/',{wall:'#a2714f',bays:4.1}),
  w1076102659:hall(3,[31,.65],{gable:true,survey:false,height:11.2,view:[-387,308,-381,275,.16],feature:'portico',source:'https://www.blaineconstruction.com/project/utk-rocky-top-dining-hall/'}),
  w1433480531:hall(2,[5,.4],{family:'lodge',wall:'#bd946a',roof:'hip',bays:2.65,feature:'porch',source:'https://studentlife.utk.edu/gogreek/interfraternity-council/kappa-sigma/'}),
  w155024535:gym(2,[22,.5],museum,{family:'civic',wall:'#7e4835',trim:'#d9d2c2',feature:'portico',bays:9.1}),
  w1472452250:gym(8,[12,.75],'https://studentlife.utk.edu/studentconduct/our-location/',{family:'tower',wall:'#b3ac9c',trim:'#c2baaa',bays:2.9,glass:'#465957',feature:'arcade'}),
  w155024537:gym(2,[49,.46],'https://utsports.com/facilities/anderson-training-center/11',{wall:'#986445',trim:'#a5a79b',bays:7.6,feature:'glassAtrium'}),
  w155024554:gym(2,[3,.77],recreation,{family:'industry',bays:7.5,wall:'#ae9b75',trim:'#bfb4a3'}),
  w155024560:gym(3,[0,.20],'https://studentlife.utk.edu/recsports/about/facilities/hper/',{family:'civic',wall:'#a2684c',bays:4.1,feature:'arcade'}),
  w155024570:gym(3,[19,.52],recreation,{family:'curtain',wall:'#a47351',glass:'#577278',bays:5.2,feature:'glassAtrium'}),
  w155024589:gym(2,[2,.35],'https://lindsaymaples.com/projects-view/university-of-tennessee-athletic-facilities/',{family:'industry',wall:'#a06d52',bays:7.5}),
  w155024628:gym(1,[1,.71],'https://utsports.com/facilities/goodfriend-tennis-center/20',{family:'industry',wall:'#aa9581',roof:'barrel',bays:6.8}),
  w155024574:gym(3,[12,.50],'https://utsports.com/news/2001/4/14/Thornton_Athletics_Student_Life_Center',{name:'Thornton Athletics Student Life Center',wall:'#a56647',feature:'glassAtrium',bays:3.8}),
  w155024576:gym(4,[29,.56],'https://ayerssaintgross.com/work/project/university-of-tennessee-knoxville-nursing-building/',{name:'UT Medical Nursing Building',family:'curtain',survey:false,height:19.5,feature:'glassAtrium',wall:'#99654e',trim:'#b8ae98',bays:3.3}),
  w489415653:gym(3,[20,.77],'https://www.blaineconstruction.com/project/university-of-tennessee-student-health-center/',{family:'modern',wall:'#925737',trim:'#c0b7a3',bays:3.65,feature:'glassAtrium'}),
  w489415655:gym(2,[8,.80],'https://uthsc.edu/asp/',{wall:'#a86c4f',trim:'#c9c3b0',bays:3.4}),
  w155024587:garage(8,[15,.58],'https://dia-arch.com/project/ut-lake-avenue-garage/',{wall:'#a37355'}),
  w155024588:garage(5,[3,.68],parking,{wall:'#ab9e8d'}),
  w155024606:garage(4,[15,.88],parking,{wall:'#9d7056'}),
  w155024626:garage(8,[2,.15],'https://lindsaymaples.com/slide-view/eleventh/',{wall:'#ae7655',feature:'tower'}),
  w515682139:garage(4,[2,.21],garageRef,{wall:'#a36949',feature:'tower'}),
  w1084079071:garage(8,[27,.16],garageRef,{wall:'#a77958',feature:'tower',survey:false,height:24.5}),
  w1311076906:garage(5,[23,.72],parking,{height:11.8,survey:false}),
  w957266754:garage(5,[2,.12],'https://www.knoxvilletn.gov/government/city_departments_offices/parking',{wall:'#b4b0a0'}),
  w1471986710:garage(11,[1,.83],'https://hubknoxville.com/',{wall:'#a48c73',survey:false,height:32.5})
};

const B=Object.fromEntries([ 'w155024518','w310699001','w1311076906'].map(id=>[id,footprints.find(b=>b.id===id).ring]));
const concat=(...rings)=>[].concat(...rings);
const outer=B.w155024518;
// These continuous OSM plan outlines carry several distinct roofs and open decks.
const pratt=concat(outer.slice(0,15),outer.slice(76));
const riverDeck=concat(outer.slice(14,26),outer.slice(60,77));
const approachDeck=concat(outer.slice(25,28),outer.slice(58,61));
export const arenaMapDecks=[pratt,riverDeck,approachDeck].map(ring=>({ring}));
const arenaRoof=[[453.75,246.25],[419.25,258.25],[402.75,285.25],[383.25,328.75],[393.75,367.75],[437.25,391.75],[476.25,379.75],[513.75,309.25],[501.75,267.25],[464.25,247.75]];
const at=(p,y)=>[p[0],y,p[1]];
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const arenaCenter=[444,324];
const arenaBase=arenaRoof.map(p=>lerp(arenaCenter,p,.915));
const approachColumns=[[486,180],[478,197],[462,224],[421,223],[410,217]];
let deckPiers;
function cap(ctx,ring,y,color) {
  const pts=ring.map(v=>new ctx.THREE.Vector2(v[0],v[1]));
  for(const [a,b,c] of ctx.THREE.ShapeUtils.triangulateShape(pts,[]))ctx.batch.tri('structure',at(ring[a],y),at(ring[c],y),at(ring[b],y),color);
}
function facesOf(ctx,ring) {
  const area=ring.reduce((s,p,i)=>{const q=ring[(i+1)%ring.length];return s+p[0]*q[1]-q[0]*p[1];},0);
  return ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
    const nx=area<0?-dz:dz,nz=area<0?dx:-dx;
    return {length:l,nx,nz,dx,dz,point:(u,y,d=0)=>[a[0]+u*dx+d*nx,y,a[1]+u*dz+d*nz]};
  });
}
function panel(ctx,f,l,r,lo,hi,d,color,key='structure'){
  if(r-l<.01||hi-lo<.01)return;
  ctx.batch.quad(key,f.point(l,lo,d),f.point(r,lo,d),f.point(r,hi,d),f.point(l,hi,d),color,
    [[l/2.71,lo/1.19],[r/2.71,lo/1.19],[r/2.71,hi/1.19],[l/2.71,hi/1.19]]);
}
function slab(ctx,f,l,r,lo,hi,front,back,color){
  panel(ctx,f,l,r,lo,hi,front,color);
  for(const u of [l,r])ctx.batch.quad('structure',f.point(u,lo,front),f.point(u,hi,front),f.point(u,hi,back),f.point(u,lo,back),color);
  for(const y of [lo,hi])ctx.batch.quad('structure',f.point(l,y,front),f.point(r,y,front),f.point(r,y,back),f.point(l,y,back),color);
}
function glassBank(ctx,f,l,r,y,h,depth,color=blue,cols=Math.ceil((r-l)/1.65)){
  panel(ctx,f,l,r,y,y+h,depth,color,'walls-campusWindow');
  for(let i=0;i<=cols;i++) {const u=l+(r-l)*i/cols;panel(ctx,f,u-.043,u+.043,y,y+h,depth+.04,'#8c9892');}
  for(const s of [.07,h*.67,h-.07])panel(ctx,f,l,r,y+s-.055,y+s+.055,depth+.04,'#92958b');
}
function beam(ctx,a,b,r,color){
  const t=new ctx.THREE.Vector3().fromArray(b).sub(new ctx.THREE.Vector3().fromArray(a));if(t.lengthSq()<.0001)return;t.normalize();
  const p=new ctx.THREE.Vector3().crossVectors(t,Math.abs(t.y)>.9?new ctx.THREE.Vector3(1,0,0):new ctx.THREE.Vector3(0,1,0)).normalize().multiplyScalar(r),q=new ctx.THREE.Vector3().crossVectors(t,p).normalize().multiplyScalar(r);
  const point=(v,i)=>[v[0]+p.x*Math.cos(i*Math.PI/3)+q.x*Math.sin(i*Math.PI/3),v[1]+p.y*Math.cos(i*Math.PI/3)+q.y*Math.sin(i*Math.PI/3),v[2]+p.z*Math.cos(i*Math.PI/3)+q.z*Math.sin(i*Math.PI/3)];
  for(let i=0;i<6;i++)ctx.batch.quad('structure',point(a,i),point(a,i+1),point(b,i+1),point(b,i),color);
}
const volHallResidence=footprints.find(b=>b.id==='w489415656').ring;
function parkingStructure(ctx,ring,top,levels,mark) {
  cap(ctx,ring,top,'#a19d93');
  for(let row=1;row<=levels;row++)cap(ctx,ring,top-row*3.05,'#8e8c82');
  for(const f of facesOf(ctx,ring)){
    const l=f.length;if(l<1)continue;const n=Math.max(1,Math.round(l/7.3));
    for(let row=0;row<levels;row++){
      const y=top-row*3.05;
      slab(ctx,f,0,l,y-.52,y,0,-1.35,'#b5b1a6');
      slab(ctx,f,0,l,y,y+.64,.04,-.13,'#bdbaae');
    }
    for(let i=0;i<=n;i++){const u=l*i/n;slab(ctx,f,u-.22,u+.22,top-levels*3.05,top,.03,-.6,'#9c968a');}
    if(mark&&l>25){
      for(let s=2.8;s<l-2;s+=2.85){
        ctx.batch.quad('structure',f.point(s-.05,top+.023,-1.12),f.point(s+.05,top+.023,-1.12),f.point(s+.05,top+.023,-5.85),f.point(s-.05,top+.023,-5.85),'#e4dfcb');
        if(s+2.85>=l-2)continue;
        const middle=s+1.425,[x,,z]=f.point(middle,top,-3.48);
        const seed=Math.abs(Math.round(x*7+z*13));
        if(seed%11>5)continue;
        // The apartments sit on part of the same concrete slab.
        const exposed=[-1,0,1].every(u=>[-5.85,-3.48,-1.12].every(d=>{
          const [px,,pz]=f.point(middle+u,top,d);
          return inRing(px,pz,ring)&&!inRing(px,pz,volHallResidence);
        }));
        if(exposed)ctx.roofParking.push({x,z,y:top,yaw:Math.atan2(f.nx,f.nz)+(seed%3===0?Math.PI:0),lot:ctx.building.id});
      }
    }
  }
}
function parapet(ctx,ring,deck,thick,rail){
  cap(ctx,ring,deck,'#b6b2a6');
  for(const f of facesOf(ctx,ring)) {
    slab(ctx,f,0,f.length,deck-thick,deck,.02,-.4,'#a8a292');
    if(rail&&f.length>6){
      for(const h of [.55,1.05])beam(ctx,f.point(0,deck+h,.01),f.point(f.length,deck+h,.01),.036,'#777770');
      const n=Math.ceil(f.length/2.2);for(let i=0;i<=n;i++)beam(ctx,f.point(i*f.length/n,deck,.01),f.point(i*f.length/n,deck+1.05,.01),.031,'#797b72');
    }
  }
}
function barrel(ctx,ring,eave,rise,c) {
  // An independent curved shell spans each short side of this gym's actual plan.
  const faces=facesOf(ctx,ring),f=faces.reduce((a,b)=>a.length>b.length?a:b);
  const o=f.point(0,0),coords=ring.map(([x,z])=>[(x-o[0])*f.dx+(z-o[2])*f.dz,(x-o[0])*(-f.nx)+(z-o[2])*(-f.nz)]);
  const xs=coords.map(p=>p[0]),zs=coords.map(p=>p[1]); const lo=Math.min(...xs),hi=Math.max(...xs),v0=Math.min(...zs),v1=Math.max(...zs);
  const p=(u,t)=>f.point(u,eave+Math.sin(t*Math.PI)*rise,-(v0+(v1-v0)*t));
  for(let i=0;i<18;i++){
    const a=i/18,b=(i+1)/18;
    ctx.batch.quad('roofs',p(lo,a),p(hi,a),p(hi,b),p(lo,b),c);
    for(const u of [lo,hi])ctx.batch.quad('structure',p(u,a),p(u,b),[p(u,b)[0],eave,p(u,b)[2]],[p(u,a)[0],eave,p(u,a)[2]],'#c2c4b7');
  }
}
function renderPratt(ctx) {
  const ys=36.5;
  cap(ctx,pratt,ys,'#a5a79e');
  for(const f of facesOf(ctx,pratt)){
    const l=f.length;
    panel(ctx,f,0,l,15.3,ys,.01,'#aa795c','walls-unionMasonry');
    if(l>9){
      glassBank(ctx,f,.6,l-.6,26.6,3.40,.05,'#597674');
      if(l>37)sign(ctx,f,l*.5,31.89,Math.min(l*.6,16),1.1,.12,'prattTitle');
      for(const y of [25.9,30.15,35.8])slab(ctx,f,0,l,y,y+.33,.20,-.09,'#b0b5ab');
    }
  }
  // Pratt's own elevated curving metal roof is disjoint from the higher arena.
  const rr=[[346.9,410.2],[361.7,381.8],[429.8,416.4],[415.4,445.0]];
  barrel(ctx,rr,36.52,5.9,'#acb4ae');
  const ft=facesOf(ctx,pratt)[2];const u=ft.length*.53;
  slab(ctx,ft,u-1.25,u+1.25,26,44.4,1.9,-1,'#a46c4d');
  glassBank(ctx,ft,u-.72,u+.72,32.0,9.5,1.93,'#688681',2);
}
function buildArena(ctx) {
  const ring=arenaRoof,lower=arenaBase,eave=57.64,low=37.0;
  const baseFaces=facesOf(ctx,lower);
  cap(ctx,ring,eave+.18,'#c2c6bd');
  // Shallow faceted roof converges toward a broad central cap, as in UT's aerial.
  const field=ring.map(p=>lerp(arenaCenter,p,.55));
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    ctx.batch.quad('roofs',at(ring[i],eave+.20),at(ring[j],eave+.20),at(field[j],58.50),at(field[i],58.50),'#c5c8bf');
  }
  cap(ctx,field,58.51,'#d2d4ca');
  const fs=facesOf(ctx,ring);
  for(let i=0;i<fs.length;i++){
    const f=fs[i],l=f.length,bf=baseFaces[i],ll=bf.length;
    panel(ctx,bf,0,ll,17.5,low+1.1,0,'#977958');
    for(const y of [23.5,29.1,33.3])slab(ctx,bf,0,ll,y-.22,y+.26,.43,-.15,'#bbbaab');
    const n=Math.max(1,Math.round(ll/4.45));
    for(let k=0;k<n;k++){const u=(k+.5)*ll/n;glassBank(ctx,bf,u-1.43,u+1.43,33.24,3.15,.055,'#394e4f',2);}
    // Flared lower soffit, deep corrugated upper fascia, and overhanging eave.
    ctx.batch.quad('structure',bf.point(0,37.3),bf.point(ll,37.3),f.point(l,41.1),f.point(0,41.1),'#a79a7c');
    panel(ctx,f,0,l,41.1,eave+.1,0,'#cebfa1');
    for(let u=.58;u<l;u+=1.04)panel(ctx,f,u-.037,u+.037,41.12,eave+.04,.032,'#ae9e84');
    slab(ctx,f,0,l,eave-.13,eave+.18,.22,-.1,'#a69d87');
    if(i===2||i===4||i===6)slab(ctx,bf,ll*.15,ll*.85,36.7,37.05,2.05,-.19,'#a39275');
    if(i===2||i===6){
      sign(ctx,f,l*.48,51.25,Math.min(34,l*.77),2.24,.09,'arenaTitle');
      sign(ctx,f,l*.48,48.82,Math.min(25,l*.62),1.75,.10,'arenaSubtitle');
    }
    if(i===2||i===6) {
      const mid=l/2;
      // Twin outdoor video marquees are mounted to the fascia above the concourse.
      slab(ctx,f,mid-3.65,mid+3.65,42.0,46.4,.42,-.03,'#353837');
      panel(ctx,f,mid-3.37,mid+3.37,42.23,46.18,.44,'#ad582b');
      panel(ctx,f,mid-1.00,mid+1.00,45.0,45.40,.45,'#f0e9d5');
      panel(ctx,f,mid-.36,mid+.36,43.0,45.1,.45,'#eeead9');
    }
  }
}
function clearedHousingSite(ctx){
  const boundary=[0,3,6,11,16,17,22,25,26,29,30,31].map(i=>ctx.building.ring[i]);
  sportsPatch(ctx,boundary,(x,z)=>Math.max(groundHeight(x,z),terrainCellHeight(x,z))+.14,'#a08768');
  for(const f of facesOf(ctx,boundary)){
    const spans=Math.max(1,Math.round(f.length/3.20));
    for(let i=0;i<spans;i++){
      const a=f.point(i*f.length/spans,0),b=f.point((i+1)*f.length/spans,0);
      const ya=groundHeight(a[0],a[2])+.08,yb=groundHeight(b[0],b[2])+.08;
      const pt=(p,y)=>[p[0],y,p[2]];
      ctx.batch.quad('structure',pt(a,ya+.18),pt(b,yb+.18),pt(b,yb+1.82),pt(a,ya+1.82),'#737b6d');
      beam(ctx,pt(a,ya),pt(a,ya+2.01),.039,'#9a9d90');
      beam(ctx,pt(a,ya+1.89),pt(b,yb+1.89),.036,'#a3a699');
    }
  }
}
export function replaceStudentShell(ctx) {
  if(ctx.building.id==='w155024543'){clearedHousingSite(ctx);return true;}
  if(ctx.building.id==='w1311076906'){parkingStructure(ctx,B.w1311076906,54.0,5,true);return true;}
  if(ctx.building.id==='w310699001'){buildArena(ctx);return true;}
  if(ctx.building.id!=='w155024518')return false;
  // The eastern G10 deck is being cleared for 865 Neyland.
  deckPiers=walkObstacles();
  parapet(ctx,riverDeck,32.95,.73,false);
  const riversideFaces=facesOf(ctx,riverDeck);
  for(const i of [0,1,4,5,6,7,8]){
    const face=riversideFaces[i],l=face.length,spans=Math.max(1,Math.round(l/7.75));
    slab(ctx,face,0,l,31.15,32.30,-.19,-.85,'#ada799');
    slab(ctx,face,0,l,32.95,33.64,.055,-.22,'#bcb8a8');
    beam(ctx,face.point(0,34.03,-.08),face.point(l,34.03,-.08),.048,'#777b72');
    for(let n=0;n<spans;n++){
      const x=l*(n+.45)/spans,p=face.point(x,0,-.52),g=groundHeight(p[0],p[2]);
      if(g<30.8){
        slab(ctx,face,x-.33,x+.33,g-.17,31.29,-.26,-1.02,'#a39c8d');
        const corners=[[x-.4,-.19],[x+.4,-.19],[x+.4,-1.09],[x-.4,-1.09]].map(([u,d])=>{const [px,,pz]=face.point(u,0,d);return [px,pz];});
        deckPiers.solid(corners,g-.17,31.29);
      }
      beam(ctx,face.point(x,33.55,-.08),face.point(x,34.05,-.08),.039,'#777b72');
    }
  }
  parapet(ctx,approachDeck,31.63,.68,true);
  for(const [x,z] of approachColumns){
    ctx.box(x,24.5,z,.78,13.0,.8,0,'#b1aa99');
    deckPiers.solid([[x-.46,z-.47],[x+.46,z-.47],[x+.46,z+.47],[x-.46,z+.47]],18,31);
  }
  renderPratt(ctx);
  return true;
}
function ballparkFloor(x,z,previousY,ceiling) {
  if(x < -63 || x > 159 || z < 465 || z > 636)return;
  let highest;
  for(const floor of ballparkFloors){
    if(x<floor.minX||x>floor.maxX||z<floor.minZ||z>floor.maxZ)continue;
    if(Number.isFinite(previousY)&&Math.abs(previousY-floor.y)>.93)continue;
    if(!inRing(x,z,floor.ring))continue;
    if(ceiling===undefined)return floor.y;
    if(floor.y<=ceiling&&(highest===undefined||floor.y>highest))highest=floor.y;
  }
  return highest;
}
function withinArenaWalls(x,z,y){
  if(!inRing(x,z,arenaRoof))return false;
  const head=y+1.74;
  if(head<=37.3)return inRing(x,z,arenaBase);
  if(head>=41.1)return true;
  const fraction=(head-37.3)/3.8;
  return inRing(x,z,arenaBase.map((p,i)=>lerp(p,arenaRoof[i],fraction)));
}
export function studentPassage(id,x,z,previousY) {
  if(id==='w119068281')return inRing(x,z,playingField)||ballparkFloor(x,z,previousY)!==undefined;
  if(id!=='w155024518'&&id!=='w310699001')return false;
  // The old joined outlines include the plaza outside the recessed arena walls,
  // a cleared garage, and approach roads several metres below the concrete decks.
  const floor=Number.isFinite(previousY)?previousY:groundHeight(x,z);
  return !withinArenaWalls(x,z,floor)&&!inRing(x,z,pratt)&&!deckPiers?.blocked(x,z,floor);
}
export function studentSurface(x,z,previousY,ceiling) {
  const floor=ballparkFloor(x,z,previousY,ceiling);if(floor!==undefined)return floor;
  if(x>=-27&&x<=122&&z>=492&&z<=626&&inRing(x,z,playingField))return trackGrade(x,z);
  if(x<325||x>525||z<155||z>405||inRing(x,z,pratt))return;
  const approach=Number.isFinite(previousY)?previousY:groundHeight(x,z);
  const y=inRing(x,z,approachDeck)?31.63:inRing(x,z,riverDeck)?32.95:undefined;
  if(y===undefined||withinArenaWalls(x,z,ceiling===undefined?approach:y))return;
  if(ceiling!==undefined?y<=ceiling:Math.abs(approach-y)<.9)return y;
}

const signDefinitions={
  arenaTitle:['THOMPSON-BOLING ARENA','#cbc0a5','#322f29'],
  arenaSubtitle:['AT FOOD CITY CENTER','#cbc0a5','#413c34'],
  prattTitle:['PRATT PAVILION','#a8ada3','#38423e'],
  museumTitle:['McCLUNG MUSEUM','#88583d','#d6c4a0'],
  lindseyTitle:['LINDSEY NELSON STADIUM','#945637','#f2e6ce'],
  baseballTitle:['TENNESSEE BASEBALL','#21332c','#eee6ce'],
  andersonTitle:['ANDERSON TRAINING CENTER','#a26547','#e6dac0'],
  hearingTitle:['HEARING AND SPEECH CENTER','#a57556','#e0d6c0'],
  rockyDining:['ROCKY TOP DINING HALL','#cfbda1','#5a4637'],
  hperTitle:['HEALTH PHYSICAL EDUCATION AND RECREATION','#b19271','#503f32'],
  reccenter:['RECSports','#9b6044','#f1e6d2'],
  aquaticsTitle:['ALLAN JONES INTERCOLLEGIATE AQUATIC CENTER','#afad9e','#474b45']
};
export function studentMaterials(THREE) {
  const materials={};
  for(const [key,[txt,bg,color]] of Object.entries(signDefinitions)){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=96;
    const g=canvas.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,1024,96);
    g.textAlign='center';g.textBaseline='middle';g.font='600 61px Arial, sans-serif';g.fillStyle=color;
    g.fillText(txt,512,51,970);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    materials[key]=new THREE.MeshLambertMaterial({map,vertexColors:true,side:THREE.DoubleSide});
  }
  return materials;
}
function sign(ctx,f,center,y,width,height,depth,key) {
  const l=center-width/2,r=center+width/2;
  const a=f.point(l,y,depth),b=f.point(r,y,depth),n=f.point(l,y,depth+1);
  const along=(n[2]-a[2])*(b[0]-a[0])-(n[0]-a[0])*(b[2]-a[2]);
  const left=along>0?0:1,right=1-left;
  ctx.batch.quad('walls-'+key,a,b,f.point(r,y+height,depth),f.point(l,y+height,depth),'#ffffff',[[left,0],[right,0],[right,1],[left,1]]);
}
function gable(ctx,f,center,w,eave,rise,depth,finish,front=.12) {
  const l=center-w/2,r=center+w/2,ridge=eave+rise;
  ctx.batch.tri('walls-unionMasonry',f.point(l,eave,front),f.point(r,eave,front),f.point(center,ridge,front),finish,[[0,0],[w/2.71,0],[w/5.42,rise/1.19]]);
  for(const side of [-1,1]){
    const edge=center+side*w/2;
    ctx.batch.quad('roofs',f.point(edge+side*.15,eave+.04,front+.20),f.point(center,ridge+.08,front+.20),f.point(center,ridge+.08,-depth),f.point(edge+side*.15,eave+.04,-depth),'#a96549');
    beam(ctx,f.point(edge,eave+.06,front+.23),f.point(center,ridge+.06,front+.23),.073,'#d9c6a9');
  }
  if(w>=6.5) {
    const half=Math.min(1.05,w*.11);
    glassBank(ctx,f,center-half,center+half,eave+.23,eave+Math.min(1.05,rise*.42)-(eave+.23),front+.08,'#48585b',3);
    slab(ctx,f,center-half-.16,center+half+.16,eave+.16,eave+.28,front+.16,front,'#ccbba1');
  }
}
function frontage(ctx,extra={}) {
  const {faces,entry,top}=ctx;const f=entry.face||faces[entry.index],l=f.length;
  const w=Math.min(extra.width||8,l*.89),u=Math.max(w/2,Math.min(l-w/2,l*entry.fraction));
  const base=Number.isFinite(entry.ground)?entry.ground:ctx.base;
  if(w<2.8)return;
  const h=Math.min(extra.height||7,top-base-.4);
  if(h<2.4)return;
  const isStone=extra.stone;
  slab(ctx,f,u-w/2,u+w/2,base+.12,base+h,.16,-.04,isStone?'#cfbca0':'#b98b65');
  const glassW=w*.77;
  glassBank(ctx,f,u-glassW/2,u+glassW/2,base+.20,h-.45,.21,extra.glass||'#516769',Math.max(2,Math.round(glassW/1.35)));
  slab(ctx,f,u-w*.52,u+w*.52,base+h-.14,base+h+.14,.57,-.14,'#c8bda4');
  return {f,u,w,y:base};
}
function residential(ctx) {
  const {building,faces,top,base,entry,profile}=ctx,id=building.id;
  if(profile.gable){
    const modern=['w1432368559','w1433410249','w1433410250','w1560047825'].includes(id);
    const own=entry.face||faces[entry.index];
    for(const f of faces){
      const l=f.length;if(l<5.8)continue;
      const eave=top+.05;
      const depth=modern?2.1:3.75,up=modern?1.25:2.5;
      // Pitched perimeter roofs leave the central mechanical court flat.
      ctx.batch.quad('roofs',f.point(0,eave,.18),f.point(l,eave,.18),f.point(l,eave+up,-depth),f.point(0,eave+up,-depth),'#976046');
      slab(ctx,f,0,l,eave-.20,eave+.03,.20,-.12,'#d8c9af');
      if(l>26){
        const count=Math.max(1,Math.floor(l/(modern?30:33)));
        for(let i=0;i<count;i++){
          const u=(i+.5)*l/count,w=Math.min(9.5,l/count*.57);
          gable(ctx,f,u,w,eave,modern?4.1:3.55,Math.min(6.7,l/4),'#e4cfba',.34);
          // End-bays are framed by pale masonry lines seen from the court.
          for(const side of [-1,1])slab(ctx,f,u+side*w*.5-.11,u+side*w*.5+.11,base+.58,eave+.04,.15,-.1,'#c9b49b');
        }
      } else if(l>10&&l<25&&modern){
        gable(ctx,f,l*.5,l*.79,eave,Math.min(5.6,l*.28),6.8,'#dbc2a5');
      }
      if(!modern && l>13 && l<36 && f!==own){
        panel(ctx,f,.15,l-.15,base+3.4,top-.22,.08,'#dbcab1');
        const cols=Math.floor(l/3.0),rows=Math.max(2,profile.stories-1);
        for(let row=0;row<rows;row++){
          const y=base+4.15+row*(top-base-3.6)/rows;
          for(let i=0;i<cols;i++){const c=(i+.5)*l/cols;glassBank(ctx,f,c-.56,c+.56,y,1.47,.13,'#5a6c6b',2);}
        }
      }
    }
    if(id===ROBINSON_ID){drawRobinsonEntrance(ctx);return;}
    const ent=frontage(ctx,{width:id==='w1076102659'?10.5:8.1,height:modern?6.7:5.55,stone:true});
    if(ent&&id==='w1076102659')sign(ctx,ent.f,ent.u,ent.y+4.75,ent.w*.82,.47,.60,'rockyDining');
    return;
  }
  if(id==='w155024621'){ // Hess has a long brick-and-glass slab above a recessed concrete arcade.
    for(const f of faces.filter(f=>f.length>21)){
      for(let level=1;level<8;level++){
        const y=base+(top-base)*level/8+.10;
        glassBank(ctx,f,.11,f.length-.11,y,Math.min(1.54,(top-base)/8*.48),.16,'#445d66',Math.round(f.length/2.95));
        slab(ctx,f,0,f.length,y-.18,y+.03,.28,-.04,'#9c7455');
      }
      for(let u=2.2;u<f.length-1.1;u+=5.5)slab(ctx,f,u-.28,u+.28,base+.02,base+3.25,.52,-.10,'#c5beb0');
    }
    return;
  }
  if(id==='w155024523'){
    for(const f of faces.filter(f=>f.length>20)){
      const block=f.length/4;
      for(let i=0;i<Math.round(f.length/block);i++){
        const u=i*block+block*.34;
        panel(ctx,f,u-.73,u+.73,base+1.8,top-.29,.16,'#3c4b47','walls-campusWindow');
        slab(ctx,f,u-.89,u-.74,base+1.2,top,.26,-.06,'#ac8d73');
      }
    }
    return;
  }
  if(id==='w393476057'){
    for(const f of faces.filter(f=>f.length>=12&&f.length<27)){
      const w=Math.min(f.length*.61,7.3),u=f.length*.49;
      glassBank(ctx,f,u-w*.5,u+w*.5,base+5.0,Math.max(2,top-base-6.2),.20,'#66818a',Math.ceil(w/1.32));
      for(let y=base+8;y<top-.6;y+=3.65)slab(ctx,f,u-w*.5-.1,u+w*.5+.1,y,y+.28,.31,-.04,'#c5b69e');
    }
    frontage(ctx,{width:6,height:6.8});return;
  }
  if(id==='w263693878'){
    const f=entry.face||faces[entry.index],u=f.length*entry.fraction,w=Math.min(13,f.length*.75),y=entry.ground+3.65;
    slab(ctx,f,u-w/2,u+w/2,y,y+.77,4.5,-.14,'#a56c49');
    for(const i of [-1,1]){const pos=f.point(u+i*(w/2-.42),entry.ground+1.85,4.0);ctx.box(pos[0],pos[1],pos[2],.66,3.72,.66,0,'#b6b0a2');}
  }
  if(id==='w489415656'){
    const f=entry.face||faces[entry.index],u=f.length*entry.fraction,w=Math.min(10.6,f.length*.98),b=entry.ground+3.43;
    for(let k=0;k<14;k++){
      const i=k/14,j=(k+1)/14,pt=(t,d)=>f.point(u+(t-.5)*w,b+Math.sin(Math.PI*t)*1.5,d);
      ctx.batch.quad('roofs',pt(i,.08),pt(j,.08),pt(j,2.93),pt(i,2.93),'#485654');
    }
  }
  if(id==='w515682140')frontage(ctx,{width:7.9,height:6.4,stone:true});
}

function museumEntrance(ctx) {
  const {batch}=ctx;
  const f=facesOf(ctx,[[262.99,198.43],[249.94,209.75],[249,208]])[0];
  // The museum's monumental limestone screen encloses three bays of fine bronze grille.
  const c=7.0,w=8.3,y=groundHeight(253.9,202.4);
  for(const side of [-1,1])slab(ctx,f,c+side*w/2-.24,c+side*w/2+.24,y,y+6.20,.27,-.32,'#d5c8ad');
  for(let k=0;k<3;k++){
    const u=c-w/2+(k+.5)*w/3;
    glassBank(ctx,f,u-w/6+.15,u+w/6-.15,y+.02,5.91,.09,'#4a5350',3);
    for(let v=.45;v<5.8;v+=.35){
      for(let col=-1;col<=1;col++){
        const a=u+col*.61;beam(ctx,f.point(a-.2,y+v,.19),f.point(a+.06,y+v+.22,.19),.026,'#ada68e');
      }
    }
    slab(ctx,f,u+w/6-.12,u+w/6+.08,y,y+6.18,.32,.1,'#d4c9ad');
  }
  slab(ctx,f,c-w*.56,c+w*.56,y+5.99,y+6.42,.41,.04,'#ded4bc');
  // Circular university seal casts a shallow relief above the tall grille.
  const sy=y+7.37,sx=c+.12;
  for(let k=0;k<28;k++){
    const p=(j,r)=>f.point(sx+r*Math.cos(j*Math.PI/14),sy+r*Math.sin(j*Math.PI/14),.24);
    batch.tri('structure',f.point(sx,sy,.24),p(k,.67),p(k+1,.67),'#c3b396');
    batch.quad('structure',p(k,.69),p(k+1,.69),p(k+1,.80),p(k,.80),'#dbd0b5');
  }
  const wface=ctx.faces[3];sign(ctx,wface,wface.length*.52,groundHeight(238.7,204.4)+3.5,Math.min(wface.length*.9,10.4),.63,.12,'museumTitle');
  // Monty, the duck-billed dinosaur outside the entrance. The ribs, vertebrae
  // and four planted feet are individual solids, seen in silhouette from the path.
  const ox=251.4,oz=196.4,base=groundHeight(ox,oz)+.18;
  const p=(s,side,h)=>[ox+s*.76+side*.65,base+h,oz+s*.65-side*.76];
  const back=[[-3.2,.85],[-2.4,1.35],[-1.3,1.75],[-.63,2.03],[.2,2.14],[1,1.91],[1.6,1.80],[2.17,1.77],[2.6,1.62]];
  for(let i=1;i<back.length;i++)beam(ctx,p(back[i-1][0],0,back[i-1][1]),p(back[i][0],0,back[i][1]),.060,'#665a44');
  for(let i=0;i<10;i++)for(const s of [-1,1]){
    const x=-.95+i*.24,h=2.02-.12*Math.abs(i-4)/6;
    beam(ctx,p(x,0,h),p(x+.06,s*.32,h-.20),.03,'#7b6e51');
    beam(ctx,p(x+.06,s*.32,h-.20),p(x+.07,s*.37,h-.54),.031,'#7b6e51');
    beam(ctx,p(x+.07,s*.37,h-.54),p(x+.17,s*.18,h-.78),.026,'#76694e');
  }
  for(const [x,knee] of [[-.72,-1.16],[1.22,.96]])for(const s of [-1,1]){
    const d=s*.26;beam(ctx,p(x,d,1.6),p(knee,d,.89),.082,'#706047');
    beam(ctx,p(knee,d,.89),p(x+s*.14,d,.20),.057,'#766b53');
    beam(ctx,p(x+s*.14,d,.20),p(x+.26+s*.14,d,.14),.049,'#71674e');
  }
  beam(ctx,p(2.02,0,1.88),p(2.69,0,1.70),.12,'#71614b');beam(ctx,p(2.3,0,1.61),p(2.74,0,1.61),.07,'#70634b');
}
export function addStudentDetails(ctx) {
  const id=ctx.building.id,prof=studentProfiles[id];if(!prof||prof.skip)return;
  if(prof.gable||['w155024523','w155024621','w263693878','w393476057','w489415656','w515682140'].includes(id)){residential(ctx);return;}
  if(id==='w155024535'){museumEntrance(ctx);return;}
  if(id==='w1472452250'){
    for(const f of ctx.faces.filter(f=>f.length>=6))for(let k=0;k<8;k++){
      const y=ctx.top-3.7*(k+1);
      glassBank(ctx,f,.10,f.length-.1,y+.55,2.19,.11,'#344a49',Math.max(2,Math.round(f.length/2.1)));
      slab(ctx,f,0,f.length,y-.23,y+.49,.64,-.08,'#b7b2a3');
    }
    return;
  }
  const main=ctx.entry.face||ctx.faces[ctx.entry.index];
  if(id==='w155024589'||id==='w155024554'){
    const edge=ctx.faces.filter(f=>f.length>24).sort((a,b)=>b.length-a.length)[0];
    if(edge) for(let u=2;u<edge.length-1.7;u+=4.6){
      const y=ctx.top-4.7;glassBank(ctx,edge,u-1.56,u+1.56,y,2.65,.14,'#6d8380',3);
    }
    if(id==='w155024589')sign(ctx,main,main.length*.52,ctx.entry.ground+5.3,Math.min(17,main.length*.86),.91,.24,'aquaticsTitle');
  } else if(id==='w155024537'){
    // The football complex presents different elevations at the north plaza
    // and the long lower street. Its northeast rotunda follows surveyed facets.
    const arc=ctx.faces.slice(39,45),base=groundHeight(243,354);
    for(const f of arc){
      slab(ctx,f,0,f.length,base+6.55,base+8.35,.24,-.1,'#a56848');
      glassBank(ctx,f,.12,f.length-.12,base+.23,6.3,.19,'#50605d',Math.max(2,Math.round(f.length/1.55)));
      for(const h of [1.85,4.18,8.28])slab(ctx,f,0,f.length,base+h,base+h+.13,.41,-.12,'#d3c7b0');
    }
    for(const i of [40,42,44]){
      const f=ctx.faces[i];slab(ctx,f,.03,.48,base,base+6.65,.74,-.08,'#b58a65');
    }
    const north=ctx.faces[46],x=north.length*.47;
    glassBank(ctx,north,x-4.2,x+4.2,ctx.entry.ground+.4,6.1,.2,'#5c7072',6);
    sign(ctx,north,x,ctx.entry.ground+7.01,Math.min(13,north.length*.91),.70,.24,'andersonTitle');
  } else if(id==='w489415655'){
    const g=ctx.entry.ground,w=Math.min(12.6,main.length*.84),u=main.length*.5;
    glassBank(ctx,main,u-w/2,u+w/2,g+.93,5.34,.20,'#5f716c',6);
    for(const s of [-1.0,-.33,.33,1.0])slab(ctx,main,u+s*w/2-.15,u+s*w/2+.15,g+.20,g+6.57,.44,-.13,'#ccbca3');
    slab(ctx,main,u-w/2-.4,u+w/2+.4,g+6.34,g+6.75,.48,-.12,'#b4a489');
    sign(ctx,main,u,g+5.8,w*.74,.43,.26,'hearingTitle');
  } else if(id==='w489415653'||id==='w155024576'||id==='w155024574'){
    const ent=frontage(ctx,{width:Math.min(12,main.length*.82),height:id==='w155024576'?13:8,glass:'#647d7e'});
    if(id==='w155024576'&&ent){
      const width=Math.min(20,main.length*.99),h=ctx.top;
      glassBank(ctx,main,ent.u-width/2+.34,ent.u+width/2-.34,ent.y+.38,h-ent.y-.84,.28,'#4f686c',Math.max(3,Math.round(width/1.55)));
      slab(ctx,main,ent.u-width/2-.30,ent.u+width/2+.30,h-.16,h+.24,1.80,-.1,'#3d4646');
      for(const side of [-1,1])slab(ctx,main,ent.u+side*ent.w/2-.1,ent.u+side*ent.w/2+.1,ent.y+.2,ctx.top,.48,-.05,'#cfbfa5');
    }
  } else if(id==='w155024560'||id==='w155024570'){
    if(id==='w155024570'){
      // The entrance is a bowed two-storey glazed drum. Its 14 short survey
      // faces carry wraparound mullions and the projecting circular metal eave.
      const curved=ctx.faces.slice(13,27),base=ctx.entry.ground;
      for(const f of curved){
        glassBank(ctx,f,0,f.length,base+.15,7.65,.22,'#547078',Math.max(1,Math.round(f.length/1.15)));
        for(const h of [3.7,5.12,6.49])slab(ctx,f,0,f.length,base+h,base+h+.22,.29,-.06,'#a2adab');
        slab(ctx,f,0,f.length,base+7.90,base+8.20,1.04,-.08,'#aeb5ad');
      }
    }
    const w=Math.min(main.length*.84,13);
    sign(ctx,main,main.length*.5,ctx.entry.ground+3.75,w,.75,.46,id==='w155024560'?'hperTitle':'reccenter');
  }
}

// The stadium and playing surface have separate mapped boundaries. Interpolating
// paired points between them preserves both foul lines and the asymmetric stands.
const ballparkSections=[[8,13],[7,11],[5,9],[4,8],[2,7],[0,5],[21,2],[20,1],[19,0],[18,31],[17,29],[16,25]];
const ballparkFloors=[];
const playingField=mappedLandcover.find(f=>f.id==='r17710178').ring;
const turfGrade=(x,z)=>30.74-(z-507)*.0064;
// The rendered terrain uses two triangles per five-metre survey cell. Along
// the backstop both that coarse surface and the native survey rise into the bank.
function terrainCellHeight(x,z){
  const sx=Math.floor(x/5)*5,sz=Math.floor(z/5)*5,u=(x-sx)/5,v=(z-sz)/5;
  const a=groundHeight(sx+5,sz),b=groundHeight(sx,sz+5);
  return u+v<1?groundHeight(sx,sz)*(1-u-v)+a*u+b*v:groundHeight(sx+5,sz+5)*(u+v-1)+a*(1-v)+b*(1-u);
}
function trackGrade(x,z){
  return Math.max(turfGrade(x,z)+.055,terrainCellHeight(x,z)+.105,groundHeight(x,z)+.051);
}
function rememberBallparkFloor(ring,y,front=false) {
  const data={ring,y,minX:Math.min(...ring.map(p=>p[0])),maxX:Math.max(...ring.map(p=>p[0])),minZ:Math.min(...ring.map(p=>p[1])),maxZ:Math.max(...ring.map(p=>p[1]))};
  if(front)ballparkFloors.unshift(data);else ballparkFloors.push(data);
}
function sportsPatch(ctx,ring,surface,color,key='structure') {
  if(ring.length<3)return;
  const tri=(a,b,c)=>{
    let pairs=[[a,b,c],[b,c,a],[c,a,b]];
    const longest=pairs.sort((u,v)=>Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])-Math.hypot(u[0][0]-u[1][0],u[0][1]-u[1][1]))[0];
    const [p,q,r]=longest;
    if(Math.hypot(q[0]-p[0],q[1]-p[1])>8.3){
      const mid=lerp(p,q,.5);tri(p,mid,r);tri(mid,q,r);return;
    }
    ctx.batch.tri(key,...[c,b,a].map(s=>at(s,surface(...s))),color);
  };
  const points=ring.map(s=>new ctx.THREE.Vector2(...s));
  for(const [i,j,k] of ctx.THREE.ShapeUtils.triangulateShape(points,[]))tri(ring[i],ring[j],ring[k]);
}
function clipStripe(ring,station) {
  const p=[];if(!ring.length)return p;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],sa=station(a),sb=station(b);
    if(sa>=0)p.push(a);
    if((sa>=0)!==(sb>=0))p.push(lerp(a,b,sa/(sa-sb)));
  }
  return p;
}
function sportsLine(ctx,a,b,width,surface,color) {
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)return;
  const dx=(b[1]-a[1])*width/(2*l),dz=-(b[0]-a[0])*width/(2*l);
  sportsPatch(ctx,[[a[0]+dx,a[1]+dz],[b[0]+dx,b[1]+dz],[b[0]-dx,b[1]-dz],[a[0]-dx,a[1]-dz]],surface,color);
}
function baseballDiamond(ctx,field,ground) {
  // The playing surface slopes slightly toward the outfield. Fit every overlay
  // to the same terrain function so the white paint stays above the brown turf.
  const surface=turfGrade,dirt=(x,z)=>surface(x,z)+.038,ink=(x,z)=>surface(x,z)+.067;
  const home=[51.55,507.6],point=(u,v)=>[home[0]+u*.9991+v*.0424,home[1]-u*.0424+v*.9991];
  const oval=(x,z,rx,rz,n=40)=>Array.from({length:n},(_,k)=>point(x+rx*Math.cos(k*2*Math.PI/n),z+rz*Math.sin(k*2*Math.PI/n)));
  const station=([x,z])=>x*.953-z*.303;
  const ext=field.map(station),start=Math.floor(Math.min(...ext)/7.5),end=Math.ceil(Math.max(...ext)/7.5);
  for(let i=start;i<end;i++){
    const stripe=clipStripe(clipStripe(field,p=>station(p)-i*7.5),p=>(i+1)*7.5-station(p));
    sportsPatch(ctx,stripe,surface,i%2?'#52863e':'#60924b');
  }
  const arc=[];
  for(let i=0;i<=36;i++){const a=(-55+i*110/36)*Math.PI/180;arc.push(point(29.05*Math.sin(a),18.44+29.05*Math.cos(a)));}
  sportsPatch(ctx,[point(-2.25,-2.15),point(-22.55,18.35),...arc,point(22.55,18.35),point(2.25,-2.15)],dirt,'#875b45');
  sportsPatch(ctx,[point(0,4.85),point(-14.58,19.4),point(0,33.95),point(14.58,19.4)],(x,z)=>dirt(x,z)+.012,'#477a38');
  sportsPatch(ctx,oval(0,18.44,2.75,2.75),ink,'#9e7051');
  sportsPatch(ctx,oval(0,0,4.12,4.12),dirt,'#92684b');
  for(const side of [-1,1]){
    const base=point(side*19.4,19.4);
    sportsLine(ctx,home,point(side*72.5,72.5),.145,ink,'#e9e8da');
    const p=(a,b)=>[base[0]+a,base[1]+b];
    sportsPatch(ctx,[p(-.26,-.26),p(.26,-.26),p(.26,.26),p(-.26,.26)],ink,'#eae8d9');
    const bat=[point(side*.46,-.95),point(side*1.69,-.95),point(side*1.69,1.02),point(side*.46,1.02)];
    for(let j=0;j<bat.length;j++)sportsLine(ctx,bat[j],bat[(j+1)%bat.length],.077,ink,'#ebe9db');
  }
  for(const depth of [0,38.8])sportsPatch(ctx,[point(-.25,depth),point(0,depth+.27),point(.25,depth),point(0,depth-.27)],ink,'#eceadd');
  sportsLine(ctx,point(-.31,18.44),point(.31,18.44),.15,(x,z)=>ink(x,z)+.021,'#e9e7d9');
  // A narrow warning track wraps the backstop and both sidelines. Its outer
  // edge meets the graded embankment at the foot of the padded retaining wall.
  const fieldCenter=[51.5,556];
  for(let i=0;i<field.length;i++){
    if(i>=8&&i<16)continue;
    const a=field[i],b=field[(i+1)%field.length];
    const inward=p=>lerp(p,fieldCenter,Math.min(.22,4.4/Math.hypot(p[0]-fieldCenter[0],p[1]-fieldCenter[1])));
    const a1=inward(a),b1=inward(b),span=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.30));
    function point(u,v){
      const p=lerp(lerp(a,b,u),lerp(a1,b1,u),v);
      return at(p,trackGrade(...p)+.035);
    }
    for(let j=0;j<span;j++)for(let k=0;k<4;k++){
      ctx.batch.quad('structure',point(j/span,k/4),point((j+1)/span,k/4),point((j+1)/span,(k+1)/4),point(j/span,(k+1)/4),'#92684e');
    }
  }
  const boundary=facesOf(ctx,field);
  for(let i=8;i<16;i++){
    const f=boundary[i],l=f.length;
    const warning=[field[i],field[i+1],lerp(field[i+1],home,.048),lerp(field[i],home,.048)];
    sportsPatch(ctx,warning,dirt,'#986c54');
    const n=Math.max(1,Math.ceil(l/3.7));
    for(let j=0;j<n;j++){
      const a=f.point(l*j/n,0),b=f.point(l*(j+1)/n,0),y=ground((a[0]+b[0])/2,(a[2]+b[2])/2);
      slab(ctx,f,l*j/n,l*(j+1)/n,y-.12,y+2.85,.04,-.22,j%2?'#344c3f':'#394f42');
      panel(ctx,f,l*j/n,l*(j+1)/n,y+2.82,y+2.94,.055,'#d5a94e');
    }
    if(i===12)slab(ctx,f,0,l,32.24,37.8,.10,-.19,'#2c3c35');
  }
  for(const idx of [8,16]){
    const p=field[idx],y=ground(...p);beam(ctx,at(p,y),at(p,y+12.2),.105,'#ddad38');
  }
}
function standLevel(ctx,frontA,frontB,backA,backB,rows,frontY,rise,seatColor,record=true){
  // Sections have concrete treads, dark-green seats, and continuous clear
  // concrete aisles between banks. Each bank follows its own survey angle.
  const point=(u,v)=>lerp(lerp(frontA,frontB,u),lerp(backA,backB,u),v);
  const length=Math.hypot(frontB[0]-frontA[0],frontB[1]-frontA[1]);
  const n=Math.max(1,Math.round(length/10)),bay=1/n,aisle=Math.min(.08,.67/Math.max(length,1));
  const q=(u,v,y)=>at(point(u,v),y);
  for(let i=0;i<rows;i++){
    const v=i/rows,next=(i+1)/rows,y=frontY+i*rise;
    ctx.batch.quad('structure',q(0,v,y-rise),q(1,v,y-rise),q(1,v,y),q(0,v,y),'#99978b');
    ctx.batch.quad('structure',q(0,v,y),q(0,next,y),q(1,next,y),q(1,v,y),'#b6b3a3');
    for(let j=0;j<n;j++){
      const a=j*bay+aisle,b=(j+1)*bay-aisle,t=(i+.56)/rows;
      ctx.batch.quad('structure',q(a,(i+.2)/rows,y+.21),q(a,t,y+.21),q(b,t,y+.21),q(b,(i+.2)/rows,y+.21),seatColor);
      ctx.batch.quad('structure',q(a,t,y+.21),q(a,(i+.66)/rows,y+.62),q(b,(i+.66)/rows,y+.62),q(b,t,y+.21),seatColor);
    }
    if(record){
      const ring=[point(0,v),point(0,next),point(1,next),point(1,v)];
      rememberBallparkFloor(ring,y);
    }
  }
}
function stadia(ctx,field,outer,ground){
  const sections=ballparkSections.map(([inIdx,outIdx])=>[field[inIdx],outer[outIdx]]);
  const railing=(a,b,h)=>{beam(ctx,at(a,h+.93),at(b,h+.93),.04,'#83867c');};
  for(let i=0;i<sections.length-1;i++){
    const [a,c]=sections[i],[b,d]=sections[i+1],u=(t)=>lerp(a,c,t),v=(t)=>lerp(b,d,t);
    const f=facesOf(ctx,[c,d,b,a])[0],l=f.length,main=i>=2&&i<=9;
    const rows=main?17:13,lo=32.38,step=.39,concourse=lo+step*(rows-1);
    // The first row is above a field-side padded retaining wall. This also
    // clears the older raised earth embankment on the surveyed first-base side.
    const front=facesOf(ctx,[u(.025),v(.025),v(.60),u(.60)])[0];
    panel(ctx,front,0,front.length,29.0,lo,.02,'#425347');
    slab(ctx,front,0,front.length,lo-.16,lo+.01,.055,-.10,'#a7a69a');
    standLevel(ctx,u(.025),v(.025),u(.60),v(.60),rows,lo,step,'#3c4c40');
    const deck=[u(.59),u(.96),v(.96),v(.59)];cap(ctx,deck,concourse+.03,'#b9b6a8');
    rememberBallparkFloor(deck,concourse+.03);
    if(main){
      const upper=concourse+3.1;
      standLevel(ctx,u(.45),v(.45),u(.72),v(.72),5,upper,.46,'#485145',false);
      const roof=upper+8.3;
      const club=[u(.71),u(.96),v(.96),v(.71)];
      const fs=facesOf(ctx,club);
      for(const face of [fs[1],fs[3]]){
        glassBank(ctx,face,0,face.length,upper+1.85,3.18,.035,'#4e6263',Math.max(2,Math.round(face.length/1.65)));
        slab(ctx,face,0,face.length,upper+4.98,upper+6.12,.18,-.12,'#565650');
        slab(ctx,face,0,face.length,upper+1.15,upper+1.85,.20,-.05,'#706556');
      }
      const overhang=[u(.36),u(.985),v(.985),v(.36)];
      cap(ctx,overhang,roof,'#827e70');cap(ctx,overhang,roof-.30,'#b68e55');
      for(const face of facesOf(ctx,overhang))panel(ctx,face,0,face.length,roof-.3,roof,.005,'#4d4c45');
      for(let j=0;j<Math.max(1,Math.round(l/5.5));j++){
        const t=(j+.5)/Math.max(1,Math.round(l/5.5));const post=lerp(u(.79),v(.79),t);
        beam(ctx,at(post,concourse),at(post,roof-.26),.15,'#574f42');
        beam(ctx,at(post,roof-.40),at(lerp(u(.36),v(.36),t),roof-.4),.123,'#514d43');
      }
    }
    // The public facade is set inside the surveyed stadium property line.
    // Gate 1's open portal is modeled separately at home plate.
    if(i!==5){
      const t=Math.max(1,Math.round(l/7)),gym=main?concourse+4.4:concourse+.9;
      const low=ground(...lerp(c,d,.5))-.1;
      for(let j=0;j<t;j++){
        const s=l*j/t,e=l*(j+1)/t;
        slab(ctx,f,s+.12,Math.min(s+1.05,e),Math.min(low,concourse)-1,gym,-.75,-1.92,'#9f6447');
        if(main&&gym>low+.9){
          panel(ctx,f,s+1.05,e-.1,gym-.68,gym,-.80,'#a46a4b','walls-unionMasonry');
          if(j%3===1)glassBank(ctx,f,s+1.12,e-.17,low+.16,Math.max(1.1,gym-low-1.5),-1.18,'#566664');
        }
      }
      railing(u(.955),v(.955),concourse+.04);
    }
    if(i>=2&&i<=8){
      const p=u(.018),max=lo+9.20;
      beam(ctx,at(p,lo),at(p,max),.076,'#73776b');
      beam(ctx,at(p,max),at(v(.018),max),.019,'#66695c');
    }
  }
  // Brick gateway facing Pat Head Summitt Street. Pale stone piers continue
  // down to the ticket windows, with an inset checkerboard above each window.
  const gateFaces=facesOf(ctx,[outer[4],outer[3],outer[2],outer[5]]);
  const f=gateFaces[0],l=f.length,mid=l/2,groundY=35.28,top=50.34;
  for(const side of [-1,1]){
    const center=mid+side*5.5;
    slab(ctx,f,center-1.7,center+1.7,groundY-.28,top+1.05,.19,-2.1,'#a06147');
    slab(ctx,f,center-1.74,center+1.74,groundY-.28,groundY+2.82,.23,.13,'#c9bca6');
    slab(ctx,f,center-1.73,center+1.73,top,top+1.16,.23,-2.01,'#d3c6b2');
    slab(ctx,f,center-.15,center+.15,groundY+7.26,top-.85,.23,.13,'#d3c3a4');
    glassBank(ctx,f,center-1.02,center+1.02,groundY+.68,1.28,.27,'#4f605b',2);
    for(let r=0;r<2;r++)for(let c=0;c<5;c++)if((r+c)%2===0)panel(ctx,f,center-1.125+c*.45,center-.675+c*.45,groundY+3.32+r*.45,groundY+3.77+r*.45,.23,'#d4c5a9');
  }
  slab(ctx,f,mid-4.2,mid+4.2,top-.1,top+1.75,.24,-2.16,'#cfc3ac');
  glassBank(ctx,f,mid-3.79,mid+3.79,groundY+9.33,top-groundY-9.41,-.34,'#546260',4);
  slab(ctx,f,mid-3.78,mid+3.78,groundY+5.74,groundY+6.0,2.29,-1.45,'#555248');
  for(const k of [-2,-1,0,1,2])beam(ctx,f.point(mid+k*.82,groundY+6.03,2.23),f.point(mid+k*.82,groundY+7.08,-.15),.035,'#565951');
  sign(ctx,f,mid,top+.30,7.72,.82,.27,'lindseyTitle');
  // The central gate aligns with the break between the brick piers. The broad
  // run climbs from the street-side portal to the main open concourse.
  const target=32.38+.39*16,steps=20,run=.36,stairWidth=5.8;
  for(const [d0,d1,y] of [[1.2,-1.6,groundY],[-1.6-steps*run,-14.0,target]]){
    const rr=[[mid-stairWidth/2,d0],[mid+stairWidth/2,d0],[mid+stairWidth/2,d1],[mid-stairWidth/2,d1]].map(([u,d])=>f.point(u,y,d));
    ctx.batch.quad('structure',...rr,'#b3aa9c');
    rememberBallparkFloor(rr.map(p=>[p[0],p[2]]),y,true);
  }
  for(let j=0;j<steps;j++){
    const y=groundY+(target-groundY)*(j+1)/steps,d0=-1.60-j*run,d1=d0-run;
    const a=f.point(mid-stairWidth/2,y,d0),b=f.point(mid+stairWidth/2,y,d0),c=f.point(mid+stairWidth/2,y,d1),d=f.point(mid-stairWidth/2,y,d1);
    ctx.batch.quad('structure',a,b,c,d,'#b2a99a');
    const delta=(target-groundY)/steps;
    ctx.batch.quad('structure',[a[0],y-delta,a[2]],[b[0],y-delta,b[2]],b,a,'#928b7e');
    const rr=[a,b,c,d].map(p=>[p[0],p[2]]);
    rememberBallparkFloor(rr,y,true);
  }
  // Long outfield video board, two elevated light bars and right-field seating.
  const score=facesOf(ctx,[field[14],field[15],outer[24],outer[23]])[0];
  const u=score.length*.56;
  for(const k of [-6.1,6.1]){const a=score.point(u+k,30.3,-1.84);beam(ctx,a,[a[0],43.25,a[2]],.19,'#62645a');}
  slab(ctx,score,u-8.65,u+8.65,34.25,43.7,-1.55,-2.09,'#38403a');
  panel(ctx,score,u-8.26,u+8.26,34.66,42.16,-1.53,'#566b59');sign(ctx,score,u,42.23,16.52,1.10,-1.50,'baseballTitle');
  for(const [a,b] of [[14,15],[15,16]]){
    const c=field[a],d=field[b],c2=lerp(c,outer[a===14?22:24],.77),d2=lerp(d,outer[b===15?24:25],.77);
    standLevel(ctx,lerp(c,c2,.13),lerp(d,d2,.13),c2,d2,8,33.0,.36,'#73786c',false);
  }
  for(const [i,j] of [[3,8],[9,30],[0,12],[10,27]]){
    const a=sections[i][0],b=outer[j],q=lerp(a,b,.84),y=ground(...q),f=facesOf(ctx,[a,b,[b[0]+1,b[1]-1]])[0];
    beam(ctx,at(q,y),at(q,56.0),.195,'#92958b');
    const face={point:(u,h,d=0)=>[q[0]+f.nx*u+f.dx*d,h,q[1]+f.nz*u+f.dz*d]};
    slab(ctx,face,-2.73,2.73,54.5,55.92,.14,-.14,'#727b70');
    for(let h=0;h<2;h++)for(let k=-2;k<=2;k++)panel(ctx,face,k-.36,k+.36,54.54+h*.65,55.03+h*.65,.17,'#d9d5bf');
  }
}
function barksdale(ctx,ring,ground){
  // The six blue courts share a surveyed fenced rectangle but each has separate
  // singles/doubles sidelines, service boxes, posts and a slightly sagging net.
  const court=(u,v)=>lerp(lerp(ring[1],ring[2],u),lerp(ring[0],ring[3],u),v);
  const apron=(x,z)=>ground(x,z)+.145,surface=(x,z)=>apron(x,z)+.025,ink=(x,z)=>apron(x,z)+.05;
  sportsPatch(ctx,ring,apron,'#5a795d');
  for(let i=0;i<6;i++){
    const u=(i+.5)/6,loc=(x,y)=>court(u+x/108,.5+y/38.4);
    const r=[loc(-5.485,-11.885),loc(5.485,-11.885),loc(5.485,11.885),loc(-5.485,11.885)];
    sportsPatch(ctx,r,surface,'#47778a');
    for(const x of [-5.485,-4.115,4.115,5.485])sportsLine(ctx,loc(x,-11.885),loc(x,11.885),.094,ink,'#e9e7d6');
    for(const y of [-11.885,11.885,-6.40,6.40]){
      const width=Math.abs(y)>10?5.485:4.115;
      sportsLine(ctx,loc(-width,y),loc(width,y),.094,ink,'#e9e7d6');
    }
    sportsLine(ctx,loc(0,-6.40),loc(0,6.40),.083,ink,'#ece9dc');
    const l=loc(-6.35,0),m=loc(0,0),rgt=loc(6.35,0);
    for(const p of [l,rgt])beam(ctx,at(p,ground(...p)),at(p,ground(...p)+1.24),.044,'#494e45');
    for(const [a,b] of [[l,m],[m,rgt]]){
      const h=p=>ground(...p)+(p===m?1.05:1.20);
      ctx.batch.quad('structure',at(a,apron(...a)+.12),at(b,apron(...b)+.12),at(b,h(b)),at(a,h(a)),'#434f4a');
      beam(ctx,at(a,h(a)),at(b,h(b)),.027,'#d3d2bd');
    }
  }
}
export function addSportsGrounds(THREE,batch,landcover,buildings,ground) {
  const ctx={THREE,batch},field=landcover.find(a=>a.id==='r17710178'),park=landcover.find(a=>a.id==='w109698207');
  ballparkFloors.length=0;
  if(field&&park){baseballDiamond(ctx,field.ring,ground);stadia(ctx,field.ring,park.ring,ground);}
  const tennis=landcover.find(a=>a.id==='w310687699');if(tennis)barksdale(ctx,tennis.ring,ground);
}
