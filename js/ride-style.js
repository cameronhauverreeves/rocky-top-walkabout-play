import {createRideTricks} from './ride-tricks.js';
import {neylandLocal} from './neyland-game-day.js';

const chainSeconds=5.5;
// Crossing a plane is deliberate. Merely hovering next to a post, or moving
// between distant saved locations, can't award a field goal.
export function throughUprights(a,b){
  if(Math.abs(a.x-451)>80||Math.abs(a.z+110)>80||Math.hypot(a.x-b.x,a.z-b.z)>9)return false;
  const [from,side]=neylandLocal(a.x,a.z),[to,endSide]=neylandLocal(b.x,b.z);
  for(const end of [-54.864,54.864]){
    const t=(end-from)/(to-from);
    if(!(t>0&&t<=1))continue;
    const center=a.y+(b.y-a.y)*t+.96;
    if(Math.abs(side+(endSide-side)*t)<2.8&&center>25.17&&center<31.28)return true;
  }
  return false;
}

export function createStyleChain(onScore){
  let combo=0,total=0,left=0,boostCount=0,boostLeft=0,lastPad;
  function award(kind,label,base,airTime=0){
    combo++;
    left=chainSeconds;
    const multiplier=Math.min(5,combo),points=Math.round(base*multiplier);
    total+=points;
    onScore({kind,label,points,combo,multiplier,total,airTime});
  }
  function boost(pad){
    if(lastPad===pad&&boostLeft>0)return;
    lastPad=pad;
    // Allow more time on long straightaways than between individual tricks.
    boostLeft=9;
    if(++boostCount===3){
      boostCount=0;
      award('chain','Triple boost',250);
    }else award('boost',boostCount===2?'Double boost':'Boost strip',25);
  }
  function update(dt){
    if(left>0){
      left=Math.max(0,left-dt);
      if(!left)combo=total=0;
    }
    if(boostLeft>0){
      boostLeft=Math.max(0,boostLeft-dt);
      if(!boostLeft){boostCount=0;lastPad=null;}
    }
  }
  return {award,boost,update,get remaining(){return left/chainSeconds;},reset(){update(Infinity);}};
}

// Flight of orange and cream paper. One reusable batch for all the sparks and
// landing confetti, evicting the oldest ticket on the biggest combinations.
function streamers(T,scene){
  const count=64,material=new T.MeshBasicMaterial({toneMapped:false});
  const batch=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,count);
  const paper=new T.Object3D(),palette=['#ff8829','#ffe08b','#fff3cd'].map(c=>new T.Color(c));
  const pool=Array.from({length:count},()=>({left:0}));
  let next=0;
  batch.name='Volunteer trick confetti';batch.frustumCulled=false;batch.visible=false;
  scene.add(batch);
  function burst(p,yaw,n,trail=false){
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    for(let i=0;i<n;i++){
      const a=Math.PI*2*i/n+Math.random(),r=.9+Math.random()*2.6;
      const s=pool[next];
      next=(next+1)%count;
      s.x=p.x+.6*sin;s.y=p.y+(trail ? .11 : .6);s.z=p.z+.6*cos;
      s.dx=Math.sin(a)*r+sin*2;s.dz=Math.cos(a)*r+cos*2;
      s.dy=(trail?1:2)+Math.random()*(trail?1.5:3.5);
      s.angle=a;s.size=trail ? .059 : .111;
      s.left=(trail ? .18 : .5)+Math.random()*.19;
      s.color=palette[i%3];
    }
  }
  function update(dt,reduced){
    let live=0;
    for(const s of pool){
      if(s.left<=0)continue;
      if(reduced){s.left=0;continue;}
      s.left-=dt;
      s.x+=dt*s.dx;s.z+=dt*s.dz;s.y+=dt*s.dy;s.dy-=dt*13;
      const size=s.size*Math.min(1,Math.max(0,s.left)*6);
      paper.position.set(s.x,s.y,s.z);
      paper.rotation.set(s.angle+s.left*7,s.angle*2,s.left*11);
      paper.scale.set(size,size*.42,size*.14);
      paper.updateMatrix();
      batch.setMatrixAt(live,paper.matrix);batch.setColorAt(live++,s.color);
    }
    batch.count=live;batch.visible=live>0;
    if(live){batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;}
  }
  return {burst,update};
}

function rideControls(stage,tricks){
  const pad=document.createElement('div');
  pad.className='trick-pad';
  pad.hidden=true;
  pad.setAttribute('role','group');pad.setAttribute('aria-label','Ride controls');
  let braking=false;
  const buttons=[];
  for(const [key,name,tip] of [['J','Hop','Tap to hop, hold for wheelie'],['K','Drift','Hold while turning, release to boost'],[null,'Brake','Hold to brake']]){
    const button=document.createElement('button');
    button.type='button';button.title=tip;button.setAttribute('aria-label',tip);
    if (key) {
      button.setAttribute('aria-keyshortcuts',key);
      button.innerHTML='<kbd>'+key+'</kbd>'+name;
    } else {
      button.className='ride-brake';
      button.textContent=name;
    }
    pad.append(button);
    let heldBy;
    function press(id){
      if(heldBy!=null||pad.hidden||document.querySelector('dialog[open]'))return;
      heldBy=id;
      if(!key)braking=true;else if(key==='J')tricks.press();else tricks.drift=true;
      button.classList.add('held');
    }
    function release(id,cancel=false){
      if(heldBy==null || heldBy!==id)return;
      heldBy=null;
      if(!key)braking=false;else if(key==='J')tricks.release(cancel);else tricks.drift=false;
      button.classList.remove('held');
    }
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();button.setPointerCapture(e.pointerId);press(e.pointerId);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(type,e=>release(e.pointerId,type!=='pointerup'));
    }
    buttons.push(()=>release(heldBy,true));
    if (!key) {
      button.addEventListener('click',e=>{
        if(e.detail!==0)return;
        const pulse=Symbol();
        press(pulse);
        setTimeout(()=>release(pulse),450);
      });
      continue;
    }
    button.addEventListener('click',e=>{if(e.detail===0){press(key);release(key);}});
    window.addEventListener('keydown',e=>{
      if(e.code!=='Key'+key||e.metaKey||e.altKey||e.ctrlKey||e.repeat||e.defaultPrevented)return;
      press(key);
    });
    window.addEventListener('keyup',e=>{if(e.code==='Key'+key)release(key);});
  }
  stage.append(pad);
  function release(){for(const reset of buttons)reset();tricks.release(true);}
  function show(visible){
    if(visible===!pad.hidden)return;
    if(!visible)release();
    pad.hidden=!visible;
  }
  return {release,show,get braking(){return braking;}};
}

function createScoreDisplay(stage){
  const badge=document.createElement('div');
  badge.className='style-score';
  badge.hidden=true;
  badge.innerHTML='<b></b><span><em></em><small></small></span><i></i>';
  const [multiplier,copy,timer]=badge.children;
  const [label,total]=copy.children;
  // The compact layout stacks scores with the objective, clear of turns.
  (document.getElementById('activity-overlays') ?? stage).append(badge);
  function show(event,reduced){
    multiplier.textContent='×'+event.multiplier;
    label.textContent=event.label;
    total.textContent='+'+event.points.toLocaleString()+(event.combo>1?'  /  '+event.total.toLocaleString()+' combo':' pts');
    badge.hidden=false;
    if(!reduced)badge.animate?.([{scale:'.9'},{scale:'1.06',offset:.5},{scale:'1'}],{duration:240,easing:'ease-out'});
  }
  function tick(remaining,enabled){
    const visible=remaining>0&&enabled;
    if(visible===badge.hidden)badge.hidden=!visible;
    if(visible)timer.style.transform='scaleX('+remaining.toFixed(3)+')';
  }
  return {show,tick};
}

export function createRideStyle(T,scene,campus,traveler,{atQuarry=false,onScore=()=>{},sound=()=>null}={}){
  const stage=document.getElementById('stage');
  const display=createScoreDisplay(stage), paper=streamers(T,scene);
  let elapsed=0,goalAt=0,skidAt=0,nearAt=0,awarded=0;
  let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const recent=new WeakMap();
  const chain=createStyleChain(event=>{
    display.show(event,reduced);
    onScore(event);
    awarded=Math.max(awarded,event.multiplier);
    if(event.kind!=='boost')sound()?.styleNote(event.multiplier);
  });
  const tricks=createRideTricks(chain.award);
  traveler.motion.tricks=tricks;
  const controls=rideControls(stage,tricks);
  function collision(hit){
    const person=hit.target.kind==='person'||hit.target.kind==='rider';
    if(person && (hit.glancing||hit.speed>=2.7))chain.award('knockdown','Bowled over',75);
    else if(!person && hit.speed>=3)chain.award('crash','Fender bender',35);
  }
  function nearMiss(target){
    if(elapsed<nearAt||elapsed<(recent.get(target)??0))return;
    recent.set(target,elapsed+4);nearAt=elapsed+.33;
    chain.award('near-miss','Close call',50);
  }
  function update(dt,before,viewer,{enabled=true,reducedMotion=false}={}){
    const riding=viewer.travelMode==='scooter'||viewer.travelMode==='bike';
    reduced=reducedMotion;
    controls.show(riding&&enabled&&!viewer.stunned);
    if(enabled){
      elapsed+=dt;
      chain.update(dt);
      if(!atQuarry&&viewer.travelMode==='fly'&&goalAt<=elapsed&&throughUprights(before,viewer)){
        goalAt=elapsed+2;chain.award('uprights','Field goal!',500);
      }
      if(!reduced){
        if(awarded)paper.burst(viewer,viewer.heading,10+awarded*3);
        if(riding&&tricks.scrub>.45&&elapsed>skidAt){
          skidAt=elapsed+.04;
          paper.burst(viewer,viewer.heading,3,true);
        }
      }
      awarded=0;
    }
    paper.update(dt,reduced);
    display.tick(chain.remaining,enabled);
  }
  function reset(){
    controls.show(false);controls.release();tricks.clear();
    chain.reset();awarded=0;display.tick(0,false);paper.update(0,true);
  }
  return {update,reset,collision,nearMiss,get braking(){return controls.braking;},release:controls.release,award:chain.award,boost:chain.boost};
}
