import {hperLocal,hperPoint} from './hper.js';
import {roadOutlines,summittAprons} from './hper-road-survey.js';
import {walkPlan,concreteMesh,crossingMesh,plantedCurbs,trimmedSpans,trimmedWalkMesh} from './hper-walk-survey.js';

const worldRing=ring=>ring.map(([u,v])=>hperPoint(u,v));
export const hperStreetCover=Object.entries(walkPlan).flatMap(([finish,polygons])=>
  polygons.map(area=>({type:finish==='crossing'?'pavers':finish,ring:worldRing(area.ring),holes:(area.holes||[]).map(worldRing)})));

// The gym-side straight walk and the landscaped walk opposite occupy measured
// polygons here. Elsewhere these long OSM ways still use their usual ribbons.
const transverses=new Set(['w686926247','w686926249','w1474042884','w1474042885']);
const innerPaths=new Set(['w962900083','w962900084','w963559062']);
export function hperReplacesWalk(id,x,z,station){
  if(station!==undefined&&trimmedSpans[id]?.some(([start,end])=>station>=start&&station<end))return true;
  if(innerPaths.has(id))return true;
  if(id!=='w686988717'&&id!=='w686926246'&&!transverses.has(id))return false;
  const [u,v]=hperLocal(x,z);
  if(id==='w686988717')return u>=-76.5&&u<=211&&v>=38&&v<=48;
  if(id==='w686926246')return u>=-79&&u<=211&&v>=53&&v<=69;
  return v>=39&&v<=64&&u>=-86&&u<=140;
}

const photographedCrossings=new Set([
  'w686988718','w1256949838','w1353401769','w686988724','w1061545230',
  'w1061545238','w1061545240','w1353401770'
]);
export const hperOwnsCrossing=id=>photographedCrossings.has(id);

export function addHperWalks(batch,network,terrain,pavement,roads){
  function addSurface([vertices,indices],acrossRoad){
    const pos=vertices.map(([u,v])=>{
      const [x,z]=hperPoint(u/100,v/100);
      const level=acrossRoad?(roads.height(x,z)??terrain(x,z)+.11)+.04:terrain(x,z)+.168;
      return [x,level,z];
    });
    for(let i=0;i<indices.length;i+=3){
      const ids=[indices[i],indices[i+1],indices[i+2]],tri=ids.map(id=>pos[id]);
      const scale=acrossRoad?240:310;
      batch.tri(acrossRoad?'pavers':'concrete',...tri,acrossRoad?'#c8bbb0':'#cdc7b8',
        ids.map(id=>[vertices[id][0]/scale,vertices[id][1]/scale]));
      pavement.add(...tri);
    }
  }
  addSurface(concreteMesh,false);
  addSurface(trimmedWalkMesh,false);
  addSurface(crossingMesh,true);

  // Both planted edges meet the pavement at a narrow pale curb. Openings on
  // the survey interrupt the upstand, so the walk across each lane is flush.
  for(const curb of plantedCurbs){
    for(let k=1;k<curb.length;k++){
      const a=hperPoint(...curb[k-1]),b=hperPoint(...curb[k]);
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.01)continue;
      const nx=-dz/len*.078,nz=dx/len*.078,steps=Math.ceil(len/1.5);
      const pt=(t,side,lift)=>{
        const x=a[0]+t*dx+side*nx,z=a[1]+t*dz+side*nz;
        return [x,terrain(x,z)+lift,z];
      };
      for(let j=0;j<steps;j++){
        const t=j/steps,s=(j+1)/steps;
        batch.quad('structure',pt(t,-1,.22),pt(s,-1,.22),pt(s,1,.22),pt(t,1,.22),'#c3c1b4');
        for(const side of [-1,1])batch.quad('structure',pt(t,side,.08),pt(s,side,.08),pt(s,side,.22),pt(t,side,.22),'#a6a496');
      }
    }
  }

  const paths=new Map(network.paths.map(p=>[p.id,p]));
  // Distances are from the first OSM node. The imagery resolves two missing
  // paver crossings at the track, and the three individually striped legs at Andy Holt.
  function frame(id){
    const pts=paths.get(id).points,a=pts[0],b=pts.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    return (d,off,lift)=>{
      const x=a[0]+(d*dx-off*dz)/len,z=a[1]+(d*dz+off*dx)/len;
      return [x,(roads.height(x,z)??terrain(x,z)+.11)+lift,z];
    };
  }
  function band(point,start,end,left,right,key,color){
    const n=Math.max(1,Math.ceil((end-start)/1.05)),lift=key==='mark'?.055:.034;
    for(let i=0;i<n;i++){
      const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;
      const quad=[point(a,left,lift),point(b,left,lift),point(b,right,lift),point(a,right,lift)];
      batch.quad(key,...quad,color,[[a/3,left/3],[b/3,left/3],[b/3,right/3],[a/3,right/3]]);
      if(key==='pavers'){
        pavement.add(quad[0],quad[1],quad[2]);pavement.add(quad[0],quad[2],quad[3]);
      }
    }
  }
  for(const [id,start,end,left,right,count] of [
    ['w1061545238',2.0,9.4,-1.18,1.75,6],
    ['w1061545240',3.1,16.9,-1.30,1.58,12],
    ['w1353401770',-.1,13.9,-1.0,1.38,12]
  ]){
    const pt=frame(id),spacing=(end-start)/count;
    for(let i=0;i<count;i++)band(pt,start+(i+.16)*spacing,start+(i+.67)*spacing,left,right,'mark','#e8e3d3');
  }
  const frontage=frame('w686988724');
  band(frontage,4.4,13.2,-1.70,2.02,'pavers','#aa9581');
  for(const edge of [-1.8,2.04])band(frontage,4.55,13.05,edge,edge+.13,'mark','#e2dfd0');
  const crossing=frame('w1061545230');
  band(crossing,4.2,24.5,-2.6,5.8,'pavers','#b4a794');
}

// The paved parking envelope beside the outdoor courts includes an angled row
// on the fence line and a shared drive that lies outside the tagged lot polygon.
const parkingEnvelope=[
  [[124.2,-34],[176,-34],[176,30.3],[173.5,37.1],[125,37.8]],
  [[184.3,-31.8],[215.2,-31.5],[225,-24.5],[228,-14.5],[226,8],[228,24],[227.5,33.1],[212.3,36.2],[190,33.2],[183,31.7],[183.7,28.2],[188.1,27.8],[188,-24.2]]
];
for(const ring of parkingEnvelope)hperStreetCover.unshift({type:'asphalt',ring:worldRing(ring)});
// Carry the curb-to-curb finish under the draped mesh, including the shoulders
// at the Pat Head Summitt bend where the original road centerline cuts the corner.
hperStreetCover.unshift(...roadOutlines.map(shape=>({...shape,type:'asphalt'})),
  ...summittAprons.map(shape=>({...shape,type:'concrete'})));
export function hperReplacesBay(x,z){
  if(x< -550||x> -309||z<292||z>450)return false;
  const [u,v]=hperLocal(x,z);
  return u>123&&u<231&&v>-36.5&&v<38.2;
}
export function addHperParkingBays(paint){
  const stripe=(u,v,uu,vv)=>{
    const [x,z]=hperPoint(u,v),[xx,zz]=hperPoint(uu,vv);
    paint(x,z,xx,zz,.094,'#d8d5c8');
  };
  function row(from,to,start,end,count,skew=0){
    for(let i=0;i<=count;i++){
      const v=start+(end-start)*i/count;
      stripe(from,v,to,v+skew);
    }
  }
  row(124.5,129.4,-24.8,28.0,16,-2.65);
  row(140.6,145.7,-30.9,26.6,21);
  row(153.0,163.2,-30.9,26.6,21);
  row(168.1,174.1,-30.9,26.6,21);
  for(let u=141;u<171;u+=2.7)stripe(u,32.0,u,36.8);
  row(188.7,193.7,-20.9,24.6,17);
  row(201.8,212.0,-18.2,24.6,16);
  row(220.0,224.5,-21,-9,4,-1.2);
  row(220.0,224.5,-4.1,13.2,6,-2.8);
  for(let v=30.1;v<36.5;v+=.92)stripe(125.4,v,128.3,v-2.1);
}
