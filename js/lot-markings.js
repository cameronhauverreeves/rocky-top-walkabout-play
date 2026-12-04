import {addHperParkingBays,hperReplacesBay} from './hper-sidewalks.js';
import { segments, disabledSpaces } from './lot-survey.js';
import {addFraternityBays} from './fraternity-green.js';

// Bays are derived from actual surface-lot envelopes and their drive aisles.
// Variable-width rows, irregular ends and planted islands are clipped in the survey.
// The terrain sampler keeps the paint on slopes as well as level parking courts.
export function addLotMarkings(batch,height) {
  function paint(x,z,xx,zz,width,color) {
    const dx=xx-x,dz=zz-z,len=Math.hypot(dx,dz);
    if(len<.03)return;
    const nx=-dz*width/(2*len),nz=dx*width/(2*len);
    const count=Math.max(1,Math.ceil(len/1.7));
    function point(f,side) {
      const u=x+dx*f+side*nx,v=z+dz*f+side*nz;
      return [u,height(u,v)+.042,v];
    }
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+1)/count;
      batch.quad('mark',point(a,1),point(b,1),point(b,-1),point(a,-1),color);
    }
  }
  for(const [x,z,dx,dz,accessible] of segments){
    if(hperReplacesBay((x+dx/2)*.1,(z+dz/2)*.1))continue;
    paint(x*.1,z*.1,(x+dx)*.1,(z+dz)*.1,.107,accessible?'#7eacc5':'#dddcd1');
  }
  addHperParkingBays(paint);
  addFraternityBays(batch,height,paint);

  // Wheelchair emblems occur only at individually surveyed accessible spaces.
  for(const [x,z,bearing] of disabledSpaces){
    const cos=Math.cos(bearing),sin=Math.sin(bearing);
    const point=(u,v)=>[x+cos*u+sin*v,z-sin*u+cos*v];
    const draw=(a,b,w)=>paint(...point(...a),...point(...b),w,'#9ac7df');
    const arc=(cx,cz,r,from,to,steps,w)=>{
      let a=[cx+r*Math.cos(from),cz+r*Math.sin(from)];
      for(let i=1;i<=steps;i++){
        const t=from+(to-from)*i/steps,b=[cx+r*Math.cos(t),cz+r*Math.sin(t)];
        draw(a,b,w);a=b;
      }
    };
    arc(.02,-.42,.098,0,Math.PI*2,14,.069);
    arc(-.095,.18,.316,-2.35,1.94,24,.066);
    for(const [a,b] of [[[-.02,-.29],[.03,.10]],[[.03,.10],[.29,.10]],[[.29,.10],[.43,.34]],[[.43,.34],[.55,.29]]])draw(a,b,.069);
  }
}
