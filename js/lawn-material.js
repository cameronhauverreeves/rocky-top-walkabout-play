import {inkRandom} from './printed-surfaces.js';

// One plate supplies both scales of the lawn print. The red channel carries a
// seamless, low-frequency field; green carries small cuts made by the grass tool.
// Samples are world anchored, so strokes stay put across paths and tile boundaries.
let lawnPlate;
function makeLawnPlate(T) {
  if(lawnPlate)return lawnPlate;
  const size=384,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),random=inkRandom(135507);
  ctx.fillStyle='#808080';ctx.fillRect(0,0,size,size);
  function blade(x,y,w,h,bend,tone){
    ctx.fillStyle=tone;ctx.beginPath();ctx.moveTo(x-w*.43,y);ctx.lineTo(x+w*.33,y+h*.11);
    ctx.lineTo(x+w*.57+bend*.64,y-h*.45);ctx.lineTo(x+bend,y-h);
    ctx.lineTo(x+bend*.32-w*.22,y-h*.49);ctx.closePath();ctx.fill();
  }
  for(let i=0;i<410;i++){
    const x=random()*size,y=random()*size,bias=(random()-.32)*2.5,scale=.64+random()*.67;
    const tone=['#535353','#6a6a6a','#a4a4a4','#c5c5c5'][Math.floor(random()*4)];
    const n=2+Math.floor(random()*4);
    for(let k=0;k<n;k++){
      const x0=x+(k-(n-1)*.5)*1.7*scale,y0=y+random()*2.3;
      const w=(1.2+random()*.95)*scale,h=(2.4+random()*3.9)*scale,b=(bias+k-n*.52)*scale;
      // Repeat just the marks that straddle the engraving's edge.
      const wrapX=[0],wrapY=[0];
      if(x0-6<0)wrapX.push(size);
      if(x0+6>=size)wrapX.push(-size);
      if(y0-h<0)wrapY.push(size);
      if(y0+2>=size)wrapY.push(-size);
      for(const dx of wrapX)for(const dy of wrapY)blade(x0+dx,y0+dy,w,h,b,tone);
    }
  }
  const im=ctx.getImageData(0,0,size,size).data;
  const data=new Uint8Array(size*size*4);
  const waves=[];
  for(const [periodX,periodY,amplitude] of [[1,1,.19],[-1,2,.095],[3,1,.060],[2,-4,.037],[6,3,.022]]){
    const phase=random()*Math.PI*2;
    const ux=new Float32Array(size),vx=new Float32Array(size),uz=new Float32Array(size),vz=new Float32Array(size);
    for(let i=0;i<size;i++){
      const a=Math.PI*2*i/size;
      ux[i]=Math.cos(a*periodX+phase)*amplitude;vx[i]=Math.sin(a*periodX+phase)*amplitude;
      uz[i]=Math.sin(a*periodY);vz[i]=Math.cos(a*periodY);
    }
    waves.push({ux,vx,uz,vz});
  }
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const i=(z*size+x)*4;
    let wash=.50;
    for(const w of waves)wash+=w.ux[x]*w.uz[z]+w.vx[x]*w.vz[z];
    data[i]=Math.round(wash*255);data[i+1]=im[i];data[i+2]=128;data[i+3]=255;
  }
  lawnPlate=new T.DataTexture(data,size,size);
  lawnPlate.wrapS=lawnPlate.wrapT=T.RepeatWrapping;
  lawnPlate.magFilter=T.LinearFilter;lawnPlate.minFilter=T.LinearMipmapLinearFilter;
  lawnPlate.generateMipmaps=true;lawnPlate.anisotropy=4;lawnPlate.needsUpdate=true;
  return lawnPlate;
}

const turfFunctions=`
varying vec3 vLawnWorld;
uniform sampler2D lawnPrint;
vec3 cutLawn(vec2 p) {
  vec2 along=mat2(.913,.408,-.408,.913)*p;
  vec2 broad=texture2D(lawnPrint,along/vec2(83.,54.)).rg;
  vec2 detail=texture2D(lawnPrint,along/4.7+vec2(broad.r*.72,broad.r*-.29)).rg;
  // Keep the large lawn mass legible. Let actual trees and changes in grade
  // cast its shadows, with a little continuous variation in the turf dye.
  vec3 grass=vec3(.218,.272,.090)+(broad.r-.5)*vec3(.046,.043,.016);
  float row=along.x/4.6+.16*broad.r;
  float cut=cos(row*6.2831853)*(1.-smoothstep(.12,.50,fwidth(row)));
  grass+=cut*vec3(.005,.007,.003);
  grass+=(detail.g-.502)*vec3(.32,.34,.14);
  return grass;
}
`;

export function applyLawnMaterial(THREE,material,maskTexture=null,eventTurf=false){
  const texture=makeLawnPlate(THREE);
  const previousCompile=material.onBeforeCompile.bind(material);
  const previousKey=material.customProgramCacheKey();
  material.onBeforeCompile=(shader,renderer)=>{
    previousCompile(shader,renderer);
    shader.uniforms.lawnPrint={value:texture};
    if(maskTexture)shader.uniforms.cutGrassMask={value:maskTexture};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec3 vLawnWorld;');
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nvLawnWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\n'+turfFunctions+(maskTexture?'\nuniform sampler2D cutGrassMask;':''));
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      ${maskTexture?`vec3 land=texture2D(cutGrassMask,vMapUv).rgb;
      float plantCover=dot(land,vec3(1.0));
      float lawnWeight=land.r/max(.001,plantCover)*smoothstep(.32,.53,plantCover);`:'float lawnWeight=1.0;'}
      if(lawnWeight>.003){
        vec3 cutColor=cutLawn(vLawnWorld.xz${eventTurf?'*1.65':''});
        ${eventTurf?'cutColor*=vec3(.76,.94,.89);':''}
        ${maskTexture?'':`#ifdef USE_COLOR
          cutColor*=clamp(.70+1.6*dot(vColor.rgb,vec3(.26,.62,.12)),.86,1.12);
        #endif`}
        diffuseColor.rgb=mix(diffuseColor.rgb,cutColor,lawnWeight);
      }`);
  };
  material.customProgramCacheKey=()=>previousKey+'/mown-lawn/'+(maskTexture?'mapped':eventTurf?'event':'surface');
  material.needsUpdate=true;
  return material;
}
