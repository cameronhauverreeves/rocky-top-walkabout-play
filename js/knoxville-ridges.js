import {heightMeters} from './knoxville-survey.js';
export const regionalHalfSize=5600;
const half=regionalHalfSize,step=40,row=281;
const elevations=Uint8Array.from(atob(heightMeters),c=>c.charCodeAt(0));
export function regionalGroundHeight(x,z){
  const u=Math.max(0,Math.min(279.99999,(x+half)/step)),v=Math.max(0,Math.min(279.99999,(z+half)/step));
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,offset=j*row+i;
  return ((1-a)*elevations[offset]+a*elevations[offset+1])*(1-b)+((1-a)*elevations[offset+row]+a*elevations[offset+row+1])*b-55;
}
// The survey image supplies actual woodland, neighborhoods, and clearings. Pull
// a handful of inks out of those shapes, then let successive surveyed hills
// fall into blue as their distance from the player increases.
export const regionalInkShader = `
vec3 regionalInk(vec3 photo,float vRidgeSlope,float vRidgeDepth){
  float value=dot(photo,vec3(.28,.55,.17));
  float skin=smoothstep(.122,.153,value);
  vec3 woods=mix(vec3(.070,.130,.095),vec3(.143,.207,.127),skin);
  woods=mix(woods,vec3(.265,.292,.157),smoothstep(.185,.233,value)*.86);
  float clearing=smoothstep(.242,.299,value);
  woods=mix(woods,vec3(.363,.350,.214),clearing);
  float masonry=(1.-smoothstep(.014,.049,photo.g-photo.r))*smoothstep(.12,.24,value);
  vec3 town=mix(vec3(.222,.233,.193),vec3(.381,.353,.261),smoothstep(.19,.30,value));
  vec3 local=mix(woods,town,masonry*.90);
  float shade=1.-smoothstep(-.13,-.045,vRidgeSlope);
  float lit=smoothstep(.04,.135,vRidgeSlope);
  local=mix(local,vec3(.077,.165,.150),shade*.45);
  local=mix(local,vec3(.349,.366,.217),lit*.32);
  vec3 smoke=mix(vec3(.126,.255,.267),vec3(.253,.370,.340),.20+.55*lit+.23*skin);
  return mix(local,smoke,.92*smoothstep(690.,3500.,vRidgeDepth));
}
`;

export function regionalRidgeMaterial(T,map) {
  const material=new T.MeshBasicMaterial({map,toneMapped:false});
  material.userData.posterInk=true;
  material.onBeforeCompile=shader=>{
    const varyings='\nvarying float vRidgeSlope; varying float vRidgeDepth;\n';
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>'+varyings)
      .replace('#include <project_vertex>',`#include <project_vertex>
        vRidgeSlope=dot(normal.xz,vec2(-.77,-.64));
        vRidgeDepth=length(mvPosition.xyz);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>'+varyings+regionalInkShader)
      .replace('#include <map_fragment>',`#include <map_fragment>
        diffuseColor.rgb=regionalInk(diffuseColor.rgb,vRidgeSlope,vRidgeDepth);`);
  };
  material.customProgramCacheKey=()=>'Knoxville-survey-poster-ridges-v1';
  return material;
}
