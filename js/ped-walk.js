import { along, inRing, nearestOnSegment } from './campus-surfaces.js';
import { triangleIndex } from './campus-hardscape.js';
import { westFlights, westLandings, hillBridge, unionDoorApron, haslamDoorApron, hillArrival } from './ped-paths.js';

const iron='#31373a',stone='#d1c5af',lightStone='#e0d6c3';
export function pedWalkMaterials(THREE) {
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=320;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ac581f';ctx.fillRect(0,0,128,320);
  ctx.fillStyle='#eee7d7';ctx.textAlign='center';ctx.font='bold 33px Georgia';ctx.fillText('UT',64,38);
  ctx.save();ctx.translate(72,175);ctx.rotate(Math.PI/2);ctx.font='bold 32px Arial';ctx.fillText('H A S L A M',0,9);ctx.restore();
  ctx.fillRect(18,294,92,2);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return {pedHaslamBanner:new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,vertexColors:true})};
}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const levelPoint=(a,y,s=0)=>[a.x+s*a.nx,y,a.z+s*a.nz];

function masonryBlock(batch,frame,base,top,w,d,w2=w,d2=d,material='structure',color=stone) {
  const section=(width,depth,y)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[
    frame.x+i*width*.5*frame.nx+j*depth*.5*frame.nz,y,frame.z+i*width*.5*frame.nz-j*depth*.5*frame.nx]);
  const lo=section(w,d,base),hi=section(w2,d2,top),brick=material.startsWith('walls-');
  for(let i=0;i<4;i++) {
    const j=(i+1)%4,length=Math.hypot(lo[i][0]-lo[j][0],lo[i][2]-lo[j][2])/2.71;
    batch.quad(material,lo[i],lo[j],hi[j],hi[i],color,brick?[[0,0],[length,0],[length,(top-base)/1.19],[0,(top-base)/1.19]]:undefined);
  }
  batch.quad('structure',...hi,color);
}

function lampPylon(batch,sticks,deck,station,side,pylons) {
  const pos=along(deck,station),y=deck.deckY(station),[x,,z]=levelPoint(pos,y,side*(deck.width/2-.14));
  const frame={...pos,x,z};
  const sections=[];
  const tier=(low,high,w,d,wt=w,dt=d,key='structure',color=stone)=>{
    masonryBlock(batch,frame,y+low,y+high,w,d,wt,dt,key,color);
    sections.push({low:y+low,high:y+high,w:Math.max(w,wt)/2,d:Math.max(d,dt)/2});
  };
  tier(-1.46,1.20,1.32,1.51,1.32,1.51,'walls-unionMasonry','#e4d3c4');
  tier(1.19,1.34,1.48,1.65);tier(1.34,1.48,1.38,1.55);
  tier(1.47,2.38,1.32,1.47,1.17,1.34);tier(2.37,2.49,1.24,1.40);
  tier(2.48,2.98,.98,1.12,.94,1.08,'structure',lightStone);
  tier(2.97,3.09,.99,1.12);tier(3.08,4.98,.58,.69,.58,.69,'structure','#eaeade');
  for(const i of [-1,1])for(const j of [-1,1]) {
    const px=x+i*.30*pos.nx+j*.35*pos.nz,pz=z+i*.30*pos.nz-j*.35*pos.nx;
    sticks.push([[px,y+3.08,pz],[px,y+5.03,pz],.047,'#767d7d']);
  }
  tier(4.96,5.11,.8,.89,.74,.83,'structure','#858985');
  pylons.push({frame,sections});
}

function wallBeam(batch,a,b,half,lowA,lowB,highA,highB,material,color) {
  const len=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/len,nz=(b.x-a.x)/len;
  const pos=(p,h,d)=>[p.x+nx*d,h,p.z+nz*d];
  for(const side of [-half,half])
    batch.quad(material,pos(a,lowA,side),pos(b,lowB,side),pos(b,highB,side),pos(a,highA,side),color,
      [[0,lowA/1.19],[len/2.71,lowB/1.19],[len/2.71,highB/1.19],[0,highA/1.19]]);
  batch.quad('structure',pos(a,highA,half),pos(b,highB,half),pos(b,highB,-half),pos(a,highA,-half),color);
  for(const [p,bottom,top] of [[a,lowA,highA],[b,lowB,highB]])
    batch.quad(material,pos(p,bottom,-half),pos(p,bottom,half),pos(p,top,half),pos(p,top,-half),color);
}

function shifted(path,d,s) {
  const p=along(path,d);
  if(d>.02&&d<path.length-.02) {
    const a=along(path,d-.02),b=along(path,d+.02),l=Math.hypot(b.x-a.x,b.z-a.z);
    p.nx=-(b.z-a.z)/l;p.nz=(b.x-a.x)/l;
  }
  return {...p,x:p.x+s*p.nx,z:p.z+s*p.nz};
}

function lantern(batch,sticks,x,z,base,normal,banner=false) {
  const frame={x,z,nx:normal[0],nz:normal[1]};
  const tier=(a,b,w,d,endW=w,endD=d,color=iron)=>masonryBlock(batch,frame,base+a,base+b,w,d,endW,endD,'structure',color);
  tier(0,.14,.37,.37);tier(.14,.65,.24,.24,.16,.16);
  sticks.push([[x,base+.45,z],[x,base+4.05,z],.077,iron]);tier(3.98,4.12,.34,.34,.39,.39);
  tier(4.09,4.44,.23,.23,.42,.42,'#dedfce');tier(4.44,4.60,.42,.42,.35,.35,'#eaeadb');
  tier(4.59,4.72,.43,.43,.13,.13);tier(4.72,4.83,.09,.09,.035,.035);
  if(banner) {
    const arm=h=>[x+normal[0]*.91,base+h,z+normal[1]*.91];
    for(const h of [1.85,3.55])sticks.push([[x,base+h,z],arm(h),.031,iron]);
    const v=(s,y)=>[x+normal[0]*s,base+y,z+normal[1]*s];
    batch.quad('walls-pedHaslamBanner',v(.15,1.87),v(.87,1.87),v(.87,3.5),v(.15,3.5),'#ffffff');
  }
}

function terraceSurface(THREE,batch,ring,sample,color,key='concrete') {
  const contours=ring.map(p=>new THREE.Vector2(...p));
  // Subdivide in plan so long triangles conform to the measured slope.
  function face(a,b,c) {
    const d=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
    const lengths=[d(a,b),d(b,c),d(c,a)],longest=Math.max(...lengths);
    if(longest>12.25) {
      const i=lengths.indexOf(longest),v=[a,b,c],p=v[i],q=v[(i+1)%3],r=v[(i+2)%3],m=[(p[0]+q[0])*.5,(p[1]+q[1])*.5];
      face(p,m,r);face(m,q,r);return;
    }
    const verts=[a,b,c];
    batch.tri(key,...verts.map(([x,z])=>[x,sample(x,z),z]),color,verts.map(([x,z])=>[x/3.2,z/3.2]));
  }
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(contours,[]))face(ring[a],ring[c],ring[b]);
}

function torchMedallion(THREE,batch,floor) {
  const x=124.13,z=-142.94;
  const local=(u,v)=>[x+(.72*u+.69*v),z+(.69*u-.72*v)];
  function polygon(outline,raise,color) {
    const pts=outline.map(([u,v])=>local(u,v)),shape=pts.map(p=>new THREE.Vector2(...p));
    for(const face of THREE.ShapeUtils.triangulateShape(shape,[]))
      batch.tri('structure',...face.map(i=>[pts[i][0],floor(...pts[i])+raise,pts[i][1]]),color);
  }
  function disk(radius,lift,color) {
    const mid=[x,floor(x,z)+lift,z];
    for(let i=0;i<72;i++){
      const edges=[i,i+1].map(j=>local(Math.cos(j*Math.PI/36)*radius,Math.sin(j*Math.PI/36)*radius));
      batch.tri('structure',mid,...edges.map(([a,b])=>[a,floor(a,b)+lift,b]),color);
    }
  }
  disk(2.72,.022,'#575b5b');disk(2.61,.029,'#a4a49b');disk(2.43,.037,'#757b7b');
  polygon([[-1.5,.0],[1.5,.0],[1.18,-.25],[1.02,-1.15],[.82,-1.15],[.82,-1.38],[-.8,-1.38],[-.8,-1.18],[-1.02,-1.18],[-1.16,-.25]],.065,'#32393b');
  polygon([[-.91,-.23],[.91,-.23],[.84,-.76],[-.52,-.76],[-.52,-.88],[.59,-.88],[.59,-1.18],[-.73,-1.18],[-.73,-.64],[.63,-.64],[.68,-.41],[-.88,-.41]],.076,'#afb0a6');
  polygon([[-.69,.03],[-.98,.23],[-1.03,.62],[-.9,.97],[-.45,1.34],[-.32,1.68],[-.27,1.31],[-.46,.91],[-.28,1.02],[.05,1.58],[.14,1.94],[.21,1.57],[.49,1.35],[.45,1.09],[.63,1.2],[.61,1.48],[.93,1.18],[1.06,.78],[1.02,.44],[.89,.19],[.59,.03],[.75,.36],[.72,.64],[.46,.86],[.47,.59],[.30,.48],[.29,.79],[.09,1.05],[-.01,.84],[-.39,.56],[-.42,.29],[-.25,.03]],.071,'#343a3b');
}

export const mallLamps=new Set(['n13750065503','n13750065504','n13750065505','n13750065506','n13750065545']);
export function addPedWalk(THREE,batch,sticks,network,terrain,landcover,points=[]) {
  const bridge=network.paths.find(p=>p.id===hillBridge),obstacles=[],pylons=[];
  const centerOffset=bridge.width/2-.18;
  function railLine(path,from,to,side,profile,guard) {
    const intervals=Math.ceil((to-from)/(guard?1.86:2.0));
    const railColor=guard?'#272d31':'#424847';
    for(let i=0;i<intervals;i++) {
      const d1=from+(to-from)*i/intervals,d2=from+(to-from)*(i+1)/intervals;
      const a=shifted(path,d1,side),b=shifted(path,d2,side),ya=profile(d1),yb=profile(d2);
      const pos=(p,y)=>[p.x,y,p.z],rail=(h,r)=>sticks.push([pos(a,ya+h),pos(b,yb+h),r,railColor]);
      const top=guard?1.12:.90;
      rail(top,guard?.049:.035);
      if(guard){rail(.93,.036);rail(.15,.027);}
      const post=(p,y)=>sticks.push([pos(p,y+(guard?.10:0)),pos(p,y+top),guard?.044:.033,railColor]);
      post(a,ya);if(i===intervals-1)post(b,yb);
      if(guard){
        wallBeam(batch,a,b,.115,ya-.02,yb-.02,ya+.14,yb+.14,'structure','#aca9a0');
        const bars=Math.ceil((d2-d1)/.145);
        // Squared returns interlock with the two horizontal rails at each post.
        for(const t of [.09,.91]){
          const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=ya+(yb-ya)*t;
          const e=t<.5?a:b,ey=t<.5?ya:yb;
          sticks.push([[x,y+.91,z],[x,y+.73,z],.019,railColor],[[x,y+.73,z],[e.x,ey+.73,e.z],.019,railColor]);
        }
        for(let k=1;k<bars;k++){
          const t=k/bars,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=ya+(yb-ya)*t;
          sticks.push([[x,y+.16,z],[x,y+.94,z],.016,railColor]);
        }
      }
      obstacles.push([a,b,ya,yb,.13,guard?-.02:0,top+.049]);
    }
  }
  for(const side of [-1,1]) {
    railLine(bridge,7.5,83.1,side*centerOffset,bridge.deckY,true);
    for(const station of [8.8,50.1,82.2])lampPylon(batch,sticks,bridge,station,side,pylons);
  }
  function cheek(path,from,to,side,profile,h) {
    const count=Math.ceil((to-from)/2.4);
    for(let i=0;i<count;i++){
      const d1=from+(to-from)*i/count,d2=from+(to-from)*(i+1)/count;
      const a=shifted(path,d1,side),b=shifted(path,d2,side),ya=profile(d1),yb=profile(d2);
      wallBeam(batch,a,b,.235,ya-.66,yb-.66,ya+h,yb+h,'walls-unionMasonry','#e7ded2');
      wallBeam(batch,a,b,.294,ya+h,yb+h,ya+h+.11,yb+h+.11,'structure',stone);
      obstacles.push([a,b,ya,yb,.31,-.66,h+.11]);
    }
  }
  for(const [s,e] of [[84,103.0],[110.5,130.1],[134.9,156.5]])cheek(bridge,s,e,-centerOffset,bridge.deckY,.74);
  lampPylon(batch,sticks,bridge,156.7,-1,pylons);
  for(const station of [96,117,138,157]){
    const p=shifted(bridge,station,centerOffset+.82);
    lantern(batch,sticks,p.x,p.z,bridge.deckY(station),[p.nx,p.nz],station>=117);
  }

  for(const path of network.paths) {
    if(!westFlights.has(path.id)&&!westLandings.has(path.id))continue;
    const end=along(path,path.length);
    const first=path.treadY?.(0)??path.landingY(0,...path.points[0]);
    const last=path.treadY?.(path.length)??path.landingY(path.length,end.x,end.z);
    const profile=d=>first+(last-first)*d/path.length;
    const isFlight=westFlights.has(path.id);
    if(isFlight) {
      for(const s of [-(path.width/2-.18),0,path.width/2-.18])railLine(path,0,path.length,s,profile,false);
    } else if(path.id!=='w1351674014') {
      // The intermediate landings allow a walker to switch sides.
      for(const side of [-1,1])railLine(path,0,path.length,side*(path.width/2-.18),profile,false);
    }
    if(['w1351674026','w1351674025','w1351674024','w1351674022','w1351674020','w1351674018','w1351674013','w1351674011','w1351674015'].includes(path.id)){
      for(const side of [-1,1])cheek(path,0,path.length,side*(path.width/2+.15),profile,.17);
    }
  }
  const shrubs=[];
  const planted=new Set(['w1351674026','w1351674025','w1351674024','w1351674023','w1351674022','w1351674021','w1351674020','w1351674019','w1351674018']);
  let plantedIndex=0;
  for(const path of network.paths.filter(p=>planted.has(p.id))) {
    for(const side of [-1,1]) {
      const count=Math.max(1,Math.ceil(path.length/1.85));
      for(let i=0;i<count;i++){
        const d=(i+.5)*path.length/count;
        const hash=Math.abs(Math.sin(++plantedIndex*78.233));
        const p=shifted(path,d,side*(4.27+.39*hash));
        const tread=path.treadY?.(d)??path.landingY(d,p.x,p.z);
        const y=Math.min(terrain(p.x,p.z),tread+.52);
        shrubs.push({x:p.x,z:p.z,y:y+.44,w:1.15+hash*.4,h:.72+hash*.45,d:1.04+hash*.3,
          rotation:plantedIndex*2.4,color:['#546d3b','#617643','#6b7841','#525f37'][plantedIndex%4]});
      }
    }
  }
  const stairEntry=network.paths.find(p=>p.id==='w1351674026');
  for(const side of [-1,1]){
    const p=shifted(stairEntry,1,side*3.45),y=stairEntry.treadY(1)+.27;
    masonryBlock(batch,p,y-1.05,y,.67,.67,.67,.67,'walls-unionMasonry','#d9c4af');
    masonryBlock(batch,p,y,y+.09,.78,.78);
    lantern(batch,sticks,p.x,p.z,y+.09,[p.nx,p.nz]);
  }
  // Low retaining walls and evergreen beds flank the bridge landing without
  // crossing the east Burchfiel walk or the passage between the two halls.
  const planterEnds=[
    [[242.8,-277.3],[247.0,-281.9]],[[248.3,-283.4],[250.6,-285.9]],
    [[255.5,-270.0],[260.3,-275.3]],[[261.1,-276.3],[264.2,-279.6]]
  ];
  for(const [from,to] of planterEnds) {
    const a={x:from[0],z:from[1]},b={x:to[0],z:to[1]},base=36.50;
    wallBeam(batch,a,b,.32,base-.75,base-.75,base+.71,base+.71,'walls-unionMasonry','#d8c8b0');
    wallBeam(batch,a,b,.38,base+.71,base+.71,base+.84,base+.84,'structure',stone);
    obstacles.push([a,b,base,base,.38,-.75,.84]);
  }
  // Use the photographed southwest court and gabled Union door as abutments.
  // Traffic at the lower elevation retains its own sidewalk and walking height.
  function closestDeck(x,z){
    let best={dist:Infinity,at:0};
    for(const seg of bridge.segments){const hit=nearestOnSegment(seg,x,z);if(hit.dist<best.dist)best=hit;}
    return bridge.deckY(best.at);
  }
  const floorUnion=(x,z)=>closestDeck(x,z);
  const floorHaslam=(x,z)=>{
    const t=clamp(((x-133.8)*.413+(z+173.4)*.911)/15.5,0,1);
    return Math.max(terrain(x,z)+.035,36.96+(closestDeck(x,z)-.035-36.96)*t);
  };
  // Inverted-U bicycle stands on the building side of the business-school court.
  for(const [bx,bz,number] of [[125.2,-165.4,4],[142.2,-173.2,5]])for(let i=0;i<number;i++){
    const x=bx+i*.86*.911,z=bz-i*.86*.413;
    const pos=(n,h)=>[x+n*.413,floorHaslam(x,z)+h,z+n*.911];
    const sides=[pos(-.36,0),pos(-.36,.58)];
    for(let j=1;j<=8;j++){const a=Math.PI-j*Math.PI/8;sides.push(pos(.36*Math.cos(a),.58+.29*Math.sin(a)));}
    sides.push(pos(.36,0));
    for(let j=1;j<sides.length;j++)sticks.push([sides[j-1],sides[j],.029,'#50595a']);
  }
  const floorArrival=(x,z)=>Math.max(closestDeck(x,z),terrain(x,z)+.14);
  const joined=triangleIndex(6);
  function joinedFace(key,pts,color){
    const uv=pts.map(([x,y,z])=>[x/3.2,z/3.2]);
    if(pts.length===4)batch.quad(key,...pts,color,uv);
    else batch.tri(key,...pts,color,uv);
    joined.add(pts[0],pts[1],pts[2]);
    if(pts.length===4)joined.add(pts[0],pts[2],pts[3]);
  }
  function surface(x,z,previous) {
    const tie=joined.height(x,z);
    if(tie!==undefined&&(!Number.isFinite(previous)||Math.abs(tie-previous)<.9))return tie;
    if(x<105||x>266||z< -291||z> -127)return;
    let y;
    if(Math.hypot(x-124.13,z+142.94)<8.55)y=plazaFloor(x,z);
    else if(inRing(x,z,unionDoorApron))y=floorUnion(x,z);
    else if(inRing(x,z,haslamDoorApron))y=floorHaslam(x,z);
    else if(inRing(x,z,hillArrival))y=floorArrival(x,z);
    else return;
    if(!Number.isFinite(previous)||Math.abs(previous-y)<.9||Math.abs(terrain(x,z)-y)<.65)return y;
  }
  for(const p of points)if(mallLamps.has(p.id))lantern(batch,sticks,p.x,p.z,terrain(p.x,p.z)+.12,[.72,-.69]);
  const smallBeds=new Set(['w1502139145','w1502139146','w1502139149','w1502139150','w1502139151','w1502139156','w1502139157']);
  for(const bed of landcover.filter(a=>smallBeds.has(a.id))){
    const xs=bed.ring.map(p=>p[0]),zs=bed.ring.map(p=>p[1]);
    terraceSurface(THREE,batch,bed.ring,(x,z)=>terrain(x,z)+.22,'#72614e');
    for(let i=0;i<bed.ring.length;i++){
      const [x,z]=bed.ring[i],[bx,bz]=bed.ring[(i+1)%bed.ring.length],a={x,z},b={x:bx,z:bz};
      const h=terrain(x,z),k=terrain(bx,bz);
      wallBeam(batch,a,b,.085,h-.15,k-.15,h+.25,k+.25,'structure','#c7bca8');
    }
    for(let z=Math.min(...zs)+.60;z<Math.max(...zs);z+=1.10)
      for(let x=Math.min(...xs)+.58;x<Math.max(...xs);x+=1.12){
        if(!inRing(x,z,bed.ring))continue;
        const n=Math.abs(Math.sin(x*4.12+z*1.67));
        shrubs.push({x,z,y:terrain(x,z)+.43,w:.59+.12*n,h:.26+.20*n,d:.56+.1*n,rotation:n*6,color:n>.6?'#778340':'#657d46'});
      }
  }
  const circle=(x,z,r,n)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);
  // Interpolate the engraved panel's whole plane, so its torch stays flush.
  const plazaGrade=(x,z)=>38.36-.036*(x-124.13)+.031*(z+142.94);
  function plazaFloor(x,z) {
    const d=Math.hypot(x-124.13,z+142.94),blend=clamp((d-3.2)/5.35,0,1);
    return plazaGrade(x,z)*(1-blend)+(terrain(x,z)+.14)*blend;
  }
  // Pavers meet the outside of the inset disc. A separate ring leaves no
  // second surface through its center at shallow viewing angles.
  const rim=r=>circle(124.13,-142.94,r,72);
  const rings=[2.69,3.2,5.5,7.1,8.55].map(rim);
  for(let row=1;row<rings.length;row++)for(let i=0;i<72;i++){
    const j=(i+1)%72,quad=[rings[row-1][i],rings[row-1][j],rings[row][j],rings[row][i]];
    batch.quad('pavers',...quad.map(([x,z])=>[x,plazaFloor(x,z),z]),'#c7bfb1',quad.map(([x,z])=>[x/3.2,z/3.2]));
  }
  torchMedallion(THREE,batch,plazaGrade);
  // Fan the end of the bridge into the medallion court. The first edge
  // reuses the court rim and the last edge matches the full width of the deck.
  const end=along(bridge,bridge.length),deck=bridge.deckY(bridge.length);
  const outer=rings.at(-1),abutment=[];
  for(let i=0;i<=8;i++){
    const [x,z]=outer[59+i],across=bridge.width*(.5-i/8);
    const p=[x,plazaFloor(x,z),z],q=levelPoint(end,deck,across);
    abutment.push([p,q]);
    if(i){const [a,b]=abutment[i-1];joinedFace('pavers',[a,b,q,p],'#c9c2b0');}
    if(i===0||i===8){
      const base=v=>[v[0],Math.min(terrain(v[0],v[2])-.08,v[1]-.14),v[2]];
      batch.quad('structure',p,q,base(q),base(p),'#bdb9aa');
    }
  }
  // The two mapped sides wrap one paved court above the west stair. Using
  // one graded fan keeps the little central patio flush with its perimeter.
  const east=network.paths.find(p=>p.id==='w681634552').points.slice(4,11);
  const west=network.paths.find(p=>p.id==='w681634553').points;
  const court=[...east,...west.slice(1,-1).reverse()];
  const center=[0,1].map(j=>court.reduce((sum,p)=>sum+p[j],0)/court.length);
  const corners=court.map(([x,z])=>{
    const dx=x-center[0],dz=z-center[1],t=1+1.075/Math.hypot(dx,dz);
    return [center[0]+t*dx,center[1]+t*dz];
  });
  const smooth=corners.flatMap((p,i)=>{
    const q=corners[(i+1)%corners.length];return [.18,.82].map(t=>p.map((v,j)=>v+(q[j]-v)*t));
  });
  const courtPt=(p,t)=>{
    const x=center[0]+(p[0]-center[0])*t,z=center[1]+(p[1]-center[1])*t;
    return [x,terrain(x,z)+.195,z];
  };
  for(let i=0;i<smooth.length;i++){
    const a=smooth[i],b=smooth[(i+1)%smooth.length];
    joinedFace('concrete',[courtPt(a,0),courtPt(a,.48),courtPt(b,.48)],'#c9c2b0');
    for(const [lo,hi,tone] of [[.48,.80,'#c9c2b0'],[.80,.835,'#bbb3a1'],[.835,1,'#c9c2b0']])
      joinedFace('concrete',[courtPt(a,lo),courtPt(a,hi),courtPt(b,hi),courtPt(b,lo)],tone);
  }
  terraceSurface(THREE,batch,unionDoorApron,(x,z)=>floorUnion(x,z)+.018,'#ccc5ba','pavers');
  terraceSurface(THREE,batch,haslamDoorApron,(x,z)=>floorHaslam(x,z)+.026,'#c9beaa','pavers');
  terraceSurface(THREE,batch,hillArrival,floorArrival,'#c5bcae');
  // The upper lawn and the two union courtyards have surveyed paving outlines.
  const paveIds=new Set(['w1313518864','w1313518865','w1313518871','w1313518872','w1314246175','w1314758190','w1314758191','w1314758192','w1314758200']);
  for(const area of landcover)if(paveIds.has(area.id))terraceSurface(THREE,batch,area.ring,(x,z)=>terrain(x,z)+.095,'#cfc7b8');
  function blocked(x,z,previous) {
    if(x<131||x>315||z< -335||z> -148)return false;
    for(const {frame,sections} of pylons){
      const dx=x-frame.x,dz=z-frame.z;
      if(Math.abs(dx)>1.14||Math.abs(dz)>1.14)continue;
      const across=Math.abs(dx*frame.nx+dz*frame.nz),along=Math.abs(dx*frame.nz-dz*frame.nx);
      if(sections.some(s=>across<s.w&&along<s.d&&(!Number.isFinite(previous)||previous<s.high&&previous+1.75>s.low)))return true;
    }
    for(const [a,b,ya,yb,r,low,high] of obstacles) {
      if(x<Math.min(a.x,b.x)-r||x>Math.max(a.x,b.x)+r||z<Math.min(a.z,b.z)-r||z>Math.max(a.z,b.z)+r)continue;
      const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
      const base=ya+t*(yb-ya);
      if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<r&&(!Number.isFinite(previous)||previous<base+high&&previous+1.75>base+low))return true;
    }
    return false;
  }
  return {surface,blocked,shrubs,joined};
}

// Brick equipment base and the bank of louvers visible to the right of the
// west stairs. LiDAR puts its roof at 46.6 m in the local elevation frame.
export function renderHillEnclosure(batch,building,bottom) {
  if(building.id!=='w1187509569')return false;
  const ring=building.ring,top=46.58;
  for(let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const p=(t,y,d=0)=>[a[0]+dx*t-dz/len*d,y,a[1]+dz*t+dx/len*d];
    batch.quad('walls-unionMasonry',p(0,bottom),p(1,bottom),p(1,top-2.28),p(0,top-2.28),'#ddceba',[[0,0],[len/2.71,0],[len/2.71,(top-2.28-bottom)/1.19],[0,(top-2.28-bottom)/1.19]]);
    batch.quad('structure',p(0,top-2.3),p(1,top-2.3),p(1,top),p(0,top),'#666d6b');
    for(let y=top-2.18;y<top;y+=.18)batch.quad('structure',p(0,y,.036),p(1,y,.036),p(1,y+.085,-.036),p(0,y+.085,-.036),'#a1aaa6');
    const n=Math.ceil(len/1.4);
    for(let k=0;k<=n;k++){const t=k/n;batch.quad('structure',p(t-.003,top-2.27,-.05),p(t+.003,top-2.27,-.05),p(t+.003,top,-.05),p(t-.003,top,-.05),'#c2c7bd');}
  }
  batch.quad('roofs',...ring.map(([x,z])=>[x,top,z]),'#a3a59a');
  return true;
}
