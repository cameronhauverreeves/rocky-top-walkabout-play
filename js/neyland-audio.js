import {bowlEdge} from './neyland-bowl.js';
import {neylandLocal} from './neyland-game-day.js';

const field={x:451.205,z:-109.995};
const smooth=t=>t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);

// Measure from the curved upper deck, so the ends and sidelines carry
// about the same distance. Heights are ear elevations in campus metres.
export function neylandMix(x,y,z,yaw,wasInside=false){
  const [north,east]=neylandLocal(x,z);
  const r=Math.hypot(north,east);
  if(r>210 || y>=102)return null;
  const angle=Math.atan2(-east,-north);
  const radius=edge=>{
    const [u,,v]=bowlEdge(angle,edge);
    return Math.hypot(u,v);
  };
  const rim=radius('upperBack'), outside=Math.max(0,r-rim);
  const level=smooth(1-outside/78)**1.25 * smooth((102-y)/46);
  if(level<=0)return null;

  // Both entry tunnels open about ten metres behind the first row.
  // Include the rising seats in fly mode, and give the doorway a few
  // metres of grace so standing on the threshold won't switch songs.
  const opening=radius('lowerFront')+11;
  const depth=opening+(rim-7-opening)*smooth((y-31)/26)-r;
  const inside=depth>=(wasInside ? -5 : 0);
  const side=((field.x-x)*Math.cos(yaw)-(field.z-z)*Math.sin(yaw))/Math.max(1,r);
  return {inside,depth,level,pan:inside ? 0 : .48*side,cutoff:inside ? 14500 : 1050+8100*level};
}

export function createNeylandMusic(context,master){
  const filter=context.createBiquadFilter();
  filter.type='lowpass';
  filter.Q.value=.67;
  const stereo=context.createStereoPanner?.();
  if(stereo){filter.connect(stereo);stereo.connect(master);}
  else filter.connect(master);

  // Both masters are -18.4 LUFS. The plaza is quieter and more
  // directional. Inside, the sound fills the bowl around the listener.
  function track(name,gain){
    return {name,gain,retry:0,last:0,loading:false,buffer:null,source:null,fader:null,started:null,target:0};
  }
  const plaza=track('plaza',.135), stands=track('stands',.16);
  let inside=false;
  function prepare(t){
    if(!t.loading && !t.buffer && context.currentTime>=t.retry)load(t);
  }
  async function load(t){
    t.loading=true;
    try{
      const response=await fetch('./assets/neyland-'+t.name+'.mp3');
      if(!response.ok)throw new Error('Stadium recording unavailable');
      t.buffer=await context.decodeAudioData(await response.arrayBuffer());
      t.retry=0;
    }catch{
      // Keep the crowd and all other game sounds working on a slow connection.
      t.retry=context.currentTime+30;
    }finally{t.loading=false;}
    // Only the next position update can start playback. The player may
    // already have left Neyland or muted the game while this was loading.
  }
  function setGain(t,target,time){
    if(t.fader && t.target!==target){
      t.target=target;
      t.fader.gain.setTargetAtTime(target,context.currentTime,time);
    }
  }
  function fade(t,level){
    const now=context.currentTime;
    if(level>0 && t.buffer){
      t.last=now;
      if(!t.source){
        t.source=context.createBufferSource();
        t.source.buffer=t.buffer;
        t.source.loop=true;
        t.fader=context.createGain();
        t.fader.gain.value=0;
        t.source.connect(t.fader);
        t.fader.connect(filter);
        // Keep the band in time on a return trip through the tunnel,
        // without running a silent loop on the other side.
        t.started??=now;
        t.source.start(now,(now-t.started)%t.buffer.duration);
      }
    }else if(t.source && now-t.last>2){
      t.source.stop();
      t.source.disconnect();
      t.fader.disconnect();
      t.source=t.fader=null;
      t.target=0;
    }
    setGain(t,t.gain*level,level ? .28 : .18);
  }
  function silence(){
    for(const t of [plaza,stands])setGain(t,0,.015);
  }
  function update(x,y,z,yaw,enabled){
    const mix=enabled ? neylandMix(x,y,z,yaw,inside) : null;
    inside=!!mix?.inside;
    if(!mix){
      for(const t of [plaza,stands]){
        fade(t,0);
        if(context.currentTime-t.last>20)t.buffer=t.started=null;
      }
      return;
    }
    // Preload the other performance only as the listener nears a tunnel.
    const wanted=inside ? stands : plaza, other=inside ? plaza : stands;
    prepare(wanted);
    if(Math.abs(mix.depth)<25 || wanted.retry)prepare(other);
    const playing=wanted.buffer ? wanted : other.buffer ? other : null;
    fade(plaza,playing===plaza ? mix.level : 0);
    fade(stands,playing===stands ? mix.level : 0);
    filter.frequency.setTargetAtTime(mix.cutoff,context.currentTime,.23);
    stereo?.pan.setTargetAtTime(mix.pan,context.currentTime,.14);
    if(!playing)return;
    return {name:inside ? 'Rocky Top in the stands' : 'Rocky Top at Neyland',
      point:inside ? {x,z} : field,gain:playing.gain*mix.level};
  }
  return {update,silence};
}
