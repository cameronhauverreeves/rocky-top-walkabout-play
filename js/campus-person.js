import { makeCampusCycle } from './campus-cyclist.js';

export function createCampusWalkerFactory(T){
  const fabric=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const outfits=[
    // Shirt, trousers, complexion, hair, pack, and the pack's contrasting pocket.
    ['#cb6534','#4c5553','#815038','#302821','#3d5555','#bc975e'],
    ['#f1dcc0','#555b69','#cb9271','#523827','#90633b','#dec292'],
    ['#425a56','#afa285','#ab7857','#342823','#b77043','#e7be83'],
    ['#637d85','#434955','#905a40','#322822','#977543','#d5bc85'],
    ['#bf906b','#3e574f','#dbad85','#694937','#525e71','#93a3a1'],
    ['#995940','#4d595c','#a37351','#402e27','#545d44','#c3a370'],
  ];

  // A cut-paper silhouette with a polygonal cross section. The offsets in each
  // ring shape the student's chin, elbow or toe without adding more meshes.
  function joint(parent,name,at,draw){
    const vertices=[],colors=[];
    function shell(color,rings,sides=8){
      const ink=new T.Color(color);
      const points=rings.map(([y,rx,rz,x=0,z=0])=>Array.from({length:sides},(_,k)=>{
        const a=(k+.5)/sides*Math.PI*2;
        return [x+rx*Math.sin(a),y,z+rz*Math.cos(a)];
      }));
      function triangle(a,b,c){
        vertices.push(...a,...b,...c);
        for(let k=0;k<3;k++)colors.push(ink.r,ink.g,ink.b);
      }
      for(let i=1;i<points.length;i++)for(let k=0;k<sides;k++){
        const low=points[i-1],high=points[i],j=(k+1)%sides;
        triangle(low[k],low[j],high[k]);triangle(low[j],high[j],high[k]);
      }
      const low=points[0],high=points.at(-1);
      for(let k=1;k<sides-1;k++){
        triangle(low[0],low[k+1],low[k]);triangle(high[0],high[k],high[k+1]);
      }
    }
    draw(shell);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,fabric);
    mesh.name=name;mesh.position.set(...at);mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  }

  const fans=['#e47b2d','#f0e3c9','#ec8735','#c06228'];
  return function person(path,i){
    const [casual,pants,skin,hair,pack,pocket]=outfits[i%outfits.length];
    const inBridge=path.role==='skybridge', cyclist=path.role==='cyclist', fan=path.role==='fan';
    const shirt=inBridge?'#35494a':fan?fans[i%4]:casual;
    const shorts=i%3===2,cap=i%3===0,bun=i%3===1;
    const figure=new T.Group(),limbs=[];
    figure.name=path.name;figure.scale.setScalar([1,.94,1.04,.98][i%4]);
    const torso=joint(figure,'Jacket, pack and portrait',[0,0,0],shell=>{
      shell(shirt,[[.91,.146,.093],[.99,.178,.125],[1.29,.204,.128],[1.39,.211,.111],[1.455,.114,.09]]);
      shell(skin,[[1.41,.064,.061],[1.52,.068,.078]]);
      shell(skin,[[1.488,.053,.055,0,.027],[1.54,.105,.105,0,.018],[1.635,.118,.113],[1.699,.099,.098]]);
      shell(skin,[[1.551,.022,.022,0,.10],[1.575,.028,.033,0,.115],[1.591,.018,.02,0,.105]],6);
      shell(hair,[[1.593,.108,.103,0,-.021],[1.659,.124,.121,0,-.007],[1.727,.097,.10,0,-.01],[1.75,.043,.045]]);
      if(cap||fan||cyclist){
        shell(cyclist?'#e6b45c':fan?'#d67638':pack,[[1.667,.12,.126],[1.688,.132,.126],[1.734,.105,.111],[1.749,.045,.047]]);
        if(!cyclist)shell(pack,[[1.667,.096,.072,0,.096],[1.68,.107,.087,0,.096]],8);
      }
      if(bun)shell(hair,[[1.609,.047,.041,0,-.114],[1.681,.069,.069,0,-.128],[1.72,.038,.044,0,-.12]]);
      shell(pack,[[.987,.09,.038,0,-.129],[1.027,.149,.076,0,-.142],[1.252,.152,.084,0,-.143],[1.381,.11,.052,0,-.126],[1.398,.059,.038,0,-.12]]);
      shell(pocket,[[1.041,.088,.025,0,-.196],[1.07,.115,.038,0,-.196],[1.155,.112,.032,0,-.193],[1.16,.1,.023,0,-.193]]);
      if(fan){
        // Knit game-day scarf, with the loose end over one shoulder.
        shell('#f6e6bf',[[1.421,.121,.109],[1.461,.113,.101],[1.476,.090,.083]]);
        shell('#ed8334',[[1.14,.035,.012,-.092,.133],[1.416,.041,.027,-.092,.113]]);
        shell('#f6e6bf',[[1.175,.036,.013,-.092,.134],[1.193,.036,.013,-.092,.134]]);
      }
      for(const s of [-1,1]){
        shell(pack,[[1.107,.016,.02,s*.149,.080],[1.269,.022,.025,s*.141,.093],[1.392,.024,.02,s*.121,.094],[1.437,.02,.047,s*.119,.028]]);
      }
    });
    let cycle;
    if(cyclist){
      figure.scale.setScalar(1);
      torso.rotation.x=.29;
      torso.position.set(0,.058,-.459);
      cycle=makeCampusCycle(T,figure,shirt,skin,pants);
    }
    for(const side of cyclist?[]:[-1,1]){
      const leg=joint(figure,'Leg and sneaker',[side*.095,.96,0],shell=>{
        if(shorts){
          shell(skin,[[-.839,.047,.043],[-.67,.062,.067,0,-.014],[-.447,.062,.071],[-.355,.073,.077]]);
          shell('#e4dcc9',[[-.842,.05,.05],[-.765,.052,.053]]);
        }
        const hem=shorts?-.421:-.839;
        shell(pants,[[hem,shorts?.091:.055,shorts?.086:.052],[-.389,.078,.077,0,.008],[-.127,.091,.105],[-.017,.098,.11],[.021,.079,.092]]);
        shell('#4c4a41',[[-.926,.075,.125,0,.035],[-.884,.082,.135,0,.038],[-.848,.068,.094,0,.017],[-.818,.058,.066]]);
        shell('#d5ccaf',[[-.95,.081,.131,0,.041],[-.924,.083,.134,0,.041]],8);
      });
      const arm=joint(figure,'Sleeve and hand',[side*.209,1.377,0],shell=>{
        if(side===-1 && path.carry==='instrument'){
          // A dark molded fiddle case with a narrow neck and brass latches.
          shell('#343d39',[[-.91,.052,.10,-.03],[-.86,.082,.17,-.03],[-.67,.088,.19,-.03],[-.58,.071,.136,-.03],[-.32,.05,.085,-.03],[-.29,.035,.065,-.03]]);
          for(const y of [-.77,-.46])shell('#c79f55',[[y,.013,.02,-.1],[y+.025,.013,.02,-.1]],6);
        }
        if(side===-1 && path.carry==='portfolio'){
          shell('#764e37',[[-.89,.049,.44,-.03],[-.86,.049,.44,-.03],[-.44,.049,.44,-.03]],4);
          shell('#e4c89b',[[-.456,.049,.435,-.03],[-.446,.049,.435,-.03]],4);
        }
        if(side===-1 && path.carry==='plans'){
          shell('#dfc899',[[-.87,.054,.054,-.028],[-.20,.054,.054,-.028]],10);
          shell('#997449',[[-.62,.057,.057,-.028],[-.60,.057,.057,-.028]],10);
          shell('#937d61',[[-.20,.037,.037,-.028],[-.198,.037,.037,-.028]],10);
        }
        shell(skin,[[-.466,.031,.039,side*.018,.055],[-.431,.044,.051,side*.016,.061],[-.369,.038,.037,side*.014,.039],[-.253,.048,.051,side*.023,.003],[-.172,.052,.055,side*.025,-.01]],7);
        shell(shirt,[[-.228,.06,.064,side*.024,-.008],[-.162,.07,.071,side*.028,-.007],[-.048,.081,.076],[.017,.063,.057,-side*.019,0]],8);
      });
      limbs.push({leg,arm,side});
    }
    let drink;
    if(!cyclist && (path.coffee || (path.mappedSidewalk && i%4===1))){
      const hand=limbs[1].arm;
      drink=joint(hand,'Takeaway coffee',[.015,-.42,.115],shell=>{
        shell('#debf8a',[[0,.036,.036],[.12,.048,.048]]);
        shell('#f1e5ce',[[.12,.052,.052],[.137,.050,.050]]);
        shell('#995e37',[[.043,.042,.042],[.078,.045,.045]]);
      });
    }
    return {figure,torso,limbs,cycle,drink};
  };
}

// A near miss gets a shoulder tuck. A hit produces a startled hop and a
// wobbling recovery. The coffee cup stays level as the arm catches it.
export function attachReaction(rig,index){
  const {figure,limbs,drink}=rig;
  let start=-Infinity,time=0,side=1,kind='',count=0;
  const target={kind:'person',x:0,y:0,z:0,radius:.33,react(type,direction){
    if(type==='dodge' && time-start<1.6 || type==='hit' && kind==='hit' && time-start<1.4)return;
    start=time;side=direction<0?-1:1;kind=type;count++;
  }};
  return {target,update(now){
    target.prevX=now>time && now-time<.25 && target.initialized ? target.x : figure.position.x;
    target.prevZ=now>time && now-time<.25 && target.initialized ? target.z : figure.position.z;
    time=now;target.x=figure.position.x;target.y=figure.position.y;target.z=figure.position.z;target.initialized=true;
    const p=(time-start)/(kind==='hit'?1.05:.72);
    if(p<0||p>=1)return;
    const wave=Math.sin(Math.PI*p),jump=Math.sin(Math.PI*Math.min(1,p*1.8));
    const struck=kind==='hit',twist=struck && (index+count)%3===0;
    figure.position.y+=jump*(struck?.28:.12);
    figure.rotation.z+=side*(struck?.28:.17)*Math.sin(p*Math.PI*3)*(1-p);
    figure.rotation.y+=side*(twist?Math.PI*2*p:wave*.48);
    for(const limb of limbs){
      limb.arm.rotation.x-=wave*(drink&&limb.side===1?1.2:.54);
      limb.arm.rotation.z+=limb.side*wave*(struck?1.32:.62);
      limb.leg.rotation.x+=limb.side*jump*.53;
    }
    if(drink){
      drink.position.y+=jump*.36;
      drink.rotation.x=-limbs[1].arm.rotation.x;
      drink.rotation.z=-limbs[1].arm.rotation.z;
    }
  }};
}
