// The underlying terrain is a map of physical finishes. Roofs and the optional
// reference map have a separate imagery texture. Neither camera mode samples it here.
import { mapBounds } from './aerial.js';
import { inferredPaving, inferredEarth, railLines, extraGround } from './ground-survey.js';
import { sidewalkAreas, crosswalkAreas } from './hardscape-survey.js';
import { campusStreetIds, campusStreetOutlines } from './campus-street-survey.js';
import { streetMedianCover } from './campus-street-medians.js';

const colors={
  asphalt:'#526266', concrete:'#e0d8c8', pavers:'#ab8067', gravel:'#a99d82',
  soil:'#af8355', sand:'#d9be86', track:'#5f6d6c', sport:'#738a49', water:'#5c929a',
  grass:'#919745', mulch:'#70583a', wood:'#52664b'
};
const pedestrian=new Set(['footway','pedestrian','steps','path']);
function streetFinish(w){
  const s=w.tags?.surface;
  if(s==='sett'||s==='paving_stones')return 'pavers';
  if(s==='dirt'||s==='unpaved')return 'soil';
  if(s==='fine_gravel'||s==='gravel')return 'gravel';
  if(s==='asphalt')return 'asphalt';
  if(s==='concrete'||pedestrian.has(w.type))return 'concrete';
  return 'asphalt';
}
function areaFinish(a){
  if(a.type==='paved')return streetFinish({...a,type:'footway'});
  if(a.type==='parking')return a.tags?.surface==='gravel'?'gravel':'asphalt';
  if(a.type==='construction')return 'soil';
  if(a.type==='pitch')return a.tags?.surface==='sand'?'sand':'sport';
  if(a.type==='swimming_pool')return 'water';
  if(a.type==='stadium'||a.type==='bleachers')return 'concrete';
  return a.type in colors?a.type:null;
}
function fill(c,a,color){
  if(!color||a.ring.length<3)return;
  c.fillStyle=color;c.beginPath();
  for(const ring of [a.ring,...(a.holes||[])]){
    c.moveTo(...ring[0]);for(let i=1;i<ring.length;i++)c.lineTo(...ring[i]);c.closePath();
  }
  c.fill('evenodd');
}
function stroke(c,points,width,color){
  if(points.length<2)return;
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke();
}
export function createGroundFinish(THREE,areas,ways,overrides){
  const {minX,minZ,maxX,maxZ}=mapBounds,pixels=1.4;
  const canvas=document.createElement('canvas');
  canvas.width=Math.round((maxX-minX)*pixels);canvas.height=Math.round((maxZ-minZ)*pixels);
  const c=canvas.getContext('2d',{willReadFrequently:true});c.fillStyle=colors.asphalt;c.fillRect(0,0,canvas.width,canvas.height);
  c.setTransform(pixels,0,0,pixels,-minX*pixels,-minZ*pixels);
  c.save();c.scale(.5,.5);
  for(const [path,color] of [[inferredPaving,colors.concrete],[inferredEarth,colors.soil]]){
    c.fillStyle=color;c.fill(new Path2D(path),'evenodd');
  }
  c.restore();
  for(const a of overrides)if(a.base)fill(c,a,colors[a.type]);
  for(const a of areas)fill(c,a,colors[areaFinish(a)]);
  for(const a of extraGround)fill(c,a,colors[a.type]);
  c.lineJoin='round';c.lineCap='round';
  for(const line of railLines)stroke(c,line,3.65,colors.gravel);
  for(const a of streetMedianCover)fill(c,a,colors[a.type]);
  for(const a of campusStreetOutlines)fill(c,a,colors.asphalt);
  for(const w of ways){
    if(w.bridge||w.tags?.tunnel==='yes'||campusStreetIds.has(w.id))continue;
    stroke(c,w.points,w.width,colors[streetFinish(w)]);
  }
  for(const a of [...sidewalkAreas,...crosswalkAreas])fill(c,a,colors.concrete);
  for(const a of overrides)if(!a.base)fill(c,a,colors[a.type]);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=6;
  // Keep a small neighbourhood of the authored finish map in CPU memory. A ride
  // can cross a lot edge or a gravel trail without reading a canvas every frame.
  const classes=new Map();
  for(const name of ['soil','sand','gravel','mulch','wood','grass','sport']){
    classes.set(parseInt(colors[name].slice(1),16),name==='grass'||name==='sport'?'grass':'loose');
  }
  let tile,left,top;
  function bikeSurface(x,z){
    const px=Math.floor((x-minX)*pixels),pz=Math.floor((z-minZ)*pixels);
    if(px<0||pz<0||px>=canvas.width||pz>=canvas.height)return 'paved';
    if(!tile||px<left||px>=left+tile.width||pz<top||pz>=top+tile.height){
      left=Math.max(0,px-32);top=Math.max(0,pz-32);
      tile=c.getImageData(left,top,Math.min(64,canvas.width-left),Math.min(64,canvas.height-top));
    }
    const i=4*((pz-top)*tile.width+px-left),d=tile.data;
    return classes.get((d[i]<<16)|(d[i+1]<<8)|d[i+2])??'paved';
  }
  return {texture,bikeSurface};
}

function grainTexture(THREE){
  const size=256,data=new Uint8Array(size*size*4);
  let seed=5960793;
  for(let i=0;i<data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const a=seed>>>24,b=seed>>>16&255;
    data[i]=a;data[i+1]=b;data[i+2]=a<40?25:b>224?224:125;data[i+3]=255;
  }
  const texture=new THREE.DataTexture(data,size,size);texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=6;texture.needsUpdate=true;
  return texture;
}
export function detailGroundFinish(THREE,material){
  const grain=grainTexture(THREE),prior=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
  material.userData.mappedAsphaltInk=true;
  const linear=hex=>'vec3('+new THREE.Color(hex).toArray().map(n=>n.toFixed(5)).join(',')+')';
  material.onBeforeCompile=(shader,renderer)=>{
    prior(shader,renderer);
    shader.uniforms.mineralGrain={value:grain};
    shader.uniforms.finishPixel={value:new THREE.Vector2(1/material.map.image.width,1/material.map.image.height)};
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D mineralGrain;
      uniform vec2 finishPixel;
      // A boundary is the meeting of two finishes. Preserve its subpixel
      // position in the survey while limiting its visual width to a screen
      // pixel. At flight scale the filtered overview already supplies coverage.
      vec3 finishEdge(sampler2D finishes, vec3 center,vec2 uv){
        vec2 span=fwidth(uv)/finishPixel;
        float coverage=max(span.x,span.y);
        if(coverage>.92)return center;
        vec2 off=finishPixel*1.42;
        vec3 x0=texture2D(finishes,uv-vec2(off.x,0.)).rgb,x1=texture2D(finishes,uv+vec2(off.x,0.)).rgb;
        vec3 z0=texture2D(finishes,uv-vec2(0.,off.y)).rgb,z1=texture2D(finishes,uv+vec2(0.,off.y)).rgb;
        vec3 a=x0,b=x1;
        if(length(z0-z1)>length(x0-x1)){a=z0;b=z1;}
        vec3 delta=b-a;float spread=dot(delta,delta);
        if(spread<.0006)return center;
        float t=clamp(dot(center-a,delta)/spread,0.,1.);
        float width=clamp(.014+.54*coverage,.018,.48);
        return mix(center,mix(a,b,smoothstep(.5-width,.5+width,t)),1.-smoothstep(.45,.92,coverage));
      }
      float groundJoint(vec2 p,float width){
        vec2 footprint=max(fwidth(p),vec2(.0001)),dist=abs(fract(p+.5)-.5);
        vec2 line=1.-smoothstep(max(vec2(0.),vec2(width)-footprint*.5),width+footprint*.5,dist);
        line*=1.-smoothstep(vec2(.08),vec2(.45),footprint);
        return max(line.x,line.y);
      }`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec3 finish=finishEdge(map,diffuseColor.rgb,vMapUv);
      float asphaltInk=1.-smoothstep(.017,.058,distance(finish,${linear(colors.asphalt)}));
      diffuseColor.rgb=finish;
      vec2 groundUV=vLawnWorld.xz;
      vec3 fine=texture2D(mineralGrain,groundUV/.85).rgb;
      vec3 coarse=texture2D(mineralGrain,groundUV/3.86).rgb;
      float castSlab=1.-smoothstep(.025,.090,distance(finish,${linear(colors.concrete)}));
      float laidBrick=1.-smoothstep(.020,.064,distance(finish,${linear(colors.pavers)}));
      float pebble=1.-smoothstep(.025,.090,distance(finish,${linear(colors.gravel)}));
      // A little open paper and a few darker seeds of aggregate. Keep the body of
      // the ink quiet, particularly across broad lots viewed from the stadium.
      float tooth=smoothstep(.77,.94,fine.r)*.11-smoothstep(.68,.93,fine.g)*.072;
      diffuseColor.rgb*=1.+tooth+(coarse.g-.5)*.038+(fine.b-.5)*pebble*.19;
      vec2 local=mat2(.757,.653,-.653,.757)*groundUV;
      float slabJoints=groundJoint(local/2.8,.0020);
      vec2 brick=local/vec2(.215,.104);
      brick.x+=.5*mod(floor(brick.y),2.);
      float mortar=groundJoint(brick,.025);
      diffuseColor.rgb*=1.-.32*castSlab*slabJoints-.21*laidBrick*mortar;`);
  };
  material.customProgramCacheKey=()=>key+'/printed-ground-finish';
}
