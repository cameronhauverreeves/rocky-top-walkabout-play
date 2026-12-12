// Estimate a wall's direction at the point that actually failed the sweep.
// Use the middle of the clear arc as its outward normal, refining both ends
// so a diagonal wall doesn't steer the traveler straight back into itself.
// Callers must check the adjusted movement against the world again.
export function wallSlide(x,z,dx,dz,isClear,maxImpact=.995) {
  const step=Math.PI/6;
  const clear = a => isClear(x+.26*Math.sin(a),z+.26*Math.cos(a));
  const first=clear(0);
  let previous=first, start, finish, changes=0;
  for(let i=1;i<=12;i++) {
    const open=i===12 ? first : clear(i*step);
    if(open!==previous) {
      if(++changes>2)return; // No single wall direction in a tight gap.
      if(open)start=i;else finish=i;
      previous=open;
    }
  }
  if(changes!==2)return;
  function edge(index,opening) {
    let lo=(index-1)*step, hi=index*step;
    for(let j=0;j<4;j++){
      const middle=(lo+hi)/2;
      if(clear(middle)===opening)hi=middle;else lo=middle;
    }
    return (lo+hi)/2;
  }
  const normal=(edge(start,true)+edge(finish,false))/2 + (finish<start ? Math.PI : 0);
  const nx=Math.sin(normal), nz=Math.cos(normal);
  const distance=Math.hypot(dx,dz), inward=-(dx*nx+dz*nz);
  if(inward<=0 || inward>maxImpact*distance)return;
  // Bias outwards by just over the angular uncertainty of the edge probes.
  const along=Math.abs(dx*nz-dz*nx);
  const correction=inward+.02*along;
  return {dx:dx+correction*nx,dz:dz+correction*nz,retained:along/distance};
}
