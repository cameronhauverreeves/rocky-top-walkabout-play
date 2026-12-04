// An original one-shot: a rounded hub winding up into a short, two-note chime.
// The fixed seed gives the brief air release texture without a repeating loop.
export function makeBoostSound(sampleRate, vehicle) {
  const length=.51, samples=new Float32Array(Math.ceil(length*sampleRate));
  const electric=vehicle==='scooter';
  let rotor=0, seed=391, softNoise=0;
  const tau=2*Math.PI;
  const shimmer=(time,hz)=>Math.sin(tau*time*hz)*Math.min(1,time/.012)*Math.exp(-17*time);
  for (let i=0;i<samples.length;i++) {
    const t=i/sampleRate;
    const ramp=Math.min(1,t/.26);
    const frequency=(electric?108:91)+(electric?368:315)*ramp*ramp;
    rotor+=tau*frequency/sampleRate;
    const launch=Math.min(1,t/.016)*Math.exp(-8*t);
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    softNoise+=.22*((seed/2147483648-1)-softNoise);
    const hiss=softNoise*Math.min(1,t/.035)*Math.exp(-13*t);
    const first=Math.max(0,t-.12),second=Math.max(0,t-.195);
    samples[i]=(.45*launch*(Math.sin(rotor)+.18*Math.sin(2*rotor))+.27*hiss+
      .23*shimmer(first,electric?622:554)+.31*shimmer(second,electric?932:831))*Math.min(1,(length-t)/.04);
  }
  return samples;
}
