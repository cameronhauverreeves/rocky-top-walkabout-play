import {stadiumEntryFaces,inStadiumEntryCut} from './neyland-entry.js';
// Section bearings, row counts and deck profiles adapted from Stadium Seating Charts'
// CC BY 4.0 USGS lidar reconstruction: https://stadiumseatingcharts.com/neyland-stadium/data/
// License: https://creativecommons.org/licenses/by/4.0/
// The interpolated bowl and crowd are original geometry. 2026 checker assignments:
// https://checkertn.com/football/images/Checker_Neyland_Map_2026.pdf
const tau=Math.PI*2, radians=Math.PI/180;
const lowerSections='L 0 62|M 9 62|N 18 62|O 26 62|P 35 62|Q 44 67|R 52 59|S 64 59|T 81 59|U 99 59|V 116 59|W 124 59|X1 130 58|X2 135 42|X3 141 58|X4 148 42|X5 155 58|Y6 163 58|Y7 172 58|Y8 180 58|Y9 189 58|Y10 197 58|Z11 206 58|Z12 214 58|Z13 221 58|Z14 227 42|Z15 231 52|A 236 63|B 244 63|C 261 63|D 279 66|E 296 63|F 308 63|G 316 67|H 324 67|I 333 62|J 342 62|K 350.5 62';
const upperSections='LL 0 35|MM 8.6 35|NN 17 35|OO 25.9 35|PP 34.1 35|QQ 52.4 35|T1 62.1 17|T2 68.8 17|T3 79.4 17|T4 90.7 17|T5 101.8 17|T6 112.3 17|T7 118.5 17|XX1 122.5 26|XX2 130.1 26|XX3 138.4 26|XX4 146.9 26|XX5 155.1 26|YY6 163.2 26|YY7 169.4 26|DECK 180 6|YY9 190.4 26|YY10 197.2 26|ZZ11 205.7 26|ZZ12 214 26|ZZ13 222.6 26|ZZ14 231.3 26|ZZ15 239 26|AA 244.2 35|BB 254.1 22|CC 264.3 22|DD 274.7 22|EE 285.5 22|FF 295.1 35|GG 307.9 35|HH 325.4 35|II 334.6 35|JJ 343.5 35|KK 351.6 35';
// Common construction stations carry perpendicular aisles across the straights
// and let them fan out through the end zones. Each list runs from end to sideline.
const profiles={
  lowerFront:[[63.5,0],[62.8,12],[60.6,23],[58.5,28.8],[55.5,33.4],[50.2,36.6],[42,38.4],[23,39.1],[0,39.2]],
  lowerBack:[[104,0],[102.8,20],[97.7,38],[88.8,53.6],[74.1,66.4],[56.3,76.1],[42,79.6],[23,80],[0,80]],
  upperFront:[[96.2,0],[94.5,18.1],[89.6,35.5],[81.1,51.7],[67.3,65.0],[53.6,70.3],[42,72.0],[23,72.0],[0,72.0]],
  upperBack:[[120.0,0],[118.1,22.4],[112.0,43.9],[101.7,64.8],[84.4,81.0],[65.6,92.4],[42,94.1],[23,86.8],[0,86.8]]
};
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const mix=(a,b,t)=>a+(b-a)*t;
function profilePoint(s,edge) {
  const station=((s%32)+32)%32,quarter=Math.floor(station/8);
  const along=quarter%2?8-(station%8):station%8, i=Math.min(7,Math.floor(along)),t=along-i;
  const pts=profiles[edge],a=pts[i],b=pts[i+1];
  // Cubic Hermite along the outline, with tangents parallel to the axes at the poles.
  function coord(k){
    const lo=i?pts[i-1][k]:k===0?b[k]:-b[k];
    const hi=i<7?pts[i+2][k]:k===0?-a[k]:a[k];
    const t2=t*t,t3=t*t*t;
    return (2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*(b[k]-lo)*.5
      +(-2*t3+3*t2)*b[k]+(t3-t2)*(hi-a[k])*.5;
  }
  const south=quarter===0||quarter===3, west=quarter<2;
  let u=coord(0),v=coord(1);
  const endWeight=clamp(u/52,0,1),north=Number(!south);
  u-=north*endWeight*({lowerFront:2.6,lowerBack:4.2,upperFront:-.7,upperBack:5.0}[edge]);
  if(edge==='upperBack'){
    const middle=clamp((61-u)/20,0,1);
    if(west)v=mix(v,83.6,middle);
    if(north)v-=Math.max(0,7*(1-Math.abs(along-5)/2.5));
  }
  if(edge==='lowerFront'&&west)v-=.35*clamp(v/10,0,1);
  return [south?u:-u,west?v:-v];
}
function deckHeight(s,edge) {
  if(edge==='lowerFront')return 1.92;
  const [u,v]=profilePoint(s,edge);
  if(edge==='lowerBack')return 19.4-.85*clamp(-u/65,0,1);
  if(edge==='upperFront')return 23.6;
  const side=clamp((61-Math.abs(u))/28,0,1);
  return mix(u<0?34.7:41.25,v>0?31.65:32.6,side);
}
const ramp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const polar=(s,edge)=>{const p=profilePoint(s,edge);return Math.atan2(p[1],p[0]);};
function stationAt(theta,edge){
  const a=((theta%tau)+tau)%tau;
  let lo=0,hi=32;
  for(let i=0;i<17;i++){
    const mid=(lo+hi)/2,w=polar(mid,edge);
    if((w<0?w+tau:w)<a)lo=mid;else hi=mid;
  }
  return (lo+hi)/2;
}
// API for the exterior structure: chart u points south and chart v points west.
// Meshes below convert to the stadium root's north/east axes when emitted.
export function bowlEdge(theta,edge){
  const s=stationAt(theta,edge),[u,v]=profilePoint(s,edge);
  return [u,deckHeight(s,edge),v];
}
function rowPoint(s,upper,t){
  const front=upper?'upperFront':'lowerFront',back=upper?'upperBack':'lowerBack';
  const a=profilePoint(s,front),b=profilePoint(s,back);
  const y=mix(deckHeight(s,front),deckHeight(s,back),.89*t+.11*t*t);
  return [mix(a[0],b[0],t),y,mix(a[1],b[1],t)];
}
const raise=(p,h)=>[p[0],p[1]+h,p[2]];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
function sections(text,upper){
  const entries=text.split('|').map(part=>{
    const [name,deg,rows]=part.split(' ');
    return {name,rows:Number(rows),s:stationAt(Number(deg)*radians,upper?'upperFront':'lowerBack')};
  });
  return entries.map((entry,i)=>{
    const prev=i?entries[i-1].s:entries.at(-1).s-32;
    const next=i<entries.length-1?entries[i+1].s:entries[0].s+32;
    return {...entry,start:(entry.s+prev)/2,end:(entry.s+next)/2};
  });
}
function sectionOrange(name,row){
  if(name==='DECK')return true;
  if(/^T\d/.test(name)){const n=+name.slice(1);return n===7||n%2===0;}
  const digit=name.match(/\d+/);
  if(digit){
    const base=name.replace(/^([XYZ])\1/,'$1'),upper=name!==base;
    const orange=base==='X3'||base==='Z15'?(upper||row>=16):+digit[0]%2===1;
    return upper?!orange:orange;
  }
  const odd=name.charCodeAt(0)%2===1;
  return name.length>1?odd:row<=(name>='R'?19:29)?odd:!odd;
}
const lower=sections(lowerSections,false),upper=sections(upperSections,true);
// South end-zone visiting-team / media tunnel. The recessed lower rows at L,
// recorded in the USGS section profile, give the opening its extra headroom.
function inTunnel(u,v){return u>60&&Math.abs(v)<3.15;}
const collision=[];
for(let i=0;i<512;i++){
  const a=i*tau/512,f=bowlEdge(a,'lowerFront'),b=bowlEdge(a,'lowerBack');
  collision.push([Math.hypot(f[0],f[2]),Math.hypot(b[0],b[2])]);
}
export function stadiumBowlBlocked(localX,localZ){
  const u=-localX,v=-localZ;
  if(inTunnel(u,v))return false;
  const i=((Math.atan2(v,u)/tau+1)%1)*512,j=Math.floor(i);
  const a=collision[j],b=collision[(j+1)%512],r=Math.hypot(u,v);
  return r>=mix(a[0],b[0],i-j)-.13&&r<=mix(a[1],b[1],i-j)+.12;
}

function seatingMesh(THREE){
  const positions=[],colors=[],indices=[],cache=new Map();
  const color=hex=>{if(!cache.has(hex))cache.set(hex,new THREE.Color(hex));return cache.get(hex);};
  function quad(a,b,c,d,hex){
    const face=[a,b,c,d],ink=color(hex);
    for(const polygon of stadiumEntryFaces(face,22)??[face]){
      const i=positions.length/3;
      for(const p of polygon){positions.push(-p[0],p[1],-p[2]);colors.push(ink.r*255,ink.g*255,ink.b*255);}
      for(let j=1;j<polygon.length-1;j++)indices.push(i,i+j,i+j+1);
    }
  }
  // Tubular rail or rectangular beam with a stable four-sided cross-section.
  function rail(a,b,r,hex){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length=Math.hypot(dx,dy,dz);
    if(length<.02)return;
    const flat=Math.hypot(dx,dz),u=flat?[dz*r/flat,0,-dx*r/flat]:[r,0,0];
    const v=[(dy*u[2]-dz*u[1])/length,(dz*u[0]-dx*u[2])/length,(dx*u[1]-dy*u[0])/length];
    const corners=p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([s,t])=>p.map((n,k)=>n+s*u[k]+t*v[k]));
    const l=corners(a),h=corners(b);
    for(let k=0;k<4;k++)quad(l[k],l[(k+1)%4],h[(k+1)%4],h[k],hex);
  }
  function finish(root){
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geom.setAttribute('color',new THREE.Uint8BufferAttribute(colors,3,true));geom.setIndex(indices);
    geom.computeVertexNormals();geom.computeBoundingSphere();
    const obj=new THREE.Mesh(geom,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
    obj.name='Neyland grandstands, bleachers and section portals';obj.receiveShadow=true;root.add(obj);
  }
  return {quad,rail,finish};
}

function addTier(parts,people,upperTier){
  const {quad,rail}=parts,sectionsHere=upperTier?upper:lower;
  for(const sec of sectionsHere){
    const {name,rows,start,end}=sec,social=name==='DECK';
    const middle=sec.s;
    const frontWidth=dist(rowPoint(start,upperTier,0),rowPoint(end,upperTier,0));
    const slices=Math.max(3,Math.ceil(frontWidth/3.4));
    const wideRow=upperTier?Math.round(rows*.44):/^\D\d/.test(name)?16:name.charAt(0)>='R'?19:29;
    const total=rows+2.0;
    const at=(s,t)=>rowPoint(s,upperTier,social?t*.265:t);
    function steppedPoint(s,t,base,dy=0){
      const p=at(s,t);p[1]=at(s,base)[1]+dy;return p;
    }
    const skin='#77796d',wall='#898b80',tread='#9d9c90',face='#616459';
    function strip(a,b,t0,t1,h,dy,color){
      quad(steppedPoint(a,t0,h,dy),steppedPoint(a,t1,h,dy),steppedPoint(b,t1,h,dy),steppedPoint(b,t0,h,dy),color);
    }
    function upright(a,b,t,y0,y1,color){
      quad(steppedPoint(a,t,y0),steppedPoint(b,t,y0),steppedPoint(b,t,y1),steppedPoint(a,t,y1),color);
    }
    for(let j=0;j<slices;j++){
      const l=mix(start,end,j/slices),r=mix(start,end,(j+1)/slices);
      const a=at(l,0),b=at(r,0),c=at(r,1),d=at(l,1);
      const mouth=name==='L'&&Math.abs((a[2]+b[2])*.5)<3.5;
      const leftSoffit=mouth?at(l,.18):a,rightSoffit=mouth?at(r,.18):b;
      quad(raise(leftSoffit,-.38),raise(rightSoffit,-.38),raise(c,-1.24),raise(d,-1.24),face);
      if(mouth)continue;
      quad(raise(a,upperTier?-1.02:-1.91),a,b,raise(b,upperTier?-1.02:-1.91),upperTier?'#5a6263':'#9c9684');
      if(upperTier){
        const top=raise(a,.68),topB=raise(b,.68);
        rail(raise(a,.01),top,.028,wall);rail(top,topB,.034,wall);
      }
    }
    for(let row=0;row<rows;row++){
      const f=(row+(row>=wideRow?2:0))/total,t=(row+1+(row>=wideRow?2:0))/total;
      const mid=(f+t)/2;
      if(row===wideRow){
        const left=f-2/total;
        for(let j=0;j<slices;j++){
          const a=mix(start,end,j/slices),b=mix(start,end,(j+1)/slices);
          strip(a,b,left,f,left,0,tread);upright(a,b,f,left,f,face);
        }
      }
      const pa=at(start,mid),pb=at(end,mid);
      const width=dist(pa,pb);
      const aisle=clamp(.72/width,.012,.16);
      // Lower/upper tunnel entrances open into the cross aisle; the adjoining
      // five rows have concrete side cheeks instead of a painted black doorway.
      const exit=row>=wideRow-6&&row<wideRow;
      const extra=exit?Math.min(.17,2.05/width):0;
      const lo=mix(start,end,aisle+extra),hi=mix(start,end,1-aisle);
      // Central south service tunnel extends from field grade under row 10.
      const tunnel=name==='L'&&row<11,opening=tunnel?Math.min(.33,3.4/width):0;
      const pieces=tunnel?[[lo,mix(start,end,.5-opening)],[mix(start,end,.5+opening),hi]]:[[lo,hi]];
      const orange=sectionOrange(name,row+1);
      const club=upperTier&&name.startsWith('T')||!upperTier&&['R','S','T','U','V','W'].includes(name)&&row<19;
      const shade=!upperTier?1-.36*clamp((f-.76)/.23,0,1):1;
      for(const [left,right] of pieces){
        const n=Math.max(1,Math.ceil(slices*(right-left)/(end-start)));
        for(let j=0;j<n;j++){
          const a=mix(left,right,j/n),b=mix(left,right,(j+1)/n);
          strip(a,b,f,t,f,0,tread);
          upright(a,b,t,f,t,face);
          // Silver plank behind the seated crowd, with its folded metal fascia.
          strip(a,b,mix(f,t,.56),mix(f,t,.95),f,.40,club?'#777a74':'#a7aca8');
          const a0=steppedPoint(a,mix(f,t,.56),f,.40),b0=steppedPoint(b,mix(f,t,.56),f,.40);
          quad(raise(a0,-.09),a0,b0,raise(b0,-.09),club?'#565b58':'#777f7c');
        }
        // Individual fans keep physical spacing along the actual rows, with
        // the same centimeter-scale spacing on the straight and curved decks.
        const a=at(left,mix(f,t,.76)),b=at(right,mix(f,t,.76)),len=dist(a,b);
        const count=Math.max(1,Math.floor(len/(club?.59:.49)));
        for(let k=0;k<count;k++){
          if(people.random()<.040+(club?.035:0))continue;
          const u=(k+.5+(people.random()-.5)*.19)/count;
          const s=mix(left,right,u),point=at(s,mix(f,t,.70));
          point[1]=at(s,f)[1];
          people.place(point,middle,upperTier,orange,shade);
        }
      }
      // Side risers form a continuous two-step gangway between successive bleachers.
      for(const [a,b] of [[start,mix(start,end,aisle)],[mix(start,end,1-aisle),end]]){
        strip(a,b,f,mid,f,0,'#b0afa4');upright(a,b,mid,f,mid,'#84877e');
        strip(a,b,mid,t,mid,0,'#acafa6');upright(a,b,t,mid,t,'#83877c');
      }
      if(exit){
        const wallAt=lo,A=at(wallAt,f),B=at(wallAt,t);
        const floor=(wideRow-6)/total,low=at(wallAt,floor)[1]-.12;
        quad([A[0],low,A[2]],raise(A,.57),raise(B,.57),[B[0],low,B[2]],skin);
        const l=mix(start,end,aisle);
        if(row===wideRow-1){
          const p=at(l,t),q=at(lo,t);
          quad([p[0],low,p[2]],[q[0],low,q[2]],q,p,'#232824');
          rail(raise(p,.55),raise(q,.55),.044,'#727b75');
        }
      }
      if(row%7===2&&row<rows-4&&!exit){
        const p=at(start,f),q=at(start,Math.min(1,t+2.2/total));
        rail(p,raise(p,.77),.031,'#9a9e98');rail(raise(p,.77),raise(q,.77),.031,'#a5a8a0');rail(q,raise(q,.77),.031,'#9a9e98');
      }
    }
    if(social){
      for(let k=0;k<slices;k++){
        const a=mix(start,end,k/slices),b=mix(start,end,(k+1)/slices);
        const l=at(a,1),r=at(b,1),o=rowPoint(a,true,1),p=rowPoint(b,true,1);
        o[1]=l[1];p[1]=r[1];quad(l,o,p,r,'#b1a99a');
        rail(raise(o,.08),raise(o,1.13),.037,'#59635b');
        rail(raise(o,1.12),raise(p,1.12),.045,'#636c65');
        for(let j=0;j<9;j++){
          const t=people.random(),v=.13+people.random()*.28,spot=ramp(ramp(l,r,t),ramp(o,p,t),v);
          people.place(spot,middle,true,true,1);
        }
      }
    }
  }
}

function spectators(THREE,root){
  let seed=639082;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const palette=hex=>hex.map(c=>new THREE.Color(c));
  const oranges=palette(['#ff790f','#f37610','#fa7d12','#f76710','#ff8a23','#e9680c','#ef6e12','#e6741e']);
  const whites=palette(['#f5f0e7','#eeeae0','#f5f4f1','#ece8e1','#d6d6d0','#f1ece3']);
  const other=palette(['#515351','#374653','#9b9a93','#b88357','#a8a49c','#512e31']);
  const skins=palette(['#cd9a77','#bf8a6c','#a97652','#8d624a','#674338','#dbab86','#c18865','#e7b78d']);
  const buckets=new Map(),choose=list=>list[Math.floor(random()*list.length)];
  function place(pos,s,up,orange,shade){
    if(!up&&inStadiumEntryCut(pos[0],pos[1],pos[2],22,.55))return;
    const index=(Math.floor((s+32)%32/2))+(up?16:0);
    let b=buckets.get(index);
    if(!b){b={xyz:[],pose:[],shirts:[],skins:[]};buckets.set(index,b);}
    const [u,y,v]=pos,hyp=Math.hypot(u,v);
    b.xyz.push(-u,y,-v);
    b.pose.push(u/hyp,v/hyp,.91+random()*.18,random());
    const chance=random();
    const fabric=choose(chance<.072?other:(chance<.118?!orange:orange)?oranges:whites),skin=choose(skins);
    for(const [pal,array] of [[fabric,b.shirts],[skin,b.skins]])array.push(pal.r*shade,pal.g*shade,pal.b*shade);
  }

  // Jointed seated profiles for the nearby sections. Each instanced person faces
  // the field. Heads, shoulders, separate knees, shoes and sleeves have volume.
  function person(){
    const p=[],idx=[],part=[],arms=[];
    function solid(rings,material,n=6,arm=0){
      const first=p.length/3;
      for(const [x,y,z,w,d] of rings)for(let j=0;j<n;j++){
        const a=(j+.5)*tau/n;p.push(x+w*Math.cos(a),y,z+d*Math.sin(a));part.push(material);arms.push(arm);
      }
      for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
        const a=first+(i-1)*n+j,b=first+(i-1)*n+(j+1)%n;idx.push(a,a+n,b,b,a+n,b+n);
      }
      const last=first+(rings.length-1)*n;
      for(let j=1;j<n-1;j++)idx.push(last,last+j+1,last+j);
    }
    solid([[0,.46,0,.16,.13],[0,.54,0,.205,.13],[0,.95,-.015,.22,.13],[0,1.04,-.008,.155,.095]],0,6);
    solid([[0,1.02,-.005,.07,.068],[0,1.09,-.005,.101,.10],[0,1.20,-.013,.11,.108],[0,1.26,-.018,.075,.082]],1);
    solid([[0,1.185,-.020,.109,.104],[0,1.245,-.020,.102,.103],[0,1.275,-.020,.07,.072]],3);
    for(const sign of [-1,1]){
      solid([[sign*.105,.43,.035,.094,.088],[sign*.105,.48,.167,.085,.13]],2,4);
      solid([[sign*.107,.12,.165,.057,.067],[sign*.104,.43,.175,.074,.083]],2,4);
      solid([[sign*.109,.055,.217,.069,.114],[sign*.109,.145,.192,.068,.091]],4,4);
      solid([[sign*.205,.78,.011,.070,.079],[sign*.185,.956,.006,.072,.079]],0,5,sign);
      solid([[sign*.143,.596,.162,.047,.046],[sign*.201,.681,.133,.056,.053],[sign*.205,.824,.017,.053,.057]],1,5,sign);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('piece',new THREE.Float32BufferAttribute(part,1));g.setAttribute('arm',new THREE.Float32BufferAttribute(arms,1));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  function finish(){
    const high=person(),frameSize=new THREE.Vector2(),sColor='#include <colorspace_fragment>';
    const common=`attribute vec4 fanPose;attribute vec3 shirt;attribute vec3 skin;varying vec3 clothes;varying vec3 complexion;varying float variation;`;
    const shade=`#include <tonemapping_fragment>\n${sColor}`;
    const detailed=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`
      ${common} attribute float piece;attribute float arm;attribute vec3 fanCenter;varying vec3 personColor;
      void main(){vec2 face=fanPose.xy;vec2 side=vec2(face.y,-face.x);
        vec3 q=position;
        if(arm!=0.&&((arm>0.&&fanPose.w>.86)||(arm<0.&&fanPose.w<.10)||fanPose.w>.977)){
          vec2 elbow=q.zy-vec2(.006,.95);
          float turn=2.45+.38*fanPose.w;
          q.zy=vec2(.006,.95)+mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*elbow;
          q.x+=arm*max(0.,q.y-.95)*.68;
        }
        q.x*=.87+.26*fanPose.w; q.y*=fanPose.z;
        q.z+=(fanPose.w-.5)*q.y*.12;float lift=step(.91,fanPose.w)*.16;
        q.y+=lift*smoothstep(.4,.82,q.y);
        vec3 c=piece<.5?shirt:piece<1.5?skin:piece<2.5?mix(vec3(.034,.053,.069),vec3(.13,.14,.14),fanPose.w):
          piece<3.5?(fanPose.w>.72?shirt:skin*(.12+.20*fanPose.w)):vec3(.061,.056,.05);
        vec2 n=side*normal.x+face*normal.z;
        personColor=c*(.77+.30*max(0.,dot(vec3(n.x,normal.y,n.y),vec3(-.42,.85,.30))));
        vec2 xz=side*q.x+face*q.z;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(fanCenter+vec3(xz.x,q.y,xz.y),1.);
      }`,fragmentShader:`varying vec3 personColor;void main(){gl_FragColor=vec4(personColor,1.);\n${shade}\n}`});
    // At long range the head, shoulders and shirt occupy only a few pixels.
    // Draw them in a single antialiased point per person, retaining the actual
    // seat/skin/shirt coordinates rather than baking the crowd into the deck.
    const distant=new THREE.ShaderMaterial({uniforms:{drawHeight:{value:720}},vertexShader:`
      ${common}uniform float drawHeight;varying float px;varying float overhead;
      void main(){vec4 m=modelViewMatrix*vec4(position+vec3(0.,.83*fanPose.z,0.),1.);
        gl_Position=projectionMatrix*m;float sz=.99*fanPose.z*drawHeight*projectionMatrix[1][1]/(-2.*m.z);
        gl_PointSize=clamp(sz,.72,38.);px=gl_PointSize; clothes=shirt; complexion=skin;variation=fanPose.w;
        overhead=clamp(dot(normalize(-m.xyz),normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz)),0.,1.);
      }`,fragmentShader:`
      varying vec3 clothes;varying vec3 complexion;varying float variation;varying float px;varying float overhead;
      void main(){
        vec2 q=gl_PointCoord-vec2(.5);q.y+=.032;
        float w=mix(.253,.283,overhead)*(.92+.14*variation),shoulder=1.-smoothstep(.27,.48,abs(q.y+.045));
        float halfWidth=w*(.57+.43*shoulder);
        float shirtEdge=max(abs(q.x)/halfWidth,abs(q.y-.095)/mix(.335,.255,overhead));
        vec2 head=vec2(q.x/.111,(q.y+mix(.287,.135,overhead))/.135);
        float headEdge=length(head);
        float hand=3.;
        if(variation>.86||variation<.10){
          float side=variation>.86?1.:-1.;
          vec2 line=q-vec2(side*.224,-.084),reach=vec2(side*.090,-.26);
          hand=length(line-reach*clamp(dot(line,reach)/dot(reach,reach),0.,1.))/.047;
        }
        if(min(min(shirtEdge,headEdge),hand)>1.&&px>1.75)discard;
        vec3 tissue=mix(complexion,complexion*.27,smoothstep(.09,.46,overhead-q.y+variation*.16));
        vec3 col=mix(clothes*(1.-.22*abs(q.x)/halfWidth),tissue,1.-smoothstep(.77,1.1,headEdge));
        if(hand<1.&&shirtEdge>1.)col=tissue;
        if(px<3.)col=mix(clothes*.89,col,smoothstep(1.,3.,px));
        gl_FragColor=vec4(col,1.);\n${shade}\n}`});
    let count=0;
    for(const b of buckets.values()){
      const n=b.xyz.length/3;count+=n;
      const center=new THREE.Vector3();
      for(let i=0;i<b.xyz.length;i+=3){center.x+=b.xyz[i];center.y+=b.xyz[i+1];center.z+=b.xyz[i+2];}
      center.multiplyScalar(1/n);
      for(let i=0;i<b.xyz.length;i+=3){b.xyz[i]-=center.x;b.xyz[i+1]-=center.y;b.xyz[i+2]-=center.z;}
      const attr=(values,k,inst)=>inst?new THREE.InstancedBufferAttribute(new Float32Array(values),k):new THREE.Float32BufferAttribute(values,k);
      const buffer=(inst)=>{
        const g=inst?new THREE.InstancedBufferGeometry():new THREE.BufferGeometry();
        if(inst){g.index=high.index;for(const k of ['position','normal','piece','arm'])g.setAttribute(k,high.attributes[k]);g.instanceCount=n;}
        g.setAttribute(inst?'fanCenter':'position',attr(b.xyz,3,inst));
        g.setAttribute('fanPose',attr(b.pose,4,inst));g.setAttribute('shirt',attr(b.shirts,3,inst));g.setAttribute('skin',attr(b.skins,3,inst));
        return g;
      };
      const points=buffer(false);points.computeBoundingSphere();points.boundingSphere.radius+=1.7;
      const solid=buffer(true);solid.boundingSphere=points.boundingSphere.clone();
      const near=new THREE.Mesh(solid,detailed),far=new THREE.Points(points,distant);
      far.onBeforeRender=renderer=>{distant.uniforms.drawHeight.value=renderer.getDrawingBufferSize(frameSize).y;};
      const lod=new THREE.LOD();lod.name='Checker Neyland spectators';lod.position.copy(center);
      // The detailed sections are restricted to genuinely close positions. Both
      // levels use the same seat positions and shirt assignments.
      lod.addLevel(near,0);lod.addLevel(far,33,.1);root.add(lod);
    }
    return count;
  }
  return {place,random,finish};
}
// Behind the last lower rows is an enclosed circulation level, underneath the
// upper rake. From the pitch, sightlines past its front columns end on a deep,
// shaded back wall. Service openings have real reveals and a further rear wall.
function concourseInterior(parts){
  const {quad,rail}=parts,bays=112;
  const xz=(p,dy)=>[p[0],dy,p[2]];
  const face=(s)=>{
    const last=rowPoint(s,false,1),lip=rowPoint(s,true,0);
    const back=rowPoint(s,true,.80),recess=rowPoint(s,true,.89);
    const bottom=last[1]-.82,head=back[1]-1.55;
    return {last,lip,back,recess,bottom,head};
  };
  for(let i=0;i<bays;i++){
    const l=face(32*i/bays),r=face(32*(i+1)/bays);
    const baseA=xz(l.back,l.bottom),baseB=xz(r.back,r.bottom);
    const crownA=xz(l.back,l.head),crownB=xz(r.back,r.head);
    const ledgeA=xz(l.last,l.bottom),ledgeB=xz(r.last,r.bottom);
    quad(ledgeA,baseA,baseB,ledgeB,'#514f47');
    const clearance=3.12;
    const waistA=raise(baseA,clearance),waistB=raise(baseB,clearance);
    quad(waistA,waistB,crownB,crownA,'#373a37');
    const left=ramp(baseA,baseB,.17),right=ramp(baseA,baseB,i%4===1?.70:.50);
    const topLeft=raise(left,clearance),topRight=raise(right,clearance);
    quad(baseA,left,topLeft,waistA,'#43433d');quad(right,baseB,waistB,topRight,'#43433d');
    const deepL=ramp(xz(l.recess,l.bottom),xz(r.recess,r.bottom),.17);
    const deepR=ramp(xz(l.recess,l.bottom),xz(r.recess,r.bottom),i%4===1?.70:.50);
    quad(left,deepL,raise(deepL,clearance),topLeft,'#2e322e');
    quad(right,topRight,raise(deepR,clearance),deepR,'#3c403a');
    quad(topLeft,raise(deepL,clearance),raise(deepR,clearance),topRight,'#2d302c');
    // A handful of narrow horizontal openings give the concourse glimpses of
    // daylight. Most bays have a dark service door behind the deep return.
    const shutter=i%13===2?2.82:clearance;
    quad(deepL,deepR,raise(deepR,shutter),raise(deepL,shutter),'#343a35');
    if(i%13===2)rail(raise(deepL,2.99),raise(deepR,2.99),.030,'#838b81');
    const column=ramp(l.lip,l.back,.22);
    const head=xz(column,mix(l.lip[1],l.head,.22)-.94),foot=xz(column,l.bottom);
    rail(foot,head,.135,'#73766c');
  }
}

// Metal display cabinets are mounted across the cantilevered deck's field side.
function fasciaDisplay(THREE,root){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#212427';ctx.fillRect(0,0,1536,64);
  ctx.font='900 48px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#ff8b24';ctx.fillText('TENNESSEE',272,32);
  ctx.fillStyle='#c9570c';ctx.fillRect(520,0,486,64);
  ctx.fillStyle='#fff4e6';ctx.fillText('GO VOLS',763,32);
  ctx.fillStyle='#ddded8';ctx.fillText('ROCKY TOP',1288,32);
  for(const start of [0,464,1008,1472])for(let col=0;col<4;col++)for(let row=0;row<4;row++){
    ctx.fillStyle=(col+row)%2?'#ed7f24':'#e6dfcf';ctx.fillRect(start+col*16,row*16,16,16);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;map.anisotropy=4;
  const verts=[],uv=[],indices=[],divisions=352;
  let station=0,last;
  for(let i=0;i<=divisions;i++){
    const s=i/divisions*32,p=rowPoint(s,true,0),r=Math.hypot(p[0],p[2]),offset=(r-.055)/r;
    if(last)station+=dist(last,p);last=p;
    verts.push(-p[0]*offset,p[1]-.94,-p[2]*offset,-p[0]*offset,p[1]-.12,-p[2]*offset);
    uv.push(station/24.6,0,station/24.6,1);
    if(i){const a=(i-1)*2;indices.push(a,a+2,a+3,a,a+3,a+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();
  const display=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,toneMapped:false}));
  display.name='Neyland upper-deck LED fascia';root.add(display);
}
export function addNeylandBowl(THREE,root){
  const parts=seatingMesh(THREE),people=spectators(THREE,root);
  addTier(parts,people,false);addTier(parts,people,true);
  // Keep both reveals and the concrete soffit of the south end-zone field tunnel
  // in the real gap through the front rows. Exit onto the existing service drive.
  const mouth=63.3,rear=102,clear=4.2,w=3.25;
  for(const sign of [-1,1])parts.quad([mouth,0,w*sign],[rear,0,w*sign],[rear,clear,w*sign],[mouth,clear,w*sign],'#646765');
  parts.quad([mouth,clear,-w],[mouth,clear,w],[rear,clear,w],[rear,clear,-w],'#727775');
  const tunnelFloor=u=>.10+.39*clamp((u-63.4)/40.6,0,1);
  for(let i=0;i<12;i++){
    const a=mix(mouth,104,i/12),b=mix(mouth,104,(i+1)/12);
    parts.quad([a,tunnelFloor(a),-w],[a,tunnelFloor(a),w],[b,tunnelFloor(b),w],[b,tunnelFloor(b),-w],i%2?'#94908a':'#97948e');
    if(i%2===1){
      for(const sign of [-1,1]){
        const v=(w-.055)*sign;
        parts.quad([a+.3,2.75,v],[a+1.42,2.75,v],[a+1.42,2.92,v],[a+.3,2.92,v],'#dfdbbe');
      }
    }
  }
  concourseInterior(parts);parts.finish(root);fasciaDisplay(THREE,root);const fanCount=people.finish();root.userData.neylandSpectators=fanCount;
}
