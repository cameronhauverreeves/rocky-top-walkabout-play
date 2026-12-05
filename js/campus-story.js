// One story ties the challenges together. Whoever Davy finishes an errand
// with thanks him and sets up the next one, in a text box at the bottom of
// the screen. Lines are [speaker, text]; a null speaker is narration.

export const storyOrder = ['game-ball', 'lost-notebook', 'birdie-duty', 'hot-coffee', 'strip-chase'];

// A new player begins outside the Publix at University Commons and has to
// make their own way to Robinson Hall for the first errand.
export const storyStart = { x: -812.3, z: 418.4, lookX: -834.2, lookZ: 428.2, pitch: .3 };
// Where the RA stands for the opening: a few steps ahead and to Davy's left,
// turned to face him, so the camera sees who is talking.
export function storyHostSpot({x, z, lookX, lookZ} = storyStart) {
  const length = Math.hypot(lookX - x, lookZ - z), fx = (lookX - x) / length, fz = (lookZ - z) / length;
  const rx = -fz, rz = fx;
  const hx = x + fx * 2.7 - rx * 1.25, hz = z + fz * 2.7 - rz * 1.25;
  return { x: hx, z: hz, yaw: Math.atan2(x - hx, z - hz) };
}

const phone = name => [null, 'Bzzzt… bzzzt… Davy’s phone is ringing! It’s the ' + name + '!'];

// Played once, when a new player presses Play outside Publix.
export const storyOpening = [
  ['RESIDENT ASSISTANT', 'Davy! Over here, by the carts! You’re the one in the coonskin cap, right? Can’t miss you.'],
  ['RESIDENT ASSISTANT', 'I’m the RA at ROBINSON HALL. I’m just on a snack run, but we have a situation.'],
  ['RESIDENT ASSISTANT', 'Saturday’s GAME BALL got delivered to Robinson by mistake. It’s sitting on our front desk.'],
  ['RESIDENT ASSISTANT', 'Neyland’s EQUIPMENT MANAGER is pacing a trench into the sideline. Get over to Robinson, grab the ball and run it to the stadium!'],
  ['RESIDENT ASSISTANT', 'And watch out for the scooter kids. They do NOT brake.'],
];

// The RA then walks a newcomer through the controls, in plain words.
export function controlsLesson(touch = false) {
  const say = text => ['RESIDENT ASSISTANT', text];
  return touch ? [
    say('Now, you look like you haven’t been on campus since 1836, so here’s the quick version.'),
    say('Push the STICK in the corner to walk. Push it further to run.'),
    say('Those two SCOOTERS by the carts are free. Walk up to one and tap the RIDE button that pops up.'),
    say('When you get to Robinson, tap GET OFF and walk in. Scooters stay outside buildings.'),
    say('Then follow the ORANGE ARROWS on the ground, and head for the big glowing BEACON. That’s Robinson. Go!'),
  ] : [
    say('Now, you look like you haven’t been on campus since 1836, so here’s the quick version.'),
    say('ARROW KEYS or W A S D to walk, whichever your fingers like. UP or W goes forward, LEFT and RIGHT or A and D turn.'),
    say('Hold SHIFT for extra speed. That’s running, Davy. Not just walking with conviction.'),
    say('Those two SCOOTERS by the carts are free. Walk right up to one and press E to hop on.'),
    say('When you get to Robinson, press E again to hop off and walk in. Scooters stay outside buildings.'),
    say('Then follow the ORANGE ARROWS on the ground, and head for the big glowing BEACON. That’s Robinson. Go!'),
  ];
}

// What each person says when Davy finishes their errand.
const thanks = {
  'game-ball': [
    ['EQUIPMENT MANAGER', 'THE BALL! You actually brought the ball!'],
    ['EQUIPMENT MANAGER', 'Do you know what happens if we kick off with the backup ball? Neither do I, and I never want to find out.'],
  ],
  'lost-notebook': [
    ['TOUR LEADER', 'My field notebook! Forty years of campus trivia and three truly terrible puns, all safe!'],
    ['TOUR LEADER', 'I was about to tell this group that Ayres Hall was built by squirrels. Page twelve says otherwise.'],
  ],
  'birdie-duty': [
    ['BADMINTON CAPTAIN', 'Fresh birdies! We’re back in business!'],
    ['BADMINTON CAPTAIN', 'You came under that overhang like a lightning bolt. I’ve never seen anybody move like that in boots.'],
  ],
  'hot-coffee': event => event.cooled ? [
    ['PROFESSOR', 'Ah. Coffee. Room-temperature coffee.'],
    ['PROFESSOR', 'No, it’s fine. It’s FINE. I’ll just grade a little harder this afternoon.'],
  ] : [
    ['PROFESSOR', 'Is that… still steaming? Davy, you magnificent frontiersman.'],
    ['PROFESSOR', 'I’ve been grading midterms since six. This coffee may have just saved a dozen grades.'],
  ],
  'strip-chase': [
    ['PROFESSOR', 'My midterms! Every single one, and only slightly scuffed!'],
    ['PROFESSOR', 'Was that the kid from my nine a.m.? Don’t answer. I’ll find out when I grade his exam.'],
  ],
  'smokeys-sprint': [
    phone('PROFESSOR'),
    ['PROFESSOR', '{time}! I watched the whole race from my office window. Extra credit, Davy.'],
  ],
};

// How the next errand is set up. Written so any of the cast can say it.
const setup = {
  'game-ball': [
    [null, 'Somebody left a game ball at Robinson Hall’s front desk. Neyland needs it before kickoff.'],
  ],
  'lost-notebook': [
    [null, 'Oh, before you go. The campus TOUR LEADER came through here in a real state.'],
    [null, 'She dropped her FIELD NOTEBOOK somewhere outside HODGES LIBRARY. Every joke in her tour is in there.'],
    [null, 'She’s waiting with the tour group at the UNIVERSITY SEAL. Think you could find it for her?'],
  ],
  'hot-coffee': [
    [null, 'Oh, one more thing. My PROFESSOR is up in AYRES HALL grading our midterms right now.'],
    [null, 'Her usual order is ready at the STUDENT UNION. The barista will meet you out on 21st MORTGAGE PLAZA. Hot coffee, happy professor. Happy professor, better grades!'],
    [null, 'It goes cold in a minute and a half, and THE HILL is steep. Grab a scooter if you can!'],
  ],
  'birdie-duty': [
    [null, 'Different favor. The badminton team at HPER just smashed their very last SHUTTLECOCK.'],
    [null, 'Try the bike racks outside TRECS. The club volunteer has the spare birdies, but he promised the new players he’d meet them there and walk them to their first practice.'],
    [null, 'Could you take the tube ahead to the CAPTAIN inside HPER? They’re tied at twenty and nobody wants to call it a draw.'],
  ],
  // The professor tells it first-hand; anyone else passes the news along.
  'strip-chase': speaker => speaker === 'PROFESSOR' ? [
    [null, '…Wait. WAIT. Where is my briefcase? Every graded midterm is in that briefcase!'],
    [null, 'I set it on the bench for ONE second and a prankster on a scooter grabbed it. He’s riding laps up and down THE STRIP on Cumberland Avenue!'],
    [null, 'You’ll never catch him in those boots. Grab a scooter, hit the BOOST STRIPS on Cumberland, pull up alongside him and snatch it back. I’ll be waiting by Walgreens!'],
  ] : [
    [null, 'Oh! Did you hear? Some prankster on a scooter swiped the PROFESSOR’s briefcase of graded midterms.'],
    [null, 'He’s riding laps up and down THE STRIP on Cumberland Avenue. Grab a scooter, hit the BOOST STRIPS, pull up alongside him and snatch it back!'],
    [null, 'She’s waiting by Walgreens. Probably composing a very strongly worded email.'],
  ],
  'smokeys-sprint': [
    [null, 'Now, if you want to find out how fast you really are, they’re racing SMOKEY’S SPRINT on the ANDY HOLT CYCLEWAY.'],
    [null, 'Grab a scooter or a bike, cross the start line, hit all four boost strips and beat the clock!'],
  ],
};

const finale = [
  [null, 'Word gets around fast on Rocky Top. The game ball, the notebook, the birdies, the coffee, the great Strip chase…'],
  [null, 'Campus is yours, Davy. And if you ever want a real test of speed, open CHALLENGES and race SMOKEY’S SPRINT.'],
];
// Whoever is talking breaks the news, then the game makes it official.
const flightLines = (speaker, touch) => [
  ...(speaker ? [[speaker, 'Oh, and before I forget: word from the top is you’ve earned your WINGS, Davy. Don’t ask me how that works. The physics department signed off.']] : []),
  [null, 'Davy unlocked FLIGHT!'],
  touch ? [null, 'Tap FLY to take off. Push the STICK to steer, hold CLIMB to go up, DIVE to come down, and tap LAND when you’re done.']
    : [null, 'Press F to take off. Arrow keys or WASD steer, hold SHIFT for extra speed, SPACE to climb, Q to dive, and press F again to land.'],
];

// Lines for the middle of an errand: catching the prankster on The Strip.
const caught = {
  'strip-chase': [
    ['PRANKSTER', 'Okay, OKAY! I’m pulling over! Nobody said the guy in the hat could ride like that.'],
    ['PRANKSTER', 'I thought it was a pizza box. Who carries MIDTERMS around on game day?'],
    ['PRANKSTER', 'Tell the professor I’m sorry. And maybe… leave my name out of it. I’m in her nine a.m.'],
    [null, 'Davy got the BRIEFCASE back! Now get it to the professor.'],
  ],
};
export function storyStep(event) {
  return event.type === 'step' && event.step === 0 ? caught[event.id] ?? null : null;
}

export function storyTime(seconds) {
  const minutes = Math.floor(seconds / 60), rest = seconds - minutes * 60;
  return minutes + ':' + rest.toFixed(1).padStart(4, '0');
}

// The next errand in the story that Davy has never finished.
export function nextStoryChallenge(record) {
  return storyOrder.find(id => !(record(id)?.finishes > 0)) ?? null;
}

// The conversation after finishing an errand, and the errand it sets up.
// The speaker of the thanks carries on into the setup lines.
export function storyAfter(event, record, { touch = false } = {}) {
  const said = (typeof thanks[event.id] === 'function' ? thanks[event.id](event) : thanks[event.id]) ?? [];
  const speaker = said.findLast(([name]) => name)?.[0] ?? null;
  const voice = lines => lines.map(([name, text]) => [name ?? speaker, text]);
  const lines = said.map(([name, text]) => [name, text.replace('{time}', storyTime(event.elapsed ?? 0))]);
  if (event.personalBest && event.id === 'smokeys-sprint' && record(event.id)?.finishes > 1)
    lines.push([speaker, 'That’s a new personal best!']);
  if (event.earnedFlight) lines.push(...flightLines(speaker, touch));
  const next = nextStoryChallenge(record);
  const setUp = typeof setup[next] === 'function' ? setup[next](speaker) : setup[next];
  if (next) lines.push(...voice(setUp));
  // The whole finale plays once; after that, a replay just signs off.
  else lines.push(...voice(record(event.id)?.finishes === 1 ? finale : finale.slice(1)));
  return { lines, next, speaker };
}
