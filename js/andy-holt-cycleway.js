import {along,SpatialGrid} from './campus-surfaces.js';

// Stations follow the mapped two-way track from 20th Street toward Ped Walkway.
// Openings and green crossing panels are located on the 2026 KGIS aerial.
// The September 2025 street view supplies the divider profile and white stencils.
const id = 'w1474042886';
const openings = [[0,9],[87,97],[141.8,149.6],[176.5,183],[211.8,216.7],
  [233.8,241],[276.2,283.8],[302,312],[316,325]];
const medianRuns = [[9.4,80.5],[97.4,135.7],[149.9,170.3],[183.4,211.4],
  [241.4,275.9],[284.1,296.5]];
const white = '#efece0';

export function drawAndyHoltCycleway(batch, network, terrain, hardscape, sticks) {
  const track = network.paths.find(p=>p.id===id);
  const poles=new SpatialGrid(12);
  function addPole(foot,top,r,color) {
    sticks.push([foot,top,r,color]);
    poles.add({foot,top,r},foot[0]-.4,foot[2]-.4,foot[0]+.4,foot[2]+.4);
  }
  const joints = track.segments.map(s=>s.start).concat(track.length);
  function point(d,side,lift=0) {
    const p=along(track,d);
    // Use the same bisector on either side of each bend.
    const a=along(track,Math.max(0,d-.06)), b=along(track,Math.min(track.length,d+.06));
    const len=Math.hypot(b.x-a.x,b.z-a.z);
    const x=p.x-(b.z-a.z)*side/len,z=p.z+(b.x-a.x)*side/len;
    const road=hardscape.roads.height(x,z);
    return [x,Math.max(terrain(x,z)+.125,(road??-Infinity)+.014)+lift,z];
  }
  function strip(start,end,left,right,lift,key,color,walkable=false) {
    const cuts=[start,...joints.filter(j=>j>start+.001&&j<end-.001),end];
    for(let j=1;j<cuts.length;j++){
      const d0=cuts[j-1],d1=cuts[j],count=Math.ceil((d1-d0)/1.35);
      for(let i=0;i<count;i++){
        const s=d0+(d1-d0)*i/count,t=d0+(d1-d0)*(i+1)/count;
        const q=[point(s,left,lift),point(t,left,lift),point(t,right,lift),point(s,right,lift)];
        batch.quad(key,...q,color,q.map(([x,,z])=>[x/3.2,z/3.2]));
        if(walkable){hardscape.pavement.add(q[0],q[1],q[2]);hardscape.pavement.add(q[0],q[2],q[3]);}
      }
    }
  }
  function markingLine(a,b,w,color=white) {
    const ds=b[0]-a[0],dt=b[1]-a[1],f=w/(2*Math.hypot(ds,dt)),s=-dt*f,t=ds*f;
    batch.quad('mark',point(a[0]-s,a[1]-t,.014),point(b[0]-s,b[1]-t,.014),
      point(b[0]+s,b[1]+t,.014),point(a[0]+s,a[1]+t,.014),color);
  }
  strip(0,track.length,-1.51,1.54,0,'street-asphalt','#7f7977',true);
  strip(9.4,296.5,1.54,2.25,0,'street-asphalt','#797671',true);
  for(let d=9.8;d<track.length-2;d+=2.55){
    if(openings.some(([a,b])=>d+.73>a&&d<b)||(d>216&&d<235))continue;
    strip(d,d+.73,-.055,.055,.014,'mark',white);
  }
  // The photographed separator is buff concrete with joints, sloped noses and
  // painted yellow hatching where its raised portion ends before a crossing.
  for(const [start,end] of medianRuns){
    const side0=1.50, side1=2.24;
    const nodes=[start,start+.75,...joints.filter(j=>j>start+.76&&j<end-.76),end-.75,end];
    for(let k=1;k<nodes.length;k++){
      const a=nodes[k-1],b=nodes[k],count=Math.ceil((b-a)/1.25);
      const profile=d=>.105*Math.min(1,(d-start)/.75,(end-d)/.75);
      for(let i=0;i<count;i++){
        const s=a+(b-a)*i/count,t=a+(b-a)*(i+1)/count;
        const q=[point(s,side0,profile(s)),point(t,side0,profile(t)),point(t,side1,profile(t)),point(s,side1,profile(s))];
        batch.quad('concrete',...q,'#c6aa84',[[0,s/2.4],[0,t/2.4],[.28,t/2.4],[.28,s/2.4]]);
        hardscape.pavement.add(q[0],q[1],q[2]);hardscape.pavement.add(q[0],q[2],q[3]);
        for(const [u,v,side] of [[q[0],q[1],side0],[q[3],q[2],side1]]){
          batch.quad('structure',u,v,point(t,side,-.045),point(s,side,-.045),'#a58d6e');
        }
      }
    }
  }
  for(const [s,t] of [[80.6,86.2],[135.8,141.3],[170.4,176]]){
    // Paint extends the narrow splitter at street level before the crossing.
    const yellow='#cfb05b';
    for(const offset of [1.54,2.21])strip(s,t,offset-.04,offset+.04,.014,'mark',yellow);
    for(let d=s+.2;d<t-.75;d+=1.32)markingLine([d,1.57],[d+.73,2.18],.07,yellow);
  }
  for(let d=217.1;d<233.6;d+=1.45){
    strip(d,Math.min(d+.87,233.6),-1.42,1.42,.009,'mark','#399569');
  }
  function bicycle(d,side,facing) {
    const at=(x,y)=>[d+y*facing,side+x*facing];
    const line=(x,y,u,v,w)=>markingLine(at(x,y),at(u,v),w);
    // Side-view wheel and frame stencil, stretched in the travel direction
    // like the road paint, so it reads as a bicycle at eye height.
    for(const x of [-.34,.34]){
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
        line(x+.218*Math.cos(a),.33*Math.sin(a),x+.218*Math.cos(b),.33*Math.sin(b),.052);
      }
    }
    line(-.34,0,-.12,.44,.066);line(-.12,.44,.04,.012,.066);
    line(.04,.012,-.34,0,.065);line(.04,.012,.23,.41,.064);
    line(.23,.41,-.12,.44,.065);line(.34,0,.19,.68,.065);
    line(.19,.68,.04,.68,.07);line(-.16,.56,-.12,.44,.06);line(-.25,.57,-.08,.57,.07);
    const arrow=d+1.85*facing;
    const corner=(x,y)=>point(arrow+y*facing,side+x*facing,.014);
    batch.quad('mark',corner(-.095,-.69),corner(-.095,.21),corner(.095,.21),corner(.095,-.69),white);
    batch.tri('mark',corner(-.31,.14),corner(0,.75),corner(.31,.14),white);
  }
  for(const s of [16,44,79,113,167,203,247,266,326]){
    bicycle(s,.75,1);bicycle(s+.3,-.75,-1);
  }
  // Slender dark posts at the ends of divider islands carry a two-sided plate.
  for(const [s,side] of [[12,1.87],[151.5,1.87],[210.3,1.87],[273.4,1.87],[208.8,7.5]]){
    const base=point(s,side,.09),post=[base[0],base[1]+2.21,base[2]];
    addPole(base,post,.041,'#514e42');
    for(const face of [-1,1]){
      const h=(s0,offset,y)=>{const p=point(s0,offset);return [p[0],base[1]+y,p[2]];};
      const d=s+face*.061;
      batch.quad('trim',h(d,side-.215,1.79),h(d,side+.215,1.79),h(d,side+.215,2.35),h(d,side-.215,2.35),
        face<0?'#e7e4d9':'#b0b2a8');
      if(face<0){
        const f=d-.007;
        batch.tri('trim',h(f,side-.13,2.27),h(f,side,2.06),h(f,side+.13,2.27),'#a4533f');
        batch.tri('trim',h(f-.004,side-.078,2.24),h(f-.004,side,2.115),h(f-.004,side+.078,2.24),'#ece9df');
        const ink='#38423c',mark=(x0,z0,x1,z1,w)=>{
          const dx=x1-x0,dz=z1-z0,scale=w/(2*Math.hypot(dx,dz)),a=-dz*scale,b=dx*scale;
          batch.quad('trim',h(f,side+x0+a,z0+b),h(f,side+x1+a,z1+b),
            h(f,side+x1-a,z1-b),h(f,side+x0-a,z0-b),ink);
        };
        // Walking figure under the yield symbol on the crossing approach.
        mark(.018,2.001,.033,2.012,.036);
        mark(.01,1.978,-.015,1.922,.030);
        mark(-.015,1.922,-.062,1.854,.023);mark(-.009,1.925,.067,1.862,.023);
        mark(.005,1.97,-.064,1.936,.020);mark(.013,1.966,.074,1.927,.020);
      }else{
        for(const y of [1.86,2.27])batch.quad('trim',h(d+.006,side-.068,y),h(d+.006,side+.068,y),
          h(d+.006,side+.068,y+.023),h(d+.006,side-.068,y+.023),'#808d86');
      }
    }
  }
  // Dark street lamps have a curved arm reaching over the asphalt. Their bases
  // sit in the planting strip clear of both directions of cycle traffic.
  for(const s of [31.5,73,120.5,158.5,195.2,253.8,284.7]){
    const root=point(s,-3.3),y=root[1];
    const at=(side,height)=>{const p=point(s,side);return [p[0],y+height,p[2]];};
    const shaft=at(-3.3,6.8),elbow=at(-2.58,7.07),tip=at(-1.75,7.17);
    addPole(root,shaft,.066,'#444d45');
    sticks.push([shaft,elbow,.055,'#444d45'],
      [elbow,tip,.045,'#444d45'],[tip,at(-1.22,7.12),.101,'#535a51']);
  }
  return (x,z,y)=>poles.get(x,z).some(({foot,top,r})=>
    Math.hypot(x-foot[0],z-foot[2])<r+.21&&(y==null||y<top[1]&&y>foot[1]-1));
}
