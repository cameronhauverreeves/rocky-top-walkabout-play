// USGS 2016 Eastern Tennessee 3DEP first-return road-deck elevations,
// metres above NAVD88 240. The bridge junction is 18 m above the bare earth.
const east=[[-677.61,572.65],[-745.6,625.52]];
const west=[east[1],[-830.5,685.57]];
const ramp=[[-806.65,480.5],[-761.84,595.58],[-750.45,616.58],[-749.35,618.6],[-748.29,620.57],east[1]];
function profile(line,levels) {
  const segments=[];let length=0;
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z,size=Math.hypot(dx,dz);
    segments.push({x,z,ux:dx/size,uz:dz/size,size,start:length});length+=size;
  }
  return (x,z)=>{
    let distance=Infinity,at=0;
    for(const s of segments){
      const d=Math.max(0,Math.min(s.size,(x-s.x)*s.ux+(z-s.z)*s.uz));
      const delta=Math.hypot(x-s.x-d*s.ux,z-s.z-d*s.uz);
      if(delta<distance){distance=delta;at=s.start+d;}
    }
    // The skew in the real outer curb puts short wedges of deck beyond the
    // end station of the middle lane. Carry the terminal grade into those wedges.
    if(at===0){const s=segments[0];at=Math.max(-12,Math.min(0,(x-s.x)*s.ux+(z-s.z)*s.uz));}
    if(at>=length){const s=segments.at(-1);at+=Math.min(12,Math.max(0,(x-s.x)*s.ux+(z-s.z)*s.uz-s.size));}
    const i=at/length*(levels.length-1),j=Math.max(0,Math.min(levels.length-2,Math.floor(i)));
    return {distance,y:levels[j]+(levels[j+1]-levels[j])*(i-j)};
  };
}
const toCommons=profile(east,[32.9,33.1,33.1,33,32.9,32.6,32.3,31.9,31.5,30.9]);
const toAg=profile(west,[30.9,30.4,29.7,28.9,28.2,27.4,26.7,25.8,25.1,24.3,23.5,22.7]);
const toShops=profile(ramp,[16.1,16.6,17.3,17.9,18.8,19.9,21.1,22.2,23.4,24.6,25.8,27,28.1,29.3,30.2,30.8,30.9]);
function smooth(lo,hi,v){const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return t*t*(3-2*t);}
export function westDeckLevel(x,z){
  const a=toCommons(x,z),b=toAg(x,z),main=a.distance<b.distance?a:b,r=toShops(x,z);
  const mix=smooth(3,13,main.distance)*smooth(-3,6,main.distance-r.distance);
  return main.y+(r.y-main.y)*mix+.11;
}
export const westDeckWays=new Set(['w193891019','w830696997','w508791697','w1474042893','w1474042894','w1474042896','w1353510886']);
const kingston={
  w1085679813:[17,16.8,16.6,16.4,16.2],
  w1394181903:[17.5,17.3,17.2,17],
  w1394181904:[17,17.2,17.4,17.3],
  w655305665:[17.5,17.2,17.0,16.6,16.5,16.4],
  // The west end leaves the playable map while still on the bridge.
  w410048516:[18.4,18.2,18,17.7,16.5]
};
export function kingstonDeckProfile(path) {
  const a=kingston[path.id];
  if(!a)return;
  return station=>{
    const s=Math.min(a.length-1,Math.max(0,station/path.length*(a.length-1))),i=Math.min(a.length-2,Math.floor(s));
    return a[i]+(a[i+1]-a[i])*(s-i)+.11;
  };
}
// At the two Joe Johnson abutments, bare-earth lidar omits part of the fill
// immediately under the end of the deck. Ease the measured cap into the approach.
export function westApproachGround(x,z,ground) {
  if(x< -855||x> -647||z<540||z>715)return ground;
  const atEast=x> -730,ax=atEast?-677.61:-830.5,az=atEast?572.65:685.57;
  const ux=atEast?.79:-.817,uz=atEast?-.614:.577,dx=x-ax,dz=z-az;
  const along=dx*ux+dz*uz,side=Math.abs(dz*ux-dx*uz);
  // The cycle lane meets the eastern abutment several metres behind the
  // road centreline's end station. Carry the fill under its skewed edge too.
  const filled=atEast?smooth(-14,-7.5,along):smooth(-9,-3,along);
  const weight=filled*(1-smooth(12,21,along))*(1-smooth(11.6,18.5,side));
  const grade=atEast?32.9-along*.022:22.7-along*.083;
  return ground+Math.max(0,grade-ground)*weight;
}
