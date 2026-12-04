// Original synthesized one-shots for collisions. Each is rendered once on
// first use with a fixed seed, then replayed with a little pitch variation.
const tau=2*Math.PI;
const lengths={thud:.42,clatter:.9,horn:.62,boing:.5,whoosh:.55,crack:.16};

export function makeCrashSound(sampleRate,kind){
  const length=lengths[kind]??.4,samples=new Float32Array(Math.ceil(length*sampleRate));
  let seed=7+Object.keys(lengths).indexOf(kind)*977,low=0,mid=0,band=0,phase=0,phase2=0;
  // Metal knocks on the frame as a bike or scooter goes down and skids.
  const knocks=[[0,1,1240],[.07,.65,1580],[.15,.5,980],[.24,.42,1410],[.36,.3,1120],[.5,.18,1320]];
  for(let i=0;i<samples.length;i++){
    const t=i/sampleRate;
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    low+=.05*(noise-low);mid+=.3*(noise-mid);band+=.5*((mid-low)-band);
    const fadeOut=Math.min(1,(length-t)/.03);
    let v=0;
    switch(kind){
      case 'thud':{
        // A body meeting the ground: a falling low knock and a soft cloth slap.
        phase+=tau*(48+95*Math.exp(-26*t))/sampleRate;
        v=.95*Math.sin(phase)*Math.exp(-11*t)+1.6*low*Math.exp(-30*t)+.5*mid*Math.exp(-60*t);
        break;
      }
      case 'crack':
        v=1.1*(noise-low)*Math.exp(-55*t)+.6*Math.sin(tau*150*t)*Math.exp(-40*t);break;
      case 'clatter':{
        for(const [at,amp,hz] of knocks){
          const s=t-at;
          if(s<0)continue;
          v+=amp*Math.exp(-34*s)*(.55*Math.sin(tau*hz*s)+.3*Math.sin(tau*hz*2.76*s)+.18*Math.sin(tau*hz*5.4*s));
          v+=amp*.5*noise*Math.exp(-180*s);
        }
        v+=.32*band*Math.min(1,t/.05)*Math.exp(-4.5*t)*(.7+.3*Math.sin(t*90));
        break;
      }
      case 'horn':{
        // Two short honks from a pair of detuned reed tones.
        const on=(t<.2?Math.min(1,t/.01)*Math.min(1,(.2-t)/.02):0)+(t>.27?Math.min(1,(t-.27)/.01)*Math.min(1,(length-t)/.05):0);
        phase+=tau*415/sampleRate;phase2+=tau*523/sampleRate;
        const reed=x=>Math.tanh(2.6*Math.sin(x)+.8*Math.sin(2*x));
        v=.32*on*(reed(phase)+reed(phase2));
        break;
      }
      case 'boing':{
        // A cartoon spring: a pitch that leaps then wobbles down.
        const hz=210+260*Math.exp(-9*t)+38*Math.sin(tau*13*t)*Math.exp(-4*t);
        phase+=tau*hz/sampleRate;
        v=.55*(Math.sin(phase)+.25*Math.sin(2*phase))*Math.min(1,t/.008)*Math.exp(-5.5*t);
        break;
      }
      case 'whoosh':{
        const sweep=Math.sin(Math.PI*Math.min(1,t/length));
        v=1.5*(mid-.6*low)*sweep*sweep;
        break;
      }
    }
    samples[i]=v*fadeOut;
  }
  return samples;
}
