import {along,inPolygon} from './campus-surfaces.js';
import {hperLocal} from './hper.js';
import {walkPlan} from './hper-walk-survey.js';

// Crown centers on the KGIS aerial, measured along and normal to the bikeway.
// Trees beside the gym occupy the turf between the sidewalk and the car lane.
// Opposite, the smaller trees share continuous low planting beds.
export function plantAndyHolt(network, terrain, addTree, shrubs) {
  const track=network.paths.find(path=>path.id==='w1474042886');
  function location(station,offset) {
    const p=along(track,station);
    return [p.x+offset*p.nx,p.z+offset*p.nz];
  }
  const gymSide=[[12,7.4,7.1],[19.5,7.2,5.4],[27.4,7.6,7.1],[46,7.4,7.4],
    [55.3,7.6,8],[65,7.1,5.9],[82.4,7,6.5],[92,6.9,5.1],[101.3,7.4,7.2],
    [110.7,7.3,6.7],[118.4,7.4,7.6],[128,7.2,6.8],[137.5,7.1,7.2],
    [155.6,6.85,7.8],[165.7,7.1,7.4],[188.4,7.1,7.2],[197.5,7.15,6.4],
    [220.6,6.5,6.4],[239.45,6.95,6.2],[247,7.35,7],[256.1,7.15,6.8],
    [265.2,7.1,6.1],[274.3,7.2,5.5]];
  const opposite=[[21,-3.65,5.6],[31,-4.3,4.7],[61,-2.55,6.8],[80,-3.8,5],
    [89,-5.2,5.5],[96.75,-6.05,6.4],[127.6,-4.1,5.9],[147.3,-2.6,7.6],
    [150.3,-11.8,9.9],[169,-5.4,7.2],[183.2,-6.3,6.4],[191,-5.3,5.4],
    [202.5,-3.8,4.8],[259.7,-4.0,5.7],[273.2,-3.7,5.1]];
  for(const [s,t,h] of [...gymSide,...opposite]){
    const [x,z]=location(s,t);
    if(walkPlan.concrete.some(b=>inPolygon(...hperLocal(x,z),b)))continue;
    addTree([x,z,h,h*.32,s%3<1?'upright':'young']);
  }
  // Taller specimens and clipped foundation shrubs along the HPER brick wall.
  for(const [s,t,h,r] of [[178,16.45,8.4,3.65],[208,21.4,10.1,4.1],[213.1,15.8,8.6,3.3],
    [220.8,16.3,7.9,2.8],[247.5,17.7,5.6,2.3],[259,15.7,6.1,2.1]]){
    const [x,z]=location(s,t);addTree([x,z,h,r,'spreading']);
  }
  function border(start,end,from,to,spacing) {
    const greens=['#536c46','#647a47','#617748','#798547','#54724c'];
    for(let i=0,s=start;s<end;s+=spacing,i++){
      const offset=from+(to-from)*(s-start)/(end-start)+.21*Math.sin(i*2.4);
      const [x,z]=location(s,offset),r=.56+.14*Math.sin(i*1.72),h=.56+.13*Math.cos(i*2.21);
      if(!walkPlan.mulch.some(b=>inPolygon(...hperLocal(x,z),b)))continue;
      shrubs.push({x,z,y:terrain(x,z)+h*.5,rootOffset:h*.5,w:r*2,d:r*1.60,h,
        rotation:i*2.4,color:greens[i%greens.length]});
    }
  }
  for(const [a,b,t0,t1] of [[13,85,-3.4,-4.1],[98,139,-3.65,-3.8],
    [151,175,-4.65,-5.7],[183.8,209,-5.1,-2.7],[244,274,-2.8,-4.1]]){
    border(a,b,t0,t1,1.26);
  }
  border(153,176,15.9,15.4,1.35);
  border(214.6,227.5,16.9,15.7,1.36);
  border(250,271,16.4,16,1.52);
}
