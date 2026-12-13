// Ayres Hall's north plaza. Axes follow the mapped pavilion and the transverse walk.
// The 2012 National Register photographs document the original stair, globe
// lights and limestone rails. The curved apron and planting pockets follow the
// campus orthophoto and the pedestrian panoramas on the two lower approaches.
import { triangleIndex } from './campus-hardscape.js';

const cx=361.508602,cz=-391.514809,ux=-.8895337864,uz=.4568693937;
const world=(u,d)=>[cx+ux*u-uz*d,cz+uz*u+ux*d];
const local=(x,z)=>[(x-cx)*ux+(z-cz)*uz,-(x-cx)*uz+(z-cz)*ux];
const ring=(type,uv)=>({type,ring:uv.map(([u,d])=>world(u,d))});
const width=12.55;
const arc=u=>29.55-.0346*u*u;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const leftEdge=Array.from({length:25},(_,i)=>-width+i*width/12);
const plazaPlan=[[-10.05,10.05],[10.05,10.05],[10.05,15.55],[width,16.9],
  ...leftEdge.slice().reverse().map(u=>[u,arc(u)+2.21]),[-width,16.9],[-10.05,15.55]];

export const hillCover=[
  // All the ground between the north transverse walk and Circle Drive is
  // planted. The previously untagged central apron and shade beside the
  // recessed north wings are subdivided below. Surveyed walks cut across it.
  {type:'grass',base:true,ring:[[237,-415],[257,-427],[281,-437],[310,-448],[335,-456],[364,-461],
    [392,-460],[411,-439],[424,-414],[428,-400],[408,-391],[324,-347],[300,-353],
    [286,-377],[277,-387],[257,-393],[241,-399]]},
  ring('mulch',[[-31,6],[-10.0,6],[-9.8,12],[-11,15.7],[-14.8,16],[-16.7,13],[-21,11.2],[-28,10.6]]),
  ring('mulch',[[10,6],[31,6],[28.5,10.7],[22.4,10.2],[17,10.6],[14,14.3],[11.5,16],[9.9,15]]),
  // Planted shoulders descend beside the two ends of the curved apron.
  ...[-1,1].map(side=>ring('mulch',[
    [7.55,31.6],[8.35,32.7],[9.65,32.5],[11.0,31.6],[13.45,29.7],
    [14.08,27.4],[13.60,25.3],[12.65,25.45],[12.20,26.62],[10.70,28.12],
    [8.70,29.30],[7.55,29.95]].map(([u,d])=>[side*u,d]))),
  // South-side plantings stop short of the concrete door approach.
  ring('mulch',[[-31,-9.6],[-10,-9.6],[-9.8,-14.8],[-11.3,-15.7],[-13.1,-14.2],[-14.6,-12.6],[-31,-11.9]]),
  ring('concrete',[[-7.15,arc(7.15)+1.5],[7.15,arc(7.15)+1.5],[7.15,33.45],[-7.15,33.45]]),
  ring('concrete',[[-46,17.25],[46,17.25],[46,20.15],[-46,20.15]]),
  ring('pavers',plazaPlan),
];
const broadPaving=(u,d)=>Math.abs(u)<=width+.10 && d>=10 && d<=arc(u)+2.21 ||
  Math.abs(u)<=7.18&&d>=26.5&&d<=33.45;
const wings=(u,d)=>Math.abs(u)<=46.1&&d>=17.18&&d<=20.22;
export function hillReplacesPath(id,x,z) {
  if(id==='w681634557')return true;
  if(id!=='w681634780'&&id!=='w681634556')return false;
  const [u,d]=local(x,z);return broadPaving(u,d)||wings(u,d);
}

function plazaBrick(THREE) {
  // Five-metre bays with broad concrete strips. Each small basket is two
  // bricks: neighbouring baskets turn ninety degrees inside the same band.
  const n=512,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),im=ctx.createImageData(n,n),a=im.data;
  let seed=46531;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const px=x/n*4.8,pz=y/n*4.8,band=px<.37||pz<.37;
    const bx=Math.floor((px-.37)*5),bz=Math.floor((pz-.37)*5);
    const fx=(px-.37)*5-bx,fz=(pz-.37)*5-bz;
    const f=(bx+bz)&1?fx:fz, g=(bx+bz)&1?fz:fx;
    const joint=f<.05||g<.04||Math.abs(f-.5)<.025;
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const grain=(seed/4294967296-.5)*12;
    const brick=Math.sin(bx*139.8+bz*51.7+Math.floor(f*2)*9.9)*8;
    const rgb=band?[172,166,153]:joint?[139,124,111]:[132+brick,87+brick*.8,76+brick*.64];
    const i=(y*n+x)*4;
    for(let c=0;c<3;c++)a[i+c]=rgb[c]+grain;
    a[i+3]=255;
  }
  ctx.putImageData(im,0,0);
  const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=6;map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({map,vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}

export function addHillGrounds(THREE,batch,sticks,survey) {
  const floors=triangleIndex(4),banks=triangleIndex(4),obstacles=[],shrubs=[];
  const stone='#bfb6a4',cap='#ccc3b3',dark='#555449',brick='#985e48';
  const threshold=survey(cx,cz)+.078;
  const upper=threshold-.98;
  const paveKey='walls-ayres-plaza';
  const xyz=(u,d,y)=>{const [x,z]=world(u,d);return [x,y,z];};
  const natural=(u,d)=>survey(...world(u,d));
  function slab(l,r,back,front,y0,y1,key,color) {
    const d0=typeof back==='function'?back:()=>back,d1=typeof front==='function'?front:()=>front;
    const h0=typeof y0==='function'?y0:()=>y0,h1=typeof y1==='function'?y1:()=>y1;
    const sections=Math.max(1,Math.ceil((r-l)/.96));
    for(let i=0;i<sections;i++){
      const a=l+(r-l)*i/sections,b=l+(r-l)*(i+1)/sections;
      const localPts=[[a,d0(a)],[a,d1(a)],[b,d1(b)],[b,d0(b)]];
      const p=localPts.map(([u,d],k)=>xyz(u,d,(k===1||k===2?h1:h0)(u,d)));
      const uv=localPts.map(([u,d])=>key===paveKey?[(u+2.57)/4.8,(d+.86)/4.8]:[u/3,d/3]);
      batch.quad(key,...p,color,uv);floors.add(p[0],p[1],p[2]);floors.add(p[0],p[2],p[3]);
    }
  }
  function face(l,r,d,h0,h1,color=stone) {
    const edge=typeof d==='function'?d:()=>d;
    const n=Math.ceil((r-l)/.86);
    for(let i=0;i<n;i++){
      const a=l+(r-l)*i/n,b=l+(r-l)*(i+1)/n;
      batch.quad('structure',xyz(a,edge(a),h0),xyz(b,edge(b),h0),xyz(b,edge(b),h1),xyz(a,edge(a),h1),color);
    }
  }
  function block(l,r,b,f,y0,y1,color,obstacleTop) {
    const low=[[l,b],[r,b],[r,f],[l,f]].map(([u,d])=>xyz(u,d,y0));
    const top=low.map(([x,,z])=>[x,y1,z]);
    batch.quad('structure',...top,color);
    for(let i=0;i<4;i++){const j=(i+1)%4;batch.quad('structure',low[i],low[j],top[j],top[i],color);}
    if(obstacleTop!==undefined)obstacles.push([l,r,b,f,obstacleTop]);
  }
  function globe(u,d,y) {
    // The dark crossed metal straps and finial are visible against opal glass.
    const shape=(a,lat,r)=>xyz(u+r*Math.cos(lat)*Math.cos(a),d+r*Math.cos(lat)*Math.sin(a),y+r*Math.sin(lat));
    const r=.235;
    for(let i=0;i<14;i++)for(let j=0;j<9;j++) {
      const a=i*Math.PI/7,b=(i+1)*Math.PI/7,s=(j/9-.5)*Math.PI,t=((j+1)/9-.5)*Math.PI;
      batch.quad('structure',shape(a,s,r),shape(b,s,r),shape(b,t,r),shape(a,t,r),'#e0dfc9');
    }
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(let j=0;j<8;j++){
      sticks.push([shape(a,(j/8-.5)*Math.PI,r+.006),shape(a,((j+1)/8-.5)*Math.PI,r+.006),.012,dark]);
    }
    for(let i=0;i<16;i++)sticks.push([shape(i*Math.PI/8,0,r+.005),shape((i+1)*Math.PI/8,0,r+.005),.011,dark]);
    sticks.push([xyz(u,d,y+r),xyz(u,d,y+r+.086),.025,dark]);
  }
  function pier(u,d,y,w,h,light=true) {
    block(u-w/2-.07,u+w/2+.07,d-w/2-.07,d+w/2+.07,y-.13,y+.12,stone,y+h+(light ? .661 : .045));
    block(u-w/2,u+w/2,d-w/2,d+w/2,y+.07,y+h,stone);
    block(u-w/2-.075,u+w/2+.075,d-w/2-.075,d+w/2+.075,y+h-.09,y+h+.045,cap);
    if(light){block(u-.115,u+.115,d-.115,d+.115,y+h+.045,y+h+.13,dark);globe(u,d,y+h+.34);}
  }
  function rail(u,d0,d1,h0,h1) {
    const posts=Math.max(1,Math.ceil((d1-d0)/2.15));
    for(let i=0;i<=posts;i++) {
      const t=i/posts,d=d0+(d1-d0)*t,y=h0+(h1-h0)*t;
      const foot=floors.height(...world(u,d))??y;
      sticks.push([xyz(u,d,foot-.055),xyz(u,d,y+.89),.027,'#393d39']);
    }
    sticks.push([xyz(u,d0-.18,h0+.89),xyz(u,d1+.18,h1+.89),.033,'#363a36']);
  }
  function steps(l,r,start,depth,level,rise,count,curved=false) {
    const at=j=>curved?u=>arc(u)+j*depth:start+j*depth;
    for(let j=0;j<count;j++){
      const y=level-rise*j;
      slab(l,r,at(j),at(j+1),y,y,'tread',cap);
      face(l,r,at(j+1),y-rise,y);
    }
  }

  // Original limestone entrance stair runs the width of the projecting tower.
  slab(-10.05,10.05,10.0,11.00,threshold,threshold,'concrete',cap);
  steps(-10.05,10.05,11.00,.455,threshold,.98/6,6);
  slab(-10.05,10.05,13.73,16.62,upper,upper,paveKey,'#ffffff');
  slab(-width,width,16.62,arc,upper,upper-.04,paveKey,'#ffffff');
  const rim=upper-.04,low=rim-.45;
  steps(-width,width,0,.34,rim,.15,3,true);
  slab(-width,width,u=>arc(u)+1.02,u=>arc(u)+2.21,low,low-.025,paveKey,'#ffffff');
  // Two paths arrive at the back corners of the central opening. The lower
  // apron bends into them beside the planted banks, matching the stair tops.
  const joinY=low-.025;
  const landingY=survey(352.22,-423.94)+.12,lowerRise=(joinY-landingY)/4;
  for(let k=0;k<4;k++){
    const at=u=>arc(u)+2.21;
    const a=u=>at(u)+(33.45-at(u))*k/4,b=u=>at(u)+(33.45-at(u))*(k+1)/4;
    const y=joinY-k*lowerRise;
    slab(-7.15,7.15,a,b,y,y,'tread',cap);
    face(-7.15,7.15,b,y-lowerRise,y);
  }

  slab(-7.15,7.15,33.45,34.26,landingY,(u,d)=>natural(u,d)+.12,'concrete',cap);
  // The apron is set into the bank. Its exposed stone edge closes the grade
  // change at the curve and alongside the opening for the lower flight.
  function skirt(a,b,topA,topB) {
    const y0=Math.min(topA-.75,natural(...a)-.32),y1=Math.min(topB-.75,natural(...b)-.32);
    batch.quad('structure',xyz(...a,topA),xyz(...b,topB),xyz(...b,y1),xyz(...a,y0),stone);
  }
  for(const sign of [-1,1]){
    for(let j=0;j<12;j++){
      const u=sign*(7.15+(width-7.15)*j/12),v=sign*(7.15+(width-7.15)*(j+1)/12);
      skirt([u,arc(u)+2.21],[v,arc(v)+2.21],joinY,joinY);
    }
    const edge=sign*7.15,start=arc(edge)+2.21;
    for(let j=0;j<4;j++)skirt([edge,start+(33.45-start)*j/4],[edge,start+(33.45-start)*(j+1)/4],joinY-j*lowerRise,joinY-j*lowerRise);
    skirt([edge,33.45],[edge,34.26],landingY,natural(edge,34.26)+.12);
    for(let j=0;j<6;j++)skirt([sign*10.05,11+j*.455],[sign*10.05,11+(j+1)*.455],threshold-.98*j/6,threshold-.98*j/6);
    skirt([sign*10.05,13.73],[sign*10.05,16.62],upper,upper);
    const u=sign*width;
    skirt([u,20.15],[u,arc(u)],upper,rim);
    for(let j=0;j<3;j++)skirt([u,arc(u)+j*.34],[u,arc(u)+(j+1)*.34],rim-.15*j,rim-.15*j);
    skirt([u,arc(u)+1.02],[u,arc(u)+2.21],low,joinY);
  }
  for(const u of [-2.34,2.34])rail(u,11.16,13.62,threshold-.04,upper);
  for(const u of [-6.0,6.0])rail(u,arc(u)+.02,arc(u)+1.06,rim,low);
  for(const u of [-6.65,6.65])rail(u,arc(u)+2.27,33.55,joinY,landingY);

  for(const side of [-1,1]){
    const u=side*10.03,inside=u-side*.20,outside=u+side*.20;
    const l=Math.min(inside,outside),r=Math.max(inside,outside);
    for(let j=0;j<8;j++){
      const d=10.6+j*.44,top=threshold+.58-j*.132;
      block(l,r,d,d+.445,upper-.18,top,stone,top+.07);
      block(l-.055,r+.055,d,d+.445,top,top+.07,cap);
    }
    pier(u,14.05,upper,.68,1.46);
    // Low brick and limestone returns to a globe pier at either curved end.
    const back=arc(side*(width-.4));
    block(side>0?width-.36:-width,side>0?width:-width+.36,20.65,back,upper-.58,upper+.38,brick,upper+.48);
    block(side>0?width-.43:-width-.07,side>0?width+.07:-width+.43,20.65,back,upper+.38,upper+.48,cap);
    pier(side*(width-.18),back,low,.60,1.05);
    // Paths run along both wings between the front lawns and north hillside.
    const from=side<0?-46:width,to=side<0?-width:46;
    function wingY(u,d){
      const edge=clamp((Math.abs(u)-width)/3.8,0,1);
      return (upper-.01)*(1-edge)+(natural(u,d)+.18)*edge;
    }
    slab(from,to,17.25,20.15,wingY,wingY,'concrete','#c6bfb1');
    for(let n=0;n<9;n++){
      const a=width+.14+n*3.28;
      const x=side*(a+1.55),d=20.03,y=wingY(x,d);
      const lo=Math.min(side*a,side*(a+3.1)),hi=Math.max(side*a,side*(a+3.1));
      block(lo,hi,d-.12,d+.12,y-.18,y+.19,stone,y+.79);
      block(lo-.05,hi+.05,d-.16,d+.16,y+.68,y+.79,cap);
      for(let j=0;j<7;j++){
        const s=lo+.26+.43*j;
        block(s-.10,s+.10,d-.088,d+.088,y+.16,y+.25,stone);
        block(s-.068,s+.068,d-.068,d+.068,y+.25,y+.59,stone);
        block(s-.088,s+.088,d-.085,d+.085,y+.59,y+.70,stone);
      }
      pier(side*a,d,y,.38,.76,false);
    }
  }
  // The senior class of 1921 gave the T-shaped marble bench on the plaza.
  for(const u of [-.55,.55])block(u-.1,u+.1,21.35,21.76,upper-.03,upper+.36,stone);
  block(-1.0,1.0,21.25,21.86,upper+.35,upper+.47,cap,upper+.47);
  block(-.11,.11,20.3,20.55,upper-.03,upper+.36,stone);
  block(-.26,.26,20.10,21.25,upper+.35,upper+.47,cap,upper+.47);

  // Clipped evergreen foundation planting on either side of the stair, and
  // at the ends of the globe wall, framed by the open grassy hill.
  const greens=['#4a6437','#526a3e','#637644','#475e36'];
  for(const side of [-1,1])for(const [count,u0,d0,step,dd,h] of [[6,12.2,12.3,1.45,-.55,.67],[6,29.2,8.3,-1.35,-.08,.58],[5,7.9,32.1,1.2,-.64,.47]]){
    for(let j=0;j<count;j++){
      const [x,z]=world(side*(u0+j*step),d0+j*dd);
      shrubs.push({x,z,y:survey(x,z)+h*.55,w:h*(1.13+(j%3)*.065),h:h*.72,d:h*.91,color:greens[(j+(side+1))%4],rotation:j*2.39});
    }
  }
  for(const side of [-1,1])for(let i=0;i<12;i++){
    const u=side*(7.88+i*.49),d=31.45-i*.39+.29*Math.sin(i*2.42);
    const [x,z]=world(u,d),h=.18+.07*Math.cos(i*2.33);
    shrubs.push({x,z,y:survey(x,z)+h*.5,w:.37+.07*Math.sin(i*1.1),h,d:.32,rotation:i*2.36,color:greens[(i+1)%4]});
  }
  // The surveyed lower stair is cut into the five-metre bare-earth grid. Meet
  // the final terrain mesh, closing the top of both shoulders continuously
  // with the lip of the plaza and keeping the whole lower flight unobstructed.
  function finishBanks(target,finalTerrain) {
    const rows=8,columns=22;
    for(const side of [-1,1]){
      const grid=[];
      for(let j=0;j<=rows;j++){
        const t=j/rows,row=[];
        for(let i=0;i<=columns;i++){
          const f=i/columns;
          // Taper to the actual path intersection; the stair extends to ±7.15.
          const absU=7.15+f*(width-7.15)+t*(.32+1.48*f);
          const u=side*absU;
          const back=arc(side*(7.15+f*(width-7.15)))+2.21;
          const d=back+t*(2.65+.75*f),[x,z]=world(u,d);
          const outsideU=side*(7.15+f*(width-7.15)+.32+1.48*f);
          const outside=finalTerrain(...world(outsideU,back+2.65+.75*f));
          const y=Math.max(finalTerrain(x,z)+.008,(joinY-.115)*(1-t)+(outside+.007)*t);
          row.push([x,y,z]);
        }grid.push(row);
      }
      for(let j=1;j<=rows;j++)for(let i=1;i<=columns;i++){
        const q=[grid[j-1][i-1],grid[j][i-1],grid[j][i],grid[j-1][i]];
        if(side<0)q.reverse();
        target.quad('mulch',...q,'#665342');
        banks.add(q[0],q[1],q[2]);banks.add(q[0],q[2],q[3]);
      }
      // Close the oblique shoulder at the lower stair. This narrow face runs
      // down from the planted fill to the real slope beside the lowest tread.
      const edgePoints=grid.map(row=>row[0]);
      for(let i=1;i<edgePoints.length;i++){
        const a=edgePoints[i-1],b=edgePoints[i];
        target.quad('structure',a,b,[b[0],finalTerrain(b[0],b[2])-.04,b[2]],
          [a[0],finalTerrain(a[0],a[2])-.04,a[2]],stone);
      }
    }
  }
  const groundShrubs=height=>shrubs.map(p=>({...p,y:Math.max(height(p.x,p.z),banks.height(p.x,p.z)??-Infinity)+p.h*.62}));
  const nearby=(x,z)=>x>=304&&x<=413&&z>=-441&&z<=-361;
  const pavedFloor=(x,z)=>nearby(x,z)?floors.height(x,z):undefined;
  const surfaceHeight=(x,z)=>pavedFloor(x,z)??(nearby(x,z)?banks.height(x,z):undefined);
  return {surfaceHeight,groundShrubs,finishBanks,materials:{'ayres-plaza':plazaBrick(THREE)},
    terrainCeiling:(x,z)=>(pavedFloor(x,z)??Infinity)-.115,
    pavedAt:(x,z)=>pavedFloor(x,z)!==undefined,
    blocked:(x,z,feet=-Infinity)=>{
      if(!nearby(x,z))return false;
      const [u,d]=local(x,z);return obstacles.some(([l,r,b,f,top])=>feet<top&&u>=l&&u<=r&&d>=b&&d<=f);
    }};
}
