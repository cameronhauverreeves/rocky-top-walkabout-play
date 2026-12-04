// OSM w49828220, with both original abutments. Distances are metres from the
// north abutment. Heights are 2016 USGS 3DEP bridge-deck returns minus NAVD88 240.
// TDOT, Survey Report for Historic Highway Bridges, entry 47-SR033-06.72:
// https://www.tn.gov/content/dam/tn/tdot/structures/historic-bridges/Chapter6b.pdf
const line=[[905.98,-573.44],[951.49,-491.83],[969.63,-458.74],[988.53,-425.26],
  [1018.04,-377.22],[1080.55,-272.55],[1097.35,-244.47],[1113.1,-218.4],
  [1126.4,-197.0],[1140.7,-173.8],[1185.4,-102.7]];
const route=[],heights=[[0,41.16],[90,40.66],[120,40.49],[150,40.26],[180,39.97],
  [210,39.61],[390,37.41],[420,37.02],[450,36.48],[480,35.74],[510,34.83],[525,34.29],[547.7,33.43]];
let total=0;
for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z,len=Math.hypot(dx,dz);
  route.push({x,z,dx:dx/len,dz:dz/len,start:total,end:total+len});total+=len;
}
const ids=new Set(['w49828220','w961359890','w1066436336','w1270774328','w1270774329']);
export const isHenleyWay=id=>ids.has(id);
function project(x,z){
  let best=Infinity,station=0;
  for(const s of route){
    const d=Math.max(0,Math.min(s.end-s.start,(x-s.x)*s.dx+(z-s.z)*s.dz));
    const dist=(x-s.x-d*s.dx)**2+(z-s.z-d*s.dz)**2;
    if(dist<best){best=dist;station=s.start+d;}
  }
  return {station,dist2:best};
}
export const isHenleyBridgeLine=line=>line.every(([x,z])=>project(x,z).dist2<16*16);
function grade(d){
  const i=heights.findIndex(h=>h[0]>=d);
  if(i===0)return heights[0][1];
  if(i<0)return heights.at(-1)[1];
  const [a,y]=heights[i-1],[b,h]=heights[i];return y+(h-y)*(d-a)/(b-a);
}
export function henleyDeckY(x,z,sidewalk=false){return grade(project(x,z).station)+(sidewalk ? .14 : 0);}
// Use the same full deck footprint on both sides of the play boundary. Only a
// walker already at its level can continue, between the parapets and abutments.
export function henleyWalkY(x,z,previousY){
  if(x<894 || x>1197 || z< -581 || z> -94)return undefined;
  const [ex,ez]=line.at(-1),s=route.at(-1),n=route[0];
  if((x-n.x)*n.dx+(z-n.z)*n.dz<-.01 || (x-ex)*s.dx+(z-ez)*s.dz>.01)return undefined;
  const {station,dist2}=project(x,z);
  if(dist2>11.72**2)return undefined;
  const y=grade(station)+(dist2>9.88**2 ? .14 : 0);
  return Number.isFinite(previousY)&&Math.abs(previousY-y)>1.0 ? undefined : y;
}
function pos(d,t,h){
  const s=route.find(s=>s.end>=d)||route.at(-1),a=d-s.start;
  return [s.x+s.dx*a-s.dz*t,h,s.z+s.dz*a+s.dx*t];
}

export function addHenleyBridge(T,scene,ground){
  const model=new T.Group();model.name='Henley Street Bridge';scene.add(model);
  const positions=[],colors=[],palette=new Map();
  function quad(a,b,c,d,hex){
    let rgb=palette.get(hex);if(!rgb){rgb=new T.Color(hex);palette.set(hex,rgb);}
    positions.push(...a,...b,...c,...a,...c,...d);
    for(let j=0;j<6;j++)colors.push(rgb.r,rgb.g,rgb.b);
  }
  // A longitudinal solid can change elevation, depth and width from end to end.
  function slab(a,b,l0,l1,r0,r1,topA,topB,baseA,baseB,top,side=top){
    const A=pos(a,l0,topA),B=pos(b,l1,topB),C=pos(b,r1,topB),D=pos(a,r0,topA),
      E=pos(a,l0,baseA),F=pos(b,l1,baseB),G=pos(b,r1,baseB),H=pos(a,r0,baseA);
    quad(A,D,C,B,top);quad(E,F,G,H,side);quad(E,A,B,F,side);quad(H,G,C,D,side);
    quad(E,H,D,A,side);quad(F,B,C,G,side);
  }
  const stone='#b4b2a5',fascia='#a5a497',rib='#c4c1b3',soffit='#8d9086',deck='#aaa9a0';
  function strip(a,b,l,r,h0,h1,underside,tint,sides=tint){
    slab(a,b,l,l,r,r,h0,h1,h0-underside,h1-underside,tint,sides);
  }
  const stops=[0,...route.map(s=>s.end),...Array.from({length:Math.floor(total/8)},(_,i)=>(i+1)*8)].sort((a,b)=>a-b);
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i],ha=grade(a),hb=grade(b);
    strip(a,b,-10.03,10.03,ha,hb,.73,deck,soffit);
    for(const sign of [-1,1]){
      const l=sign*9.88,r=sign*12.16;
      strip(a,b,Math.min(l,r),Math.max(l,r),ha+.14,hb+.14,.85,'#c9c6b9',fascia);
      const edge=sign*11.96;
      strip(a,b,edge-.17,edge+.17,ha+.32,hb+.32,.20,stone);
      strip(a,b,edge-.19,edge+.19,ha+1.19,hb+1.19,.20,'#c5c1b3',fascia);
      for(const t of [sign*.115,sign*8.59]){
        strip(a,b,t-.055,t+.055,ha+.016,hb+.016,.008,Math.abs(t)<1?'#ceaf55':'#dfdccc');
      }
      strip(a,b,sign*7.08-.45,sign*7.08+.45,ha-.6,hb-.6,1.20,fascia,soffit);
    }
  }
  for(let d=0;d<total;d+=1.06)for(const sign of [-1,1]){
    const a=Math.min(d+.14,total),y=grade(d),t=sign*11.96;
    strip(d,a,t-.12,t+.12,y+1.04,grade(a)+1.04,.74,stone);
  }
  for(let d=2;d<total-3;d+=12)for(const t of [-5.78,-2.88,2.88,5.78])
    strip(d,d+3.0,t-.06,t+.06,grade(d)+.018,grade(d+3.0)+.018,.009,'#e5e0d3');
  // TDOT's historic bridge inventory gives these six clear arch spans, in feet.
  // LiDAR locates the main navigation opening between stations 196 and 292.
  const piers=[63.2];for(const feet of [203,232,317,232,220,185])piers.push(piers.at(-1)+feet*.3048);
  const pierBase=4.4;
  for(const d of piers){
    const y=grade(d),foot=Math.min(y-14,12.3);
    // The pier nose projects beyond the widely separated arch ribs at water level.
    slab(d-3.15,d+3.15,-8.8,-8.8,8.8,8.8,foot,foot,pierBase,pierBase,'#9d9e91','#96988d');
    for(const side of [-1,1]){
      const t=side*7.05;
      strip(d-1.37,d+1.37,t-1.1,t+1.1,y-.60,y-.60,y-foot+.1,stone,fascia);
      strip(d-1.84,d+1.84,t-1.47,t+1.47,y-1.04,y-1.04,1.02,rib,fascia);
    }
  }
  for(let i=1;i<piers.length;i++){
    const a=piers[i-1],b=piers[i],span=b-a,segments=Math.ceil(span/2.7);
    const crown=d=>{const t=(d-a)/span;return grade(d)-3.18-span*.265*(2*t-1)**2;};
    for(let s=0;s<segments;s++){
      const d=a+s/segments*span,e=a+(s+1)/segments*span,base0=crown(d),base1=crown(e);
      const thick=n=>1.18+1.52*(2*(n-a)/span-1)**2;
      for(const t of [-7.05,7.05])slab(d,e,t-1.08,t-1.08,t+1.08,t+1.08,
        base0+thick(d),base1+thick(e),base0,base1,rib,stone);
    }
    const bays=Math.round(span/6.8);
    for(let j=1;j<bays;j++){
      const d=a+j/bays*span,h=grade(d),base=crown(d)+.82;
      if(h-base>1.8)for(const t of [-7.05,7.05]){
        strip(d-.38,d+.38,t-.54,t+.54,h-1.00,h-1.00,h-base-1,stone);
        strip(d-.69,d+.69,t-.72,t+.72,h-.86,h-.86,.84,rib,fascia);
      }
      strip(d-.32,d+.32,-11.68,11.68,h-.72,h-.72,.65,fascia);
      if(j%2===0)strip(d-.42,d+.42,-7.05,7.05,base+.29,base+.29,.67,stone);
    }
  }
  // Three shorter deck-girder spans stand on each riverbank.
  for(const [a,b] of [[0,piers[0]],[piers.at(-1),total]]){
    for(const t of [-7.0,-2.2,2.2,7.0])strip(a,b,t-.51,t+.51,grade(a)-.68,grade(b)-.68,1.8,fascia);
    for(let j=1;j<=2;j++){
      const d=a+(b-a)*j/3,y=grade(d);
      strip(d-.84,d+.84,-9.6,9.6,y-2.0,y-2.0,1.1,stone);
      for(const t of [-7.05,7.05])strip(d-.85,d+.85,t-.86,t+.86,y-2.5,y-2.5,y-6,stone,fascia);
    }
  }
  const lampStations=[4,34,63,85,101,124,147,172,196,219,241,263,292,314,335,363,386,407,430,458,487,520,544];
  const bulbs=[];
  for(const d of lampStations)for(const sign of [-1,1]){
    const y=grade(d),t=11.93*sign,metal='#514f45';
    strip(d-.4,d+.4,t-.36,t+.36,y+1.47,y+1.47,1.36,stone,fascia);
    strip(d-.17,d+.17,t-.17,t+.17,y+1.95,y+1.95,.5,metal);
    strip(d-.095,d+.095,t-.095,t+.095,y+8.67,y+8.67,6.74,metal);
    const arm=t-sign*.88;
    strip(d-.07,d+.07,Math.min(arm,t),Math.max(arm,t),y+8.70,y+8.70,.12,metal);
    bulbs.push(pos(d,arm,y+9.00));strip(d-.20,d+.20,arm-.20,arm+.20,y+9.37,y+9.37,.09,metal);
  }
  // Set the far abutment into the bank and tie its approach into the regional
  // terrain mesh on the mapped continuation of Chapman Highway.
  const endY=grade(total);
  strip(total-.7,total+.32,-12.18,12.18,endY-.02,endY-.02,8.1,stone,fascia);
  let lastY=endY,lastW=10.02;
  for(let j=1;j<=8;j++){
    const d=total+j*4,p=pos(d,0,0),f=j/8,h=(1-f)*(endY-.018*j*4)+f*(ground(p[0],p[2])+.23),w=10.02*(1-f)+5.45*f;
    slab(d-4,d,-lastW,-w,lastW,w,lastY,h,lastY-3.9,h-3.9,deck,fascia);lastY=h;lastW=w;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.receiveShadow=true;model.add(mesh);
  const glass=new T.InstancedMesh(new T.SphereGeometry(1,6,5),new T.MeshLambertMaterial({color:'#e8dfc6'}),bulbs.length);
  const marker=new T.Object3D();marker.scale.set(.22,.34,.22);
  bulbs.forEach((p,i)=>{marker.position.fromArray(p);marker.updateMatrix();glass.setMatrixAt(i,marker.matrix);});
  glass.computeBoundingSphere();model.add(glass);
}
