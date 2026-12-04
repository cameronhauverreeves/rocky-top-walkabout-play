import { facade, recessedWindow, glazing } from './library-union-masonry.js';
import { groundHeight } from './elevation.js';

const BURCHFIEL='w155024619', WALTERS='w155024550';
const stair={x:242.32,z:-296.90,dx:-.4177,dz:-.90858,half:3.86,landing:2.4,tread:.34,count:5,top:37.98,rise:.153};
const stairHeight=d=>stair.top-Math.max(0,Math.ceil((d-stair.landing)/stair.tread-1e-7))*stair.rise;
export function pedGeographySurface(x,z){
  const rx=x-stair.x,rz=z-stair.z;
  const across=rx*stair.dx+rz*stair.dz,depth=-rx*stair.dz+rz*stair.dx;
  if(Math.abs(across)>stair.half||depth<-.12||depth>stair.landing+stair.count*stair.tread)return null;
  return stairHeight(depth);
}

function beam(model,a,b,r,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
  if(len<.001)return;
  const horizontal=Math.hypot(dx,dz),vx=horizontal?dz/horizontal:1,vz=horizontal?-dx/horizontal:0;
  const side=[vx,0,vz],other=[dy*vz/len,(dz*vx-dx*vz)/len,-dy*vx/len];
  const corner=(p,i)=>p.map((v,j)=>v+r*(Math.cos(i*Math.PI/3)*side[j]+Math.sin(i*Math.PI/3)*other[j]));
  for(let i=0;i<6;i++)model.quad('structure',corner(a,i),corner(b,i),corner(b,i+1),corner(a,i+1),color);
}
function column(model,face,x,low,high,depth,r){
  const count=16,bands=Math.ceil((high-low)/.52);
  for(let row=0;row<bands;row++){
    const y=low+(high-low)*row/bands,top=low+(high-low)*(row+1)/bands;
    const at=(a,h,rad)=>face.point(x+Math.cos(a)*rad,h,depth+Math.sin(a)*rad);
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count,b=(i+1)*Math.PI*2/count;
      model.quad('structure',at(a,y+.012,r),at(b,y+.012,r),at(b,top-.016,r),at(a,top-.016,r),['#d1c9bd','#c9c3b8','#d5cfc3'][row%3]);
      model.quad('structure',at(a,top-.016,r),at(b,top-.016,r),at(b,top,r-.014),at(a,top,r-.014),'#b1aaa0');
    }
  }
}

// Single-stroke engraved Roman capitals on the pale limestone entrance lintels.
const inscription={
  A:['041034','0222'],B:['040020313202','022233242404'],C:['300011030434'],D:['04002031332404'],
  E:['30000434','0212'],F:['040030','0212'],G:['300011030434333213'],H:['0004','3034','0232'],
  I:['0004'],L:['000434'],N:['04003430'],O:['1010203133241404030110'],P:['04002031322202'],
  R:['04002031322202','1234'],U:['000314243330'],Y:['001230','1214']
};
function lintelLetters(model,face,mid,y,d,width){
  const text='BURCHFIEL GEOGRAPHY BUILDING',advance=width/(text.length*4);
  let x0=mid-width/2;
  for(const ch of text){
    for(const path of inscription[ch]||[]){
      for(let j=2;j<path.length;j+=2){
        const pt=k=>face.point(x0+Number(path[k])*advance,y+(4-Number(path[k+1]))*.046,d);
        beam(model,pt(j-2),pt(j),.011,'#797b74');
      }
    }
    x0+=advance*4;
  }
}
const trim='#cdbca1',buff='#b08b70',concrete='#c7c3b7';
function slit(face,x,y,w=.82,h=1.79,front=0){
  const start=x-w/2,end=x+w/2;
  recessedWindow(face,start,end,y,y+h,{front,recess:.22,cols:1,rows:1,bar:.052,frame:'#c0b7a4',tint:'#475c60',sill:'#bdafa0'});
  face.band(start-.045,end+.045,y+h+.015,y+h+.32,front+.025,'#ba9672',front);
  for(let j=1;j<5;j++){const u=start+j*w/5;face.panel(u-.008,u+.008,y+h+.022,y+h+.304,front+.027,'structure','#a08169');}
}

function burchfielEnd(model,face,bottom,west){
  const L=face.length,m=L/2,out=.26,top=46.48,ridge=51.57;
  // Flat parapets on the side wings meet the wider red-brick gable. The second,
  // buff-colored gable has its own closer face and its own pale sloping cap.
  face.brick('hodgesMasonry',0,L,bottom,top);
  face.band(0,L,top-.095,top+.04,.085,'#b7ad98',-.07);
  face.brick('unionMasonry',m-5.52,m+5.52,bottom,top+.10,out);
  const triangle=(a,b,c,style,tone)=>model.tri(style,a,b,c,tone,[[0,a[1]/1.19],[Math.hypot(b[0]-a[0],b[2]-a[2])/2.71,b[1]/1.19],[Math.hypot(c[0]-a[0],c[2]-a[2])/2.71,c[1]/1.19]]);
  triangle(face.point(m-5.52,top,out),face.point(m+5.52,top,out),face.point(m,ridge,out),'walls-hodgesMasonry','#f2e4ce');
  for(const side of [-1,1]){
    const a=face.point(m+side*5.56,top+.12,out),b=face.point(m,ridge+.06,out);
    model.quad('structure',a,b,face.point(m,ridge+.06,-.20),face.point(m+side*5.56,top+.12,-.20),'#c9bbaa');
    beam(model,a,b,.063,'#d4cdbb');
  }
  const plinth=west?30.46:38.49;
  for(const [l,r] of [[0,m-4.24],[m+4.24,L]]) {
    face.wall(l,r,bottom,plinth,.033,'structure','#ae8969');
    for(let y=bottom+.20;y<plinth;y+=.22)face.panel(l,r,y,y+.012,.035,'structure','#a88466');
  }
  const width=4.24,eave=45.96,apex=50.12;
  face.wall(m-width,m+width,bottom,eave,.46,'structure',buff);
  triangle(face.point(m-width,eave,.46),face.point(m+width,eave,.46),face.point(m,apex,.46),'structure',buff);
  for(const s of [-1,1]){
    const low=face.point(m+s*width,eave,.51),peak=face.point(m,apex,.51);
    model.quad('structure',low,peak,face.point(m,apex-.13,.51),face.point(m+s*width,eave-.13,.51),'#ddd3bf');
  }
  const threshold=west?29.66:stair.top,lintel=threshold+2.75;
  // A deep central slot runs through the buff pier above the covered entrance.
  const low=lintel+.83,high=44.52;
  face.aperture(m-1.13,m+1.13,low,high,.47,-1.07,'#997a65');
  face.panel(m-1.13,m+1.13,low,high,-1.07,'structure','#574d43');
  face.panel(m-.79,m+.79,low+.11,high-.19,-1.05,'walls-campusWindow','#4f6060');
  if(west)face.band(m-1.13,m+1.13,37.73,37.94,-.83,'#937963',-1.07);
  face.band(m-3.71,m+3.71,lintel,lintel+.83,.87,'#d3ccbe',-.58);
  face.band(m-2.32,m+2.32,lintel+.11,lintel+.57,.895,'#c9c4b7',.87);
  lintelLetters(model,face,m,lintel+.24,.924,4.37);
  face.aperture(m-3.46,m+3.46,threshold,lintel,.47,-1.20,'#ae947b');
  face.panel(m-3.44,m+3.44,threshold,lintel,-1.22,'structure','#b28f73');
  glazing(face,m-1.17,m+1.17,threshold+.03,lintel-.09,-1.17,{cols:2,rows:1,bar:.073,frame:'#686e69',tint:'#4d5a5c'});
  for(const offset of [-.19,.19])face.band(m+offset-.025,m+offset+.025,threshold+.82,threshold+1.22,-1.04,'#bfc0b5',-1.14);
  for(const off of [-3.12,-1.74,1.74,3.12])column(model,face,m+off,threshold,lintel,.34,.30);
  const visibleFloors=west?[30.57,34.57,38.55,42.55]:[38.55,42.55];
  for(const y of visibleFloors){
    for(const k of [-1,1]){
      slit(face,m+k*7.72,y,.78);
      if(y>lintel+.5)slit(face,m+k*2.75,y,.66,1.67,.46);
    }
  }
  face.panel(m-.30,m+.30,46.88,47.63,.49,'structure','#827865');
  for(let i=0;i<5;i++)face.band(m-.27,m+.27,46.94+i*.12,46.98+i*.12,.51,'#aca38d',.49);
}

function burchfielSide(face,bottom,uphill){
  const L=face.length,eave=46.45;
  face.brick('hodgesMasonry',0,L,bottom,eave);
  // Light brick panels beneath the slits step up with the Hill.
  for(const [a,b,hi] of [[0,.26,32.78],[.26,.48,33.52],[.48,.74,35.22],[.74,1,38.49]]){
    const l=(uphill?a:1-b)*L,r=(uphill?b:1-a)*L;
    face.wall(l,r,bottom,hi,.018,'structure','#ad8565');
    // Horizontal joints are cut around the window reveals when this material is emitted.
    for(let y=bottom+.19;y<hi;y+=.22)face.wall(l,r,y,y+.012,.021,'structure','#a58163');
  }
  face.wall(0,L,44.37,44.78,.016,'structure','#b18c6c');
  face.band(0,L,eave-.15,eave+.055,.09,'#bcb6a6',-.11);
  const stations=[.043,.129,.212,.267,.309,.352,.424,.464,.54,.584,.622,.685,.727,.785,.864,.953];
  for(const y of [30.57,34.56,38.55,42.54]){
    face.band(0,L,y+1.75,y+1.805,.026,'#ad815c',.002);
    for(const x of stations)slit(face,x*L,y,x>.25&&x<.75?.88:.75,1.80,.038);
  }
  for(const part of [.245,.755]){
    const x=L*part;
    face.panel(x-.19,x+.19,bottom+.12,eave-.11,.045,'structure','#514d47');
    for(const y of [32.1,36.16,40.23,44.19])face.band(x-.19,x+.19,y,y+.065,.095,trim,.046);
  }
}

function geographyEntry(model,face,west){
  const mid=face.length/2,width=west?3.86:stair.half;
  const slab=(a,b,level,low,color)=>{
    model.quad('structure',face.point(mid-width,level,a),face.point(mid+width,level,a),face.point(mid+width,level,b),face.point(mid-width,level,b),color);
    model.quad('structure',face.point(mid-width,level,b),face.point(mid+width,level,b),face.point(mid+width,low,b),face.point(mid-width,low,b),'#aaa89d');
    for(const sign of [-1,1]){
      const u=mid+sign*width;model.quad('structure',face.point(u,low,a),face.point(u,low,b),face.point(u,level,b),face.point(u,level,a),'#aba99d');
    }
  };
  if(west){slab(.0,2.0,29.66,29.28,concrete);return;}
  slab(-.05,stair.landing,stair.top,36.9,'#c5c5ba');
  for(let i=0;i<stair.count;i++){
    const d=stair.landing+i*stair.tread,y=stair.top-(i+1)*stair.rise;
    slab(d,d+stair.tread,y,36.85,'#c5c4b9');
    model.quad('structure',face.point(mid-width,y+.008,d+stair.tread-.047),face.point(mid+width,y+.008,d+stair.tread-.047),face.point(mid+width,y+.008,d+stair.tread),face.point(mid-width,y+.008,d+stair.tread),'#d7d5c8');
  }
  for(const offset of [-width+.16,0,width-.16]){
    const u=mid+offset,stations=[1.61,2.25,3.2,4.04];
    for(const d of stations)beam(model,face.point(u,stairHeight(d),d),face.point(u,stairHeight(d)+.90,d),.035,'#8d9690');
    const pts=stations.map(d=>face.point(u,stairHeight(d)+.90,d));
    for(let k=1;k<pts.length;k++)beam(model,pts[k-1],pts[k],.043,'#a6ada6');
  }
}

function burchfiel(model,b,bottom,roof){
  const f=b.ring.map((p,i)=>facade(model,p,b.ring[(i+1)%4],true));
  burchfielSide(f[0],bottom,true); burchfielSide(f[2],bottom,false);
  burchfielEnd(model,f[1],bottom,false);burchfielEnd(model,f[3],bottom,true);
  geographyEntry(model,f[1],false);geographyEntry(model,f[3],true);
  roof(b.ring,[],46.10);
  const lo=f[3],hi=f[1],center=lo.length/2,halfRoof=5.55;
  for(const side of [-1,1]){
    const at=(face,t,y)=>face.point(center+(face===hi?1:-1)*side*halfRoof*t,y,.31);
    model.quad('roofs',at(lo,0,51.55),at(hi,0,51.55),at(hi,1,46.57),at(lo,1,46.57),side===1?'#a96851':'#915542');
    for(let k=1;k<29;k++){
      const t=k/29,y=51.55-t*4.98;
      model.quad('roofs',at(lo,t,y+.027),at(hi,t,y+.027),at(hi,t+.006,y-.002),at(lo,t+.006,y-.002),'#8d5546');
    }
  }
}

function walters(model,b,bottom,roof){
  const ring=b.ring,bodyTop=46.13,roofY=45.28;
  const faces=ring.map((p,i)=>facade(model,p,ring[(i+1)%ring.length],true));
  for(let i=0;i<faces.length;i++){
    const f=faces[i],portal=i===2||i===8,top=portal?46.84:bodyTop;
    f.brick('hodgesMasonry',0,f.length,bottom,top);
    f.band(0,f.length,top-.13,top+.04,.045,'#aaa191',-.12);
    // The laboratory wings have broad unperforated brickwork. The short end
    // pavilions project from those wings, with glass recessed behind their jambs.
    if(portal){
      const m=f.length/2,half=m-.57,threshold=i===8?36.61:36.58;
      f.aperture(m-half,m+half,threshold,threshold+2.80,0,-1.22,'#7c6755');
      f.panel(m-half,m+half,threshold,threshold+2.80,-1.24,'structure','#443f37');
      glazing(f,m-half+.08,m+half-.08,threshold+.06,threshold+2.72,-1.18,{cols:4,rows:1,bar:.085,frame:'#434a43',tint:'#405454'});
      f.band(m-half+.08,m+half-.08,threshold+2.05,threshold+2.11,-1.085,'#6d776d',-1.18);
      for(const x of [m-.20,m+.20])f.band(x-.026,x+.026,threshold+.87,threshold+1.30,-1.04,'#a4aca1',-1.14);
      recessedWindow(f,m-half,m+half,threshold+4.20,threshold+6.32,{cols:2,rows:1,bar:.082,frame:'#454d49',recess:.62,tint:'#68818a',sill:'#897562'});
      f.band(m-.15,m+.15,44.97,45.19,.135,'#9c9f90',.012);
      const corners=d=>[f.point(m-half-.38,threshold,d),f.point(m+half+.38,threshold,d)];
      const a=corners(0),z=corners(2);
      model.quad('structure',a[0],a[1],z[1],z[0],'#c3beb0');
    }else if(i===5){
      // The low street-side openings emerge below the high laboratory level.
      const length=f.length;
      for(let k=0;k<10;k++){
        const c=(k+.5)*length/10;
        recessedWindow(f,c-2.62,c+2.62,33,34.69,{cols:2,rows:1,bar:.07,recess:.46,frame:'#697168',tint:'#465351'});
      }
      f.band(0,length,34.76,35.24,.20,'#aa9b85',-.2);
    }else if(i===13){
      // Stepped uphill service wall. Most openings are below the pedestrian grade.
      for(const sign of [-1,1]){
        const at=f.length/2+sign*f.length*.32;
        f.aperture(at-.63,at+.63,40.64,42.76,0,-.19,'#806b57');
        f.panel(at-.63,at+.63,40.64,42.76,-.18,'structure','#6d7369');
      }
    }
    if(!portal&&f.length>8){
      for(let u=6.8;u<f.length;u+=7.45)f.panel(u-.013,u+.013,bottom+.15,top-.13,.012,'structure','#8f6d58');
    }
  }
  roof(ring,[],roofY);
  // Long banks of mechanical equipment and the two taller central housings
  // are distinguishable on the 2016 lidar even from the Hill above.
  // A curved concrete apron joins the south entrance to the footway toward
  // Burchfiel. Its slab joints and short bike loops stay on the actual grade.
  const front=faces[8],mid=front.length/2;
  const onGrade=(u,d,extra=.105)=>{
    const p=front.point(mid+u,0,d);p[1]=groundHeight(p[0],p[2])+extra;return p;
  };
  const curve=(r,t,dy)=>onGrade(9.8*r*Math.cos(t),10.3*r*Math.sin(t),dy);
  const cuts=20,rings=5;
  for(let k=0;k<cuts;k++)for(let j=0;j<rings;j++){
    const a=Math.PI*k/cuts,b=Math.PI*(k+1)/cuts,r=j/rings,R=(j+1)/rings;
    model.quad('structure',curve(r,a),curve(R,a),curve(R,b),curve(r,b),'#bcb6a8');
    if(j===3||j===1)model.quad('structure',curve(R,a,.117),curve(R+.003,a,.117),curve(R+.003,b,.117),curve(R,b,.117),'#9e998c');
  }
  for(let i=0;i<3;i++){
    const u=-6.8+i*.86,d=3.22,h=onGrade(u,d)[1],r=.34;
    for(const s of [-1,1])beam(model,front.point(mid+u,h,d+s*r),front.point(mid+u,h+.50,d+s*r),.034,'#555e58');
    for(let j=0;j<8;j++){
      const cur=k=>front.point(mid+u,h+.50+r*Math.sin(k*Math.PI/8),d+r*Math.cos(k*Math.PI/8));
      beam(model,cur(j),cur(j+1),.034,'#59645c');
    }
  }
  const origin=ring[5],along=[.41668,.90905],across=[.90905,-.41668];
  const at=(u,v,h)=>[origin[0]+u*along[0]+v*across[0],h,origin[1]+u*along[1]+v*across[1]];
  function equipment(u0,u1,v0,v1,top){
    const corners=h=>[at(u0,v0,h),at(u1,v0,h),at(u1,v1,h),at(u0,v1,h)];
    const a=corners(roofY),c=corners(top);
    model.quad('roofs',...c,'#acaea3');
    for(let k=0;k<4;k++){const next=(k+1)%4;model.quad('structure',a[k],a[next],c[next],c[k],'#a1a397');}
    for(let v=v0+.36;v<v1-.2;v+=.53){
      model.quad('structure',at(u0,v,top+.015),at(u1,v,top+.015),at(u1,v+.12,top+.015),at(u0,v+.12,top+.015),'#727b72');
    }
  }
  for(const [u0,u1] of [[10,21.4],[44.3,58]]) {
    for(const [v0,v1,h] of [[6.1,9.7,48.7],[12.2,15.7,49.05],[32.5,38.7,48.73]])equipment(u0,u1,v0,v1,h);
  }
  equipment(27.15,32.8,20.1,25.6,51.8);equipment(27.15,32.8,28,34.3,52.1);
  for(const u of [16.7,48.4,54])equipment(u-1.1,u+1.1,18.6,21.5,51.04);
}

export function renderPedGeography(THREE,batch,building,bottom,roof){
  if(building.id!==BURCHFIEL&&building.id!==WALTERS)return false;
  const model={tri:batch.tri,quad:batch.quad,finishWalls:[]};
  if(building.id===BURCHFIEL)burchfiel(model,building,bottom,roof);
  else walters(model,building,bottom,roof);
  for(const finish of model.finishWalls)finish();
  return true;
}
