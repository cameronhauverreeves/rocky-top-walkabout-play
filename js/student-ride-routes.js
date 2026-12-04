// Distances in metres along individual surveyed campus walks and cycleways.
// Opposite ends are stops where the rider puts a foot down to turn around.
import {campusWays} from './campus-ways.js';
import {along,makePath} from './campus-surfaces.js';
import {libraryCycleRoute} from './campus-activity.js';

const lines=[
  // ID, kind, place, mapped way, first and last station, initial time into trip.
  ['hill','scooter','Ayres lawn','w681634780',7,96,5.7],
  ['ayres','bike','Ayres entrance walk','w268824113',57,125,12],
  ['union','scooter','Student Union','w1353246904',12,90,10],
  ['cumberland','bike','Cumberland entrance','w1353248209',68,149,9],
  ['hper','bike','HPER cycleway','w1474042886',120,276,19],
  ['andy-holt','scooter','Andy Holt cycleway','w1474042886',4,137,2],
  ['brown','scooter','Brown Hall','w686926246',18,127,25],
  ['music','bike','Natalie L. Haslam Music Center','w686936671',63,154,8],
  ['robinson','scooter','Robinson courtyard','w962532628',3,59,7],
  ['trecs','scooter','TRECS','w962900070',34,141,20],
  ['stadium','scooter','Neyland Stadium','w1352327541',231,325,10],
  ['arena','bike','Food City Center','w686926289',53,135,12],
  ['torch','scooter','Circle Park','w686926287',5,91,8],
  ['river','bike','Neyland Greenway','w947417771',7,139,11],
  ['dougherty','scooter','Dougherty Engineering','w666187111',342,431,13],
  ['law','scooter','Law Center','w1353249317',32,147,15],
  ['creek','bike','Third Creek Greenway','w244055820',187,300,26],
  ['dogwood','scooter','Dogwood Hall','w962532636',6,103,18],
  ['clement','bike','Clement Hall','w963559043',4,98,13],
  ['agriculture','scooter','Agriculture campus','w1353510885',157,273,9],
  ['fraternity','bike','Fraternity Park','w963611597',4,84,8],
  ['art','scooter','Art and Architecture','w468561319',7,79,22],
  ['commons','scooter','Presidential Court','w686926247',42,137,14],
];

const wayById=new Map(campusWays.map(w=>[w.id,w]));
function ride(id,kind,label,route) {
  const [[x,z],[bx,bz]]=route.points;
  return {id:'student-'+id,kind,label,district:'campus',x,z,yaw:Math.atan2(x-bx,z-bz),route};
}
export const studentRideSites=lines.map(([id,kind,label,wayId,from,to,offset],index)=>{
  const path=makePath(wayById.get(wayId));
  const stations=[from,...path.segments.map(s=>s.start).filter(at=>at>from+.05 && at<to-.05),to];
  const points=stations.map(at=>{
    const p=along(path,at);
    return [p.x,p.z];
  });
  return ride(id,kind,label,{points,name:label,speed:2.35+(index%4)*.22,offset,waits:{0:1.8,[points.length-1]:2.8}});
});
studentRideSites.push(ride('hodges','bike','Hodges Library',libraryCycleRoute()));
