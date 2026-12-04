import {createCrockett} from './crockett.js';
import {createBicycle} from './bicycle.js';
import {createScooter,scooterRadius} from './e-scooter.js';
import {createBikePhysics} from './bike-physics.js';
import {parkedCarBlocks} from './parked-cars.js';
import {createTravelerShadow} from './traveler-shadow.js';
import {createBoostWake} from './boost-wake.js';
import {createFlightTrails} from './flight-trails.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
export const angleDifference = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

function contactShadow(T) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const shade = ctx.createRadialGradient(32,32,0,32,32,32);
  shade.addColorStop(0,'rgba(33,28,21,.42)');
  shade.addColorStop(.55,'rgba(33,28,21,.25)');
  shade.addColorStop(1,'rgba(33,28,21,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0,0,64,64);
  const material = new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas), transparent:true, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1,1), material);
  mesh.rotation.x = -Math.PI/2;
  mesh.position.y = .025;
  return mesh;
}

export function createTraveler(T, scene, campus, groundContactY) {
  const person = createCrockett(T), bicycle = createBicycle(T), scooter=createScooter(T);
  const root = new T.Group(), rig = new T.Group(), shade = contactShadow(T);
  root.name = 'Davy Crockett on campus';
  rig.rotation.order = 'YXZ';
  rig.add(person.group, bicycle.group, scooter.group);
  root.add(shade, rig);
  // The campus caches static sun shadows. The traveler's contact shadow moves every frame.
  rig.traverse(part => { part.castShadow = false; });
  const updateShadow = createTravelerShadow(T, scene, root, person.group, bicycle.group,scooter.group);
  const trails = createFlightTrails(T,scene,person.group,rig);
  const showWake = createBoostWake(T,rig);
  scene.add(root);
  const motion = {
    dt:0, time:0, yaw:0, speed:0, steering:0, travel:0, phase:0, cadence:0,
    slope:0, bank:0, moving:false, riding:false, scooting:false, driveLoad:0,
  };
  let lean = 0, airborne = false, impact=null;
  function clearImpact(){
    if(!impact)return;
    impact.vehicle.position.set(0,0,0);impact.vehicle.rotation.set(0,0,0);
    impact=null;
    person.group.position.set(0,0,0);person.group.rotation.set(0,0,0);
    person.cap.position.set(0,0,0);person.cap.rotation.set(0,0,0);
  }
  const windshield=new T.Vector3(),capRotation=new T.Quaternion(),windowTilt=new T.Quaternion();
  const carAngles=new T.Euler(0,0,0,'YXZ');
  function stumble(contact,player,speed,reducedMotion){
    bikePhysics.stop();
    scooterPhysics.stop();
    motion.speed=motion.bank=motion.driveLoad=0;
    const {side,target}=contact;
    const hood=target.kind==='car'&&speed>2.2;
    const forward=(player.x-target.x)*Math.sin(target.yaw??0)+(player.z-target.z)*Math.cos(target.yaw??0);
    impact={age:0,side,hood,target,vehicle:motion.scooting?scooter.group:bicycle.group,windshield:hood&&forward>-.15,reducedMotion,
      duration:reducedMotion ? .36 : hood ? 1.28 : .78};
  }
  function animateImpact(dt,player){
    if(!impact)return;
    impact.age+=dt;
    const t=impact.age/impact.duration;
    if(t>=1){clearImpact();return;}
    const {side,hood,target,reducedMotion}=impact;
    const beat=Math.sin(Math.PI*t),spread=Math.min(1,beat*1.8);
    person.flail(reducedMotion?.22*beat:spread,side,t);
    if(reducedMotion)return;
    const tumble=hood?Math.min(1,beat*1.5):beat;
    // Reach toward the actual point of contact, including a broadside collision.
    const dx=target.x-player.x,dz=target.z-player.z,d=Math.max(1,Math.hypot(dx,dz));
    const localX=(dx*facingZ-dz*facingX)/d,localZ=(dx*facingX+dz*facingZ)/d;
    person.group.position.set(hood?localX*.60*tumble:-side*.22*beat,
      hood?.92*tumble+.15*Math.sin(Math.PI*Math.min(1,t*2)):.23*beat,
      hood?localZ*.60*tumble:.18*beat);
    person.group.rotation.set(hood?localZ*1.16*tumble:-.26*beat,side*.25*beat,
      hood?-localX*1.16*tumble:side*.53*Math.sin(2*Math.PI*t)*beat);
    const hat=Math.sin(Math.PI*Math.max(0,(t-.08)/.92));
    person.cap.position.set(side*.23*hat,.62*hat,(hood?-.36:.10)*hat);
    person.cap.rotation.set(0,0,side*.85*hat);
    if(impact.windshield){
      // The hat catches on the glass, slips toward the wipers, then pops back.
      const settle=T.MathUtils.smoothstep(t,.13,.43)*(1-T.MathUtils.smoothstep(t,.65,1));
      const slip=T.MathUtils.smoothstep(t,.35,.71),z=.64+.43*slip;
      const sin=Math.sin(target.yaw),cos=Math.cos(target.yaw),x=side*.31;
      windshield.set(target.x+x*cos+z*sin,target.y+1.42-.42*slip,target.z-x*sin+z*cos);
      person.cap.parent.worldToLocal(windshield);
      person.cap.position.lerp(windshield,settle);
      person.cap.parent.getWorldQuaternion(capRotation).invert();
      windowTilt.setFromEuler(carAngles.set(.63,target.yaw,side*.24,'YXZ'));
      person.cap.quaternion.slerp(capRotation.multiply(windowTilt),settle);
    }
    impact.vehicle.rotation.z=-side*.67*beat;
    impact.vehicle.position.x=-side*.32*beat;
  }
  let lastX, lastZ, lastYaw, lastVehicle, lastFloor, lastSteering, lastBank;
  let lastDropping = false;
  const frontTire = new T.Vector3();
  let displayedFloor = 0, bodyFloor = 0, pitch = 0, facingX = 0, facingZ = 1;
  const footSamples = Array.from({length:4},()=>({x:Infinity,z:Infinity,y:0,floor:NaN}));

  function heightUnderBoot(x,z,index) {
    const wx=root.position.x+x*facingZ+z*facingX, wz=root.position.z-x*facingX+z*facingZ;
    const sample=footSamples[index];
    if(Math.abs(wx-sample.x)+Math.abs(wz-sample.z)>.002 || sample.floor!==lastFloor){
      sample.x=wx;sample.z=wz;sample.floor=lastFloor;
      sample.y=groundContactY(wx,wz,lastFloor);
    }
    return clamp(sample.y-root.position.y,-.46,.46);
  }

  const parked=(x,z,y)=>parkedCarBlocks(scene,x,z,y);
  const bikePhysics = createBikePhysics(campus,motion,'bike',parked);
  const scooterPhysics = createBikePhysics(campus,motion,'scooter',parked);
  function boost(mode) {
    (mode==='scooter' ? scooterPhysics : bikePhysics).boost();
  }
  function stop() {
    clearImpact();
    bikePhysics.stop();
    scooterPhysics.stop();
    trails.clear();
    motion.speed = motion.steering = motion.cadence = motion.driveLoad = 0;
    motion.moving = false;
  }
  function reset(yaw) {
    stop();
    motion.yaw = yaw;
    motion.phase = motion.travel = motion.slope = lean = 0;
    lastX = undefined;
  }
  function walk(dx, dz, dt) {
    const distance = Math.hypot(dx,dz);
    const backing = dx * Math.sin(motion.yaw) + dz * Math.cos(motion.yaw) > 0;
    motion.speed = dt > 0 ? (backing ? -distance : distance) / dt : 0;
    motion.moving = distance > .0001;
  }
  // A tire starts riding up a stair nosing before the axle reaches the riser.
  // Locate that corner on the uphill side and roll the tire's circle across it.
  function stairContact(x,z,center,dx,dz,radius) {
    let low=0, high=radius*.87;
    let lip=groundContactY(x+dx*high,z+dz*high,center);
    if(lip-center<.055 || lip-center>.33) return center;
    for(let i=0;i<4;i++){
      const mid=(low+high)/2, height=groundContactY(x+dx*mid,z+dz*mid,center);
      if(height>center+.045){high=mid;lip=height;}
      else low=mid;
    }
    const distance=(low+high)/2;
    return Math.max(center,lip+Math.sqrt(radius*radius-distance*distance)-radius);
  }
  function render(player, riding, visible, dt, scooting=false, reducedMotion=false) {
    if (airborne) {
      trails.clear();
      rig.position.y = person.group.position.y = 0;
      shade.visible = true;
      airborne = false;
      lastX = undefined;
    }
    root.visible = visible;
    riding = riding || scooting;
    motion.riding = riding && !scooting;
    motion.scooting = scooting;
    showWake(motion.time,riding && visible ? motion.boostTime : 0,scooting,reducedMotion);
    if (!visible) { clearImpact();updateShadow(false,motion); return; }
    bicycle.update(motion);
    scooter.update(motion);
    const vehicle=scooting?scooter:riding?bicycle:null;
    const dropping=player.fallSpeed != null;
    const landed=lastDropping && !dropping;
    shade.visible=!dropping;
    const repositioned=lastX===undefined || lastVehicle!==vehicle || Math.hypot(player.x-lastX,player.z-lastZ)>1.5;
    if (player.x!==lastX || player.z!==lastZ || player.floorY!==lastFloor || vehicle!==lastVehicle || dropping!==lastDropping || (riding && (motion.yaw!==lastYaw || motion.steering!==lastSteering || motion.bank!==lastBank))) {
      pitch = 0;
      displayedFloor = player.floorY;
      if (dropping) {
        // Until the wheels touch down, keep the chassis with the rider.
        if (riding) pitch = -Math.sign(motion.speed) * Math.min(.19,player.fallSpeed*.025);
      } else if (riding) {
        vehicle.frontContact(frontTire,motion.bank);
        const sin = Math.sin(motion.yaw), cos = Math.cos(motion.yaw);
        const frontX = player.x+frontTire.x*cos+frontTire.z*sin, frontZ = player.z-frontTire.x*sin+frontTire.z*cos;
        const rearX = player.x+.53*sin, rearZ = player.z+.53*cos;
        const frontY = campus.surfaceHeight(frontX,frontZ,player.floorY);
        const rearY = campus.surfaceHeight(rearX,rearZ,player.floorY);
        if (Math.abs(frontY-player.floorY)<.64 && Math.abs(rearY-player.floorY)<.64) {
          let front = groundContactY(frontX,frontZ,frontY), rear = groundContactY(rearX,rearZ,rearY);
          if(motion.surface==='steps'){
            const direction = front<rear-.02 || (Math.abs(front-rear)<=.02 && motion.slope<0) ? 1 : -1;
            const radius=scooting?scooterRadius:.345;
            front=stairContact(frontX,frontZ,front,sin*direction,cos*direction,radius);
            rear=stairContact(rearX,rearZ,rear,sin*direction,cos*direction,radius);
          }
          front -= frontTire.y;
          const grade = (front-rear)/(.53-frontTire.z);
          pitch = clamp(Math.atan(grade),-.52,.52);
          displayedFloor = rear+.53*grade;
        }
      } else displayedFloor = groundContactY(player.x,player.z,player.floorY);
      lastX=player.x; lastZ=player.z; lastFloor=player.floorY; lastYaw=motion.yaw; lastVehicle=vehicle;
      lastSteering=motion.steering; lastBank=motion.bank;
      lastDropping=dropping;
    }
    if (riding) {
      motion.slope = pitch;
      lean = motion.bank;
    } else {
      motion.slope = lean = 0;
    }
    // Let the hips rise between successive treads while each boot rests on its
    // own tread. Teleports and mode changes immediately use their new floor.
    bodyFloor = repositioned || riding || dropping || landed || !dt ? displayedFloor : bodyFloor+(displayedFloor-bodyFloor)*blend(18,dt);
    root.position.set(player.x,bodyFloor,player.z);
    root.rotation.y = motion.yaw;
    facingX=Math.sin(motion.yaw);facingZ=Math.cos(motion.yaw);
    rig.rotation.x = motion.slope;
    rig.rotation.z = lean;
    shade.scale.set(riding ? .88 : .68,riding ? 1.83 : .45,1);
    shade.rotation.x = -Math.PI/2 + motion.slope;
    shade.position.y=.025+displayedFloor-bodyFloor;
    motion.dt = dt;
    motion.time += dt;
    person.update(motion,dropping ? undefined : heightUnderBoot);
    animateImpact(dt,player);
    updateShadow(true,motion);
  }
  function renderFlight(player, flight, visible, dt) {
    if (!airborne) {
      showWake(0,0,false,false);
      // Pitch and bank around Davy's hips. Keep the same root datum used at takeoff.
      person.group.position.y = -.96;
      rig.position.y = .96;
      bicycle.group.visible = scooter.group.visible = shade.visible = false;
      updateShadow(false,motion);
      airborne = true;
    }
    root.visible = visible;
    root.position.set(player.x,flight.y,player.z);
    root.rotation.y = flight.yaw;
    rig.rotation.set(flight.pitch,0,flight.bank+(flight.roll||0),'YXZ');
    motion.time += dt;
    if (visible) {
      person.updateFlight(flight,motion.time);
      trails.update(flight,dt);
    } else trails.clear();
  }
  return {motion, reset, stop, walk, boost, stumble, get recovering(){return impact && impact.age < impact.duration*.50;}, ride:bikePhysics.ride, scoot:scooterPhysics.ride, render, renderFlight};
}
