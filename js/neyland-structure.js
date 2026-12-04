import {stadiumEntryFaces} from './neyland-entry.js';
// The frame uses the two sidelines and end lines of Shields–Watkins Field.
// Elevations and outlines of the canopies, skyboxes and ramps were checked
// against 2016 USGS first returns, 2025 NAIP and Tennessee Athletics' gate plan.
import { groundHeight } from './elevation.js';
import { bowlEdge } from './neyland-bowl.js';

const center=[451.205,-109.995],c=.593684625,s=.804697811,deg=Math.PI/180;
const world=(u,v)=>[center[0]+u*c-v*s,center[1]+u*s+v*c];
const local=(x,z)=>[(x-center[0])*c+(z-center[1])*s,-(x-center[0])*s+(z-center[1])*c];
const ground=(u,v)=>groundHeight(...world(u,v));
const mix=(a,b,t)=>a+(b-a)*t;

// Radius to the open steel frame at ten-degree intervals. Positive u is toward
// the south scoreboard, positive v toward the Peyton Manning Pass entrance.
const exterior=[121,121,121.4,121.6,121.2,117.6,111.0,106,101.8,100.4,101.8,106.2,115.0,
  119.9,124.1,124.1,124.0,123.8,124.2,124.1,124.6,124.7,124.1,120.3,115.4,108.8,
  104.1,101.8,104.1,109.0,110.5,116.6,119.7,120.9,121.1,121.0];
function radius(a){
  const i=(a/deg/10%36+36)%36,k=Math.floor(i);
  return mix(exterior[k],exterior[(k+1)%36],i-k);
}
const polar=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
const edge=(a,delta,y)=>polar(a,radius(a)+delta,y);
const atY=(p,y)=>[p[0],y,p[2]];
const radial=(a,v,y)=>[v[0]+Math.cos(a),y,v[2]+Math.sin(a)];
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));

// Surveyed landings of the long Gate 10 run. Each station records u, absolute
// elevation, v, and deck width. The inner end meets the south concourse.
const southRamp=[[153.0,31.8,83.3,8.2],[151.0,32.04,77.4,8.2],[146.6,34.15,64.2,8.35],
  [142.5,36.15,51.6,8.35],[138.4,38.2,38.2,8.35],[134.5,40.2,25,8.35],
  [130.5,42.1,12.1,8.4],[127.55,43.2,2.0,9.7],[122,43.2,-1.8,9.8],[117,43.2,-2.2,9.8]];
southRamp[0][1]=ground(southRamp[0][0],southRamp[0][2])+.11;
const northRamp=[];
for(let j=0;j<20;j++){
  const a=(190+j*2.7)*deg,extra=9.0-.040*j;
  northRamp.push([...edge(a,extra,46.1-j*.175),5.75]);
}
// The mapped external northern ramp is a multi-level crescent. The upslope
// flights share landings rather than alternating the direction of circulation.
function rampProfile(stations,x,z,previousY,ceiling){
  let highest;
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i],dx=b[0]-a[0],dz=b[2]-a[2],ss=dx*dx+dz*dz;
    const t=((x-a[0])*dx+(z-a[2])*dz)/ss;
    if(t<-.018||t>1.018)continue;
    const dist=Math.abs((x-a[0])*dz-(z-a[2])*dx)/Math.sqrt(ss);
    if(dist>mix(a[3],b[3],t)/2-.15)continue;
    const y=mix(a[1],b[1],Math.min(1,Math.max(0,t)));
    if(ceiling!==undefined){
      if(y<=ceiling&&(highest===undefined||y>highest))highest=y;
    }else if(!Number.isFinite(previousY)||Math.abs(y-previousY)<1.05)return y;
  }
  return highest;
}
export function neylandRampSurface(x,z,previousY,ceiling){
  const [u,v]=local(x,z);
  if(u>110&&u<161&&v>-12&&v<91)return rampProfile(southRamp,u,v,previousY,ceiling);
  if(u< -51&&u>=-139&&v<-9&&v>=-108){
    for(const drop of [0,8.1,16.2]){
      const y=rampProfile(northRamp,u,v,previousY===undefined?undefined:previousY+drop,ceiling===undefined?undefined:ceiling+drop);
      if(y!==undefined)return y-drop;
    }
  }
}
export const neylandRampPassage=(x,z,y)=>neylandRampSurface(x,z,y)!==undefined;

// Batch the architecture in stadium-local metres. All permanent steel is
// shared geometry with vertex colours; the dark glazing is a separate finish.
function structureDrawing(THREE,root){
  const colors=new Map(),groups=new Map();
  function quad(color,a,b,c,d,kind='structure'){
    let g=groups.get(kind);if(!g){g={p:[],c:[],i:[]};groups.set(kind,g);}
    let ink=colors.get(color);if(!ink){ink=new THREE.Color(color);colors.set(color,ink);}
    const face=[a,b,c,d];
    for(const polygon of stadiumEntryFaces(face,0)??[face]){
      const i=g.p.length/3;
      for(const v of polygon){g.p.push(-v[0],v[1]-22,-v[2]);g.c.push(ink.r,ink.g,ink.b);}
      for(let j=1;j<polygon.length-1;j++)g.i.push(i,i+j,i+j+1);
    }
  }
  function prism(color,a,b,kind='structure'){
    quad(color,...a,kind);quad(color,b[3],b[2],b[1],b[0],kind);
    for(let j=0;j<4;j++){const k=(j+1)%4;quad(color,a[k],a[j],b[j],b[k],kind);}
  }
  function box(color,x0,x1,y0,y1,z0,z1,kind){
    const face=z=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
    prism(color,face(z1),face(z0),kind);
  }
  function beam(color,a,b,width,depth=width){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=Math.hypot(dx,dz),l=Math.hypot(h,dy);
    if(l<.001)return;
    const rx=h>1e-6?-dz/h:1,rz=h>1e-6?dx/h:0;
    const d=[dy*rz/l,(dz*rx-dx*rz)/l,-dy*rx/l];
    const face=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[
      p[0]+rx*i*width*.5+d[0]*j*depth*.5,p[1]+d[1]*j*depth*.5,p[2]+rz*i*width*.5+d[2]*j*depth*.5]);
    prism(color,face(a),face(b));
  }
  function finish(){
    const params={vertexColors:true,side:THREE.DoubleSide};
    for(const [kind,g] of groups){
      const geometry=new THREE.BufferGeometry();geometry.setIndex(g.i);
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));geometry.computeVertexNormals();
      const material=kind==='glass'?new THREE.MeshPhongMaterial({...params,shininess:67,specular:0x8faaa9}):new THREE.MeshLambertMaterial(params);
      const mesh=new THREE.Mesh(geometry,material);mesh.name='Neyland · '+kind;
      mesh.receiveShadow=true;mesh.castShadow=kind==='structure';root.add(mesh);
    }
  }
  return {quad,prism,box,beam,finish};
}

function skyboxes(d,west){
  const face=west?1:-1,front=west?81.6:84.55,back=west?98.2:101.5;
  const low=west?53.8:54.25,roof=west?74.7:75.65;
  const start=west?-47.8:-46.3,end=west?48.5:47.35;
  const cream=west?'#c2bca9':'#c3ab86',edgeColor='#ded7c5',shadow='#827f73';
  const point=(u,y,depth)=>[u,y,depth*face];
  function block(color,x0,x1,y0,y1,z0,z1,kind){
    d.box(color,x0,x1,y0,y1,z0*face,z1*face,kind);
  }
  // Existing west exterior includes the bowed entry drum and limestone/bricked
  // side returns. These storeys are the field-facing windows above the upper bowl.
  if(!west)block('#a39278',start,end,low+.3,roof,front+.76,back);
  else block('#a09885',start,end,low+.4,roof,front+.5,front+2.75);
  block(shadow,start-.34,end+.34,low-.62,low+.10,front-.49,back+.15);
  block(cream,start-.55,end+.55,low+.08,low+1.18,front-.62,back+.23);
  const levels=west?4:4,dy=(roof-low-1.12)/levels;
  const glass=['#394e55','#465c61','#364b51','#4b6264','#41575c','#34494e'];
  for(let f=0;f<levels;f++){
    const y=low+1.19+dy*f,z=front-f*.21,gh=west?2.52:2.42;
    const bays=west?37:36;
    for(let j=0;j<bays;j++){
      const a=mix(start+.34,end-.34,j/bays),b=mix(start+.34,end-.34,(j+1)/bays);
      d.quad(glass[(j*7+f*5+(j%7>3?2:0))%glass.length],point(a,y+.15,z-.07),point(b-.09,y+.15,z-.07),
        point(b-.09,y+gh,z-.19),point(a,y+gh,z-.19),'glass');
      d.quad('#88918b',point(b-.094,y+.15,z-.08),point(b,y+.15,z-.08),point(b,y+gh,z-.20),point(b-.094,y+gh,z-.20));
    }
    block('#9a998d',start-.29,end+.29,y+.01,y+.18,z-.34,z+.69);
    block(cream,start-.24,end+.24,y+gh,y+dy,z-.42,z+.66);
    block(edgeColor,start-.31,end+.31,y+gh+.10,y+gh+.25,z-.53,z+.61);
    for(let j=0;j<=13;j++){
      const x=mix(start+.12,end-.12,j/13);
      d.quad('#a99e88',point(x,y+gh+.28,z-.435),point(x+.075,y+gh+.28,z-.435),point(x+.075,y+dy-.01,z-.435),point(x,y+dy-.01,z-.435));
    }
  }
  block(edgeColor,start-.49,end+.49,roof-.23,roof+.20,front-1.36,back+.34);
  block('#a6aaa2',start+.04,end-.04,roof+.18,roof+.28,front-.98,back-.10);
  for(const x of [start,end]){
    block(cream,x-.33,x+.33,low+.1,roof+.31,front-.8,back);
    for(let f=0;f<levels;f++){
      const y=low+1.45+dy*f;
      for(const depth of [front+4.0,front+9.2]){
        block('#505c5b',x-.345,x+.345,y+.4,y+1.85,depth,depth+1.15);
      }
    }
  }
  // Roof mechanical screens are concentrated at each end with a lower
  // catwalk on the middle bay. Fan curbs, exhaust hoods and safety rails read
  // separately in aerial views.
  for(const side of [-1,1]){
    const x=side*(west?31.4:26.5),z=west?93.8:95.85;
    block(cream,x-9.6,x+9.6,roof+.22,roof+3.92,z-3.95,z+3.8);
    block('#d1c9b4',x-9.78,x+9.78,roof+3.91,roof+4.15,z-4.14,z+4.02);
    for(let j=0;j<14;j++){
      const xx=x-8.9+j*1.32;
      block('#8b877b',xx,xx+.05,roof+.62,roof+3.77,z-4.0,z-3.93);
    }
    for(let j=0;j<4;j++){
      const xx=x-7+j*4.5;
      block('#808781',xx-1.25,xx+1.25,roof+4.15,roof+4.95,z-1.38,z+1.38);
      block('#545e5b',xx-1.10,xx+1.10,roof+4.95,roof+4.99,z-1.17,z+1.17);
      for(let k=0;k<8;k++)block('#9ba19a',xx-1.06+k*.29,xx-.98+k*.29,roof+4.99,roof+5.02,z-1.11,z+1.11);
    }
  }
  if(!west){
    // River-side vertical cores and the occupied East Stadium Hall floors
    // are visible under the suite box from the student entry.
    for(const x of [-41.2,-4.4,39.8]){
      block('#9f7764',x-2.0,x+2.0,24,low,back-2.5,back-.22);
      block('#bcaa94',x-2.18,x+2.18,low-.60,low-.20,back-2.7,back);
    }
    block('#945d4c',start,end,21.0,42.8,back-4.3,back-3.4);
    for(let f=0;f<5;f++){
      const y=24.4+3.55*f;
      block('#bbad97',start-.15,end+.15,y-.15,y+.1,back-4.6,back-3.29);
      for(let j=0;j<29;j++){
        const x=start+1.05+j*3.22;
        block('#415351',x,x+1.76,y+.40,y+2.56,back-3.43,back-3.28,'glass');
        block('#a59b87',x+.82,x+.91,y+.4,y+2.55,back-3.29,back-3.22);
      }
    }
    // East tower rear cladding and skinny interrupted ribbons.
    for(let f=0;f<4;f++){
      const y=low+1.55+dy*f;
      for(let j=0;j<16;j++){
        const x=mix(start+.55,end-.55,j/16);
        block(glass[(j+f)%glass.length],x,x+3.8,y,y+1.95,back,back+.06,'glass');
      }
      block(cream,start,end,y+2.27,y+2.51,back,back+.14);
    }
  }
  floodlights(d,point,start,end,roof,west);
}

function floodlights(d,at,start,end,roof,west){
  const z=west?91.5:92.3,y0=roof+.40,y1=roof+(west?7.95:8.55);
  const lo=start+8.3,hi=end-7.4;
  // The continuous lattice and two banks of individually aimed rectangular
  // LED floodlights are visible in silhouette from across the river.
  for(let i=0;i<10;i++){
    const x=mix(lo,hi,i/9);
    d.beam('#cbc7b8',at(x,y0,z+3.1),at(x,y1,z),.18,.20);
    d.beam('#c8c4b4',at(x,y0,z-2.0),at(x,y1,z),.15,.18);
    if(i<9)d.beam('#b0b1a6',at(x,y0+.9,z+2.75),at(mix(lo,hi,(i+1)/9),y1-.4,z+.2),.11);
  }
  for(let i=0;i<3;i++)d.beam('#d5d4c7',at(lo-.5,y1+i*.83,z),at(hi+.5,y1+i*.83,z),.15);
  d.beam('#9da199',at(lo-1,y1-.2,z+.87),at(hi+1,y1-.2,z+.87),.38,1.12);
  for(let bank=0;bank<4;bank++){
    const left=mix(lo,hi,bank/4)+.25,right=mix(lo,hi,(bank+1)/4)-1.3,n=10;
    for(let j=0;j<n;j++){
      const x=mix(left,right,(j+.5)/n);
      for(let row=0;row<2;row++){
        const y=y1+row*.90;
        const face=[at(x-.59,y,z-.35),at(x+.59,y,z-.35),at(x+.59,y+.7,z-.23),at(x-.59,y+.7,z-.23)];
        const back=face.map(p=>[p[0],p[1]+.07,p[2]+(west?.38:-.38)]);
        d.prism('#6c7671',face,back);
        d.quad('#f0eddb',at(x-.49,y+.10,z-.374),at(x+.49,y+.10,z-.374),at(x+.49,y+.61,z-.284),at(x-.49,y+.61,z-.284),'light');
      }
    }
  }
}

function rampDeck(d,stations,drop=0,pierEvery=3){
  const pair=(p,q,atStart)=>{
    const dx=q[0]-p[0],dz=q[2]-p[2],l=Math.hypot(dx,dz),s=atStart?p:q;
    return [-1,1].map(k=>[s[0]-dz/l*s[3]/2*k,s[1]-drop,s[2]+dx/l*s[3]/2*k]);
  };
  const ends=stations.map((p,i)=>{
    if(i===0)return pair(p,stations[1],true);
    if(i===stations.length-1)return pair(stations[i-1],p,false);
    const a=pair(stations[i-1],p,false),b=pair(p,stations[i+1],true);
    return a.map((v,k)=>blend(v,b[k],.5));
  });
  for(let i=1;i<ends.length;i++){
    const p=ends[i-1],q=ends[i];
    const slab=[p[0],q[0],q[1],p[1]];
    d.prism('#aaa99e',slab,slab.map(v=>atY(v,v[1]-.55)));
    for(let side=0;side<2;side++){
      const a=p[side],b=q[side];
      d.quad('#c6c5b8',atY(a,a[1]-.54),atY(b,b[1]-.54),atY(b,b[1]+.45),atY(a,a[1]+.45));
      for(const h of [.50,.85,1.18])d.beam('#939d96',atY(a,a[1]+h),atY(b,b[1]+h),.077,.078);
      const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/2.6);
      for(let j=0;j<n;j++){
        const p0=blend(a,b,j/n);
        d.beam('#88938b',atY(p0,p0[1]+.39),atY(p0,p0[1]+1.20),.068);
      }
      if(i%pierEvery===1){
        const foot=atY(a,ground(a[0],a[2])-.14);
        if(a[1]-foot[1]>1.4)d.beam('#bcbcad',foot,atY(a,a[1]-.53),.53,.55);
      }
    }
    if(i%pierEvery===1)d.beam('#a6a698',atY(p[0],p[0][1]-.84),atY(p[1],p[1][1]-.84),.37,.53);
  }
}

function stadiumFrame(d){
  const bays=96, canopied=a=>a>116.2*deg&&a<241.8*deg;
  const seat=(a,zone)=>{const p=bowlEdge(a,zone);return atY(p,p[1]+22);};
  for(let i=0;i<bays;i++){
    const a=i*2*Math.PI/bays,b=(i+1)*2*Math.PI/bays,mid=(a+b)/2;
    const outer=edge(mid,0,0);
    const behindTower=Math.abs(outer[0])<49;
    const swath=outer[0]<-63&&outer[2]>15; // separate NW model follows the plaza survey
    const ta=seat(a,'upperBack'),tb=seat(b,'upperBack');
    const ua=seat(a,'upperFront'),ub=seat(b,'upperFront');
    const cap=canopied(mid),topA=cap?63.95:behindTower?54.0:ta[1]-.30,topB=cap?63.95:behindTower?54.0:tb[1]-.30;
    const pa=edge(a,-.70,topA),pb=edge(b,-.70,topB);
    const groundA=ground(pa[0],pa[2])-.08,groundB=ground(pb[0],pb[2])-.08;
    // Ever-present inclined rakers attach the treads to the outer grid, giving
    // the open stands a true raked soffit when viewed through the bracing.
    const floorA=atY(ua,ua[1]-.83),floorB=atY(ub,ub[1]-.83);
    const backA=atY(ta,ta[1]-.79),backB=atY(tb,tb[1]-.79);
    // A service floor remains level as it approaches the rake. Its inner
    // edge stops where the underside meets it, and its partition stops at
    // that same ceiling. The curved outline and rising rows vary by bay.
    const rr=p=>Math.hypot(p[0],p[2]);
    function clearance(f,back,r){
      const t=Math.max(0,Math.min(1,(r-rr(f))/(rr(back)-rr(f))));
      return mix(f[1],back[1],.89*t+.11*t*t)-1.60;
    }
    function fitInner(angle,delta,height,front,back){
      const r0=radius(angle)+delta;
      if(height<=clearance(front,back,r0))return r0;
      const fraction=Math.max(0,(height+1.60-front[1])/(back[1]-front[1]));
      const t=(-.89+Math.sqrt(.89*.89+.44*fraction))/.22;
      return Math.max(r0,mix(rr(front),rr(back),t));
    }
    d.quad('#595b52',floorA,floorB,backB,backA);
    d.beam('#777c74',atY(floorA,floorA[1]-.24),atY(backA,backA[1]-.24),.52,.65);
    const low=seat(a,'lowerBack');
    d.beam('#868980',atY(low,ground(low[0],low[2])-.12),atY(low,low[1]-.75),.48,.68);
    if(!swath||outer[2]<29){
      d.beam('#cccfc4',atY(pa,groundA),pa,.51,.62);
      d.beam('#d3d4c7',atY(pa,groundA+1.25),atY(pa,groundA+2.1),.66,.75);
      if(!behindTower){
        d.beam('#acb4ac',atY(pa,topA-.73),backA,.48,.58);
        if(outer[0]>55){
          for(const h of [36.0,43.15,50.05]){
            d.beam('#7b827b',atY(pa,h-.46),edge(a,-12.1,h-.46),.43,.69);
            d.beam('#a7afa7',atY(pa,h-.10),edge(a,-12.1,h-.10),.66,.12);
          }
        }
      }
    }
    // A deep occupied wall and alternating doors form the inner limit of each
    // concourse; the space between it and the perimeter steel stays open.
    for(const [j,h] of [29.0,36.0,43.15,50.05,56.1].entries()){
      if(h+.36>=Math.min(topA,topB)||h<Math.min(groundA,groundB)-1.9)continue;
      // Secondary landings are set back between the tall columns. Each
      // floor has an exposed lip and a visibly shaded zone under the rake.
      const openEnd=outer[0]>56,outerInset=openEnd?[1.35,5.55,.85,3.30,6.45][j]:.48;
      const inner=behindTower?-10.4:openEnd?-12.2:-9.0;
      const A=edge(a,-outerInset,h),B=edge(b,-outerInset,h);
      const raInner=fitInner(a,inner,h+.20,ua,ta),rbInner=fitInner(b,inner,h+.20,ub,tb);
      if(raInner>rr(A)-.9||rbInner>rr(B)-.9)continue;
      const C=polar(b,rbInner,h),D=polar(a,raInner,h);
      const frontA=edge(a,-outerInset-.75,h),frontB=edge(b,-outerInset-.75,h);
      const middleA=blend(frontA,D,.38),middleB=blend(frontB,C,.38);
      d.quad('#94968b',A,B,frontB,frontA);
      d.quad('#62665e',frontA,frontB,middleB,middleA);
      d.quad('#494d48',middleA,middleB,C,D);
      d.quad('#575e54',atY(D,h-.47),atY(C,h-.47),atY(B,h-.47),atY(A,h-.47));
      d.quad('#bfc1b6',atY(A,h-.47),atY(B,h-.47),B,A);
      if(swath&&outer[2]>29)continue;
      const hwall=Math.min(3.0,Math.min(topA,topB)-h-.25,clearance(ua,ta,raInner)-h,clearance(ub,tb,rbInner)-h);
      if(i%4!==1&&hwall>.27){
        const left=blend(D,C,.04),right=blend(D,C,.92);
        d.quad(['#746554','#5c574c','#6c594c','#635b50'][(i+2*j)%4],left,right,atY(right,h+hwall),atY(left,h+hwall));
        const door=blend(D,C,.31),other=blend(D,C,.58);
        d.quad('#49534e',radial(a,door,h+.02),radial(b,other,h+.02),radial(b,other,h+Math.min(2.12,hwall)),radial(a,door,h+Math.min(2.12,hwall)));
        if((i+j)%3===0&&hwall>2.3){
          d.beam('#cbb481',radial(a,door,h+2.22),radial(b,other,h+2.22),.15,.13);
        }
      }
      for(const lift of [.28,.71,1.12])d.beam('#a0a99e',atY(A,h+lift),atY(B,h+lift),lift>1?.086:.057);
      for(let k=1;k<=3;k++){
        const p=blend(A,B,k/3);
        d.beam('#899389',p,atY(p,h+1.14),.056,.068);
      }
      d.beam('#7f877c',atY(A,h-.62),atY(D,h-.62),.28,.36);
    }
    if(!swath&&!behindTower){
      // Split X-bays at the broad, open south end are especially visible
      // against the underlit concourse decks from the river.
      for(const [lo,hi] of [[groundA+.38,36],[36.7,49.7],[50.7,Math.min(topA,topB)-.6]]){
        if(hi-lo<3.8)continue;
        d.beam('#b3bbb1',edge(a,-.90,lo),edge(b,-.90,hi),.20,.27);
        if(i%2===0)d.beam('#b7beb4',edge(b,-1.1,lo),edge(a,-1.1,hi),.19,.23);
      }
      const toe=edge(a,-7.45,groundA+.2);
      if(i%2===0)d.beam('#adb7ad',toe,atY(pa,Math.min(topA-2,groundA+14)),.43,.50);
    }
    if(cap){
      // Barrel-shaped north canopy (the south bowl is open to the sky).
      const ra=radius(a),rb=radius(b);
      const ca=polar(a,ra-16.7,65.02),cb=polar(b,rb-16.7,65.02);
      const ra0=polar(a,ra+.35,63.86),rb0=polar(b,rb+.35,63.86);
      d.prism(i%3===0?'#b2b7b5':'#b7bbba',[ca,cb,rb0,ra0],[ca,cb,rb0,ra0].map(p=>atY(p,p[1]-.25)));
      d.beam('#d1d2c5',ca,cb,.12,.25);d.beam('#7a857d',atY(ca,64.7),atY(ra0,62.2),.21,.30);
      if(i%2===0)d.beam('#c7c8bd',atY(ra0,63.55),atY(ra0,60.2),.19,.22);
      const centerA=blend(ca,ra0,.67),centerB=blend(cb,rb0,.67);
      d.beam('#909891',atY(centerA,centerA[1]+.02),atY(centerB,centerB[1]+.02),.07,.05);
      d.beam('#929991',atY(ca,ca[1]+.035),atY(ra0,ra0[1]+.035),.07,.075);
    }else if(!behindTower){
      d.beam('#c6c8bb',atY(ta,ta[1]+.09),atY(tb,tb[1]+.09),.31,.31);
      d.beam('#909b94',atY(ta,ta[1]+1.28),atY(tb,tb[1]+1.28),.092,.09);
      for(let j=0;j<4;j++){
        const p=blend(ta,tb,j/4);
        d.beam('#929d94',atY(p,p[1]+.1),atY(p,p[1]+1.3),.071);
      }
    }
  }
}

export function addNeylandStructure(THREE,stadiumRoot){
  const d=structureDrawing(THREE,stadiumRoot);
  stadiumFrame(d);
  skyboxes(d,true);
  skyboxes(d,false);
  rampDeck(d,southRamp);
  for(const drop of [0,8.1,16.2])rampDeck(d,northRamp,drop,4);
  d.finish();
}
