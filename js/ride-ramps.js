import {rideBoostPads} from './ride-boosts.js';

// A shallow double kicker can be rolled from either side, ridden across or
// jumped from the crest. Place it a little beyond a boost on open stretches,
// keeping the sides low so pedestrians and riders can still cross the path.
const locations=[
  ['andy-1',20],['andy-3',24],['quad',13],['hodges',12],['ped-west',10],
  ['greenway',12],['trecs',11],['greenway-east',14],['arena',18],['river',13],
  ['ag-greenway',16],['gate21',-15],['engineering',10],['riverwalk',13],
];
const length=2.8, halfWidth=1.7, flat=.92;
export function rampSites(atQuarry) {
  if(atQuarry)return [
    {x:53.8,z:-112,ux:-.089,uz:.996}, {x:-79,z:-144.1,ux:.999,uz:.05}
  ];
  return locations.map(([id,along])=>{
    const p=rideBoostPads.find(p=>p.id===id);
    return {x:p.x+along*p.ux,z:p.z+along*p.uz,ux:p.ux,uz:p.uz};
  });
}

export function rampLift(along,across) {
  const n=Math.abs(along)/length;
  const edge=Math.max(0,Math.min(1,(halfWidth-Math.abs(across))/(halfWidth-flat)));
  return n>=1 ? 0 : edge*(.50*(1-n)+.04);
}

// Layer the pads into the engineering survey. The camera reads the matching
// mesh, the walker and both vehicles sample this same profile, and a landing
// still respects any deck above or below it.
export function connectRamps(campus,ramps){
  const base=campus.surfaceHeight, below=campus.dropSupport??base;
  function surface(x,z,y,drop) {
    const pavement=drop?below(x,z,y):base(x,z,y);
    for(const r of ramps){
      const dx=x-r.x,dz=z-r.z;
      if(Math.abs(dx)>3.5||Math.abs(dz)>3.5)continue;
      const height=rampLift(dx*r.ux+dz*r.uz,dz*r.ux-dx*r.uz);
      if(!height||Math.abs(pavement-r.y)>1.1)continue;
      if(!drop||pavement+height<=y+.001)return pavement+height;
    }
    return pavement;
  }
  campus.surfaceHeight=(x,z,y)=>surface(x,z,y,false);
  campus.dropSupport=(x,z,y)=>surface(x,z,y,true);
  campus.rampCrossing=(x,z,nx,nz,y)=>{
    for(const r of ramps){
      if(Math.abs(x-r.x)>2||Math.abs(z-r.z)>2||Math.abs(r.y+.54-y)>.48)continue;
      const dx=nx-x,dz=nz-z,forward=dx*r.ux+dz*r.uz;
      if(Math.abs(forward)<.63*Math.hypot(dx,dz))continue;
      const start=(x-r.x)*r.ux+(z-r.z)*r.uz;
      if(start*forward<0&&Math.abs(forward)>=Math.abs(start) &&
          Math.abs((nz-r.z)*r.ux-(nx-r.x)*r.uz)<flat+.11)return true;
    }
    return false;
  };
}

export function installRideRamps(T,scene,campus,atQuarry){
  const positions=[],colors=[],ramps=[];
  const ink=new T.Color('#213f41'),gold=new T.Color('#ffac3e'),orange=new T.Color('#ee651e'),cream=new T.Color('#fff0c9');
  for(const r of rampSites(atQuarry)){
    const {x,z,ux,uz}=r;
    r.y=campus.surfaceHeight(x,z);
    const ground=(u,v)=>campus.surfaceHeight(x+u*ux-v*uz,z+u*uz+v*ux,r.y);
    // Do not lay a ramp through a tree, a stair or a discontinuous deck.
    if(![-2.8,0,2.8].every(u=>[-1.6,0,1.6].every(v=>{
      const y=ground(u,v);
      return Math.abs(y-r.y)<.6 && campus.canStand(x+u*ux-v*uz,z+u*uz+v*ux,y);
    })))continue;
    ramps.push(r);
    function point(u,v,lift=0){
      return [x+u*ux-v*uz,ground(u,v)+rampLift(u,v)+.012+lift,z+u*uz+v*ux];
    }
    function quad(a,b,c,d,color){
      for(const p of [a,c,b,a,d,c]){
        positions.push(...p);
        colors.push(color.r,color.g,color.b);
      }
    }
    for(const side of [-1,1]){
      for(let i=0;i<8;i++){
        const u=i*.35*side,w=(i+1)*.35*side;
        const edges=[-halfWidth,-flat,-.8,0,.8,flat,halfWidth];
        for(let j=0;j<edges.length-1;j++){
          const a=edges[j],b=edges[j+1];
          const face=j===0||j===5?orange:j===1||j===4?(i%2?gold:cream):ink;
          quad(point(u,a),point(w,a),point(w,b),point(u,b),face);
        }
      }
      // Inward chevrons and a checkerboard stripe identify the jump point.
      for(const n of [-1,1])for(const u of [.62,1.38]){
        quad(point(side*u,0,.022),point(side*(u+.27),0,.022),
          point(side*(u+.74),n*.69,.022),point(side*(u+.47),n*.69,.022),u===.62?cream:gold);
      }
      for(let i=-4;i<4;i+=2){
        const a=.2*(side===1?i:i+1),b=a+.2;
        quad(point(0,a,.013),point(side*.2,a,.013),point(side*.2,b,.013),point(0,b,.013),cream);
      }
    }
  }
  if(!ramps.length)return;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.name='Volunteer jump ramps';mesh.userData.cameraFloor=true;mesh.receiveShadow=true;
  scene.add(mesh);
  connectRamps(campus,ramps);
}
