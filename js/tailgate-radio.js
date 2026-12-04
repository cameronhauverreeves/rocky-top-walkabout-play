// The speaker sits on the folding table at the orange Fulmer Way tailgate.
// Its exact cone position is set when the grounds are built.
export const radioSpeaker = {x:243.6,y:30,z:-158.1};
const track = 'https://soundcloud.com/user-793322091/floodgate-operators-2018-07-7';
const widgetUrl = 'https://w.soundcloud.com/player/?' + new URLSearchParams({
  url:'https://api.soundcloud.com/tracks/520426668',auto_play:'false',visual:'false',
  color:'#be581d',show_artwork:'false',show_playcount:'false',buying:'false',
  sharing:'false',download:'false',show_comments:'false',
});
let sdk;
function loadWidgetAPI() {
  if(window.SC?.Widget)return Promise.resolve(window.SC.Widget);
  if(!sdk)sdk=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://w.soundcloud.com/player/api.js';
    script.onload=()=>window.SC?.Widget?resolve(window.SC.Widget):reject();
    script.onerror=reject;document.head.append(script);
  }).catch(()=>{sdk=null;throw new Error('Radio unavailable');});
  return sdk;
}

export function createTailgateRadio(){
  let volume=1,paused=false,near=false,dismissed=false,level=0,lastGain=-1;
  let panel,widget,ready=false,playing=false,wantsPlay=false,repeat;

  function applyGain(){
    const gain=paused||!near?0:Math.round(13*level*volume);
    if(ready && gain!==lastGain){widget.setVolume(gain);lastGain=gain;}
  }
  function stop(){
    wantsPlay=false;playing=false;clearTimeout(repeat);
    if(ready){widget.setVolume(0);widget.pause();lastGain=-1;}
    if(panel)panel.hidden=true;
  }
  function start(){
    if(!panel||paused||dismissed||!near)return;
    panel.hidden=false;
    if(ready&&!wantsPlay){
      wantsPlay=true;applyGain();widget.play();
    }
  }
  function remove(){
    stop();
    if(widget && window.SC?.Widget){
      for(const e of ['READY','PLAY_PROGRESS','PAUSE','FINISH','ERROR'])widget.unbind(window.SC.Widget.Events[e]);
    }
    panel?.remove();panel=null;widget=null;ready=false;
  }
  function mount(){
    panel=document.createElement('aside');
    panel.id='tailgate-radio';panel.setAttribute('aria-label','Fulmer tailgate radio');
    const head=document.createElement('div'),title=document.createElement('span'),close=document.createElement('button');
    title.textContent='Tailgate radio';close.type='button';close.textContent='×';
    close.setAttribute('aria-label','Turn off this tailgate radio');
    close.addEventListener('click',()=>{dismissed=true;remove();document.getElementById('scene')?.focus({preventScroll:true});});
    head.append(title,close);
    const frame=document.createElement('iframe');
    frame.title='Rocky Top performed by Floodgate Operators';frame.allow='autoplay; encrypted-media';
    frame.src=widgetUrl;frame.referrerPolicy='strict-origin-when-cross-origin';
    panel.append(head,frame);document.getElementById('activity-overlays').append(panel);
    function unavailable(){
      if(!frame.isConnected)return;
      playing=false;ready=false;clearTimeout(repeat);
      const link=document.createElement('a');link.textContent='Hear Rocky Top on SoundCloud';
      link.href=track;link.target='_blank';link.rel='noopener noreferrer';frame.replaceWith(link);
    }
    loadWidgetAPI().then(Widget=>{
      if(!frame.isConnected)return;
      widget=Widget(frame);
      widget.bind(Widget.Events.READY,()=>{
        if(!frame.isConnected)return;
        ready=true;widget.setVolume(0);start();
      });
      widget.bind(Widget.Events.PLAY_PROGRESS,event=>{playing=!!(frame.isConnected&&wantsPlay&&event.currentPosition>0);});
      widget.bind(Widget.Events.PAUSE,()=>{playing=false;});
      widget.bind(Widget.Events.FINISH,()=>{
        playing=false;clearTimeout(repeat);
        repeat=setTimeout(()=>{
          if(frame.isConnected&&wantsPlay&&!paused){widget.seekTo(0);widget.play();}
        },28000);
      });
      widget.bind(Widget.Events.ERROR,unavailable);
    }).catch(unavailable);
  }
  return {
    update(x,y,z){
      const distance=Math.hypot(x-radioSpeaker.x,y-radioSpeaker.y,z-radioSpeaker.z);
      if(distance>=65 || !navigator.onLine){
        if(near){near=false;remove();}
        dismissed=false;return 0;
      }
      if(!near && distance>60)return 0;
      level=(1-Math.min(1,Math.max(0,(distance-5)/60)))**1.4;
      near=true;
      if(paused||dismissed)return 0;
      if(!panel)mount();
      start();applyGain();
      return playing&&lastGain>0?level:0;
    },
    setVolume(value){volume=value;applyGain();},
    setPaused(value){paused=!!value;if(paused)stop();},
    destroy(){near=false;remove();},
  };
}
