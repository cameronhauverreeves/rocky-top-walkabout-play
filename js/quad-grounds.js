// Hess courtyard and the Johnson–Ward plaza. Plan coordinates are metres along
// the mall (u) and toward Melrose Avenue (v), from the southwest work-site corner.
// The Compton site boundary is mapped; building masses were traced from the slab
// survey and checked against UT's October 2026 dry-in photographs and elevations.
import { landcover } from './geography.js';
import { inPolygon } from './campus-surfaces.js';
import { facade } from './library-union-masonry.js';

const map=(u,v)=>[-82+.745*u-.667*v,20-.667*u-.745*v];
const localRing=points=>points.map(p=>map(...p));
const area=(type,ring)=>({type,ring:localRing(ring)});
const disk=(x,z,r)=>Array.from({length:64},(_,i)=>{
  const a=i*Math.PI/32;return [x+r*Math.cos(a),z+r*Math.sin(a)];
});
const wings=[[2.6,1.5,50.1,20.9],[47.5,16,69.5,65.4]];
const glassLink=[[67,24],[87.5,24],[87.5,47],[67,47]];
const roundWing=[[82,15],[91,16],[95.5,19.2],[97.5,23.3],[98,31],[96,41.5],[93,49.5],
  [89.6,54.6],[86.7,56.3],[83.1,55.7],[81.3,52.1],[80.3,44.8],[79.3,29.3],[79.7,19.4]];
export const quadMapBuildings=[
  ...wings.map(([u,v,r,s])=>[[u,v],[r,v],[r,s],[u,s]]),glassLink,roundWing
].map(ring=>({type:'university',name:'Compton Center for Student Success',ring:localRing(ring)}));
const works=landcover.find(a=>a.id==='w1472774764');
const center=[-31.3,-5.14];
const courtWalk=[[-20.5,51],[-19.8,46.3],[-14.2,41.6],[-6.9,30.9],[-3.3,17.5],[-2.8,-12.2]];
const southBed=[[-37.7,15.4],[-8.2,15.4],[-7.1,17.9],[-8.8,23.7],[-13.6,29.2],
  [-19.4,32.3],[-24.8,31.2],[-30.1,32.4],[-36.6,29.2]];
const northBed=[[-26.6,57.9],[-1,57.9],[-1,37.2],[-7.2,37.0],[-12.5,44.1],[-18.6,48.7],[-23,50.2]];
const westBed=[[-38.0,31.5],[-33.9,32.5],[-30,36.0],[-28.5,39.6],[-30.3,42.6],[-37.9,45.8]];
export const quadCover=[
  area('pavers',[[-38,15],[-7.8,15],[-5.5,-9.5],[-.6,-9.2],[1.2,35.3],[1,58],[-30.3,58],[-30.3,54.7],[-38,54.7]]),
  ...[southBed,northBed,westBed].map(r=>({...area('mulch',r),id:'hess-court-bed'})),
  area('grass',[[-7.4,15.5],[-4.9,15.5],[-4.3,-9.9],[-7.4,-9.9]]),
  {type:'pavers',ring:disk(...center,15.0)},
  {type:'mulch',ring:disk(...center,4.35)},
  {...works,type:'gravel'},
  area('soil',[[25,21],[45,21],[46,56],[24,55],[21,51],[15,51],[14.6,39],[15.2,30]]),
];
export function quadWorksBlocked(x,z) {
  if (Math.hypot(x-center[0],z-center[1])<4.17) return true;
  return x>=-107&&x<5&&z>=-95&&z<28&&inPolygon(x,z,works);
}
// The obsolete Melrose interior cut-through and its old north-side spur.
export const quadClosesPath=id=>id==='w1353381928'||id==='w1353386157';

function makeShell(batch,terrain) {
  const shellFaces={quad:batch.quad,finishWalls:[]};
  const base=terrain(...map(71,42)),brick='walls-exteriorBrick',black='#3e4241';
  const pt=(u,v,y)=>{const [x,z]=map(u,v);return [x,base+y,z];};
  function plane(key,a,b,c,d,tint){batch.quad(key,...[a,b,c,d].map(p=>pt(...p)),tint);}
  function wing(u0,v0,u1,v1,rows,gableAlongU,firstFloor,bayCount) {
    const uv=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],eave=firstFloor+rows*4.33,cap='#c9bbaa';
    const foundation=Math.min(...uv.map(p=>terrain(...map(...p))-base))-.35;
    for(let i=0;i<4;i++){
      const a=uv[i],b=uv[(i+1)%4],f=facade(shellFaces,map(...a),map(...b));
      const length=f.length,isEnd=(i%2===1)===gableAlongU,panels=isEnd?3:bayCount;
      f.panel(0,length,base+foundation,base+eave,0,brick,'#a47460',[[0,0],[length/3,0],[length/3,(eave-foundation)/1.45],[0,(eave-foundation)/1.45]]);
      const margin=isEnd?1.95:1.0,span=(length-2*margin)/panels,gap=isEnd?1.02:.5;
      for(let bay=0;bay<panels;bay++){
        const l=margin+bay*span+gap/2,r=margin+(bay+1)*span-gap/2;
        const lo=base+firstFloor+.55,hi=base+eave-1.0;
        f.panel(l,r,lo,hi,.04,'walls-campusWindow',bay%3===1?'#465b63':'#50646b');
        f.panel((l+r)/2-.055,(l+r)/2+.055,lo,hi,.085,'structure',black);
        for(let n=1;n<rows;n++) f.panel(l,r,base+firstFloor+4.33*n-.42,base+firstFloor+4.33*n+.14,.09,'structure',black);
      }
      f.band(0,length,base+eave-.18,base+eave+.03,.14,cap);
      if(isEnd){
        const tip=f.point(length/2,base+eave+4.75);
        batch.tri(brick,f.point(0,base+eave),f.point(length,base+eave),tip,'#a47460',[[0,0],[length/3,0],[length/6,3.2]]);
        f.panel(length/2-.10,length/2+.10,base+eave+.13,base+eave+3.45,.06,'structure','#e1d0bb');
      }
    }
    const m=(u0+u1)/2,n=(v0+v1)/2;
    const ridges=gableAlongU?[[[u0,n],[u1,n]],[[u1,n],[u0,n]]]:[[[m,v1],[m,v0]],[[m,v0],[m,v1]]];
    const eaves=gableAlongU?[[uv[0],uv[1]],[uv[2],uv[3]]]:[[uv[3],uv[0]],[uv[1],uv[2]]];
    for(let i=0;i<2;i++){
      const [a,b]=eaves[i],[r,s]=ridges[i];
      plane('structure',[...a,eave],[...b,eave],[...s,eave+4.75],[...r,eave+4.75],i?'#8c837e':'#827b78');
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.floor(len/.65);
      for(let j=1;j<count;j++){
        const t=j/count,du=(b[0]-a[0])/len*.029,dv=(b[1]-a[1])/len*.029;
        const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,rx=r[0]+(s[0]-r[0])*t,rz=r[1]+(s[1]-r[1])*t;
        plane('structure',[x,z,eave+.032],[x+du,z+dv,eave+.032],[rx+du,rz+dv,eave+4.78],[rx,rz,eave+4.78],'#a39d97');
      }
    }
  }
  wing(...wings[0],3,true,0,8);
  wing(...wings[1],4,false,-1.1,9);

  // Curtain-wall link above the passage; lower, rounded volume toward Hodges.
  const glassLoop=(ring,lo,hi,ribs)=>{
    const centerU=ring.reduce((n,p)=>n+p[0],0)/ring.length,centerV=ring.reduce((n,p)=>n+p[1],0)/ring.length;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],f=facade(shellFaces,map(...a),map(...b));
      f.panel(0,f.length,base+lo,base+hi,0,'walls-campusWindow','#54656b');
      const count=Math.max(1,Math.round(f.length/ribs));
      for(let j=0;j<count;j++)f.panel(j*f.length/count,j*f.length/count+.11,base+lo,base+hi,.045,'structure','#383b3c');
      for(let y=lo+2.25;y<hi-.16;y+=2.25)f.panel(0,f.length,base+y-.045,base+y+.045,.049,'structure','#434747');
      f.panel(0,f.length,base+hi-.23,base+hi+.10,.07,'structure','#6a6660');
      batch.tri('structure',pt(...a,hi),pt(...b,hi),pt(centerU,centerV,hi),'#b8b6af');
      batch.tri('structure',pt(...b,lo),pt(...a,lo),pt(centerU,centerV,lo),'#6c6760');
    }
  };
  glassLoop(glassLink,6.0,13.65,1.66);
  glassLoop(roundWing,-2.0,6.6,2.15);
}

function addWorksFence(batch,sticks,terrain){
  const ring=works.ring;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];
    if(i<6)continue; // against the Hess wing
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(len/2.55));
    for(let j=0;j<n;j++){
      const point=(t,h)=>{const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;return [x,terrain(x,z)+h,z];};
      const k=j/n,l=(j+1)/n;
      batch.quad('structure',point(k,.19),point(l,.19),point(l,1.87),point(k,1.87),j%4?'#555b57':'#60655f');
      sticks.push([point(k,.06),point(k,1.99),.038,'#989d96'],[point(k,1.92),point(l,1.92),.027,'#999e98']);
    }
  }
}

function addCourt(batch,sticks,terrain) {
  function ground(u,v,lift=0){const [x,z]=map(u,v);return [x,terrain(x,z)+lift,z];}
  // The broad concrete route curves through a red brick court between planted beds.
  const walk=courtWalk.map(([u,v],i)=>{
    const a=courtWalk[Math.max(0,i-1)],b=courtWalk[Math.min(courtWalk.length-1,i+1)],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const w=i<3?2.35:1.63,du=-(b[1]-a[1])/len*w,dv=(b[0]-a[0])/len*w;
    return [[u+du,v+dv],[u-du,v-dv]];
  });
  for(let i=1;i<walk.length;i++){
    const r=[walk[i-1][0],walk[i][0],walk[i][1],walk[i-1][1]];
    batch.quad('concrete',...r.map(p=>ground(...p,.205)),'#d2d0c6',r.map(([u,v])=>[u/3.2,v/3.2]));
  }
  const rim=(r,h)=>{
    for(let i=0;i<r.length;i++){
      const a=r[i],b=r[(i+1)%r.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/2);
      const pu=(b[1]-a[1])/len*.29,pv=-(b[0]-a[0])/len*.29;
      for(let j=0;j<n;j++){
        const s=j/n,t=(j+1)/n,along=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
        const p=along(s),q=along(t),o=[q[0]+pu,q[1]+pv],m=[p[0]+pu,p[1]+pv];
        batch.quad('walls-exteriorBrick',ground(...p,.01),ground(...q,.01),ground(...q,h),ground(...p,h),'#96715e',
          [[0,0],[len/n/3,0],[len/n/3,h/1.45],[0,h/1.45]]);
        batch.quad('structure',ground(...p,h),ground(...q,h),ground(...o,h),ground(...m,h),'#bcaa93');
      }
    }
  };
  rim(westBed,.42);rim(northBed,.32);rim(southBed,.39);
  for(const [u,v]of [[-20.8,35.7],[-24.8,39.1],[-26.0,32.8]]){
    const y=ground(u,v)[1]+.85,nn=12,p=(radius,k)=>{const [x,z]=map(u+radius*Math.cos(Math.PI*2*k/nn),v+radius*Math.sin(Math.PI*2*k/nn));return [x,y,z];};
    for(let i=0;i<nn;i++)batch.tri('structure',p(0,0),p(.56,i),p(.56,i+1),'#414844');
    sticks.push([ground(u,v),p(0,0),.07,'#424940']);
    for(const side of [-1,1]){
      const cu=u+.92*side,r=.25,y0=ground(cu,v)[1]+.46;
      const corners=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([du,dv])=>{const [x,z]=map(cu+du,v+dv);return[x,y0,z];});
      batch.quad('structure',...corners,'#46504a');
      for(const a of corners)sticks.push([[a[0],a[1]-.45,a[2]],a,.024,'#48504a']);
    }
  }
}

function addWhirlwind(batch,sticks,terrain){
  // Alice Aycock's A Startling Whirlwind of Opportunity. The artist gives
  // a 9.14 m span and 6.35 m height: https://www.aaycock.com/a-startling-whirlwind-of-opportunity-2009
  const [x,z]=center,y=terrain(x,z);
  const at=(r,t,h)=>[x+r*Math.cos(t),y+h,z+r*Math.sin(t)];
  const n=96;
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
    batch.quad('structure',at(2.76,a,-1.0),at(2.76,b,-1.0),at(2.76,b,.37),at(2.76,a,.37),'#aaa494');
    batch.tri('structure',at(0,0,.38),at(2.77,b,.38),at(2.77,a,.38),'#bbb6a8');
  }
  for(let turn=0;turn<3;turn++){
    const layers=turn===2?2.25:1.55,steps=Math.ceil(layers*72);
    function point(s,edge){
      const a=(s*layers+.37*turn)*Math.PI*2,centerRadius=(turn===2?1.62:1.22)+1.9*Math.sin(s*Math.PI*.78)+turn*.22;
      const radius=centerRadius+edge*(.44-.12*s);
      const h=.48+5.16*s+.27*Math.sin(2*a+turn)-.19*edge;
      return [x+(.88+.08*turn)*radius*Math.cos(a)+.52*s,
        y+h,z+radius*Math.sin(a)-.34*s];
    }
    for(let i=0;i<steps;i++){
      const a=i/steps,b=(i+1)/steps,p=point(a,-1),q=point(b,-1),r=point(b,1),s=point(a,1);
      batch.quad('structure',p,q,r,s,turn===1?'#b6bcb9':'#c6c9c6');
      batch.quad('structure',s,r,[r[0],r[1]-.09,r[2]],[s[0],s[1]-.09,s[2]],'#929c9c');
    }
  }
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+.29;sticks.push([at(2.35,a,.4),at(1.7,a,4.87),.065,'#a5adab']);
  }
  const tip=[x+3.97,y+6.35,z+.34];sticks.push([[x+1.55,y+5.42,z-1.14],tip,.075,'#d0d4cd']);
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;sticks.push([tip,[tip[0]+.29*Math.cos(a),tip[1]+.31*Math.sin(a),tip[2]+.16*Math.cos(2*a)],.025,'#d8d8ce']);}
}

export function addQuadGrounds(batch,sticks,terrain) {
  makeShell(batch,terrain);
  addWorksFence(batch,sticks,terrain);
  addCourt(batch,sticks,terrain);
  addWhirlwind(batch,sticks,terrain);
}
