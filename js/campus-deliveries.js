import { robinsonPoint } from './robinson-layout.js';
import { hperPoint } from './hper.js';
import { neylandWalk } from './neyland-walk.js';
import { hillWalk } from './walk-route.js';

// OSM pedestrian centerlines © OpenStreetMap contributors, ODbL.
// Join the Robinson courtyard loop to Andy Holt and the Ped Walkway at Hodges.
const robinsonToHodges = [
  [-500.87, 256.5], [-501.69, 260.69], [-500.91, 264.62], [-498.1, 269.1],
  [-495.94, 271.49], [-489.98, 278.4], [-488.71, 283.7], [-482.93, 286.37],
  [-478.25, 290.84], [-474.68, 296.49], [-472.41, 305.54], [-469.95, 311.89],
  [-465.73, 317.43], [-459.08, 321.36], [-441.67, 324.93], [-417.28, 328.89],
  [-404.65, 319.39], [-394.85, 308.3], [-383.89, 293.07], [-369.76, 282.13],
  [-356.16, 272.58], [-336.56, 258.8], [-315.52, 234.95], [-307.93, 226.36],
  [-289.11, 213.37], [-281.28, 208.76], [-274.39, 204.37], [-266.99, 199.72],
  [-262.35, 196.01], [-251.48, 180.17], [-228.83, 164.92], [-219.23, 152.32],
  [-210.68, 150.53], [-183.46, 128.11], [-172.85, 114.89], [-143.67, 90.11],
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
export const publixToRobinson = [[-764.7,386.5],[-751.3,413.6],[-686.3,545.1],[-677.9,556.1],[-669.9,566.7],
  [-660.9,558],[-653.4,550.7],[-599.7,498.6],[-566.8,469.2],[-562,464.9],[-554.2,458.1],[-453.2,369.4],
  [-447,365.1],[-452.6,358.5],[-462.5,348],[-509.8,298.6],[-506.5,295.6],[-502,291.5],[-490,278.4],
  [-478,265.3],[-483.6,259.5],[-480.5,256.5],[-484.6,252.6],[-488.5,250.8]];
const entrance = robinsonPoint(0, -3.72), door = robinsonPoint(0, .1);
const desk = robinsonPoint(.1, 4.6);
const notebook = [28, -61.82], sealGuide = [71.889, -103.498];
const shuttlePickup = hperPoint(13.5, 40);
const courtside = hperPoint(-11.8, 24.3);
// Seconds a coffee stays hot once Davy takes it: running the 500 m climb
// barely makes it; a scooter has time to spare.
export const coffeeHotSeconds = 90;
// The Strip: the shop-side sidewalk of Cumberland Avenue, from Walgreens west
// past The Half Barrel and D.P. Dough. The prankster rides it back and forth.
export const stripLine = [[-357.14,-226.6],[-370.96,-219.66],[-403.03,-204.82],[-444.03,-185.85],
  [-475.37,-171.34],[-476.64,-170.72],[-481.49,-168.33],[-484.13,-167.02],[-542.67,-139.36],
  [-557.29,-132.46],[-578.2,-122.74],[-587.35,-118.49],[-591.54,-116.54],[-599.07,-113.04],[-667.4,-80.78]];
// He cruises, then bolts when Davy gets close. A scooter is fast enough; boots are not.
export const prankster = { speed: 5.5, flee: 9.5, alarm: 22, catchRadius: 2.4 };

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
        {at:desk, text:'Leave through the courtyard doors and follow the path to Andy Holt.'},
        {at:[-417.28,328.89], text:'Follow Andy Holt and Ped Walkway toward Hodges Library.'},
        {at:neylandWalk[0], text:'Pass the university seal and continue toward the Student Union.'},
        {at:neylandWalk[20], text:'Bear right at the circular plaza and head downhill by Blueberry Falls.'},
        {at:neylandWalk[44], text:'Cross Phillip Fulmer Way and walk through the Gate 21 arches.'},
        {at:neylandWalk.at(-2), text:'Follow the tunnel to the equipment manager on the sideline.'},
      ],
      route:[desk,door,entrance,...robinsonToHodges,...neylandWalk.slice(1)]},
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
    description:'Meet the gear volunteer outside HPER, then take a fresh tube of shuttlecocks under the overhang and into the badminton gym.',
    start:hperPoint(18,45),lookAt:shuttlePickup,item:'shuttles',
    pickup:{label:'Meet the HPER gear volunteer on Andy Holt',interaction:'Take the shuttlecocks',
      cleared:'Shuttlecocks collected',person:'Gear volunteer',y:42.46,actorAt:hperPoint(12,40),route:[hperPoint(18,45),shuttlePickup]},
    handoff:{label:'Deliver the shuttlecocks to the badminton captain',interaction:'Give the captain the shuttlecocks',
      cleared:'Fresh shuttles for the next rally',person:'Badminton captain',actorAt:hperPoint(-12.6,25.35),
      directions:[
        {at:shuttlePickup, text:'Walk under the brick overhang and take the gym doors on your left.'},
        {at:hperPoint(-3,9), text:'Turn toward the courtside benches to find the captain.'},
      ],
      route:[shuttlePickup,...[[13.5,30],[13.5,9],[1.5,9],[-3,9],[-3,24.3]].map(p=>hperPoint(...p)),courtside], y:43.18},
  },
  {
    id:'hot-coffee',title:'Hot Coffee, Steep Hill',timed:false,startMode:'scooter',cools:coffeeHotSeconds,
    description:'Take a professor’s coffee from the barista outside Hodges and get it up The Hill to Ayres Hall before it goes cold.',
    start:hillWalk[0],lookAt:hillWalk[2],item:'coffee',
    pickup:{label:'Get the professor’s coffee from the barista by Hodges',interaction:'Take the coffee',
      cleared:'Hot coffee in hand. Go!',person:'Barista',route:hillWalk.slice(0,3)},
    handoff:{label:'Get the coffee to the professor at Ayres Hall while it’s hot',interaction:'Hand over the coffee',
      cleared:'The professor has the coffee',person:'Professor',
      directions:[
        {at:hillWalk[2], text:'Head for the university seal, then over the pedestrian bridge.'},
        {at:hillWalk[37], text:'Climb The Hill to Ayres Hall. A scooter makes short work of the steps.'},
      ],
      route:hillWalk.slice(2)},
  },
  {
    id:'strip-chase',title:'Strip Chase',timed:false,startMode:'scooter',
    description:'A prankster on a scooter grabbed the professor’s briefcase of graded midterms. Run him down on The Strip, then hand it back.',
    start:hillWalk.at(-1),lookAt:stripLine[0],item:'briefcase',
    pickup:{label:'Catch the prankster riding The Strip',marker:'chase',cleared:'You got the briefcase back!',person:'Prankster',
      radius:prankster.catchRadius,chase:{route:stripLine,...prankster},route:[stripLine[1],stripLine[0]]},
    handoff:{label:'Return the midterms to the professor on The Strip',interaction:'Hand back the midterms',
      cleared:'The professor has her midterms',person:'Professor',
      directions:[{at:stripLine[8], text:'Head east along Cumberland Avenue. She is waiting by Walgreens.'}],
      route:[...stripLine].reverse()},
  },
];
