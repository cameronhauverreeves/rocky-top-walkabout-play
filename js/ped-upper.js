// Circle Drive and the west Hill stair. Heights are in the simulator's USGS datum.
// Mapped footprints and roof returns locate both halls and the suspended connector.
import { facade, recessedWindow, glazing } from './library-union-masonry.js';
import { groundHeight } from './elevation.js';
import { buildings } from './campus-footprints.js';

const peayId='w155024556', heslerId='w155024573';
const stone='#c7bfaa', edge='#d1caba', shaded='#9e9584', redRoof='#986454';
const brick='hodgesMasonry', paleFrames='#b5b7a7', white='#ffffff';

const spans = [
  {id:'w1411905519',start:[316.01,-320.40],end:[309.71,-301.81],startY:50.02,endY:50.12,width:3.30},
  {id:'w1411905522',start:[345.34,-304.20],end:[340.92,-291.49],startY:50.40,endY:50.26,width:3.20},
];
// Both entrances are approached on elevated masonry bridges across the basement areaway.
export function upperEntryDeck(id) { return spans.find(span=>span.id===id); }

// The OSM spans end at the facade. Each pair of closed doors is recessed
// another 65 cm. Project both thresholds onto the same face used by hesler().
const heslerRing=buildings.find(b=>b.id===heslerId).ring;
const facadeStart=heslerRing[29],facadeEnd=heslerRing[35];
const facadeLength=Math.hypot(facadeEnd[0]-facadeStart[0],facadeEnd[1]-facadeStart[1]);
const faceX=(facadeEnd[0]-facadeStart[0])/facadeLength,faceZ=(facadeEnd[1]-facadeStart[1])/facadeLength;
const doorDepth=-.65;
const entries=spans.map(s=>{
  const dx=s.end[0]-s.start[0],dz=s.end[1]-s.start[1],length=Math.hypot(dx,dz);
  const endDepth=-(s.end[0]-facadeStart[0])*faceZ+(s.end[1]-facadeStart[1])*faceX;
  return {...s,dx:dx/length,dz:dz/length,length,endDepth};
});
export function heslerEntryContact(x,z,feet){
  if(x<306||x>349||z< -323||z> -289)return;
  for(const s of entries){
    const ex=x-s.end[0],ez=z-s.end[1],along=ex*s.dx+ez*s.dz,across=Math.abs(ez*s.dx-ex*s.dz);
    if(along< -s.length-.04||along>1.18||across>s.width/2+.08)continue;
    const deck=s.endY+along*(s.endY-s.startY)/s.length;
    if(along<=.04&&across>=s.width/2-.35&&
      (!Number.isFinite(feet)||feet<deck+.87&&feet+1.75>deck-.50))return {blocked:true};
    if(along<-.15)continue;
    const jamb=Math.abs(ex*faceX+ez*faceZ),depth=s.endDepth-ex*faceZ+ez*faceX;
    if(depth>s.endDepth+.13)continue;
    const atWall=depth<=(jamb>1.05?.29:doorDepth+.13);
    const blocked=atWall&&(!Number.isFinite(feet)||feet<s.endY+3.3&&feet+1.75>s.endY-.1);
    return {blocked, floor:jamb<1.10&&depth>=doorDepth-.01?s.endY:undefined};
  }
}

function uvw(s,t,w,h) { return [[s/2.71,t/1.19],[(s+w)/2.71,t/1.19],[(s+w)/2.71,(t+h)/1.19],[s/2.71,(t+h)/1.19]]; }
function window(f,c,w,b,t,n=2,options={}) {
  const l=c-w/2,r=c+w/2,sash=options.frame||paleFrames,depth=options.depth||0;
  const back=recessedWindow(f,l,r,b,t,{cols:n,rows:1,bar:.084,frame:sash,recess:.27,front:depth,sill:stone,trim:stone,trimWidth:.105});
  const y=b+(t-b)*.69;
  f.band(l,r,y-.048,y+.048,depth-.08,sash,back);
  for(let j=0;j<n;j++){
    const x=l+(j+.5)*w/n;
    f.panel(x-.016,x+.016,b+.07,t-.04,back+.034,'structure','#b5b4a7');
  }
  f.panel(l,r,b+(t-b)*.34-.014,b+(t-b)*.34+.014,back+.028,'structure','#adb1a3');
  if(options.lugs) {
    const size=.19;
    for(const [a,z] of [[l-size,l],[r,r+size]]){
      f.band(a,z,t-.23,t-.076,depth+.073,stone,depth);
    }
  }
}
function grid(f,b,t,count,w,n=2,opt={}) {
  for(let j=0;j<count;j++) {
    const c=f.length*(j+.5)/count;
    if(opt.skip?.some(([a,b])=>c+w/2>a&&c-w/2<b))continue;
    window(f,c,Math.min(f.length/count*.77,w),b,t,n,opt);
  }
}
function polygon(model,THREE,ring,y,color) {
  const idx=THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(...p)),[]);
  for(const face of idx)model.tri('structure',...face.map(i=>[ring[i][0],y,ring[i][1]]),color);
}
function horizontal(model,p0,p1,p2,p3,y,col) {
  model.quad('structure',...[p0,p1,p2,p3].map(([x,z])=>[x,y,z]),col);
}
function ridgeRoof(model,f,length,eave,ridge,mid=f.length/2) {
  const w=f.length;
  function point(x,y,t){return f.point(x,y,-t);}
  function side(l,r,yl,yr) {
    model.quad('structure',point(l,yl,0),point(r,yr,0),point(r,yr,length),point(l,yl,length),redRoof);
    // Tile courses across each slope and the proud cap along its ridge.
    const steps=Math.max(4,Math.round(Math.hypot(r-l,yr-yl)/.56));
    for(let j=1;j<steps;j++){
      const u=j/steps,x=l+(r-l)*u,y=yl+(yr-yl)*u;
      model.quad('structure',point(x,y+.014,0),point(x+.038,y+.014+(yr-yl)/(r-l)*.038,0),
        point(x+.038,y+.014+(yr-yl)/(r-l)*.038,length),point(x,y+.014,length),'#895947');
    }
  }
  side(0,mid,eave,ridge);side(mid,w,ridge,eave);
  model.quad('structure',point(mid-.08,ridge-.015,0),point(mid+.08,ridge-.015,0),point(mid+.08,ridge-.015,length),point(mid-.08,ridge-.015,length),'#aa7763');
}
function gable(model,f,l,r,eave,ridge,coped=true,vent=false) {
  const c=(l+r)/2;
  const verts=[[l,eave],[r,eave],[c,ridge]];
  const uv=verts.map(([u,y])=>[u/2.71,y/1.19]);
  model.tri('walls-'+brick,...verts.map(([u,y])=>f.point(u,y,.02)),white,uv);
  if(coped) for(const x of [l,r]){
    model.quad('structure',f.point(x,eave-.105,.094),f.point(c,ridge-.105,.094),
      f.point(c,ridge+.06,.094),f.point(x,eave+.06,.094),stone);
    model.quad('structure',f.point(x,eave+.06,.094),f.point(c,ridge+.06,.094),
      f.point(c,ridge+.06,-.16),f.point(x,eave+.06,-.16),edge);
  }
  if(vent)f.band(c-.095,c+.095,eave+(ridge-eave)*.42,eave+(ridge-eave)*.72,.055,'#4b4641',.024);
}
function course(f,b,depth=.11,color=stone){f.band(0,f.length,b,b+.16,depth,color,-.02);}
function pointedPortal(m,f,c,base,w,spring,rise,style) {
  const stoneFront=.23,back=doorDepth,half=w/2;
  f.aperture(c-half-.035,c+half+.035,base,base+spring+rise+.08,0,back,shaded);
  function xyz(radius,height,a,d) {
    const sine=Math.sin(a),cos=Math.cos(a);
    return f.point(c-radius*cos,base+spring+height*sine*(1-.19*Math.abs(cos)),d);
  }
  // Splayed vault with individual, concentric limestone voussoirs.
  for(let i=0;i<20;i++){
    const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
    m.quad('structure',xyz(half,rise,a,stoneFront),xyz(half,rise,b,stoneFront),xyz(half,rise,b,back),xyz(half,rise,a,back),shaded);
    m.tri('walls-campusWindow',f.point(c,base+spring,back),xyz(half,rise,a,back),xyz(half,rise,b,back),'#58635d');
    for(const [radius,depth] of [[0,.06],[.10,.12],[.22,.07]]){
      const aa=a+.001,bb=b-.001;
      m.quad('structure',xyz(half+radius,rise+radius,aa,stoneFront+depth),xyz(half+radius,rise+radius,bb,stoneFront+depth),
        xyz(half+radius+.106,rise+radius+.106,bb,stoneFront+depth),xyz(half+radius+.106,rise+radius+.106,aa,stoneFront+depth),i%3===0?edge:stone);
    }
    const header=base+spring+rise+.49;
    m.quad('structure',xyz(half+.33,rise+.33,a,stoneFront),xyz(half+.33,rise+.33,b,stoneFront),
      f.point(c-(half+.33)*Math.cos(b),header,stoneFront),f.point(c-(half+.33)*Math.cos(a),header,stoneFront),stone);
  }
  for(const dir of [-1,1]){
    for(const [r,wid,d] of [[0,.10,.06],[.10,.12,.12],[.22,.22,.07]]){
      const x=c+dir*(half+r);
      f.band(Math.min(x,x+dir*wid),Math.max(x,x+dir*wid),base,base+spring,stoneFront+d,stone,back);
    }
  }
  const lintel=base+spring+.05,frame=style==='peay'?'#66544a':'#979b8e';
  glazing(f,c-half,c+half,base+.06,lintel,back,{cols:2,rows:1,bar:.11,frame,tint:'#46544f'});
  for(const k of [-1,1]){
    const x=c+k*.11;
    f.band(x-.022,x+.022,base+.79,base+1.10,back+.14,'#b6a37b',back+.06);
  }
  f.band(c-half,c+half,lintel-.04,lintel+.055,back+.09,frame,back);
  for(let j=-2;j<=2;j++){
    const u=j*half/3;
    const a=Math.acos(-u/half), top=base+spring+rise*Math.sin(a)*(1-.19*Math.abs(Math.cos(a)));
    f.band(c+u-.023,c+u+.023,lintel,top,back+.048,frame,back);
  }
  f.band(c-half-.48,c+half+.48,base+spring+rise+.46,base+spring+rise+.63,.42,edge,.04);
}
// Carved capitals on the Peay memorial tablet, drawn as shallow stone strokes.
const capitals={
  A:'001220|0111',B:'00021222211101|11212000',C:'221202000020',D:'00021221201000',
  E:'22020020|0111',G:'2202020020202111',I:'0222|1210|0020',L:'020020',
  M:'0002112220',N:'00022022',O:'0002222000',P:'00021222211101',
  R:'00021222211101|1120',S:'220201212000',T:'0222|1210',
  U:'0200102022',Y:'021122|1110'
};
function carved(m,f,text,left,right,bottom,height,depth){
  const step=(right-left)/text.length;
  for(let i=0;i<text.length;i++){
    const code=capitals[text[i]];if(!code)continue;
    for(const pen of code.split('|')){
      for(let j=2;j<pen.length;j+=2){
        const point=(k)=>[left+(i+.10+Number(pen[k])*.34)*step,bottom+Number(pen[k+1])*height/2];
        const a=point(j-2),b=point(j),len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)continue;
        const dx=-(b[1]-a[1])/len*.009,dy=(b[0]-a[0])/len*.009;
        m.quad('structure',f.point(a[0]+dx,a[1]+dy,depth),f.point(b[0]+dx,b[1]+dy,depth),f.point(b[0]-dx,b[1]-dy,depth),f.point(a[0]-dx,a[1]-dy,depth),'#7d7461');
      }
    }
  }
}
function bridgeBetweenHalls(m) {
  const left=[281.73,-322.05],right=[286.24,-324.35], leftEnd=[288.0,-309.76],rightEnd=[292.51,-312.06];
  horizontal(m,left,right,rightEnd,leftEnd,50.82,'#727269');
  horizontal(m,left,right,rightEnd,leftEnd,55.48,'#88867d');
  for(const [a,b] of [[left,leftEnd],[rightEnd,right]]) {
    const f=facade(m,a,b);
    f.band(0,f.length,50.82,51.81,.008,'#9d9a91',-.13);
    f.band(0,f.length,54.00,55.48,.016,'#a7a39b',-.12);
    glazing(f,.03,f.length-.03,51.81,54.00,-.12,{clear:true,cols:10,rows:2,frame:'#777a74',bar:.058,palette:['#414b4d','#596361','#465252','#536164']});
    for(let j=1;j<8;j++){
      const u=f.length*j/8;
      f.band(u-.008,u+.008,50.83,51.81,.018,'#898980');
      f.band(u-.008,u+.008,54.00,55.45,.026,'#93928b');
    }
    f.band(0,f.length,55.42,55.5,.055,'#706c66',-.11);
  }
}

function peay(THREE,m,b,bottom) {
  const ring=b.ring;
  const first=[274.82,-318.73],xDir=[.89089,-.45422],zDir=[.45422,.89089];
  const xy=(u,v)=>[first[0]+xDir[0]*u+zDir[0]*v,first[1]+xDir[1]*u+zDir[1]*v];
  const f0=facade(m,ring[0],ring[1]);
  // Two parallel, terra-cotta gables, with their narrow valley visible at either end.
  function slope(l,r,yl,yr,from,to){
    const at=(u,v,y)=>{const [x,z]=xy(u,v);return[x,y,z];};
    m.quad('structure',at(l,from,yl),at(r,from,yr),at(r,to,yr),at(l,to,yl),redRoof);
    const n=Math.max(4,Math.round(Math.hypot(r-l,yr-yl)/.55));
    for(let i=1;i<n;i++){
      const k=i/n,u=l+k*(r-l),y=yl+k*(yr-yl);
      m.quad('structure',at(u,from,y+.018),at(u+.038,from,y+.018+(yr-yl)/(r-l)*.038),
        at(u+.038,to,y+.018+(yr-yl)/(r-l)*.038),at(u,to,y+.018),'#8d5d50');
    }
  }
  for(const [l,r,yl,yr,from,to] of [[0,6.2,55.78,60.3,0,-56.4],[6.2,10.15,60.3,57.65,0,-56.4],[10.15,14.4,57.65,60.11,0,-30.59],[14.4,19.94,60.11,55.78,0,-30.59],[10.15,16.7,57.65,60.40,-30.59,-58.30],[16.7,23.1,60.4,55.78,-30.59,-58.30]])slope(l,r,yl,yr,from,to);
  // The two gables share a raised valley. Close the end to the surveyed ridge profile.
  for(const [l,r,yl,yr] of [[0,6.2,55.78,60.3],[6.2,10.15,60.3,57.65],[10.15,14.4,57.65,60.11],[14.4,19.94,60.11,55.78]]){
    m.quad('walls-'+brick,f0.point(l,55.78),f0.point(r,55.78),f0.point(r,yr),f0.point(l,yl),white,
      [[l/2.71,55.78/1.19],[r/2.71,55.78/1.19],[r/2.71,yr/1.19],[l/2.71,yl/1.19]]);
  }
  for(const c of [6.2,14.4])f0.band(c-.08,c+.08,58.14,58.94,.045,'#4b4641',.022);
  const seamRoof=(u,ridge,end)=>u<ridge?57.65+(60.3-57.65)*(u-10.15)/(ridge-10.15):
    60.3+(55.78-60.3)*(u-ridge)/(end-ridge);
  for(const [l,r] of [[10.15,14.4],[14.4,16.7],[16.7,19.94],[19.94,23.1]]){
    const vertex=(u,y)=>{const [x,z]=xy(u,-30.595);return[x,y,z];};
    const lo=(u)=>u<=19.94?seamRoof(u,14.4,19.94):55.78,hi=(u)=>seamRoof(u,16.7,23.1);
    m.quad('walls-'+brick,vertex(l,lo(l)),vertex(r,lo(r)),vertex(r,hi(r)),vertex(l,hi(l)),white,
      [[l/2.71,lo(l)/1.19],[r/2.71,lo(r)/1.19],[r/2.71,hi(r)/1.19],[l/2.71,hi(l)/1.19]]);
  }
  for(let i=0;i<ring.length;i++) {
    const f=facade(m,ring[i],ring[(i+1)%ring.length]);
    const lowRoof=i>=8&&i<=10,top=lowRoof?48.26:55.79;
    f.brick(brick,0,f.length,bottom,top);course(f,46.44,.125);
    if(lowRoof) {
      grid(f,43.0,45.55,Math.max(1,Math.round(f.length/4.5)),2.20,2);continue;
    }
    const n=i===0?4:i===1?6:i===3?5:i===4||i===6?2:Math.max(1,Math.round(f.length/4.1));
    const w=i===1||i===3?2.58:1.90;
    const skip=i===1?[[18.7,24.4]]:i===0?[[7.4,13.2]]:[];
    if(f.length>2.4) for(const [b,t] of [[43.47,45.65],[47.56,50.45],[52.08,54.97]]){
      grid(f,b,t,n,w,2,{skip:i===0&&b<51?[]:skip,lugs:true});
    }
    if(f.length>2.4)course(f,55.54,.077,'#6d6760');
    if(i===1) {
      const c=22.2,floor=47.92;
      const apron=[];
      for(let j=0;j<=8;j++){
        const t=j/8, spread=1.27+t*.34, row=[];
        for(const dir of [-1,1]){
          const [x,,z]=f.point(c+dir*spread-t*1.12,0,t*8.72);
          row.push([x,groundHeight(x,z)+.12,z]);
        }
        apron.push(row);
      }
      for(let j=0;j<apron.length-1;j++){
        m.quad('concrete',apron[j][0],apron[j][1],apron[j+1][1],apron[j+1][0],'#dad7ce');
      }
      pointedPortal(m,f,c,floor,2.14,1.85,1.03,'peay');
      // The memorial's projecting stone oriel and small Gothic niche above the inscription.
      f.band(c-1.84,c+1.84,floor+3.26,54.22,.20,stone,0);
      for(let j=0;j<4;j++){
        f.band(c-.68-j*.095,c+.68+j*.095,51.68+j*.11,51.80+j*.11,.22+j*.095,edge,.05);
      }
      for(const [label,l,r,y] of [['AUSTIN PEAY',-1.65,-.25,51.87],['MEMORIAL',.25,1.65,51.87],['ADMINISTRATION',-1.65,-.24,51.47],['BUILDING',.25,1.65,51.47]]){
        carved(m,f,label,c+l,c+r,y,.17,.211);
      }
      f.band(c-.13,c+.13,50.87,51.90,.31,shaded,.20);
      f.band(c-.053,c+.053,51.59,51.77,.37,'#ddd9ae',.31);
      for(const dir of [-1,1]){
        const outer=f.point(c+dir*1.04,0,.21),inner=f.point(c+dir*.74,0,.60);
        const pts=dir<0?[outer,inner]:[inner,outer];
        const gf=facade(m,[pts[0][0],pts[0][2]],[pts[1][0],pts[1][2]]);
        gf.wall(0,gf.length,52.10,55.91,0,'structure',stone);
        window(gf,gf.length/2,gf.length*.52,52.69,54.94,1);
        f.band(c+dir*1.35-.058,c+dir*1.35+.058,52.46,54.40,.24,shaded,.20);
      }
      const u=f.point(c-.74,0,.60),v=f.point(c+.74,0,.60);
      const oriel=facade(m,[u[0],u[2]],[v[0],v[2]]);
      oriel.wall(0,oriel.length,52.11,55.91,0,'structure',stone);
      window(oriel,oriel.length/2,1.05,52.65,54.94,2);
      m.tri('structure',oriel.point(.11,54.96),oriel.point(oriel.length-.11,54.96),oriel.point(oriel.length*.5,55.55,.037),edge);
      for(const k of [-1,1]){
        const x=c+k*1.58;
        f.band(x-.105,x+.105,50.5,54.75,.35,shaded,.07);
        f.band(x-.155,x+.155,53.98,54.71,.39,edge,.07);
      }
    }
    if(i===4||i===6)gable(m,f,0,f.length,55.78,60.3,false,true);
  }
  const annexBack=facade(m,ring[8],ring[11]);
  annexBack.brick(brick,0,annexBack.length,48.24,55.79);
  grid(annexBack,48.63,50.45,3,1.81,2,{lugs:true});
  grid(annexBack,52.08,54.97,3,1.81,2,{lugs:true});
  course(annexBack,55.54,.077,'#6d6760');
  polygon(m,THREE,[ring[8],ring[9],ring[10],ring[11]],48.27,'#817b6b');
  bridgeBetweenHalls(m);
}
function dormer(m,f,c,w,eave,top) {
  const a=f.point(c-w/2,0,.13),b=f.point(c+w/2,0,.13);
  const df=facade(m,[a[0],a[2]],[b[0],b[2]]);
  df.brick(brick,0,w,eave-.03,top);
  window(df,w*.5,w*.65,eave+.15,top-.30,3);
  gable(m,df,0,w,top,top+w*.29,true);
  ridgeRoof(m,df,2.4,top,top+w*.29);
  for(const u of [0,w]){
    m.quad('walls-'+brick,df.point(u,eave,0),df.point(u,top,0),df.point(u,top,-2.4),df.point(u,eave,-2.4),white,uvw(0,eave,2.4,top-eave));
  }
}
function parapets(m) {
  for(const s of spans) {
    const f=facade(m,s.start,s.end),half=s.width/2;
    for(const sign of [-1,1]){
      const out=sign*half,inward=sign*(half-.31),y0=s.startY,y1=s.endY;
      for(const d of [inward,out]) {
        m.quad('walls-'+brick,f.point(0,y0-.50,d),f.point(f.length,y1-.50,d),f.point(f.length,y1+.75,d),f.point(0,y0+.75,d),white,uvw(0,0,f.length,1.25));
        m.quad('structure',f.point(0,y0+.75,d),f.point(f.length,y1+.75,d),f.point(f.length,y1+.87,d),f.point(0,y0+.87,d),stone);
      }
      m.quad('structure',f.point(0,y0+.87,out+sign*.035),f.point(f.length,y1+.87,out+sign*.035),
        f.point(f.length,y1+.87,inward-sign*.03),f.point(0,y0+.87,inward-sign*.03),edge);
      m.quad('walls-'+brick,f.point(0,y0-.14,inward),f.point(0,y0-.14,out),f.point(0,y0+.75,out),f.point(0,y0+.75,inward),white,uvw(0,0,.31,.89));
    }
  }
}
function greenhouse(m,point,u0,u1,front,rear,base,top) {
  // The translucent greenhouse sits downhill, in front of the taller lab windows.
  const a=point(u0,front), b=point(u1,front), f=facade(m,a,b);
  const low=base+.40, eave=top-1.52,mid=(front+rear)/2;
  f.brick(brick,0,f.length,base-2.2,low);
  glazing(f,0,f.length,low,eave,0,{cols:Math.round(f.length/.90),rows:1,frame:'#b7bdb0',palette:['#85928c','#93a39a','#9ca9a0','#a2aaa1'],bar:.07});
  const p=(u,y,s)=>{const [x,z]=point(u,s);return[x,y,z];};
  for(const s of [front,rear]){
    const length=u1-u0, count=Math.round(length/.93);
    for(let i=0;i<count;i++){
      const l=u0+i*length/count,r=l+length/count;
      const glass=['#9caaa1','#a5afa7','#959f9d','#b1b4a9'][i%4];
      m.quad('walls-campusWindow',p(l,eave,s),p(r,eave,s),p(r,top,mid),p(l,top,mid),glass);
      m.quad('structure',p(l,eave+.03,s),p(l+.045,eave+.03,s),p(l+.045,top+.03,mid),p(l,top+.03,mid),'#b9c1b5');
    }
  }
  for(const u of [u0,u1]){
    const a=point(u,front),b=point(u,rear),f=facade(m,a,b);
    f.brick(brick,0,f.length,base-2.2,low);
    glazing(f,0,f.length,low,eave,0,{cols:Math.round(f.length/1.10),rows:1,frame:'#a9b5ad',tint:'#8b9b92'});
    m.tri('walls-campusWindow',p(u,eave,front),p(u,eave,rear),p(u,top,mid),'#a7b1a5');
  }
}
function hesler(THREE,m,b,bottom) {
  const p=b.ring, oldEave=58.31;
  function perimeter(f,n,w,top,skip=[],options={}) {
    f.brick(brick,0,f.length,bottom,top);
    for(const [low,high] of [[38.28,40.75],[42.51,45.05],[46.60,49.10],[51.03,53.58],[55.17,57.68],[59.31,61.61]]){
      if(high>top-.14)continue;
      grid(f,low,high,n,w,options.cols||3,{skip:skip.filter(g=>g.length<3||(low>=g[2]&&low<=g[3])),lugs:true});
    }
    course(f,49.63,.12);course(f,top-.13,.115,'#79736a');
  }
  // Heights change at the east laboratory addition and again at the glasshouses.
  for(let i=0;i<p.length;i++){
    if((i>=7&&i<=18)||(i>=29&&i<=34))continue;
    const f=facade(m,p[i],p[(i+1)%p.length]),tall=i>=19&&i<=28;
    const top=tall?(i>=19&&i<=21?65.78:62.20):oldEave;
    if(f.length<2.4){
      f.brick(brick,0,f.length,bottom,top);continue;
    }
    const n=i===0||i===36?3:Math.max(1,Math.round(f.length/4.06));
    const skip=i===36?[[5.7,10.9,51,52]]:[];
    perimeter(f,n,i===0||i===35||i===37?3.05:2.65,top,skip);
    if(i===0||i===36)gable(m,f,0,f.length,oldEave,61.87,true);
    if(i===35){
      dormer(m,f,f.length*.65,3.55,oldEave,60.05);
    }
    if(i===25){
      gable(m,f,0,f.length,top,65.70,true);
    }
  }
  const main=facade(m,p[29],p[35]);
  const c=spans.map(s=>(s.end[0]-p[29][0])*main.dx+(s.end[1]-p[29][1])*main.dz);
  main.brick(brick,0,main.length,bottom,oldEave);
  course(main,49.64,.11);course(main,oldEave-.15,.09,'#77716b');
  const centers=[1.9,6.45,10.85,15.25,19.65,24.05,28.45,32.85,37.25];
  for(const [low,high] of [[42.51,45.05],[46.6,49.1],[51.03,53.58],[55.17,57.68]]){
    for(const x of centers) {
      if(x>main.length-1.3)continue;
      const overDoor=c.some(d=>Math.abs(x-d)<2.98);
      if(overDoor&&low>=50&&low<55)continue;
      if(overDoor&&low>=55&&Math.abs(x-c[0])<2.98) {
        if(Math.abs(x-c[0])<1.9)window(main,c[0],2.05,55.1,57.73,2);
        continue;
      }
      window(main,x,overDoor?2.15:3.50,low,high,overDoor?2:4,{lugs:true});
    }
  }
  spans.forEach((s,index)=>{
    const center=c[index], ornate=index===0,base=s.endY;
    pointedPortal(m,main,center,base,2.16,1.71,1.13,ornate?'hesler':'addition');
    const front=Math.max(.14,entries[index].endDepth+.015);
    m.quad('structure',main.point(center-1.10,base+.008,front),main.point(center+1.10,base+.008,front),
      main.point(center+1.10,base+.008,doorDepth),main.point(center-1.10,base+.008,doorDepth),stone);
    if(ornate){
      const cap=base+3.46;
      main.band(center-1.81,center+1.81,cap,cap+.49,.12,stone,-.04);
      for(const x of [-1.51,-.77,0,.77,1.51]){
        main.band(center+x-.095,center+x+.095,cap+.48,cap+.83,.17,edge,-.02);
      }
      for(const x of [-1.46,1.46])main.band(center+x-.09,center+x+.09,base,cap+.58,.38,edge,.06);
    }
  });
  for(const x of [8.75,26.30,main.length-2.25])dormer(m,main,x,3.57,oldEave,60.00);

  const front=[310.44,-285.38],long=[.94907,.31506],towardCourt=[.31506,-.94907];
  const at=(u,s)=>[front[0]+long[0]*u+towardCourt[0]*s,front[1]+long[1]*u+towardCourt[1]*s];
  const body=facade(m,at(-10.64,15.38),at(-10.64,0));
  ridgeRoof(m,body,41.59,oldEave,61.86);
  // In the Y-shaped western end the two ridges meet the long classroom range.
  ridgeRoof(m,facade(m,p[0],p[1]),24.1,oldEave,61.74);
  ridgeRoof(m,facade(m,p[36],p[37]),21.6,oldEave,61.77);
  const eastEnd=facade(m,at(30.5,16.6),at(30.5,-2.8));
  ridgeRoof(m,eastEnd,32.1,62.2,66.11,9.55);
  const flatRing=[at(61,1.1),p[18],p[19],p[20],p[21],p[22]];
  polygon(m,THREE,flatRing,65.79,'#8d8578');
  const shaft=[[25.8,-.8],[29.2,-.8],[29.2,7.5],[25.8,7.5]].map(([u,s])=>at(u,s));
  for(let i=0;i<shaft.length;i++){
    const f=facade(m,shaft[i],shaft[(i+1)%shaft.length]);
    f.brick(brick,0,f.length,58.1,66.82);course(f,66.7,.065,shaded);
  }
  polygon(m,THREE,shaft,66.82,'#837a6d');
  const rearSections=[[.03,29.5,0,oldEave],[29.5,61.9,-2.7,62.2]];
  for(const [a,b,s,top] of rearSections){
    const f=facade(m,at(a,s),at(b,s));
    perimeter(f,Math.round(f.length/4.32),3.15,top,[[6,9.75]],{cols:4});
    // Three-story, clipped-corner oriels on the greenhouse elevation.
    for(const u of (s===0?[8.05,24.5]:[12.3])){
      const p0=f.point(u-1.84,0),p1=f.point(u-1.21,0,.76),p2=f.point(u+1.21,0,.76),p3=f.point(u+1.84,0);
      const seq=[p0,p1,p2,p3].map(([x,,z])=>[x,z]);
      for(let i=0;i<3;i++){
        const bay=facade(m,seq[i],seq[i+1]);
        bay.brick(brick,0,bay.length,45.1,top);
        for(const y of [46.60,51.03,55.17]){
          window(bay,bay.length/2,bay.length*.78,y,y+2.5,i===1?3:1);
        }
        course(bay,top-.17,.09);
      }
      polygon(m,THREE,seq,top,'#888174');
    }
  }
  greenhouse(m,at,.10,28.7,-14.6,-.30,40.60,45.53);
  greenhouse(m,at,29.8,60.5,-12.6,-3.04,38.58,43.88);
  parapets(m);
}

export function renderPedUpper(THREE,batch,building,bottom) {
  if(building.id!==peayId&&building.id!==heslerId)return false;
  const m={quad:batch.quad,tri:batch.tri,finishWalls:[]};
  if(building.id===peayId)peay(THREE,m,building,bottom);
  else hesler(THREE,m,building,bottom);
  for(const finish of m.finishWalls)finish();
  return true;
}
