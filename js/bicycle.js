import {vehicleParts} from './vehicle-parts.js';
// Metric rider contacts. The wheels roll toward -Z and the drivetrain sits on +X.
const radius = .345;
const crank = [0, .318, .035];
export const headset = [0, .865, -.407];
const headAngle = Math.atan2(.049,.201);
const headAxisY = Math.cos(headAngle), headAxisZ = Math.sin(headAngle);

// Rotate around the frame's sloping head tube. The grips and fork share this joint.
export function setSteeringRotation(rotation, angle) {
  const halfSin = Math.sin(angle/2);
  return rotation.set(0,headAxisY*halfSin,headAxisZ*halfSin,Math.cos(angle/2));
}
const paint = '#ee710a', amber = '#ff9726', ink = '#222a2b', rubber = '#272a29';
const alloy = '#c0c9c6', steel = '#778584', ivory = '#fff0ce', leather = '#6e402b';
const tau = Math.PI * 2;

export function createBicycle(T) {
  const group = new T.Group();
  group.name = 'Tennessee campus bicycle';
  group.visible = false;
  const {assembly,wheelRing,spindle,dispose}=vehicleParts(T);
  const up=new T.Vector3(0,1,0), point=new T.Vector3();
  function wheel(parent, z, front) {
    const wheelCenter = front ? [0, radius-headset[1], z-headset[2]] : [0,radius,z];
    const w = assembly(parent,front ? 'Steerable front wheel' : 'Rear wheel',wheelCenter);
    wheelRing(w,.322,.023,0,rubber,10);
    wheelRing(w,.305,.011,0,steel);
    for (const side of [-1,1]) {
      wheelRing(w,.318,.0042,side*.0217,'#c9a477');
      wheelRing(w,.304,.0044,side*.0122,alloy);
      w.rod([side*.026,0,0],[side*.032,0,0],.027,alloy);
    }
    w.rod([-.046,0,0],[.046,0,0],.017,steel);
    // Opposing crosses lace each rim to both hub flanges.
    for(let i=0;i<28;i++) {
      const a=i*tau/28, side=i%2 ? -1 : 1, b=a+(i%4<2 ? .90 : -.90);
      w.rod([side*.029,.024*Math.cos(b),.024*Math.sin(b)],
        [side*.004,.301*Math.cos(a),.301*Math.sin(a)],.00215,i%2 ? '#96a29f' : '#c7cfc9',spindle);
    }
    w.rod([0,.281,0],[0,.302,0],.0037,ink);
    w.box([0,-.216,-.087],[.012,.034,.066],'#e3a145');
    w.box([0,.216,.087],[.012,.034,.066],ivory);
    if(front) {
      wheelRing(w,.068,.005,-.044,alloy);
      for(let i=0;i<6;i++) {
        const a=i*tau/6;
        w.rod([-.044,.021*Math.cos(a),.021*Math.sin(a)],
          [-.044,.068*Math.cos(a+.38),.068*Math.sin(a+.38)],.0038,steel,spindle);
      }
    }
    return w.finish();
  }

  const body = assembly(group,'Enamel frame and rear rack');
  const seatTube = [0,.843,.181], lowerHead = [0,.664,-.456], upperHead = headset;
  body.rod(crank,lowerHead,.028,paint); body.rod(crank,seatTube,.022,paint);
  body.rod(seatTube,upperHead,.0215,paint); body.rod(lowerHead,upperHead,.031,amber);
  body.rod([0,.844,.181],[0,.954,.211],.015,alloy);
  body.rod([0,.834,.179],[0,.852,.184],.025,ink);
  body.rod([0,.652,-.459],[0,.672,-.454],.033,alloy);
  body.rod([0,.859,-.408],[0,.874,-.405],.034,ink);
  // Two bands on the top tube and a checker collar on the down tube.
  function interp(a,b,t) { return a.map((v,i)=>v+(b[i]-v)*t); }
  for(const t of [.71,.748]) body.rod(interp(seatTube,upperHead,t),interp(seatTube,upperHead,t+.018),.022,ivory);
  const downVector = new T.Vector3(...lowerHead).sub(new T.Vector3(...crank)).normalize();
  const downRotation = new T.Quaternion().setFromUnitVectors(up,downVector);
  for(let row=0;row<2;row++) {
    for(let square=0;square<8;square++) {
      if((row+square)%2===0) continue;
      const patch = new T.CylinderGeometry(.0285,.0285,.026,3,1,true,square*tau/8,tau/8);
      body.append(patch,interp(crank,lowerHead,.69+.044*row),[1,1,1],ivory,downRotation);
      patch.dispose();
    }
  }
  body.rod([-.045,crank[1],crank[2]],[.053,crank[1],crank[2]],.038,paint);
  for(const side of [-1,1]) {
    const dropout=[side*.065,radius,.53];
    body.rod([side*.021,.322,.047],dropout,.011,paint);
    body.rod([side*.015,.803,.173],dropout,.0108,paint);
    body.ball(dropout,[.014,.023,.025],steel);
    body.curve([[side*.017,.971,.091],[side*.038,.947,.139],
      [side*.040,.944,.219],[side*.053,.950,.268],[side*.056,.977,.283]],.0043,alloy);
    body.rod([side*.065,.351,.526],[side*.062,.728,.667],.0059,steel);
    body.rod([side*.065,.351,.526],[side*.062,.728,.422],.0059,steel);
    body.curve([[side*.025,.716,.233],[side*.06,.729,.335],[side*.063,.729,.680],
      [side*.055,.714,.712],[side*.031,.702,.720]],.0064,ink);
  }
  body.rod([-.046,.944,.207],[.046,.944,.207],.007,steel);
  body.box([0,.950,.207],[.085,.009,.043],ink);
  for(const z of [.378,.455,.544,.64,.708]) body.rod([-.061,.725,z],[.061,.725,z],.005,steel);
  body.box([0,.698,.715],[.072,.041,.015],ink);
  body.box([0,.699,.724],[.059,.027,.008],'#c63324');

  // A tapered leather saddle with metal rails and brass saddle rivets.
  const saddle = new T.BufferGeometry(), saddleVerts = [], saddleIndices = [];
  const sections = [[.056,.018,.970,.010],[.077,.028,.976,.012],[.142,.029,.981,.011],
    [.202,.056,.985,.010],[.249,.080,.984,.011],[.281,.083,.982,.012],[.303,.061,.982,.011],[.313,.010,.981,.006]];
  for(const [z,w,y,h] of sections) {
    for(let k=0;k<12;k++) {const a=k*tau/12;saddleVerts.push(w*Math.cos(a),y+h*Math.sin(a),z);}
  }
  for(let j=0;j<sections.length-1;j++)for(let i=0;i<12;i++) {
    const a=j*12+i,b=j*12+(i+1)%12;saddleIndices.push(a,b,a+12,b,b+12,a+12);
  }
  saddle.setAttribute('position',new T.Float32BufferAttribute(saddleVerts,3));
  saddle.setIndex(saddleIndices); saddle.computeVertexNormals();
  body.append(saddle,[0,0,0],[1,1,1],leather); saddle.dispose();
  for(const x of [-.055,.055]) body.ball([x,.990,.280],[.004,.002,.004],'#d4ad70');
  for(const s of [-1,1]) body.curve([[0,.471,-.141],[s*.025,.499,-.126],
    [s*.025,.517,-.115],[s*.031,.583,-.207],[s*.026,.599,-.221],
    [s*.012,.57,-.259]],.0035,steel);
  body.rod([0,.512,-.130],[0,.626,-.292],.029,'#e2e6d9');
  body.rod([0,.625,-.291],[0,.643,-.316],.022,ink);
  body.rod([0,.570,-.212],[0,.577,-.223],.030,amber);

  // The chain runs from the chainring to the cassette via the derailleur pulley.
  const rear=[.074,radius,.53];
  body.rod([.054,radius,.53],[.082,radius,.53],.046,steel);
  body.rod([.076,.408,.04],[rear[0],.386,.53],.0036,ink);
  body.curve([[.075,.229,.039],[.075,.232,.314],[.077,.252,.557],
    [.077,.28,.586],[.074,.342,.565]],.0038,ink);
  body.rod([.078,.332,.543],[.078,.259,.555],.010,ink);
  body.ball([.078,.26,.555],[.010,.020,.020],steel);
  body.finish();

  const turn = assembly(group,'Steering assembly',headset);
  const local = p=>p.map((v,i)=>v-headset[i]);
  const steerer=(a,b,r,c)=>turn.rod(local(a),local(b),r,c);
  const bend=(points,r,c)=>turn.curve(points.map(local),r,c);
  for(const s of [-1,1]) {
    bend([[s*.017,.653,-.460],[s*.047,.61,-.476],[s*.055,.422,-.501],
      [s*.053,radius,-.53]],.0125,paint);
    steerer([s*.045,radius,-.53],[s*.065,radius,-.53],.0095,steel);
    bend([[0,1.032,-.472],[s*.085,1.030,-.479],[s*.163,1.043,-.474],
      [s*.265,1.045,-.445]],.0097,alloy);
    steerer([s*.231,1.044,-.456],[s*.341,1.046,-.425],.0163,leather);
    steerer([s*.336,1.046,-.427],[s*.344,1.046,-.425],.0168,ink);
    steerer([s*.222,1.043,-.459],[s*.233,1.044,-.457],.014,ink);
    bend([[s*.224,1.042,-.460],[s*.231,1.021,-.490],[s*.264,1.019,-.497],
      [s*.295,1.025,-.485]],.0045,steel);
    bend([[s*.214,1.037,-.480],[s*.186,.978,-.545],[s*.081,.873,-.566],
      [s*.024,.792,-.435]],.0034,ink);
  }
  steerer(upperHead,[0,.980,-.377],.014,alloy);
  steerer([0,.966,-.382],[0,1.034,-.472],.016,ink);
  steerer([-.029,1.032,-.472],[.029,1.032,-.472],.015,ink);
  turn.box(local([-.057,.397,-.497]),[.031,.050,.036],ink);
  bend([[-.024,.792,-.435],[-.038,.660,-.456],[-.061,.547,-.474],
    [-.064,.422,-.494]],.0028,ink);
  turn.ball(local([-.172,1.054,-.475]),[.022,.014,.022],alloy);
  turn.box(local([0,.978,-.432]),[.052,.037,.033],ink);
  turn.box(local([0,.979,-.451]),[.043,.028,.008],ivory);
  const steeringHead = turn.finish();
  const frontWheel = wheel(steeringHead,-.53,true), rearWheel = wheel(group,.53,false);
  const axle = new T.Vector3(), upright = new T.Vector3(0,1,0), lengthwise = new T.Vector3(0,0,1);
  const bankRotation = new T.Quaternion();
  function frontContact(out,bank) {
    const q = steeringHead.quaternion;
    bankRotation.setFromAxisAngle(lengthwise,bank);
    axle.set(1,0,0).applyQuaternion(q).applyQuaternion(bankRotation);
    // Lowest point on the tire, including fork movement and wheel camber as it banks.
    out.copy(upright).addScaledVector(axle,-axle.y).normalize().multiplyScalar(-radius);
    return out.add(point.copy(frontWheel.position).applyQuaternion(q).add(steeringHead.position).applyQuaternion(bankRotation));
  }

  const drive = assembly(group,'Crankset',crank);
  wheelRing(drive,.087,.005,.075,alloy);
  for(let i=0;i<5;i++) {
    const a=i*tau/5;
    drive.rod([.075,.018*Math.cos(a),.018*Math.sin(a)],[.075,.083*Math.cos(a+.16),.083*Math.sin(a+.16)],.006,steel);
  }
  const pedals = [];
  for(const side of [-1,1]) {
    drive.rod([side*.056,0,0],[side*.106,side*.17,0],.0095,alloy);
    drive.rod([side*.102,side*.17,0],[side*.174,side*.17,0],.006,steel);
    const pedal = assembly(drive.pivot,'Level pedal',[side*.17,side*.17,0]);
    for(const x of [-.033,.033]) pedal.box([x,0,0],[.010,.036,.080],ink);
    for(const z of [-.035,.035]) {
      pedal.box([0,0,z],[.073,.029,.010],ink);
      pedal.box([0,0,z*1.145],[.055,.014,.003],amber);
    }
    pedal.rod([-.033,0,0],[.033,0,0],.009,steel);
    pedals.push(pedal.finish());
  }
  const crankset = drive.finish();
  dispose();
  function update({riding,steering=0,phase=0,travel=0}) {
    group.visible = !!riding;
    if(!riding) return;
    setSteeringRotation(steeringHead.quaternion,steering);
    frontWheel.rotation.x = rearWheel.rotation.x = -travel/radius;
    crankset.rotation.x = -phase;
    for(const pedal of pedals) pedal.rotation.x = phase;
  }
  return {group,update,frontContact};
}
