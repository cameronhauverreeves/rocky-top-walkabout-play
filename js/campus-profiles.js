import { currentProfiles } from './current-grounds.js';
import * as academic from './buildings-academic.js';
import {fortProfiles} from './fort-houses.js';
import {annexProfiles} from './buildings-annexes.js';
import * as student from './buildings-student.js';
import * as neighborhood from './buildings-neighborhood.js';
import { contextProfiles } from './building-context.js';
import { fraternityProfiles } from './fraternity-park.js';
import { buildingApproaches } from './building-approaches.js';

export {academic,student,neighborhood};
export const exteriorProfiles={...contextProfiles};
for(const catalog of [fortProfiles,academic.academicProfiles,annexProfiles,student.studentProfiles,neighborhood.neighborhoodProfiles,fraternityProfiles,currentProfiles]){
  for(const [id,profile] of Object.entries(catalog))exteriorProfiles[id]={...exteriorProfiles[id],...profile};
}
// One skybridge uses OSM's plural min_levels spelling in the source survey.
export const elevatedLevels=b=>Number(b.tags?.['building:min_level']??b.tags?.['building:min_levels']??(b.id==='w1441540413'?3:0));
export const openAtGrade=b=>exteriorProfiles[b.id]?.retired||elevatedLevels(b)>0||['roof','tarp','bridge'].includes(b.type)||b.tags?.layer==='-1'&&['w1187508622','w1187508625','w1187509570','w1472774766'].includes(b.id);
export const belowGrade=b=>openAtGrade(b)&&b.tags?.layer==='-1';
export function doorLocation(b,profile=exteriorProfiles[b.id]||{}) {
  const primary=profile.entry??buildingApproaches[b.id]?.slice(0,2)??[0,.5];
  let [index,fraction]=Array.isArray(primary)?primary:[primary,.5];
  if(!Number.isInteger(index)||!b.ring[index])index=0;
  fraction=Number.isFinite(fraction)?Math.max(.04,Math.min(.96,fraction)):.5;
  const [ax,az]=b.ring[index],[bx,bz]=b.ring[(index+1)%b.ring.length];
  return {index,fraction,x:ax+(bx-ax)*fraction,z:az+(bz-az)*fraction};
}
export function buildingName(b){const profile=exteriorProfiles[b.id];return profile?.retired?null:profile?.name||b.name;}
