// The equipment shares the same lit, vertex-coloured geometry as campus props.
// Each item is one mesh that can move from a countertop to Davy to a recipient.
import { vehicleParts } from './vehicle-parts.js';
import { createCampusWalkerFactory } from './campus-person.js';
import { createScooter, scooterDeckY, scooterGripAt } from './e-scooter.js';

function mountPrankster(T, rider) {
  const {figure,torso,limbs}=rider;
  const ride=createScooter(T);
  figure.scale.setScalar(1);
  figure.rotation.order='YXZ'; // Keep heading and bank independent when leaving the marker.
  figure.add(ride.group);
  ride.group.rotation.y=Math.PI; // Pedestrians face +Z, vehicles face -Z.
  // The rider and scooter fade together after a snatch. Other pedestrians
  // still share the factory's original fabric, including the professor.
  const fabric=torso.material, clothes=fabric.clone(), materials=new Set();
  figure.traverse(part=>{
    if(!part.material)return;
    if(part.material===fabric)part.material=clothes;
    part.material.transparent=true;
    part.castShadow=false;
    materials.add(part.material);
  });
  rider.fade=opacity=>{for(const material of materials)material.opacity=opacity;};
  // Tapered ribbons echo the player's orange boost trail.
  const ribbons = new T.BufferGeometry();
  ribbons.setAttribute('position',new T.Float32BufferAttribute(
    [-.15,0,0,-.035,0,0,-.24,.03,-2.4, .15,0,0,.035,0,0,.24,.03,-2.4],3));
  const rush = new T.Mesh(ribbons,new T.MeshBasicMaterial({color:0xffac32,side:T.DoubleSide,toneMapped:false}));
  rush.position.set(0,.16,-.4);
  rush.visible=false; figure.add(rush);
  const from=new T.Vector3(), to=new T.Vector3(), inverse=new T.Quaternion();
  rider.pose=(speed,lean,travel,time,reduced,bag,boost=0)=>{
    rush.visible=!reduced && boost>0 && speed>4;
    rush.scale.z=Math.min(1,boost*2)*(.95+.05*Math.sin(time*21));
    const pace=Math.min(1,speed/12);
    const wind=reduced?0:pace*Math.sin(time*3.8);
    const steer=-lean*.62;
    figure.rotation.z=lean;
    ride.update({scooting:true,travel,steering:steer});
    const pitch=.075+.115*pace+.009*wind;
    torso.rotation.x=pitch;
    torso.position.set(0,scooterDeckY-.008+.96*(1-Math.cos(pitch)),-.035-.96*Math.sin(pitch));
    for(const {side,leg,knee,arm} of limbs){
      // Stagger the sneakers down the narrow deck. Pivot each shin around
      // its point of contact so both feet stay planted through bends.
      const front=side>0, thigh=front?-.34:-.01, shin=front?.026:.31;
      leg.position.set(side*.05,scooterDeckY+.415*Math.cos(thigh)+.535*Math.cos(shin)+.162*Math.sin(shin),-.035);
      leg.rotation.x=thigh;
      knee.rotation.x=shin-thigh;
      arm.position.set(side*.209,1.377,0).applyQuaternion(torso.quaternion).add(torso.position);
    }
    // Fit the steering hand to the moving grip, even at full bank.
    const arm=limbs[1].arm;
    scooterGripAt(to,-1,steer).applyQuaternion(ride.group.quaternion).sub(arm.position);
    from.set(.016,-.431,.061);
    arm.scale.y=to.length()/from.length();
    arm.quaternion.setFromUnitVectors(from.multiply(arm.scale).normalize(),to.normalize());
    const free=limbs[0].arm;
    free.rotation.set(.03+pace*.23+.05*wind,0,-.53);
    if(bag){
      // The handle is the origin, so the case swings independently of the sleeve.
      bag.rotation.set(.18*pace+.04*wind,Math.PI-.31,.10-lean*.65);
      bag.quaternion.premultiply(inverse.copy(free.quaternion).invert());
    }
  };
}

export function errandModels(T, parent) {
  const kit = vehicleParts(T);
  const cream = '#fff2d7', orange = '#f48b37', green = '#234d49';
  const ball = kit.assembly(parent, 'Striped game football');
  const alongX = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1), -Math.PI/2);
  const profile = [[-.193,.004],[-.15,.068],[-.13,.078],[-.114,.086],[-.065,.101],
    [0,.107],[.065,.101],[.114,.086],[.13,.078],[.15,.068],[.193,.004]];
  for (let i=1; i<profile.length; i++) {
    const [left,r0]=profile[i-1], [right,r1]=profile[i];
    const skin=new T.CylinderGeometry(r1,r0,right-left,16,1,true);
    ball.append(skin,[(left+right)/2,0,0],[1,1,1], i===3||i===8 ? cream : '#a2532e',alongX);
    skin.dispose();
  }
  ball.rod([-.064,.108,0],[.064,.108,0],.005,cream);
  for (let i=-2;i<=2;i++) ball.rod([i*.023,.106,-.019],[i*.023,.106,.019],.004,cream);

  const book=kit.assembly(parent,'Spiral field notebook');
  book.box([0,0,0],[.244,.036,.33],'#e1d2a9');
  book.box([0,-.022,0],[.258,.010,.344],green);
  book.box([0,.022,0],[.258,.009,.344],green);
  book.box([.089,.030,0],[.016,.004,.346],orange);
  book.box([-.011,.029,-.045],[.13,.004,.079],cream);
  for (const z of [-.058,-.039]) book.box([-.012,.032,z],[.099,.004,.007],green);
  book.box([.045,-.007,.177],[.020,.006,.046],orange);
  const wire=new T.TorusGeometry(.022,.0035,5,12);
  for(let i=-3;i<=3;i++) book.append(wire,[-.118,0,i*.043],[1,1,1],'#cbd6cf');
  wire.dispose();
  // A bright campus pencil is caught under the elastic.
  book.rod([.044,.043,.10],[.111,.043,-.131],.009,orange);
  book.rod([.111,.043,-.131],[.116,.043,-.149],.009,'#c7b9a3');
  book.rod([.116,.043,-.149],[.119,.043,-.159],.008,'#e7a08b');

  const tube=kit.assembly(parent,'Tube of feather shuttlecocks');
  const cylinder=new T.CylinderGeometry(1,1,1,16);
  function band(y,height,radius,color) {
    tube.append(cylinder,[0,y,0],[radius,height,radius],color);
  }
  band(0,.31,.056,green);
  band(-.14,.032,.060,orange);
  band(.012,.135,.057,cream);
  band(.029,.038,.059,orange);
  band(.154,.019,.061,orange);
  band(.165,.006,.050,'#283837');
  tube.ball([0,.175,0],[.025,.027,.025],'#e2c296');
  // An open feather skirt and racket strings remain legible at arm's length.
  for(let j=0;j<9;j++){
    const a=j*Math.PI*2/9, x=Math.sin(a), z=Math.cos(a);
    tube.rod([x*.017,.183,z*.017],[x*.043,.263,z*.043],.0045,cream);
    tube.ball([x*.038,.25,z*.038],[.010,.018,.010],cream);
  }
  cylinder.dispose();

  // A takeaway cup: tapered paper, an orange sleeve, a cream lid.
  const cup=kit.assembly(parent,'Takeaway coffee for the professor');
  const paper=new T.CylinderGeometry(.043,.033,.15,14);
  cup.append(paper,[0,.075,0],[1,1,1],cream);paper.dispose();
  const sleeve=new T.CylinderGeometry(.043,.039,.055,14);
  cup.append(sleeve,[0,.085,0],[1.06,1,1.06],orange);sleeve.dispose();
  const lid=new T.CylinderGeometry(.040,.047,.022,14);
  cup.append(lid,[0,.161,0],[1,1,1],'#efe6d2');lid.dispose();
  cup.box([.022,.174,0],[.018,.006,.010],green);

  // A scuffed leather briefcase, fat with graded midterms.
  const briefcase=kit.assembly(parent,'Professor’s briefcase of midterms');
  briefcase.box([0,0,0],[.40,.29,.10],'#6e4630');
  briefcase.box([0,.148,0],[.405,.012,.104],'#563522');
  briefcase.box([0,.06,.053],[.30,.07,.008],'#7d5238');
  for(const x of [-.11,.11])briefcase.box([x,.12,.054],[.035,.025,.01],'#d8b36a');
  briefcase.rod([-.07,.155,0],[-.05,.205,0],.010,'#3d2618');
  briefcase.rod([-.05,.205,0],[.05,.205,0],.010,'#3d2618');
  briefcase.rod([.05,.205,0],[.07,.155,0],.010,'#3d2618');
  briefcase.box([.14,.15,.03],[.088,.044,.005],cream);
  briefcase.box([-.10,-.03,.054],[.106,.075,.007],orange);
  briefcase.box([-.10,-.02,.059],[.06,.013,.005],cream);
  briefcase.box([-.10,-.04,.059],[.018,.038,.005],cream);
  const caseHandle=briefcase.finish();
  caseHandle.children[0].position.y=-.205;

  const makePerson=createCampusWalkerFactory(T);
  const people={};
  function host(name,role,index){
    const rig=makePerson({name,role,backpack:name==='Tour leader'||name==='Gear volunteer'},index);
    parent.add(rig.figure); rig.figure.visible=false;
    people[name]=rig;
    return rig;
  }
  const manager=host('Equipment manager','fan',0);
  const pass=kit.assembly(manager.torso,'Sideline credential');
  pass.rod([-.073,1.445,.076],[0,1.245,.145],.007,'#243c37');
  pass.rod([.073,1.445,.076],[0,1.245,.145],.007,'#243c37');
  pass.box([0,1.212,.149],[.085,.094,.014],cream);
  pass.box([0,1.238,.161],[.071,.018,.008],orange);pass.finish();
  host('Gear volunteer','student',3);
  const captain=host('Badminton captain','student',2);
  const jersey=kit.assembly(captain.torso,'Court jersey piping');
  for(const side of [-1,1]){
    jersey.rod([side*.074,1.44,.084],[side*.185,1.384,.080],.010,cream);
    jersey.rod([side*.174,1.33,.070],[side*.157,1.01,.078],.009,orange);
  }
  jersey.box([-.104,1.31,.111],[.048,.047,.010],cream);jersey.finish();
  const racket=kit.assembly(captain.limbs[1].arm,'Captain’s badminton racket');
  racket.rod([0,-.398,.057],[0,-.553,.071],.020,'#473831');
  racket.rod([0,-.553,.071],[0,-.748,.089],.009,'#888c82');
  const hoop=new T.TorusGeometry(.117,.008,6,22);
  racket.append(hoop,[0,-.89,.089],[.87,1.22,1],orange);hoop.dispose();
  for(let i=-2;i<=2;i++){
    const k=i*.3, span=Math.sqrt(1-k*k);
    racket.rod([k*.095,-.89-span*.137,.089],[k*.095,-.89+span*.137,.089],.002,cream);
    racket.rod([-span*.096,-.89+k*.137,.089],[span*.096,-.89+k*.137,.089],.002,cream);
  }
  racket.finish();
  // The existing tour guide at the seal carries the same pennant on every
  // visit. Only use this stand-in in a scene without that guide.
  const guide=host('Tour leader','fan',1);
  const pennant=kit.assembly(guide.limbs[1].arm,'Campus tour pennant');
  pennant.rod([.02,-.42,.09],[.02,-.05,.09],.009,green);
  pennant.box([.105,-.10,.09],[.17,.10,.014],orange);pennant.finish();
  const barista=host('Barista','student',4);
  const apron=kit.assembly(barista.torso,'Barista apron');
  apron.box([0,1.13,.118],[.24,.36,.014],green);
  apron.box([0,1.30,.128],[.12,.05,.008],cream);apron.finish();
  const professor=host('Professor','fan',5);
  const tweed=kit.assembly(professor.torso,'Tweed lapels and bow tie');
  for(const side of [-1,1])tweed.rod([side*.05,1.44,.11],[side*.10,1.18,.12],.016,'#6b5a44');
  tweed.box([0,1.43,.125],[.07,.03,.012],orange);tweed.finish();
  // Orange singlet and checkerboard bib pick him out among the other riders.
  const runner=host('Prankster','student',7);
  const vest=kit.assembly(runner.torso,'Checkerboard racing vest');
  const panel=new T.CylinderGeometry(1,.89,1,8,1,false,Math.PI/8);
  vest.append(panel,[0,1.181,0],[.218,.392,.148],orange);
  panel.dispose();
  for(const side of [-1,1]){
    vest.curve([[side*.104,1.36,-.103],[side*.104,1.434,-.062],[side*.104,1.45,0],
      [side*.104,1.434,.062],[side*.104,1.36,.103]],.033,orange,8);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      vest.box([.049*(i-1),1.237-.049*j,side*.132],[.049,.049,.012],(i+j)%2?cream:green);
    }
  }
  vest.finish().children[0].material=runner.torso.material;
  mountPrankster(T,runner);
  const items={football:ball.finish(),notebook:book.finish(),shuttles:tube.finish(),coffee:cup.finish(),briefcase:caseHandle};
  for(const item of Object.values(items))item.visible=false;
  kit.dispose();
  return {people,items};
}
