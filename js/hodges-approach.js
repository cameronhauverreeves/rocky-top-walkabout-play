// Southeast porch and its approach from Volunteer Boulevard. The threshold,
// wall alignment and island ends use mapped positions; small fixtures follow the street view.
export function buildHodgesApproach(batch, sticks, ground, ring) {
  const [ax,az]=ring[30], [bx,bz]=ring[32];
  const run=Math.hypot(bx-ax,bz-az), ux=(bx-ax)/run, uz=(bz-az)/run;
  const left=.65, right=run-.28, landing=42.06, landingEnd=3.45;
  const count=6, tread=.61, rise=.145, bottom=landingEnd+count*tread, apronEnd=bottom+1.65;
  const footY=landing-(count+1)*rise;
  const position=(u,d,y)=>[ax+ux*u-uz*d,y,az+uz*u+ux*d];
  const profile=d=>d<landingEnd?landing:landing-rise*Math.min(count,1+Math.floor((d-landingEnd)/tread));
  const apronY=(u,d)=>{
    const [x,,z]=position(u,apronEnd,0), t=(d-bottom)/(apronEnd-bottom);
    return footY*(1-t)+(ground(x,z)+.035)*t;
  };
  function stairHeight(x,z) {
    const u=(x-ax)*ux+(z-az)*uz, d=-(x-ax)*uz+(z-az)*ux;
    if(u<left||u>right||d<0||d>apronEnd)return undefined;
    return d<bottom?profile(d):apronY(u,d);
  }
  function terrainCeiling(x,z) {
    const u=(x-ax)*ux+(z-az)*uz,d=-(x-ax)*uz+(z-az)*ux;
    if(u<left-1.3||u>right+1.3||d<-.5||d>apronEnd+.4)return Infinity;
    return Math.min(landing,d<bottom?profile(d):apronY(u,Math.min(d,apronEnd)))-.34;
  }
  function flight(from,to,y,next) {
    const a=position(left,from,y),b=position(left,to,y),c=position(right,to,y),d=position(right,from,y);
    batch.quad(from<landingEnd?'concrete':'tread',a,b,c,d,'#a29786',[[0,from/2],[0,to/2],[(right-left)/2,to/2],[(right-left)/2,from/2]]);
    batch.quad('structure',b,position(left,to,next),position(right,to,next),c,'#897d6d');
    for(const edge of [left,right]) {
      const p=position(edge,from,y),q=position(edge,to,y);
      batch.quad('structure',p,q,[q[0],ground(q[0],q[2])-.26,q[2]],[p[0],ground(p[0],p[2])-.26,p[2]],'#8a7f70');
    }
  }
  flight(0,landingEnd,landing,landing-rise);
  for(let i=1;i<=count;i++)flight(landingEnd+(i-1)*tread,landingEnd+i*tread,landing-i*rise,landing-(i+1)*rise);
  for(let i=0;i<6;i++) {
    const l=left+(right-left)*i/6,r=left+(right-left)*(i+1)/6;
    batch.quad('concrete',position(l,bottom,footY),position(l,apronEnd,apronY(l,apronEnd)),position(r,apronEnd,apronY(r,apronEnd)),position(r,bottom,footY),'#b6aa95');
  }
  // The bent rail extends onto each landing. Sloping rails and vertical supports are separate solids.
  for(const u of [left+.13,right-.13]) {
    for(const h of [.62,.97]) {
      const a=position(u,landingEnd-.55,landing+h), b=position(u,landingEnd,landing+h);
      const c=position(u,bottom,footY+h), d=position(u,bottom+.32,footY+h);
      sticks.push([a,b,.024,'#353934'],[b,c,.024,'#353934'],[c,d,.024,'#353934']);
    }
    for(const d of [landingEnd-.4,landingEnd+2.55*tread,bottom+.18]) {
      const y=d<bottom?profile(d):apronY(u,d);
      const t=Math.max(0,Math.min(1,(d-landingEnd)/(bottom-landingEnd)));
      sticks.push([position(u,d,y),position(u,d,landing+(footY-landing)*t+.97),.028,'#343832']);
    }
  }

  // The paved pedestrian refuge sits between the two surveyed crossings of Volunteer Boulevard.
  const refuge=(s,t)=>{
    const x=(82.34+3.06*t)*(1-s)+(90.81+3.61*t)*s;
    const z=(-125.84-2.46*t)*(1-s)+(-111.2-2.28*t)*s;
    return [x,ground(x,z)+.105,z];
  };
  for(let i=0;i<10;i++)for(let j=0;j<2;j++) {
    const s=i/10,t=j/2;
    batch.quad('pavers',refuge(s,t),refuge(s+.1,t),refuge(s+.1,t+.5),refuge(s,t+.5),'#b8ac99',[[0,0],[.85,0],[.85,.95],[0,.95]]);
  }

  const obstacles=[];
  function revolve(x,y,z,profile,segments) {
    for(let i=0;i<segments;i++) {
      const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
      const pt=(radius,h,theta)=>[x+radius*Math.cos(theta),y+h,z+radius*Math.sin(theta)];
      for(let j=1;j<profile.length;j++) {
        const [r0,h0]=profile[j-1], [r1,h1,c]=profile[j];
        batch.quad('structure',pt(r0,h0,a),pt(r1,h1,a),pt(r1,h1,b),pt(r0,h0,b),c);
      }
    }
  }
  function planter([x,y,z],radius) {
    revolve(x,y,z,[[radius*.65,-.06],[radius*.71,.07,'#70685b'],[radius*.91,.21,'#b3a38c'],[radius,.43,'#c5b9a7'],[radius,.50,'#d0c3af'],[radius*.92,.50,'#ddcfb9'],[radius*.90,.42,'#ab9c86'],[0,.42,'#534a39']],24);
    // Tapered, folded grass blades radiate from clumps of different heights.
    for(let i=0;i<126;i++) {
      const a=2.39996*i, r=radius*.74*Math.sqrt((i+.5)/126);
      const px=x+r*Math.cos(a), pz=z+r*Math.sin(a), h=.20+.36*(.5+.5*Math.sin(i*9.73));
      const dir=a+Math.sin(i*3.8)*1.2, dx=Math.cos(dir), dz=Math.sin(dir), w=.022;
      const l=[px-dz*w,y+.42,pz+dx*w], rt=[px+dz*w,y+.42,pz-dx*w];
      const mid=[px+dx*.07,y+.42+h*.62,pz+dz*.07], tip=[px+dx*h*.56,y+.42+h,pz+dz*h*.56];
      batch.tri('structure',l,mid,tip,'#748145');batch.tri('structure',mid,rt,tip,'#69763e');
      batch.tri('structure',rt,mid,l,'#566438');
    }
    obstacles.push([x,z,radius,y+.5]);
  }
  planter(refuge(.20,.54),.73);planter(refuge(.74,.54),.72);
  const curbPot=[76.9,-114.5];planter([curbPot[0],ground(...curbPot)+.08,curbPot[1]],.69);
  for(const s of [.05,.94])for(const t of [.08,.90]) {
    const [x,y,z]=refuge(s,t);
    revolve(x,y,z,[[.093,-.03],[.093,.065,'#383b37'],[.080,.075,'#51534a'],[.080,.88,'#292e2d'],[.070,.91,'#59615f'],[0,.91,'#454c49']],12);
    obstacles.push([x,z,.09,y+.91]);
  }
  const blocked=(x,z,feet=-Infinity)=>x>74&&x<97&&z>-130&&z< -109&&obstacles.some(([cx,cz,r,top])=>feet<top&&(x-cx)**2+(z-cz)**2<(r+.14)**2);
  return {stairHeight,terrainCeiling,blocked,center:[ax,az]};
}
