import {vehicleParts} from './vehicle-parts.js';

// Both tyres sit on the same axle stations as the bicycle. The steering pivot
// is just ahead of the contact patch; it carries the fork, mast and both grips.
export const scooterRadius=.142, scooterDeckY=.184;
const axleZ=.53, pivotZ=-.55, gripY=1.265, gripZ=-.347;
const ink='#253638', tire='#242c2c', orange='#ff8827', saffron='#ffb55a';
const silver='#9faeaa', graphite='#435454', cream='#ffeac3';

export function scooterGripAt(point,side,angle) {
  const x=side*.254,z=gripZ-pivotZ,c=Math.cos(angle),s=Math.sin(angle);
  return point.set(x*c+z*s,gripY,-x*s+z*c+pivotZ);
}

export function createScooter(T){
  const group=new T.Group();
  group.name='Electric kick scooter';group.visible=false;
  const {assembly,wheelRing,dispose}=vehicleParts(T);
  const body=assembly(group,'Battery deck and tail');
  const front=assembly(group,'Scooter steering mast',[0,0,pivotZ]);
  const local=p=>[p[0],p[1],p[2]-pivotZ];
  const mast=(a,b,r,c)=>front.rod(local(a),local(b),r,c);
  const tau=2*Math.PI;
  // Rounded battery enclosure and raised nonslip deck. A narrow orange reveal
  // runs along both edges of the footboard.
  body.box([0,.128,.055],[.236,.09,.735],ink);
  body.box([0,.158,.055],[.251,.023,.745],orange);
  body.box([0,.175,.055],[.251,.018,.735],graphite);
  for(const z of [-.313,.423]){
    body.ball([0,.129,z],[.118,.045,.04],ink);
    body.ball([0,.172,z],[.125,.012,.042],graphite);
  }
  for(let i=0;i<18;i++)body.box([0,scooterDeckY+.001,-.294+i*.040],[.210,.002,.006],ink);
  for(const x of [-.115,.115]){
    for(const z of [-.25,.32])body.ball([x,.184,z],[.005,.002,.005],silver);
    body.box([x,.131,-.08],[.010,.015,.092],saffron);
    body.rod([x*.90,.15,-.291],[x*.28,.34,-.495],.027,orange);
    body.rod([x*.92,.12,.29],[x*.59,scooterRadius,axleZ],.022,ink);
  }
  body.rod([-.11,.118,.25],[-.128,.106,.395],.012,silver);
  body.rod([0,.317,-.476],[0,.378,-.491],.048,graphite);
  // A stamped mudguard wraps the tyres. Use one curved skin, with short
  // skirts at the edges so the rear fender has depth from behind.
  function mudguard(part,z,from,to,color){
    const pos=[],ix=[];
    for(let i=0;i<=14;i++){
      const a=from+(to-from)*i/14;
      for(const [x,r] of [[-.050,.157],[-.047,.174],[.047,.174],[.050,.157]]){
        pos.push(x,scooterRadius+r*Math.cos(a),z+r*Math.sin(a));
      }
      if(i)for(let j=0;j<3;j++){
        const n=i*4+j;ix.push(n-4,n,n-3,n,n+1,n-3);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);
    geo.computeVertexNormals();
    part.append(geo,[0,0,0],[1,1,1],color);geo.dispose();
  }
  mudguard(body,axleZ,-1.28,1.30,graphite);
  for(const side of [-1,1]){
    body.rod([side*.061,scooterRadius,.535],[side*.045,.257,.629],.006,silver);
    body.box([side*.042,.278,.621],[.016,.021,.022],orange);
  }
  body.box([0,.241,.681],[.094,.042,.027],ink);
  body.box([0,.243,.698],[.077,.027,.009],'#ed4439');
  body.finish();

  for(const side of [-1,1]){
    mast([side*.061,scooterRadius,-axleZ],[side*.053,.283,-.541],.015,silver);
    mast([side*.053,.267,-.54],[side*.037,.362,-.494],.022,ink);
  }
  mudguard(front,-axleZ-pivotZ,-.67,1.25,orange);
  mast([0,.325,-.504],[0,1.16,-.366],.030,orange);
  mast([0,.398,-.492],[0,.460,-.482],.040,ink);
  front.box(local([0,.43,-.454]),[.034,.078,.021],silver);
  mast([0,.97,-.397],[0,1.11,-.374],.031,saffron);
  mast([0,1.14,-.369],[0,gripY,-.351],.024,ink);
  front.box(local([0,1.198,-.398]),[.067,.042,.035],ink);
  front.box(local([0,1.199,-.418]),[.053,.028,.009],cream);
  for(const side of [-1,1]){
    mast([0,1.245,-.366],[side*.19,gripY,-.357],.016,graphite);
    mast([side*.181,gripY,-.357],[side*.310,gripY,-.340],.019,ink);
    mast([side*.302,gripY,-.341],[side*.315,gripY,-.34],.021,orange);
    front.curve([[side*.169,1.251,-.36],[side*.20,1.218,-.383],[side*.269,1.214,-.386]].map(local),.005,silver,6);
  }
  front.box(local([0,1.263,-.363]),[.081,.032,.066],ink);
  front.box(local([0,1.281,-.362]),[.063,.004,.045],'#7bb3a5');
  for(let i=0;i<3;i++)front.box(local([-.019+i*.015,1.284,-.362]),[.009,.002,.022],cream);
  front.curve([[.18,1.24,-.37],[.119,1.10,-.482],[.030,.96,-.467],[.031,.49,-.487]].map(local),.005,ink,14);
  const steering=front.finish();
  function wheel(parent,z,frontWheel){
    const wheel=assembly(parent,frontWheel?'Scooter front tyre':'Scooter rear tyre',[0,scooterRadius,z]);
    wheelRing(wheel,.112,.030,0,tire,10);
    wheel.rod([-.034,0,0],[.034,0,0],.095,graphite);
    for(const side of [-1,1]){
      wheelRing(wheel,.096,.005,side*.032,silver);
      wheel.rod([side*.034,0,0],[side*.041,0,0],frontWheel?.043:.071,ink);
      for(let i=0;i<5;i++){
        const a=tau*i/5;
        wheel.rod([side*.035,.054*Math.cos(a),.054*Math.sin(a)],
          [side*.035,.088*Math.cos(a+.16),.088*Math.sin(a+.16)],.006,silver);
      }
      wheel.box([side*.033,.102,0],[.006,.015,.040],saffron);
    }
    return wheel.finish();
  }
  const rear=wheel(group,axleZ,false),nose=wheel(steering,-axleZ-pivotZ,true);
  dispose();
  const camber=new T.Quaternion(),forwardAxis=new T.Vector3(0,0,1);
  const axle=new T.Vector3(),up=new T.Vector3(0,1,0),center=new T.Vector3();
  function frontContact(out,bank){
    camber.setFromAxisAngle(forwardAxis,bank);
    axle.set(1,0,0).applyQuaternion(steering.quaternion).applyQuaternion(camber);
    out.copy(up).addScaledVector(axle,-axle.y).normalize().multiplyScalar(-scooterRadius);
    return out.add(center.copy(nose.position).applyQuaternion(steering.quaternion).add(steering.position).applyQuaternion(camber));
  }
  function update({scooting=false,travel=0,steering:angle=0}){
    group.visible=scooting;
    if(!scooting)return;
    steering.rotation.y=angle;
    nose.rotation.x=rear.rotation.x=-travel/scooterRadius;
  }
  return {group,update,frontContact};
}
