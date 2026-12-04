// Two paper-cut jets behind the rear wheel, with small lozenges peeling off
// into the slipstream. All of the boost art shares a single draw call.
export function createBoostWake(T, rig) {
  const vertices=[], colors=[], drift=[], phases=[], indices=[];
  const orange=new T.Color('#ff802e'), gold=new T.Color('#ffc554'), cream=new T.Color('#fff3c5');
  function vertex(x,y,z,color,progress,seed) {
    vertices.push(x,y,z);
    colors.push(color.r,color.g,color.b);
    drift.push(progress);
    phases.push(seed);
    return vertices.length/3-1;
  }
  for (const side of [-1,1]) {
    // Cross sections of the jet widen behind the fork, then taper to a point.
    const start=vertices.length/3;
    for (const [z,r,progress,color] of [[0,.046,0,cream],[.25,.12,.18,cream],[.75,.075,.56,gold],[1.64,.006,1,orange]]) {
      for (let face=0;face<5;face++) {
        const angle=2*Math.PI*face/5;
        vertex(side*(.122+.07*progress)+r*Math.cos(angle),.15+.08*progress+r*Math.sin(angle),z,color,progress,side);
      }
    }
    for (let ring=0;ring<3;ring++) for(let face=0;face<5;face++) {
      const a=start+ring*5+face,b=start+ring*5+(face+1)%5;
      indices.push(a,b,a+5,a+5,b,b+5);
    }
    // The negative seed marks a spark rather than a jet vertex in the shader.
    for (let i=0;i<8;i++) {
      const seed=((i*.618+.23+(side===1?.13:0))%1);
      const x=side*(.16+seed*.23), y=.17+seed*.16;
      const index=vertices.length/3, color=i%3?gold:cream;
      vertex(x,y,0,color,.8,-2-seed);
      vertex(x-.023,y-.01,.12,color,.8,-2-seed);
      vertex(x,y+.02,.32,color,.8,-2-seed);
      vertex(x+.023,y+.013,.12,color,.8,-2-seed);
      indices.push(index,index+1,index+2,index,index+2,index+3);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('wakeTravel',new T.Float32BufferAttribute(drift,1));
  geometry.setAttribute('wakePhase',new T.Float32BufferAttribute(phases,1));
  geometry.setIndex(indices);
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.4,1.7),2.4);
  const clock={value:0}, strength={value:0};
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  material.onBeforeCompile=shader=>{
    shader.uniforms.wakeClock=clock;
    shader.uniforms.wakeStrength=strength;
    shader.vertexShader='attribute float wakeTravel; attribute float wakePhase; uniform float wakeClock; uniform float wakeStrength;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      if(wakePhase < -1.5) {
        float age=fract(wakeClock*1.45-wakePhase);
        transformed.z+=.34+age*2.65;
        transformed.y+=age*age*(.18+.30*(-wakePhase-2.0));
        transformed.x*=.85+age*.95;
      } else {
        transformed.x+=.035*wakeTravel*sin(wakeClock*13.+wakePhase+3.*wakeTravel);
        transformed.z*=1.+.13*sin(wakeClock*11.+wakePhase);
      }
      transformed.z*=wakeStrength;
      transformed.x*=.6+.4*wakeStrength;`);
  };
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Volunteer boost wake';
  mesh.visible=false;
  rig.add(mesh);
  return function showWake(time,remaining,scooting,reducedMotion) {
    mesh.visible=remaining>0 && !reducedMotion;
    if (!mesh.visible) return;
    mesh.position.z=scooting?.45:.55;
    clock.value=time;
    strength.value=Math.min(1,remaining/.48);
  };
}
