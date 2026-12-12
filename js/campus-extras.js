import {parkedCarBlocks} from './parked-cars.js';
import {routePose} from './traffic-routes.js';
import {createHound} from './bluehound.js';
import {createOctoberAir} from './october-air.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// The meter and the dotted flight path share a release error. A close miss
// can still land on the board. The opponent's board is 68 cm wide.
export function tossResult(error){
  const miss=Math.abs(error);
  if(miss<.135)return {points:3,offset:0,call:'Swish!'};
  if(miss<.5)return {points:1,offset:Math.sign(error)*(.085+.34*miss),call:'On the board'};
  return {points:0,offset:Math.sign(error)*(.42+.43*miss),call:'Wide!'};
}

function cornhole(T,scene,player,announce,award,reset){
  const lane=scene.userData.tailgateLane;
  if(!lane)return null;
  const {group,targets}=lane;
  const bag=new T.Mesh(new T.BoxGeometry(.15,.065,.15),new T.MeshLambertMaterial({color:'#fff1db'}));
  const aim=new T.InstancedMesh(new T.SphereGeometry(.043,6,4),new T.MeshBasicMaterial(),15);
  bag.name='Davy’s canvas bag';aim.name='Projected cornhole toss';
  aim.frustumCulled=false;aim.visible=bag.visible=false;
  group.add(bag,aim);
  const matrix=new T.Matrix4(),position=new T.Vector3();
  let match=null,cooldown=0;
  function available(){
    return cooldown<=0 && distance(player,lane)<5.5 && Math.abs(player.floorY-targets[0].y)<2.2;
  }
  function cancel(){
    match=null;
    lane.joined=aim.visible=bag.visible=false;
    lane.bag.visible=true;
  }
  function prompt(){
    if(!match)return available()?'Play cornhole':'';
    if(match.shot)return 'Cornhole · '+match.score+' pts';
    const step=Math.round(match.error*4)+4;
    const ticks=['·','·','·','·','◆','·','·','·','·'];
    ticks[step]=step===4?'★':'●';
    return 'Toss '+(match.round+1)+'/3  '+ticks.join('');
  }
  function interact(){
    if(!match){
      if(!available())return false;
      const target=distance(player,targets[0])>distance(player,targets[1])?targets[0]:targets[1];
      match={target,round:0,score:0,elapsed:0,error:-1};
      lane.joined=true;
      lane.bag.visible=false;
      player.yaw=Math.atan2(player.x-target.x,player.z-target.z);
      player.pitch=-.18;
      reset();
      announce('Three bags · Throw when the center star lights up');
    }else if(!match.shot){
      const {target,error}=match;
      const result=tossResult(error);
      const dx=target.x-player.x,dz=target.z-player.z,length=Math.hypot(dx,dz)||1;
      match.shot={...result,start:[player.x-dz*.25/length,player.floorY+1.18,player.z+dx*.25/length],
        end:[target.x+result.offset*lane.dz,target.y+(result.points?0:-.19),target.z-result.offset*lane.dx],time:0};
    }
    return true;
  }
  function update(dt,viewer,rm){
    cooldown=Math.max(0,cooldown-dt);
    if(!match)return;
    if(!available()||viewer.travelMode!=='walk'||viewer.stunned){cancel();return;}
    const {target,shot}=match;
    aim.visible=!shot;bag.visible=!!shot;
    if(!shot){
      match.elapsed+=dt;
      const t=match.elapsed*(1.75+match.round*.36)*(rm?.65:1);
      // Ease around center long enough for the star to stay on the HUD
      // across several display refreshes, even on slower phones.
      const wave=-Math.cos(t);
      const err=match.error=wave*Math.abs(wave)**.72;
      const offset=tossResult(err).offset;
      aim.material.color.set(!offset?'#86ef9b':'#ffc166');
      for(let i=0;i<aim.count;i++){
        const f=(i+1)/aim.count;
        position.set(player.x,player.floorY+1.2,player.z);
        position.x+=(target.x+offset*lane.dz-player.x)*f;
        position.z+=(target.z-offset*lane.dx-player.z)*f;
        position.y+=(target.y-position.y)*f+5*f*(1-f);
        aim.setMatrixAt(i,matrix.makeTranslation(position.x,position.y,position.z));
      }
      aim.instanceMatrix.needsUpdate=true;
      return;
    }
    shot.time+=dt;
    const f=clamp(shot.time/(rm?.32:.97));
    bag.position.fromArray(shot.start).lerp(position.fromArray(shot.end),f);
    bag.position.y+=5*f*(1-f);
    bag.rotation.x=rm?0:f*Math.PI*2;
    if(f===1 && !shot.landed){
      shot.landed=true;
      match.score+=shot.points;
      announce(shot.call+' · '+match.score+' points');
    }
    if(f===1&&shot.points===3)bag.position.y-=clamp((shot.time-.97)*7)*.19;
    if(shot.time>1.45){
      if(++match.round===3){
        const total=match.score;
        cancel();cooldown=7;
        announce((total===9?'Perfect game!':'Tailgate cornhole')+' · '+total+' / 9');
        if(total)award({id:'cornhole',points:total*25,label:'Tailgate cornhole'});
      }else Object.assign(match,{elapsed:0,error:-1,shot:null});
    }
  }
  return {update,prompt,interact,cancel,get playing(){return !!match;}};
}

// Sit in the existing shuttle. The same vehicle and lane govern the door,
// passengers, pose, suspension, braking, and exit locations.
function shuttle(scene,campus,traffic,player,announce,award,reset){
  const bus=traffic?.bus;
  if(!bus)return null;
  const stop=routePose(bus.route,bus.route.stop);
  let aboard=false,origin=null,heading=0,earned=false,meters=0,waiting=false;
  function door(){
    return {x:bus.x-Math.cos(bus.yaw)*1.25+Math.sin(bus.yaw)*3.68,
      z:bus.z+Math.sin(bus.yaw)*1.25+Math.cos(bus.yaw)*3.68};
  }
  const stopY=campus.surfaceHeight(stop.x,stop.z);
  const atStop=()=>distance(player,stop)<11 && Math.abs(player.floorY-stopY)<5;
  function boardable(){
    return distance(door(),player)<6.3&&Math.abs(bus.y-player.floorY)<2.6 ||
      bus.holding&&atStop();
  }
  function prompt(){
    if(aboard)return 'Exit shuttle';
    if(boardable())return 'Board shuttle';
    if(atStop())return waiting?'Cancel shuttle request':'Call shuttle';
    return '';
  }
  function leave(){
    waiting=false;
    if(!aboard)return;
    // Check the curb, then the opposite verge. Never place Davy over a
    // barrier, in a parked vehicle, on a bridge deck or inside a building.
    let landing;
    const fx=Math.sin(bus.yaw),fz=Math.cos(bus.yaw);
    outer:for(const side of [4.75,3.9,5.6,3,6.4,-5,-6.2])for(const forward of [3.4,1.2,-1,-3.4]){
      const x=bus.x-fz*side+fx*forward,z=bus.z+fx*side+fz*forward;
      const y=campus.surfaceHeight(x,z,bus.y);
      if(!Number.isFinite(y)||Math.abs(y-bus.y)>1.35||!campus.canStand(x,z,y)||parkedCarBlocks(scene,x,z,y))continue;
      if(traffic.targets().some(o=>o!==bus&&o.kind!=='person'&&Math.hypot(x-o.x,z-o.z)<(o.halfLength??2.4)+.5))continue;
      landing={x,z,floorY:y};break outer;
    }
    Object.assign(player,landing??origin,{yaw:heading,pitch:.03,altitude:0});
    aboard=bus.passenger=false;
    reset();
  }
  function board(){
    waiting=false;
    origin={x:player.x,z:player.z,floorY:player.floorY};
    aboard=bus.passenger=true;
    heading=bus.yaw+Math.PI;
    meters=0;
    reset();
    announce('Volunteer shuttle · Exit whenever you like');
  }
  function interact(){
    if(aboard){leave();return true;}
    if(boardable()){board();return true;}
    if(!atStop())return false;
    waiting=!waiting;
    if(waiting)traffic.callBus();
    announce(waiting?'Shuttle requested · Stay near the stop':'Request cancelled');
    return true;
  }
  function update(dt,viewer,reduced){
    if(waiting){
      if(!atStop()||viewer.travelMode!=='walk'||viewer.stunned)waiting=false;
      else if(bus.holding)board();
      else if(reduced)traffic.callBus(true);
    }
    if(!aboard)return;
    meters+=dt*bus.speed;
    if(!earned&&meters>75){
      earned=true;
      award({id:'bus',points:80,label:'Campus commuter'});
      announce('Campus commuter · 75 m on the shuttle');
    }
    const a=bus.yaw+Math.PI-heading;
    heading+=Math.atan2(Math.sin(a),Math.cos(a))*(-Math.expm1(-dt*6));
    Object.assign(player,{x:bus.x,z:bus.z,floorY:bus.y,yaw:heading});
  }
  function camera(camera){
    // Lead the view into the next turn. Mount the lens at roof level under
    // overpasses, and pull back to show the whole bus on open streets.
    const x=Math.sin(heading),z=Math.cos(heading);
    const bridge=campus.surfaceHeight(bus.x,bus.z)>bus.y+3.6;
    if(bridge){
      camera.position.set(bus.x-x*5.2,bus.y+2.25,bus.z-z*5.2);
      camera.lookAt(bus.x-x*20,bus.y+2.15,bus.z-z*20);
    }else{
      camera.position.set(bus.x+x*11.2,bus.y+5.8,bus.z+z*11.2);
      camera.lookAt(bus.x-x*4,bus.y+1.1,bus.z-z*4);
    }
  }
  return {interact,leave,prompt,update,camera,get aboard(){return aboard;}};
}

export function createCampusExtras(T,scene,campus,{traffic,player,announce=()=>{},resetTraveler,quarry=false,onAward=()=>{}}){
  const game=cornhole(T,scene,player,announce,onAward,resetTraveler);
  const bus=shuttle(scene,campus,traffic,player,announce,onAward,resetTraveler);
  const hound=createHound(T,scene,campus,{quarry,player,announce,award:onAward});
  const breeze=createOctoberAir(T,scene,campus,quarry);
  let reducedMotion=false;
  function witness(point){if(!reducedMotion)scene.userData.witness?.(point??player);}
  return {
    prompt:()=>bus?.prompt()||game?.prompt()||hound.prompt(),
    interact:()=>!!(bus?.interact()||game?.interact()||hound.interact()),
    update(dt,viewer,reduced){
      reducedMotion=reduced;
      bus?.update(dt,viewer,reduced);
      game?.update(dt,viewer,reduced);
      hound.update(dt,viewer,reduced);
      breeze(dt,viewer,reduced);
    },
    impact:witness,theft:witness,
    get playing(){return !!game?.playing;},
    get onBus(){return !!bus?.aboard;},
    camera(camera){bus?.camera(camera);},
    leave(){bus?.leave();game?.cancel();}
  };
}
