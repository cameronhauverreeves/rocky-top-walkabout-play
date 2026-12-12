// Keep labels and controls at native resolution. Only the 3D scene scales.
// Use sustained frame times so a single hitch or a menu doesn't resize WebGL.
export function mobileResolution() {
  const levels = [1, 1.16, 1.32, 1.45];
  let level = levels.length - 1, elapsed = 0, frames = 0, fast = 0;
  function reset() {
    elapsed = frames = fast = 0;
  }
  function ratio(width, height, dpr) {
    // Cap large landscape and tablet buffers, including in split view.
    const ceiling = Math.min(dpr, 1.45, Math.sqrt(820000 / (width * height)));
    return Math.min(ceiling, Math.max(.75, ceiling * levels[level] / 1.45));
  }
  function sample(seconds) {
    if (!(seconds > 0 && seconds <= .1)) {
      reset();
      return false;
    }
    elapsed += seconds;
    frames++;
    if (elapsed < 1.6) return false;
    const fps = frames / elapsed;
    elapsed = frames = 0;
    fast = fps >= 50 ? fast + 1 : 0;
    if (fps < 32 && level > 0) level--;
    else if (fast >= 4 && level < levels.length - 1) level++;
    else return false;
    reset();
    return true;
  }
  return {ratio, sample, reset};
}

// Far terrain reuses the full tile's vertex buffers. Every second grid
// station is enough in the distance. Stitch to every vertex around the
// outside, where the next tile can be at either level of detail.
export function distantGround(T, full, nx, nz) {
  const index = [], stride = nx + 1;
  // Absorb an odd last cell into the previous pair.
  for (let z=0, endZ; z<nz; z=endZ) {
    endZ = z+3 >= nz ? nz : z+2;
    for (let x=0, endX; x<nx; x=endX) {
      endX = x+3 >= nx ? nx : x+2;
      const a=z*stride+x, b=endZ*stride+x, c=endZ*stride+endX, d=z*stride+endX;
      if (x && z && endX<nx && endZ<nz) {
        index.push(a,b,d,d,b,c);
        continue;
      }
      const center = a + stride + 1;
      function edge(from,to,step) {
        for (let i=from; i!==to; i+=step) index.push(center,i,i+step);
      }
      edge(a,b,x===0 ? stride : b-a);
      edge(b,c,endZ===nz ? 1 : c-b);
      edge(c,d,endX===nx ? -stride : d-c);
      edge(d,a,z===0 ? -1 : a-d);
    }
  }
  // Paving shoulders follow the regular grid in the same index buffer.
  const source = full.index.array;
  for (let i=nx*nz*6; i<source.length; i++) index.push(source[i]);
  const far = new T.BufferGeometry();
  for (const [key,attribute] of Object.entries(full.attributes)) far.setAttribute(key,attribute);
  far.setIndex(index);
  far.boundingSphere = full.boundingSphere;
  return far;
}
