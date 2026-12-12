// Arcade feedback for collisions: a comic burst with a word, a shock ring, dust,
// flying coffee or papers, sparks off a vehicle, stars over a dazed head, a
// short hit-stop and a camera kick. Everything is pooled and drawn in the
// poster palette. Reduced motion skips the freeze, the shake and the debris.
const shell='#1d3533',cream='#fbefd6',orange='#f6a047',deep='#d9692a';
const words={person:['OOF!','WHAM!','BONK!'],rider:['CRASH!','WIPEOUT!','YIKES!'],car:['BONK!','CLANG!','CRUNCH!'],
  flight:['WHOOSH!','STRIKE!','SWOOSH!'],clip:['WHAP!','SWIPE!','ZING!','THWIP!'],bump:['OOPS!','HEY!'],davy:['OUCH!','YARD SALE!']};

function canvasTexture(T,size,draw){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  draw(canvas.getContext('2d'),size);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
function starPath(ctx,cx,cy,points,outer,inner,jitter=0,seed=1){
  ctx.beginPath();
  for(let i=0;i<points*2;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const r=(i%2?inner:outer)*(1+jitter*(seed/4294967296-.5));
    const a=Math.PI*i/points-Math.PI/2;
    ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);
  }
  ctx.closePath();
}

export function createCrashFx(T,scene,camera,{floor}={}){
  const root=new T.Group();root.name='Collision effects';scene.add(root);
  const burstTextures={};
  function burstTexture(word){
    if(burstTextures[word])return burstTextures[word];
    let seed=0;for(const c of word)seed=seed*31+c.charCodeAt(0);
    return burstTextures[word]=canvasTexture(T,256,(ctx,s)=>{
      const c=s/2;
      ctx.lineJoin='round';
      starPath(ctx,c,c,13,c*.96,c*.60,.22,seed);
      ctx.fillStyle=orange;ctx.fill();ctx.lineWidth=9;ctx.strokeStyle=shell;ctx.stroke();
      starPath(ctx,c,c,13,c*.74,c*.50,.25,seed+7);
      ctx.fillStyle=cream;ctx.fill();
      const size=word.length>7?36:word.length>5?44:54;
      ctx.font=`italic 900 ${size}px Georgia, serif`;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.save();ctx.translate(c,c+3);ctx.rotate(-.12);
      ctx.lineWidth=7;ctx.strokeStyle=cream;ctx.strokeText(word,0,0);
      ctx.fillStyle=deep;ctx.fillText(word,2,2);
      ctx.fillStyle=shell;ctx.fillText(word,0,0);
      ctx.restore();
    });
  }
  const ringTexture=canvasTexture(T,128,(ctx,s)=>{
    ctx.beginPath();ctx.arc(s/2,s/2,s*.42,0,Math.PI*2);
    ctx.lineWidth=s*.07;ctx.strokeStyle=cream;ctx.stroke();
  });
  const puffTexture=canvasTexture(T,64,(ctx,s)=>{
    const g=ctx.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
    g.addColorStop(0,'rgba(233,220,192,.95)');g.addColorStop(.55,'rgba(222,205,170,.55)');g.addColorStop(1,'rgba(222,205,170,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
  });
  const dotTexture=canvasTexture(T,32,(ctx,s)=>{
    ctx.beginPath();ctx.arc(s/2,s/2,s*.42,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
  });
  const starTexture=canvasTexture(T,64,(ctx,s)=>{
    ctx.lineJoin='round';starPath(ctx,s/2,s/2,5,s*.45,s*.2);
    ctx.fillStyle='#ffd35a';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle=shell;ctx.stroke();
  });
  const paperShape=new T.PlaneGeometry(.21,.28);
  const paperMaterial=new T.MeshBasicMaterial({color:0xf4ecd8,side:T.DoubleSide});
  const cupShape=new T.CylinderGeometry(.045,.036,.13,8);
  const cupMaterial=new T.MeshBasicMaterial({color:0xdebf8a});
  const pomShape=new T.IcosahedronGeometry(.09,0);
  const pomMaterial=new T.MeshBasicMaterial({color:0xf08a24});

  const live=[],dazed=[];
  const pools=new Map();
  function sprite(texture,{color=0xffffff,onTop=false}={}){
    const key=texture.uuid+':'+color+':'+onTop;
    const pool=pools.get(key)??[];pools.set(key,pool);
    let item=pool.pop();
    if(!item){
      item=new T.Sprite(new T.SpriteMaterial({map:texture,color,transparent:true,depthWrite:false,depthTest:!onTop}));
      if(onTop)item.renderOrder=10;
      item.userData.pool=pool;
      root.add(item);
    }
    item.material.opacity=1;item.material.rotation=0;item.visible=true;
    return item;
  }
  function mesh(shape,material){
    const key=shape.uuid;
    const pool=pools.get(key)??[];pools.set(key,pool);
    let item=pool.pop();
    if(!item){item=new T.Mesh(shape,material);item.userData.pool=pool;root.add(item);}
    item.visible=true;item.rotation.set(0,0,0);
    return item;
  }
  function retire(p){p.object.visible=false;p.object.userData.pool.push(p.object);}
  function emit(object,options){
    const p={object,age:0,life:1,vx:0,vy:0,vz:0,gravity:0,drag:0,spin:0,grow:0,size:1,fade:.6,
      settle:false,flutter:0,tumble:null,...options};
    object.scale.setScalar(p.size);
    live.push(p);
    return p;
  }

  let trauma=0,freeze=0,shakeTime=0,reduced=false,burstSide=1;
  const shakeOffset=new T.Vector3(),shakeTurn={x:0,z:0};
  const rand=(a,b)=>a+Math.random()*(b-a);
  const pick=list=>list[Math.floor(Math.random()*list.length)];

  function impact(point,{strength=.5,kind='person',dx=0,dz=0,reducedMotion=false,word,carry,sparks=false,glance=false}={}){
    reduced=reducedMotion;
    strength=Math.max(.15,Math.min(1,strength));
    // The word floats above and beside the contact so the bodies stay in view.
    const view=new T.Vector3().subVectors(point,camera.position).setY(0).normalize();
    const across=new T.Vector3(-view.z,0,view.x).multiplyScalar((burstSide=-burstSide)*(.75+.35*strength));
    // Put the caption high on the side away from the tumbling student.
    const grab=kind==='takeover';
    if(grab)across.set(-dx,0,-dz).multiplyScalar(camera.aspect<.85 ? .15 : 1.12);
    const at=new T.Vector3(point.x,point.y+(grab?2.94:1.95+.35*strength),point.z).add(across);
    const burst=sprite(burstTexture(word??pick(words[kind]??words.person)),{onTop:true});
    burst.position.copy(at);burst.material.rotation=rand(-.25,.25)-burstSide*.12;
    emit(burst,{life:reducedMotion?.5:.52+.18*strength,size:.01,grow:grab?1.12:.8+.9*strength,fade:.35,pop:true,spin:rand(-.3,.3)});
    if(reducedMotion)return;
    // The shock ring sits on the contact itself.
    const ring=sprite(ringTexture);ring.position.set(point.x,point.y+1.0,point.z);
    emit(ring,{life:.28,size:.3,grow:1.6+2.2*strength,fade:1,expand:true});
    // A clip barely checks the rider: a flicker of hit-stop and a light jolt.
    freeze=Math.max(freeze,glance?.025:.035+.085*strength);
    trauma=Math.min(1,trauma+(glance?.16+.2*strength:.35+.55*strength));
    const ground=point.y+.05;
    for(let i=0,n=4+Math.round(6*strength);i<n;i++){
      const a=rand(0,Math.PI*2),v=rand(.6,1.8)*(.6+strength);
      const puff=sprite(puffTexture);
      puff.position.set(point.x+Math.cos(a)*.2,ground+.15,point.z+Math.sin(a)*.2);
      emit(puff,{life:rand(.55,.9),size:rand(.35,.6),grow:rand(.9,1.6),fade:.7,
        vx:Math.cos(a)*v+dx*strength*2,vy:rand(.3,1.1),vz:Math.sin(a)*v+dz*strength*2,drag:3.2});
    }
    if(sparks){
      for(let i=0,n=6+Math.round(10*strength);i<n;i++){
        const spark=sprite(dotTexture,{color:i%3?0xffc24a:0xfff1c0});
        spark.position.set(point.x,point.y+.35,point.z);
        const a=rand(0,Math.PI*2),v=rand(2.5,6)*(.5+strength);
        emit(spark,{life:rand(.25,.5),size:rand(.04,.08),fade:.4,gravity:9.8,
          vx:Math.cos(a)*v+dx*3,vy:rand(1.5,4.5),vz:Math.sin(a)*v+dz*3,drag:1.2,settle:true});
      }
    }
    if(carry)throwCarry(carry,point,dx,dz,strength);
  }
  function throwCarry(carry,point,dx,dz,strength){
    const speed=2+5*strength;
    if(carry==='coffee'){
      const cup=mesh(cupShape,cupMaterial);
      cup.position.set(point.x,point.y+1.1,point.z);
      emit(cup,{life:3.2,size:1,fade:.4,gravity:9.8,vx:dx*speed+rand(-1,1),vy:3.4+2*strength,vz:dz*speed+rand(-1,1),
        tumble:[rand(-14,14),rand(-6,6),rand(-14,14)],settle:true,bounce:.3});
      for(let i=0;i<14;i++){
        const drop=sprite(dotTexture,{color:i%2?0x7a4a2a:0x995e37});
        drop.position.set(point.x,point.y+1.15,point.z);
        emit(drop,{life:rand(.5,.9),size:rand(.05,.1),fade:.3,gravity:9.8,
          vx:dx*speed*.8+rand(-1.6,1.6),vy:rand(1.5,4.5),vz:dz*speed*.8+rand(-1.6,1.6),settle:true,splat:true});
      }
    }else if(carry==='pompom'){
      for(let i=0;i<2;i++){
        const pom=mesh(pomShape,pomMaterial);
        pom.position.set(point.x,point.y+1.2,point.z);
        emit(pom,{life:3,size:1,fade:.5,gravity:9.8,vx:dx*speed+rand(-1.5,1.5),vy:rand(3,5),vz:dz*speed+rand(-1.5,1.5),
          tumble:[rand(-8,8),rand(-8,8),rand(-8,8)],settle:true,bounce:.45});
      }
    }else if(strength>.3){
      for(let i=0,n=3+Math.round(5*strength);i<n;i++){
        const sheet=mesh(paperShape,paperMaterial);
        sheet.position.set(point.x,point.y+1.2,point.z);
        emit(sheet,{life:rand(3.5,5),size:1,fade:.6,gravity:2.4,drag:1.6,flutter:rand(1.5,3),
          vx:dx*speed*.7+rand(-2,2),vy:rand(2.5,4.5),vz:dz*speed*.7+rand(-2,2),
          tumble:[rand(-4,4),rand(-3,3),rand(-4,4)],settle:true,phase:rand(0,6)});
      }
    }
  }
  // Dust where a body or a vehicle meets the ground.
  function dust(point,strength=.5,dx=0,dz=0){
    if(reduced)return;
    for(let i=0,n=3+Math.round(4*strength);i<n;i++){
      const a=rand(0,Math.PI*2),v=rand(.4,1.3);
      const puff=sprite(puffTexture);
      puff.position.set(point.x+Math.cos(a)*.25,point.y+.1,point.z+Math.sin(a)*.25);
      emit(puff,{life:rand(.5,.8),size:rand(.3,.5),grow:rand(.8,1.3),fade:.7,
        vx:Math.cos(a)*v+dx*1.5,vy:rand(.2,.7),vz:Math.sin(a)*v+dz*1.5,drag:3});
    }
  }
  // Three stars circle the head of anyone lying dazed.
  function daze(target){
    if(reduced||dazed.some(d=>d.target===target))return;
    const stars=Array.from({length:3},()=>sprite(starTexture));
    for(const s of stars){s.visible=false;s.scale.setScalar(.2);}
    dazed.push({target,stars,age:0,idle:0});
  }
  function kick(strength){
    if(!reduced)trauma=Math.min(1,trauma+strength);
  }

  function update(dt){
    shakeTime+=dt;
    trauma=Math.max(0,trauma-dt*1.9);
    for(let i=live.length-1;i>=0;i--){
      const p=live[i],o=p.object;
      p.age+=dt;
      const t=p.age/p.life;
      if(t>=1){retire(p);live.splice(i,1);continue;}
      if(p.pop){
        // Overshoot, then hold while the hit-stop lets it read.
        const k=Math.min(1,p.age/.09),pop=k<1?k*1.25:1.25-.25*Math.min(1,(p.age-.09)/.08);
        o.scale.setScalar(p.grow*pop);
        o.material.rotation+=p.spin*dt;
      }else if(p.expand){
        o.scale.setScalar(p.size+p.grow*Math.sqrt(t));
      }else if(p.grow){
        o.scale.setScalar(p.size*(1+p.grow*t));
      }
      if(o.material?.opacity!==undefined&&o.isSprite)o.material.opacity=t>1-p.fade?(1-t)/p.fade:1;
      if(p.gravity||p.vx||p.vy||p.vz){
        if(p.resting){
          if(p.fade&&t>1-p.fade&&!o.isSprite)o.scale.setScalar(Math.max(.01,(1-t)/p.fade));
          continue;
        }
        const drag=Math.exp(-p.drag*dt);
        p.vx*=drag;p.vz*=drag;p.vy=p.vy*drag-p.gravity*dt;
        if(p.flutter){
          // Sheets of paper see-saw as they fall.
          p.vy=Math.max(p.vy,-1.1);
          o.position.x+=Math.cos(p.age*p.flutter*2+p.phase)*dt*.9;
          o.position.z+=Math.sin(p.age*p.flutter*2+p.phase)*dt*.9;
        }
        o.position.x+=p.vx*dt;o.position.y+=p.vy*dt;o.position.z+=p.vz*dt;
        if(p.tumble){o.rotation.x+=p.tumble[0]*dt;o.rotation.y+=p.tumble[1]*dt;o.rotation.z+=p.tumble[2]*dt;}
        if(p.settle&&floor){
          p.ground??=floor(o.position.x,o.position.z,o.position.y);
          if(Number.isFinite(p.ground)&&o.position.y<p.ground+.02&&p.vy<0){
            o.position.y=p.ground+.02;
            if(p.bounce&&p.vy<-1.5){p.vy*=-p.bounce;p.vx*=.6;p.vz*=.6;p.ground=undefined;}
            else{
              p.resting=true;
              if(p.flutter||o.geometry===cupShape){o.rotation.set(-Math.PI/2*(p.flutter?1:0),o.rotation.y,o.geometry===cupShape?Math.PI/2:0);}
              if(p.splat&&o.isSprite){o.scale.setScalar(p.size*2.2);}
            }
          }else if(p.age%0.25<dt)p.ground=undefined;
        }
      }
    }
    for(let i=dazed.length-1;i>=0;i--){
      const d=dazed[i],{target}=d;
      d.age+=dt;
      const amount=target.dazed??0;
      if(amount>.02&&target.head){
        d.idle=0;
        d.stars.forEach((s,k)=>{
          const a=d.age*4.2+k*Math.PI*2/3;
          s.visible=true;
          s.position.set(target.head.x+Math.cos(a)*.32,target.head.y+.06*Math.sin(a*2),target.head.z+Math.sin(a)*.32);
          s.scale.setScalar(.2*Math.min(1,amount*1.5));
          s.material.opacity=Math.min(1,amount*2);
        });
      }else{
        for(const s of d.stars)s.visible=false;
        d.idle+=dt;
        if(d.idle>(target.down?6:.6)||d.age>12){
          for(const s of d.stars)retire({object:s});
          dazed.splice(i,1);
        }
      }
    }
  }
  // Freeze the world briefly so the hit lands, then let it resume.
  function scaleTime(dt){
    if(freeze<=0)return dt;
    freeze-=dt;
    return dt*.04;
  }
  function applyShake(){
    if(trauma<=0)return;
    const k=trauma*trauma,t=shakeTime*31;
    shakeOffset.set((Math.sin(t*1.3)+Math.sin(t*2.9+1))*.5,(Math.sin(t*1.7+2)+Math.sin(t*3.3))*.5,(Math.sin(t*1.1+4)+Math.sin(t*2.3+.5))*.5)
      .multiplyScalar(.26*k);
    shakeTurn.x=Math.sin(t*1.9+3)*.035*k;shakeTurn.z=Math.sin(t*1.5+1)*.05*k;
    camera.position.add(shakeOffset);camera.rotation.x+=shakeTurn.x;camera.rotation.z+=shakeTurn.z;
  }
  function clearShake(){
    if(trauma<=0&&!shakeOffset.lengthSq())return;
    camera.position.sub(shakeOffset);camera.rotation.x-=shakeTurn.x;camera.rotation.z-=shakeTurn.z;
    shakeOffset.set(0,0,0);shakeTurn.x=shakeTurn.z=0;
  }
  function clear(){
    for(const p of live)retire(p);live.length=0;
    for(const d of dazed)for(const s of d.stars)retire({object:s});
    dazed.length=0;trauma=freeze=0;
  }
  return {impact,dust,daze,kick,update,scaleTime,applyShake,clearShake,clear,setReducedMotion(v){reduced=!!v;}};
}
