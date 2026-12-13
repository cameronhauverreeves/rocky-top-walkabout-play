// A small ink mask follows the joints and is projected onto the actual pavement,
// including the vertical faces of steps. The campus's cached sun map stays static.
const span = 4.8, size = 128;

function poseOutline(T, mesh) {
  const position = mesh.geometry.attributes.position, extremes = new Set();
  // Retain the extremal points of each sleeve, boot, head, etc. The same local
  // hull can then turn and flex with its bone without copying its detailed mesh.
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue;
    let best = -Infinity, hit = 0;
    const stride = Math.max(1, Math.floor(position.count / 1400));
    for (let i=0; i<position.count; i+=stride) {
      const dot = x*position.getX(i) + y*position.getY(i) + z*position.getZ(i);
      if (dot > best) {best = dot; hit = i;}
    }
    extremes.add(hit);
  }
  const points = Array.from(extremes, i => new T.Vector3().fromBufferAttribute(position,i));
  return {mesh,points, projected:points.map(()=>new T.Vector2())};
}

function traceHull(ctx, points) {
  points.sort((a,b)=>a.x-b.x || a.y-b.y);
  const hull = [];
  function add(p,start) {
    while (hull.length >= start+2) {
      const a=hull[hull.length-2], b=hull[hull.length-1];
      if ((b.x-a.x)*(p.y-a.y) > (b.y-a.y)*(p.x-a.x)) break;
      hull.pop();
    }
    hull.push(p);
  }
  for(const p of points) add(p,0);
  const end = hull.length-1;
  for(let i=points.length-2; i>=0; i--) add(points[i],end);
  ctx.beginPath();
  for(const p of hull) ctx.lineTo(p.x,p.y);
  ctx.closePath();ctx.fill();
}

export function createTravelerShadow(T, scene, root, person, bicycle, scooter) {
  const light = scene.children.find(o=>o.isDirectionalLight);
  if(!light || light.position.y<=0) return ()=>{};
  const ray = new T.Vector2(-light.position.x/light.position.y,-light.position.z/light.position.y);
  // Center the full projected silhouette, including when it falls northward.
  const marginX = span * .5 - ray.x * .95;
  const marginZ = span * .5 - ray.y * .95;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx=canvas.getContext('2d'), mask=new T.CanvasTexture(canvas);
  mask.flipY=false;mask.generateMipmaps=false;mask.minFilter=T.LinearFilter;
  ctx.lineCap=ctx.lineJoin='round';ctx.fillStyle=ctx.strokeStyle='#fff';
  const origin={value:new T.Vector3(0,-10000,0)};
  const materials=new Set();
  scene.traverse(mesh=>{
    if(!mesh.isMesh || mesh.isInstancedMesh || !mesh.receiveShadow) return;
    if(/^(USGS terrain|Campus (concrete|asphalt|aggregate|pavers|tactile|road|lawn|event-turf|mulch|structure|mark|trim)|Neyland · structure|Shields–Watkins Field)$/.test(mesh.name) || mesh.parent?.name==='Henley Street Bridge') {
      for(const m of [].concat(mesh.material)) materials.add(m);
    }
  });
  for(const mat of materials){
    const prior=mat.onBeforeCompile,key=mat.customProgramCacheKey();
    mat.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      shader.uniforms.travelerMask={value:mask};shader.uniforms.travelerOrigin=origin;
      shader.vertexShader='uniform vec3 travelerOrigin;\nvarying vec3 vWalkerPrint;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec3 support=(modelMatrix*vec4(transformed,1.)).xyz-travelerOrigin;
        vWalkerPrint=vec3((support.xz+support.y*vec2(${ray.x.toFixed(6)},${ray.y.toFixed(6)})+vec2(${marginX.toFixed(6)},${marginZ.toFixed(6)}))/${span},support.y);`);
      shader.fragmentShader='uniform sampler2D travelerMask;\nvarying vec3 vWalkerPrint;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        if(max(abs(vWalkerPrint.x-.5),abs(vWalkerPrint.y-.5))<.5 && abs(vWalkerPrint.z)<1.15){
          float sunlight=1.-.93*texture2D(travelerMask,vWalkerPrint.xy).a;
          reflectedLight.directDiffuse*=sunlight;
          reflectedLight.directSpecular*=sunlight;
        }`);
    };
    mat.customProgramCacheKey=()=>key+'/traveler-shadow';
  }
  const parts=[];
  person.traverse(mesh=>{if(mesh.isMesh) parts.push(poseOutline(T,mesh));});
  const wheels=['Steerable front wheel','Rear wheel'].map(name=>bicycle.getObjectByName(name));
  const ring=Array.from({length:36},(_,i)=>{
    const a=i*Math.PI/18;return new T.Vector3(0,.32*Math.cos(a),.32*Math.sin(a));
  });
  const frame=bicycle.getObjectByName('Enamel frame and rear rack');
  const hub=new T.Vector3(0,.345,.53), crank=new T.Vector3(0,.318,.035), seat=new T.Vector3(0,.843,.181);
  const head=new T.Vector3(0,.865,-.407), fork=new T.Vector3(0,.345,-.53), stem=new T.Vector3(0,1.035,-.47);
  const frameLines=[[hub,crank,seat,hub],[crank,head,seat],[fork,head,stem],[new T.Vector3(-.32,1.045,-.43),stem,new T.Vector3(.32,1.045,-.43)]];
  const scooterParts=[];
  scooter.traverse(mesh=>{if(mesh.isMesh)scooterParts.push(poseOutline(T,mesh));});
  const world=new T.Vector3(), pixel=new T.Vector2();
  function project(at,part,dst){
    world.copy(at).applyMatrix4(part.matrixWorld).sub(root.position);
    return dst.set(world.x+world.y*ray.x,world.z+world.y*ray.y);
  }
  function stroke(points,part,width,close=false){
    ctx.beginPath();
    for(const at of points){project(at,part,pixel);ctx.lineTo(pixel.x,pixel.y);}
    if(close) ctx.closePath();
    ctx.lineWidth=width;ctx.stroke();
  }
  function stamp(part){
    for(let i=0;i<part.points.length;i++) project(part.points[i],part.mesh,part.projected[i]);
    traceHull(ctx,part.projected);
  }
  let nextStamp=-1, settleUntil=-1, lastMode, lastYaw=NaN;
  return function update(visible,motion){
    if(!visible){origin.value.y=-10000;lastMode=undefined;return;}
    origin.value.copy(root.position);
    if(motion.moving || motion.jump?.jumping || motion.jump?.landing) settleUntil=motion.time+.28;
    const mode=motion.scooting?'scooter':motion.riding?'bike':'walk';
    if(lastMode===mode && motion.yaw===lastYaw && motion.time>settleUntil) return;
    if(lastMode===mode && motion.time<nextStamp) return;
    lastMode=mode;lastYaw=motion.yaw;nextStamp=motion.time+1/22;
    root.updateMatrixWorld(true);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size,size);
    const scale=size/span;ctx.setTransform(scale,0,0,scale,marginX*scale,marginZ*scale);
    for(const part of parts)stamp(part);
    if(motion.scooting)for(const part of scooterParts)stamp(part);
    if(motion.riding){
      for(const wheel of wheels){
        stroke(ring,wheel,.047,true);
        for(let k=0;k<18;k+=6)stroke([ring[k],ring[k+18]],wheel,.013);
      }
      for(const line of frameLines)stroke(line,frame,.043);
    }
    mask.needsUpdate=true;
  };
}
