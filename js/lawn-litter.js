// Only a light scatter under the deciduous crowns. The open, mown center
// stays clear, as in the photographs of the Humanities lawn.
export function addLawnLitter(THREE,scene,trees,coverage,terrainHeight,mobile=false) {
  const chunks=new Map(),meshes=[];
  const tones=['#958344','#ad9149','#9e854c','#958450','#a38b64','#8a7444','#86914e','#92a05d'].map(c=>new THREE.Color(c));
  for(const [x,z,h,r,form,terraced] of trees) {
    if(terraced||form==='evergreen'||h<4)continue;
    let seed=(Math.imul(Math.round(x*10),83492791)^Math.imul(Math.round(z*10),19349663))>>>0;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const groups=1+Math.floor(r*.85);
    for(let i=0;i<groups;i++){
      const theta=random()*2*Math.PI,offset=(.25+random()*.81)*r;
      const cx=x+Math.cos(theta)*offset,cz=z+Math.sin(theta)*offset;
      const count=mobile ? 1+Math.floor(random()*3) : 3+Math.floor(random()*8);
      for(let j=0;j<count;j++){
        const angle=random()*Math.PI*2,d=random()*(.2+r*.37);
        const px=cx+Math.cos(angle)*d,pz=cz+Math.sin(angle)*d;
        const type=coverage.sample(px,pz);if(!type)continue;
        if(!Number.isFinite(terrainHeight(px,pz)))continue;
        const length=.056+random()*.064,halfWidth=length*(.19+random()*.13);
        const t=random()*Math.PI*2,ux=Math.cos(t),uz=Math.sin(t);
        const at=(a,b,fold)=>{
          const lx=px+a*ux-b*uz,lz=pz+a*uz+b*ux;
          return [lx,terrainHeight(lx,lz)+fold,lz];
        };
        const k=Math.floor(px/35)+','+Math.floor(pz/35);
        if(!chunks.has(k))chunks.set(k,{center:[(Math.floor(px/35)+.5)*35,(Math.floor(pz/35)+.5)*35],pos:[],col:[]});
        const c=chunks.get(k),color=tones[Math.floor(random()*tones.length)];
        // Dry leaves lie low in the sward with a lifted tip and a shallow fold.
        const base=type===1?.022:.006,tip=at(length*.56,0,base+.012),stem=at(-length*.49,0,base+.002);
        const axis=at(0,0,base+.011),left=at(-.043*length,halfWidth,base),right=at(-.10*length,-halfWidth,base+.003);
        if(![tip,stem,axis,left,right].every(p=>Number.isFinite(p[1])))continue;
        for(const [a,b,e,shade] of [[stem,left,axis,.84],[left,tip,axis,.94],[axis,tip,right,1],[axis,right,stem,.91]]){
          c.pos.push(...a,...b,...e);
          for(let v=0;v<3;v++)c.col.push(color.r*shade,color.g*shade,color.b*shade);
        }
      }
    }
  }
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  for(const {center,pos,col} of chunks.values()){
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,mat);mesh.name='Leaves beneath campus trees';mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh);
    meshes.push([mesh,...center]);
  }
  let lastX=Infinity,lastZ=Infinity,wasLow;
  return (x,z,eyeY)=>{
    const low=eyeY===undefined||eyeY-(terrainHeight(x,z)??0)<25;
    if(low===wasLow&&(!low||Math.hypot(x-lastX,z-lastZ)<5))return;
    lastX=x;lastZ=z;wasLow=low;
    for(const [mesh,cx,cz] of meshes)mesh.visible=low&&(cx-x)**2+(cz-z)**2<56**2;
  };
}
