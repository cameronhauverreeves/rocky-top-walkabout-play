import {storyStart} from './campus-story.js';
import {printedTile} from './printed-surfaces.js';

// A game-day path across the Commons forecourt. Every station follows the
// surface used by the scooter, including the bank on the approach to the tracks.
const {x,z,lookX,lookZ}=storyStart,angle=Math.atan2(x-lookX,z-lookZ);
const cs=Math.cos(angle),sn=Math.sin(angle);
export function clearCommons(x0,z0){
  if(x0< -820||x0> -756||z0<383||z0>429)return false;
  const u=x0-x,v=z0-z,at=-u*sn-v*cs;
  return at> -4 && at<56 && Math.abs(u*cs-v*sn-1.22)<4.08;
}

export function decorateCommons(T,scene,campus) {
  const root=new T.Group();root.position.set(x,0,z);root.rotation.y=angle;
  root.name='University Commons · Volunteer crossing';scene.add(root);
  const base=campus.surfaceHeight;
  const y=(at,side)=>base(x-at*sn+side*cs,z-at*cs-side*sn);
  const orange=0xea6819,cream=0xf5e6c0,green=0x1d3937,oak=0xaa6c44;
  const pos=[],tints=[],ink=new T.Color(),indices=[];
  function quad(a,b,c,d,col){
    const i=pos.length/3;ink.set(col);
    for(const p of [a,b,c,d]){pos.push(...p);tints.push(ink.r,ink.g,ink.b);}
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const thickness=a=>a>26&&a<42?.079:.067;
  const edge=(a,s)=>[s,y(a,s)+thickness(a),-a];
  // The slats and pavers stand a little above the parking surface.
  function finish(sample,x0,z0,h) {
    const ground=sample(x0,z0,h);
    if(!clearCommons(x0,z0))return ground;
    const u=x0-x,v=z0-z,a=-u*sn-v*cs;
    return a>=-3&&a<=55&&Math.abs(u*cs-v*sn-1.22)<3.3?ground+thickness(a):ground;
  }
  const drop=campus.dropSupport??base;
  campus.surfaceHeight=(x,z,h)=>finish(base,x,z,h);
  campus.dropSupport=(x,z,h)=>finish(drop,x,z,h);
  const sides=[-2.06,-1.89,-1.74,-1.55,-.7,.25,1.25,2.15,3.15,4.05,4.21,4.36,4.53];
  for(let i=0;i<116;i++){
    const a=-3+i*.5,d=a+.5,timber=a>26&&a<42;
    const p=sides.map(s=>edge(a,s)),q=sides.map(s=>edge(d,s));
    for(let j=0;j<sides.length-1;j++){
      const col=j===0||j===11?green:j===1||j===10?cream:j===2||j===9?orange:
        timber?[0xba9062,0xa67854,0x976948,0xb8865a][i%4]:
        [0x948877,0x9e917f,0x9e917f,0x9e917f][i%4];
      quad(p[j],p[j+1],q[j+1],q[j],col);
    }
  }
  // Open sides with checkerboard pennants over the launch. The lane is
  // over six metres wide so either of the two starting scooters fits.
  const blocks=[],bushes=[],dummy=new T.Object3D();
  function block(at,s,h,w,t,d,col){
    blocks.push([s,y(at,s)+h,-at,w,t,d,col]);
  }
  for(const dir of [-1,1]){
    const s=1.22+dir*4.34;
    for(const at of [6,11.4,21.2,25.1,44.5]){
      const top=at===11.4?5.64:at===21.2?4.44:1.09;
      block(at,s,top*.5,.117,top+.23,.117,green);
      block(at,s,.19,.31,.58,.31,green);
      block(at,s,top,.21,.185,.21,cream);
      block(at,s,top-.38,.136,.22,.136,orange);
      if(top>2){
        block(at,s+dir*.8,top-.26,1.64,.075,.08,green);
        block(at,s+dir*.86,top-1.69,1.37,2.78,.05,orange);
        block(at,s+dir*.86,top-1.04,.93,.21,.06,cream);
        block(at,s+dir*.86,top-2.09,.47,.12,.06,cream);
        block(at,s+dir*.86,top-1.64,.275,1.04,.06,cream);
        for(let j=0;j<6;j++)for(let k=0;k<2;k++)if((k+j)%2)
          block(at,s+dir*(.29+.228*j),top-2.95+.228*k,.229,.229,.069,cream);
      }
    }
    for(const at of [1,7.9,23,46.9]){
      const offset=s+dir*.64;
      block(at,offset,.12,1.45,.54,3.34,oak);
      block(at,offset,.43,1.53,.1,3.4,green);
      for(let j=-3;j<=3;j++)for(const row of [-1,1]){
        const r=.4+.12*Math.cos(2*j+at+row);
        bushes.push([offset+row*.29,y(at,offset)+.54,-at+j*.44,r,.35+(j%2)*.09,r,
          [0x5b7039,0x899543,0x435e40,0x8c9b4a][(j+row+4)%4]]);
      }
    }
  }
  const wire=s=>[s,y(11.4,s)+(4.57+.045*(s-1.22)**2),-11.4];
  for(let i=0;i<15;i++){
    const a=-3.12+i*.579,b=a+.579;
    const u=wire(a),v=wire(b),m=wire((a+b)/2);
    quad(u,v,[b,v[1]+.031,v[2]],[a,u[1]+.031,u[2]],green);
    quad(wire(a+.035),wire(b-.035),[m[0]+.04,m[1]-.57,-11.45],[m[0]-.04,m[1]-.57,-11.45],i%2?cream:orange);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  geom.setIndex(indices);geom.computeVertexNormals();
  const lane=new T.Mesh(geom,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1}));
  lane.receiveShadow=true;root.add(lane);
  for(const [parts,shape] of [[blocks,new T.BoxGeometry()],[bushes,new T.IcosahedronGeometry(1,1)]]){
    const batch=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),parts.length);
    parts.forEach(([x,y,z,w,h,d,c],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
      batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,ink.set(c));
    });
    batch.receiveShadow=batch.castShadow=true;root.add(batch);
  }
  const map=printedTile(T,768,256,g=>{
    g.fillStyle='#203e39';g.fillRect(0,0,768,256);
    g.strokeStyle='#ebc890';g.lineWidth=7;g.strokeRect(9,9,750,238);
    g.fillStyle='#ff982f';g.font='bold 42px monospace';g.fillText('GAME BALL RUN',42,82);
    g.fillStyle='#fff1ca';g.font='bold 99px Georgia';g.fillText('Robinson',39,193,478);
    g.beginPath();g.moveTo(535,116);g.lineTo(648,116);g.lineTo(648,63);g.lineTo(730,140);g.lineTo(648,215);g.lineTo(648,161);g.lineTo(535,161);g.fill();
  });
  const sign=new T.Mesh(new T.PlaneGeometry(3.36,1.12),new T.MeshBasicMaterial({map,toneMapped:false}));
  sign.position.set(-3.12,y(44.5,-3.12)+1.64,-44.5);
  root.add(sign);
}
