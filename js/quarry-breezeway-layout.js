// u runs across the frontage, v runs from the arches into the building.
// The same landings, tread heights and wall openings drive rendering and walking.
import {groundAt, quarryRoads} from './quarry-layout.js';

const apronLength=2.8;
const margin=.13;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const within=(t,a,b)=>t>=a && t<=b;

function driveDistance(point) {
  let best=Infinity;
  for(const road of quarryRoads) for(let i=1;i<road.points.length;i++){
    const [x,z]=road.points[i-1],end=road.points[i],dx=end[0]-x,dz=end[1]-z;
    const t=clamp(((point[0]-x)*dx+(point[1]-z)*dz)/(dx*dx+dz*dz||1),0,1);
    best=Math.min(best,Math.hypot(point[0]-x-dx*t,point[1]-z-dz*t));
  }
  return best;
}

function selectFront(faces){
  const longest=Math.max(...faces.map(f=>f.len));
  // On rectangular blocks use the long side facing the closer street. On the
  // recessed footprint the long continuous face is opposite the shared court.
  return faces.filter(f=>f.len>=longest*.90)
    .sort((a,b)=>driveDistance(a.flat(a.len/2,0,6))-driveDistance(b.flat(b.len/2,0,6)))[0];
}

export function makeBreezeway(building,faces,base,level){
  if(building.kind!=='apartment')return;
  const front=selectFront(faces);
  const width=Math.min(14.4,front.len*.43),galleryDepth=2.8;
  const aisle={left:-width*.25+.20,right:-.19};
  const aisleU=(aisle.left+aisle.right)*.5;
  const frontEdges=faces.map(face=>({face,
    a:front.local(...face.flat(0,0)),b:front.local(...face.flat(face.len,0))}));
  // Find where the passage meets the opposite exterior wall, including the
  // deep setbacks on the backs of the six large apartment wings.
  function exitHit(u){
    let depth=Infinity,edge;
    for(const e of frontEdges){
      const du=e.b[0]-e.a[0];if(Math.abs(du)<.0001)continue;
      const t=(u-e.a[0])/du;
      if(!within(t,-.00001,1.00001))continue;
      const v=-(e.a[1]+t*(e.b[1]-e.a[1]));
      if(v>1&&v<depth){depth=v;edge=e;}
    }
    return {depth,edge};
  }
  let c=front.len/2;
  for(const offset of [0,-.5,.5,-1,1,-1.5,1.5,-2,2,-2.5,2.5]){
    const mid=front.len/2+offset,e=exitHit(mid+aisleU).edge;
    if(e&&exitHit(mid+aisle.left-.05).edge===e&&exitHit(mid+aisle.right+.05).edge===e){c=mid;break;}
  }
  const back=exitHit(c+aisleU).edge.face;
  const world=(u,v)=>front.flat(c+u,0,-v);
  const local=(x,z)=>{const [s,d]=front.local(x,z);return [s-c,-d];};
  const rearDepth=u=>exitHit(c+u).depth;
  const depth=rearDepth(aisleU);
  const backCut=[aisle.left,aisle.right].map(u=>back.local(...world(u,rearDepth(u)))[0]).sort((a,b)=>a-b);
  const cuts=[
    {face:front,left:c-width/2,right:c+width/2,groundOnly:false},
    {face:back,left:backCut[0],right:backCut[1],groundOnly:true},
  ];

  const flightWidth=1.42,flightGap=.12;
  const aLeft=width*.125-flightWidth/2,bLeft=aLeft+flightWidth+flightGap;
  const corridorLeft=aisle.left,corridorRight=bLeft+flightWidth+.16;
  const halfTreads=Math.max(8,Math.ceil(level/(2*.18)));
  const stairTop=galleryDepth+halfTreads*.29,wellEnd=stairTop+1.58;
  const floorsTop=base+3*level;
  // Clear the bare-earth mesh under every landing and under the through path.
  // Both exterior walks then grade back to their own hillside elevation.
  for(let u=-width/2;u<width/2+.01;u+=.65)for(let v=0;v<galleryDepth+.2;v+=.6)
    base=Math.max(base,groundAt(...world(u,v))+.095);
  for(let u=corridorLeft;u<corridorRight+.01;u+=.55){
    const finish=u<=aisle.right?rearDepth(u):wellEnd;
    for(let v=galleryDepth;v<=finish+.26;v+=.55)base=Math.max(base,groundAt(...world(u,v))+.095);
  }
  level=(floorsTop-base)/3;
  const zero=()=>0;
  const aprons=[
    {left:aisle.left,right:aisle.right,near:()=>-apronLength,far:zero},
    {left:aisle.left,right:aisle.right,near:rearDepth,far:u=>rearDepth(u)+apronLength},
  ];
  // The frontage crosses a hillside. Give each open arch its own connection
  // to the ground; the broad paved walk already serves the through bay.
  const frontSteps=[];
  for(const bay of [0,2,3]){
    const center=width*((bay+.5)/4-.5);
    let count=1;
    for(let i=0;i<3;i++)
      count=Math.max(1,Math.ceil((base-groundAt(...world(center,-count*.32)))/.17));
    const length=count*.32;
    const rise=Math.max(0,(base-groundAt(...world(center,-length)))/count);
    frontSteps.push({left:center-width/8+.23,right:center+width/8-.23,count,length,rise});
  }
  function groundY(u,v){
    // Most floor samples hit the front gallery or center stair before they need
    // the back edge, which can have a different depth at either jamb.
    const rear=v>wellEnd?rearDepth(u):depth;
    const distance=v<0?-v:Math.max(0,v-rear);
    if(!distance)return base;
    const toe=v<0?-apronLength:rear+apronLength;
    const exterior=groundAt(...world(u,toe));
    return base+clamp(distance/apronLength,0,1)*(exterior-base);
  }
  const decks=[],flights=[],rails=[];
  const rearSoffit=base+Math.min(2.65,level-.22);
  const postCenters=Array.from({length:5},(_,i)=>width*(i/4-.5));
  for(let story=0;story<2;story++){
    const low=base+story*level,mid=low+.5*level,high=low+level;
    flights.push({left:aLeft,right:aLeft+flightWidth,start:galleryDepth,end:stairTop,low,high:mid,count:halfTreads});
    flights.push({left:bLeft,right:bLeft+flightWidth,start:stairTop,end:galleryDepth,low:mid,high,count:halfTreads});
    decks.push({left:aLeft,right:bLeft+flightWidth,near:stairTop,far:wellEnd,y:mid,floor:story+.5});
    decks.push({left:-width/2,right:width/2,near:0,far:galleryDepth,y:high,floor:story+1});
    const outer=bLeft+flightWidth;
    // Guard the back edge of the upper gallery where it overlooks the
    // ground-floor through lane. The last floor has only a down flight.
    rails.push({u0:corridorLeft,v0:galleryDepth-.03,u1:story===0?aLeft:bLeft,v1:galleryDepth-.03,y:high},
      {u0:aLeft,v0:stairTop,u1:aLeft,v1:wellEnd,y:mid},
      {u0:outer,v0:stairTop,u1:outer,v1:wellEnd,y:mid},
      {u0:aLeft,v0:wellEnd,u1:outer,v1:wellEnd,y:mid});
  }
  const inAisle=u=>within(u,aisle.left+margin,aisle.right-margin);
  function treadY(f,v){
    const t=clamp((v-f.start)/(f.end-f.start),0,1);
    return f.low+Math.ceil(t*f.count-1e-7)/f.count*(f.high-f.low);
  }

  function sample(x,z,previousY,onlyBelow=false){
    const [u,v]=local(x,z);
    if(Math.abs(u)>width/2 || v < -apronLength || v>depth+apronLength+2)return;
    const aisleHere=inAisle(u);
    const porchStep=v<0 && frontSteps.find(s=>within(u,s.left,s.right)&&v>=-s.length);
    if(v<0 && !aisleHere && !porchStep)return;
    if(v>wellEnd && (!aisleHere || v>rearDepth(u)+apronLength))return;
    const inFront=within(v,-.001,galleryDepth+.004) && Math.abs(u)<width/2-margin;
    const inWell=within(v,galleryDepth-.004,wellEnd-.08)&&within(u,corridorLeft+margin,corridorRight-margin);
    const outside=v<0 || (v>wellEnd && v>=rearDepth(u));
    if(!outside&&!inFront&&!inWell&&!aisleHere)return;
    const target=Number.isFinite(previousY)?previousY:groundY(u,v);
    let floor,ceiling,type,best=Infinity,clearAir=false;
    function offer(y,cap,surfaceType='paved'){
      if(onlyBelow&&y>target)return;
      if(y<=target&&(cap===undefined||target+1.70<=cap))clearAir=true;
      const distance=Math.abs(y-target);
      if(distance<best){floor=y;ceiling=cap;type=surfaceType;best=distance;}
    }
    const nearFrontPillar=v<.34&&v>-.32&&postCenters.some(post=>Math.abs(u-post)<.225+margin);
    if(!nearFrontPillar){
      const besideStairs=inWell && u>=corridorLeft+margin && u<aLeft-.14 && v<wellEnd-margin;
      // The return flight rises above head height at its gallery end. The
      // concrete beneath that part of the stair is accessible from the side.
      const overhead=flights[1];
      const belowReturn=inWell && within(v,galleryDepth,stairTop) &&
        within(u,overhead.left+.09,overhead.right-.09) && treadY(overhead,v)-base>2;
      if(outside||inFront||aisleHere||besideStairs||belowReturn){
        let cap=outside?undefined:v>wellEnd?rearSoffit:inFront?base+level-.17:floorsTop+.13;
        if(v>=-.135 && v<=.245){
          const bay=width/4,index=clamp(Math.floor((u+width/2)/bay),0,3);
          const offset=u-(-width/2+(index+.5)*bay);
          const arch=Math.sqrt(Math.max(0,1-(offset/(bay/2-.222))**2));
          cap=base+level*(.715+.138*arch);
        }
        const ground=porchStep ? base-Math.floor(-v/.32)*porchStep.rise : groundY(u,v);
        offer(ground,belowReturn?treadY(overhead,v)-.12:cap,porchStep?'steps':'paved');
      }
      if(inFront && v>=.25){
        offer(base+level,base+level*2-.17);
        offer(base+2*level,base+level*3-.09);
      }
    }
    if(inWell){
      for(const f of flights){
        if(!within(u,f.left+.085,f.right-.085) || !within(v,galleryDepth-.003,stairTop+.003))continue;
        const y=treadY(f,v);
        offer(y,Math.min(floorsTop-.07,y+level-.17),'steps');
      }
      if(v>=stairTop-.003 && v<wellEnd-margin && within(u,aLeft+margin,bLeft+flightWidth-margin)){
        for(let i=0;i<2;i++)offer(base+(i+.5)*level,i===0?base+1.5*level-.17:floorsTop-.07);
      }
    }
    return {floor,ceiling,type,blocked:!clearAir&&(!Number.isFinite(floor)||Math.abs(floor-target)>.38)};
  }

  const normalize=(a,b)=>{const dx=a[0]-b[0],dz=a[1]-b[1],len=Math.hypot(dx,dz);return [dx/len,dz/len];};
  const approaches=[[-apronLength,-apronLength+1],[depth+apronLength,depth+apronLength-1]].map(([toe,inside])=>{
    const [x,z]=world(aisleU,toe),[dx,dz]=normalize([x,z],world(aisleU,inside));
    return {x,z,dx,dz,width:aisle.right-aisle.left};
  });
  const stepApproaches=frontSteps.map(s=>{
    const [x,z]=world((s.left+s.right)/2,-s.length);
    return {x,z,dx:approaches[0].dx,dz:approaches[0].dz,width:s.right-s.left,steps:true};
  });
  // Building 1 has a clear bay in the parking court from which all three
  // galleries fit in the walking camera. The direct line stays on its apron.
  const fullFrontage=building.number===1;
  const entry=world(aisleU,-apronLength-(fullFrontage?6.6:3.1)),look=world(aisleU,galleryDepth);
  const arrival={x:entry[0],z:entry[1],lookX:look[0],lookZ:look[1],pitch:fullFrontage?.29:.09};
  const aMid=aLeft+flightWidth/2,bMid=bLeft+flightWidth/2,frontTurn=galleryDepth-1.05,rearTurn=stairTop+.72;
  const climb=[[aisleU,-apronLength-.4],[aisleU,frontTurn],[aMid,frontTurn]];
  for(let i=0;i<2;i++){
    climb.push([aMid,rearTurn],[bMid,rearTurn],[bMid,frontTurn]);
    if(!i)climb.push([aMid,frontTurn]);
  }
  const route={
    through:[world(aisleU,-apronLength-.4),world(aisleU,depth+apronLength+.4)],
    climb:climb.map(([u,v])=>world(u,v)),
    gallery:[world(bMid,frontTurn),world(-width*.34,frontTurn),world(-width*.34,.52)],
  };
  return {building,front,back,width,c,depth,base,level,world,local,rearDepth,groundY,cuts,aprons,apronLength,
    galleryDepth,aisle,corridorLeft,corridorRight,wellEnd,rearSoffit,decks,flights,rails,route,arrival,approaches,frontSteps,
    stepApproaches,blocks(x,z,previousY){return sample(x,z,previousY)?.blocked;},
    surface(x,z,previousY,onlyBelow){return sample(x,z,previousY,onlyBelow)?.floor;},
    ceiling(x,z,previousY){return sample(x,z,previousY)?.ceiling;},
    walkSurface(x,z,previousY){return sample(x,z,previousY)?.type;}};
}
