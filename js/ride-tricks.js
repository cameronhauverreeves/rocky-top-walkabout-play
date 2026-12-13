// A tap releases a bunny hop. Hold the same control to balance on the
// rear wheel. Timers advance on physics substeps, never keyboard repeats.
const clamp = (x, low, high) => Math.max(low,Math.min(high,x));
const approach = (from,to,h,rate) => from+(to-from)*(-Math.expm1(-h*rate));
const wheelieThreshold = .19;
// A compact hop clears a bench back without adding hang time to ramps.
const hopGravity = 16.5;
export function createRideTricks(score) {
  let held=false, drifting=false, heldTime=0, queued=false, cooldown=0, air;
  let wheelRun=0, driftAngle=0, driftTime=0, lastTurn=0;
  const state = {wheelie:0, slip:0, suspension:0, scrub:0, airTime:0, spin:0,
    get hopGravity(){ return air?.kind==='jump' ? hopGravity : undefined; },
    get liftHeight(){ return air ? clamp(air.player.floorY-air.floor,0,1.8) : 0; },
    press,release,clear,beforeRoll,afterRoll,inAir,landed,
    stairSurf(drop) {
      state.suspension=Math.max(state.suspension,.65);
      score('stairs','Stair surf',drop>=2?150:100);
    },
    set drift(value){ drifting=value; }};
  function press() { if(!held) { held=true; heldTime=0; } }
  function release(cancel=false) {
    queued=!cancel && held && heldTime<wheelieThreshold;
    held=false;
    if(cancel)drifting=false;
  }
  function clear() {
    release(true);
    heldTime=wheelRun=driftAngle=driftTime=lastTurn=cooldown=0;
    state.wheelie=state.slip=state.suspension=state.scrub=state.airTime=state.spin=0;
    air=null;
  }
  function takeoff(player,motion,up,kind){
    air={kind, player, distance:0, floor:player.floorY, surface:motion.surface};
    state.airTime=driftAngle=driftTime=0;
    player.fallSpeed=-up;
  }
  function beforeRoll(player,motion,campus,h,turn,brake,pedal=0){
    const speed=motion.speed;
    cooldown=Math.max(0,cooldown-h);
    state.suspension*=Math.exp(-11*h);
    if(held)heldTime+=h;
    const hop=queued && !cooldown && !brake && speed>=0 && (speed>0 || pedal>0);
    queued=false;
    if(hop){
      // A rider pressing forward against a bench can hop away from
      // rest. With no throttle a hop never adds forward speed.
      const launchSpeed=Math.max(speed,3.8*pedal);
      const rise=6.25+Math.min(.25,launchSpeed*.015);
      const roof=campus.flightCeiling?.(player.x,player.z,player.floorY);
      const room=roof==null ? Infinity : roof-player.floorY-2.1;
      if(room>.14){
        motion.speed=launchSpeed;
        takeoff(player,motion,Math.min(rise,Math.sqrt(2*hopGravity*room)),'jump');
        return;
      }
    }
    const skid=drifting && !brake && speed>3.4 && Math.abs(turn)>.22;
    const lift=held && heldTime>=wheelieThreshold && !skid && !brake && speed>1.3;
    state.wheelie=approach(state.wheelie,lift ? clamp((speed-1)/2,0,1):0,h,10);
    if(lift) {
      wheelRun+=speed*h;
      if(wheelRun>=9){
        score('wheelie','Wheelie',75);
        wheelRun-=9;
      }
    } else wheelRun=0;
    // Initiating a skid costs speed. Stay on the same lock through the bend
    // and release to convert that scrub into a short exit boost.
    const side=Math.sign(turn);
    if(skid){
      if(side!==lastTurn)driftTime=driftAngle=0;
      lastTurn=side;
      driftTime+=h;
      driftAngle+=Math.abs(turn)*h;
    }else{
      if(!brake && speed>3 && driftTime>=.45 && driftAngle>.32){
        score('drift',driftAngle>1.3?'Power slide':'Drift',driftAngle>1.3?150:90);
        motion.boostTime=Math.max(motion.boostTime||0,.62);
      }
      driftTime=driftAngle=0;
    }
    state.scrub=approach(state.scrub,skid?Math.abs(turn):0,h,10);
    state.slip=approach(state.slip,skid?-.46*turn:0,h,10);
  }
  function afterRoll(player,motion,campus,x,z,h){
    const speed=motion.speed;
    if(speed>3.2 && !cooldown && campus.rampCrossing?.(x,z,player.x,player.z,player.floorY)){
      // Release both wheels at the crest, transferring a share of forward
      // momentum into vertical speed, with a small push from the kicker.
      const up=clamp(speed*.29+1.75,3.75,6.6);
      motion.speed*=.946;
      takeoff(player,motion,up,'ramp');
      // A fast takeoff leaves time for a full turn. Tuck through the apex,
      // then straighten both wheels before the predicted flat landing.
      if(speed>=12)air.spinDuration=1.48*up/9.81;
    }
    if(player.fallSpeed!=null)inAir(player,motion,h);
  }
  function inAir(player,motion,h){
    queued=false;
    if(held)heldTime+=h;
    if(!air) takeoff(player,motion,-player.fallSpeed,'ledge');
    air.distance+=Math.abs(motion.speed)*h;
    state.airTime+=h;
    if(air.spinDuration){
      const t=Math.min(1,state.airTime/air.spinDuration);
      state.spin=t*t*(3-2*t);
    }
    state.wheelie*=Math.exp(-5*h);
    state.scrub=0;
    state.slip*=Math.exp(-5*h);
  }
  function landed(player,motion,campus){
    if(!air || player.fallSpeed!=null)return;
    const {kind,surface,distance,floor}=air, duration=state.airTime, completedSpin=state.spin===1;
    state.airTime=state.spin=0;
    air=null;cooldown=.22;
    state.suspension=clamp(duration,0,1);
    if(duration<.24 || motion.speed<1.8 || distance<1.35)return;
    const stairs=surface==='steps' || campus.bikeSurface(player.x,player.z,player.floorY)==='steps';
    if(completedSpin)score('spin','Rocky Top 360',250,duration);
    else if(stairs)score('stairs','Stair skip',100,duration);
    else if(kind==='ramp')score('ramp','Ramp launch',distance>14?175:125,duration);
    else if(distance>=11||floor-player.floorY>2)score('long-jump','Big air',150,duration);
    else score('jump',kind==='ledge'?'Clean landing':'Bunny hop',50,duration);
  }
  return state;
}
