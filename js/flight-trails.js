// Short wisps of pale ink follow the positions the hands actually passed through.
export function createFlightTrails(T,scene,person,rig) {
  const samples=16, interval=1/36, lifetime=.38;
  const hands=[-1,1].map(side=>person.getObjectByName('Hand '+side));
  const stamp=()=>({at:0,power:0,points:[new T.Vector3(),new T.Vector3()],across:new T.Vector3()});
  const history=Array.from({length:samples},stamp), previous=stamp(), current=stamp();
  const vertexCount=samples*4, positions=new Float32Array(vertexCount*3), colors=new Float32Array(vertexCount*4);
  const indices=[];
  for(let s=0;s<2;s++) {
    const color=new T.Color(s===0?'#fff1ce':'#d8eee4');
    for(let i=0;i<samples;i++) {
      const v=2*(s*samples+i);
      for(let j=v;j<=v+1;j++) color.toArray(colors,j*4);
      if(i<samples-1) indices.push(v,v+1,v+2,v+1,v+3,v+2);
    }
  }
  const geometry=new T.BufferGeometry();
  const coords=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  const ink=new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',coords);geometry.setAttribute('color',ink);geometry.setIndex(indices);
  const wisps=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false}));
  wisps.name='Slipstream at Davy’s fingertips';
  wisps.frustumCulled=false;wisps.visible=false;
  wisps.material.forceSinglePass=true;
  // A curved trail can pass close to the chase camera. Fade it there before
  // perspective magnifies a hairline into a stripe in front of the rider.
  wisps.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float vWispDepth;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n vWispDepth=-mvPosition.z;');
    shader.fragmentShader='varying float vWispDepth;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.a*=smoothstep(1.1,3.3,vWispDepth);');
  };
  scene.add(wisps);
  const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let time=0, next=0, cursor=0, count=0, emitting=false;

  function clear() { wisps.visible=emitting=false;count=0; }
  function sample(t,alpha) {
    const dst=history[cursor];
    dst.at=t;
    dst.power=T.MathUtils.lerp(previous.power,current.power,alpha);
    dst.across.lerpVectors(previous.across,current.across,alpha).normalize();
    for(let s=0;s<2;s++) dst.points[s].lerpVectors(previous.points[s],current.points[s],alpha);
    cursor=(cursor+1)%samples;count=Math.min(count+1,samples);
  }
  function update(flight,dt) {
    time+=dt;
    if(reducedMotion?.matches || flight.speed<2 || flight.hover) { clear();return; }
    const turning=T.MathUtils.smoothstep(Math.abs(flight.bank),.48,.9);
    current.power=T.MathUtils.smoothstep(flight.speed,17,32)*Math.max(turning,flight.boost,Math.abs(flight.roll||0)>.02?.90:0);
    if(current.power>.035) {
      for(let s=0;s<2;s++) hands[s].getWorldPosition(current.points[s]);
      current.across.set(1,0,0).transformDirection(rig.matrixWorld);
      // A viewpoint jump or a new boost starts a fresh trail at these hands.
      if(!emitting || current.points[0].distanceTo(previous.points[0])>3+flight.speed*dt*2) {
        clear();sample(time,1);next=time+interval;
      } else {
        while(next<=time) {
          sample(next,T.MathUtils.clamp((next-previous.at)/(time-previous.at||interval),0,1));
          next+=interval;
        }
      }
      previous.at=time;previous.power=current.power;previous.across.copy(current.across);
      for(let s=0;s<2;s++) previous.points[s].copy(current.points[s]);
      emitting=true;
    } else emitting=false;
    if(!count) return;
    const oldest=(cursor+samples-count)%samples, newest=history[(cursor+samples-1)%samples];
    if(time-newest.at>=lifetime) { clear();return; }
    // Pad the unused part with coincident, transparent vertices. Both tapered
    // ribbons share one draw and fixed storage, including their moving tips.
    for(let i=0;i<samples;i++) {
      const liveTip=emitting&&i===samples-1;
      const n=i-(samples-1-count);
      const pt=liveTip?current:history[(oldest+Math.max(0,Math.min(count-1,n)))%samples];
      const age=liveTip?0:time-pt.at;
      const fade=1-T.MathUtils.smoothstep(age,0,lifetime);
      const width=pt.power*fade*(.008+.024*T.MathUtils.smoothstep(age,0,.075));
      for(let s=0;s<2;s++) {
        const p=pt.points[s],side=pt.across;
        const v=2*(s*samples+i);
        coords.setXYZ(v,p.x-width*side.x,p.y-width*side.y,p.z-width*side.z);
        coords.setXYZ(v+1,p.x+width*side.x,p.y+width*side.y,p.z+width*side.z);
        const alpha=n<0?0:.48*pt.power*fade;
        colors[v*4+3]=colors[(v+1)*4+3]=alpha;
      }
    }
    coords.needsUpdate=ink.needsUpdate=true;wisps.visible=count>1;
  }
  return {clear,update};
}
