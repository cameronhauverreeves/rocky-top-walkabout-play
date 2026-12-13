// A jointed, metre-scale buckskin-clad frontiersman. Each moving part is one
// vertex-coloured mesh, including its clothing, seams and metal fittings.
import {headset,setSteeringRotation} from './bicycle.js';
import {scooterDeckY,scooterGripAt} from './e-scooter.js';

export function createCrockett(T) {
  const group = new T.Group();
  group.name = 'Davy Crockett';
  const fabric = new T.MeshLambertMaterial({vertexColors:true});
  const ink = new Map();
  const box = new T.BoxGeometry(), sphere = new T.SphereGeometry(1, 14, 10);
  const bead = new T.SphereGeometry(1, 8, 5);
  const cord = new T.CylinderGeometry(1, 1, 1, 8);
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const up = v(0,1,0), tint = new T.Color();
  const unit = new T.Quaternion(), tf = new T.Matrix4(), normalMatrix = new T.Matrix3();
  const scratch = v(0,0,0), normal = v(0,0,0);
  const skin = '#cf936b', rosy = '#bb7956', hair = '#4a3026', hide = '#b77c42';
  const cape = '#cc985a', fringe = '#c48c4e', binding = '#89592f', leather = '#563723';
  const brass = '#c99d51', welt = '#966f43', trouser = '#666849', sole = '#3b302c';
  const scarf = '#496261';

  function builder(parent, name) {
    const bone = new T.Group();
    bone.name = name;
    parent.add(bone);
    const positions = [], normals = [], colors = [];
    function rgb(hex) {
      if (!ink.has(hex)) ink.set(hex,new T.Color(hex));
      return ink.get(hex);
    }
    function vertex(a,n,col) {
      positions.push(a.x,a.y,a.z); normals.push(n.x,n.y,n.z); colors.push(col.r,col.g,col.b);
    }
    function primitive(shape, center, size, hex, rot=unit) {
      tf.compose(center,rot,size);
      normalMatrix.getNormalMatrix(tf);
      const pos=shape.attributes.position, norm=shape.attributes.normal, index=shape.index;
      const n=index ? index.count : pos.count, col=rgb(hex);
      for(let j=0;j<n;j++){
        const i=index ? index.getX(j) : j;
        vertex(scratch.fromBufferAttribute(pos,i).applyMatrix4(tf),
          normal.fromBufferAttribute(norm,i).applyMatrix3(normalMatrix).normalize(),
          shape.attributes.color ? tint.fromBufferAttribute(shape.attributes.color,i) : col);
      }
    }
    function ell(x,y,z,rx,ry,rz,col,rot=unit) {
      primitive(Math.max(rx,ry,rz)<.024 ? bead : sphere,v(x,y,z),v(rx,ry,rz),col,rot);
    }
    function block(x,y,z,w,h,d,col,rot=unit) { primitive(box,v(x,y,z),v(w,h,d),col,rot); }
    function rod(a,b,r,col){
      const p=v(...a),q=v(...b),dir=q.clone().sub(p);
      if(dir.lengthSq()<1e-10)return;
      primitive(cord,p.lerp(q,.5),v(r,dir.length(),r),col,new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
    }
    function tri(a,b,c,col,double=false){
      const p=v(...a),q=v(...b),r=v(...c);
      const n=q.clone().sub(p).cross(r.clone().sub(p)).normalize(),shade=rgb(col);
      vertex(p,n,shade);vertex(q,n,shade);vertex(r,n,shade);
      if(double){n.negate();vertex(r,n,shade);vertex(q,n,shade);vertex(p,n,shade);}
    }
    // Smooth elliptical cross sections, front facing -Z. Each row gives
    // height, radii and optional fore/aft and lateral offsets.
    function shell(rows,col,n=20,profile,texture){
      const xyz=[],indices=[],tones=[];
      for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
        const [y,rx,rz,z=0,x=0]=rows[i];
        const a=j*2*Math.PI/n;
        xyz.push(x+Math.sin(a)*rx,y+(profile?profile(a,i):0),z-Math.cos(a)*rz);
        if(texture){const c=texture(a,i,j);tones.push(c.r,c.g,c.b);}
      }
      for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
        const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
        indices.push(a,a+n,b,a+n,b+n,b);
      }
      for(let j=1;j<n-1;j++)indices.push(0,j,j+1,(rows.length-1)*n,(rows.length-1)*n+j+1,(rows.length-1)*n+j);
      const surface=new T.BufferGeometry();
      surface.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      if(texture)surface.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      surface.setIndex(indices);surface.computeVertexNormals();
      primitive(surface,v(0,0,0),v(1,1,1),col);surface.dispose();
    }
    function ribbon(a,b,width,col){
      const axis = v(...b).sub(v(...a)), cross = v(axis.y,-axis.x,0).normalize().multiplyScalar(width/2);
      const corners=[v(...a).add(cross),v(...a).sub(cross),v(...b).sub(cross),v(...b).add(cross)].map(p=>p.toArray());
      tri(corners[0],corners[1],corners[2],col,true);tri(corners[0],corners[2],corners[3],col,true);
    }
    function finish(){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.computeBoundingSphere();
      const mesh=new T.Mesh(geometry,fabric);
      mesh.name=name+' detail';mesh.receiveShadow=true;bone.add(mesh);
      return bone;
    }
    return {bone,ell,block,rod,tri,shell,ribbon,finish};
  }

  const body = builder(group,'Buckskin hunting shirt');
  body.shell([[-.105,.174,.11,.012],[-.074,.18,.12,.009],[.056,.165,.119],[.14,.135,.097],[.26,.154,.113,-.002],[.36,.191,.128],[.429,.199,.119],[.467,.17,.092],[.493,.083,.071]],hide);
  // The second leather layer hangs well clear of the shirt and casts an
  // irregular scalloped line across the shoulder blades and collarbones.
  const drape=(a,row)=>[-.047,-.041,-.019,-.006,0][row]*Math.cos(a)**2;
  body.shell([[.32,.207,.137,.005],[.351,.216,.141],[.404,.216,.133],[.452,.183,.104],[.477,.079,.071]],cape,32,drape);
  for(let i=0;i<46;i++){
    const a=i*2*Math.PI/46,side=Math.sin(a),depth=-Math.cos(a);
    const x=.206*side,z=.139*depth+.005,dx=.009*Math.cos(a),dz=.007*Math.sin(a);
    const fall=.042+.031*(.5+.5*Math.sin(i*7.9));
    const y=.324+drape(a,0);
    body.tri([x-dx,y,z-dz],[x+dx,y,z+dz],[x+side*.006+.005,y-fall,z+depth*.009+dz],i%4===0?'#a67643':fringe,true);
    if(i%2===0)body.ell(.213*side,.35+drape(a,1),.144*depth,.0034,.002,.0034,'#e2b47c');
  }
  for(let i=0;i<35;i++){
    const a=i*2*Math.PI/35,x=.173*Math.sin(a),z=-.112*Math.cos(a)+.012,dx=.01*Math.cos(a),dz=.006*Math.sin(a);
    body.tri([x-dx,-.098,z-dz],[x+dx,-.098,z+dz],[x+.004,-.129-.021*(.5+.5*Math.sin(i*11)),z-.003*Math.cos(a)],fringe,true);
  }
  body.shell([[.072,.159,.115,.001],[.082,.162,.117],[.108,.157,.114],[.118,.153,.11]],leather);
  body.block(0,.094,-.116,.052,.04,.009,brass);body.block(0,.094,-.122,.033,.022,.006,'#765436');
  // Saddle-stitched strap and a rounded flap on the pouch at his left hip.
  for(const s of [-1,1]){
    const pts=[[.142,.446,.093],[.106,.398,.132],[.067,.351,.15],[.025,.305,.158],[-.009,.276,.152],[-.052,.239,.128],[-.098,.196,.106],[-.143,.127,.073],[-.174,.069,.049]].map(([x,y,z])=>[x,y,s*z]);
    for(let i=1;i<pts.length;i++)body.ribbon(pts[i-1],pts[i],.04,leather);
    for(let i=1;i<pts.length;i++)for(let j=0;j<4;j++){
      const q=v(...pts[i-1]).lerp(v(...pts[i]),(j+.5)/4);
      body.ell(q.x+.01,q.y,q.z+s*.003,.0018,.003,.0018,'#c79859');
    }
  }
  body.block(.032,.315,-.163,.038,.031,.008,brass,new T.Quaternion().setFromAxisAngle(v(0,0,1),-.7));
  body.ell(-.172,.034,.054,.059,.098,.084,'#68432a');
  body.ell(-.212,.059,.063,.026,.066,.075,'#825732');
  body.ell(-.232,.046,.062,.008,.019,.013,'#a87942');
  body.ell(-.239,.049,.063,.004,.007,.007,brass);
  body.ell(0,.489,0,.072,.063,.066,skin);
  body.shell([[.447,.079,.08],[.458,.092,.082],[.49,.076,.067],[.505,.072,.062]],scarf);
  body.tri([-.069,.478,-.076],[.054,.469,-.101],[-.029,.413,-.147],scarf,true);
  body.tri([-.029,.413,-.147],[.054,.469,-.101],[.023,.366,-.158],'#425b58',true);
  body.ell(-.019,.462,-.112,.020,.018,.016,'#415955');

  const head = builder(body.bone,'Crockett face and fur cap');
  head.bone.position.set(0,.508,0);
  head.shell([[.017,.053,.062,-.029],[.044,.088,.095,-.02],[.092,.103,.104,-.014],[.15,.113,.113,-.004],[.221,.111,.109],[.264,.094,.087],[.28,.058,.064]],skin,24);
  // Flattened ellipsoids keep the eyes set into the brow at a walking-camera distance.
  for(const s of [-1,1]){
    head.ell(s*.106,.133,.002,.023,.036,.019,rosy);
    head.ell(s*.114,.135,.001,.013,.024,.013,skin);
    const aroundFace=new T.Quaternion().setFromAxisAngle(up,-s*.38);
    const faceZ=x=>-.006-.114*Math.sqrt(1-(x/.113)**2);
    const eye=(x,y)=>[s*x,y,faceZ(x)-.001];
    head.tri(eye(.023,.152),eye(.043,.160),eye(.065,.154),'#d5c3a9',true);
    head.tri(eye(.065,.154),eye(.045,.145),eye(.023,.152),'#e5d1af',true);
    head.ell(s*.044,.152,faceZ(.044)-.001,.008,.007,.002,'#524433',aroundFace);
    head.rod(eye(.023,.153),eye(.043,.160),.0018,'#684d37');
    head.rod(eye(.043,.160),eye(.065,.155),.0018,'#684d37');
    head.ell(s*.044,.172,-.104,.026,.004,.005,'#67452f',aroundFace);
    head.ell(s*.103,.173,.019,.018,.069,.07,hair);
    head.ell(s*.101,.113,-.022,.014,.024,.021,'#60412d');
  }
  head.shell([[.094,.013,.010,-.121],[.102,.021,.014,-.127],[.112,.018,.016,-.126],[.127,.014,.011,-.121],[.157,.011,.009,-.111]],skin,14);
  head.rod([-.030,.078,-.110],[.0,.076,-.117],.0025,'#986747');head.rod([.0,.076,-.117],[.030,.079,-.110],.0025,'#986747');
  
  head.ell(0,.146,.07,.109,.115,.064,hair);
  for(let i=-3;i<=3;i++){
    const x=i*.024;
    head.ell(x,.10+.008*Math.cos(i),.106-.27*Math.abs(x),.023,.042,.024,i%2?'#63432e':'#523727');
  }
  // A ring of dark guard hairs gives way to salt-and-pepper fur over the crown.
  const cap=builder(head.bone,'Loose coonskin cap');
  const peltRows=[[.189,.111,.12],[.196,.125,.129],[.206,.131,.137],[.218,.132,.139],[.229,.132,.14],
    [.24,.13,.142,.002],[.252,.128,.142,.003],[.265,.125,.14,.004],[.278,.121,.136,.005],
    [.29,.113,.13,.006],[.3,.103,.117,.006],[.309,.084,.098,.005],[.316,.06,.07,.004],[.321,.03,.041,.002]];
  const furLow=new T.Color('#645748'),furHigh=new T.Color('#a7977e'),fur=new T.Color();
  const peltWaves=(a,i)=>.0018*Math.sin(a*17+i*.13)+.0011*Math.cos(a*29+i*.22);
  cap.shell(peltRows,'#827463',74,peltWaves,(a,i)=>{
    const grain=Math.sin(a*43+i*.81)*.16+Math.sin(a*17+i*.40)*.12+Math.cos(a*9-i*.63)*.09;
    const stripe=.18*Math.sin(a*3.3+.44*i);
    return fur.copy(furLow).lerp(furHigh,Math.max(0,Math.min(1,.07+.037*i+grain+stripe)));
  });
  for(let i=0;i<58;i++){
    const a=i/58*Math.PI*2,x=.126*Math.sin(a),z=-.132*Math.cos(a);
    const dx=.0039*Math.cos(a),dz=.0039*Math.sin(a);
    cap.tri([x-dx,.201,z-dz],[x+dx,.201,z+dz],[x-.001+.002*Math.sin(a),.189-.006*Math.cos(i*4),z-.003*Math.cos(a)],i%3?'#776957':'#655849',true);
  }
  // A segmented, tapered raccoon tail moves separately from the head.
  const tail = builder(cap.bone,'Ringed coonskin tail');
  tail.bone.position.set(-.033,.246,.117);
  const ringRows=[[-.302,.01,.013,.046,-.061],[-.281,.028,.026,.051,-.057],
    [-.253,.034,.031,.057,-.056],[-.222,.038,.035,.062,-.047],[-.192,.036,.033,.069,-.039],
    [-.162,.039,.038,.074,-.029],[-.132,.038,.04,.074,-.018],[-.101,.04,.041,.071,-.005],
    [-.071,.043,.042,.061,.001],[-.039,.045,.043,.048,.007],[-.014,.044,.039,.034,.007],[.014,.038,.041,.012,0]
  ];
  const tailRows=[],stripeIds=[];
  for(let i=0;i<ringRows.length;i++){
    if(i){tailRows.push(ringRows[i].map((value,j)=>T.MathUtils.lerp(ringRows[i-1][j],value,.84)));stripeIds.push(i-1);}
    tailRows.push(ringRows[i]);stripeIds.push(i);
  }
  const darkFur=new T.Color('#51473c'),paleFur=new T.Color('#af9b7b');
  tail.shell(tailRows,'#887761',24,(a,i)=>.0029*Math.sin(3*a+i*.27),(a,i)=>{
    const band=stripeIds[i]<2||stripeIds[i]%2 ? .08 : .92;
    return fur.copy(darkFur).lerp(paleFur,T.MathUtils.clamp(band+.071*Math.sin(a*11+i*.18),0,1));
  });
  tail.finish();cap.finish();head.finish();body.finish();

  function makeArm(s){
    const upper=builder(group,'Buckskin sleeve '+s);
    upper.shell([[-.284,.058,.057],[-.24,.061,.067],[-.135,.063,.069],[-.048,.076,.077],[.0,.069,.068],[.029,.048,.051]],hide,14);
    upper.ell(0,-.031,0,.084,.072,.084,cape);
    for(let i=0;i<6;i++){
      const y=-.068-i*.029;
      upper.tri([s*.057,y,.041],[s*.067,y-.019,.038],[s*.081,y-.059,.055],i%3?fringe:binding,true);
    }
    const lower=builder(group,'Buckskin cuff '+s);
    lower.shell([[-.255,.039,.042],[-.23,.044,.049],[-.13,.048,.055],[-.052,.059,.062],[.012,.055,.056]],hide,14);
    lower.shell([[-.249,.044,.047],[-.225,.048,.053],[-.205,.05,.054]],binding,14);
    lower.rod([s*.04,-.24,.033],[s*.05,-.033,.032],.0035,binding);
    for(let i=0;i<6;i++){
      const y=-.015-i*.032;
      lower.tri([s*.037,y,.037],[s*.043,y-.02,.037],[s*.064,y-.058,.055],fringe,true);
    }
    const hand=builder(group,'Hand '+s);
    hand.ell(0,-.002,0,.037,.052,.028,skin);
    for(let j=0;j<4;j++)hand.ell((j-1.5)*.013,-.037+Math.abs(j-1)*.003,-.001,.008,.023,.019,skin);
    hand.ell(-s*.029,-.012,-.015,.015,.032,.015,rosy);
    lower.ell(0,.001,0,.055,.037,.053,hide);
    return {upper:upper.finish(),lower:lower.finish(),hand:hand.finish()};
  }
  function makeLeg(s){
    const upper=builder(group,'Trouser thigh '+s);
    upper.shell([[-.464,.073,.070],[-.362,.075,.082],[-.201,.082,.093],[-.089,.096,.109,.005],[0,.090,.102,.007],[.037,.076,.083]],trouser,16);
    upper.rod([s*.081,-.064,.036],[s*.062,-.432,.03],.0045,'#92825a');
    const lower=builder(group,'Trouser and boot shaft '+s);
    lower.shell([[-.40,.053,.052],[-.256,.06,.062],[-.139,.072,.08],[-.042,.073,.073],[.008,.073,.068]],trouser,16);
    lower.shell([[-.42,.053,.061],[-.331,.061,.065],[-.193,.071,.081],[-.156,.075,.084]],'#63462e',16);
    lower.shell([[-.213,.074,.083],[-.175,.078,.088],[-.147,.076,.085]],'#84603b',16);
    lower.ell(0,-.012,0,.071,.051,.073,trouser);
    lower.rod([s*.048,-.385,.037],[s*.063,-.197,.052],.0035,'#aa8350');
    const boot=builder(group,'Leather boot '+s);
    boot.ell(0,.064,-.044,.059,.054,.127,'#705037');
    boot.ell(0,.025,-.043,.064,.024,.135,sole);
    boot.ell(0,.048,-.092,.060,.033,.085,'#815e3c');
    boot.block(0,.024,.042,.091,.043,.067,'#48372a');
    boot.ell(0,.105,0,.053,.069,.063,'#694d34');
    boot.rod([-.047,.054,-.077],[.046,.054,-.082],.0037,welt);
    return {upper:upper.finish(),lower:lower.finish(),boot:boot.finish()};
  }
  const limbs=[-1,1].map(s=>({s,arm:makeArm(s),leg:makeLeg(s)}));
  sphere.dispose();bead.dispose();box.dispose();cord.dispose();
  const pa=v(0,0,0), pb=v(0,0,0), pc=v(0,0,0);
  const axis=v(0,0,0), pole=v(0,0,0), joint=v(0,0,0), vx=v(0,0,0),vy=v(0,0,0),vz=v(0,0,0);
  const boneMatrix=new T.Matrix4();
  const steeringPivot=new T.Vector3(...headset), gripRotation=new T.Quaternion();
  function aim(bone,start,end,meshLength){
    bone.position.copy(start);
    vy.subVectors(start,end);
    bone.scale.y=vy.length()/meshLength;
    vy.normalize();
    vx.set(1,0,0).addScaledVector(vy,-vy.x).normalize();
    vz.crossVectors(vx,vy);
    bone.quaternion.setFromRotationMatrix(boneMatrix.makeBasis(vx,vy,vz));
  }
  function bend(start,end,upper,lower,l1,l2,mesh1,mesh2,px,pz){
    axis.subVectors(end,start);
    const d=Math.max(.001,axis.length());axis.divideScalar(d);
    const length=Math.min(l1+l2-.0002,Math.max(Math.abs(l1-l2)+.0002,d));
    const along=(l1*l1-l2*l2+length*length)/(2*length);
    pole.set(px,0,pz).addScaledVector(axis,-(px*axis.x+pz*axis.z)).normalize();
    joint.copy(start).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along)));
    aim(upper,start,joint,mesh1);aim(lower,joint,end,mesh2);
  }
  let walkPhase=0,effort=0,lastRide=false;
  const clamp=T.MathUtils.clamp;
  function scooterPose(speed,steering,bank,load,time,tricks,stairFlow){
    const cruise=clamp(Math.abs(speed)/15.6464,0,1);
    const lift=tricks?.wheelie||0;
    const crouch=.115*stairFlow+.045*cruise+.030*Math.max(0,-load)+.1*(tricks?.suspension||0)+.065*lift+.065*clamp((tricks?.airTime||0)*5,0,1);
    const hipY=scooterDeckY+.882-crouch,hipZ=.066-.040*load+.078*stairFlow;
    const lean=-.095-.115*cruise-.09*load-.32*lift+.075*stairFlow;
    body.bone.position.set(.018-.022*bank,hipY,hipZ);
    body.bone.rotation.set(lean,-.105,bank*.08);
    body.bone.updateMatrix();
    head.bone.rotation.set(-lean*.78+.009*Math.sin(time*2.4),.105+steering*.35,-bank*.38);
    tail.bone.rotation.set(.06+.19*cruise+.03*Math.sin(time*6)*cruise,.26*bank,.042*Math.sin(time*2));
    for(const {s,arm,leg} of limbs){
      // Staggered stance, both soles on the deck. Flex the knees on acceleration
      // and move weight toward the back foot under braking.
      const paw=leg.boot;
      paw.rotation.set(0,s<0?-.13:.34,0);
      paw.position.set(s*.047,scooterDeckY+.003,s<0?-.079:.293);
      pa.set(s*.091,-.004,0).applyMatrix4(body.bone.matrix);
      pb.set(0,.106,0).applyQuaternion(paw.quaternion).add(paw.position);
      bend(pa,pb,leg.upper,leg.lower,.458,.424,.458,.424,s*.11,-1);
      pa.set(s*.198,.422,.008).applyMatrix4(body.bone.matrix);
      scooterGripAt(arm.hand.position,s,steering);
      arm.hand.rotation.set(1.05,0,s*.13);
      arm.hand.quaternion.premultiply(gripRotation.setFromAxisAngle(up,steering));
      pc.set(0,.044,.014).applyQuaternion(arm.hand.quaternion).add(arm.hand.position);
      bend(pa,pc,arm.upper,arm.lower,.30,.27,.284,.255,s*.55,1);
    }
  }
  function update({dt=0,speed=0,moving=false,riding=false,scooting=false,driveLoad=0,phase=0,cadence=0,steering=0,bank=0,time=0,tricks,stairFlow=0,jump}={},heightUnderBoot){
    if(scooting){
      lastRide=true;effort=walkPhase=0;
      scooterPose(speed,steering,bank,driveLoad,time,tricks,stairFlow);
      return;
    }
    dt=Math.min(.1,Math.max(0,dt));
    const velocity=Math.abs(speed);
    const target=riding ? clamp(Math.abs(cadence)/5,0,1) : moving ? clamp(velocity/1.5,0,1) : 0;
    if(riding!==lastRide){effort=0;walkPhase=0;lastRide=riding;}
    effort+= (target-effort)*(1-Math.exp(-13*dt));
    const run=riding ? 0 : clamp((velocity-2.55)/2.55,0,1);
    // Advance by metres travelled. A planted boot moves backwards in the rig
    // at ground speed. Running shortens the stance and adds a flight phase.
    const stride=.335+.115*run, stance=.52-.19*run;
    if(!riding && moving)walkPhase=(walkPhase+dt*speed*Math.PI*stance/stride+2*Math.PI)%(2*Math.PI);
    const gait=Math.cos(walkPhase),bounce=-Math.cos(walkPhase*2);
    // Swing one knee up against the opposite arm. Extend the boots based
    // on distance to the actual landing, including stairs and lower lawns.
    const air=jump?.jumping ? T.MathUtils.smoothstep(jump.age,0,.15)*T.MathUtils.smoothstep(jump.clearance,0,.48) : 0;
    const tuck=air ? air*(1-.82*T.MathUtils.smoothstep(jump.age,.31,.76)) : 0;
    const land=jump?.landing ? Math.sin(Math.PI*jump.landing/.2) : 0;
    const idle=Math.sin(time*2.45)*.003*(1-effort);
    const hipY=riding ? 1.074+.006*Math.cos(2*phase)*effort : .933+.017*effort*bounce+.028*run*effort+idle-.048*tuck-.106*land;
    const hipZ=riding ? .216 : 0;
    const lean=riding ? -.585-.23*(tricks?.wheelie||0)-.10*(tricks?.suspension||0) : -.048*effort-.098*run*effort-.14*tuck-.19*land;
    body.bone.position.set(riding ? .008*Math.sin(phase)*effort : -.018*gait*effort,hipY,hipZ);
    body.bone.rotation.set(lean,riding?.012*Math.sin(phase)*effort:.06*gait*effort+.16*tuck,
      riding ? -.024*Math.sin(phase)*effort : .022*gait*effort);
    body.bone.updateMatrix();
    if(riding){
      // Keep his gaze into the bend and slightly level as the frame banks under him.
      head.bone.rotation.set(-lean*.82+.016*Math.sin(time*2.4),steering*.30,-bank*.43);
      setSteeringRotation(gripRotation,steering);
    } else {
      head.bone.rotation.set(-lean*.82+.016*Math.sin(time*2.4),-.06*Math.sin(walkPhase)*effort+.055*Math.sin(time*.69)*(1-effort),-.022*gait*effort);
    }
    tail.bone.rotation.set(.042*Math.cos(time*2.4)+.085*Math.cos(walkPhase*2)*effort+.075*run-.52*tuck-.24*land,.025*Math.sin(time),.046*Math.sin(time*1.6)+.105*gait*effort);
    for(const {s,arm,leg} of limbs){
      const paw=leg.boot,step=gait*s;
      if(riding){
        const crank=phase+(s<0?Math.PI:0);
        const footAngle=.065-.13*Math.sin(crank);
        paw.rotation.set(footAngle,0,0);
        pc.set(0,0,-.103).applyQuaternion(paw.quaternion);
        paw.position.set(s*.17,.336+.17*Math.cos(crank),.035-.17*Math.sin(crank)).sub(pc);
      }else{
        const cycle=(walkPhase/(2*Math.PI)+(s<0?.5:0))%1;
        const swing=clamp((cycle-stance)/(1-stance),0,1),lift=Math.sin(swing*Math.PI)*effort;
        const footZ=cycle<stance ? stride*(2*cycle/stance-1) : stride*Math.cos(swing*Math.PI);
        const x=s*(.098+.012*lift),z=-.012+footZ*effort,yaw=-s*.075;
        const index=s<0?0:2,dx=Math.sin(yaw),dz=Math.cos(yaw);
        const heel=heightUnderBoot?.(x+.043*dx,z+.043*dz,index)??0;
        const toe=heightUnderBoot?.(x-.128*dx,z-.128*dz,index+1)??0;
        // A gradual grade tilts the sole. A sharp step supports it on the
        // higher tread, leaving the other end free over the nosing.
        const grade=Math.abs(toe-heel)<.085 ? Math.atan2(toe-heel,.171) : 0;
        const pitch=effort*(cycle<stance ? .2-.48*cycle/stance : -.28+.48*swing)+grade*(1-lift);
        paw.rotation.set(pitch,yaw,0);
        const support=Math.max(heel+Math.sin(pitch)*.043,toe-Math.sin(pitch)*.128);
        paw.position.set(x,support+.003+lift*(.13+.16*run),z);
        if (tuck) {
          paw.position.lerp(pb.set(s*.14,s<0?.39:.25,s<0?-.21:.38),tuck);
          paw.rotation.x-=(s<0?.14:.68)*tuck;
        }
      }
      pa.set(s*.091,-.004,0).applyMatrix4(body.bone.matrix);
      pb.set(0,.106,0).applyQuaternion(paw.quaternion).add(paw.position);
      bend(pa,pb,leg.upper,leg.lower,.458,.424,.458,.424,s*.055,-1);
      pa.set(s*.198,.422,.008).applyMatrix4(body.bone.matrix);
      if(riding){
        pb.set(s*.288,1.045,-.44).sub(steeringPivot).applyQuaternion(gripRotation).add(steeringPivot);
        arm.hand.position.copy(pb);arm.hand.rotation.set(1.18,s*.06,s*.15);
        arm.hand.quaternion.premultiply(gripRotation);
        pc.set(0,.047,.014).applyQuaternion(arm.hand.quaternion).add(pb);
      }else{
        arm.hand.rotation.set(.05-.40*step*effort,0,-s*.11);
        arm.hand.position.set(s*.217,hipY-.188+.15*run*effort+.051*Math.abs(step)*effort,
          .002+.22*step*effort+.12*step*run*effort-.13*run*effort);
        if (air) {
          // Punch one fist up on takeoff, then spread both arms for balance.
          arm.hand.position.lerp(pb.set(pa.x+s*(.44-.20*tuck),
            pa.y-.34+(s>0?.65:.04)*tuck, pa.z+(s>0?-.32:.43)*tuck),air);
          arm.hand.rotation.x+=(s>0?2.3:-.48)*tuck;
        }
        pc.set(0,.045,0).applyQuaternion(arm.hand.quaternion).add(arm.hand.position);
      }
      bend(pa,pc,arm.upper,arm.lower,.334,.30,.284,.255,s*(.24+.42*air),s>0?1-2*tuck:1);
    }
  }
  const down=v(0,-1,0);
  function extend(bone,start,direction,length,end) {
    direction.normalize();
    end.copy(start).addScaledVector(direction,length);
    bone.position.copy(start);
    bone.scale.y=1;
    bone.quaternion.setFromUnitVectors(down,direction);
  }
  // Pose the existing articulated sleeves and boots along their natural lengths.
  // Working in travel coordinates keeps the horizon, shoulders and hands legible
  // as the torso tips from an upright launch into a prone glide.
  function updateFlight({speed,boost,bank,pitch},time) {
    const glide=T.MathUtils.smoothstep(speed,1,20);
    const tuck=Math.max(boost,T.MathUtils.smoothstep(-pitch,.25,.95)*glide*.46);
    const air=Math.sin(time*(2.8+glide*.8));
    const chest=-(.12+glide*1.04+tuck*.20);
    body.bone.position.set(0,.96+.014*air*(1-glide),0);
    body.bone.rotation.set(chest,.08*tuck,.025*air*glide);
    body.bone.updateMatrix();
    head.bone.rotation.set(-chest*.69+.018*air,bank*.21,-bank*.25);
    tail.bone.rotation.set(-.15-glide*.73-tuck*.18+.09*Math.sin(time*7.4)*glide,
      .06*air,bank*.23+.10*Math.sin(time*5.7)*glide);
    for(const {s,arm,leg} of limbs) {
      // Davy opens both arms to glide. At speed his right hand reaches ahead,
      // the opposite elbow draws back and a boot folds behind him.
      const lead=s===1, ripple=s*air*.045*glide;
      pa.set(s*.198,.422,.008).applyMatrix4(body.bone.matrix);
      axis.set(s*(.58+.36*glide)*(1-(lead?.80:.57)*tuck),
        -.82+.80*glide+bank*s*.12+ripple, -.19*glide+(lead?-.98:.76)*tuck);
      extend(arm.upper,pa,axis,.284,pb);
      axis.set(s*(.55+.36*glide)*(1-(lead?.89:.86)*tuck),
        -.68+.77*glide+bank*s*.15, -.42*glide+(lead?-.59:.74)*tuck);
      extend(arm.lower,pb,axis,.255,pc);
      arm.hand.quaternion.copy(arm.lower.quaternion);
      arm.hand.position.copy(pc).addScaledVector(axis,.044);

      pa.set(s*.091,-.004,0).applyMatrix4(body.bone.matrix);
      const folded=lead?tuck:0;
      axis.set(s*(.12+.055*glide),-.97+.58*glide-.36*folded,
        .04+(.80+s*.15)*glide-.68*folded);
      extend(leg.upper,pa,axis,.458,pb);
      axis.set(s*.06,-.88+.93*glide+.43*folded+ripple,
        .27+.82*glide);
      extend(leg.lower,pb,axis,.424,pc);
      leg.boot.rotation.set(-.12-1.8*glide-.28*folded,-s*.07,0);
      leg.boot.position.set(0,-.106,0).applyQuaternion(leg.boot.quaternion).add(pc);
    }
  }
  // Blend from an on-foot lunge into the real mount pose. Re-solve elbows
  // and knees so the trailing hand and boot catch up to the moving ride.
  function vault({side,approach,check,vault:arc,plant}){
    const reach=clamp(approach+check+arc,0,1);
    const hip=body.bone;
    hip.position.y+=(.935-hip.position.y)*approach-.11*plant;
    hip.position.z*=1-approach;
    hip.rotation.x*=1-.85*approach;
    hip.rotation.y+=side*(.39*check-.32*arc);
    hip.rotation.z-=side*.14*check;
    hip.updateMatrix();
    head.bone.rotation.y-=side*.36*check;
    head.bone.rotation.x+=.24*plant;
    tail.bone.rotation.z+=side*(.6*arc-.36*plant);
    for(const {s,arm,leg} of limbs){
      const leading=s===side;
      const boot=leg.boot;
      boot.position.lerp(pb.set(s*.12,.014,s*.12),approach);
      boot.position.x+=s*(leading?.23:.48)*arc;
      boot.position.y+=(leading?.28:.51)*arc;
      boot.position.z+=(leading?-.11:.37)*arc+.22*check;
      boot.rotation.x-=.58*arc;
      pa.set(s*.091,-.004,0).applyMatrix4(hip.matrix);
      pb.set(0,.106,0).applyQuaternion(boot.quaternion).add(boot.position);
      bend(pa,pb,leg.upper,leg.lower,.458,.424,.458,.424,s*(.18+.66*arc),-1);
      pa.set(s*.198,.422,.008).applyMatrix4(hip.matrix);
      const swing=leading ? check : arc;
      pb.set(pa.x+s*(.1+.31*swing),pa.y-.46+.51*swing,pa.z-.21-.1*swing);
      arm.hand.position.lerp(pb,leading ? reach*(1-arc) : reach);
      pc.set(0,.044,.014).applyQuaternion(arm.hand.quaternion).add(arm.hand.position);
      bend(pa,pc,arm.upper,arm.lower,.30,.27,.284,.255,s*.55,1);
    }
  }
  // Both hands leave the grips, then return to their ordinary IK pose.
  function flail(amount,side,phase) {
    for(const {s,arm} of limbs){
      pa.set(s*.198,.422,.008).applyMatrix4(body.bone.matrix);
      const reach=.36+.11*Math.sin(phase*11+s);
      arm.hand.position.lerp(pb.set(pa.x+s*reach,pa.y+.13+.17*Math.cos(phase*13+s),pa.z-.12),amount);
      pc.set(0,.044,.014).applyQuaternion(arm.hand.quaternion).add(arm.hand.position);
      bend(pa,pc,arm.upper,arm.lower,.30,.27,.284,.255,s*.55,1);
    }
    head.bone.rotation.z+=side*.24*amount;
  }
  update();
  return {group,update,updateFlight,flail,vault,cap:cap.bone};
}
