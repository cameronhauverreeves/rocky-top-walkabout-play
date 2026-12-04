// Fine chipped bark at bed edges and leaf litter on the wooded banks. Both
// use metre-scaled sampling so terrace elevations and terrain tiles meet.
let soilMap;
function bark(THREE) {
  if(soilMap)return soilMap;
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');let seed=927431;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  g.fillStyle='#514333';g.fillRect(0,0,512,512);
  const tones=['#65513b','#736045','#4b3c2c','#7b6246','#604936','#544534','#856e50','#685642'];
  for(let i=0;i<16000;i++){
    const x=random()*512,y=random()*512,length=1.3+random()**2*12,w=.6+random()*2.6,angle=random()*Math.PI;
    const dx=Math.cos(angle),dy=Math.sin(angle),tint=tones[Math.floor(random()*tones.length)];
    // Wrap any fragments that straddle a tile edge.
    for(let j=x<15?-1:0;j<=(x>497?1:0);j++)for(let k=y<15?-1:0;k<=(y>497?1:0);k++){
      const a=x-j*512,b=y-k*512;
      g.fillStyle=tint;g.beginPath();g.moveTo(a-dx*length*.49,b-dy*length*.49);
      g.lineTo(a+dy*w,b-dx*w);g.lineTo(a+dx*length*.51,b+dy*length*.51);
      g.lineTo(a-dy*w*.75,b+dx*w*.75);g.closePath();g.fill();
      if(i%3===0){g.strokeStyle='#ad92703e';g.lineWidth=.7;g.beginPath();g.moveTo(a-dx*length*.37,b-dy*length*.37);g.lineTo(a+dx*length*.27,b+dy*length*.27);g.stroke();}
    }
  }
  soilMap=new THREE.CanvasTexture(c);soilMap.colorSpace=THREE.SRGBColorSpace;
  soilMap.wrapS=soilMap.wrapT=THREE.RepeatWrapping;soilMap.anisotropy=6;
  return soilMap;
}
export function applySoil(THREE,mat,mask) {
  const texture=bark(THREE);
  mat.onBeforeCompile=s=>{
    s.uniforms.barkPieces={value:texture};
    if(mask)s.uniforms.soilZones={value:mask};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSoilXZ;')
      .replace('#include <project_vertex>','#include <project_vertex>\nvSoilXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSoilXZ;\nuniform sampler2D barkPieces;'+(mask?'\nuniform sampler2D soilZones;':''))
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 planting=${mask?'texture2D(soilZones,vMapUv).rgb':'vec3(0.0,1.0,0.0)'};
        vec2 soilTypes=planting.gb;
        float organic=soilTypes.x+soilTypes.y;
        if(organic>.005){
          vec3 barkBase=texture2D(barkPieces,vSoilXZ*.64).rgb;
          float fleck=texture2D(barkPieces,vec2(-vSoilXZ.y,vSoilXZ.x)*.21).g;
          vec3 oldLeaves=mix(barkBase,barkBase*vec3(.82,1.14,.73)+vec3(.018,.024,.008),soilTypes.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,oldLeaves*(.85+2.1*fleck),organic/max(.001,dot(planting,vec3(1.0)))*smoothstep(.32,.53,dot(planting,vec3(1.0))));
        }`);
  };
  mat.customProgramCacheKey=()=>mask?'planting-ground-soil-v2':'planting-bed-soil-v2';
}
