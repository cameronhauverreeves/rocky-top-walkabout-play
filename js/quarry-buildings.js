import {quarryBuildings,quarryRoads,groundAt} from './quarry-layout.js';
import {makeBreezeway} from './quarry-breezeway-layout.js';
import {drawBreezeway} from './quarry-breezeway-model.js';
import {quarryBuildingMaterials} from './quarry-building-materials.js';

const trim='#efe9d8', soffit='#d9d4c3', glass='#647d80', iron='#485451';
const stepRise=.155, tread=.34;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function polygonContains(ring,x,z){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}
function segmentDistance(p,a,b){
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);
}

function makeBatch(T,scene,materials){
  let groups={};const col=new T.Color();
  function tri(key,points,ink,uv=[[0,0],[1,0],[0,1]]){
    const g=groups[key]??={p:[],c:[],uv:[]};
    const shaded=Array.isArray(ink);if(!shaded)col.set(ink);
    for(let i=0;i<3;i++){
      if(shaded)col.set(ink[i]);
      g.p.push(...points[i]);g.c.push(col.r,col.g,col.b);g.uv.push(...uv[i]);
    }
  }
  function quad(key,a,b,c,d,ink,uv=[[0,0],[1,0],[1,1],[0,1]]){
    const shaded=Array.isArray(ink);
    tri(key,[a,b,d],shaded?[ink[0],ink[1],ink[3]]:ink,[uv[0],uv[1],uv[3]]);
    tri(key,[b,c,d],shaded?[ink[1],ink[2],ink[3]]:ink,[uv[1],uv[2],uv[3]]);
  }
  function finish(){
    for(const [k,g] of Object.entries(groups)){
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(g.c,3));geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));
      geo.computeVertexNormals();const mesh=new T.Mesh(geo,materials[k]);mesh.name='Quarry Trail architecture · '+k;
      mesh.castShadow=true;mesh.receiveShadow=true;
      mesh.userData.cameraObstacle=k==='brick'||k==='side'||k==='roof'||k==='solid';
      mesh.userData.cameraFloor=k==='tread';
      scene.add(mesh);
    }
    groups={};
  }
  return {tri,quad,finish};
}

function wallFace(draw,a,b,sign){
  const len=distance(a,b), ux=(b[0]-a[0])/len, uz=(b[1]-a[1])/len, nx=uz*sign, nz=-ux*sign;
  function at(u,y,d=0){return [a[0]+u*ux+d*nx,y,a[1]+u*uz+d*nz];}
  function flat(u,y,d=0){const p=at(u,y,d);return [p[0],p[2]];}
  function local(x,z){return [(x-a[0])*ux+(z-a[1])*uz,(x-a[0])*nx+(z-a[1])*nz];}
  function panel(l,r,low,high,d,key,ink){
    if(r-l<.025||high-low<.025)return;
    const uv=key==='brick'||key==='side'?[[l/2.45,low/.98],[r/2.45,low/.98],[r/2.45,high/.98],[l/2.45,high/.98]]:undefined;
    draw.quad(key,at(l,low,d),at(r,low,d),at(r,high,d),at(l,high,d),ink,uv);
  }
  function box(l,r,low,high,d0,d1,ink){
    if(r-l<.015||high-low<.015)return;
    panel(l,r,low,high,d1,'solid',ink);
    draw.quad('solid',at(l,low,d0),at(l,low,d1),at(l,high,d1),at(l,high,d0),ink);
    draw.quad('solid',at(r,low,d1),at(r,low,d0),at(r,high,d0),at(r,high,d1),ink);
    draw.quad('solid',at(l,high,d0),at(l,high,d1),at(r,high,d1),at(r,high,d0),ink);
    draw.quad('solid',at(l,low,d0),at(r,low,d0),at(r,low,d1),at(l,low,d1),ink);
    panel(l,r,low,high,d0,'solid',ink);
  }
  function cross(l,r,y0,y1,d0,d1,ink){draw.quad('solid',at(l,y0,d0),at(r,y0,d0),at(r,y1,d1),at(l,y1,d1),ink);}
  return {len,at,flat,local,panel,box,cross};
}
function nearestRoad(p) {
  let d=Infinity;
  for(const road of quarryRoads)for(let i=1;i<road.points.length;i++)d=Math.min(d,segmentDistance(p,road.points[i-1],road.points[i]));
  return d;
}
function allFaces(draw,ring){
  const area=ring.reduce((sum,[x,z],i)=>{const q=ring[(i+1)%ring.length];return sum+x*q[1]-z*q[0];},0);
  return ring.map((a,i)=>wallFace(draw,a,ring[(i+1)%ring.length],Math.sign(area)));
}

function sash(f,c,low,w=1.12,h=1.64,shutters=false){
  f.box(c-w/2-.055,c+w/2+.055,low-.055,low+h+.055,-.015,.064,trim);
  f.panel(c-w/2,c+w/2,low,low+h,.071,'sash','#ffffff');
  f.box(c-w/2-.09,c+w/2+.09,low-.065,low-.015,.045,.109,soffit);
  if(shutters)for(const side of [-1,1]){
    const l=side<0?c-w/2-.31:c+w/2+.07;
    f.panel(l,l+.24,low+.01,low+h-.01,.034,'solid','#414f4c');
    for(let y=low+.13;y<low+h-.07;y+=.19)f.panel(l+.025,l+.218,y,y+.026,.04,'solid','#5c6760');
  }
}

function gable(draw,f,c,w,base,rise,front,back,wallInk,roofInk,wallType='side'){
  const a=c-w/2,b=c+w/2;
  draw.tri(wallType,[f.at(a,base,front),f.at(b,base,front),f.at(c,base+rise,front)],wallInk,[[0,0],[w/2.45,0],[w/4.9,rise/.98]]);
  for(const x of [a,b]){
    draw.quad('roof',f.at(x,base+.095,front+.24),f.at(c,base+rise+.095,front+.24),f.at(c,base+rise+.095,back),f.at(x,base+.095,back),roofInk,
      [[0,0],[w/4,0],[w/4,(front-back)/2],[0,(front-back)/2]]);
    draw.quad('solid',f.at(x,base-.12,front+.24),f.at(c,base+rise-.12,front+.24),f.at(c,base+rise+.1,front+.24),f.at(x,base+.1,front+.24),trim);
  }
  f.box(a,b,base-.135,base+.02,front-.04,front+.22,trim);
}

function makeEntry(f,center,base,club){
  const width=club?4.3:2.9,inner=club?1.25:1.7,landing=club?2.8:1.22;
  // Match the lowest riser to the grade at the toe, including uphill approaches.
  let count=0;
  for(let i=0;i<4;i++){
    const foot=f.flat(center,0,landing+tread*count);
    count=Math.max(0,Math.min(17,Math.round((base-groundAt(...foot))/stepRise)));
  }
  const end=landing+tread*count;
  const foot=f.flat(center,0,end),rise=count?Math.min(.19,Math.max(.07,(base-groundAt(...foot)-.045)/count)):0;
  function height(d){
    if(d<=landing)return base;
    return base-Math.min(count,Math.ceil((d-landing)/tread))*rise;
  }
  return {f,c:center,width,inner,landing,count,end,rise,base,height,club};
}

function entryArchitecture(draw,en,top,brickInk,roofInk) {
  const {f,c,width,inner,landing,count,end,base,height,club}=en;
  const l=c-width/2,r=c+width/2, cap=base+(club?3.38:2.86);
  // Masonry returns enclose an actual inset under the stairwell or leasing canopy.
  for(const x of [l,r]){
    draw.quad('brick',f.at(x,base,-inner),f.at(x,base,0),f.at(x,cap,0),f.at(x,cap,-inner),brickInk,
      [[0,0],[inner/2.45,0],[inner/2.45,3],[0,3]]);
  }
  f.panel(l,r,base,cap,-inner,'side','#d1c9b3');
  f.cross(l,r,cap,cap,-inner,0,soffit);
  const doorWidth=club?2.48:1.08;
  f.panel(c-doorWidth/2-.09,c+doorWidth/2+.09,base,base+2.29,-inner+.02,'solid',trim);
  f.panel(c-doorWidth/2,c+doorWidth/2,base+.034,base+2.21,-inner+.035,'solid',club?glass:'#596665');
  if(club){
    for(const x of [c-doorWidth*.47,c,c+doorWidth*.47])f.panel(x-.025,x+.025,base+.06,base+2.21,-inner+.045,'solid',trim);
    f.panel(c-doorWidth/2,c+doorWidth/2,base+.84,base+.90,-inner+.05,'solid',trim);
  }else{
    f.panel(c-.38,c+.38,base+.34,base+.87,-inner+.043,'solid','#657473');
    f.panel(c-.38,c+.38,base+1.14,base+1.98,-inner+.043,'solid','#46595b');
  }
  f.box(c+.13,c+.18,base+.91,base+1.12,-inner+.035,-inner+.14,trim);
  f.box(l-.12,r+.12,base-.14,base,-inner,landing,'#c5bdab');
  let prev=landing;
  for(let i=1;i<=count;i++){
    const tip=landing+i*tread,y=height((prev+tip)/2);
    f.box(l-.07,r+.07,y-.18,y,prev,tip,'#c6bcab');
    prev=tip;
  }
  if(count>=3){
    for(const side of [-1,1]){
      const x=c+side*(width/2+.035);
      for(let i=0;i<=Math.ceil(count/4);i++){
        const d=landing+(end-landing)*i/Math.ceil(count/4);
        f.box(x-.04,x+.04,height(d),height(d)+.91,d-.04,d+.04,iron);
      }
      f.cross(x-.04,x+.04,base+.92,height(end)+.92,landing,end,iron);
    }
  }
  if(club){
    for(const x of [l+.18,r-.18]){
      f.box(x-.20,x+.20,base,base+.89,landing-.43,landing-.03,'#857b6c');
      f.box(x-.12,x+.12,base+.89,cap-.075,landing-.35,landing-.11,trim);
    }
    gable(draw,f,c,width+.85,cap,.99,landing+.18,-.56,'#dbd8c9',roofInk);
  }else {
    const half=width/2+.23;
    f.cross(c-half,c+half,cap+.38,cap+.09,-.13,.88,roofInk);
    f.box(c-half,c+half,cap,cap+.10,.82,.92,trim);
  }
  return cap;
}

function roofMesh(T,draw,ring,edges,eave,color,ridgeY){
  // Clip each roof triangle to an aligned sampling grid. The slope field uses
  // the actual perimeter, so recessed wings have their own hips and valleys.
  const longest=edges.reduce((a,b)=>b.len>a.len?b:a), uv=ring.map(p=>longest.local(...p));
  const ux=uv.map(a=>a[0]), vx=uv.map(a=>a[1]);
  const u0=Math.min(...ux),u1=Math.max(...ux),v0=Math.min(...vx),v1=Math.max(...vx);
  const edgeDepth=(u,v)=>Math.min(...uv.map((p,i)=>segmentDistance([u,v],p,uv[(i+1)%uv.length])));
  const step=1.8;
  let coreDepth=0;
  for(let u=u0;u<=u1;u+=step)for(let v=v0;v<=v1;v+=step){
    if(polygonContains(uv,u,v))coreDepth=Math.max(coreDepth,edgeDepth(u,v));
  }
  const rise=ridgeY!==undefined?Math.max(.35,ridgeY-eave):coreDepth*.43;
  const ridge=(u,v)=>eave+rise*Math.min(1,edgeDepth(u,v)/Math.max(.5,coreDepth));
  // Each original triangle is partitioned on the grid, avoiding exterior slivers
  // or roofs bridging an indentation at narrow breezeways.
  const faces=T.ShapeUtils.triangulateShape(uv.map(p=>new T.Vector2(...p)),[]);
  function clip(poly,axis,value,lower) {
    const out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],av=a[axis]-value,bv=b[axis]-value;
      if(lower?av>=0:av<=0)out.push(a);
      if((av<0&&bv>0)||(av>0&&bv<0)){
        const t=av/(av-bv);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      }
    }
    return out;
  }
  for(const ids of faces){
    const corners=ids.map(i=>uv[i]), minU=Math.min(...corners.map(p=>p[0])),maxU=Math.max(...corners.map(p=>p[0]));
    const minV=Math.min(...corners.map(p=>p[1])),maxV=Math.max(...corners.map(p=>p[1]));
    for(let i=Math.floor((minU-u0)/step);u0+i*step<maxU;i++){
      const u=u0+i*step, strip=clip(clip(corners,0,u,true),0,u+step,false);
      if(strip.length<3)continue;
      for(let j=Math.floor((minV-v0)/step);v0+j*step<maxV;j++){
        const v=v0+j*step, poly=clip(clip(strip,1,v,true),1,v+step,false);
        for(let k=1;k<poly.length-1;k++){
          const ps=[poly[0],poly[k],poly[k+1]];
          draw.tri('roof',ps.map(([u,v])=>longest.at(u,ridge(u,v),v)),color,ps.map(([u,v])=>[u/2.8,v/2]));
        }
      }
    }
  }
  return (x,z)=>ridge(...longest.local(x,z));
}

function balcony(f,c,w,low,depth){
  f.box(c-w/2,c+w/2,low-.16,low,-.04,depth,'#c5bfae');
  // Square posts and thin pickets leave the recessed galleries open.
  for(const side of [-1,1]){
    const x=c+side*(w/2-.075);
    f.box(x-.055,x+.055,low,low+2.92,depth-.13,depth-.02,trim);
    f.box(x-.035,x+.035,low+.91,low+1.0,0,depth,soffit);
    for(let d=.28;d<depth-.12;d+=.24)f.box(x-.023,x+.023,low+.12,low+.91,d,d+.045,trim);
  }
  f.box(c-w/2,c+w/2,low+.93,low+1.00,depth-.10,depth,trim);
  f.box(c-w/2,c+w/2,low+.105,low+.155,depth-.085,depth-.025,trim);
  for(let x=c-w/2+.21;x<c+w/2-.05;x+=.235)f.box(x-.023,x+.023,low+.15,low+.93,depth-.08,depth-.025,trim);
}
function upperGallery(draw,f,c,w,base,level,top,ink){
  const l=c-w/2,r=c+w/2,inner=1.5,first=base+level+.13;
  f.panel(l,r,first,top,-inner,'side','#c4c3ae');
  for(const u of [l,r]){
    draw.quad('side',f.at(u,first,-inner),f.at(u,first,0),f.at(u,top,0),f.at(u,top,-inner),ink,
      [[0,0],[inner/2.45,0],[inner/2.45,6.2],[0,6.2]]);
    f.box(u-.065,u+.065,first,top,-.07,.08,trim);
  }
  for(const low of [first,first+level]){
    f.panel(c-.46,c+.46,low+.065,low+2.17,-inner+.035,'solid','#576562');
    f.panel(c-.31,c+.31,low+1.0,low+1.95,-inner+.045,'solid',glass);
    f.box(l,r,low-.14,low,-inner,.04,soffit);
    f.box(l,r,low+.91,low+.975,-.31,-.22,trim);
    f.box(l,r,low+.10,low+.15,-.30,-.24,trim);
    for(let x=l+.15;x<r-.08;x+=.22)f.box(x-.018,x+.018,low+.145,low+.915,-.295,-.25,trim);
  }
  f.cross(l,r,top-.05,top-.05,-inner,0,soffit);
}
function archWindow(draw,f,c,base,w){
  const h=1.44,r=w*.5;
  f.panel(c-r-.06,c+r+.06,base-.04,base+h+.02,.04,'solid',trim);
  f.panel(c-r,c+r,base,base+h,.051,'sash','#ffffff');
  const p=(radius,a,d)=>f.at(c+radius*Math.cos(a),base+h+radius*Math.sin(a)*.65,d);
  for(let i=0;i<9;i++){
    const a=i*Math.PI/9,b=(i+1)*Math.PI/9;
    draw.quad('solid',p(r,a,.056),p(r+.073,a,.055),p(r+.073,b,.055),p(r,b,.056),trim);
    draw.tri('solid',[f.at(c,base+h,.054),p(r,a,.054),p(r,b,.054)],glass);
  }
  f.panel(c-.025,c+.025,base+h,base+h+r*.60,.065,'solid',trim);
}
function plaque(T,scene,en,label){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=164;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#233438';ctx.fillRect(0,0,512,164);
  ctx.strokeStyle='#d1b886';ctx.lineWidth=4;ctx.strokeRect(12,12,488,140);
  ctx.fillStyle='#fff0cf';ctx.textAlign='center';
  ctx.font='600 26px Georgia,serif';ctx.fillText('QUARRY TRAIL',256,59);
  ctx.font='bold 48px Georgia,serif';ctx.fillText(label,256,120,445);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const width=en.club?2.0:.76,height=width*164/512;
  const material=new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.FrontSide});
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),material);
  const pos=en.f.at(en.c+(en.club?0:en.width/2+.54),en.base+(en.club?2.89:1.67),en.club?-en.inner+.065:.13);
  const nx=en.f.at(0,0,1), p=en.f.at(0,0,0);
  mesh.rotation.y=Math.atan2(nx[0]-p[0],nx[2]-p[2]);mesh.position.set(...pos);
  mesh.name='Quarry Trail · '+label;scene.add(mesh);
}

export function addQuarryBuildings(T,scene){
  const materials=quarryBuildingMaterials(T),draw=makeBatch(T,scene,materials);
  const blocks=[],entries=new Map(),approaches=[];
  for(const [index,b] of quarryBuildings.entries()){
    const ring=b.ring.filter((p,i)=>distance(p,b.ring[(i+1)%b.ring.length])>.06);
    if(ring.length<3)continue;
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    const apartment=b.kind==='apartment', club=b.kind==='clubhouse', shed=!club&&!apartment;
    const faces=allFaces(draw,ring);
    const ground=ring.map(p=>groundAt(...p)).sort((a,b)=>a-b);
    const mainLength=Math.max(...faces.map(f=>f.len));
    // Long wings can face separate parking courts on both sides. Find an
    // outward-facing facade with a nearby drive for the main visitor approach.
    let bestFace=null,bestScore=Infinity;
    for(const f of faces){
      if(f.len<Math.min(12,mainLength*.56))continue;
      const outside=f.flat(f.len/2,0,5.6);if(polygonContains(ring,...outside))continue;
      const score=club?-(outside[0]-.4*outside[1]-x0)*1.4+nearestRoad(outside)*.28:
        nearestRoad(outside)-Math.min(45,f.len)*.25;
      if(score<bestScore){bestScore=score;bestFace=f;}
    }
    const front=bestFace||faces.reduce((a,b)=>b.len>a.len?b:a);
    const threshold=groundAt(...front.flat(front.len/2,0,1.7));
    let base=shed?ground[0]+.14:Math.max(threshold+.11,ground[Math.floor(ground.length/2)]-.07);
    const floors=apartment?3:1;
    let level=apartment?((b.roofEdgeY??base+9.5)-base-.29)/3:3.57;
    const core=apartment?makeBreezeway(b,faces,base,level):null;
    if(core){base=core.base;level=core.level;entries.set(b.id,core.arrival);approaches.push(...core.approaches,...core.stepApproaches);}
    const top=b.roofEdgeY??Math.max(base+floors*level+.29,ground.at(-1)+2.6),bottom=ground[0]-.5;
    const brick=b.number===3?'#5c5553':club?'#8b6559':['#9d6757','#9f715e','#b28770','#a16b58'][index%4];
    const side=club?'#ebe5d0':['#e9dfc8','#e7e1d1','#d7d4bd','#e0d9c5'][index%4];
    const roof=club?'#807977':['#8c827f','#8c857e','#817e7b','#95867c'][index%4];
    const doors=[];
    if(!shed&&!core){
      const centers=front.len>44?[front.len*.27,front.len*.73]:[front.len*.5];
      for(const at of centers)doors.push(makeEntry(front,at,base,club));
    }
    const arrival=doors.reduce((best,en)=>!best||nearestRoad(en.f.flat(en.c,0,en.end+1.6))<nearestRoad(best.f.flat(best.c,0,best.end+1.6))?en:best,null);
    if(arrival){const eye=arrival.f.flat(arrival.c,0,arrival.end+(club?4.6:3.1)),look=arrival.f.flat(arrival.c,0,-.5);
      entries.set(b.id,{x:eye[0],z:eye[1],lookX:look[0],lookZ:look[1],pitch:.045});
    }
    for(const [fi,f] of faces.entries()){
      const facadeDoors=doors.filter(en=>en.f===f);
      const opening=core?.cuts.find(cut=>cut.face===f);
      const topBrick=club?top:base+level+.13;
      // Brick end pavilions and cream broad siding bays, including both uphill
      // and downhill exposures. A dark horizontal reveal distinguishes the cap.
      const brickPier=!shed&&(club?fi%4!==1:(f.len>9 && f.len<23 && fi%3!==2));
      const poolFace=club&&fi===faces.length-1;
      const poolApartments=b.number===3 && f.len>13 && f.at(f.len/2,0,1)[0]>f.at(f.len/2,0,0)[0]+.30;
      const topKey=brickPier||poolApartments?'brick':'side',upperInk=brickPier||poolApartments?brick:side;
      if(opening){
        // Both faces of the through passage have actual holes. Keep window
        // panels, belt courses and balcony geometry out of those openings.
        const {left,right,groundOnly}=opening;
        f.panel(0,left,bottom,topBrick,0,'brick',brick);
        f.panel(right,f.len,bottom,topBrick,0,'brick',brick);
        if(groundOnly){
          f.panel(left,right,core.rearSoffit,topBrick,0,'brick',brick);
          f.panel(0,f.len,topBrick,top,0,topKey,upperInk);
          f.box(0,f.len,topBrick-.08,topBrick+.045,-.02,.095,soffit);
        }else{
          // Brick gabled wings frame the four open bays in the reference view.
          for(const [a,z,innerOnRight] of [[0,left,true],[right,f.len,false]]){
            if(z-a<.06)continue;
            const w=Math.min(z-a,7.85);
            const l=innerOnRight?z-w:a, r=l+w, c=(l+r)/2;
            f.panel(a,l,topBrick,top,0,topKey,upperInk);
            f.panel(l,r,topBrick,top,0,'brick',brick);
            f.panel(r,z,topBrick,top,0,topKey,upperInk);
            if(l>a+.1)f.box(a,l,topBrick-.08,topBrick+.045,-.02,.095,soffit);
            if(z>r+.1)f.box(r,z,topBrick-.08,topBrick+.045,-.02,.095,soffit);
            if(w>3.6){
              gable(draw,f,c,w,top+.015,w*.31,.30,-w*.70,brick,roof,'brick');
              f.box(c-.31,c+.31,top+.46,top+1.02,.30,.37,trim);
              for(let y=top+.51;y<top+.99;y+=.09)f.panel(c-.22,c+.22,y,y+.043,.377,'solid','#696f64');
            }
          }
        }
      }else{
        let start=0;
        for(const en of facadeDoors){
          f.panel(start,en.c-en.width/2,bottom,topBrick,0,'brick',brick);
          f.panel(en.c-en.width/2,en.c+en.width/2,bottom,base,0,'brick',brick);
          const cap=entryArchitecture(draw,en,top,brick,roof);
          f.panel(en.c-en.width/2,en.c+en.width/2,cap,topBrick,0,'brick',brick);
          start=en.c+en.width/2;
        }
        f.panel(start,f.len,bottom,topBrick,0,'brick',brick);
        if(top>topBrick+.02){
          let edge=0;
          const extraGallery=poolApartments && !facadeDoors.length;
          const gallerySpans=extraGallery?[{c:f.len*.54,width:3.65}]:facadeDoors;
          for(const opening of gallerySpans){
            f.panel(edge,opening.c-opening.width/2,topBrick,top,0,topKey,upperInk);
            upperGallery(draw,f,opening.c,opening.width,base,level,top,side);
            edge=opening.c+opening.width/2;
          }
          f.panel(edge,f.len,topBrick,top,0,topKey,upperInk);
          f.box(0,f.len,topBrick-.08,topBrick+.045,-.02,.095,soffit);
        }
      }
      f.box(-.06,f.len+.06,top-.11,top+.07,-.03,.28,trim);
      if(!brickPier&&!club){
        f.panel(.025,.14,topBrick,top,.026,'solid',trim);
        f.panel(f.len-.14,f.len-.025,topBrick,top,.026,'solid',trim);
      }
      if(shed){if(f.len>5)f.panel(f.len*.29,f.len*.71,base,base+2.17,.05,'side','#a2aaa0');continue;}
      // In a re-entrant face, balconies sit inside the indentation of the wing.
      const atFront=doors.some(en=>en.f===f);
      const balconySide=!opening&&!atFront && f.len>9 && f.len<17 && faces.length>=7 && fi%2===1;
      const balconyX=balconySide?f.len/2:Infinity;
      if(balconySide){
        const w=Math.min(3.3,f.len*.30);
        for(let floor=0;floor<floors;floor++) {
          const y=base+floor*level+.04;
          f.panel(balconyX-.70,balconyX+.70,y+.04,y+2.1,.05,'sash','#f2efe2');
          if(floor>0)balcony(f,balconyX,w,y,1.30);
        }
      }
      const n=Math.floor(f.len/(club?3.83:3.3));
      for(let k=0;k<n;k++){
        const c=(k+.5)*f.len/n;
        if(Math.abs(c-balconyX)<2.15||c<.62||f.len-c<.62)continue;
        for(let floor=0;floor<floors;floor++){
          const y=base+floor*level+.67;
          if(opening&&(!opening.groundOnly||floor===0)&&c>opening.left-.85&&c<opening.right+.85)continue;
          if((!club||!floor)&&facadeDoors.some(en=>Math.abs(en.c-c)<en.width/2+.74))continue;
          if(poolApartments&&!facadeDoors.length&&floor>0&&Math.abs(f.len*.54-c)<2.4)continue;
          if((club||poolApartments) && !floor && !atFront && f.len>11)archWindow(draw,f,c,y-.13,club?1.62:1.28);
          else sash(f,c,y,club?1.38:1.07,club?1.63:1.58,!club&&f.len>9&&floor>0&&(!brickPier||Boolean(opening)));
        }
      }
      if(!opening&&((!club&&f.len>10&&f.len<22&&fi%3===0)||poolFace)){
        const gableCenter=poolFace?f.len*.81:f.len/2;
        const w=Math.min(f.len-.25,8.8);
        gable(draw,f,gableCenter,w,top+.015,w*.25,.29,-w*.64,poolFace?'#675b55':brickPier?side:'#e5dcc7',roof);
        const mid=gableCenter;
        f.box(mid-.33,mid+.33,top+.44,top+1.00,.29,.34,soffit);
        for(let y=top+.48;y<top+.98;y+=.09)f.panel(mid-.25,mid+.25,y,y+.045,.35,'solid','#847f70');
      }
    }
    if(core)drawBreezeway(T,scene,draw,core,b,brick,top);
    const ridge=roofMesh(T,draw,ring,faces,top+.09,roof,b.roofRidgeY);
    if(arrival)plaque(T,scene,arrival,club?'CLUBHOUSE':String(b.name).replace(/^Quarry Trail\s*[·–-]?\s*/i,''));
    blocks.push({id:b.id,name:b.name,number:b.number,x0,x1,z0,z1,ring,doors,core,ridge,top});
    draw.finish();
  }
  function nearby(x,z,pad) {
    return blocks.filter(b=>x>=b.x0-pad&&x<=b.x1+pad&&z>=b.z0-pad&&z<=b.z1+pad);
  }
  function activeEntry(b,x,z) {
    for(const en of b.doors){
      const [u,d]=en.f.local(x,z);
      if(Math.abs(u-en.c)<en.width/2-.12 && d>=-en.inner+.19 && d<=en.end+.02)return {en,d};
    }
  }
  return {
    approaches,
    arrival:id=>entries.get(id),
    blocked(x,z,previousY){
      for(const b of nearby(x,z,4)){
        const open=b.core?.blocks(x,z,previousY);
        if(open===true)return true;
        if(open===false)continue;
        if(polygonContains(b.ring,x,z)&&!activeEntry(b,x,z))return true;
      }
      return false;
    },
    surface(x,z,previousY,onlyBelow=false){
      for(const b of nearby(x,z,10.5)){
        const y=b.core?.surface(x,z,previousY,onlyBelow);if(y!==undefined)return y;
        const e=activeEntry(b,x,z);
        if(e){
          const floor=e.en.height(e.d);
          if(!onlyBelow||floor<=previousY)return floor;
        }
      }
    },
    walkSurface(x,z,previousY){
      for(const b of nearby(x,z,6)){
        const kind=b.core?.walkSurface(x,z,previousY);if(kind)return kind;
      }
    },
    breezewayAt(x,z,previousY){
      for(const b of nearby(x,z,.1)){
        const y=b.core?.surface(x,z,previousY);
        if(y!==undefined&&polygonContains(b.ring,x,z)){
          return {name:b.name,number:b.number,floor:1+Math.max(0,Math.min(2,Math.round((y-b.core.base)/b.core.level)))};
        }
      }
    },
    ceiling(x,z,previousY){
      for(const b of nearby(x,z,3.2)){
        const cap=b.core?.ceiling(x,z,previousY);if(cap!==undefined)return cap;
        const e=activeEntry(b,x,z);
        if(e&&e.d<(e.en.club?e.en.landing+.25:.88))return e.en.base+(e.en.club?3.38:2.86);
      }
    },
    flightFloor(x,z){
      for(const b of nearby(x,z,.3))if(polygonContains(b.ring,x,z))return b.ridge(x,z);
    }
  };
}
