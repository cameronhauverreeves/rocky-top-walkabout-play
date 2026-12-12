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
const curveSpeed=(route,station,cruise)=>{
  const limits=route.bendLimits;
  return Math.min(cruise,limits[Math.floor(station/route.length*limits.length)]);
};
const nearest=(from,route,list)=>list.reduce((min,s)=>Math.min(min,ahead(s,from,route)),Infinity);

// Cast-iron street covers. Fit each one to the local road plane, skipping
// crossing paint and grade breaks. Cache the fit as each block comes into view.
function streetCovers(T,scene,kit,routes,floor){
  const parts=kit.assembly(new T.Group(),'Ironwork');
  const disc=new T.CylinderGeometry(1,1,1,24);
  parts.append(disc,[0,-.018,0],[.366,.036,.366],'#303836');
  parts.append(disc,[0,.002,0],[.339,.006,.339],'#696858');
  parts.append(disc,[0,.006,0],[.305,.004,.305],'#38413d');
  for(let i=-5;i<=5;i++){
    const x=i*.05;
    const half=Math.sqrt(.28**2-x*x);
    parts.box([x,.01,0],[.024,.008,half*2],'#66645a');
  }
  for(const z of [-.16,0,.16])parts.box([0,.015,z],[z?.49:.57,.005,.024],'#54564a');
  const plate=parts.finish().children[0];
  disc.dispose();
  const sites=[];
  for(const route of Object.values(routes)){
    for(let station=19;station<route.length-10;station+=58){
      if(!route.crossings.some(c=>Math.abs(c-station)<5))sites.push(routePose(route,station));
    }
  }
  const mesh=new T.InstancedMesh(plate.geometry,plate.material,sites.length);
  mesh.name='Street covers';mesh.receiveShadow=true;mesh.count=0;mesh.frustumCulled=false;
  scene.add(mesh);
  const up=new T.Vector3(0,1,0),normal=new T.Vector3(),pose=new T.Object3D();
  function fit({x,z,yaw}){
    const road=groundHeight(x,z)+.11,y=floor(x,z,road);
    if(!Number.isFinite(y)||Math.abs(y-road)>1.15)return null;
    const l=floor(x-.36,z,y),r=floor(x+.36,z,y),b=floor(x,z-.36,y),f=floor(x,z+.36,y);
    const deviation=Math.max(Math.abs(l+r-2*y),Math.abs(b+f-2*y));
    if(!Number.isFinite(deviation)||deviation>.017||Math.hypot(r-l,f-b)>.12)return null;
    normal.set(l-r,.72,b-f).normalize();
    pose.position.set(x,y+.011,z);
    pose.quaternion.setFromUnitVectors(up,normal);pose.rotateY(yaw);
    pose.updateMatrix();
    return pose.matrix.clone();
  }
  let lastX=Infinity,lastZ=Infinity;
  return viewer=>{
    if(!viewer||Math.abs(viewer.x-lastX)+Math.abs(viewer.z-lastZ)<19)return;
    lastX=viewer.x;lastZ=viewer.z;mesh.count=0;
    for(const site of sites){
      if(Math.abs(site.x-lastX)>94||Math.abs(site.z-lastZ)>94)continue;
      if(site.fit===undefined)site.fit=fit(site);
      if(site.fit)mesh.setMatrixAt(mesh.count++,site.fit);
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}

export function createCampusTraffic(T,scene,floor,canStand){
  const routes=trafficRoutes({rendered:new Set(campusStreetIds)}),kit=vehicleParts(T),actors=[],visibleTargets=[];
  const covers=streetCovers(T,scene,kit,routes,floor);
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
    const actor={...model,kind,circuit,route,station,cruise,speed:curveSpeed(route,station,cruise),yaw:pose.yaw,
      x:pose.x,z:pose.z,y:groundHeight(pose.x,pose.z)+.11,prevX:pose.x,prevZ:pose.z,
      lastGrade:-Infinity,pitch:0,braking:false,holding:false,rearm:true,hitUntil:-Infinity,hitSide:1};
    actor.react=(type,side)=>{
      if(type==='hit'){actor.hitUntil=now+1.6;actor.hitSide=side<0?-1:1;actor.speed=0;}
    };
    actors.push(actor);
  }
  kit.dispose();
  const bus=actors.find(car=>car.kind==='bus');
  // Condense a long wait for the next circuit when someone requests a ride.
  // Start in a gap between vehicles so the shuttle has a clear approach.
  function callBus(instant=false){
    if(bus.holding)return;
    const route=bus.route,remaining=ahead(route.stop,bus.station,route);
    if(!instant&&remaining<60)return;
    const union=actors.filter(car=>car.route===route&&car!==bus);
    let station;
    for(let d=instant?0:22;d<85;d+=3){
      const s=route.stop-d;
      if(!union.some(car=>Math.abs(car.station-s)<10)){station=s;break;}
    }
    if(instant)station=route.stop;
    if(station===undefined)return;
    const pose=routePose(route,station);
    Object.assign(bus,{station,x:pose.x,z:pose.z,yaw:pose.yaw,lastGrade:-Infinity,rearm:true,
      prevX:pose.x,prevZ:pose.z,speed:instant?0:bus.cruise,hitUntil:-Infinity});
  }

  function update(dt,viewer,pedestrians=[],onSound){
    dt=Math.min(.12,Math.max(0,dt||0));now+=dt;
    covers(viewer);
    visibleTargets.length=0;
    for(const car of actors){
      const {route,halfLength}=car, fx=Math.sin(car.yaw),fz=Math.cos(car.yaw);
      const nearby=!viewer||Math.hypot(car.x-viewer.x,car.z-viewer.z)<260;
      car.model.visible=nearby;
      let goal=curveSpeed(route,car.station,car.cruise);
      const crossing=nearest(car.station,route,route.crossings);
      if(crossing<18)goal=Math.min(goal,5+3*Math.min(1,Math.abs(crossing-5)/13));
      // Follow the actual bumper on this lane, including vehicles waiting for
      // people to clear a crossing or the campus shuttle to finish boarding.
      for(const other of actors){
        if(other===car)continue;
        if(other.route===route){
          const gap=ahead(other.station,car.station,route)-other.halfLength-halfLength;
          if(gap<19)goal=Math.min(goal,Math.max(0,(gap-2)*.85));
          continue;
        }
        // Yield to cross traffic if the other bumper arrives at the
        // junction first. Once in the box, drive through so neither car deadlocks.
        const dx=other.x-car.x,dz=other.z-car.z;
        if(Math.abs(dx)>25||Math.abs(dz)>25||Math.abs(car.y-other.y)>3)continue;
        const ux=Math.sin(other.yaw),uz=Math.cos(other.yaw),cross=fx*uz-fz*ux;
        if(Math.abs(cross)<.35)continue;
        const distance=(dx*uz-dz*ux)/cross,remaining=(dx*fz-dz*fx)/cross;
        const dot=Math.abs(fx*ux+fz*uz),angle=Math.abs(cross);
        const entry=distance-halfLength-(other.halfWidth+car.halfWidth*dot)/angle;
        const clearance=other.halfLength+(car.halfWidth+other.halfWidth*dot)/angle;
        if(entry<-.3||entry>17||remaining < -clearance-.5)continue;
        const arrival=entry/Math.max(1,car.speed),theirs=(remaining-clearance)/Math.max(1,other.speed);
        if(theirs<arrival || theirs===arrival&&car.circuit>other.circuit)
          goal=Math.min(goal,Math.sqrt(Math.max(0,(entry-.9)*6)));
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
        // Speed the entire boarding scene up together when the player rides.
        if(car.holding&&car.passenger)arrivedAt-=dt*3.5;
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
  return {update,bus,callBus,targets:()=>visibleTargets};
}
