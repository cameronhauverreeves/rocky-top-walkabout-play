// Shared, low-cost meshes. No particles attached to the camera: a leaf has
// a real tree and landing point and a flock keeps its course as you move.
export function createOctoberAir(T,scene,campus,quarry){
  const transform=new T.Object3D();
  function instances(name,geometry,material,count){
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  }
  const leaf=new T.Shape();
  leaf.moveTo(0,-.11);
  for(const [x,y] of [[-.019,-.051],[-.09,-.022],[-.064,.012],[-.101,.05],[-.043,.036],[-.046,.079],
    [0,.112],[.046,.079],[.043,.036],[.101,.05],[.064,.012],[.09,-.022],[.019,-.051]])leaf.lineTo(x,y);
  const leaves=instances('Windfall',new T.ShapeGeometry(leaf),new T.MeshLambertMaterial({side:T.DoubleSide}),28);
  const warm=['#eaa434','#e5752b','#e8c563','#c15325','#cb932a'];
  const motes=Array.from({length:leaves.count},(_,i)=>{
    leaves.setColorAt(i,new T.Color(warm[i%warm.length]));
    return {age:0,life:0,retry:0,phase:i*2.4,number:i};
  });
  const wing=new T.BufferGeometry();
  wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.18,.40,.072,-.09,.77,0,-.12,.38,.072,.11,0,0,.108],3));
  wing.setIndex([0,1,4,1,3,4,1,2,3]);
  const birds=instances('Over the river',wing,new T.MeshBasicMaterial({color:'#31474d',side:T.DoubleSide}),14);
  const flags=quarry?null:checkerFlags(T,scene,campus);
  let clock=0,refresh=-1,lastX=Infinity,lastZ=Infinity;
  const trees=[];
  function windfall(viewer){
    if(clock>refresh||Math.abs(viewer.x-lastX)+Math.abs(viewer.z-lastZ)>15){
      refresh=clock+1.2;lastX=viewer.x;lastZ=viewer.z;trees.length=0;
      for(const tree of campus.birdPerches??[]){
        if(Math.abs(tree.x-viewer.x)<24&&Math.abs(tree.z-viewer.z)<24&&Math.abs(tree.y-viewer.floorY)<15)trees.push(tree);
      }
    }
    let count=0;
    for(const m of motes){
      if(m.age>=m.life){
        if(!trees.length||m.number%28>=trees.length*4||clock<m.retry)continue;
        const p=trees[(m.number*19)%trees.length],a=m.phase;
        m.x=p.x+Math.cos(a)*1.62;m.z=p.z+Math.sin(a)*1.62;
        m.y=p.y-.5;
        m.floor=campus.surfaceHeight(m.x+2.4,m.z+1,p.y-4)+.028;
        if(!Number.isFinite(m.floor)||m.y<m.floor+.8){m.retry=clock+1.5;m.phase+=1.3;continue;}
        m.life=(m.y-m.floor)*.58+2.4;
        m.age=m.number<28?m.life*(m.number/28):0;
        m.number+=29;m.phase+=1.33;
      }
      const t=clock+m.phase,f=Math.min(1,m.age/(m.life-1.85));
      const x=m.x+2.4*f+.39*f*Math.sin(t*4)*(1-f);
      const z=m.z+f+1.24*Math.sin(t*2.2)*f*(1-f);
      transform.position.set(x,m.y+(m.floor-m.y)*f,z);
      transform.rotation.set(f*Math.PI/2+Math.sin(t*4)*(1-f),Math.cos(t*2)*(1-f),m.phase+f*5,'XYZ');
      transform.scale.setScalar(Math.min(1,m.age*4,(m.life-m.age)*3)*.89);
      transform.updateMatrix();leaves.setMatrixAt(count++,transform.matrix);
    }
    leaves.count=count;leaves.visible=count>0;leaves.instanceMatrix.needsUpdate=true;
  }
  function flock(viewer){
    const x=clock*8.4+96+Math.round((viewer.x-clock*8.4-96)/385)*385;
    const z=Math.round((viewer.z+54)/278)*278-54+Math.sin(clock*.19)*36;
    const alpha=Math.atan2(8.4,Math.cos(clock*.19)*6.84);
    transform.scale.setScalar(1);
    for(let i=0;i<7;i++){
      const dx=(i+1)>>1,side=i%2?1:-1;
      const stretch=Math.sin(clock*.93+i);
      transform.position.set(x-4.4*dx+stretch,93+i*.55+Math.sin(clock*.58+i),z+dx*side*3.6+stretch);
      const flap=.05+Math.sin(clock*8+i*1.72)*Math.max(0,Math.cos(.93*clock+i*.27))*.84;
      for(const s of [-1,1]){
        transform.rotation.set(s<0?Math.PI:0,alpha+(s<0?Math.PI:0),flap,'YZX');
        transform.updateMatrix();birds.setMatrixAt(i*2+(s===1?1:0),transform.matrix);
      }
    }
    birds.visible=true;birds.instanceMatrix.needsUpdate=true;
  }
  return (dt,viewer,reduced)=>{
    if(reduced||campus.inHperGym?.(viewer.x,viewer.z)||campus.inRobinsonLobby?.(viewer.x,viewer.z)){
      birds.visible=leaves.visible=false;
      return;
    }
    if(dt<=0)return;
    clock+=dt;
    for(const m of motes)m.age+=dt;
    windfall(viewer);
    flock(viewer);
    flags?.(clock,viewer);
  };
}

// Pin the leading edge and let the fabric curl along the free edge.
// Two checker standards mark the pickup game and the cornhole lane.
function checkerFlags(T,scene,campus){
  const positions=[],colors=[],indices=[],orange=new T.Color('#fe7d24'),cream=new T.Color('#fff0c9');
  for(let x=0;x<12;x++)for(let y=0;y<4;y++){
    const i=positions.length/3;
    const ink=(Math.floor(x/2)+y)%2?orange:cream;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push((x+u)*.114,3.87-(y+v)*.228,0);
      colors.push(ink.r,ink.g,ink.b);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const cloth=new T.BufferGeometry();
  cloth.setAttribute('position',new T.Float32BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  cloth.setIndex(indices);cloth.computeBoundingSphere();cloth.boundingSphere.radius+=.43;
  const print=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const mast=new T.CylinderGeometry(.024,.042,4,8).translate(0,2,0),bronze=new T.MeshLambertMaterial({color:'#775c42'});
  const sites=[[35,-43.9],[241.5,-155.2]];
  for(const [x,z] of sites){
    const pole=new T.Mesh(mast,bronze);
    pole.name='Checker standard';pole.position.set(x,campus.surfaceHeight(x,z),z);
    pole.rotation.y=-.46;pole.add(new T.Mesh(cloth,print));scene.add(pole);
  }
  return (clock,viewer)=>{
    if(!sites.some(([x,z])=>Math.abs(x-viewer.x)<184&&Math.abs(z-viewer.z)<184))return;
    const pos=cloth.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=positions[3*i],y=positions[3*i+1];
      const phase=x*6-clock*5.4+y*.52;
      pos.setXYZ(i,x,y+x*(.035*Math.sin(phase)-.045),x*(.18*Math.cos(phase)+.04*Math.sin(phase*2.7)));
    }
    pos.needsUpdate=true;
  };
}
