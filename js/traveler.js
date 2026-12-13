import {createTakeover} from './ride-takeover.js';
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
// Share of speed kept after clipping someone.
export const clipKeep=.88;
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
  let lean = 0, airborne = false, impact=null, tumble=null;
  // What the effects layer needs: landing dust, springs and stars over Davy.
  const events=[];
  const daze={kind:'davy',down:false,dazed:0,head:{x:0,y:0,z:0}};
  let takeover=null;
  function resetPose(){
    person.group.position.set(0,0,0);
    person.group.rotation.set(0,0,0);
    person.cap.position.set(0,0,0);
    person.cap.rotation.set(0,0,0);
  }
  function clearTakeover(){
    if (!takeover) return;
    takeover=null;
    resetPose();
  }
  function beginTakeover(start,pickup){
    clearImpact();
    takeover=createTakeover(start,pickup);
  }
  function updateTakeover(dt,reducedMotion){
    if(takeover && (reducedMotion || !takeover.advance(dt,events)))clearTakeover();
  }
  function poseTakeover(){
    const {age,side,start,approach,check,vault,plant}=takeover;
    if(age>=.74)return resetPose();
    // Start at his actual footprints. Spring shoulder-first onto the moving
    // frame, swing the trailing boot across and squash down over the grips.
    const pos=person.group.position;
    pos.set(start.x,start.floorY,start.z);
    rig.worldToLocal(pos).multiplyScalar(approach);
    pos.x-=side*(.49*check+.14*vault);
    pos.y+=.26*vault+.09*check;
    pos.z+=.11*check+.08*vault;
    person.group.rotation.set(.08*check-.09*plant,angleDifference(motion.yaw,start.yaw)*approach-side*.27*check,
      -side*(.29*check-.11*vault));
    person.cap.position.y=.105*vault;
    person.cap.rotation.z=side*.17*vault;
    person.vault(takeover);
  }
  function clearImpact(){
    clearTakeover();
    if(tumble){
      tumble.vehicle.position.set(0,0,0);tumble.vehicle.rotation.set(0,0,0);
      tumble=null;daze.down=false;daze.dazed=0;
      resetPose();
    }
    if(!impact)return;
    impact.vehicle.position.set(0,0,0);impact.vehicle.rotation.set(0,0,0);
    impact=null;
    resetPose();
  }
  const windshield=new T.Vector3(),capRotation=new T.Quaternion(),windowTilt=new T.Quaternion();
  const carAngles=new T.Euler(0,0,0,'YXZ');
  const hipWorld=new T.Vector3(),hipLocal=new T.Vector3(),hatAt=new T.Vector3(),turnAxis=new T.Vector3(),turn=new T.Quaternion();
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const easeOut=t=>1-Math.pow(1-clamp(t,0,1),2);

  // A stunt for Davy himself: thrown along (dx,dz), turned through `spin`
  // radians about his hips, dazed on the ground, then back up. While riding,
  // the vehicle slides and tips separately and Davy springs back onto it.
  function planTumble(player,{dx,dz,distance,slide,air,apex,spin,lie,riding,probe,strength}){
    const origin={x:player.x,y:root.position.y,z:player.z};
    const land=probe?.floor?.(origin.x+dx*distance,origin.z+dz*distance);
    const landY=Number.isFinite(land)&&Math.abs(land-origin.y)<1.4?land:origin.y;
    const hatX=origin.x+dx*(distance+.9),hatZ=origin.z+dz*(distance+.9);
    const hatFloor=probe?.floor?.(hatX,hatZ);
    person.cap.getWorldPosition(hatAt);
    const recover=riding?.55:.6;
    tumble={age:0,dx,dz,origin,distance,slide,air,apex,spin,lie,riding,strength,landY,
      hat:{x:hatAt.x,y:hatAt.y,z:hatAt.z,lx:hatX,lz:hatZ,ly:(Number.isFinite(hatFloor)&&Math.abs(hatFloor-landY)<1.4?hatFloor:landY)+.06},
      vehicle:motion.scooting?scooter.group:bicycle.group,vehicleSpin:(Math.random()<.5?-1:1)*(.5+.6*strength),
      tip:(Math.random()<.5?-1:1),hip:riding?1.0:.95,
      settle:air+.38,getUp:air+.38+lie,recover,duration:air+.38+lie+recover+.08,drifted:0,landed:false,sprung:false};
  }
  function clearAhead(probe,dx,dz,want){
    return probe?.clear ? probe.clear(dx,dz,want) : want;
  }
  function stumble(contact,player,speed,reducedMotion,probe){
    bikePhysics.stop();
    scooterPhysics.stop();
    motion.speed=motion.bank=motion.driveLoad=0;
    const {side,target}=contact;
    const riding=motion.riding||motion.scooting;
    const fx=-Math.sin(motion.yaw),fz=-Math.cos(motion.yaw);
    if(!reducedMotion){
      clearImpact();
      if(riding&&target.kind!=='car'&&speed>=4.5){
        // Over the handlebars: a faceplant, or a full flip onto his back.
        const strength=clamp((speed-4.5)/10,0,1);
        const room=clearAhead(probe,fx,fz,2.2+3.4*strength)-.45;
        if(room>=1){
          const distance=Math.min(1.7+3.4*strength,room);
          planTumble(player,{dx:fx,dz:fz,distance,slide:Math.min(.45+1.5*strength,distance*.55),
            air:.40+.26*strength,apex:.75+1.05*strength,spin:speed>=8?Math.PI*1.5:Math.PI*.5,lie:.9+.3*strength,
            riding:true,probe,strength});
          return 'wipeout';
        }
      }
      if(!riding&&target.kind==='car'&&speed>=3.5){
        // Running into a car door: bounce off and land on the seat of the pants.
        const room=clearAhead(probe,-fx,-fz,1.3)-.25;
        planTumble(player,{dx:-fx,dz:-fz,distance:Math.max(0,Math.min(.85,room)),slide:0,air:.30,apex:.30,
          spin:Math.PI*.5,lie:.75,riding:false,probe,strength:.45});
        return 'pratfall';
      }
    }
    const hood=target.kind==='car'&&speed>2.2&&riding;
    const forward=(player.x-target.x)*Math.sin(target.yaw??0)+(player.z-target.z)*Math.cos(target.yaw??0);
    clearImpact();
    impact={age:0,side,hood,target,vehicle:motion.scooting?scooter.group:bicycle.group,windshield:hood&&forward>-.15,reducedMotion,
      duration:reducedMotion ? .36 : hood ? 1.28 : riding ? .78 : .55,light:!riding};
    return hood?'hood':'stumble';
  }
  // Clipping someone on the way past: a shoulder check and a wobble, with
  // most of the speed kept. Davy keeps control throughout.
  function clip(side,reducedMotion){
    motion.speed*=clipKeep;
    if(tumble||impact&&!impact.glance)return;
    clearImpact();
    impact={age:0,side,glance:true,hood:false,target:null,vehicle:motion.scooting?scooter.group:bicycle.group,
      reducedMotion,duration:reducedMotion?.3:.5,light:!(motion.riding||motion.scooting)};
  }
  // Flying into the ground: Davy hits, somersaults along his line of flight,
  // lies dazed for a moment, then gets up on foot.
  function crashRoll(player,dx,dz,speed,reducedMotion,probe){
    motion.speed=0;
    clearImpact();
    if(reducedMotion)return;
    const length=Math.hypot(dx,dz)||1;dx/=length;dz/=length;
    const strength=clamp((speed-6)/20,0,1);
    const want=2.2+3.6*strength,room=clearAhead(probe,dx,dz,want+.3)-.3;
    planTumble(player,{dx,dz,distance:Math.max(0,Math.min(want,room)),slide:0,air:.42+.18*strength,
      apex:.45+.5*strength,spin:Math.PI*2.5,lie:.7+.3*strength,riding:false,probe,strength});
  }
  // A passing rider knocks Davy off his feet in the direction they were going.
  function knockdown(player,dx,dz,speed,reducedMotion,probe){
    motion.speed=0;
    if(reducedMotion){
      clearImpact();
      impact={age:0,side:1,hood:false,target:{x:player.x-dx,z:player.z-dz},vehicle:bicycle.group,reducedMotion,duration:.36,light:true};
      return;
    }
    const length=Math.hypot(dx,dz)||1;dx/=length;dz/=length;
    const strength=clamp((speed-2)/8,0,1);
    const room=clearAhead(probe,dx,dz,1.2+1.6*strength+.3)-.3;
    clearImpact();
    planTumble(player,{dx,dz,distance:Math.max(0,Math.min(1.2+1.6*strength,room)),slide:0,air:.34+.12*strength,
      apex:.35+.45*strength,spin:Math.PI*.5,lie:.85+.25*strength,riding:false,probe,strength});
  }
  // World displacement the player should make this frame (vehicle slide or knock-back).
  function drift(){
    if(!tumble)return null;
    const t=tumble,want=t.riding?t.slide*easeOut(t.age/.7):t.distance*hipTravel(t,t.age);
    const step=want-t.drifted;t.drifted=want;
    return {x:t.dx*step,z:t.dz*step};
  }
  function hipTravel(t,age){
    if(age<t.air)return .8*age/t.air;
    return .8+.2*easeOut((age-t.air)/.38);
  }
  function animateTumble(dt){
    const t=tumble;
    t.age+=dt;
    if(t.age>=t.duration){clearImpact();return;}
    const age=t.age;
    // The hips: thrown, sliding, lying, then back up (or back onto the ride).
    let travel=t.distance*hipTravel(t,age),height,theta;
    const hip=t.hip,lyingY=t.landY+.2,startY=t.origin.y+hip;
    if(age<t.air){
      const p=age/t.air;
      height=startY+(lyingY-startY)*p+4*t.apex*p*(1-p);
      theta=t.spin*Math.pow(p,.8);
    }else if(age<t.getUp){
      const bounce=Math.max(0,Math.sin(Math.PI*(age-t.air)/.22))*(age-t.air<.22?.12:0);
      height=lyingY+bounce;theta=t.spin;
    }else{
      const p=clamp((age-t.getUp)/t.recover,0,1),e=ease(p);
      const finalSpin=t.spin>Math.PI?2*Math.PI:0;
      theta=t.spin+(finalSpin-t.spin)*e;
      if(t.riding){
        // Spring back over to the bike, which is righted at the same moment.
        travel=(t.distance-t.slide)*(1-e)+t.slide;
        height=lyingY+(root.position.y+hip-lyingY)*e+.9*Math.sin(Math.PI*p);
      }else height=lyingY+(t.landY+hip-lyingY)*e+.18*Math.sin(Math.PI*p);
    }
    daze.down=age>=t.air&&age<t.getUp+.1;
    daze.dazed=age<t.air+.25||age>=t.getUp?0:Math.min(1,(age-t.air-.25)*3,(t.getUp-age)*4);
    if(!t.landed&&age>=t.air){
      t.landed=true;
      events.push({type:'land',x:t.origin.x+t.dx*travel,y:t.landY,z:t.origin.z+t.dz*travel,dx:t.dx,dz:t.dz,strength:.4+.6*t.strength});
    }
    if(!t.sprung&&age>=t.getUp){
      t.sprung=true;
      events.push({type:'spring',x:root.position.x,y:root.position.y,z:root.position.z});
    }
    rig.rotation.x=rig.rotation.z=0;
    root.updateMatrixWorld(true);
    if(t.riding){
      hipWorld.set(t.origin.x+t.dx*travel,height,t.origin.z+t.dz*travel);
      rig.worldToLocal(hipLocal.copy(hipWorld));
    }else{
      // On foot the player itself was pushed; keep the hips over the feet.
      hipWorld.set(root.position.x,height,root.position.z);
      hipLocal.set(0,height-root.position.y,0);
    }
    const sin=Math.sin(motion.yaw),cos=Math.cos(motion.yaw);
    const lx=t.dx*cos-t.dz*sin,lz=t.dx*sin+t.dz*cos;
    turnAxis.set(lz,0,-lx);
    turn.setFromAxisAngle(turnAxis,theta);
    person.group.quaternion.copy(turn);
    const c=Math.cos(theta),s=Math.sin(theta);
    person.group.position.set(hipLocal.x-hip*s*lx,hipLocal.y-hip*c,hipLocal.z-hip*s*lz);
    const flail=age<t.getUp?1-.6*clamp((age-t.air)/.4,0,1):.4*(1-clamp((age-t.getUp)/t.recover,0,1));
    person.flail(flail,t.tip,age*1.7);
    daze.head.x=hipWorld.x+t.dx*.78*s;daze.head.y=hipWorld.y+.78*c+.18;daze.head.z=hipWorld.z+t.dz*.78*s;
    // The ride goes down on its side and skids, then is hauled upright.
    if(t.riding){
      const down=ease(age/.24)*(1-ease((age-t.getUp)/(t.recover*.8)));
      t.vehicle.rotation.order='YXZ';
      t.vehicle.rotation.set(0,t.vehicleSpin*easeOut(age/.7)*(1-ease((age-t.getUp)/t.recover)),t.tip*1.38*down);
      t.vehicle.position.set(-t.tip*.28*down,.06*down,0);
      if(age>=.22&&age-dt<.22)events.push({type:'skid',x:root.position.x,y:root.position.y,z:root.position.z,dx:t.dx,dz:t.dz});
    }
    // The coonskin cap sails off on its own arc and comes back with him.
    const h=t.hat,hatAir=t.air+.18;
    if(age<hatAir){
      const p=age/hatAir;
      hatAt.set(h.x+(h.lx-h.x)*p,h.y+(h.ly-h.y)*p+4*(1.1+t.apex*.6)*p*(1-p),h.z+(h.lz-h.z)*p);
    }else hatAt.set(h.lx,h.ly,h.lz);
    const back=ease((age-t.getUp-t.recover*.25)/(t.recover*.6));
    person.group.updateMatrixWorld(true);
    person.cap.parent.worldToLocal(hatAt);
    person.cap.position.copy(hatAt).multiplyScalar(1-back);
    const twirl=age<hatAir?age*13:hatAir*13;
    person.cap.rotation.set(Math.sin(twirl)*.8*(1-back),twirl*(1-back),.6*(1-back));
  }
  function animateImpact(dt,player){
    if(tumble){animateTumble(dt);return;}
    if(!impact)return;
    impact.age+=dt;
    const t=impact.age/impact.duration;
    if(t>=1){clearImpact();return;}
    const {side,hood,target,reducedMotion}=impact;
    const beat=Math.sin(Math.PI*t),spread=Math.min(1,beat*1.8);
    if(impact.glance){
      // The arm on the contact side flies up and the body twists away.
      person.flail((reducedMotion?.2:.55)*beat,side,t);
      if(reducedMotion)return;
      const wobble=Math.sin(2*Math.PI*t)*(1-t);
      person.group.rotation.set(-.08*beat,-side*.35*beat,side*.22*wobble);
      person.group.position.x=-side*.08*beat;
      if(!impact.light)impact.vehicle.rotation.z=-side*.2*wobble;
      return;
    }
    person.flail(reducedMotion?.22*beat:spread*(impact.light?.7:1),side,t);
    if(reducedMotion)return;
    const tumbleAmount=hood?Math.min(1,beat*1.5):beat*(impact.light?.6:1);
    // Reach toward the actual point of contact, including a broadside collision.
    const dx=target.x-player.x,dz=target.z-player.z,d=Math.max(1,Math.hypot(dx,dz));
    const localX=(dx*facingZ-dz*facingX)/d,localZ=(dx*facingX+dz*facingZ)/d;
    person.group.position.set(hood?localX*.60*tumbleAmount:-side*.22*tumbleAmount,
      hood?.92*tumbleAmount+.15*Math.sin(Math.PI*Math.min(1,t*2)):.23*tumbleAmount,
      hood?localZ*.60*tumbleAmount:.18*tumbleAmount);
    person.group.rotation.set(hood?localZ*1.16*tumbleAmount:-.26*tumbleAmount,side*.25*tumbleAmount,
      hood?-localX*1.16*tumbleAmount:side*.53*Math.sin(2*Math.PI*t)*tumbleAmount);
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
    if(impact.light)return;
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
    // A small moving shadow gives the player a landing reference even
    // when the sun is behind a building. Keep it on the supporting surface.
    const clearance=motion.jump?.jumping ? motion.jump.clearance : 0;
    shade.visible=!dropping || (clearance>0 && clearance<2);
    shade.material.opacity=1-clamp(clearance*.5,0,1);
    const rollingDown=scooting && !dropping && motion.stairFlow>0;
    const rollDistance=rollingDown && lastX!==undefined ? Math.hypot(player.x-lastX,player.z-lastZ) : 0;
    const repositioned=lastX===undefined || lastVehicle!==vehicle || Math.hypot(player.x-lastX,player.z-lastZ)>1.5;
    if (player.x!==lastX || player.z!==lastZ || player.floorY!==lastFloor || vehicle!==lastVehicle || dropping!==lastDropping || (riding && (motion.yaw!==lastYaw || motion.steering!==lastSteering || motion.bank!==lastBank))) {
      pitch = 0;
      displayedFloor = player.floorY;
      if (dropping) {
        // Until the wheels touch down, keep the chassis with the rider.
        if (riding) pitch = -Math.sign(motion.speed) * clamp(player.fallSpeed*.06,-.32,.24);
      } else if (riding) {
        vehicle.frontContact(frontTire,motion.bank);
        const sin = Math.sin(motion.yaw), cos = Math.cos(motion.yaw);
        const frontX = player.x+frontTire.x*cos+frontTire.z*sin, frontZ = player.z-frontTire.x*sin+frontTire.z*cos;
        const rearX = player.x+.53*sin, rearZ = player.z+.53*cos;
        const frontY = campus.surfaceHeight(frontX,frontZ,player.floorY);
        const rearY = campus.surfaceHeight(rearX,rearZ,player.floorY);
        if (!motion.onTop && Math.abs(frontY-player.floorY)<.64 && Math.abs(rearY-player.floorY)<.64) {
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
      } else if (!motion.jump?.onTop) displayedFloor = groundContactY(player.x,player.z,player.floorY);
      lastX=player.x; lastZ=player.z; lastFloor=player.floorY; lastYaw=motion.yaw; lastVehicle=vehicle;
      lastSteering=motion.steering; lastBank=motion.bank;
      lastDropping=dropping;
    }
    if (riding) {
      motion.slope = rollingDown && !repositioned ? motion.slope+(pitch-motion.slope)*blend(15,dt) : pitch;
      lean = motion.bank;
    } else {
      motion.slope = lean = 0;
    }
    // Let the hips rise between successive treads while each boot rests on its
    // own tread. Teleports and mode changes immediately use their new floor.
    if (rollingDown && !repositioned) {
      // Predict the next axle height from the grade, filtering only the
      // small sawtooth left by the risers. Never delay collision or landing.
      const predicted=bodyFloor+rollDistance*Math.tan(motion.slope);
      bodyFloor=displayedFloor+clamp((predicted-displayedFloor)*Math.exp(-17*dt),-.06,.08);
    } else bodyFloor = repositioned || riding || dropping || landed || !dt ? displayedFloor : bodyFloor+(displayedFloor-bodyFloor)*blend(18,dt);
    root.position.set(player.x,bodyFloor,player.z);
    root.rotation.y = motion.yaw;
    facingX=Math.sin(motion.yaw);facingZ=Math.cos(motion.yaw);
    const tricks=riding ? motion.tricks : null;
    const lift=Math.max((tricks?.wheelie||0)*.57,(takeover?.pop||0)*.21);
    const spin=reducedMotion ? 0 : (tricks?.spin||0);
    // Pivot around the rear axle instead of letting the tire sink through
    // the pavement. A sliding frame points into the curve ahead of its path.
    rig.position.y=.53*Math.sin(lift)+(scooting?scooterRadius:.345)*(1-Math.cos(lift));
    rig.rotation.x = motion.slope+lift;
    rig.rotation.y = (tricks?.slip||0)+spin*2*Math.PI;
    rig.rotation.z = lean-.23*Math.sin(spin*Math.PI);
    shade.scale.set(riding ? .88 : .68,riding ? 1.83 : .45,1);
    shade.rotation.x = -Math.PI/2 + motion.slope;
    const shadeFloor=clearance && shade.visible ? groundContactY(player.x,player.z,displayedFloor-clearance) : displayedFloor;
    shade.position.y=.025+shadeFloor-bodyFloor;
    motion.dt = dt;
    motion.time += dt;
    person.update(motion,dropping || motion.jump?.onTop ? undefined : heightUnderBoot);
    if(takeover)poseTakeover();
    animateImpact(dt,player);
    updateShadow(true,motion);
  }
  function renderFlight(player, flight, visible, dt) {
    if (!airborne) {
      clearImpact();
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
  return {root, motion, avatar:person.group, scooterModel:scooter.group, reset, stop, walk, boost, stumble, clip, knockdown, crashRoll, drift, daze, events, beginTakeover, updateTakeover, get takeover(){return takeover;}, get tumbling(){return !!tumble;}, get recovering(){return !!tumble || (impact && !impact.glance && impact.age < impact.duration*.50);}, ride:bikePhysics.ride, scoot:scooterPhysics.ride, render, renderFlight};
}
