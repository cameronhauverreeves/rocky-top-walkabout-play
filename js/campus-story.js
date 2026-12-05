// One story ties the challenges together. Whoever Davy finishes an errand
// with thanks him and sets up the next one, in a text box at the bottom of
// the screen. Lines are [speaker, text]; a null speaker is narration.

export const storyOrder = ['game-ball', 'lost-notebook', 'hilltop-postcards', 'birdie-duty', 'smokeys-sprint'];

const phone = name => [null, 'Bzzzt… bzzzt… Davy’s phone is ringing! It’s the ' + name + '!'];

// Played once, when a new player presses Play outside Robinson Hall.
export const storyOpening = [
  ['RESIDENT ASSISTANT', 'Davy! Over here! You’re the one in the coonskin cap, right? Can’t miss you.'],
  ['RESIDENT ASSISTANT', 'We have a situation. Saturday’s GAME BALL got delivered to Robinson Hall by mistake.'],
  ['RESIDENT ASSISTANT', 'It’s sitting on our front desk, and Neyland’s EQUIPMENT MANAGER is pacing a trench into the sideline.'],
  ['RESIDENT ASSISTANT', 'Grab it from the desk inside and run it all the way to the stadium. In through Gate 21!'],
  ['RESIDENT ASSISTANT', 'And watch out for the scooter kids. They do NOT brake.'],
];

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
  'hilltop-postcards': [
    phone('TOUR LEADER'),
    ['TOUR LEADER', 'I just saw the postcards. The seal! The bridge! Ayres on the Hill! You have the eye, Davy.'],
    ['TOUR LEADER', 'The gift shop already sold two of them. To my mother. But still!'],
  ],
  'birdie-duty': [
    ['BADMINTON CAPTAIN', 'Fresh birdies! We’re back in business!'],
    ['BADMINTON CAPTAIN', 'You came under that overhang like a lightning bolt. I’ve never seen anybody move like that in boots.'],
  ],
  'smokeys-sprint': [
    phone('BADMINTON CAPTAIN'),
    ['BADMINTON CAPTAIN', '{time} on the cycleway! The whole team watched from the gym windows!'],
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
  'hilltop-postcards': [
    [null, 'One more favor. The tour gift shop has run clean out of POSTCARDS.'],
    [null, 'Could you snap three on the climb up THE HILL? The UNIVERSITY SEAL, the PEDESTRIAN BRIDGE and AYRES HALL at the top.'],
    [null, 'Press INSPECT when each one fills the frame. Smile!'],
  ],
  'birdie-duty': [
    [null, 'Different favor. The badminton team at HPER just smashed their very last SHUTTLECOCK.'],
    [null, 'The GEAR VOLUNTEER is outside HPER on Andy Holt with a fresh tube. The captain is inside, about to forfeit!'],
    [null, 'Hurry! Badminton waits for no one!'],
  ],
  'smokeys-sprint': [
    [null, 'Anybody that quick belongs on the ANDY HOLT CYCLEWAY.'],
    [null, 'Grab a scooter or a bike and race SMOKEY’S SPRINT: cross the start line, hit all four boost strips and beat the clock!'],
  ],
};

const finale = [
  [null, 'Word gets around fast on Rocky Top. The game ball, the notebook, the postcards, the birdies, the sprint…'],
  [null, 'Campus is yours, Davy. Keep exploring, and open CHALLENGES whenever you want to beat your best.'],
];
const flightLine = [null, 'Davy unlocked FLIGHT! Press F to take off over campus.'];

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
export function storyAfter(event, record) {
  const said = thanks[event.id] ?? [];
  const speaker = said.findLast(([name]) => name)?.[0] ?? null;
  const voice = lines => lines.map(([name, text]) => [name ?? speaker, text]);
  const lines = said.map(([name, text]) => [name, text.replace('{time}', storyTime(event.elapsed ?? 0))]);
  if (event.personalBest && event.id === 'smokeys-sprint' && record(event.id)?.finishes > 1)
    lines.push([speaker, 'That’s a new personal best!']);
  if (event.earnedFlight) lines.push(flightLine);
  const next = nextStoryChallenge(record);
  if (next) lines.push(...voice(setup[next]));
  // The whole finale plays once; after that, a replay just signs off.
  else lines.push(...voice(record(event.id)?.finishes === 1 ? finale : finale.slice(1)));
  return { lines, next, speaker };
}
