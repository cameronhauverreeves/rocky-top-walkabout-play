import {ROBINSON_LOBBY, ROBINSON_PASSAGE, robinsonPassageFloor} from './robinson-layout.js';

export function addRobinsonPassage(T, room, groundAt, floor, xSign, floorMaterial) {
  const {polygon,openEdges,gradeBreaks,height} = ROBINSON_PASSAGE;
  const ring = polygon.map(([u,v]) => [u*xSign,v]);
  const edges = ring.map((a,i) => [a,ring[(i+1)%ring.length]]);
  const levels = [...new Set([...polygon.map(p=>p[1]),...gradeBreaks])].sort((a,b)=>a-b);
  // Floor, walls, rails and headroom all follow the walking surface. The grade depends only on v.
  const elevation = v => robinsonPassageFloor(groundAt,0,v)-floor;
  const at = (x,v,h) => [x,elevation(v)+h,v];
  const floorPoints=[], shellPoints=[], shellInks=[];
  function shellQuad(a,b,c,d,ink) {
    shellPoints.push(...a,...b,...c,...a,...c,...d);
    const shade = new T.Color(ink);
    for(let i=0;i<6;i++) shellInks.push(shade.r,shade.g,shade.b);
  }
  function xAt([a,b],v) {return a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]);}
  function sidesAt(v) {
    return edges.filter(([a,b])=>(a[1]>v)!==(b[1]>v)).sort((a,b)=>xAt(a,v)-xAt(b,v));
  }
  // Slice at every bend and both grade changes, including the slightly oblique outside threshold.
  for(let i=1;i<levels.length;i++) {
    const low=levels[i-1], high=levels[i];
    const [left,right]=sidesAt((low+high)/2);
    const corners=[[xAt(left,low),low],[xAt(left,high),high],[xAt(right,high),high],[xAt(right,low),low]];
    const [a,b,c,d]=corners.map(([x,v])=>at(x,v,.014));
    floorPoints.push(...a,...b,...c,...a,...c,...d);
    const [la,lb,lc,ld]=corners.map(([x,v])=>at(x,v,height));
    shellQuad(la,ld,lc,lb,'#ece0c5');
  }
  // Along the ramp a continuous timber rail projects from each wall at hand height.
  const area = edges.reduce((sum,[a,b])=>sum+a[0]*b[1]-b[0]*a[1],0);
  for(const [i,[a,b]] of edges.entries()) {
    if(openEdges.includes(i)) continue;
    const dx=b[0]-a[0], dv=b[1]-a[1], span=Math.hypot(dx,dv);
    const nx=-dv*Math.sign(area)/span, nz=dx*Math.sign(area)/span;
    const cuts=[0,1];
    if(dv) for(const v of gradeBreaks) {
      const t=(v-a[1])/dv;
      if(t>0 && t<1) cuts.push(t);
    }
    cuts.sort((t,s)=>t-s);
    function point(t,h,offset=0) {
      const v=a[1]+dv*t;
      return [a[0]+dx*t+nx*offset,elevation(v)+h,v+nz*offset];
    }
    for(let j=1;j<cuts.length;j++) {
      const t=cuts[j-1], s=cuts[j];
      shellQuad(point(t,0),point(s,0),point(s,height),point(t,height),'#ded2b7');
      shellQuad(point(t,.014,.012),point(s,.014,.012),point(s,.13,.012),point(t,.13,.012),'#948776');
      shellQuad(point(t,.86,.085),point(s,.86,.085),point(s,.92,.085),point(t,.92,.085),'#946c4e');
      shellQuad(point(t,.92,.085),point(s,.92,.085),point(s,.92,.026),point(t,.92,.026),'#c0976f');
    }
  }
  for(let v=levels[0]+1.55; v<levels.at(-1)-.8; v+=2.8) {
    const [left,right]=sidesAt(v), x=(xAt(left,v)+xAt(right,v))/2;
    shellQuad(at(x-.35,v-.09,height-.02),at(x+.35,v-.09,height-.02),
      at(x+.35,v+.09,height-.02),at(x-.35,v+.09,height-.02),'#fff4d6');
  }
  const floorGeo=new T.BufferGeometry();
  floorGeo.setAttribute('position',new T.Float32BufferAttribute(floorPoints,3));
  const uv=[];
  for(let i=0;i<floorPoints.length;i+=3) uv.push(.5+floorPoints[i]/ROBINSON_LOBBY.width,1-floorPoints[i+2]/ROBINSON_LOBBY.depth);
  floorGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); floorGeo.computeVertexNormals();
  const tile=new T.Mesh(floorGeo,floorMaterial); tile.name='Geier courtyard passage floor';
  tile.userData.cameraFloor=true; room.add(tile);
  const shellGeo=new T.BufferGeometry();
  shellGeo.setAttribute('position',new T.Float32BufferAttribute(shellPoints,3));
  shellGeo.setAttribute('color',new T.Float32BufferAttribute(shellInks,3)); shellGeo.computeVertexNormals();
  const shell=new T.Mesh(shellGeo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x403b31,emissiveIntensity:.45}));
  shell.name='Geier courtyard passage and handrails'; shell.userData.cameraObstacle=true; room.add(shell);
}
