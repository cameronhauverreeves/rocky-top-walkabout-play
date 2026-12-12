import { robinsonPoint } from './robinson-layout.js';
import { hperPoint } from './hper.js';
import { neylandWalk } from './neyland-walk.js';
import { hillWalk } from './walk-route.js';
import { campusWays } from './campus-ways.js';

// Both deliveries use the same cycle track as Smokey's Sprint. Its west
// end is across the intersection from the Aquatic Center service drive.
const bikeLane = campusWays.find(way=>way.id==='w1474042886').points;

// OSM pedestrian centerlines © OpenStreetMap contributors, ODbL.
// Join the Robinson courtyard loop to Andy Holt and the Ped Walkway at Hodges.
const robinsonToPedWalk = [
  [-500.87, 256.5], [-501.69, 260.69], [-500.91, 264.62], [-498.1, 269.1],
  [-495.94, 271.49], [-489.98, 278.4], [-488.71, 283.7], [-482.93, 286.37],
  [-478.25, 290.84], [-474.68, 296.49], [-472.41, 305.54], [-469.95, 311.89],
  [-465.73, 317.43], [-459.08, 321.36], [-441.67, 324.93], [-417.28, 328.89],
  [-404.65, 319.39], [-394.85, 308.3], [-383.89, 293.07], [-369.76, 282.13],
  [-356.16, 272.58], [-336.56, 258.8], [-315.52, 234.95], [-307.93, 226.36],
  [-289.11, 213.37], [-281.28, 208.76], [-274.39, 204.37], [-266.99, 199.72],
  [-262.35, 196.01], [-251.48, 180.17], [-228.83, 164.92], [-219.23, 152.32],
  [-210.68, 150.53], [-183.46, 128.11], [-172.85, 114.89], [-143.67, 90.11]
];
const pedWalkToHodges = [
  [-136.87, 87.86], [-119.33, 74.15], [-118.36, 68.02], [-111.95, 63.13],
  [-85.59, 39.56], [-75.96, 30.96], [-64.78, 20.96], [-61.29, 17.79],
  [-46.22, 4.13], [-40.55, -1.02], [-36.55, -4.49], [-36.61, -5.87],
  [-36.07, -7.79], [-34.85, -9.58], [-33.08, -10.84], [-30.99, -11.44],
  [-28.82, -11.3], [-28.32, -11.08], [-24.47, -14.65], [-19.38, -19.12],
  [-15.63, -22.5], [-6.52, -30.69], [-3.42, -33.86], [0.09, -37.45],
  [11.6, -47.5], [22.32, -56.86]
];
// The ride from Publix to Robinson for a new player, on the roads that carry
// the boost strips: north on Volunteer Boulevard, east along Andy Holt Avenue,
// back down 20th Street, then the service lane into Robinson's courtyard.
const twentiethToRobinson = [
  [-447,365.1],[-452.6,358.5],[-462.5,348],[-509.8,298.6],[-506.5,295.6],[-502,291.5],[-490,278.4]];
export const publixToRobinson = [[-764.7,386.5],[-751.3,413.6],[-686.3,545.1],[-677.9,556.1],[-669.9,566.7],
  [-660.9,558],[-653.4,550.7],[-599.7,498.6],[-566.8,469.2],[-562,464.9],[-554.2,458.1],[-453.2,369.4],
  ...twentiethToRobinson,[-478,265.3],[-483.6,259.5],[-480.5,256.5],[-484.6,252.6],[-488.5,250.8]];
const entrance = robinsonPoint(0, -3.72), door = robinsonPoint(0, .1);
const desk = robinsonPoint(.1, 4.6);
const robinsonRide = [desk,door,entrance,[-495.73,251.54],[-492.36,250.62],[-488.5,250.8],
  [-484.6,252.6],[-481.1,256.7],[-482.2,260.7],[-479,265.6],...twentiethToRobinson.slice().reverse(),...bikeLane];
const notebook = [28, -61.82], sealGuide = [71.889, -103.498];
// From the TRECS bike racks across the rec complex and onto Andy Holt.
const shuttlePickup = [-385.35,482.46];
const hperCourtyard = hperPoint(13.5,40);
const trecsToHper = [shuttlePickup,[-389.57,477.75],[-411.48,453.3],[-412.69,451.96],
  [-395.51,438.26],[-406.84,426.39],[-411.06,413.7],[-439.65,384.22],[-443.98,379.42],
  [-448.59,378.16],[-449.42,376.16],[-439.18,372.32],[-433.42,369.96],[-434.39,367.73],
  [-434.58,365.23],[-433.83,363.24],[-433.04,361.94],[-427.5,356.68],[-408.73,340.38],
  [-371.58,308.44],[-371.24,303.39],[-370.76,296.39],[-346.61,275.28],[-331.76,262.29],
  [-306.51,240.29],[-302.79,242.5],[-298.53,245.03],[-295.22,241.82],[-282.95,231.17],hperCourtyard];
const courtside = hperPoint(-11.8, 24.3);
const intoHper = [...[[13.5,30],[13.5,9],[1.5,9],[-3,9],[-3,24.3]].map(p=>hperPoint(...p)),courtside];
// Take the service drive to 20th. Turn off the cycle track at the
// marked median opening before the third boost and enter the courtyard.
const trecsRide = [...trecsToHper.slice(0,5),[-395.19,418.44],[-431.52,379.99],
  [-439.18,372.32],twentiethToRobinson[0],...bikeLane.slice(0,5),
  hperPoint(31.5,43.5),hperPoint(30,40),hperCourtyard];
const unionCoffee = [119.59,-272.65];
const plazaToBridge = [unionCoffee,[124.47,-261.95],[125.58,-259.52],[135.58,-237.62],
  [137.71,-232.98],[139.87,-228.24],[140.65,-225.13],[159.43,-183.74],[160.08,-182.02]];
const unionToAyres = [...plazaToBridge,...hillWalk.slice(34)];
// The clock starts when Davy receives the cup at the Union.
export const coffeeHotSeconds = 90;
// The Strip: the shop-side sidewalk of Cumberland Avenue, from Walgreens west
// past The Half Barrel and D.P. Dough. Two scooters are parked by the shop.
export const stripLine = [[-357.14,-226.6],[-370.96,-219.66],[-403.03,-204.82],[-444.03,-185.85],
  [-475.37,-171.34],[-476.64,-170.72],[-481.49,-168.33],[-484.13,-167.02],[-542.67,-139.36],
  [-557.29,-132.46],[-578.2,-122.74],[-587.35,-118.49],[-591.54,-116.54],[-599.07,-113.04],[-667.4,-80.78]];
// The chase itself runs on the road: Cumberland Avenue's two carriageways make
// a lap of The Strip. West on the shop side, a U-turn past 21st Street, back
// east on the other side, and round again by Walgreens.
// Start beside the shop-side kerb, then merge through the first boost.
const stripWest = [[-350.56,-223.97],[-355.09,-221.92],[-402.51,-203.54],[-442.31,-182.06],[-473.68,-167.73],
  [-479.73,-164.82],[-542.22,-134.77],[-568.37,-122.45],[-585.53,-114.56],[-597.11,-109.24],[-609.69,-103.09],
  [-632.29,-92.5],[-665.58,-76.83],[-683.86,-68.21],[-691.91,-64.44],[-698.75,-61.3],[-711.99,-55.24],[-731.81,-45.97]];
const stripEast = [[-726.5,-40.99],[-709.32,-48.81],[-695.85,-55.08],[-688.96,-58.29],[-683.89,-60.97],
  [-665.83,-69.05],[-629.19,-86.22],[-613.01,-93.79],[-594.16,-102.79],[-582.52,-108.26],[-565.1,-116.31],
  [-539.23,-128.25],[-525.83,-134.43],[-495.59,-148.62],[-476.38,-158.12],[-470.65,-161.07],[-438.35,-175.62],
  [-402.87,-192.33],[-395.22,-195.93],[-385.39,-200.5],[-360,-212.29],[-352.36,-215.83],[-347.72,-217.97]];
// Round the ends of the divided street with tangents matching both lanes.
// The old three-point turns made the scooter snap sideways mid-corner.
function hairpin(incoming, outgoing) {
  const [a,b] = incoming.slice(-2), [c,d] = outgoing;
  const handle = (p,q) => {
    const k = 6 / Math.hypot(p[0]-q[0],p[1]-q[1]);
    return p.map((v,i) => v + (v-q[i])*k);
  };
  const u = handle(b,a), v = handle(c,d);
  return Array.from({length:15},(_,index) => {
    const t = (index+1)/16, s = 1-t;
    return b.map((x,i) => s*s*s*x + 3*s*s*t*u[i] + 3*s*t*t*v[i] + t*t*t*c[i]);
  });
}
export const stripLoop = [...stripWest,...hairpin(stripWest,stripEast),...stripEast,...hairpin(stripEast,stripWest)];
const walgreens = stripLine[0];
// Stand by the first westbound boost. The approach and the chase share
// an exact point, so both the rider and the directions wait for Davy.
const approach = stripWest.slice(0,3);
export const prankster = { route:stripLoop, startIndex:approach.length-1,
  spot:51, sprint:13.6, bikePace:8.2, catchRadius:3.1 };

export const deliveryDefinitions = [
  {
    id:'game-ball', title:'Game Ball Run', timed:false, startMode:'walk',
    description:'Pick up the football at Robinson Hall’s front desk and bring it through Gate 21 to Neyland’s equipment manager.',
    start:[-492.36,250.62], lookAt:entrance, item:'football',
    pickup:{label:'Pick up the football at Robinson’s front desk', interaction:'Pick up the football',
      cleared:'You have the game ball', route:[[-492.36,250.62],[-495.73,251.54],entrance,door,desk],
      roads:publixToRobinson,
      propAnchor:robinsonPoint(.15,5.62),propHeight:1.08, y:47.56, radius:1.65},
    handoff:{label:'Bring the football to Neyland’s equipment manager',interaction:'Hand over the game ball',
      cleared:'The equipment manager has the game ball',person:'Equipment manager',y:22.15,
      directions:[
        {at:desk, text:'Leave through the courtyard doors and follow the path to Andy Holt.',
          rideText:'Take 20th Street to the Andy Holt bike lane.'},
        {at:[-417.28,328.89], text:'Follow Andy Holt and Ped Walkway toward Hodges Library.'},
        {at:neylandWalk[0], text:'Pass the university seal and continue toward the Student Union.'},
        {at:neylandWalk[20], text:'Bear right at the circular plaza and head downhill by Blueberry Falls.'},
        {at:neylandWalk[44], text:'Cross Phillip Fulmer Way and walk through the Gate 21 arches.'},
        {at:neylandWalk.at(-2), text:'Follow the tunnel to the equipment manager on the sideline.'},
      ],
      route:[desk,door,entrance,...robinsonToPedWalk,...pedWalkToHodges,...neylandWalk.slice(1)],
      rideRoute:[...robinsonRide,...pedWalkToHodges,...neylandWalk.slice(1)]},
  },
  {
    id:'lost-notebook', title:'The Lost Field Notebook', timed:false, startMode:'walk',
    description:'The campus tour leader left a field notebook outside Hodges. Pick it up and catch the tour at the university seal.',
    start:neylandWalk[0],lookAt:notebook,item:'notebook',
    pickup:{label:'Find the notebook outside Hodges Library',interaction:'Pick up the field notebook',
      cleared:'Field notebook recovered',y:45.70,route:[neylandWalk[0],notebook]},
    handoff:{label:'Return the notebook to the tour leader at the seal',interaction:'Return the notebook',
      cleared:'The tour leader has the notebook',person:'Tour leader',existingActor:'Guide watching the tour visitor',
      actorAt:sealGuide,y:41.30,route:[notebook,...neylandWalk.slice(1,6),[70.7,-102.8]]},
  },
  {
    id:'birdie-duty',title:'Birdie Duty',timed:false,startMode:'walk',
    description:'The badminton club volunteer is waiting by the bike racks at TRECS for the first-time players. Take his spare shuttles to the captain at HPER so the match can keep going.',
    start:trecsToHper[1],lookAt:shuttlePickup,item:'shuttles',
    pickup:{label:'Meet the club volunteer at the TRECS bike racks',interaction:'Take the shuttlecocks',
      cleared:'Shuttlecocks collected',person:'Gear volunteer',y:37.28,actorAt:[-385.9,483.58],route:[trecsToHper[1],shuttlePickup]},
    handoff:{label:'Deliver the shuttlecocks to the badminton captain',interaction:'Give the captain the shuttlecocks',
      cleared:'Fresh shuttles for the next rally',person:'Badminton captain',actorAt:hperPoint(-12.6,25.35),
      directions:[
        {at:shuttlePickup, text:'Follow the path past the Aquatic Center, then take Andy Holt toward HPER.',
          rideText:'Ride past the Aquatic Center to the Andy Holt bike lane.'},
        {at:hperCourtyard, text:'Walk under the brick overhang and take the gym doors on your left.'},
        {at:hperPoint(-3,9), text:'Turn toward the courtside benches to find the captain.'},
      ],
      route:[...trecsToHper,...intoHper],rideRoute:[...trecsRide,...intoHper], y:43.18},
  },
  {
    id:'hot-coffee',title:'Hot Coffee, Steep Hill',timed:false,startMode:'scooter',cools:coffeeHotSeconds,
    description:'Take a professor’s coffee from the barista on the Student Union’s 21st Mortgage Plaza and get it up The Hill to Ayres Hall before it goes cold.',
    start:plazaToBridge[1],lookAt:unionCoffee,item:'coffee',
    pickup:{label:'Get the professor’s coffee on 21st Mortgage Plaza at the Student Union',interaction:'Take the coffee',
      cleared:'Hot coffee in hand. Go!',person:'Barista',y:37.37,route:[plazaToBridge[1],unionCoffee]},
    handoff:{label:'Get the coffee to the professor at Ayres Hall while it’s hot',interaction:'Hand over the coffee',
      cleared:'The professor has the coffee',person:'Professor',
      directions:[
        {at:unionCoffee, text:'Leave the plaza along the Union and cross the pedestrian bridge toward The Hill.'},
        {at:hillWalk[37], text:'Climb The Hill to Ayres Hall. A scooter makes short work of the steps.'},
      ],
      route:unionToAyres},
  },
  {
    id:'strip-chase',title:'Strip Chase',timed:false,startMode:'scooter',
    description:'Find the rider near Walgreens on Cumberland Avenue. Pull alongside on a bike or scooter to recover the stolen midterms, then bring them back.',
    start:hillWalk.at(-1),lookAt:walgreens,item:'briefcase',
    pickup:{label:'Find the rider near Walgreens',marker:'chase',cleared:'Got the briefcase!',person:'Prankster',
      radius:prankster.catchRadius,chase:prankster,route:[walgreens,stripLine[1],approach.at(-1)],rideRoute:approach},
    handoff:{label:'Return to the professor at Walgreens',interaction:'Hand back the midterms',
      cleared:'The professor has her midterms',person:'Professor',
      // Ride back east on the road, then pull in at the Walgreens kerb.
      roads:stripEast.slice(0,-2),
      // When Davy grabs the bag westbound, turn back at the next junction
      // at 19th, 20th or 21st rather than pointing straight behind him.
      turnBack:{lane:stripWest,crossings:[4,6,9,14,17]},
      directions:[{at:stripEast[11], text:'Head east along Cumberland Avenue. She is waiting by Walgreens.'}],
      route:[[-360,-212.29],walgreens]},
  },
];
