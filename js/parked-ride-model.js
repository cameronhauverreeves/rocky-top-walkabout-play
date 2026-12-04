import { vehicleParts } from './vehicle-parts.js';

export function parkedRideMesh(T,scene,kind,capacity,kickstand=true) {
  const group=new T.Group(), {assembly,spindle,dispose}=vehicleParts(T);
  const p=assembly(group,kind), ink='#24383a', orange='#ff8118', gold='#ffa744', cream='#fff0be', alloy='#a2b5ac';
  const rod=(a,b,r,c)=>p.rod(a,b,r,c,spindle);
  const cross=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
  const bike=kind==='bike', radius=bike?.344:.142, axle=bike?.54:.52;
  const ring=new T.TorusGeometry(radius-(bike?.031:.029),bike?.031:.029,6,bike?24:16);
  const rim=new T.TorusGeometry(radius-(bike?.064:.067),.012,5,bike?24:14);
  for(const z of [-axle,axle]) {
    p.append(ring,[0,radius,z],[1,1,1],ink,cross);
    p.append(rim,[0,radius,z],[1,1,1],alloy,cross);
    const n=bike?8:4;
    for(let i=0;i<n;i++) {
      const a=i*Math.PI*2/n,r=radius-.056;
      rod([0,radius,z],[0,radius+r*Math.cos(a),z+r*Math.sin(a)],bike?.006:.014,alloy);
    }
    rod([-.045,radius,z],[.045,radius,z],bike?.022:.062,ink);
  }
  ring.dispose();rim.dispose();
  if(bike) {
    const crank=[0,.32,.035],seat=[0,.84,.18],head=[0,.86,-.41];
    rod(crank,seat,.028,orange);rod(crank,[0,.66,-.46],.033,orange);
    rod(seat,head,.027,orange);rod([0,.66,-.46],head,.036,gold);
    for(const side of [-1,1]) {
      const rear=[side*.062,radius,axle];
      rod(crank,rear,.016,orange);rod(seat,rear,.014,orange);
      rod([side*.052,radius,-axle],[0,.67,-.46],.021,ink);
    }
    rod(seat,[0,.96,.21],.019,alloy);
    p.box([0,.975,.20],[.155,.052,.231],'#64472f');
    rod(head,[0,1,-.49],.021,alloy);
    rod([-.29,.995,-.47],[.29,.995,-.47],.021,ink);
    for(const side of [-1,1]) {
      rod([side*.19,.995,-.47],[side*.31,1.01,-.438],.027,'#554c3a');
      rod([side*.057,.32,.035],[side*.075,.32+side*.105,.035+side*.09],.014,ink);
      p.box([side*.111,.32+side*.105,.035+side*.09],[.092,.025,.072],ink);
    }
    p.box([0,.729,.53],[.144,.024,.32],ink);
    rod([-.055,.72,.60],[-.063,radius,.54],.01,alloy);
    rod([.055,.72,.60],[.063,radius,.54],.01,alloy);
    p.box([0,.726,.69],[.064,.031,.014],'#ce4730');
    rod([0,.857,-.31],[0,.857,-.345],.029,cream);
    if(kickstand)rod([-.028,.31,.18],[-.17,.013,.30],.013,alloy);
  } else {
    p.box([0,.153,.05],[.246,.083,.74],ink);
    p.box([0,.184,.05],[.25,.023,.74],orange);
    p.box([0,.204,.05],[.224,.015,.69],'#3e5051');
    rod([0,.15,-.30],[0,.35,-.505],.041,orange);
    rod([0,radius,-axle],[0,.35,-.505],.036,ink);
    rod([0,.35,-.505],[0,1.21,-.353],.033,orange);
    rod([0,.94,-.40],[0,1.03,-.385],.037,cream);
    rod([0,1.19,-.355],[0,1.265,-.341],.027,ink);
    rod([-.31,1.25,-.35],[.31,1.25,-.35],.024,ink);
    p.box([0,1.273,-.37],[.096,.035,.075],alloy);
    p.box([0,1.19,-.402],[.073,.05,.03],cream);
    p.box([0,.252,.51],[.113,.030,.29],ink);
    rod([0,radius,axle],[0,.13,.38],.041,ink);
    p.box([0,.247,.66],[.076,.033,.014],'#df4d32');
    if(kickstand)rod([-.085,.137,.16],[-.167,.013,.24],.011,alloy);
  }
  const model=p.finish().children[0];
  dispose();
  const mesh=new T.InstancedMesh(model.geometry,model.material,capacity);
  mesh.name=kind==='bike'?'Parked campus bikes':'Parked electric scooters';
  mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
