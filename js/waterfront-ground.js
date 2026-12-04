// Shoulder, trail and bank widths traced in transverse sections of the 2025
// USDA NAIP image, from Thompson-Boling Arena to the eastern waterfront.
// The road center follows the two mapped directions where it is divided.
import { ways, waters } from './geography.js';
import { sidewalkAreas } from './hardscape-survey.js';
import { boundsOf, inPolygon } from './campus-surfaces.js';

const drive=ways.filter(w=>w.name==='Neyland Drive' && ['primary','trunk'].includes(w.type));
const trails=sidewalkAreas.filter(a=>[31463,31464,31465,31466].includes(a.id)).map(a=>({...a,...boundsOf(a.ring)}));
export function isWaterfrontTrail(x,z){
  return x>448 && x<701 && z> -192 && z<489 &&
    trails.some(p=>x>=p.minX&&x<=p.maxX&&z>=p.minZ&&z<=p.maxZ&&inPolygon(x,z,p));
}

// [north-south station, landward asphalt edge, waterside asphalt edge,
// landward verge extent]. Offsets from the road center are east/west metres.
const widths=[
  [-330,-12.8,14.2,-17.1],[-305,-12.3,14.4,-17.6],[-280,-12.5,14.7,-19.4],
  [-258,-12.2,14.0,-18.4],[-246,-13.2,14.4,-17.4],[-226,-12.5,14.7,-20.0],
  [-190,-12.5,13.1,-18.5],[-171,-11.4,13.3,-16.1],[-150,-12.1,13.3,-20.7],
  [-125,-12.4,13.8,-20.0],[-99,-12.0,12.2,-22.0],[-75,-10.7,12.2,-22.1],
  [-55,-10.1,12.2,-23.2],[-31,-8.8,12.1,-21.0],[-9,-8.4,11.6,-20.1],
  [13,-8.4,11.3,-20.3],[22,-8.8,10.7,-22.5],[35,-9.3,11.3,-23.5],
  [44,-8.8,11.0,-22.3],[57,-7.9,10.5,-22.4],[78,-8.0,10.8,-19.6],
  [102,-7.8,10.9,-18.5],[127,-7.7,11.3,-21.0],[149,-7.8,10.8,-22.1],
  [168,-8.0,11.4,-26.4],[193,-8.7,11.1,-28.1],[218,-8.1,11.5,-23.9],
  [238,-8.4,11.9,-24.8],[265,-9.0,11.6,-25.0],[289,-10.4,12.0,-23.0],
  [315,-11.2,12.4,-27.1],[345,-12.2,13.5,-24.6],[376,-12.4,13.7,-28.2],
  [403,-13.6,14.0,-30.2],[428,-13.5,14.4,-30.2],[454,-13.0,14.2,-30.0],
  [476,-13.8,14.6,-30.2],[492,-16.5,14.9,-31.6],[507,-17.4,13.0,-26.5],
  [525,-14.7,14.3,-22.7],[548,-13.6,13.6,-21.8],[582,-13.5,13.3,-21.9],[624,-13.9,13.8,-22.3]
];
function intersections(features,z){
  const out=[];
  for(const w of features){
    const ring=w.points||w.ring;
    for(let i=0;i<(w.points?ring.length-1:ring.length);i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      if(z<Math.min(a[1],b[1]) || z>=Math.max(a[1],b[1]))continue;
      out.push(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));
    }
  }
  return out;
}
const river=waters.filter(a=>a.name==='Tennessee River');
const keys=new Set(widths.map(a=>a[0]));
for(const road of drive)for(const [,z] of road.points)if(z> -330&&z<624)keys.add(z);
for(const area of trails)for(const [,z] of area.ring)if(z> -330&&z<624)keys.add(z);
for(let z=-330;z<624;z+=3)keys.add(z);
for(const z of [-275,-224,-189,-117,-102,258,286,320,400,430,449,450,486,509,550])keys.add(z);
function sample(z){
  const i=Math.max(1,widths.findIndex(a=>a[0]>=z));
  const a=widths[i-1],b=widths[i],f=(z-a[0])/(b[0]-a[0]),offset=k=>a[k]+f*(b[k]-a[k]);
  const xs=intersections(drive,z),center=(Math.min(...xs)+Math.max(...xs))/2;
  const left=center+offset(1),right=center+offset(2);
  // The first river edge lies beyond the roadside bank and any boat landing.
  const shore=intersections(river,z).filter(x=>x>=right-2);
  const waterEdge=Math.min(...shore,right+38);
  return {z,center,left,right,verge:center+offset(3),shore:Math.max(right+.2,waterEdge)};
}
const crossSections=[...keys].sort((a,b)=>a-b).map(sample);
function strip(points,left,right){
  return [...points.map(s=>[left(s),s.z]), ...points.slice().reverse().map(s=>[right(s),s.z])];
}
function subset(start,end){return crossSections.filter(s=>s.z>=start&&s.z<=end);}
const baseAreas=[],finishes=[];
for(const [start,end] of [[-330,-224],[-189,624]]){
  // Second Creek's outlet and the grade-separated creek greenway pass under
  // the road at the break. Their surveyed bridge decks remain visible there.
  const section=subset(start,end);
  baseAreas.push({type:'grass',base:true,ring:strip(section,s=>s.verge,s=>s.right+1.2)});
  finishes.push({type:'asphalt',ring:strip(section,s=>s.left,s=>s.right)});
}
for(const [a,b,type] of [[-330,-275,'wood'],[-189,-117,'concrete'],[-102,486,'wood'],[509,624,'wood']]){
  // The landing between the bridges is paved. Overhanging bank canopy on the
  // long, narrow stretch downstream borders the actual mapped high-water line.
  const section=subset(a,b);
  baseAreas.push({type,base:true,ring:strip(section,s=>s.right-.25,s=>s.shore)});
}

const medianStations=[[258,0],[286,.55],[320,1.6],[346,2.8],[376,3.7],[403,3.8],[428,3.6],[449,2.5],[471,.2],[476,0]];
const median=subset(258,476);
function medianWidth(z){
  const i=Math.max(1,medianStations.findIndex(a=>a[0]>=z)),a=medianStations[i-1],b=medianStations[i];
  return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0]);
}
finishes.push({type:'grass',ring:strip(median,s=>s.center-medianWidth(s.z),s=>s.center+medianWidth(s.z))});
for(const a of trails)finishes.push({type:'asphalt',ring:a.ring,holes:a.holes||[]});
export const waterfrontCover=[...baseAreas,...finishes];

export function addWaterfrontEdges(batch,height){
  function quad(points,color,key,offset){
    const v=points.map(([x,z])=>[x,height(x,z)+offset,z]);
    batch.quad(key,...v,color,points.map(([x,z])=>[x/2.8,z/2.8]));
  }
  // The trail sits above the base terrain. Grade its adjoining sward to the
  // sidewalk's real lip, so skimming views cannot see through to the raster.
  function turfEdge(a,b,side){
    const ends=[];
    for(const s of [a,b]){
      const xs=intersections(trails,s.z);
      if(xs.length!==2 || xs[1]===xs[0])return;
      const x=side<0?Math.min(...xs):Math.max(...xs);
      const room=side<0?x-s.verge:s.left-x;
      if(room<.40)return;
      const width=Math.min(2.4,room-.10);
      const near=x-side*.035,middle=x+side*.35,far=x+side*width;
      ends.push([[near,height(near,s.z)+.16,s.z],
        [middle,height(middle,s.z)+.065,s.z],[far,height(far,s.z)+.013,s.z]]);
    }
    for(let j=0;j<2;j++)batch.quad('lawn',ends[0][j],ends[1][j],ends[1][j+1],ends[0][j+1],'#748752');
  }
  for(let i=1;i<crossSections.length;i++){
    const a=crossSections[i-1],b=crossSections[i],mid=(a.z+b.z)/2;
    if((mid> -224&&mid< -189)||b.z-a.z<.025)continue;
    if((mid> -116&&mid<148)||(mid>179&&mid<470)){
      turfEdge(a,b,-1);turfEdge(a,b,1);
    }
    for(const side of [-1,1]){
      const edge=s=>side===-1?s.left:s.right;
      const p=(s,inset)=>[edge(s)-side*inset,s.z];
      // A terrain-following paved shoulder gives the edge a physical silhouette
      // as the camera drops to eye level, including under the bank's tree shade.
      quad([p(a,-.04),p(b,-.04),p(b,2.55),p(a,2.55)],'#686967','asphalt',.057);
      const crossing=side===-1&&((mid> -279&&mid< -241)||(mid> -161&&mid< -126)||(mid>152&&mid<177)||(mid>475&&mid<521));
      if(!crossing)quad([p(a,.32),p(b,.32),p(b,.426),p(a,.426)],'#d8d4c7','mark',.080);
    }
  }
}
