import {trafficRoutes,routePose} from './traffic-routes.js';
import {trafficModel} from './traffic-models.js';
import {createBusStop} from './campus-bus-stop.js';
import {vehicleParts} from './vehicle-parts.js';
import {groundHeight} from './elevation.js';
import {campusStreetIds} from './campus-street-survey.js';

const vehicles=[
  ['union','bus',0,7.4,'#df7937'],
  ['union','car',-.027,7.0,'#397477'],['union','car',.13,7.6,'#c5b295'],
  ['union','car',.29,8,'#c16e46'],['union','car',.51,7.7,'#344f64'],['union','car',.76,8,'#8eaa9e'],
  ['athletics','cart',.18,4.6,'#df7937'],['athletics','car',.41,7.3,'#588488'],
  ['athletics','car',.67,7.1,'#d1c4aa'],['athletics','car',.88,7.4,'#925742'],
  ['cumberland','car',.05,9.1,'#d3aa75'],['cumberland','car',.27,8.8,'#527779'],
  ['cumberland','car',.52,9.6,'#a75d42'],['cumberland','car',.74,9.4,'#4a5970'],['cumberland','car',.87,9,'#d8ceac']
];
const tints=['#397477','#c5b295','#c16e46','#344f64','#8eaa9e','#588488','#d1c4aa','#925742','#d3aa75','#527779','#a75d42','#4a5970','#d8ceac','#6f7f5a','#b9875a'];
// Fill the loops in between the authored cars, then put a car about every
// 140 m on each side street. Spacing and speeds are fixed, not random, so the
// streets look the same on every visit.
export const streetSpacing=140;
export function trafficPlan(routes){
  const plan=vehicles.slice();
  for(const circuit of ['union','athletics','cumberland']){
    const cars=vehicles.filter(([c,kind])=>c===circuit&&kind==='car');
    cars.forEach(([,,phase,cruise],i)=>plan.push([circuit,'car',(phase+.5/cars.length)%1,cruise-.3+.15*(i%3),tints[(plan.length*7)%tints.length]]));
  }
  for(const [name,route] of Object.entries(routes)){
    if(!route.street)continue;
    const count=Math.max(1,Math.round(route.length/streetSpacing));
    for(let i=0;i<count;i++)plan.push([name,'car',(i+.37*(name.length%3))/count%1,6.4+.6*((i+name.length)%4),tints[(plan.length*7)%tints.length]]);
  }
  return plan;
}
const ahead=(to,from,route)=>(to-from+route.length)%route.length;
const nearest=(from,route,list)=>list.reduce((min,s)=>Math.min(min,ahead(s,from,route)),Infinity);
export function createCampusTraffic(T,scene,floor,canStand){
  const routes=trafficRoutes({rendered:new Set(campusStreetIds)}),kit=vehicleParts(T),actors=[],visibleTargets=[];
  const stopPose=routePose(routes.union,routes.union.stop);
  const stop=createBusStop(T,scene,kit,stopPose,floor,canStand);
  const root=new T.Group();root.name='Campus street traffic';scene.add(root);
  let now=0,visit=-1,arrivedAt=Infinity;
  for(const [circuit,kind,phase,cruise,tint] of trafficPlan(routes)){
    const route=routes[circuit],model=trafficModel(T,kit,kind,tint);
    model.model.name=kind==='bus'?'Volunteer campus shuttle':kind==='cart'?'Facilities cart with extension ladder':'Campus sedan';
    root.add(model.model);
    const station=circuit==='union'?(route.stop-29+phase*route.length+route.length)%route.length:phase*route.length;
    const pose=routePose(route,station);
    const actor={...model,kind,circuit,route,station,cruise,speed:cruise,yaw:pose.yaw,
      x:pose.x,z:pose.z,y:groundHeight(pose.x,pose.z)+.11,prevX:pose.x,prevZ:pose.z,
      lastGrade:-Infinity,pitch:0,braking:false,holding:false,rearm:true,hitUntil:-Infinity,hitSide:1};
    actor.react=(type,side)=>{
      if(type==='hit'){actor.hitUntil=now+1.6;actor.hitSide=side<0?-1:1;actor.speed=0;}
    };
    actors.push(actor);
  }
  kit.dispose();

  function update(dt,viewer,pedestrians=[],onSound){
    dt=Math.min(.12,Math.max(0,dt||0));now+=dt;
    visibleTargets.length=0;
    for(const car of actors){
      const {route,halfLength}=car, fx=Math.sin(car.yaw),fz=Math.cos(car.yaw);
      const nearby=!viewer||Math.hypot(car.x-viewer.x,car.z-viewer.z)<260;
      car.model.visible=nearby;
      let goal=car.cruise;
      const crossing=nearest(car.station,route,route.crossings);
      if(crossing<18)goal=Math.min(goal,5+3*Math.min(1,Math.abs(crossing-5)/13));
      // Follow the actual bumper on this lane, including vehicles waiting for
      // people to clear a crossing or the campus shuttle to finish boarding.
      for(const other of actors)if(other!==car && other.route===route){
        const gap=ahead(other.station,car.station,route)-other.halfLength-halfLength;
        if(gap<19)goal=Math.min(goal,Math.max(0,(gap-2)*.85));
      }
      function yieldTo(person){
        if(!person)return;
        const floorY=person.y??person.floorY;
        if(Number.isFinite(floorY)&&Math.abs(floorY-car.y)>3.1)return;
        const dx=person.x-car.x,dz=person.z-car.z,front=dx*fx+dz*fz-halfLength;
        if(front<-.65||front>17)return;
        const side=Math.abs(dx*fz-dz*fx);
        // Give people on the paint extra space as they approach the lane.
        if(side<car.halfWidth+(crossing<15?1.5:.52))
          goal=Math.min(goal,Math.max(0,(front-.75)*.85));
      }
      if(nearby){
        yieldTo(viewer);
        for(const person of pedestrians)if(!person.kind||person.kind==='person')yieldTo(person);
      }
      const stationAhead=car.kind==='bus'?ahead(route.stop,car.station,route):Infinity;
      if(car.kind==='bus'){
        if(stationAhead>70&&stationAhead<route.length-70)car.rearm=true;
        if(car.rearm&&stationAhead<30)goal=Math.min(goal,Math.sqrt(4.4*stationAhead));
        if(car.rearm && stationAhead<Math.max(.10,dt*car.speed+.025)){
          car.station=route.stop;car.holding=true;car.rearm=false;car.speed=0;
          arrivedAt=now;visit++;
        }
        if(car.holding && now-arrivedAt>=13.3)car.holding=false;
        if(car.holding)goal=0;
      }
      if(now<car.hitUntil)goal=0;
      const speedBefore=car.speed;
      car.speed+=Math.max(-dt*4,Math.min(dt*1.65,goal-car.speed));
      car.braking=goal<speedBefore-.2||car.speed<.25;
      const previousStation=car.station;
      car.station=(car.station+car.speed*dt)%route.length;
      const pose=routePose(route,car.station);
      car.prevX=car.x;car.prevZ=car.z;car.x=pose.x;car.z=pose.z;
      car.yaw=pose.yaw;
      if(!nearby)continue;
      // The mapped street passes under elevated pedestrian and arena decks.
      // Keep support on the survey road layer when querying overlapping floors.
      if(now-car.lastGrade>.09){
        const front=routePose(route,car.station+halfLength*.67),back=routePose(route,car.station-halfLength*.67);
        const road=p=>{const baseline=groundHeight(p.x,p.z)+.11,support=floor(p.x,p.z,baseline);return Math.abs(support-baseline)<1.15?support:baseline;};
        const fy=road(front),by=road(back);
        car.y=(fy+by)*.5;car.pitch=-Math.atan2(fy-by,halfLength*1.34);
        car.lastGrade=now;
      }
      car.model.position.set(car.x,car.y+.022,car.z);
      const kick=Math.max(0,car.hitUntil-now)/1.6;
      car.model.rotation.order='YXZ';car.model.rotation.set(car.pitch,car.yaw,0);
      car.roll.rotation.z=kick*Math.sin(kick*14)*.077*car.hitSide;
      car.brakes.visible=car.braking;
      if(car.ladder)car.ladder.position.y=2.055+Math.abs(Math.sin(car.station*1.6))*.015;
      if(car.ladder&&Math.floor(car.station/24)!==Math.floor(previousStation/24))onSound?.(car,'ladder');
      if(car.door){
        const elapsed=now-arrivedAt;
        if(car.holding&&elapsed>=.12&&elapsed-dt<.12)onSound?.(car,'bus');
        car.door.position.z=3.68-(car.holding?Math.max(0,Math.min(1,elapsed*1.6,(12.9-elapsed)*1.8)):0)*1.12;
      }
      visibleTargets.push(car);
    }
    stop.update(now,arrivedAt,Math.max(0,visit),viewer);
    visibleTargets.push(...stop.targets);
  }
  update(0);
  return {update,targets:()=>visibleTargets};
}
