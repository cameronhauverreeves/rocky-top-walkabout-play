import {makeBoostSound} from './ride-boost-audio.js';
import {makeCrashSound} from './crash-audio.js';
import {recordedRate,soundClips} from './campus-audio-clips.js';
import {hperLocal,hperPoint} from './hper.js';
import {racketContacts} from './hper-rallies.js';
import {createTailgateRadio,radioSpeaker} from './tailgate-radio.js';
export const tailgateRadioOn=false;

const limit = (n,min,max)=>Math.max(min,Math.min(max,n));
function falloff(distance,near,far) {
  const amount=limit((far-distance)/(far-near),0,1);
  return amount*amount*(3-2*amount);
}
// Mapped campus shore, south to north, in the same local metres as the rider.
const riverEdge=[[473,640],[495,525],[525,425],[562,325],[584,225],[611,125],[643,25],[684,-75],
  [745,-175],[811,-270],[880,-350],[975,-440]];
function shorePoint(x,z) {
  let best=Infinity,px=0,pz=0;
  for(let i=1;i<riverEdge.length;i++){
    const [ax,az]=riverEdge[i-1], [bx,bz]=riverEdge[i],dx=bx-ax,dz=bz-az;
    const t=limit(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
    const nx=ax+t*dx,nz=az+t*dz,d=(nx-x)**2+(nz-z)**2;
    if(d<best){best=d;px=nx;pz=nz;}
  }
  return [px,pz];
}
const nearDoor=hperPoint(.5,9);
const gymDoor={x:nearDoor[0],y:44.9,z:nearDoor[1]};
const fallsPoint={x:168.4,y:34,z:-140.18};
const tower={x:361.5,y:78,z:-391.5};
// The two long sides of the stands and the north end behind Gate 21.
const stands=[{x:406,y:39,z:-77},{x:496,y:39,z:-143}];
const drums={x:391,y:40,z:-176};
const snareBeat=[0,0,0,.30,.85,0,0,.19,0,.40,0,0,.96,0,.38,.24];
const tenorBeat=[0,0,.64,0,0,0,.46,0,.67,0,.45,0,0,.63,0,0];

// A single context for the visit. Browser audio is only requested from unlock
// during a real interaction. An unsupported/blocked context leaves play usable.
export function createCampusAudio({quarry=false}={}) {
  let context,master,bank,tireLoop,loading,echo,footsteps,bandBus,bandFilter,radio;
  let motorWave,motor;
  let muted=false,paused=false,pageGone=false,playing=true,activated=false,volume=1;
  let suspendTimer,clock=-1,lastStep=0,stepDistance=0,stepNumber=0,lastMode='',lastX,lastZ;
  let nextMix=0,nextVoice=0,nextBird=0,nextBell=0,nextBeat=0,beat=0,oldGameTime;
  let bandLevel=0,portalLevel=0,inGym=false,bridgeEcho=0;
  let nextPose=0,landmarkCue=null,shortCue=null,cueText='';
  const layers=new Map(),shots=new Set(),boostSounds=new Map(),crashSounds=new Map();
  const silent=()=>muted||paused||!playing||pageGone||globalThis.document?.hidden;
  const panNode=()=>context.createStereoPanner?.()??context.createGain();
  function approach(param,value,time=.08) {
    if(param)param.setTargetAtTime(value,context.currentTime,time);
  }
  function place(node,x,y,z){
    if(node.positionX){
      node.positionX.value=x;node.positionY.value=y;node.positionZ.value=z;
    }else node.setPosition(x,y,z);
  }
  function emitter(point){
    const node=context.createPanner();
    node.panningModel='HRTF';
    // Distance is set in the mix, including height, indoor filtering and range.
    node.rolloffFactor=0;
    place(node,point.x,point.y,point.z);
    return node;
  }
  function listen(x,y,z,yaw,forward,up){
    const listener=context.listener,fx=forward?.x??-Math.sin(yaw),fy=forward?.y??0,fz=forward?.z??-Math.cos(yaw);
    const ux=up?.x??0,uy=up?.y??1,uz=up?.z??0;
    place(listener,x,y,z);
    if(listener.forwardX){
      listener.forwardX.value=fx;listener.forwardY.value=fy;listener.forwardZ.value=fz;
      listener.upX.value=ux;listener.upY.value=uy;listener.upZ.value=uz;
    }else listener.setOrientation(fx,fy,fz,ux,uy,uz);
  }
  function init() {
    const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
    if(!Audio)return false;
    context=new Audio({latencyHint:'interactive'});
    master=context.createGain();master.gain.value=0;
    const compressor=context.createDynamicsCompressor();
    compressor.threshold.value=-19;compressor.knee.value=8;compressor.ratio.value=4;
    compressor.attack.value=.006;compressor.release.value=.18;
    master.connect(compressor);compressor.connect(context.destination);
    footsteps=context.createBiquadFilter();
    footsteps.type='lowpass';footsteps.frequency.value=1550;footsteps.Q.value=.55;
    footsteps.connect(master);
    bandBus=context.createGain();bandBus.gain.value=0;
    bandFilter=context.createBiquadFilter();bandFilter.type='lowpass';bandFilter.Q.value=.57;
    const bandEmitter=emitter(drums);
    bandBus.connect(bandFilter);bandFilter.connect(bandEmitter);bandEmitter.connect(master);
    echo=context.createDelay(.25);echo.delayTime.value=.097;
    const echoFilter=context.createBiquadFilter();echoFilter.type='lowpass';echoFilter.frequency.value=1780;
    echo.connect(echoFilter);echoFilter.connect(master);
    // The Fulmer tailgate radio is switched off: the streamed track did not
    // sound like Rocky Top, and the real song is not ours to play.
    if(!quarry&&tailgateRadioOn){radio=createTailgateRadio();radio.setVolume(volume);}
    return true;
  }
  async function loadBank(){
    const response=await fetch('./assets/campus-sounds.mp3');
    if(!response.ok)throw new Error('Campus audio is unavailable');
    bank=await context.decodeAudioData(await response.arrayBuffer());
    // Overlap the ends of the tire recording so its repeat has no audible seam.
    const [offset,length]=soundClips.tires, rate=bank.sampleRate;
    const trim=Math.round(.05*rate), overlap=Math.round(.10*rate);
    const frames=Math.round(length*rate/recordedRate)-2*trim-overlap;
    const start=Math.round(offset*rate/recordedRate)+trim;
    const samples=bank.getChannelData(0).subarray(start);
    tireLoop=context.createBuffer(1,frames,rate);
    const tire=tireLoop.getChannelData(0);
    tire.set(samples.subarray(0,frames));
    for(let i=0;i<overlap;i++){
      const angle=i/(overlap-1)*Math.PI/2;
      tire[i]=samples[frames+i]*Math.cos(angle)+samples[i]*Math.sin(angle);
    }
  }
  function one(kind,gain,location=0,at=context.currentTime,rate=1,bus=master,reflect=0,label) {
    if(gain<.002)return;
    const source=context.createBufferSource(), fader=context.createGain();
    const [start,length]=soundClips[kind];
    source.buffer=bank;source.playbackRate.value=rate;fader.gain.value=gain;
    source.connect(fader);
    const point=typeof location==='object';
    const stereo=point?emitter(location):Math.abs(location)>.025?panNode():null;
    if(stereo){if(stereo.pan)stereo.pan.value=location;fader.connect(stereo);stereo.connect(bus);}
    else fader.connect(bus);
    const send=reflect>.01?context.createGain():null;
    if(send){send.gain.value=reflect;fader.connect(send);send.connect(echo);}
    shots.add(source);
    source.onended=()=>{
      source.onended=null;shots.delete(source);source.disconnect();fader.disconnect();stereo?.disconnect();send?.disconnect();
    };
    source.start(at,start/recordedRate,length/recordedRate);
    if(label && gain>.016 && (!shortCue || shortCue.until<context.currentTime || shortCue.gain<=gain))
      shortCue={name:label,point:location,gain,until:at+Math.max(1.2,length/(recordedRate*rate))};
  }
  // Start loops within earshot and retire them once they have faded out.
  function bed(name,kind,gain,point=null,cutoff=4500) {
    let layer=layers.get(name);
    const now=context.currentTime;
    if(!layer){
      if(gain<.001)return;
      const source=context.createBufferSource(), fader=context.createGain(),stereo=point?emitter(point):null;
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.Q.value=.55;
      filter.frequency.value=cutoff;fader.gain.value=0;
      const [start,length]=soundClips[kind];
      source.buffer=kind==='tires'?tireLoop:bank;source.loop=true;
      source.loopStart=kind==='tires'?0:start/recordedRate;
      source.loopEnd=kind==='tires'?tireLoop.duration:(start+length)/recordedRate;
      source.connect(filter);filter.connect(fader);
      if(stereo){fader.connect(stereo);stereo.connect(master);}else fader.connect(master);
      source.start(now,source.loopStart+Math.random()*(source.loopEnd-source.loopStart));
      layer={source,fader,stereo,filter,last:now};
      layers.set(name,layer);
    }
    if(gain>.001)layer.last=now;
    if(now-layer.last>1.25){
      layer.source.stop();layer.source.disconnect();layer.fader.disconnect();
      layer.stereo?.disconnect();layer.filter.disconnect();layers.delete(name);return;
    }
    approach(layer.fader.gain,gain,.18);
    if(layer.stereo && point)place(layer.stereo,point.x,point.y,point.z);
    approach(layer.filter.frequency,cutoff,.17);
  }
  function releaseMotor(){
    if(!motor)return;
    const {tone,level}=motor;
    motor=null;
    approach(level.gain,0,.045);
    tone.onended=()=>{tone.disconnect();level.disconnect();};
    tone.stop(context.currentTime+.32);
  }
  function mixMotor(speed,power){
    const load=limit(power,0,1)*limit((speed-.18)/1.8,0,1);
    if(load<.01){releaseMotor();return;}
    const pace=limit(speed/15.65,0,1);
    const frequency=84+176*pace;
    if(!motor){
      // Soft electrical harmonics share one phase, like a single spinning hub.
      motorWave??=context.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.28,.07,.14,.035]));
      const tone=context.createOscillator(),level=context.createGain();
      tone.setPeriodicWave(motorWave);tone.frequency.value=frequency;
      level.gain.value=0;tone.connect(level);level.connect(master);
      tone.start();motor={tone,level};
    }
    approach(motor.tone.frequency,frequency,.10);
    approach(motor.level.gain,load*(.020+.007*pace),.065);
  }
  function resetCues() {
    clock=-1;nextPose=0;stepDistance=0;oldGameTime=undefined;lastX=undefined;lastZ=undefined;
    shortCue=null;landmarkCue=null;cueText='';
    for(const source of shots)try{source.stop(context.currentTime+.045);}catch{}
    for(const layer of layers.values())approach(layer.fader.gain,0,.014);
    releaseMotor();
    if(bandBus)approach(bandBus.gain,0,.015);
  }
  function sync() {
    clearTimeout(suspendTimer);
    if(!context||!activated)return;
    radio?.setPaused(silent()||!volume);
    if(silent()){
      approach(master.gain,0,.012);resetCues();
      suspendTimer=setTimeout(()=>{if(silent()&&context.state==='running')context.suspend().catch(()=>{});},90);
    } else {
      if(context.state!=='running')context.resume().catch(()=>{});
      approach(master.gain,.72*volume,.09);
    }
  }
  async function unlock() {
    if(muted||pageGone||globalThis.document?.hidden)return false;
    try {
      if(!context&&!init())return false;
      if(activated&&bank&&context.state==='running')return true;
      // Call resume without waiting for a timer, fetch or other user-activation boundary.
      const ready=context.state==='running'?null:context.resume();
      activated=true;sync();
      if(!bank&&!loading)loading=loadBank().finally(()=>{loading=null;});
      await Promise.all([ready,loading]);
      return true;
    } catch {return false;}
  }
  function setPaused(value){value=!!value;if(paused!==value){paused=value;sync();}}
  function setMuted(value){value=!!value;if(muted!==value){muted=value;sync();}}
  function setVolume(value){
    if(!Number.isFinite(value))return;
    volume=limit(value,0,1);
    radio?.setVolume(volume);
    radio?.setPaused(silent()||!volume);
    if(master&&!silent())approach(master.gain,.72*volume,.05);
  }
  globalThis.document?.addEventListener('visibilitychange',sync);
  globalThis.addEventListener?.('pagehide',()=>{pageGone=true;sync();});
  globalThis.addEventListener?.('pageshow',()=>{pageGone=false;sync();});

  function update(dt,state) {
    if(state.active!==undefined&&playing!==!!state.active){playing=!!state.active;sync();}
    if(!activated||!bank||silent()||context.state!=='running')return;
    const {x,z,y=40,yaw=0,surface='paved',travelMode='walk'}=state;
    if(!Number.isFinite(x+z+y+yaw))return;
    const speed=Math.min(70,Math.abs(state.speed)||0),now=context.currentTime;
    const flight=travelMode==='fly', rolling=travelMode==='scooter'||travelMode==='bike';
    let stride=Number.isFinite(lastX)?Math.hypot(x-lastX,z-lastZ):0;
    if(stride>Math.max(10,dt*80)){resetCues();stride=0;}
    lastX=x;lastZ=z;
    if(clock<0) {
      nextMix=now;nextVoice=now+.7;nextBird=now+2+Math.random()*4;
      nextBell=now+11+Math.random()*12;nextBeat=now;beat=0;
    }
    clock=now;
    const earY=y+1.65;
    const dist=p=>Math.hypot(p.x-x,p.z-z,p.y-earY);
    if(now>=nextPose){
      listen(x,earY,z,yaw,state.forward,state.up);
      nextPose=now+1/35;
    }
    const gameTime=state.time??(globalThis.performance.now()/1000);
    if(now>=nextMix) {
      nextMix=now+.09;
      const previous=landmarkCue?.name;
      landmarkCue=null;
      function markLandmark(name,point,gain){
        if(previous===name)gain*=1.16;
        if(gain>.016 && (!landmarkCue||gain>landmarkCue.gain))landmarkCue={name,point,gain};
      }
      const radioLevel=volume>0?radio?.update(x,earY,z):0;
      if(radioLevel)markLandmark('Rocky Top at the tailgate',radioSpeaker,radioLevel*.19);
      let falls=0,river=0,riverPoint;
      let gymLocal;
      if(!quarry){
        falls=falloff(dist(fallsPoint),2,26);
        if(x>385){
          const [rx,rz]=shorePoint(x,z);
          riverPoint={x:rx,y:8,z:rz};river=falloff(dist(riverPoint),3,36);
        }
        gymLocal=hperLocal(x,z);
      }
      inGym=!quarry&&(state.insideGym??(gymLocal[0]<0&&gymLocal[0]>-35&&gymLocal[1]>-24&&gymLocal[1]<29))&&Math.abs(y-46)<10;
      const outdoorGain=(inGym || state.insideLobby) ? .09 : 1;
      portalLevel=quarry||inGym||gymLocal[0]<-0.9?0:falloff(dist(gymDoor),1,22);
      if(!quarry)for(const [index,stand] of stands.entries()){
        const crowd=falloff(dist(stand),25,120)*outdoorGain;
        bed('stand'+index,'crowd',crowd*.040,stand,690+crowd*1600);
        markLandmark('Neyland crowd',stand,crowd*.040);
      }
      const indoors=inGym||state.insideLobby;
      const fallsGain=indoors?0:falls*.055,riverGain=indoors?0:river*.045;
      bed('falls','falls',fallsGain,fallsPoint,1000+falls*2500);
      bed('river','river',riverGain,riverPoint,700+river*1400);
      markLandmark('Blueberry Falls',fallsPoint,fallsGain);
      markLandmark('Tennessee River',riverPoint,riverGain);
      const flightWind=flight&&!indoors ? .024*(1-falloff(speed,8,34)) : 0;
      bed('wind','leaves',flightWind,null,1700);
      const grounded=!state.airborne&&!flight;
      const roll=grounded&&rolling?Math.min(1,speed/8):0;
      const soft=surface==='grass'||surface==='loose';
      bed('wheels','tires',roll*(soft?.034:.019),null,soft?1250:790+Math.min(450,speed*28));
      mixMotor(speed,grounded&&travelMode==='scooter'?(state.motorPower??0):0);
      const dx=x-287.12,dz=z+317.06;
      // The underside of the Hesler–Austin Peay connector is 50.82m above the datum.
      const across=dx*.891-dz*.454,along=dx*.454+dz*.891;
      bridgeEcho=quarry||y>51?0:falloff(Math.abs(across),2.5,8)*falloff(Math.abs(along),6.9,13);
      bandLevel=quarry?0:falloff(dist(drums),15,220)*outdoorGain;
      const drumGain=bandLevel**1.65*.35;
      approach(bandBus.gain,drumGain,.16);
      approach(bandFilter.frequency,380+bandLevel**2*4300,.14);
      markLandmark('Gate 21 drums',drums,drumGain*.27);
    }
    if(travelMode!==lastMode){stepDistance=0;lastMode=travelMode;}
    if(!state.airborne&&travelMode==='walk'&&stride>0){
      stepDistance+=stride;
      const soft=surface==='grass'||surface==='loose';
      const distance=limit(.79+.088*speed,.80,1.68);
      if(stepDistance>=distance&&now-lastStep>.30){
        stepDistance%=distance;lastStep=now;stepNumber++;
        const pan=stepNumber%2?.14:-.14,rate=.91+Math.random()*.17;
        const kind=surface==='grass'?'turf':surface==='loose'?'gravel':'sole';
        const weight=(soft?.033:.043)*(.82+Math.random()*.23);
        one(kind,weight,pan*.4,now,rate,footsteps,bridgeEcho*.09+(inGym?.04:0));
      }
    }
    if(!quarry&&(inGym||portalLevel>.045)&&oldGameTime!==undefined){
      racketContacts(oldGameTime,gameTime,(u,v,height)=>{
        const [px,pz]=hperPoint(u,v);
        const contact={x:px,y:43.18+height,z:pz};
        const indoor=falloff(dist(contact),1,24);
        const strength=inGym?indoor*.12:portalLevel*(.020+.018*falloff(Math.hypot(u,v-9),5,35));
        one('racket',strength,inGym?contact:gymDoor,now,.90+Math.random()*.21,master,.14,'HPER badminton');
      });
    }
    oldGameTime=gameTime;
    if(now>=nextVoice){
      nextVoice=now+2.5+Math.random()*3;
      const p=state.voices?.[0];
      if(p&&!inGym&&!state.insideLobby){
        const gain=falloff(dist(p),1,17)*.09;
        one(Math.random()<.54?'voice0':'voice1',gain,p,now,.91+Math.random()*.20,master,0,'People talking');
      }
    }
    if(now>=nextBird){
      nextBird=now+7+Math.random()*(quarry?9:15);
      if(!inGym&&!state.insideLobby&&!flight&&bandLevel<.68){
        let nearest=28**2,perch=null;
        for(const p of state.birdPerches??[]){
          const d=(p.x-x)**2+(p.z-z)**2+(p.y-earY)**2;
          if(d<nearest){nearest=d;perch=p;}
        }
        if(perch)one('bird',falloff(Math.sqrt(nearest),3,28)*.032,perch,now,.82+Math.random()*.35,master,0,'Bird in a tree');
      }
    }
    if(!quarry&&now>=nextBell){
      nextBell=now+83+Math.random()*45;
      const bell=falloff(dist(tower),22,300)*((inGym || state.insideLobby) ? .08 : 1);
      if(bell>.01){
        one('bell',bell*.077,tower,now,1,master,0,'Ayres bells');
        one('bell',bell*.062,tower,now+1.12,.75,master,0,'Ayres bells');
      }
    }
    // Original four-bar battery phrase at 105 bpm. Schedule ahead on the
    // audio clock so frame rate and display refresh do not set the tempo.
    if(bandLevel>.015){
      if(nextBeat<now-.12)nextBeat=now;
      while(nextBeat<now+.26){
        const tick=beat%16,bar=Math.floor(beat/16)%4,at=Math.max(nextBeat,now);
        if(tick===0||tick===8||bar===2&&tick===10)one('bass',tick===0?.37:.25,0,at,tick===8?.85:1,bandBus);
        const snare=snareBeat[tick];
        if(snare)one('snare',snare*.33,.07,at,1+(bar%2)*.04,bandBus);
        const tenor=tenorBeat[tick];
        if(tenor)one('tenor',tenor*.28,-.10,at,[.89,1.18,1,.74][(tick+bar)%4],bandBus);
        if(bar===3&&tick>=13)one('snare',.10+(tick-13)*.035,.10,at+.054,1.08,bandBus);
        beat=(beat+1)%64;nextBeat+=60/105/4;
      }
    }
    const cue=shortCue?.until>now && shortCue.gain>=(landmarkCue?.gain??0)?shortCue:landmarkCue;
    if(cue && volume>0){
      const dx=cue.point.x-x,dz=cue.point.z-z;
      const side=dx*Math.cos(yaw)-dz*Math.sin(yaw),ahead=-dx*Math.sin(yaw)-dz*Math.cos(yaw);
      const direction=Math.hypot(dx,dz)<1?'here':Math.abs(side)>Math.abs(ahead)?(side>0?'right':'left'):(ahead>0?'ahead':'behind');
      cueText=cue.name+' · '+direction;
    }else cueText='';
  }
  function rideBoost(vehicle){
    if(!activated||silent()||!volume||context?.state!=='running')return;
    if(!boostSounds.has(vehicle)){
      const samples=makeBoostSound(22050,vehicle);
      const buffer=context.createBuffer(1,samples.length,22050);
      buffer.getChannelData(0).set(samples);
      boostSounds.set(vehicle,buffer);
    }
    const source=context.createBufferSource(),level=context.createGain();
    source.buffer=boostSounds.get(vehicle);
    level.gain.value=.24;
    source.connect(level);level.connect(master);shots.add(source);
    source.onended=()=>{shots.delete(source);source.disconnect();level.disconnect();};
    source.start();
  }
  // Collision one-shots, placed at the point of contact.
  function crash(kind,point,gain=.3,{rate=1,delay=0}={}){
    if(!activated||silent()||!volume||context?.state!=='running')return;
    if(!crashSounds.has(kind)){
      const samples=makeCrashSound(22050,kind);
      const buffer=context.createBuffer(1,samples.length,22050);
      buffer.getChannelData(0).set(samples);
      crashSounds.set(kind,buffer);
    }
    const source=context.createBufferSource(),level=context.createGain();
    source.buffer=crashSounds.get(kind);
    source.playbackRate.value=rate*(.93+.14*Math.random());
    level.gain.value=gain;
    const stereo=point?emitter({x:point.x,y:(point.y??0)+.9,z:point.z}):null;
    source.connect(level);
    if(stereo){level.connect(stereo);stereo.connect(master);}else level.connect(master);
    shots.add(source);
    source.onended=()=>{shots.delete(source);source.disconnect();level.disconnect();stereo?.disconnect();};
    source.start(context.currentTime+delay);
  }
  function streetSound(source,kind,viewer){
    if(!bank||silent()||context.state!=='running'||viewer.travelMode==='fly')return;
    const gain=falloff(Math.hypot(source.x-viewer.x,source.z-viewer.z,source.y-viewer.y),2,14)*.036;
    if(gain<.003)return;
    const point={x:source.x,z:source.z,y:source.y+1.4},now=context.currentTime;
    one('joint',gain,point,now,kind==='bus'?.62:1.32,master,0,kind==='bus'?'Bus doors':'Facilities cart ladder');
    one('joint',gain*.53,point,now+(kind==='bus'?.19:.085),kind==='bus'?.78:1.08);
  }
  // A soft mallet pair pitched up with each link in a trick combo. These
  // short notes go through the same mute, pause and gain bus as the world.
  let lastNote=-1;
  function styleNote(multiplier=1){
    if(!activated||silent()||!volume||context?.state!=='running')return;
    const now=context.currentTime;
    if(now-lastNote<.12)return;
    lastNote=now;
    const root=294*[1,1.125,1.25,1.5,1.667][limit(Math.floor(multiplier)-1,0,4)];
    for(const [delay,pitch,strength] of [[0,1,.071],[.053,1.5,.038],[.06,2,.012]]){
      const note=context.createOscillator(),fader=context.createGain(),start=now+delay;
      note.frequency.value=root*pitch;
      fader.gain.setValueAtTime(0,start);
      fader.gain.linearRampToValueAtTime(strength,start+.011);
      fader.gain.exponentialRampToValueAtTime(.0001,start+.29);
      note.connect(fader);fader.connect(master);shots.add(note);
      note.onended=()=>{shots.delete(note);note.disconnect();fader.disconnect();};
      note.start(start);note.stop(start+.3);
    }
  }
  return {unlock,setPaused,setMuted,setVolume,update,rideBoost,styleNote,crash,streetSound,cue:()=>silent()||!volume?'':cueText};
}
