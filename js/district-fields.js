// Site dimensions come from the campus survey and mapped field boundaries.
// The finishes and markings follow Tennessee Athletics' LaPorte facility photos
// and the RecSports outdoor facilities gallery. All offsets and widths are metres.
import { landcover } from './geography.js';

const sites = new Map(landcover.map(area => [area.id, area]));
const track = sites.get('r14212100');
const football = [sites.get('w155024641'), sites.get('w155024643')];
const recreation = sites.get('w155024639');
const courtApron = sites.get('w155024640');
const courts = landcover.filter(area => area.tags?.sport === 'tennis' && area.id !== 'w310687699');
const beach = sites.get('w1432368560');
const pool = sites.get('w155024644');
const stands = landcover.filter(area => area.type === 'bleachers');
const mix = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
const length = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
const trackPoint = (x,z) => [-209.48+.7527*x+.6584*z,342.94-.6584*x+.7527*z];
const infieldOutline = [[-42.2,-19.2],[-38.8,-24.4],[-30,-24.9],[-10,-24.3],[8,-22.8],
  [42.8,-23.1],[46.0,-21.4],[47.3,-17.3],[47.3,20.7],[44.3,24.9],
  [41.5,25.7],[-39.4,25.6],[-42.0,23.2],[-42.5,20.0]];
const infield = infieldOutline.map(([x,z])=>trackPoint(x,z));
const mapped = (area,type) => ({ring:area.ring,holes:area.holes,type});

// The hole in the track relation is the inside running rail. The jumping
// runways, throwing pads and grey D zones occupy much of the space inside it.
export const fieldCover = [
  {type:'track',ring:track.ring}, {type:'sport',ring:infield},
  mapped(recreation,'sport'),...football.map(area=>mapped(area,'sport')),
  mapped(courtApron,'concrete'), ...courts.map(area=>mapped(area,'track')),
  mapped(beach,'sand'), ...landcover.filter(area=>area.type==='swimming_pool').map(area=>mapped(area,'water')),
  ...stands.map(area=>mapped(area,'concrete')),
  mapped(sites.get('w268221736'),'sport')
];

function courtFrame(ring) {
  let pts = ring.slice(0,4);
  if(length(pts[0],pts[1])>length(pts[0],pts[3]))pts=[pts[0],pts[3],pts[2],pts[1]];
  return (u,v)=>mix(mix(pts[0],pts[1],u),mix(pts[3],pts[2],u),v);
}

// Marking strips are built in short pieces so all painted lines and border
// courses follow the exact terrain triangles that support them at walking height.
function drawingTools(batch,height) {
  const at = (p,offset) => [p[0],height(...p)+offset,p[1]];
  function patch(corners,color,key='mark',offset=.030) {
    const uCount=Math.max(1,Math.ceil(length(corners[0],corners[1])/2.5));
    const vCount=Math.max(1,Math.ceil(length(corners[0],corners[3])/2.5));
    const point=(u,v)=>mix(mix(corners[0],corners[1],u),mix(corners[3],corners[2],u),v);
    for(let i=0;i<uCount;i++)for(let j=0;j<vCount;j++){
      const x=i/uCount,z=j/vCount,xx=(i+1)/uCount,zz=(j+1)/vCount;
      const ring=[point(x,z),point(x,zz),point(xx,zz),point(xx,z)];
      batch.quad(key,...ring.map(p=>at(p,offset)),color,ring.map(([px,pz])=>[px/2,pz/2]));
    }
  }
  function line(a,b,width,color='#f5f2e6',offset=.051) {
    const len=length(a,b);
    if(len<.001)return;
    const x=(b[1]-a[1])*width/(2*len),z=(a[0]-b[0])*width/(2*len);
    patch([[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]],color,'mark',offset);
  }
  function ring(points,width,color,offset) {
    for(let i=0;i<points.length;i++)line(points[i],points[(i+1)%points.length],width,color,offset);
  }
  function circle(c,r,width,color) {
    ring(Array.from({length:48},(_,i)=>[c[0]+Math.cos(i*Math.PI/24)*r,c[1]+Math.sin(i*Math.PI/24)*r]),width,color);
  }
  function post(p,h,r,color) {
    for(let i=0;i<6;i++){
      const a=Math.PI*i/3,b=Math.PI*(i+1)/3;
      const one=[p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r],two=[p[0]+Math.cos(b)*r,p[1]+Math.sin(b)*r];
      batch.quad('structure',at(one,0),at(two,0),at(two,h),at(one,h),color);
    }
  }
  function net(a,b,h,drop) {
    post(a,h+.10,.054,'#505753');post(b,h+.10,.054,'#505753');
    const bottom = h>1.5?h-1.0:.16;
    for(let i=0;i<8;i++){
      const p=mix(a,b,i/8),q=mix(a,b,(i+1)/8);
      const py=h-drop*Math.sin(i*Math.PI/8),qy=h-drop*Math.sin((i+1)*Math.PI/8);
      // Open mesh reads as netting from either side at eye level.
      batch.quad('mark',at(p,py-.040),at(q,qy-.040),at(q,qy),at(p,py),'#deddd4');
      for(let k=1;k<10;k++){
        const f=k/10,lp=bottom+(py-bottom)*f,lq=bottom+(qy-bottom)*f;
        batch.quad('mark',at(p,lp),at(q,lq),at(q,lq+.011),at(p,lp+.011),'#505655');
      }
      for(let k=0;k<7;k++){
        const u=k/7,r=mix(p,q,u),s=mix(p,q,(k+.095)/7),top=py+(qy-py)*u;
        batch.quad('mark',at(r,bottom),at(s,bottom),at(s,top),at(r,top),'#535953');
      }
    }
  }
  return {at,patch,line,ring,circle,post,net};
}

function runningTrack(d) {
  const inner=track.holes[0];
  const sign=Math.sign(inner.reduce((sum,a,i)=> {
    const b=inner[(i+1)%inner.length];return sum+a[0]*b[1]-b[0]*a[1];
  },0));
  const outward=(a,b)=>[(b[1]-a[1])*sign/length(a,b),(a[0]-b[0])*sign/length(a,b)];
  const normals=inner.map((p,i)=>{
    const prev=outward(inner[(i+inner.length-1)%inner.length],p),next=outward(p,inner[(i+1)%inner.length]);
    const scale=1+prev[0]*next[0]+prev[1]*next[1];
    return [(prev[0]+next[0])/scale,(prev[1]+next[1])/scale];
  });
  const rail=offset=>inner.map((a,i)=>[a[0]+normals[i][0]*offset,a[1]+normals[i][1]*offset]);
  // Staggered exchange patches from the photographed home and back straights.
  // Their ends meet the individual lane dividers, not the adjacent track apron.
  const stations=[0];
  for(let i=0;i<inner.length;i++)stations.push(stations[i]+length(inner[i],inner[(i+1)%inner.length]));
  function pointOnLane(rail,distance) {
    const end=stations.at(-1),at=(distance%end+end)%end;
    const i=stations.findIndex((s,k)=>k>0&&s>=at)-1;
    return mix(rail[i],rail[(i+1)%rail.length],(at-stations[i])/(stations[i+1]-stations[i]));
  }
  for(const [start,stagger] of [[stations[37]+15,-2.3],[stations[37]+98,-3.25],[stations[11]+5,-1.23]]){
    for(let lane=0;lane<8;lane++){
      const a=rail(lane*1.22),b=rail((lane+1)*1.22),s=start+lane*stagger;
      for(let i=0;i<8;i++){
        const n=s+i*1.7,next=n+1.7;
        d.patch([pointOnLane(a,n),pointOnLane(a,next),pointOnLane(b,next),pointOnLane(b,n)],'#dc761a','mark',.032);
      }
    }
  }
  for(let lane=0;lane<=8;lane++)d.ring(rail(lane*1.22),lane===0?.14:.085,'#e7e6df',.062);
  // Full-width finish and lane-specific start marks along the home bend.
  const innerLine=rail(0),outerLine=rail(9.76);
  d.line(mix(innerLine[10],innerLine[11],.08),mix(outerLine[10],outerLine[11],.08),.16,'#f2eee3',.068);
  for(let lane=1;lane<8;lane++){
    const left=rail(lane*1.22),right=rail((lane+1)*1.22);
    const station=.08+lane*.064;
    d.line(mix(left[10],left[11],station),mix(right[10],right[11],station),.10,'#eee9db',.068);
  }
  const pos=(x,z)=>trackPoint(x,z);
  const rectangle=(x,z,w,h,key,color,offset)=>d.patch([pos(x,z),pos(x+w,z),pos(x+w,z+h),pos(x,z+h)],color,key,offset);
  // The west D has the orange block T, high-jump runway and two landing pads.
  // Their orientation and the split eastern throwing sectors follow the 2025 ortho.
  rectangle(-65.0,-17.2,10.4,2.5,'mark','#db8d28',.045);
  rectangle(-61.1,-15.1,3.3,8.2,'mark','#db8d28',.045);
  rectangle(-62.5,-7.4,6.2,1.2,'mark','#db8d28',.045);
  rectangle(-79.3,-.25,33.5,3.0,'mark','#d7843c',.042);
  for(const z of [-15.3,10.4])rectangle(-52.8,z,3.9,7.6,'mark','#c8803f',.044);
  for(const [z,start,end,color] of [[-27.8,-51,55,'#d57732'],[-29.35,-50,54,'#d57732'],
    [28.4,-55,26,'#d59d69'],[31.45,-47,42,'#cba47d']]){
    d.line(pos(start,z),pos(end,z),1.20,color);
    d.line(pos(start,z-.65),pos(end,z-.65),.065,'#ede8dc');
  }
  for(const [x,z,w,h] of [[-56,27.3,8.4,2.6],[18,27.3,8.9,2.6],[-47,30.4,8.4,2.5],[34.1,30.4,8.9,2.6]]){
    rectangle(x,z,w,h,'aggregate','#cbb99a',.051);
  }
  // Short firm-turf texture follows the laid infield. Clip each cut stripe
  // to the surveyed perimeter so it never leaks onto the runways.
  const cuts=[...new Set(infieldOutline.map(p=>p[0]).concat([-32,-24,-16,-8,0,8,16,24,32,40]))].sort((a,b)=>a-b);
  const edgeAt=(xa,xb,x)=>{
    const mid=(xa+xb)/2,vals=[];
    for(let j=0;j<infieldOutline.length;j++){
      const a=infieldOutline[j],b=infieldOutline[(j+1)%infieldOutline.length];
      if(mid<=Math.min(a[0],b[0])||mid>=Math.max(a[0],b[0]))continue;
      vals.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));
    }
    return [Math.min(...vals),Math.max(...vals)];
  };
  for(let i=1;i<cuts.length;i++){
    const x=cuts[i-1],xx=cuts[i],a=edgeAt(x,xx,x),b=edgeAt(x,xx,xx);
    d.patch([pos(x,a[0]),pos(xx,b[0]),pos(xx,b[1]),pos(x,a[1])],
      Math.floor((x+xx)/16)%2?'#75855f':'#89996a','event-turf',.022);
  }
  for(const id of ['w1483674965','w967114582']){
    const zone=sites.get(id).ring;
    const p=zone[zone.length-1],q=zone[zone.length-2],center=mix(p,q,.5);
    d.ring(zone,.075,'#d4d2c4',.064);
    d.circle(center,1.11,.115,'#e7e2d4');
  }
  // Safety screen in the throwing cage at the east D. Tall posts and a dark
  // top cable give it depth without turning the open net into an opaque wall.
  const cage=[pos(52,-5.9),pos(54.9,-7.0),pos(58.4,-5.6),pos(60.0,-2.1),pos(59.0,1.6),pos(56.0,3.1)];
  for(const p of cage)d.post(p,6.5,.073,'#6d7474');
  for(let i=1;i<cage.length;i++){
    const a=cage[i-1],b=cage[i];
    for(const h of [.6,2,3.5,5,6.42]){
      const low=d.at(a,h),end=d.at(b,h);
      d.batch.quad('mark',low,end,[end[0],end[1]+.032,end[2]],[low[0],low[1]+.032,low[2]],'#555b52');
    }
  }
}

function practiceFields(d) {
  for(const [i,site] of football.entries()){
    const corners=site.ring.slice(0,4);
    const frame=courtFrame(corners);
    // The large mapped pitch is two adjacent full-width football fields.
    const count=i===1?2:1;
    for(let k=0;k<count;k++){
      const p=(u,v)=>frame((k+.007+u*.986)/count,.012+v*.976);
      d.ring([p(0,0),p(1,0),p(1,1),p(0,1)],.135,'#efeede');
      for(let y=10;y<=110;y+=5)d.line(p(0,y/120),p(1,y/120),y%10===0?.144:.105);
      for(let y=11;y<110;y++){
        if(y%5===0)continue;
        for(const x of [.335,.665])d.line(p(x-.005,y/120),p(x+.005,y/120),.095);
      }
    }
  }
  const field=courtFrame(recreation.ring);
  const p=(x,z)=>field(.045+x*.91,.047+z*.906);
  d.ring([p(0,0),p(1,0),p(1,1),p(0,1)],.13);
  d.line(p(0,.5),p(1,.5),.13);
  d.circle(p(.5,.5),9.15,.13,'#e8e8da');
  for(const end of [0,1]){
    const dir=end===0?1:-1;
    for(const [w,l] of [[.29,.16],[.13,.055]]){
      d.line(p(.5-w,end),p(.5-w,end+dir*l),.12);
      d.line(p(.5-w,end+dir*l),p(.5+w,end+dir*l),.12);
      d.line(p(.5+w,end+dir*l),p(.5+w,end),.12);
    }
  }
}

function recCourts(d) {
  d.patch(courtApron.ring,'#aab2ba','asphalt',.018);
  for(const [index,site] of courts.entries()){
    const p=courtFrame(site.ring);
    const corners=[p(0,0),p(1,0),p(1,1),p(0,1)];
    d.patch(corners,'#656a73','asphalt',.061);
    const ink='#c98760';
    d.ring(corners,.075,ink,.093);
    for(const u of [.125,.875])d.line(p(u,0),p(u,1),.074,ink,.093);
    for(const v of [.231,.769])d.line(p(.125,v),p(.875,v),.074,ink,.093);
    d.line(p(.5,.231),p(.5,.769),.074,ink,.093);
    d.net(p(-.072,.5),p(1.072,.5),1.08,.15);
    if(index<4){
      // Four regulation pickleball overlays share the apron at these courts.
      for(const u of [.16,.84])for(const v of [.18,.82]){
        const q=(x,y)=>p(u+x*.556,v+y*.563);
        d.ring([q(-.5,-.5),q(.5,-.5),q(.5,.5),q(-.5,.5)],.055,'#dddcd3',.102);
        for(const k of [-.159,.159])d.line(q(-.5,k),q(.5,k),.055,'#dddcd3',.102);
        d.line(q(0,-.5),q(0,-.159),.055,'#dddcd3',.102);
        d.line(q(0,.159),q(0,.5),.055,'#dddcd3',.102);
      }
    }
  }
  const v=courtFrame(beach.ring);
  d.ring([v(.17,.14),v(.83,.14),v(.83,.86),v(.17,.86)],.045,'#6683a3');
  d.net(v(.115,.5),v(.885,.5),2.43,.065);
  // Only the rectangular lap basin has continuous lane dividers; the diving
  // well forms the short leg of the L-shaped mapped Student Aquatic Center pool.
  const pr=pool.ring;
  const north=mix(pr[5],pr[0],.33);
  const lane=(u,v)=>mix(mix(pr[0],pr[1],u),mix(north,pr[2],u),v);
  for(let j=1;j<8;j++){
    const a=lane(0,j/8),b=lane(1,j/8);
    d.line(a,b,.10,'#416b7a',.074);
    d.line(a,mix(a,b,.11),.12,'#d49a55',.08);
    d.line(mix(a,b,.89),b,.12,'#d49a55',.08);
  }
  d.ring(pr,.32,'#d5cfc2',.082);
}

function bleacherSteps(d,area) {
  let [a,b,c,e]=area.ring;
  // The survey is higher on the back row; north- and south-side stands face
  // each other across the stadium. Use actual ground grades for both banks.
  if(d.at(a,0)[1]+d.at(b,0)[1]>d.at(c,0)[1]+d.at(e,0)[1])[a,b,c,e]=[e,c,b,a];
  const n=area===stands[0]?11:6,sections=Math.max(2,Math.round(length(a,b)/12));
  const point=(u,v)=>mix(mix(a,b,u),mix(e,c,u),v);
  for(let i=0;i<n;i++){
    const v=i/n,back=(i+1)/n;
    for(let j=0;j<sections;j++){
      const u=j/sections,uu=(j+1)/sections;
      const x=point(u,v),y=point(uu,v),z=point(uu,back),w=point(u,back);
      const rearL=d.at(w,.08),rearR=d.at(z,.08);
      const lipL=[x[0],Math.max(rearL[1],d.at(x,.13)[1]),x[1]],lipR=[y[0],Math.max(rearR[1],d.at(y,.13)[1]),y[1]];
      d.batch.quad('structure',lipL,lipR,rearR,rearL,'#b1ada4');
      d.batch.quad('structure',d.at(x,.015),d.at(y,.015),lipR,lipL,'#898880');
      const seat=(u,v)=>{
        const p=mix(mix(x,y,u),mix(w,z,u),v);
        return [p[0],lipL[1]+u*(lipR[1]-lipL[1])+.085,p[1]];
      };
      d.batch.quad('structure',seat(.05,.15),seat(.94,.15),seat(.94,.51),seat(.05,.51),'#7e8987');
    }
  }
}

export function addDistrictFields(batch,height) {
  const d={...drawingTools(batch,height),batch};
  runningTrack(d);
  practiceFields(d);
  recCourts(d);
  for(const area of stands)bleacherSteps(d,area);
}
