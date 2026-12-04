import { gridTriangles } from './hper-roads.js';
import { triangleIndex } from './campus-hardscape.js';
import { westDeckLevel } from './west-deck-levels.js';
import { westRoadDeck, westCycleDeck, westWalkDeck, westDeckRails, westDeckPaint } from './west-deck-survey.js';

export function addWestRoadBridge(THREE,batch,sticks,terrain,roads) {
  const floors=triangleIndex(10);
  function surface(shapes,key,tint,lip) {
    for(const shape of shapes)gridTriangles(THREE,shape,points=>{
      const v=points.map(([x,z])=>[x,westDeckLevel(x,z)+lip,z]);
      // Orient long concrete panels to the main deck (or to the sloping ramp).
      const [x,,z]=v[0],mainDistance=Math.abs(.605*(x+745.6)+.796*(z-625.52));
      const [ux,uz]=mainDistance<15?[.796,-.605]:[.363,.932];
      const uv=points.map(([px,pz])=>[(px*ux+pz*uz)/9,(-px*uz+pz*ux)/3.75]);
      batch.tri(key,...v,tint,uv);
      floors.add(...v);
    });
  }
  surface(westRoadDeck,'concrete','#aca89c',0);
  surface(westCycleDeck,'concrete','#b2aea2',.015);
  surface(westWalkDeck,'concrete','#c4bdaa',.105);
  const tones={gold:'#d5ae64',white:'#e4e0d2',stop:'#e4e0d2',joint:'#857f70'};
  for(const [kind,line] of westDeckPaint){
    const half=kind==='stop'?.18:kind==='joint'?.035:.07;
    for(let k=1;k<line.length;k++){
      const a=line[k-1],b=line[k],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(length<.001)continue;
      const n=Math.ceil(length/1.25),nx=-dz/length,nz=dx/length;
      const point=(i,d)=>{
        const x=a[0]+dx*i/n+nx*d,z=a[1]+dz*i/n+nz*d;
        return [x,(floors.height(x,z)??westDeckLevel(x,z))+(kind==='joint'?.018:.033),z];
      };
      for(let i=0;i<n;i++)batch.quad('mark',point(i,half),point(i+1,half),point(i+1,-half),point(i,-half),tones[kind]);
    }
  }
  const level=(p,y)=>[p[0],westDeckLevel(...p)+y,p[1]];
  // The two outer fascia beams and rails follow the full deck, with openings at
  // the three approach roads. The side ramp joins the main carriageway openly.
  for(const edge of westDeckRails){
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],b=edge[i],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/3.4);
      for(let j=0;j<n;j++){
        const p=[a[0]+dx*j/n,a[1]+dz*j/n],q=[a[0]+dx*(j+1)/n,a[1]+dz*(j+1)/n];
        batch.quad('structure',level(p,.13),level(q,.13),level(q,-1.02),level(p,-1.02),'#958f7d');
        for(const h of [.49,.98])sticks.push([level(p,h),level(q,h),.055,'#696b65']);
        sticks.push([level(p,.09),level(p,.98),.065,'#686963']);
      }
    }
  }
  // Close the soffit so fly mode and the service lanes beneath see a solid span.
  for(const surface of [...westRoadDeck,...westCycleDeck,...westWalkDeck]){
    gridTriangles(THREE,surface,points=>{
      const v=points.map(([x,z])=>[x,westDeckLevel(x,z)-1.01,z]);
      batch.tri('structure',v[0],v[2],v[1],'#887e70');
    });
  }
  const bents=[
    [[-677.61,572.65],[-745.6,625.52],.35,6.6],
    [[-677.61,572.65],[-745.6,625.52],.72,6.6],
    [[-745.6,625.52],[-830.5,685.57],.30,6.6],
    [[-745.6,625.52],[-830.5,685.57],.69,6.6],
    [[-806.65,480.5],[-761.84,595.58],.63,2.6],
    [[-806.65,480.5],[-761.84,595.58],.90,2.6]
  ];
  for(const [a,b,t,half] of bents){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const x=a[0]+dx*t,z=a[1]+dz*t,y=westDeckLevel(x,z)-1.35;
    const offset=d=>[x-dz*d/len,z+dx*d/len];
    const p=offset(-half-.8),q=offset(half+.8);
    sticks.push([[p[0],y,p[1]],[q[0],y,q[1]],.77,'#ada795']);
    for(const s of [-half,half]){
      const [px,pz]=offset(s),base=terrain(px,pz);
      if(y-base>1&&roads.height(px,pz)===undefined)sticks.push([[px,base-.18,pz],[px,y,pz],1.04,'#aaa28e']);
    }
  }
  return {
    height(x,z,previous){
      if(x< -850||x> -655||z<465||z>708)return;
      const y=floors.height(x,z);
      if(y!==undefined&&(!Number.isFinite(previous)||Math.abs(y-previous)<1.1||Math.abs(y-terrain(x,z))<.7))return y;
    }
  };
}
