import { distantGround } from './mobile-render.js';

// Each row is a progression from dense ink to the colour of the stock.
// Interpolating between adjacent inks keeps tiny windows, signs and faces legible.
const pigment = {
  stone:['#152d30','#24464b','#45636b','#698183','#9caa99','#c2bda0','#decda8','#f0dcb7','#faebcb'],
  brick:['#242e2d','#44352f','#673b30','#874831','#a45838','#bc744d','#d69c69','#e7bf93','#f7dfb8'],
  orange:['#2a3230','#503a2c','#774626','#a55828','#c96d2d','#e78937','#f3a84c','#f5c47d','#fae0b6'],
  ochre:['#263b37','#454b38','#695c36','#8a733b','#a28a46','#c0a054','#dab971','#ead19a','#f8e6bf'],
  leaf:['#193638','#224642','#345843','#516b42','#74804a','#929452','#b2a55a','#d2bf80','#eddaa8'],
  water:['#18323a','#21474e','#2e5c66','#3e7582','#588d98','#76a2a7','#9bb8b4','#bed0be','#e2ddc2'],
};
const inks=Object.fromEntries(Object.entries(pigment).map(([family,row])=>[family,row.map(hex=>{
  const rgb=parseInt(hex.slice(1),16);
  return [rgb>>16,(rgb>>8)&255,rgb&255];
})]));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const hueStops=[[0,'brick'],[15,'brick'],[30,'orange'],[39,'ochre'],[52,'ochre'],[72,'leaf'],
  [145,'leaf'],[180,'water'],[260,'water'],[310,'brick'],[360,'brick']];

function inkTable(T) {
  const side=32, bytes=new Uint8Array(side**3*4);
  for(let blue=0;blue<side;blue++)for(let green=0;green<side;green++)for(let red=0;red<side;red++){
    const r=red/(side-1),g=green/(side-1),b=blue/(side-1);
    const high=Math.max(r,g,b),range=high-Math.min(r,g,b);
    let hue=0;
    if(range>.0001){
      if(high===r)hue=(g-b)/range;
      else if(high===g)hue=(b-r)/range+2;
      else hue=(r-g)/range+4;
      hue=(hue*60+360)%360;
    }
    const upper=hueStops.findIndex(([h])=>h>hue);
    const [h0,family0]=hueStops[upper-1],[h1,family1]=hueStops[upper];
    const hueBlend=smooth(h0,h1,hue);
    const colourWeight=smooth(.065,.47,range/(high+.035));
    const light=Math.min(1,.245*r+.635*g+.12*b+.016);
    const inkPosition=light*8, lo=Math.min(7,Math.floor(inkPosition)), f=inkPosition-lo;
    // Soft boundaries between broad value bands keep them steady when moving.
    const tone=mix(f,smooth(.23,.76,f),.66);
    const offset=4*(red+side*(green+side*blue));
    for(let ch=0;ch<3;ch++){
      const sample=family=>mix(inks[family][lo][ch],inks[family][lo+1][ch],tone);
      const chromatic=mix(sample(family0),sample(family1),hueBlend);
      bytes[offset+ch]=Math.round(mix(sample('stone'),chromatic,colourWeight));
    }
    bytes[offset+3]=255;
  }
  const texture=new T.Data3DTexture(bytes,side,side,side);
  texture.name='Smokies printing inks';
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.unpackAlignment=1;
  texture.needsUpdate=true;
  return texture;
}

// Keep terrain, all skyline silhouettes and the collision meshes in place.
// Only static surface accents that become sub-pixel at a distance drop out.
function phoneDetails(T,scene) {
  const ranges=new Map([
    ['Campus mark',245],['Campus trim',235],['Campus tactile',120],
    ['Parked cars',475],['Neyland bronze inscriptions',150],
  ]);
  const tiles=[],wood=new T.CylinderGeometry(.73,1,1,4,1,true);
  wood.computeBoundingBox();
  for (const mesh of scene.children) {
    if(!mesh.isMesh || !mesh.visible) continue;
    const trunk=mesh.userData.treeWood;
    const grid=mesh.userData.terrainGrid;
    const range=ranges.get(mesh.name);
    if (!range&&!trunk&&!grid) continue;
    if (!mesh.isInstancedMesh&&!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const sphere=mesh.boundingSphere??mesh.geometry.boundingSphere;
    const far=grid && distantGround(T,mesh.geometry,grid.nx,grid.nz);
    if (sphere) tiles.push({mesh,geometry:mesh.geometry,sphere,range,trunk,far});
  }
  const last=new T.Vector3(Infinity,Infinity,Infinity);
  scene.userData.updateDistanceDetail=eye=>{
    if (eye.distanceToSquared(last)<9) return;
    last.copy(eye);
    for (const {mesh,sphere,range,trunk,geometry,far} of tiles) {
      const d=eye.distanceTo(sphere.center)-sphere.radius;
      if(far) mesh.geometry=d>(mesh.geometry===far?330:370)?far:geometry;
      else if(trunk) mesh.geometry=d>(mesh.geometry===wood?108:130)?wood:geometry;
      else mesh.visible=d<range+(mesh.visible?16:0);
    }
  };
}

export function applyPosterInks(T, scene, {mobile=false}={}) {
  if(mobile) phoneDetails(T,scene);
  const ink=inkTable(T), materials=new Set();
  scene.traverse(obj=>{
    if(obj.material)for(const mat of [].concat(obj.material)) materials.add(mat);
  });
  for(const mat of materials){
    // Screens, lettering and the sky already have their own authored inks.
    if(!mat.toneMapped || mat.userData.posterInk || mat.isShaderMaterial || mat.isShadowMaterial)continue;
    const prior=mat.onBeforeCompile, key=mat.customProgramCacheKey();
    const charcoal=Boolean(mat.userData.charcoalInk);
    const mappedAsphalt=Boolean(mat.userData.mappedAsphaltInk);
    mat.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      shader.uniforms.posterInks={value:ink};
      shader.fragmentShader='uniform highp sampler3D posterInks;\n'+shader.fragmentShader.replace(
        '#include <colorspace_fragment>',
        `#include <colorspace_fragment>
         vec3 inkCoord=(clamp(gl_FragColor.rgb,0.0,1.0)*31.0+0.5)/32.0;
         vec3 printedInk=texture(posterInks,inkCoord).rgb;
         ${charcoal||mappedAsphalt ? `// Streets use dense charcoal; open parking courts use a lighter ink.
           float value=dot(printedInk,vec3(.245,.635,.12));
           vec3 slate=vec3(value)*mix(vec3(.99,.995,1.02),vec3(1.03,.99,.97),smoothstep(.22,.52,value));
           ${mappedAsphalt
             ? 'gl_FragColor.rgb=mix(printedInk,slate*1.06,.90*asphaltInk*(1.-smoothstep(.05,.48,plantCover)));'
             : 'gl_FragColor.rgb=mix(slate,printedInk,.08);'}` : 'gl_FragColor.rgb=printedInk;'}`);
    };
    mat.customProgramCacheKey=()=>key+(mappedAsphalt?'/smokies-lot-ink':charcoal?'/smokies-charcoal':'/smokies-inks');
  }
}
