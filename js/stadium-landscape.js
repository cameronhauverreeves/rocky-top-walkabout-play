import {landcover} from './geography.js';
import {groundHeight} from './elevation.js';
import {along,makePath,SpatialGrid,boundsOf,inPolygon,inRing} from './campus-surfaces.js';

// Centerlines, pavement panels and the square planting wells come from the campus
// map. Street View at 1133, 1157, 1188 and 1301 Phillip Fulmer Way and the Alumni
// plaza panorama supply the curb sections, stair landings and retaining-wall forms.
const fulmer=['w256623207','w1243174975','w1243174974'];
const alumniFlights=['w962914345','w962914348'];
const alumniLandings=['w962914349','w962914347'];
const parkingStair='w1353401782';
const crossings=new Map([
  ['w686489233',true],['w1313509590',true],['w1352359030',true],
  ['w1313509589',false],['w686926294',true],['w686926295',true],['w686926296',true]
]);
const replaced=new Set([...fulmer,...alumniFlights,...alumniLandings,parkingStair,'w1353401779',...crossings.keys()]);
export const stadiumOwnsPath=id=>replaced.has(id);
export function stadiumOwnsArea(id) {
  const n=Number(id.slice(1));
  return n>=1314771245&&n<=1314771264||n>=1313509594&&n<=1313509600||n===1313509587||n===1313509588;
}

const lerp=(a,b,t)=>a+(b-a)*t;
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const pointAt=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const to3=(p,y)=>[p[0],y,p[1]];
const atGrade=lift=>(x,z)=>groundHeight(x,z)+lift;
const roadGrade=atGrade(.13);
const offset=(p,n)=>[p.x+n*p.nx,p.z+n*p.nz];

// Averaging the adjacent bearings keeps both ribbons attached at each bend.
function station(path,d) {
  const p=along(path,d),a=along(path,d-.025),b=along(path,d+.025),length=Math.hypot(b.x-a.x,b.z-a.z);
  return length?{...p,nx:-(b.z-a.z)/length,nz:(b.x-a.x)/length}:p;
}
function stations(path,spacing=2) {
  const points=path.segments.map(s=>s.start);
  for(let d=0;d<path.length;d+=spacing)points.push(d);
  return [...new Set(points.concat(path.length))].sort((a,b)=>a-b);
}

export function addStadiumLandscape(THREE,batch,sticks,network) {
  const paths=new Map(network.paths.map(p=>[p.id,p]));
  const floors=new SpatialGrid(6),walls=new SpatialGrid(6),mouths=new SpatialGrid(5);
  for(const id of crossings.keys()){
    const p=paths.get(id),width=id.startsWith('w686926')?3.8:2.65;
    for(const d of [0,p.length]){
      const a=station(p,d);
      mouths.add({...a,half:width/2},a.x-3,a.z-3,a.x+3,a.z+3);
    }
  }
  function walkGrade(x,z){
    let lift=.21;
    for(const m of mouths.get(x,z)){
      const dx=x-m.x,dz=z-m.z,across=Math.abs(dx*m.nx+dz*m.nz),along=Math.abs(dx*m.nz-dz*m.nx);
      const slope=Math.max(along/1.35,(across-m.half)/.55,0);
      if(slope<1)lift=Math.min(lift,.143+.067*slope);
    }
    return groundHeight(x,z)+lift;
  }
  function register(a,b,c) {
    const x=b[0]-a[0],z=b[2]-a[2],u=c[0]-a[0],v=c[2]-a[2],det=x*v-u*z;
    if(Math.abs(det)<1e-6)return;
    floors.add({a,x,z,u,v,det,dy:b[1]-a[1],dh:c[1]-a[1]},
      Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2]));
  }
  function surface(x,z,previousY) {
    // The elevated pedestrian bridge crosses this street. Its own surface takes precedence above.
    if(x<185||x>404||z<-252||z>40)return undefined;
    if(Number.isFinite(previousY)&&previousY>groundHeight(x,z)+3.4)return undefined;
    let highest;
    for(const f of floors.get(x,z)){
      const dx=x-f.a[0],dz=z-f.a[2],s=(dx*f.v-dz*f.u)/f.det,t=(dz*f.x-dx*f.z)/f.det;
      if(s<-.00001||t<-.00001||s+t>1.00001)continue;
      const h=f.a[1]+s*f.dy+t*f.dh;
      if(highest===undefined||h>highest)highest=h;
    }
    return highest;
  }
  function obstacle(a,b,half,topA,topB=topA,bottomA=-Infinity,bottomB=bottomA) {
    const dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
    if(!len2)return;
    walls.add({a,dx,dz,len2,half,topA,topB,bottomA,bottomB},Math.min(a[0],b[0])-half,Math.min(a[1],b[1])-half,
      Math.max(a[0],b[0])+half,Math.max(a[1],b[1])+half);
  }
  function blocked(x,z,previousY) {
    return walls.get(x,z).some(w=>{
      const dx=x-w.a[0],dz=z-w.a[1],t=Math.max(0,Math.min(1,(dx*w.dx+dz*w.dz)/w.len2));
      const top=w.topA+t*(w.topB-w.topA),bottom=Number.isFinite(w.bottomA)?w.bottomA+t*(w.bottomB-w.bottomA):-Infinity;
      return Math.hypot(dx-t*w.dx,dz-t*w.dz)<w.half&&(!Number.isFinite(previousY)||previousY<top-.001&&previousY+1.75>bottom);
    });
  }
  function tri(key,a,b,c,color,walking=true){
    const uv=[a,b,c].map(p=>[(p[0]*.86+p[2]*.51)/2.5,(-p[0]*.51+p[2]*.86)/2.5]);
    batch.tri(key,a,b,c,color,uv);
    if(walking)register(a,b,c);
  }
  function quad(key,points,color,walking=true){
    const [a,b,c,d]=points;
    tri(key,a,b,c,color,walking);tri(key,a,c,d,color,walking);
  }
  function patch(ring,material,color,height=walkGrade,walking=true,holes=[],spacing=3.8){
    const vertices=ring.concat(...holes);
    const contour=ps=>ps.map(p=>new THREE.Vector2(...p));
    const indices=THREE.ShapeUtils.triangulateShape(contour(ring),holes.map(contour));
    // Split long triangles to follow the lidar in the open apron.
    function facet(a,b,c){
      const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a),long=Math.max(ab,bc,ca);
      if(long>spacing){
        if(long===ab){const m=mid(a,b);facet(a,m,c);facet(m,b,c);}
        else if(long===bc){const m=mid(b,c);facet(a,b,m);facet(a,m,c);}
        else{const m=mid(c,a);facet(a,b,m);facet(m,b,c);}
        return;
      }
      tri(material,...[a,b,c].map(p=>to3(p,height(...p))),color,walking);
    }
    for(const [i,j,k] of indices)facet(vertices[i],vertices[j],vertices[k]);
  }
  function ribbon(path,left,right,material,color,height=walkGrade,walking=true) {
    const cuts=stations(path);
    for(let i=1;i<cuts.length;i++){
      const a=station(path,cuts[i-1]),b=station(path,cuts[i]);
      const corners=[offset(a,left),offset(b,left),offset(b,right),offset(a,right)];
      quad(material,corners.map(p=>to3(p,height(...p))),color,walking);
    }
  }
  function wall(a,b,half,bottomA,bottomB,topA,topB,key,color,solid=false) {
    const length=dist(a,b);
    if(length<.001)return;
    const nx=(a[1]-b[1])/length,nz=(b[0]-a[0])/length;
    const point=(p,h,side)=>[p[0]+side*nx,h,p[1]+side*nz];
    for(const s of [-half,half]){
      batch.quad(key,point(a,bottomA,s),point(b,bottomB,s),point(b,topB,s),point(a,topA,s),color,
        [[0,bottomA/1.3],[length/1.3,bottomB/1.3],[length/1.3,topB/1.3],[0,topA/1.3]]);
    }
    for(const [p,hi,lo] of [[a,topA,bottomA],[b,topB,bottomB]])
      batch.quad(key,point(p,hi,half),point(p,hi,-half),point(p,lo,-half),point(p,lo,half),color);
    batch.quad('structure',point(a,topA,half),point(b,topB,half),point(b,topB,-half),point(a,topA,-half),color);
    if(solid)obstacle(a,b,half+.11,topA,topB,bottomA,bottomB);
  }
  function rail(a,b,ha,hb,color='#a5aaa5',lift=.89){
    sticks.push([to3(a,ha+lift),to3(b,hb+lift),.029,color]);
    const n=Math.max(1,Math.ceil(dist(a,b)/1.65));
    for(let i=0;i<=n;i++){const t=i/n,p=pointAt(a,b,t),h=lerp(ha,hb,t);sticks.push([to3(p,h),to3(p,h+lift),.024,color]);}
  }

  // The two lanes are bounded by the mapped pavement edges at the crossing
  // beside the garage stairs. The accessible crossings have dropped curb lips.
  for(const id of fulmer){
    const p=paths.get(id);
    const outer=id===fulmer[2]?8.72:4.87;
    const strips=[outer,2.44,0,-2.46,-4.92];
    for(let i=1;i<strips.length;i++)ribbon(p,strips[i-1],strips[i],'asphalt','#797978',roadGrade);
    const lineHeight=(x,z)=>(surface(x,z)??roadGrade(x,z))+.019;
    for(const side of [-.135,.135])ribbon(p,side+.055,side-.055,'mark','#edbd56',lineHeight,false);
  }
  // The wide apron follows the west stadium wall from Gate 21 toward Manning Pass.
  const westStadium=paths.get(fulmer[1]);
  ribbon(westStadium,-4.94,-13.6,'concrete','#c7b9a9',walkGrade);
  for(let d=4;d<westStadium.length-4;d+=15.8){
    const a=station(westStadium,d),b=station(westStadium,d+1.75);
    patch([offset(a,-5),offset(a,-13.58),offset(b,-13.58),offset(b,-5)],'pavers','#a87c70',atGrade(.229),false);
  }

  const panels=landcover.filter(a=>stadiumOwnsArea(a.id));
  const plazaNarrow=new Set([1246,1248,1249,1251,1252,1253,1255,1256,1257,1258,1259,1261]);
  for(const a of panels){
    const n=Number(a.id.slice(-4));
    if(a.type==='flowerbed'){
      patch(a.ring,'mulch','#58483a',atGrade(.222));
    }else if(n>=1245&&n<=1264){
      const brick=plazaNarrow.has(n)||a.tags.surface==='paving_stones';
      patch(a.ring,brick?'pavers':'concrete',plazaNarrow.has(n)?'#a17c72':brick?'#ad9890':'#d1bb9e');
      // Pale soldier courses outline the brick strips photographed across the plaza.
      if(plazaNarrow.has(n)){
        for(let i=0;i<a.ring.length;i++){
          const start=a.ring[i],end=a.ring[(i+1)%a.ring.length];
          if(dist(start,end)>4.05)ribbon(makePath({points:[start,end]}),.105,-.105,'concrete','#d7c8ab',atGrade(.23),false);
        }
      }
    }else patch(a.ring,'concrete','#c7c0b0');
  }

  // Four parking aisles run behind the retained sidewalk. Keep the planted
  // islands as real holes in the asphalt, including the long central median.
  const lot=landcover.find(a=>a.id==='w1324375730');
  const islandIds=new Set([9556,9557,9560,9561,9562,9563,9564,9565,9566,9567,9568,9569,9570,9572,9575,9576,9578,9580,9583]);
  const islands=landcover.filter(a=>a.id.startsWith('w131350')&&islandIds.has(Number(a.id.slice(-4))));
  const lotGrade=atGrade(.18),islandGrade=atGrade(.265);
  patch(lot.ring,'asphalt','#888885',lotGrade,true,islands.map(a=>a.ring),6.4);
  for(const a of islands){
    patch(a.ring,a.type==='grass'?'lawn':'mulch',a.type==='grass'?'#84915c':'#71614b',islandGrade);
    for(let i=0;i<a.ring.length;i++){
      const a0=a.ring[i],a1=a.ring[(i+1)%a.ring.length];
      wall(a0,a1,.075,lotGrade(...a0)-.07,lotGrade(...a1)-.07,islandGrade(...a0),islandGrade(...a1),'concrete','#ada79a');
    }
  }
  const inLot=p=>inRing(...p,lot.ring)&&!islands.some(a=>inRing(...p,a.ring));
  const parkingRows=[
    paths.get('w687780873').points.slice(5,-4),paths.get('w686489236').points,
    paths.get('w686489237').points.slice(0,-1),paths.get('w686489238').points.slice(1,-1)
  ];
  for(const points of parkingRows){
    const aisle=makePath({points});
    for(let d=3;d<aisle.length-3;d+=2.85)for(const side of [-1,1]){
      const line=[offset(station(aisle,d),side*3.08),offset(station(aisle,d),side*7.63)];
      if(!line.concat([mid(...line)]).every(inLot))continue;
      const p=makePath({points:line});
      ribbon(p,.037,-.037,'mark','#d1cdbb',(x,z)=>(surface(x,z)??lotGrade(x,z))+.017,false);
    }
  }
  const westStrip=panels.find(a=>a.id==='w1313509587').ring;
  // This wall runs on the lot edge of the sidewalk; its two separate lengths
  // leave the pedestrian stair and the turning apron at the vehicle entrance open.
  const wallRuns=[
    [[245.02,-182.1],[246.03,-182.83],[285.43,-131.62],[286.82,-129.91]],
    [[288.18,-128.13],...westStrip.slice(2,7)]
  ];
  function lotWall(points){
    const p=makePath({points}),bays=Math.max(1,Math.round(p.length/6.8)),get=(d)=>{const q=station(p,d);return [q.x,q.z];};
    for(let i=0;i<bays;i++){
      const start=p.length*i/bays,end=p.length*(i+1)/bays,a=get(start),b=get(end);
      const ga=walkGrade(...a),gb=walkGrade(...b),top=(ga+gb)/2+1.16;
      wall(a,b,.16,ga-.29,gb-.29,top,top,'walls-exteriorBrick','#ab715d',true);
      wall(a,b,.211,top-.002,top-.002,top+.078,top+.078,'concrete','#c9bba5');
      wall(a,b,.173,ga+.16,gb+.16,ga+.197,gb+.197,'structure','#875643');
      for(const d of (i===bays-1?[start,end]:[start])){
          const aa=get(Math.max(0,d-.22)),bb=get(Math.min(p.length,d+.22)),base=walkGrade(...get(d)),cap=base+1.39;
          wall(aa,bb,.238,base-.26,base-.26,cap,cap,'walls-exteriorBrick','#a86b55',true);
          wall(aa,bb,.281,cap,cap,cap+.09,cap+.09,'concrete','#cbbca4');
      }
    }
  }
  wallRuns.forEach(lotWall);
  const curbLine=[...westStrip.slice(8,18)].reverse();
  const curbPath=makePath({points:curbLine});
  const crossingPaths=[...crossings.keys()].map(id=>paths.get(id));
  // At Manning the west curb flares around the parking lane. The turning area
  // and the three marked crossings form one intersection surface.
  patch([[348.41,-42.21],[350.5,-43.04],[359.04,-49.72],[367.12,-38.25],[357.67,-31.4],[354,-35.57]],'asphalt','#797978',roadGrade);
  function lowered(p){
    return crossingPaths.some(path=>path.points.some(q=>dist(p,q)<1.85));
  }
  function curb(p){
    const cuts=stations(p,1.25);
    for(let i=1;i<cuts.length;i++){
      const a=offset(station(p,cuts[i-1]),0),b=offset(station(p,cuts[i]),0);
      const ga=groundHeight(...a),gb=groundHeight(...b),ha=ga+(lowered(a)?.15:.22),hb=gb+(lowered(b)?.15:.22);
      wall(a,b,.094,ga-.04,gb-.04,ha,hb,'concrete','#baafa0');
    }
  }
  curb(curbPath);
  const eastEdge=[[227.88,-227.13],[236.73,-214.61],[239.31,-211.14],[245.9,-202.47],[254.54,-191.08],[268.07,-174.25],[281.68,-156.07],[293.87,-140.32],[297.08,-136.24]];
  curb(makePath({points:eastEdge}));
  const tail=paths.get('w1353401779').points.slice(0,4);
  ribbon(makePath({points:tail}),1.07,-1.07,'concrete','#c7c0b0');
  for(const [id,paint] of crossings){
    const p=paths.get(id),width=id.startsWith('w686926')?3.8:2.65;
    // The curb-to-curb survey extends across the flared approaches, slightly
    // past the two regular lane ribbons. Carry the road base through each flare.
    ribbon(p,width/2,-width/2,'asphalt','#797978',atGrade(.124));
    if(!paint)continue;
    const count=Math.max(4,Math.round((p.length-.5)/.8));
    for(let i=0;i<count;i++){
      const a=station(p,.27+i*(p.length-.54)/count),b=station(p,.27+i*(p.length-.54)/count+.31);
      quad('mark',[offset(a,width/2),offset(b,width/2),offset(b,-width/2),offset(a,-width/2)].map(q=>to3(q,(surface(...q)??roadGrade(...q))+.028)),'#e4e2d5',false);
    }
  }

  // Alumni Memorial's split-level lawn is bounded by a diagonal walk on its
  // west side and by the stair beside the hall on the east. Each cut through the
  // lawn ends short of that diagonal walk. The cross-path joins the middle landing.
  const terraceBands=[];
  function flight(path,groups,width,withLawn){
    const cuts=[...groups],n=cuts.reduce((a,b)=>a+b,0),usable=path.length;
    const top=path.treadY(0),bottom=path.treadY(usable);
    const rise=(top-bottom)/n,tread=groups.length>1?.34:usable/n;
    const landing=groups.length>1?(usable-n*tread)/(groups.length-1):0;
    let cursor=0,h=top;
    const location=(d,side)=>offset(station(path,d),side);
    for(let group=0;group<cuts.length;group++){
      const start=cursor,upper=h;
      for(let i=0;i<cuts[group];i++){
        const next=cursor+tread,lo=h-rise;
        const a=location(cursor,width/2),b=location(next,width/2),c=location(next,-width/2),d=location(cursor,-width/2);
        quad('tread',[to3(a,h),to3(b,h),to3(c,h),to3(d,h)],'#d0c7b2');
        batch.quad('structure',to3(b,h),to3(c,h),to3(c,lo),to3(b,lo),'#a99d87');
        // Vertical cheeks also close the gap on the building side.
        for(const [v,w] of [[a,b],[d,c]])batch.quad('structure',to3(v,h),to3(w,h),to3(w,h-.47),to3(v,h-.47),'#b1a693');
        cursor=next;h=lo;
      }
      for(const side of [width/2-.09,-width/2+.09])rail(location(start,side),location(cursor,side),upper,h);
      const end=cursor;
      if(group<cuts.length-1){
        cursor+=landing;
        const a=location(end,width/2),b=location(cursor,width/2),c=location(cursor,-width/2),d=location(end,-width/2);
        quad('concrete',[a,b,c,d].map(p=>to3(p,h)),'#c9bfab');
      }
      if(withLawn)terraceBands.push({from:location(start,width/2),to:location(cursor,width/2),upper,lower:h});
    }
  }
  const lower=paths.get(alumniFlights[0]),upper=paths.get(alumniFlights[1]);
  flight(upper,[4,4,4],2.36,true);
  flight(lower,[5,4,5,4,5],2.36,true);
  for(const id of alumniLandings){
    const p=paths.get(id);
    const a=station(p,0),b=station(p,p.length),ha=p.landingY(0,a.x,a.z),hb=p.landingY(p.length,b.x,b.z);
    quad('concrete',[to3(offset(a,1.18),ha),to3(offset(b,1.18),hb),to3(offset(b,-1.18),hb),to3(offset(a,-1.18),ha)],'#d0c7b2');
  }
  const diagonal=paths.get('w687478555');
  function westEnd(east) {
    for(const seg of diagonal.segments){
      const t=(east[1]+.59*(seg.ax-east[0])-seg.az)/(seg.uz-.59*seg.ux);
      if(t>=0&&t<=seg.length)return [seg.ax+seg.ux*t+1.03,seg.az+seg.uz*t+.61];
    }
    return [diagonal.points[0][0]+1.1,diagonal.points[0][1]+.65];
  }
  for(const band of terraceBands){
    const {from,to,upper:hi,lower:lo}=band;
    const westA=westEnd(from),westB=westEnd(to);
    // Slightly pitched grass and a pale limestone seat wall form each terrace.
    const wa=walkGrade(...westA),wb=walkGrade(...westB);
    const faceHeight=lo+(hi-lo)*.68;
    const leftA=Math.min(hi,Math.max(wa,wb+.23)),leftB=Math.max(wb+.24,Math.min(leftA,wb+.58));
    quad('lawn',[to3(from,hi-.025),to3(to,faceHeight-.045),to3(westB,leftB),to3(westA,leftA)],'#90a35c');
    wall(to,westB,.176,lo-.2,wb-.18,faceHeight,leftB+.025,'walls-exteriorStone','#c6bda8',true);
    wall(to,westB,.218,faceHeight,leftB+.025,faceHeight+.072,leftB+.115,'concrete','#d2c7b0');
    wall(westA,westB,.10,wa-.15,wb-.15,leftA+.03,leftB+.06,'walls-exteriorStone','#bcb399');
    // End blocks stay outside the stair's clear width.
    const returnEnd=pointAt(to,from,Math.min(1,.78/dist(to,from)));
    wall(to,returnEnd,.135,lo-.18,lo-.12,faceHeight+.072,faceHeight+.072,'concrete','#c4b9a4');
  }

  // The service-side landing at Alumni sits behind a low concrete parapet. It
  // meets the first landing beside the stairs and the recessed building corner.
  const firstLanding=lower.length-5*.34,landingPoint=station(lower,firstLanding);
  const landingLevel=lower.treadY(lower.length)+(lower.treadY(0)-lower.treadY(lower.length))*5/23;
  const apron=[[282.0,-204.68],[288.71,-204.5],[288.86,-209.68],[282.0,-209.86]];
  patch(apron,'concrete','#c9c1af',(x,z)=>landingLevel+.012*(z-landingPoint.z));
  wall(apron[0],apron[1],.14,lower.treadY(lower.length)-.12,walkGrade(...apron[1])-.15,
    landingLevel+.18,landingLevel+.18,'walls-exteriorConcrete','#b0b1a8',true);
  rail(apron[0],apron[1],landingLevel+.18,landingLevel+.18,'#a5aaa5',.28);

  // G5 stair and short flanking returns. The surveyed rise is only a few
  // decimetres here; the substantially higher street wall is a parapet.
  const lotFlight=paths.get(parkingStair),start=station(lotFlight,0),end=station(lotFlight,lotFlight.length);
  const ga=walkGrade(start.x,start.z),gb=walkGrade(end.x,end.z)+.055;
  for(let i=0;i<2;i++){
    const a=station(lotFlight,lotFlight.length*i/2),b=station(lotFlight,lotFlight.length*(i+1)/2);
    const h=lerp(ga,gb,(i+1)/2);
    quad('concrete',[offset(a,.72),offset(b,.72),offset(b,-.72),offset(a,-.72)].map(p=>to3(p,h)),'#c4bca9');
    batch.quad('structure',to3(offset(a,.72),h),to3(offset(a,-.72),h),to3(offset(a,-.72),lerp(ga,gb,i/2)),to3(offset(a,.72),lerp(ga,gb,i/2)),'#aba390');
  }
  for(const side of [-.85,.85]){
    const a=offset(start,side),b=offset(end,side);
    const c=[b[0]-(start.x-end.x)*1.2,b[1]-(start.z-end.z)*1.2];
    const throat=side>0?wallRuns[0].at(-1):wallRuns[1][0],throatFloor=walkGrade(...throat);
    wall(throat,a,.15,throatFloor-.16,ga-.15,throatFloor+1.17,ga+1.17,'walls-exteriorBrick','#a66d58',true);
    wall(throat,a,.19,throatFloor+1.17,ga+1.17,throatFloor+1.24,ga+1.24,'concrete','#c7b9a2');
    wall(a,c,.15,ga-.15,walkGrade(...c)-.15,ga+1.17,walkGrade(...c)+.67,'walls-exteriorBrick','#a66d58',true);
    wall(a,c,.19,ga+1.17,walkGrade(...c)+.67,ga+1.24,walkGrade(...c)+.74,'concrete','#c7b9a2');
    rail(offset(start,side*.78),offset(end,side*.78),ga,gb,'#41433b');
  }

  // The stone wall at the opposite corner follows the backside of the sidewalk
  // past the west tower, then turns along Peyton Manning Pass toward Volunteer.
  const southWalk=paths.get('w686926292').points;
  const corner=southWalk.findIndex(p=>p[0]===357.67),southEnd=southWalk.findIndex(p=>p[0]===286.26);
  for(const chain of [southWalk.slice(corner,southEnd+1).reverse(),southWalk.slice(3,corner+1).reverse()]){
    const p=makePath({points:chain}),cut=stations(p,1.8);
    ribbon(p,1.46,-1.24,'concrete','#c7c0b1',atGrade(.235));
    curb(makePath({points:cut.map(d=>offset(station(p,d),-1.28))}));
    for(let i=1;i<cut.length;i++){
      const a=offset(station(p,cut[i-1]),1.5),b=offset(station(p,cut[i]),1.5);
      // The walk through the lawn and the corner curb ramps interrupt the wall.
      if(dist(mid(a,b),[326.3,-3.16])<2.05||dist(mid(a,b),southWalk[corner])<4.1)continue;
      const ha=walkGrade(...a),hb=walkGrade(...b);
      wall(a,b,.23,ha-.31,hb-.31,ha+.58,hb+.58,'walls-exteriorStone','#9b8870',true);
      const bankA=offset(station(p,cut[i-1]),4.1),bankB=offset(station(p,cut[i]),4.1);
      quad('landscape-ground',[to3(a,ha+.55),to3(b,hb+.55),to3(bankB,groundHeight(...bankB)+.075),to3(bankA,groundHeight(...bankA)+.075)],'#8b9e66');
    }
  }

  function plazaLamp(x,z,banner){
    const h=walkGrade(x,z),black='#343b39';
    // Octagonal turned bases, black posts and opal acorns on the plaza.
    const rings=[[.21,0],[.19,.10],[.12,.16],[.10,.5],[.067,.65],[.061,3.60],[.13,3.66],
      [.15,3.76],[.135,3.80],[.19,3.92],[.22,4.10],[.16,4.27],[.065,4.33],[.025,4.39]];
    for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
      const point=(row,segment)=>[x+rings[row][0]*Math.cos(segment*Math.PI/4),h+rings[row][1],z+rings[row][0]*Math.sin(segment*Math.PI/4)];
      batch.quad('structure',point(i-1,j),point(i-1,j+1),point(i,j+1),point(i,j),i>=9&&i<13?'#e9e6d7':black);
    }
    if(banner){
      const x2=x+.48,z2=z+.26;
      batch.quad('structure',[x,h+3.35,z],[x2,h+3.35,z2],[x2,h+2.14,z2],[x,h+2.14,z],'#cf6e34');
      // A small white Power T on the suspended orange banner.
      const q=(f,y)=>[lerp(x,x2,f)-.008,h+y,lerp(z,z2,f)+.015];
      batch.quad('mark',q(.20,2.94),q(.81,2.94),q(.81,2.84),q(.20,2.84),'#f4ebd9');
      batch.quad('mark',q(.43,2.84),q(.59,2.84),q(.59,2.58),q(.43,2.58),'#f4ebd9');
    }
    obstacle([x-.01,z],[x+.01,z],.19,h+4.4,h+4.4,h,h);
  }
  [[260.7,-191.3],[279.5,-182.38],[299,-172.7],[287.3,-151.94],[305.6,-145.84]].forEach(([x,z],i)=>plazaLamp(x,z,i%2===0));
  return {surface,blocked,terrainCeiling:(x,z)=>(surface(x,z)??Infinity)-.20};
}

const plantingPaving=new SpatialGrid(12),plantingBeds=new SpatialGrid(12);
for(const a of landcover){
  if(!stadiumOwnsArea(a.id)&&a.id!=='w1324375730'&&
    !(a.type==='flowerbed'||a.type==='grass'))continue;
  const {minX,maxX,minZ,maxZ}=boundsOf(a.ring);
  if(minX>384||maxX<190||minZ>-22||maxZ<-245)continue;
  const grid=a.type==='grass'||a.type==='flowerbed'?plantingBeds:plantingPaving;
  grid.add(a,minX,minZ,maxX,maxZ);
}
const towerApron=[[296.84,-136.18],[308.05,-143.9],[370.94,-50.07],[363.79,-44.1]];
export function stadiumPlantingClear(x,z){
  if(x<185||x>377||z<-251||z>1)return false;
  if(plantingBeds.get(x,z).some(p=>inPolygon(x,z,p)))return false;
  return inRing(x,z,towerApron)||plantingPaving.get(x,z).some(p=>inPolygon(x,z,p));
}
