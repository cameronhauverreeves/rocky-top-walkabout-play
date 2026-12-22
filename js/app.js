import {extendCampusTravel,onCampusMap,onQuarryMap,crossesDistrict,trailPoints,quarryLocalTrail,trailLength,trailPosition,travelSign} from './quarry-connection.js';
import {buildings as campusFootprints} from './campus-footprints.js';
import * as THREE from './three.module.min.js';
import { campusBuildSteps, landmarks as campusLandmarks } from './campus.js';
import { directory, closestDirectoryEntry, buildingView, walkerRoutes } from './navigation.js';
import { terrainDatumM } from './elevation.js';
import * as geography from './geography.js';
import { exteriorProfiles,buildingName } from './campus-profiles.js';
import { roofHeights } from './roof-heights.js';
import { canopy } from './canopy.js';
import { neylandWalk } from './neyland-walk.js';
import { westTowerPoint } from './neyland-entry.js';
import * as hardscapeSurvey from './hardscape-survey.js';
import * as streetSurvey from './campus-street-survey.js';
import * as medianSurvey from './campus-street-medians.js';
import * as westDeckSurvey from './west-deck-survey.js';
import * as groundSurvey from './ground-survey.js';
import {districtCover} from './district-ground-cover.js';
import { hillWalk } from './walk-route.js';
import { addWalkers } from './walkers.js';
import { guides as campusGuides } from './guide.js';
import { drawMap, mapPoint, moveMap } from './campus-map.js';
import {createCampusTraffic} from './campus-traffic.js';
import {createScooterEncounters} from './scooter-encounters.js';
import {createCrashFx} from './crash-fx.js';
import {challenges,createChallenges,flightChallengeGoal} from './campus-challenges.js';
import {createCampusExtras} from './campus-extras.js';
import {installRideRamps} from './ride-ramps.js';
import {createRideStyle} from './ride-style.js';
import {createStudentCard} from './student-card.js';
import {decorateCommons} from './commons-crossing.js';
import {createHideaways} from './hideaways.js';
import {storyOpening,storyOrder,storyStart,storyHostSpot,storyAfter,nextStoryChallenge,caughtLine} from './campus-story.js';
import {turnInstruction} from './route-turns.js';
import {quarryRaceApproach} from './challenge-navigation.js';
import {routeProgress,createGuideArrows,createGoalBeacon,createWrongWayWatch,wrongWayLines} from './guide-arrows.js';
import {rescueSpot} from './rescue.js';
import {createGuideTips} from './guide-tips.js';
import {createNoRideZones} from './ride-limits.js';
import {createCampusWalkerFactory} from './campus-person.js';
import {createStoryBox} from './story-box.js';
import {saveChallengeLocation,takeChallengeLocation,readBookmark,writeBookmark,clearBookmark} from './challenge-location.js';
import {createChallengeMarker} from './challenge-marker.js';
import {createChallengeBoard} from './challenge-board.js';
import {addRideBoosts,rideBoostPads} from './ride-boosts.js';
import {createSharedRides} from './shared-rides.js';
import {createStudentRiders} from './student-riders.js';
import {nearbyParkedCars,parkedCarBlocks} from './parked-cars.js';
import { createTraveler, angleDifference } from './traveler.js';
import { createFollowCamera } from './follow-camera.js';
import { bindTouchAction } from './touch-action.js';
import { mobileResolution } from './mobile-render.js';
import { bindTouchStick } from './touch-stick.js';
import { createLookControls } from './look-controls.js';
import { createFlight, crashSpeed, findLanding } from './flight-physics.js';
import { createWalkPhysics } from './walk-physics.js';
import { startDrop } from './ground-drop.js';
import { wallSlide } from './ground-contact.js';
import { hperId, hperPoint } from './hper.js';
import { ROBINSON_ID } from './robinson-layout.js';
import { ROBINSON_DEDICATION } from './robinson-lobby.js';
import { campusHorizon, campusSun, createPosterSky } from './smokies-sky.js';
import { createCampusAudio } from './campus-audio.js';
import { createFieldGuideRail } from './field-guide-rail.js';
import { applyPosterInks } from './smokies-ink.js';

const get = (id) => document.getElementById(id);
const stage = get('stage');
const canvas = get('scene');
const miniCanvas = get('minimap');
const mapCanvas = get('map-canvas');
const mapDialog = get('map-dialog');
const guideDialog = get('guide-dialog');
const helpDialog = get('help-dialog');
const intro = get('intro');
const jumpButton = get('jump-button');
const inspectButton = get('inspect-button');
const joystick = get('touch-move');
const touchQuery = matchMedia('(pointer: coarse)');
// The GPU budget is chosen once per world, even if a trackpad connects.
const mobile = touchQuery.matches;
const resolution = mobile ? mobileResolution() : null;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const player = { x: 0, z: 30, yaw: 0, pitch: 0.02, altitude: 0, fallSpeed: null };
const walking = createWalkPhysics(player);
const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyQ']);
const keys = new Set();
const stick = { x: 0, z: 0, id: null };
const arrival = new URL(location.href);
const initialView = arrival.searchParams.get('view');
// Keep old bookmarks at their original destination in the shared scene.
if (arrival.searchParams.has('mood')) {
  arrival.searchParams.delete('mood');
  try { history.replaceState(history.state, '', arrival); } catch {}
}
const atQuarry = initialView === 'quarry-trail' || initialView === 'quarry';
const guideRail = createFieldGuideRail(get('field-notes'), get('guide-toggle'), get('guide-fold'));
const atmosphereKey = 'rocky-top-walkabout:atmosphere:v1';
const soundButton = get('campus-sound');
const defaultVolume = .75;
let volume = defaultVolume, soundOn = true, soundDirections = false;
try {
  const saved = JSON.parse(localStorage.getItem(atmosphereKey));
  if (Number.isFinite(saved?.volume)) volume = Math.max(0, Math.min(1, saved.volume));
  soundOn = saved?.soundOn !== false && volume > 0;
  soundDirections = saved?.soundDirections === true;
} catch {}
const audio = createCampusAudio({quarry: atQuarry});
let audioReady = false;
audio.setMuted(!soundOn);
audio.setVolume(volume);
const progressKey = atQuarry ? 'rocky-top-walkabout:quarry:visited:v1' : 'rocky-top-walkabout:visited:v1';
let district, guides = campusGuides, visited = new Set();
let renderer, camera, scene, campus, updateWalkers;
let traveler, followCamera, flight, traffic, rideBoosts, sharedRides, studentRiders, fx;
let styleRun, extras, student, hideaways;
const encounters=createScooterEncounters(target=>styleRun?.nearMiss(target));
let challengeStorage;
try { challengeStorage = window.localStorage; } catch {}
let tabStorage;
try { tabStorage = window.sessionStorage; } catch {}
const challengeGame = createChallenges(challengeStorage);
const challengeBoard = createChallengeBoard(challengeGame, {
  touch:()=>touchQuery.matches,
  canStand:(x,z,y) => campus?.canStand(x,z,y) ?? true,
  player:()=>player,three:()=>THREE,scene:()=>scene,heightAt:(x,z)=>campus.surfaceHeight(x,z),
  riders:()=>studentRiders?.riders??[],rides:()=>sharedRides?.parked()??[],
  nearbyScooter:()=>nearbyRide('scooter'),
  select: challenge => playChallenge(challenge),
  restart: retryChallenge,
  travel: leaveForDistrict,
  leave: () => {
    if(challengeGame.arcade) challengeGame.quit();
    saveActiveJourney();
    pauseChallenge();
    challengeBoard.dialog.close();
    start();
    announce('Back to exploring campus');
  },
}, challengeStorage);
let delivery = null, rideFovKick = 0;
const story = createStoryBox(get('story-box'));
// Wayfinding and plain-words tips for newcomers.
let guideArrows = null, goalBeacon = null;
const bendLabel = get('challenge-bend');
const wrongWay = createWrongWayWatch();
const guideTips = createGuideTips(get('guide-tip'), challengeStorage);
let lastWrongWay = '', doorNoticeAt = -Infinity, flightLessonTried = false, lastGuidePose = null;
// The RA who opens the story stands beside Davy outside Publix and waves
// while talking, then stays there until Davy has walked off.
let storyHost = null;
function showStoryHost() {
  if (!storyHost) {
    storyHost = createCampusWalkerFactory(THREE)({name:'Resident assistant',role:'student'},6);
    storyHost.figure.name = 'Robinson Hall resident assistant';
    scene.add(storyHost.figure);
  }
  const {x,z,yaw} = storyHostSpot();
  storyHost.figure.position.set(x,campus.surfaceHeight(x,z,player.floorY),z);
  storyHost.figure.rotation.set(0,yaw,0);
  storyHost.figure.visible = true;
}
function updateStoryHost(time) {
  const figure = storyHost?.figure;
  if (!figure?.visible) return;
  if (Math.hypot(figure.position.x-player.x,figure.position.z-player.z) > 45) { figure.visible = false; return; }
  const wave = story.showing && !reducedMotion.matches ? Math.max(0,Math.sin(time*5)) : 0;
  const [left,right] = storyHost.limbs.map(limb => limb.arm);
  right.rotation.set(story.showing ? -2.3-.25*wave : -.065,0,story.showing ? .35+.25*wave : .035);
  left.rotation.set(-.065,0,-.035);
}
let challengeMarker, challengeRunning = false, markerTarget, markerY, lastChallengeTick;
const activityViewer={x:0,y:0,z:0,floorY:0,heading:0,speed:0,travelMode:'walk'};
let baseFov = 60, flightLift = 0, liftPointer = null;
let liftPulseTimer;
let windowBlurred = false;
let restoringGraphics = false;
let eyeFloor = NaN;
let active = false;
let flying = false;
let riding = false;
let rideType = 'bike';
let orbitHold = 0;
let nearest = null;
let nearbyLandmark, promptedRide;
let selected = 'ayres';
let lastFrame = 0;
let lastMap = 0;
let lastPosition = '';
let followHeading = true;
let throttleHeld = false;
let centering = null;
let toastTimer;
const cameraPrefsKey = 'rocky-top-walkabout:camera:v1';
const cameraPrefs = readCameraPreferences();
const look = createLookControls(canvas, {
  enabled: () => active && !windowBlurred && !story.showing && !delivery?.animating && !extras?.onBus && !document.hidden && !document.querySelector('dialog[open]'),
  manualEnabled: () => cameraPrefs.freeLook,
  preferences: () => cameraPrefs,
  onLook: turnView,
  onLockChange: refreshLookHints,
});

function readCameraPreferences() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(cameraPrefsKey)); } catch {}
  return {
    freeLook: saved?.freeLook === true,
    sensitivity: Number.isFinite(saved?.sensitivity) ? THREE.MathUtils.clamp(saved.sensitivity,.5,2) : 1,
    invertY: saved?.invertY === true,
    follow: saved?.follow !== false,
  };
}

function refreshLookHints() {
  const touch = touchQuery.matches;
  const manual = cameraPrefs.freeLook;
  get('look-hint').hidden = !manual;
  get('center-view').hidden = !manual;
  get('look-hint').textContent = look.locked ? 'Move mouse to look · Esc for cursor' :
    look.canLock ? 'Drag or click to look' : 'Drag to look';
  get('look-instructions').textContent = manual
    ? touch ? 'Swipe the scene to look around. Tap ◎ to face forward again.' :
      'Drag the scene or pan with two fingers on a trackpad to look around. ' +
      (look.canLock ? 'You can also click for mouse look and press Esc to release the cursor. ' : '') +
      'Press C to look ahead again.'
    : 'The camera follows Davy as he turns.';
  get('touch-hint').textContent = (flying ? 'Stick to fly' : riding ? 'Stick to steer · Pull back to brake' : 'Push up to walk · Left or right to turn') +
    (manual ? ' · Swipe to look' : '');
}

function turnView(yawDelta, pitchDelta) {
  player.yaw += yawDelta;
  player.pitch = THREE.MathUtils.clamp(player.pitch + pitchDelta, -1.35, 1.35);
  centering = null;
  followHeading = false;
  orbitHold = .8;
}

function centerView() {
  if (!active) return;
  followHeading = true;
  orbitHold = 0;
  centering = true;
  if (reducedMotion.matches) updateCenter(0);
}

function updateCenter(dt) {
  if (!centering) return;
  const yaw = flying ? flight.state.yaw : traveler.motion.yaw;
  const pitch = flying ? -.24 + flight.state.pitch*.66 : restPitch;
  const blend = reducedMotion.matches ? 1 : -Math.expm1(-13*dt);
  const turn = angleDifference(player.yaw, yaw), tilt = pitch - player.pitch;
  player.yaw += turn*blend;
  player.pitch += tilt*blend;
  if (blend === 1 || Math.abs(turn)+Math.abs(tilt) < .003) centering = null;
}

function shouldFollow(steer, throttle) {
  if (!cameraPrefs.freeLook) return !centering;
  const starting = throttle > .12 && !throttleHeld;
  throttleHeld = throttle > .12;
  // Keep the chosen view while coasting or holding a straight course.
  // A fresh throttle or steering input asks the camera to follow again.
  if (!look.dragging && (starting || Math.abs(steer) > .12)) followHeading = true;
  return cameraPrefs.follow && followHeading && !look.dragging && !orbitHold && !centering;
}
const walks = {
  ayres: { title:'Hodges to Ayres', points:hillWalk, legs:[
    [130,'Follow Pedestrian Walkway'],[220,'Pass the Haslam terrace'],[320,'Cross the bridge by the Student Union'],
    [355,'Approach the steps beside Burchfiel'],[391,'Climb the divided west steps'],
    [419,'Pass under the Hesler–Austin Peay connector'],[Infinity,'Follow the lawn path to Ayres']] },
  neyland: { title:'Hodges to Neyland', points:neylandWalk, legs:[
    [110,'Follow Pedestrian Walkway from Hodges'],[151,'Bear right at the circular plaza before the bridge'],
    [232,'Follow the curve downhill through Blueberry Falls'],[245,'Descend the concrete steps'],
    [268,'Continue past the Student Union toward Fulmer Way'],[292,'Turn right toward the marked crossing'],
    [304,'Cross Phillip Fulmer Way'],[330,'Follow the plaza sidewalk toward the stadium'],
    [381,'Cross the plaza toward the Gate 21 arches'],[398,'Walk through the open arch'],
    [Infinity,'Follow the passage down to the field']] },
};
for (const walk of Object.values(walks)) {
  walk.distance = [0];
  walk.points.slice(1).forEach(([x,z],i)=>{
    const last=walk.points[i];
    walk.distance.push(walk.distance[i]+Math.hypot(x-last[0],z-last[1]));
  });
}
let guided = null;
let trailDestination=null,regionalArrows=null,leavingDistrict=false,classRun=null;
let mapAerial = false;
const fullMapView = { full: true, zoom: 1, cx: 25, cz: 75 };
let skyDome, sunLight;
let shadowX = Infinity, shadowZ = Infinity, shadowRadius = 0;
const buttons = new Map();
const mapMarkers = new Map();
let landmarks = campusLandmarks.map(stop => ({...stop, title: guides[stop.id].title}));

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(progressKey) ?? '[]');
    return new Set(Array.isArray(stored) ? stored.filter((id) => Object.hasOwn(guides, id)) : []);
  } catch {
    return new Set();
  }
}

const afternoonSun = new THREE.Vector3(...campusSun);
const lightRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),afternoonSun).normalize();
const lightUp = new THREE.Vector3().crossVectors(afternoonSun,lightRight).normalize();

function placeSunShadow(ground) {
  const radius=flying ? 310 : 110;
  const ahead=flying ? Math.min(165,Math.max(0,player.altitude)*.88) : 0;
  const x=player.x-ahead*Math.sin(player.yaw),z=player.z-ahead*Math.cos(player.yaw);
  if(radius===shadowRadius && Math.hypot(x-shadowX,z-shadowZ)<(flying?80:36)) return;
  shadowX=x;shadowZ=z;
  const camera=sunLight.shadow.camera;
  if(radius!==shadowRadius){
    Object.assign(camera,{left:-radius,right:radius,top:radius,bottom:-radius,far:flying?1080:585});
    camera.updateProjectionMatrix();
    shadowRadius=radius;
  }
  const focus=sunLight.target.position.set(x,ground,z);
  // Keep stationary window frames and rail shadows on the same shadow-map
  // pixels when the map follows the player across the next block.
  const pitch=radius*2/sunLight.shadow.mapSize.x;
  for(const axis of [lightRight,lightUp]){
    const offset=focus.dot(axis);
    focus.addScaledVector(axis,Math.round(offset/pitch)*pitch-offset);
  }
  sunLight.position.copy(focus).addScaledVector(afternoonSun,flying ? 1.85 : 1);
  renderer.shadowMap.needsUpdate=true;
}
function makeAtmosphere() {
  const sun = new THREE.DirectionalLight(0xffdda9, 3.5);
  sunLight = sun;
  sun.position.copy(afternoonSun);
  sun.castShadow = true;
  const size = mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -135, right: 135, top: 135, bottom: -135, near: 1, far: 585 });
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.12;
  sun.shadow.radius = 2.6;
  const fill = new THREE.HemisphereLight(0xbcdde5, 0x8d998c, 1.67);
  scene.fog = new THREE.FogExp2(campusHorizon, .00051);
  skyDome = createPosterSky(THREE);
  scene.add(sun, sun.target, fill, skyDome);
}

async function initializeWorld(showStage) {
  try {
    await showStage(21, 'Lighting the Smokies sky');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 1, 0.18, 8200);
    camera.rotation.order = 'YXZ';
    makeAtmosphere();
    const steps = district ? district.buildSteps(THREE, scene) : campusBuildSteps(THREE, scene, {mobile});
    let step = steps.next();
    while (!step.done) {
      await showStage(...step.value);
      step = steps.next();
    }
    campus = district ? step.value : extendCampusTravel(THREE,scene,step.value);
    if(district)travelSign(THREE,scene,-30,campus.surfaceHeight(-30,-247),-247,.35,'UT campus','Via Cherokee Trail');
    await showStage(86, 'Getting Davy and his rides ready');
    installRideRamps(THREE,scene,campus,atQuarry);
    if(!atQuarry)decorateCommons(THREE,scene,campus);
    flight = createFlight(campus);

    if(!atQuarry)hideaways=createHideaways(THREE,scene,campus,{player,announce,resetTraveler,
      award:event=>styleRun.award(event.id,event.label,event.points)});
    followCamera = createFollowCamera(THREE, scene, camera);
    traveler = createTraveler(THREE, scene, campus, followCamera.groundContactY);
    traveler.motion.jump = walking;
    guideArrows = createGuideArrows(THREE, scene, (x,z,y) => campus.surfaceHeight(x,z,y), {clear:district ? [] : rideBoostPads});
    if (!district) {
      goalBeacon = createGoalBeacon(THREE, scene);
      campus.noRide = createNoRideZones();
    }
    if (!district) {
      rideBoosts = addRideBoosts(THREE, scene, campus);
      challengeMarker = createChallengeMarker(THREE, scene);
    }
    const paths = district ? campus.pedestrianRoutes : walkerRoutes(campus.landmarks, campus.canStand);
    if (paths?.length) {
      updateWalkers = addWalkers(THREE, scene, campus.surfaceHeight, paths, followCamera.groundContactY, {quarry: atQuarry,canStand:campus.canStand});
      updateWalkers(0, campus.spawn);
    }
    if(!district)traffic=createCampusTraffic(THREE,scene,campus.surfaceHeight,campus.canStand);
    sharedRides = createSharedRides(THREE,scene,campus,{district:atQuarry?'quarry':'campus',storage:tabStorage});
    if (!district) {
      studentRiders = createStudentRiders(THREE,scene,campus,{
        isClaimed:sharedRides.isClaimed,
        canTake:sharedRides.canClaimOccupied,
        tryClaim:sharedRides.claimOccupied
      });
    }
    styleRun=createRideStyle(THREE,scene,campus,traveler,{atQuarry,onScore:event=>student?.score(event),
      sound:()=>audioReady&&soundOn?audio:null});
    const award=event=>styleRun.award(event.id,event.label,event.points);
    extras=createCampusExtras(THREE,scene,campus,{traffic,player,announce,resetTraveler,quarry:atQuarry,onAward:award});
    student=createStudentCard(THREE,scene,campus,traveler,{atQuarry,storage:challengeStorage,
      game:challengeGame,challenges,announce,award,showPanel,renderFrame});
    await showStage(92, 'Inking the scenery');
    applyPosterInks(THREE, scene, {mobile});
    fx = createCrashFx(THREE, scene, camera, {floor:(x,z,y)=>campus.surfaceHeight(x,z,y)});
    resetPosition();
    await showStage(96, 'Drawing the first view');
    resize();
    get('play-button').disabled = false;
    get('record-button').hidden=false;
    const saved=challenges.find(c=>c.id===challengeGame.active?.id);
    if (saved || challengeGame.completedCount) {
      get('play-label').textContent='Continue';
      get('continue-detail').hidden=false;
      get('continue-detail').textContent=saved ? saved.title + '  ·  Step ' + (challengeGame.active.step+1) : challengeGame.completedCount+' challenges complete';
      get('intro-description').textContent='Welcome back, Davy. Pick up where you left off or take the long way around campus.';
    }
    get('challenges-button').hidden = Boolean(district);
  } catch (error) {
    console.error('Campus rendering could not start.', error);
    renderer?.dispose();
    campus = null;
    renderer = null;
    canvas.hidden = true;
    intro.hidden = true;
    get('load-error').hidden = false;
    get('map-instructions-text').textContent = 'Choose a landmark to open its field guide.';
  }
}

let sceneWidth = 0, sceneHeight = 0, sceneRatio = 0;
function sizeSceneBuffer(width, height) {
  const dpr = window.devicePixelRatio || 1;
  const ratio = resolution ? resolution.ratio(width, height, dpr) : Math.min(dpr, 1.65);
  if (width === sceneWidth && height === sceneHeight && ratio === sceneRatio) return;
  renderer.setDrawingBufferSize(width, height, ratio);
  sceneWidth = width;
  sceneHeight = height;
  sceneRatio = ratio;
}

function resize() {
  if (renderer) {
    const { clientWidth: width, clientHeight: height } = stage;
    if (width && height) {
      if (sceneWidth && (width > height) !== (sceneWidth > sceneHeight)) {
        clearStick();
        clearFlightLift();
        styleRun?.release();
      }
      resolution?.reset();
      camera.aspect = width / height;
      camera.fov = baseFov = width <= 560 ? 71 : 60;
      camera.updateProjectionMatrix();
      sizeSceneBuffer(width, height);
      renderFrame();
    }
  }
  refreshMaps();
}

function resetPosition() {
  pauseChallenge();
  stopGuidedWalk();
  const spawn = campus.spawn;
  Object.assign(player, { pitch: 0.08, altitude: 0 }, spawn);
  player.floorY = campus.surfaceHeight(player.x, player.z);
  eyeFloor = player.floorY;
  resetTraveler();
  selected = landmarks[0].id;
}

function rescuePlayer() {
  if (!active || !campus || story.showing || delivery?.animating || leavingDistrict) return;
  extras?.leave();
  hideaways?.leave();
  const spot = rescueSpot(campus,player,atQuarry,(x,z,y)=>parkedCarBlocks(scene,x,z,y));
  if (!spot) { announce('Couldn’t find a clear landing. Try again in a moment.'); return; }
  dismissDelivery();
  for (const panel of [mapDialog,helpDialog]) if (panel.open) panel.close();
  releaseControls();
  const restartedRace = challengeRunning && challengeGame.interrupt();
  const yaw = flying ? flight.state.yaw : traveler.motion.yaw;
  flying = false;
  Object.assign(player,{x:spot.x,z:spot.z,floorY:spot.floorY,altitude:0,pitch:restPitch,
    yaw:Number.isFinite(yaw) ? yaw : 0});
  eyeFloor = spot.floorY;
  resetTraveler();
  updateMode();
  lastChallengeTick = undefined;
  if (challengeRunning) {
    drawChallengeMarker(performance.now());
    challengeBoard.track(player,travelMode());
  }
  saveActiveJourney();
  refreshHud(); refreshMaps(); renderFrame();
  announce('Back on the path near '+spot.label+(restartedRace ? ' · Race reset to the start line' : ''));
  canvas.focus({preventScroll:true});
}

function resetTraveler() {
  styleRun?.reset();
  encounters.reset();
  fx?.clear();
  player.fallSpeed = null;
  walking.reset();
  traveler.reset(player.yaw);
  followCamera.reset();
  orbitHold = 0;
  followHeading = true;
  throttleHeld = false;
  centering = null;
}

// Ground under the camera boom, on Davy's level. A deck or bridge overhead
// is not ground to climb over; the boom's own collision handles ceilings.
function cameraGround(x,z,floorY){
  if(hideaways?.inside)return player.floorY;
  const y=campus.surfaceHeight(x,z,floorY);
  if(Number.isFinite(y)&&y<floorY+3)return y;
  const terrain=campus.groundHeight?.(x,z);
  return Number.isFinite(terrain)&&terrain<floorY+3?terrain:undefined;
}
// The resting follow-camera angle: a little above Davy, looking down the path.
const restPitch=.06;
function renderFrame(dt = 0) {
  // Let the rider rise in frame on a hop while keeping the landing visible.
  const lift = riding && !reducedMotion.matches ? traveler.motion.tricks?.liftHeight || 0 : 0;
  // Keep the landing in frame. The camera follows only part of a jump,
  // but still tracks a longer fall if Davy sails off a terrace.
  const jumpLift = walking.lift * (reducedMotion.matches ? .9 : .58);
  const ground = flying ? campus.groundHeight(player.x, player.z) : player.floorY - lift*.42 - jumpLift;
  if (!Number.isFinite(eyeFloor) || flying || (player.fallSpeed != null && !walking.jumping) || Math.abs(ground-eyeFloor)>1.2) eyeFloor=ground;
  else eyeFloor += (ground-eyeFloor) * (1-Math.exp(-dt*17));
  const y = eyeFloor + 1.72 + player.altitude;
  skyDome.position.set(player.x, y, player.z);
  placeSunShadow(ground);
  let showTraveler = active;
  const flightView = active && flying;
  const reveal = riding && !reducedMotion.matches && !cameraPrefs.freeLook ? traveler.takeover?.reveal||0 : 0;
  if ((!riding && !traveler.recovering) || reducedMotion.matches) rideFovKick = 0;
  else {
    const extra = active ? (traveler.recovering ? 6 : player.fallSpeed != null ? 4 : 0)
      + 6*reveal + 6*Math.min(1,(traveler.motion.boostTime || 0)/.6) + 2*Math.min(1,Math.abs(traveler.motion.speed)/16) : 0;
    rideFovKick += (extra - rideFovKick) * -Math.expm1(-7 * dt);
    if (rideFovKick < .015) rideFovKick = 0;
  }
  const fov = baseFov + (flightView && !reducedMotion.matches ? 5*flight.state.boost : rideFovKick);
  if (Math.abs(camera.fov-fov) > .025 || (fov === baseFov && camera.fov !== baseFov)) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  if (active) {
    const runner = challengeRunning && riding && challengeGame.target;
    const chasing = !!runner?.chase && !cameraPrefs.freeLook && !reducedMotion.matches &&
      Math.hypot(runner.x-player.x,runner.z-player.z)<75;
    // Keep the red and gold floor rings visible just ahead of Davy.
    const crowd=challengeRunning && challengeGame.active?.step &&
      ['storm-field','game-day-chaos'].includes(challengeGame.active.id);
    const descent=!cameraPrefs.freeLook && !reducedMotion.matches ?
      Math.max(riding?traveler.motion.stairFlow||0:0,crowd ? .5 : 0) : 0;
    const clearance = followCamera.update({x:player.x,z:player.z,floorY:flying?flight.state.y:eyeFloor,yaw:player.yaw,
      pitch:player.pitch,descent,riding,flying,dt,speed:flying?flight.state.speed:traveler.motion.speed,
      ground:cameraGround,chasing,takeover:reveal*(traveler.takeover?.side||0),
      bank:flying&&!reducedMotion.matches?flight.state.bank:0});
    showTraveler = clearance > .55 && !extras?.onBus;
    if (extras?.onBus) extras.camera(camera);
  } else {
    camera.position.set(player.x, y, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
  }
  if (flightView) traveler.renderFlight(player,flight.state,showTraveler,dt);
  else traveler.render(player,riding,showTraveler,dt,riding && rideType==='scooter',reducedMotion.matches);
  campus.setDetail?.(player.x,player.z,camera.position.y);
  if (active) fx?.applyShake();
  scene.userData.updateDistanceDetail?.(camera.position);
  renderer.render(scene, camera);
  fx?.clearShake();
}

// Probe the ground ahead of a crash so Davy is thrown into open space, not a wall.
const crashProbe={
  clear(dx,dz,want){
    let clear=0;
    for(let d=.3;d<=want+.001;d+=.3){
      const x=player.x+dx*d,z=player.z+dz*d,y=campus.surfaceHeight(x,z,player.floorY);
      if(!campus.canStand(x,z,player.floorY)||!Number.isFinite(y)||Math.abs(y-player.floorY)>1.1||parkedCarBlocks(scene,x,z,player.floorY))break;
      clear=d;
    }
    return clear;
  },
  floor(x,z){return followCamera.groundContactY(x,z,campus.surfaceHeight(x,z,player.floorY));},
};
const crashLines={
  wipeout:['Wipeout!','Over the handlebars!','Yard sale!','Stuck the landing. Sort of.'],
  hood:['Hood ornament!','Bonk! Mind the cars.'],
  pratfall:['Bonk!','That car came out of nowhere.'],
  flattened:['Hit and run!','Flattened!','Watch the bike lane!'],
  clip:['Clipped!','Sideswiped!','Sorry! Can\'t stop!','Coming through!','Excuse me!'],
};
const crashLine=kind=>{const list=crashLines[kind];return list[Math.floor(Math.random()*list.length)];};
let strikeCount=0,strikeUntil=0;
function crashSound(kind,point,gain,options){
  if(!audioReady||!soundOn)return;
  const distance=Math.hypot(point.x-player.x,point.z-player.z);
  const level=gain*Math.max(0,Math.min(1,(45-distance)/35));
  if(level>.004)audio.crash(kind,point,level,options);
}
// Brushing past someone at speed: they spin away to the side, Davy rides on.
function clipCollision(hit,now){
  const target=hit.target,rm=reducedMotion.matches;
  const speed=flying?flight.state.speed:Math.abs(traveler.motion.speed);
  const point={x:target.x,y:flying?target.y:player.floorY,z:target.z};
  if(!flying)traveler.clip(hit.side,rm);
  fx?.impact(point,{strength:.3+Math.min(.3,speed/40),kind:'clip',dx:hit.dx,dz:hit.dz,reducedMotion:rm,glance:true,
    carry:target.carry??'papers',sparks:target.kind==='rider'});
  fx?.daze(target);
  crashSound('thud',point,.3);crashSound('whoosh',point,.25,{rate:1.25});
  if(target.kind==='rider'||riding)crashSound('clatter',point,.18);
  if(flying){
    strikeCount=now<strikeUntil?strikeCount+1:1;strikeUntil=now+2500;
    announce(strikeCount>=3?'Strike! '+strikeCount+' down':strikeCount===2?'Double!':'Clipped!');
  }else if(now>=clipQuietUntil){clipQuietUntil=now+4000;announce(crashLine('clip'));}
}
let clipQuietUntil=0;
function playerCollision(hit,now){
  styleRun?.collision(hit);
  extras?.impact(hit.target);
  if(hit.glancing)return clipCollision(hit,now);
  const target=hit.target,rm=reducedMotion.matches;
  const mode=flying?'fly':riding?'ride':'walk';
  const speed=flying?flight.state.speed:Math.abs(traveler.motion.speed);
  const vehicle=target.kind==='car'||target.kind==='bus'||target.kind==='cart';
  const length=Math.hypot(target.x-player.x,target.z-player.z)||1;
  const dx=(target.x-player.x)/length,dz=(target.z-player.z)/length;
  const point={x:(player.x+target.x)/2,y:flying?target.y:player.floorY,z:(player.z+target.z)/2};
  // On foot, a student riding into Davy knocks him flat along their line.
  const riderX=target.x-(target.prevX??target.x),riderZ=target.z-(target.prevZ??target.z),riderMove=Math.hypot(riderX,riderZ);
  let outcome;
  if(flying)outcome='flyby';
  else if(mode==='walk'&&target.kind==='rider'&&riderMove>.005){
    traveler.knockdown(player,riderX/riderMove,riderZ/riderMove,Math.max(4,speed),rm,crashProbe);
    outcome='flattened';
  }else outcome=traveler.stumble(hit,player,speed,rm,crashProbe);
  const strength=Math.min(1,speed/(flying?24:14));
  const knocked=!vehicle&&(flying||speed>=2.7||target.kind==='rider');
  const kind=flying?'flight':vehicle?'car':target.kind==='rider'?'rider':knocked?'person':'bump';
  fx?.impact(point,{strength:Math.max(strength,knocked?.35:.2),kind,dx,dz,reducedMotion:rm,
    carry:knocked?target.carry:null,sparks:mode==='ride'||target.kind==='rider'||(vehicle&&speed>3)});
  if(knocked)fx?.daze(target);
  crashSound(knocked||vehicle?'thud':'crack',point,knocked?.42:.25);
  if(mode==='ride'||target.kind==='rider')crashSound('clatter',point,.3);
  if(vehicle&&target.kind!=='cart'&&speed>1.5)crashSound('horn',target,.22,{delay:.28});
  if(flying)crashSound('whoosh',point,.35);
  if(mode==='ride')get(rideType+'-pace').textContent='0';
  if(flying&&knocked){
    strikeCount=now<strikeUntil?strikeCount+1:1;strikeUntil=now+2500;
    announce(strikeCount>=3?'Strike! '+strikeCount+' down':strikeCount===2?'Double!':'Bowled over!');
  }else if(outcome==='wipeout'||outcome==='hood'||outcome==='pratfall'||outcome==='flattened'){
    student?.crash();announce(crashLine(outcome));
  }
}
// A student on a bike or scooter ran into Davy or someone else.
function riderCollision(event,now){
  const rm=reducedMotion.matches,point={x:event.x,y:event.y,z:event.z};
  fx?.impact(point,{strength:.55+event.speed/30,kind:'rider',dx:event.dx,dz:event.dz,reducedMotion:rm,
    carry:event.target?.carry??'papers',sparks:true});
  fx?.daze(event.rider);
  crashSound('thud',point,.4);crashSound('clatter',point,.3);
  if(event.type==='viewer'){
    if(flying||riding||player.fallSpeed!=null||story.showing)return;
    student?.crash();
    traveler.knockdown(player,event.dx,event.dz,event.speed,rm,crashProbe);
    announce(crashLine('flattened'));
  }else if(event.target)fx?.daze(event.target);
}
// Davy's own stunt beats: landing dust, a skidding ride, springing back up.
function crashEvent(event){
  if(event.type==='snatch'){
    fx?.impact(event,{strength:.55,kind:'takeover',word:'YOINK!',dx:event.dx,dz:event.dz,carry:'papers',sparks:true});
    crashSound('thud',event,.32);
    crashSound('whoosh',event,.25,{rate:1.25});
  }else if(event.type==='protest'){
    if (!story.showing && get('toast').hidden) {
      const lines=event.bike ? ['“I’ve got class in five minutes!”','“That was my good bike!”','“At least lock it up!”']
        : ['“Hey! I’m paying by the minute!”','“That’s still on my card!”','“My backpack has the charger!”'];
      announce(lines[Math.floor(Math.random()*lines.length)]);
    }
  }else if(event.type==='flop'){
    fx?.dust(event,.45,event.dx,event.dz);
    crashSound('boing',event,.24);
  }else if(event.type==='land'){
    fx?.dust(event,event.strength,event.dx,event.dz);
    fx?.kick(.25*event.strength);
    fx?.daze(traveler.daze);
    crashSound('thud',event,.45*event.strength+.1);
  }else if(event.type==='skid'){
    fx?.dust(event,.4,event.dx,event.dz);
  }else if(event.type==='spring'){
    crashSound('boing',event,.3);
  }
}
// Move the player with a sliding ride or a knock-back, without entering walls.
function applyCrashDrift(){
  const step=traveler.drift();
  if(!step||(!step.x&&!step.z))return;
  const x=player.x+step.x,z=player.z+step.z,y=campus.surfaceHeight(x,z,player.floorY);
  if(!campus.canStand(x,z,player.floorY)||!Number.isFinite(y)||Math.abs(y-player.floorY)>.36||parkedCarBlocks(scene,x,z,player.floorY))return;
  player.x=x;player.z=z;player.floorY=y;
}

let lastBackdropFrame=0;
let lastSurfaceCheck = -Infinity, audioSurface = 'paved', nearbyVoices = [];
const listenerForward = new THREE.Vector3(), listenerUp = new THREE.Vector3();
let campusTime = 0, crowdX = -Infinity, crowdZ = -Infinity;
function trafficSound(source,kind){audio.streetSound(source,kind,activityViewer);}
function frame(now) {
  if (!renderer) return;
  const realDt = Math.min((now - (lastFrame || now)) / 1000, 0.1);
  lastFrame = now;
  // A hit briefly freezes the world so the impact reads, then play resumes.
  const dt = fx ? fx.scaleTime(realDt) : realDt;
  const unobstructed = get('campus-loader').hidden && (!windowBlurred || !active) &&
    document.visibilityState==='visible' && !document.querySelector('dialog[open]');
  if (resolution) {
    if (!unobstructed || !active || story.showing) resolution.reset();
    else if (resolution.sample(realDt)) sizeSceneBuffer(sceneWidth, sceneHeight);
  }
  if (unobstructed&&(active||now-lastBackdropFrame>=100)) {
    const oldX = player.x, oldZ = player.z, oldY = player.altitude;
    const before={x:oldX,y:flying?flight.state.y:player.floorY,z:oldZ};
    if (delivery) animateDelivery(dt);
    if(active && !extras?.onBus && !delivery?.animating && !story.showing)updatePlayer(dt);
    else lastBackdropFrame=now;
    if(active && crossesDistrict(atQuarry,player.x,player.z)){
      crossDistrict();
      return;
    }
    campus.update?.(now / 1000);
    rideBoosts?.animate(now / 1000, reducedMotion.matches);
    if (active && !reducedMotion.matches) campusTime += dt;
    Object.assign(activityViewer,{x:player.x,z:player.z,y:flying?flight.state.y:player.floorY,
      floorY:flying?flight.state.y:player.floorY,heading:traveler.motion.yaw,yaw:player.yaw,
      speed:flying?flight.state.speed:traveler.motion.speed,travelMode:flying?'fly':riding?rideType:'walk'});
    activityViewer.stunned=traveler.recovering||extras?.onBus||story.showing;
    if (!reducedMotion.matches || Math.hypot(player.x-crowdX, player.z-crowdZ) > 12) {
      updateWalkers?.(campusTime, activityViewer);
      crowdX = player.x; crowdZ = player.z;
    }
    const people=updateWalkers?.targets()??[];
    const riderEvents=studentRiders?.update(active ? dt : 0,activityViewer,{people,reducedMotion:reducedMotion.matches});
    if(active&&riderEvents?.length)for(const event of riderEvents)riderCollision(event,now);
    traffic?.update(active&&(!reducedMotion.matches||extras?.onBus)?dt:0,activityViewer,people,trafficSound);
    extras?.update(active?dt:0,activityViewer,reducedMotion.matches);
    if(active&&!story.showing&&!extras?.onBus&&!delivery?.animating&&!traveler.recovering&&(flying||player.fallSpeed==null)){
      const groups=flying?[people,studentRiders?.targets()]
        :[people,studentRiders?.targets(),traffic?.targets(),riding?nearbyParkedCars(scene,player.x,player.z):null];
      const hit=encounters.update(dt,before,activityViewer,flying?flight.state.yaw:traveler.motion.yaw,groups,
        {reducedMotion:reducedMotion.matches,hold:flying?0:.85,reach:flying?2.9:1.35});
      if(hit){
        if(!flying&&!hit.glancing&&hit.fraction<1&&player.fallSpeed==null){
          const x=oldX+(player.x-oldX)*hit.fraction,z=oldZ+(player.z-oldZ)*hit.fraction;
          if(campus.canStand(x,z,player.floorY)){player.x=x;player.z=z;player.floorY=campus.surfaceHeight(x,z,player.floorY);}
        }
        playerCollision(hit,now);
      }
    }
    if(active)traveler.updateTakeover(dt,reducedMotion.matches);
    if(active)for(const event of traveler.events.splice(0))crashEvent(event);
    fx?.update(realDt);
    story.update(realDt);
    updateStoryHost(now/1000);
    // A recipient who stayed behind goes back to their day once Davy is well away.
    if(challengeMarker?.lingering)challengeMarker.dropFar(player.x,player.z,45);
    if (challengeRunning && !story.showing) updateChallenge(now, dt);
    challengeBoard.animate();
    if(active){
      const enabled=!story.showing&&!delivery?.animating&&!extras?.onBus;
      styleRun.update(dt,before,activityViewer,{enabled,reducedMotion:reducedMotion.matches});
      student.update(dt,activityViewer,before,enabled,reducedMotion.matches);
      hideaways?.update(player);
      if (challengeRunning && enabled && now-lastBookmark>3000) rememberJourney();
    }
    if (active) updateGuidance(now, realDt);
    if (delivery) challengeMarker.updateHandoff(delivery.time);
    renderFrame(dt);
    if (active) {
      const moved = Math.hypot(player.x-oldX, player.z-oldZ, flying ? player.altitude-oldY : 0);
      const speed = dt > 0 ? moved / dt : 0;
      guideRail.update(now, speed);
      if (soundOn && audioReady) {
        // Surface queries also inspect bridges and stair treads. Sample only
        // while travelling, at a slower cadence than rendering or physics.
        if (now-lastSurfaceCheck >= 180) {
          if (!flying && speed > .05) audioSurface = campus.bikeSurface(player.x,player.z,player.floorY);
          nearbyVoices = updateWalkers?.voicesNear(player.x, player.z);
          lastSurfaceCheck = now;
        }
        camera.getWorldDirection(listenerForward);
        listenerUp.setFromMatrixColumn(camera.matrixWorld, 1);
        audio.update(dt, {
          x: player.x, z: player.z, y: flying ? flight.state.y : player.floorY,
          yaw: Math.atan2(-listenerForward.x, -listenerForward.z), forward: listenerForward, up: listenerUp,
          speed:extras?.onBus?0:speed, travelMode: flying ? 'fly' : riding ? rideType : 'walk', surface: audioSurface,
          motorPower: traveler.motion.motorPower,
          active, airborne: flying || player.fallSpeed != null, time: now / 1000, altitudeAboveGround: player.altitude,
          insideGym: !flying && campus.inHperGym?.(player.x,player.z),
          insideLobby: !flying && campus.inRobinsonLobby?.(player.x,player.z),
          voices: nearbyVoices, birdPerches: campus.birdPerches,
        });
        if (soundDirections) showSoundCue(audio.cue());
      }
    }
    if (active && now - lastMap > 80) {
      const position = [player.x.toFixed(1), player.z.toFixed(1), player.yaw.toFixed(2), Math.round(flying?flight.state.y:player.floorY)].join('/');
      if (position !== lastPosition) {
        lastPosition = position;
        refreshHud();
        refreshMaps();
      } else if (!flying) refreshInteraction();
      lastMap = now;
    }
  }
  requestAnimationFrame(frame);
}

function walkClear(x,z) {
  return campus.canStand(x,z,walking.contactY) && (!parkedCarBlocks(scene,x,z,player.floorY) ||
    parkedCarBlocks(scene,player.x,player.z,player.floorY));
}

function walkStep(x, z, slide = false) {
  if(hideaways?.inside)return hideaways.canStand(x,z,player.floorY) && walking.step(hideaways,x,z);
  if (!walkClear(x,z)) {
    const along=slide && wallSlide(x,z,x-player.x,z-player.z,walkClear);
    return along ? walkStep(player.x+along.dx,player.z+along.dz) : false;
  }
  return walking.step(campus,x,z);
}

function updatePlayer(dt) {
  orbitHold = Math.max(0, orbitHold - dt);
  updateCenter(dt);
  // Arrival views can aim up at a building. Without free look, ease back to
  // the follow angle once Davy is under way so the camera does not stay low.
  if (!cameraPrefs.freeLook && !flying && !centering &&
      (traveler.motion.moving || Math.abs(traveler.motion.speed) > .2))
    player.pitch += (restPitch - player.pitch) * -Math.expm1(-2.4 * dt);
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const forward = THREE.MathUtils.clamp(Number(up) - Number(down) - stick.z,-1,1);
  const steer = THREE.MathUtils.clamp(Number(right) - Number(left) + stick.x,-1,1);
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
  if (flying) {
    const lift = THREE.MathUtils.clamp(Number(keys.has('Space'))-Number(keys.has('KeyQ'))+flightLift,-1,1);
    const strike = flight.update(player,dt,{throttle:forward,turn:steer,lift,boost:run || stick.z<-.88});
    if (strike) { crashFromFlight(strike); return; }
    const mph = String(Math.round(flight.state.speed*2.23694));
    if (get('fly-pace').textContent!==mph) get('fly-pace').textContent=mph;
    if (shouldFollow(steer, forward) && !flight.state.hover) {
      player.yaw += angleDifference(player.yaw,flight.state.yaw)*-Math.expm1(-5*dt);
      const chasePitch = -.24 + flight.state.pitch*.66;
      player.pitch += (chasePitch-player.pitch)*-Math.expm1(-3*dt);
    }
    return;
  }
  if (riding) {
    const throttle = traveler.recovering ? 0 : forward;
    const brake = Number(keys.has('Space') || styleRun?.braking || traveler.recovering);
    const ride = rideType==='scooter' ? traveler.scoot : traveler.ride;
    const oldX=player.x, oldZ=player.z;
    const turn = ride(player,dt,throttle,steer,run || stick.z < -.88,brake);
    if (traveler.recovering) applyCrashDrift();
    if(rideBoosts && !brake && throttle>=0 && traveler.motion.speed>1 && player.fallSpeed==null){
      const pad=rideBoosts.crossing(oldX,oldZ,player.x,player.z,player.floorY);
      if(pad){
        traveler.boost(rideType);
        styleRun?.boost(pad);
        if (audioReady && soundOn) audio.rideBoost(rideType);

      }
    }
    get('view-controls').classList.toggle('ride-boosted',traveler.motion.boostTime>0);
    if (shouldFollow(steer, throttle)) {
      // Track normal steering immediately, but ease through a sudden wall deflection.
      player.yaw += THREE.MathUtils.clamp(turn,-2*dt,2*dt);
      player.yaw += angleDifference(player.yaw,traveler.motion.yaw) * -Math.expm1(-5*dt);
    }
    const mph = String(Math.round(Math.abs(traveler.motion.speed)*2.23694));
    const pace = get(rideType+'-pace');
    if (pace.textContent !== mph) pace.textContent = mph;
    return;
  }
  if (traveler.recovering && player.fallSpeed == null) {
    applyCrashDrift();
    traveler.walk(0,0,dt);
    return;
  }
  const turn = -steer * dt * 1.85;
  traveler.motion.yaw += turn;
  if (!centering && (!cameraPrefs.freeLook || followHeading)) {
    player.yaw += turn;
    player.yaw += angleDifference(player.yaw,traveler.motion.yaw) * -Math.expm1(-8*dt);
  }
  // Keep the inner stick for lining up doors and pickups. A full push
  // must outrun the exams even on devices with no Shift key.
  const sprint = run ? 1 : THREE.MathUtils.smoothstep(-stick.z, .65, .92);
  const speed = forward < 0 ? 1.45 : THREE.MathUtils.lerp(1.9, 5.6, sprint);
  const midYaw = traveler.motion.yaw - turn * .5;
  const vx = -Math.sin(midYaw) * forward * speed;
  const vz = -Math.cos(midYaw) * forward * speed;
  const oldX = player.x, oldZ = player.z;
  walking.move(hideaways?.inside ? hideaways : campus,dt,vx,vz,walkStep);
  traveler.walk(player.x-oldX, player.z-oldZ, dt);
  if (player.fallSpeed != null) traveler.motion.moving = false;
}

function start(focus = true) {
  if (!renderer) return;
  active = true;
  guideRail.start();
  syncSoundPause();
  intro.hidden = true;
  updateResume();
  get('quarry-race').hidden=!district||Boolean(trailDestination);
  get('view-controls').hidden = false;
  joystick.hidden = !touchQuery.matches;
  refreshHud();
  if (focus) {
    renderFrame();
    canvas.focus({ preventScroll: true });
  }
}

function parkingPose() {
  return {x:player.x,z:player.z,floorY:player.floorY,yaw:traveler.motion.yaw};
}
function nearbyRide(kind) {
  const swap=riding && challengeRunning && challengeGame.target?.heist;
  if (!active || flying || (riding && !swap) || player.fallSpeed != null) return null;
  const pose = parkingPose();
  function closest(type,exclude) {
    const parked = sharedRides?.nearest(pose,type,undefined,exclude);
    const occupied = studentRiders?.nearby(pose,type,exclude,swap);
    if (!parked) return occupied;
    if (!occupied) return parked;
    const distance = ride => Math.hypot(ride.x-player.x,ride.z-player.z);
    return distance(occupied) < distance(parked) ? occupied : parked;
  }
  // Don't make the last scooter you dropped mask a fresh one in the same rack.
  if (challengeRunning && challengeGame.target?.heist && kind!=='bike') {
    const fresh=closest('scooter',challengeGame.active.taken);
    if(fresh || swap)return fresh;
  }
  return closest(kind);
}
function findRide(kind) {
  const heist = challengeRunning && challengeGame.target?.heist;
  const ride = sharedRides?.nearest(parkingPose(),heist?'scooter':kind,Infinity,
    heist?challengeGame.active.taken:undefined);
  if (!ride) { announce('No parked rides in this area'); return; }
  const name = ride.kind === 'scooter' ? 'Scooter' : 'Bike';
  locateOnMap(ride.x,ride.z,name,true);
}
function parkBeforeTravel() {
  extras?.leave();
  hideaways?.leave();
  if (!riding) return;
  if (player.fallSpeed != null || !sharedRides.park(parkingPose())) sharedRides.releaseHeld();
  riding = false;
}
function flightProgress() {
  return challengeGame.completedCount + '/' + flightChallengeGoal;
}
function showFlightProgress() {
  if (!district) openChallenges();
  else announce('Complete three different challenges on the UT campus to unlock flight (' + flightProgress() + ')');
}

function landingSpot() {
  const cars=traffic?.targets() ?? [];
  const blocked=(x,z,y)=>crossesDistrict(atQuarry,x,z) || parkedCarBlocks(scene,x,z,y) ||
    cars.some(car=>Math.abs(y-car.y)<2 && Math.hypot(car.x-x,car.z-z)<(car.halfLength??2.4)+.35);
  return findLanding(campus,player,flight.state,blocked) ??
    rescueSpot(campus,player,atQuarry,blocked);
}

function setTravelMode(mode, {heldId, target} = {}) {
  const swap=riding && mode==='scooter' && target && challengeRunning && challengeGame.target?.heist &&
    target.kind==='scooter' && !challengeGame.active.taken?.includes(target.id);
  if (!renderer || (mode === travelMode() && !swap) || story.showing || delivery?.animating || traveler.recovering) return;
  if (extras?.onBus) { announce('Exit the shuttle first'); return; }
  if (hideaways?.inside && mode!=='walk') { announce('Step outside first');return; }
  if (challengeRunning && challengeGame.arcade && challengeGame.active.step && mode!=='walk' &&
    (mode==='fly' || challengeGame.active.id==='storm-field')) {
    announce(mode==='fly'?'End the race in Challenges before flying.':'Stay on foot for Storm the Field.');
    return;
  }
  if (mode === 'fly' && !challengeGame.flightUnlocked) { showFlightProgress(); return; }
  let pickup,takeoffPose;
  if (mode === 'bike' || mode === 'scooter') {
    const carried = sharedRides?.held;
    if (!(heldId && carried?.id === heldId && carried.kind === mode)) {
      if ((riding && !swap) || flying) { announce('Get back on foot to pick up another ride'); return; }
      if (!active || player.fallSpeed != null) return;
      const pose = parkingPose();
      const heist = challengeRunning && challengeGame.target?.heist && mode==='scooter';
      const ride = target ?? (heist ? nearbyRide(mode) : sharedRides.nearest(pose,mode));
      if (ride && ride.kind === mode) {
        pickup = ride.occupied ? studentRiders?.take(ride.id,pose,swap) : sharedRides.mount(ride.id,pose,swap);
      }
      if (!pickup) {
        announce(swap ? 'Move closer to a fresh scooter with space to park' : ride?.occupied ? 'That rider is out of reach' : 'Walk up to a parked ' + mode + ' to ride it');
        refreshInteraction();
        return;
      }
      extras?.leave();
      if(heist)challengeGame.active.stolenId=pickup.occupied ? pickup.id : null;
      if(swap && !pickup.occupied){
        // Keep facing down the route on a rolling swap, even if the parked
        // scooter was pointed at a wall. A stolen ride uses the rider's pose.
        pickup={...pickup,yaw:pose.yaw,speed:THREE.MathUtils.clamp(traveler.motion.speed,0,8)};
      }
      if(pickup.occupied){
        extras?.theft(pickup);
        if(pickup.takeover && !reducedMotion.matches)takeoffPose=pose;
      }
      Object.assign(player,{x:pickup.x,z:pickup.z,floorY:pickup.y,yaw:pickup.yaw});
      eyeFloor = pickup.y;
      traveler.motion.yaw = pickup.yaw;
      mapLookup = null;
      get('map-lookup').hidden = true;
    }
  } else if (riding && (player.fallSpeed != null || !sharedRides.park(parkingPose()))) {
    announce('Find level ground to park your ' + rideType);
    return;
  }
  followHeading = true;
  centering = null;
  throttleHeld = false;
  orbitHold = 0;
  let message = '';
  encounters.reset();
  let carriedSpeed = pickup?.speed ?? 0, heading = traveler.motion.yaw;
  if (player.fallSpeed != null) {
    if (riding) {
      carriedSpeed = traveler.motion.speed;
      walking.vx = -Math.sin(heading)*carriedSpeed;
      walking.vz = -Math.cos(heading)*carriedSpeed;
    } else {
      const speed = Math.hypot(walking.vx,walking.vz);
      const backing = walking.vx*Math.sin(heading)+walking.vz*Math.cos(heading)>0;
      carriedSpeed = backing ? -speed : speed;
      if (speed > .001) heading = Math.atan2(-walking.vx,-walking.vz) + (backing ? Math.PI : 0);
    }
  }
  if (flying && mode !== 'fly') {
    const spot = landingSpot();
    if (!spot) { announce('No clear landing here. Try a little farther ahead.'); return; }
    Object.assign(player,{x:spot.x,z:spot.z,floorY:spot.floorY});
    eyeFloor = player.floorY;
    player.yaw = flight.state.yaw;
    player.pitch = .02;
    resetTraveler();
  }
  if (mode === 'fly') {
    extras?.leave();
    if(guided)stopGuidedWalk();
    const speed = Math.max(0,traveler.motion.speed);
    flight.launch(player,{speed,yaw:traveler.motion.yaw});
    player.fallSpeed = null;
    player.pitch = -.24;
    orbitHold = 0;
    message = touchQuery.matches ? 'Steer with your thumb · Push fully forward to boost' : '← → to bank · Space to climb · Q to dive';
  }
  if ((guideTips.active==='walk' && mode!=='walk') || (guideTips.active==='fly' && mode!=='fly')) guideTips.stop();
  flying = mode === 'fly';
  riding = mode === 'bike' || mode === 'scooter';
  if (riding) rideType = mode;
  if (!flying) player.altitude = 0;
  if (riding) {
    traveler.reset(player.fallSpeed == null ? traveler.motion.yaw : heading);
    traveler.motion.speed = carriedSpeed;
    if(takeoffPose)traveler.beginTakeover(takeoffPose,pickup);
    if (mode==='scooter') message = touchQuery.matches ? 'Push up to accelerate · Hold Brake to stop' : '↑ to accelerate · ← → to steer · ↓ to brake';
    else message = touchQuery.matches ? 'Push up to pedal · All the way to sprint' : '↑ to pedal · ← → to steer · ↓ to brake';
    if(challengeRunning && challengeGame.target?.heist)message='';
    else if (pickup?.occupied) message = takeoffPose ? '' : (mode==='scooter' ? 'Scooter taken' : 'Bike taken');
  } else {
    if (mode==='walk' && traveler.motion.onTop) walking.onTop = true;
    traveler.stop();
  }
  followCamera.reset();
  updateMode();
  refreshHud(); refreshMaps(); renderFrame();
  if (message) announce(message);
}

function sprintingToField(){
  return challengeRunning && challengeGame.active?.id==='storm-field' && challengeGame.active.step>0;
}
function updateTravelAction(){
  const button=get('walk-button'), sprint=sprintingToField();
  const label=flying?'Land':riding?'Get off':sprint?'How to sprint':'Find a ride';
  if(button.textContent===label && button.title)return;
  button.textContent=label;
  button.title=flying?'Land here':riding?'Park this ride here':sprint?'Show sprint controls':'Locate the nearest parked bike or scooter';
}
function updateMode() {
  styleRun?.release();
  if (riding || flying) walking.reset();
  get('view-controls').classList.remove('ride-boosted');
  clearFlightLift();
  get('view-controls').dataset.mode = travelMode();
  updateTravelAction();
  for (const mode of ['bike','scooter']) {
    const mounted = riding && mode===rideType;
    get(mode+'-button').hidden = !mounted;
    get(mode+'-speed').hidden = !mounted;
    get(mode+'-pace').textContent = '0';
  }
  get('fly-button').setAttribute('aria-pressed', String(flying));
  updateFlightReward();
  get('fly-speed').hidden = !flying;
  get('fly-pace').textContent = flying ? String(Math.round(flight.state.speed*2.23694)) : '0';
  const scooting = riding && rideType==='scooter';
  joystick.setAttribute('aria-label', flying ? 'Fly and steer with the stick' : riding ? 'Ride and steer with the stick' : 'Walk and turn with the stick');
  get('pace-hint-key').textContent = scooting ? 'Space' : '⇧';
  get('travel-hint').textContent = scooting ? 'Ride & steer' : riding ? 'Pedal & steer' : flying ? 'Fly & steer' : 'Walk & turn';
  get('shift-hint').textContent = scooting ? 'Brake' : riding ? 'Sprint' : flying ? 'Boost' : 'Run';
  get('action-hint-key').textContent = flying ? 'R' : 'E';
  get('action-hint').textContent = flying ? 'Roll' : riding ? 'Hop off' : 'Interact';
  get('flight-hint').hidden = !flying;
  refreshLookHints();
  get('altitude-controls').hidden = !flying || !touchQuery.matches;
}

function updateFlightReward() {
  const earned = challengeGame.flightUnlocked;
  get('flight-lock').toggleAttribute('hidden',earned);
  get('fly-label').textContent = earned ? (flying ? 'Flying' : 'Fly') : 'Flight · ' + flightProgress();
  get('fly-button').title = earned ? 'Take off or land (F)' : 'Complete three different challenges to unlock flight';
  get('fly-button').setAttribute('aria-label',earned ? (flying ? 'Land' : 'Fly') : 'Flight locked. ' + flightProgress() + ' different challenges completed');
  get('map-stadium-flight').hidden = !campus || !earned;
}

function flyOverDestination(){
  if(!campus)return;
  if(!challengeGame.flightUnlocked){ showFlightProgress();return; }
  pauseChallenge();
  parkBeforeTravel();
  stopGuidedWalk();
  if(mapDialog.open)mapDialog.close();
  start(false);
  // From the river side, the south videoboard frames the two towers and the Hill.
  const portrait=camera.aspect<1,scale=portrait?1.50:1.0;
  const n=-183*scale,e=-74*scale,aimEast=portrait?0:17;
  const {x,z,eye,lookX,lookZ,lookY}=district ? district.overlook(portrait) : {
    x:451.205-.593684625*n+.804697811*e,z:-109.995-.804697811*n-.593684625*e,eye:22+141*scale,
    lookX:451.205+.804697811*aimEast,lookZ:-109.995-.593684625*aimEast,lookY:37};
  const ground=campus.groundHeight(x,z);
  flying=true;riding=false;selected=district ? landmarks[0].id : 'neyland';
  player.fallSpeed=null;
  Object.assign(player,{x,z,yaw:Math.atan2(x-lookX,z-lookZ),pitch:Math.atan2(lookY-eye,Math.hypot(x-lookX,z-lookZ)),floorY:ground,altitude:eye-1.72-ground});
  traveler.reset(player.yaw);
  flight.launch(player,{y:eye-1.72,yaw:player.yaw,speed:0,hover:true});
  orbitHold=0;centering=null;followHeading=true;throttleHeld=false;followCamera.reset();
  eyeFloor=ground;updateMode();refreshHud();refreshMaps();renderFrame();canvas.focus({preventScroll:true});
}

function jumpTo(id) {
  const target = landmarks.find((item) => item.id === id);
  if (!target) return;
  if (challengeRunning) {
    selected = id;
    locateOnMap(target.x,target.z,target.title);
    return;
  }
  pauseChallenge();
  stopGuidedWalk();
  if (mapDialog.open) mapDialog.close();
  selected = id;
  if (!renderer) {
    openGuide(id);
    return;
  }
  parkBeforeTravel();
  start(false);
  flying = riding = false;
  updateMode();
  Object.assign(player, {
    x: target.viewX,
    z: target.viewZ,
    altitude: 0,
    floorY: campus.surfaceHeight(target.viewX, target.viewZ, target.viewY),
    yaw: Math.atan2(target.viewX - (target.lookX ?? target.x), target.viewZ - (target.lookZ ?? target.z)),
    pitch: target.pitch ?? 0.06,
  });
  eyeFloor = player.floorY;
  resetTraveler();
  refreshHud();
  refreshMaps();
  renderFrame();
  canvas.focus({ preventScroll: true });
}

function announce(message, spoken = false) {
  const toast = get('toast');
  toast.classList.toggle('spoken', spoken);
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  // Long lines (a prankster's taunt) stay up long enough to read.
  toastTimer = setTimeout(() => { toast.hidden = true; }, Math.max(2600, message.length * 55));
}

function markVisited(id) {
  if (!visited.has(id)) {
    visited.add(id);
    try { localStorage.setItem(progressKey, JSON.stringify([...visited])); } catch { /* Keep progress for this visit. */ }
  }
}

function openGuide(id, freshPhoto = false) {
  const print = get('fresh-postcard');
  print.hidden = !freshPhoto;
  if (!freshPhoto) print.replaceChildren();
  const content = guides[id];
  if (!content) return;
  markVisited(id);
  get('guide-area').textContent = content.area;
  get('guide-heading').textContent = content.title;
  get('guide-description').textContent = content.description;
  get('guide-fact').textContent = content.fact;
  const source = get('guide-source');
  source.href = content.source;
  source.textContent = content.sourceLabel;
  showPanel(guideDialog);
  refreshHud();
  refreshMaps();
  if (visited.size === landmarks.length) get('guide-area').textContent += ' · Tour complete';
}

function createStop(landmark, index, parent) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'stop';
  const number = document.createElement('span');
  number.className = 'stop-number';
  number.textContent = String(index + 1).padStart(2, '0');
  number.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'stop-name';
  label.textContent = landmark.title;
  const status = document.createElement('span');
  status.className = 'stop-indicator';
  status.setAttribute('aria-hidden', 'true');
  button.append(number, label, status);
  button.title = (renderer ? 'Go to ' : 'Read about ') + landmark.title;
  button.addEventListener('click', () => jumpTo(landmark.id));
  parent.append(button);
  return { button, number, status };
}

function populateStops() {
  landmarks.forEach((landmark, index) => {
    buttons.set(landmark.id, [
      createStop(landmark, index, get('landmark-list')),
      createStop(landmark, index, get('map-list')),
    ]);
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'map-marker';
    marker.textContent = String(index + 1);
    marker.title = landmark.title;
    marker.setAttribute('aria-label', (renderer ? 'Go to ' : 'Read about ') + landmark.title);
    marker.addEventListener('click', () => jumpTo(landmark.id));
    get('map-markers').append(marker);
    mapMarkers.set(landmark.id, marker);
  });
}

function refreshHud() {
  if (guided) updateGuidedWalk();
  if(trailDestination)updateRegionalRoute();
  let shortest = Infinity;
  nearest = null;
  for (const stop of landmarks) {
    let distance = Math.hypot(player.x - stop.viewX, player.z - stop.viewZ);
    for (const [x, z] of stop.inspectAt ?? []) {
      distance = Math.min(distance, Math.hypot(player.x - x, player.z - z));
    }
    if (distance < shortest) {
      shortest = distance;
      nearest = stop;
    }
  }
  if (active && shortest < 14 && !flying) selected = nearest.id;
  const nearby = shortest < 36 ? guides[nearest.id].area : district ? district.placeAt(player.x,player.z) :
    closestDirectoryEntry(player.x, player.z)?.name ?? 'UT Knoxville';
  let place = nearby;
  if(!district && (player.x>1098 || player.z>798 || (trailDestination&&player.x>740))){
    const leg=trailPosition(player.x,player.z);place=leg.distance<30?leg.name:'South Knoxville';
  }
  const gallery=!flying && campus?.breezewayAt?.(player.x,player.z,player.floorY);
  if (gallery) place = gallery.name+' · Breezeway · Floor '+gallery.floor;
  else if (flying) place = 'Above ' + place;
  else if (campus?.inRobinsonLobby?.(player.x,player.z)) place = 'Robinson Hall · Front desk';
  else if (campus?.inHperGym?.(player.x,player.z)) place = 'HPER badminton gym';
  const floor = flying ? flight.state.y : player.floorY;
  get('place-name').textContent=hideaways?.inside ? hideaways.name : place;
  get('elevation-label').hidden=!Number.isFinite(floor);
  get('elevation-value').textContent=Number.isFinite(floor)?Math.round((floor+(district?.datum ?? terrainDatumM))*3.28084)+' ft elev.':'';
  nearbyLandmark = shortest < 14 ? nearest : null;
  updateTravelAction();
  refreshInteraction();
  const completion = visited.size + ' / ' + landmarks.length;
  const compactCount = get('compact-count'), compactText = visited.size + '/' + landmarks.length;
  if (compactCount.textContent !== compactText) compactCount.textContent = compactText;
  const count = get('progress-count');
  if (count.textContent !== completion) {
    count.textContent = completion;
  }
  const mapProgress=get('map-progress');
  if (mapProgress.textContent!==completion+' explored') mapProgress.textContent=completion+' explored';
  const progress = get('guide-progress');
  progress.setAttribute('aria-valuemax', String(landmarks.length));
  progress.setAttribute('aria-valuenow', String(visited.size));
  progress.style.setProperty('--progress', visited.size / landmarks.length * 100 + '%');
  for (const [id, stops] of buttons) {
    for (const { button, status } of stops) {
      button.classList.toggle('selected', id === selected);
      button.classList.toggle('visited', visited.has(id));
      status.textContent = visited.has(id) ? '✓' : id === selected ? '•' : '';
      const action = challengeRunning ? 'Locate on map: ' : renderer ? 'Go to ' : 'Read about ';
      button.title = action + guides[id].title;
      button.setAttribute('aria-label', button.title + (visited.has(id) ? ', explored' : ''));
    }
  }
}

let mapLookup;
function canInteract() {
  return !flying && !traveler.recovering && player.fallSpeed == null && !story.showing && !delivery?.animating;
}
function onFoot() {
  return active && !riding && !flying && !story.showing && !extras?.onBus && !delivery?.animating;
}
function refreshInteraction() {
  const showJump = onFoot();
  jumpButton.hidden = !showJump || !touchQuery.matches;
  get('jump-hint').hidden = !showJump;
  let action = '', exchange;
  promptedRide = null;
  if (active && canInteract()) {
    exchange = nearbyExchange();
    const postcard = nearbyPostcard();
    const arcade=challengeRunning && challengeGame.arcade;
    const extraAction = (!arcade || extras?.onBus || extras?.playing) && !riding && !hideaways?.inside && extras?.prompt();
    const secret = (!arcade || hideaways?.inside) && !riding && hideaways?.prompt();
    if (extras?.onBus || extras?.playing) action = extraAction;
    else if (hideaways?.inside) action = secret;
    else if (exchange) action = exchange;
    else if (postcard) action = 'Stamp postcard · ' + guides[postcard].title;
    // Heist swaps are the one exception to E always dismounting a rider.
    else if (riding) {
      if(challengeRunning && challengeGame.target?.heist){
        promptedRide=nearbyRide('scooter');
        if(promptedRide)action=promptedRide.occupied?'to steal scooter · +6s':'to swap scooter';
      }
    }
    else {
      // Timed pickups share space with campus activities (notably Pepper
      // beside the Hodges bike). Never offer an activity over a race ride.
      const target = challengeRunning && challengeGame.target;
      const prioritizeRide = challengeRunning && (challengeGame.prioritizeRide ||
        (arcade && !challengeGame.active.step && !challengeGame.active.readyOrigin));
      if (prioritizeRide) promptedRide = nearbyRide();
      if (!promptedRide && !arcade) {
        if (extraAction || secret) action = extraAction || secret;
        else if (campus?.nearDeskSign?.(player.x,player.z)) action = 'Read desk sign';
        else if (!prioritizeRide) promptedRide = nearbyRide();
      }
      if (promptedRide) {
        action = (promptedRide.occupied ? 'to steal ' : 'to ride ') + promptedRide.kind;
        if (target?.heist && challengeGame.active.taken?.includes(promptedRide.id)) {
          action += ' · already counted';
        } else if(target?.heist && promptedRide.occupied && promptedRide.kind==='scooter'){
          action+=' · +6s';
        }
      } else if (!arcade && !action && nearbyLandmark) action = 'Inspect ' + nearbyLandmark.title;
    }
  }
  if(riding){
    const hint=get('action-hint'), label=promptedRide ? (promptedRide.occupied?'Steal':'Swap') : 'Hop off';
    if(hint.textContent!==label)hint.textContent=label;
  }
  inspectButton.toggleAttribute('hidden', !action);
  inspectButton.classList.toggle('errand-action', Boolean(exchange));
  inspectButton.classList.toggle('ride-action', Boolean(promptedRide));
  const prefix = get('ride-action-prefix');
  prefix.toggleAttribute('hidden', !promptedRide);
  const input = touchQuery.matches ? 'Tap' : 'Press';
  if (prefix.textContent !== input) prefix.textContent = input;
  if (inspectButton.lastElementChild.textContent !== action) inspectButton.lastElementChild.textContent = action;
}
function locateOnMap(x,z,title,showDistance=false) {
  mapLookup = {x,z,title,showDistance};
  Object.assign(fullMapView, {cx:x,cz:z,zoom:Math.max(3,fullMapView.zoom)});
  showPanel(mapDialog);
}

function syncChallengeTravel() {
  get('map-travel-actions').hidden = challengeRunning;
  if (!district) {
    get('district-travel').querySelector('span').textContent = challengeRunning ? 'Pause challenge and visit' : 'Go there now';
    get('map-regional-route').querySelector('span').textContent = challengeRunning ? 'Pause and start at Henley Bridge' : 'Start at Henley Bridge';
  }
  get('home-button').hidden = challengeRunning;
  get('map-instructions-text').textContent = challengeRunning
    ? 'The flag marks your objective. Select a building or landmark to locate it on the map.'
    : 'Choose a landmark to jump to its viewpoint.';
  get('map-list').setAttribute('aria-label',challengeRunning ? 'Locate a landmark' : 'Fast travel destinations');
  get('map-lookup').hidden = true;
  mapLookup = null;
}

function refreshMaps() {
  const objective = challengeRunning ? challengeBoard.chasePickup ?? challengeGame.objective : null;
  const route=objective ? challengeBoard.mapRoute : (trailDestination ? regionalArrows : guided?.points);
  const regional=!district&&Boolean(trailDestination || player.x>1100 || player.z>800 ||
    (objective && challengeGame.active.id==='late-for-class' && challengeGame.active.step===0));
  if(regional!==Boolean(fullMapView.regional)){
    fullMapView.regional=regional;
    Object.assign(fullMapView,regional?{cx:230,cz:1050,zoom:1}:district?.mapCenter??{cx:25,cz:75,zoom:1});
  }
  sharedRides?.setFocus?.(player.x,player.z);
  const parkedRides = sharedRides?.parked();
  drawMap(miniCanvas, landmarks, player, visited, selected, { district:district?.map, flying, regional, route, objective, parkedRides });
  if (!mapDialog.open) return;
  const positions=drawMap(mapCanvas, landmarks, player, visited, selected, { ...fullMapView, aerial: mapAerial, route, objective, parkedRides });
  if (!positions) return;
  if (mapLookup) {
    const {x,y} = mapPoint(mapCanvas,landmarks,mapLookup.x,mapLookup.z,fullMapView);
    const pin = get('map-lookup');
    pin.hidden = false;
    pin.textContent = mapLookup.title;
    if (mapLookup.showDistance) {
      const dx=mapLookup.x-player.x, dz=mapLookup.z-player.z;
      const bearing = Math.atan2(dx,-dz);
      const direction = ['N','NE','E','SE','S','SW','W','NW'][(Math.round(bearing/(Math.PI/4))+8)%8];
      pin.textContent += ' · ' + Math.round(Math.hypot(dx,dz)) + ' m ' + direction + ' of you';
    }
    pin.style.left = x + 'px';
    pin.style.top = y + 'px';
  }
  for (const [i,stop] of landmarks.entries()) {
    const button = mapMarkers.get(stop.id);
    if (!button) continue;
    const { x, y, hidden } = positions[i];
    button.hidden = hidden;
    button.style.left = x + 'px';
    button.style.top = y + 'px';
    button.classList.toggle('selected', selected === stop.id);
    button.setAttribute('aria-label',(challengeRunning ? 'Locate on map: ' : renderer ? 'Go to ' : 'Read about ') + stop.title);
  }
}

function openChallenges(result, arcade = false) {
  challengeBoard.prepare(result ?? delivery?.event,arcade);
  showPanel(challengeBoard.dialog);
}

// Only a real start in this session earns a return trip. A new selection
// always uses the player's current position, including a brand-new race.
let raceStart;
function retryChallenge(challenge) {
  const origin=raceStart?.id===challenge.id ? raceStart.pose : null;
  playChallenge(challenge,true,false,origin);
}
function playChallenge(challenge, restart = false, restored = false, retryPose = null) {
  if (!campus || district || !challenge) return;
  const resume = !restart && challengeGame.active?.id === challenge.id;
  challengeBoard.dialog.close();
  if (resume && challengeRunning) {
    canvas.focus({preventScroll:true});
    return;
  }
  hideaways?.leave();
  story.cancel();
  if(guideTips.active==='walk')guideTips.stop();
  extras?.leave();
  dismissDelivery();
  if (!resume) {
    if(challengeRunning)rememberJourney();
    if(restart)clearBookmark(challengeStorage,challenge.id);
    raceStart=null;
    challengeBoard.track(null);
    challengeGame.start(challenge.id, !restart);
    if(retryPose && restorePose(retryPose)){
      raceStart={id:challenge.id,pose:retryPose};
    }
    const first=challenge.steps[0];
    if(challenge.sidequest && !first.heist && !flying && (!challenge.foot || !riding) &&
      Math.hypot(player.x-first.x,player.z-first.z)<=first.radius+.01){
      challengeGame.active.readyOrigin={x:player.x,z:player.z};
    }
    if(challenge.id==='scooter-heist') {
      challengeGame.active.held=riding && rideType==='scooter'?sharedRides.held?.id:null;
    }
  }
  // A delivery is always resumed where it was paused, even if free roam
  // has taken the player across campus in the meantime.
  const inProgress = challengeGame.active.step > 0 || challengeGame.target?.resuming;
  if (!restored && !restart && (resume || inProgress)) {
    const saved=readBookmark(challengeStorage,challengeGame.active);
    if(!restorePose(saved) && inProgress)challengeGame.active.assisted=true;
  }
  stopGuidedWalk();
  challengeRunning = true;
  syncChallengeTravel();
  lastChallengeTick = undefined;
  start(false);
  challengeBoard.track(player,travelMode());
  drawChallengeMarker(performance.now());
  rememberJourney();
  refreshMaps();
  renderFrame();
  canvas.focus({preventScroll:true});
}

function pauseChallenge() {
  story.cancel();
  if(guideTips.active==='walk')guideTips.stop();
  dismissDelivery();
  if (!challengeRunning) return;
  rememberJourney();
  challengeRunning = false;
  syncChallengeTravel();
  challengeGame.interrupt();
  updateResume();
  markerTarget = null;
  challengeMarker.update(null);
  challengeBoard.track(null);
  lastChallengeTick = undefined;
}

function drawChallengeMarker(now) {
  const target = challengeGame.objective;
  if (target !== markerTarget) {
    markerTarget = target;
    markerY = target && (target.y ?? campus.surfaceHeight(target.x, target.z));
  } else if (target?.chase || target?.heist) markerY = campus.surfaceHeight(target.x, target.z, markerY);
  challengeMarker.update(target, markerY, now / 1000, reducedMotion.matches, player);
}

function dismissDelivery() {
  if (!delivery) return;
  delivery = null;
  markerTarget = null;
  challengeMarker.update(null);
  challengeBoard.dismissReceipt();
}
function animateDelivery(dt) {
  if (!delivery.animating) {
    if (Math.hypot(player.x - delivery.target.x, player.z - delivery.target.z) > 14) dismissDelivery();
    return;
  }
  delivery.time += dt;
  const receiver = challengeMarker.recipientPosition;
  if (receiver && !reducedMotion.matches) {
    const yaw = Math.atan2(player.x-receiver.x,player.z-receiver.z);
    const turn = -Math.expm1(-4 * dt);
    player.yaw += angleDifference(player.yaw,yaw + delivery.cameraOffset) * turn;
    traveler.motion.yaw += angleDifference(traveler.motion.yaw,yaw) * turn;
  }
  if (delivery.time < delivery.duration) return;
  delivery.animating = false;
  tellStory(delivery.event);
  refreshHud();
}

function handleChallengeEvent(event, completedTarget) {
  if (!event) return;
  if (event.failed) {
    clearBookmark(challengeStorage,event.id);
    challengeGame.quit();
    pauseChallenge();
    openChallenges(event);
    refreshHud();
    refreshMaps();
    return;
  }
  if (event.type === 'complete') {
    clearBookmark(challengeStorage,event.id);
    updateFlightReward();
    const medal=event.medal||'Bronze';
    styleRun.award('medal',medal+' medal',medal==='Gold'?750:medal==='Silver'?500:300);
    student.persist();
  }
  if (event.type === 'complete' && completedTarget?.marker === 'handoff') {
    releaseControls();
    const duration = challengeMarker.beginHandoff(0, reducedMotion.matches);
    const receiver = challengeMarker.recipientPosition;
    const subjectYaw = receiver ? Math.atan2(player.x-receiver.x,player.z-receiver.z) : player.yaw;
    const cameraOffset = angleDifference(subjectYaw,player.yaw) < 0 ? -.5 : .5;
    delivery = {event,target:completedTarget,time:0,duration,animating:true,cameraOffset};
    challengeRunning = false;
    syncChallengeTravel();
    lastChallengeTick = undefined;
    challengeBoard.track(null);
  } else if (event.type === 'complete') {
    pauseChallenge();
    tellStory(event);
  } else {
    // Keep steering through the grab, even at boost speed. Save the
    // conversation for the professor once Davy is off the road.
    if (event.type==='reset')raceStart=null;
    if (event.type==='step' && completedTarget?.chase) {
      styleRun.award('snatch','Midterms recovered',250);
      announce(caughtLine, true);
    } else if (challengeGame.arcade && event.type!=='reset') {
      if(event.type==='step' && event.step===0 && !completedTarget.heist){
        // On a retry, face up the course even when the initial approach
        // came from campus and pointed straight back toward Quarry Trail.
        const ahead=challengeGame.target.route.find(([x,z])=>Math.hypot(player.x-x,player.z-z)>7);
        const heading=ahead?Math.atan2(player.x-ahead[0],player.z-ahead[1]):traveler.motion.yaw;
        raceStart??={id:event.id,pose:{...parkingPose(),yaw:heading,heading,
          pitch:restPitch,altitude:0,mode:travelMode(),rideId:riding?sharedRides.held?.id:undefined}};
      }
      const bad=event.bad || event.crowd==='hit';
      challengeBoard.feedback({...event,bad});
      if(event.crowd==='dodge') styleRun.award('dodge','Clean dodge',75);
      else if(event.reward==='time-gate') styleRun.award('time-gate','Threaded it',100);
      else if(event.reward==='cool')styleRun.award('cool','Cool shoes',75);
      else if (bad) crashSound('thud',{x:player.x,z:player.z,y:player.floorY},.15);
      else if(audioReady && soundOn)audio.styleNote(Math.min(5,challengeGame.active.step+1));
    } else announce(event.label);
    challengeBoard.track(player,travelMode());
    drawChallengeMarker(performance.now());
    rememberJourney();
  }
  refreshHud();
  refreshMaps();
}

// The person Davy just helped thanks him and sets up the next errand. When
// the conversation ends, that errand starts from right where he stands.
function tellStory(event) {
  releaseControls();
  const {lines,next} = storyAfter(event, challengeGame.record,{touch:touchQuery.matches});
  const side = !storyOrder.includes(event.id);
  if(side){
    // Side games should never drag free-roam players back into the story.
    const reward=event.earnedFlight ? lines.filter(([,line])=>/WINGS|FLIGHT|take off/.test(line)) : [];
    if(reward.length)story.open(reward,{reducedMotion:reducedMotion.matches,onClose:()=>openChallenges(event)});
    else openChallenges(event);
    return;
  }
  if(event.medal)lines.unshift([null,event.medal.toUpperCase()+' MEDAL  ·  '+challenges.find(c=>c.id===event.id).title]);
  story.open(lines,{reducedMotion:reducedMotion.matches,onClose:()=>continueStory(next)});
}
function continueStory(next) {
  canvas.focus({preventScroll:true});
  const challenge = next && challenges.find(activity => activity.id === next);
  if (!challenge) {dismissDelivery();updateResume();return;}
  if (delivery) challengeMarker.keepRecipient();
  playChallenge(challenge);
  announce('New errand · ' + challenge.title);
}
// Guidance every frame: arrows along the route, the beacon over the goal,
// a nudge when heading the wrong way, a door notice, and the current tip.
function updateGuidance(now, realDt) {
  const time = now/1000, rm = reducedMotion.matches;
  const target = challengeRunning ? challengeGame.objective : null;
  const points = target ? challengeBoard.route : (trailDestination ? regionalArrows : guided?.points);
  const after = target?.marker==='race' ?
    challenges.find(c=>c.id===challengeGame.active.id)?.steps[challengeGame.active.readyOrigin ? 2 : challengeGame.active.step+1]?.route : null;
  const speed = Math.abs(traveler.motion.speed);
  const progress = guideArrows?.update(points, player, time, {visible:!flying && !hideaways?.inside && !extras?.onBus,
    reducedMotion:rm, showTurns:!story.showing && Boolean(target || trailDestination),
    riding, speed, after, paintFrom:target ? challengeBoard.paintFrom : 0});
  const cue = target && guideArrows?.cue;
  if (bendLabel.hidden !== !cue) bendLabel.hidden=!cue;
  if (cue) {
    const text=turnInstruction(cue,speed);
    bendLabel.classList.toggle('left',cue.turn.angle<0);
    if(bendLabel.lastElementChild.textContent!==text)bendLabel.lastElementChild.textContent=text;
  }
  const pickup=challengeBoard.chasePickup;
  goalBeacon?.update(pickup ?? target, pickup?.y ?? (target && target === markerTarget ? markerY : undefined), player, time, rm);
  // A new goal, or a jump across the map, starts the watch afresh.
  const jumped = lastGuidePose && Math.hypot(player.x-lastGuidePose.x,player.z-lastGuidePose.z) > 20;
  lastGuidePose = {x:player.x,z:player.z};
  if (target !== lastWrongWay || jumped) { wrongWay.reset(); lastWrongWay = target; }
  const moving = flying ? flight.state.speed > 3 : Math.abs(traveler.motion.speed) > .8 || keys.size > 0;
  if (target && progress && !story.showing && !delivery && !target.chase && !target.heist &&
      wrongWay.check(time, progress.remaining, progress.dist, moving))
    announce(wrongWayLines[Math.floor(Math.random()*wrongWayLines.length)]);
  // Bumped a walk-in building's door on a ride.
  if (traveler.motion.doorBlocked) {
    if (time - doorNoticeAt > 4) {
      announce((touchQuery.matches ? 'Rides stay outside ' : 'Scooters stay outside ') + traveler.motion.doorBlocked +
        (touchQuery.matches ? '. Tap Get off to walk in.' : '. Press E to hop off and walk in.'));
      doorNoticeAt = time;
    }
    traveler.motion.doorBlocked = null;
  }
  if (guideTips.active==='walk' && (riding||flying||challengeGame.active?.id!=='game-ball'||
      challengeGame.active?.step!==0)) guideTips.stop();
  if (flying && !flightLessonTried && !guideTips.active) { flightLessonTried = true; startFlightLesson(); }
  guideTips.hide(story.showing || document.querySelector('dialog[open]') !== null);
  guideTips.update(time);
}
// Keeps a phrase on one line, so a key pair never splits across lines.
const keep = html => '<span class="tip-phrase">'+html+'</span>';
function startWalkLesson() {
  const touch = touchQuery.matches;
  const began=performance.now();
  const {x,z}=player;
  guideTips.start('walk', [{
    html: touch?'Push up to walk. Push fully to <b>sprint</b>.':'<kbd>W</kbd> to walk · <kbd>A</kbd> <kbd>D</kbd> to turn',
    done:()=>Math.hypot(player.x-x,player.z-z)>4 || performance.now()-began>6200,
  }]);
}
function startFlightLesson() {
  const touch = touchQuery.matches, key = k => '<kbd>'+k+'</kbd>';
  let from = null;
  const height = () => flight.state.y;
  guideTips.start('fly', [
    {html: touch ? 'Push the stick to fly and steer.' : keep('Hold '+key('↑')+' or '+key('W')+' to fly forward.')+' '+keep(key('←')+' '+key('→')+' or '+key('A')+' '+key('D')+' to turn.'),
      done: () => flight.state.speed > 16},
    {html: touch ? 'Hold <b>Climb</b> to go up.' : 'Hold '+key('Space')+' to <b>climb</b>.',
      done: () => { from ??= height(); return height() - from > 8; }},
    {html: touch ? 'Hold <b>Dive</b> to come down.' : 'Hold '+key('Q')+' to <b>dive</b>.',
      done: () => { const h = height(); if (from === null || h > from) from = h; return from - h > 6; }},
    {html: touch ? 'Tap <b>Land</b> to land. Or dive into the ground for a dramatic entrance.' :
      'Press '+key('F')+' to <b>land</b>. Or dive into the ground for a dramatic entrance.',
      done: () => !flying},
  ]);
}
// Diving into the ground: a soft touchdown lands, a fast one rolls.
const crashLandings = ['Nailed the landing. Mostly.','Ten out of ten for enthusiasm.',
  'The ground was closer than it looked.','Davy has rejoined the pedestrians.'];
function crashFromFlight(strike) {
  setTravelMode('walk');
  if (flying) return;
  if (strike.speed < crashSpeed) { announce('Touched down'); return; }
  const rm = reducedMotion.matches, point = {x:player.x,y:player.floorY,z:player.z};
  student?.crash();
  traveler.crashRoll(player,strike.dx,strike.dz,strike.speed,rm,crashProbe);
  fx?.impact(point,{strength:Math.min(1,strike.speed/30),kind:'davy',dx:strike.dx,dz:strike.dz,reducedMotion:rm});
  fx?.dust(point,.8,strike.dx,strike.dz);
  crashSound('thud',point,.5);crashSound('whoosh',point,.3);
  announce(crashLandings[Math.floor(Math.random()*crashLandings.length)]);
}

function updateResume(){
  const c=challenges.find(item=>item.id===challengeGame.active?.id);
  const button=get('resume-errand');
  button.hidden=Boolean(!active||challengeRunning||district||!c||guided||trailDestination);
  if(!button.hidden)button.textContent='Resume · '+c.title+' →';
}
function play() {
  if (!renderer) return;
  const saved = challengeGame.active;
  const id = saved?.id ?? nextStoryChallenge(challengeGame.record);
  const challenge = challenges.find(activity => activity.id === id);
  if (!challenge || district) { start(); return; }
  if (saved && readBookmark(challengeStorage,saved)) return playChallenge(challenge);
  const opening = id===storyOrder[0] && !saved?.step && !challengeGame.record(id).finishes;
  if (opening) {
    arriveAtRouteStart([[storyStart.x,storyStart.z],[storyStart.lookX,storyStart.lookZ]]);
    player.pitch = storyStart.pitch;
    showStoryHost();
  }
  playChallenge(challenge);
  rememberJourney();
  if (opening) {
    releaseControls();
    story.open(storyOpening,{reducedMotion:true,onClose:()=>{
      canvas.focus({preventScroll:true});
      startWalkLesson();
    }});
  }
}

function updateChallenge(now, frameDt) {
  // Use playing time for the race, including slow frames. Menus and time spent
  // in another tab do not add seconds to the ride.
  const dt = lastChallengeTick === undefined ? 0 : (now - lastChallengeTick) / 1000;
  lastChallengeTick = now;
  const chased = challengeGame.target;
  handleChallengeEvent(challengeGame.update({x:player.x,z:player.z,y:player.floorY,
    mode:flying?'fly':riding?rideType:'walk',dt,frameDt,
    rideId:riding && rideType==='scooter'?sharedRides.held?.id:null,
    grounded:player.fallSpeed==null && !traveler.recovering && !extras?.onBus,
    heightAt:(x,z)=>campus.surfaceHeight(x,z),
    heading:traveler.motion.yaw,speed:traveler.motion.speed,
    targetHeight:chased?.chase && markerTarget===chased ? markerY : undefined,
    surface:challengeGame.active?.id==='floor-lava'?campus.bikeSurface(player.x,player.z,player.floorY):null}), chased);
  if (!challengeRunning) return;
  drawChallengeMarker(now);
  if (now - lastMap > 80) challengeBoard.track(player,travelMode());
}

function travelMode() {
  return flying ? 'fly' : riding ? rideType : 'walk';
}
function interactionPose() {
  return {x:player.x,z:player.z,y:player.floorY,mode:travelMode()};
}

let lastBookmark=0;
function rememberJourney(){
  lastBookmark=performance.now();
  if(!challengeRunning||district||!campus||hideaways?.inside||extras?.onBus||traveler.recovering||player.fallSpeed!=null)return;
  const {x,z,floorY,yaw,pitch,altitude}=player;
  if(challengeGame.active?.step || challengeGame.target?.chasing)challengeGame.save();
  writeBookmark(challengeStorage,challengeGame.active,{x,z,floorY,yaw,pitch,altitude,
    heading:flying?flight.state.yaw:traveler.motion.yaw,mode:travelMode(),rideId:riding?sharedRides.held?.id:null});
}
function saveActiveJourney() {
  rememberJourney();
  // Keep the last safe checkpoint during a crash or a fall. A reload
  // shouldn't restore the pose inside the obstacle or in the air.
  if (extras?.onBus || hideaways?.inside || traveler?.recovering || player.fallSpeed!=null) {
    if (!district && !leavingDistrict) {
      const safe = challengeRunning && challengeGame.active && readBookmark(challengeStorage,challengeGame.active);
      saveChallengeLocation(tabStorage,location.href,challengeGame.active,safe);
    }
    return;
  }
  if (riding && !leavingDistrict && player.fallSpeed == null) sharedRides.remember(parkingPose());
  if (!campus || district || leavingDistrict) return;
  const {x,z,floorY,yaw,pitch,altitude} = player;
  const heading = flying ? flight.state.yaw : traveler.motion.yaw;
  saveChallengeLocation(tabStorage,location.href,challengeRunning ? challengeGame.active : null,
    {x,z,floorY,yaw,pitch,heading,altitude,mode:travelMode(),rideId:riding ? sharedRides.held?.id : undefined});
}

function restoreActiveJourney() {
  const pose = takeChallengeLocation(tabStorage,location.href,challengeGame.active,
    performance.getEntriesByType('navigation')[0]?.type);
  if(!restorePose(pose))return false;
  playChallenge(challenges.find(activity => activity.id === challengeGame.active.id),false,true);
  return true;
}
function restorePose(pose){
  if (!campus || district || !pose || !challengeGame.active) return false;
  const {x,z,floorY,yaw,pitch,heading,altitude,mode} = pose;
  const {minX,maxX,minZ,maxZ} = campus.bounds;
  if (x<minX || x>maxX || z<minZ || z>maxZ || crossesDistrict(false,x,z)) return false;
  // A previous version of the map can leave a bookmark inside a solid
  // object. Validate the destination before parking the current ride.
  const airborne = mode === 'fly' && challengeGame.flightUnlocked;
  const ground = campus.groundHeight(x,z);
  const support = campus.surfaceHeight(x,z,floorY);
  if (!Number.isFinite(ground) || !Number.isFinite(support)) return false;
  if (!airborne && (!campus.canStand(x,z,support) || parkedCarBlocks(scene,x,z,support))) return false;
  if(active)parkBeforeTravel();
  Object.assign(player,{x,z,yaw:heading,pitch,floorY,altitude});
  resetTraveler();
  flying = airborne;
  if (sharedRides.held && sharedRides.held.id !== pose.rideId) sharedRides.releaseHeld();
  if (pose.rideId && !sharedRides.held) sharedRides.restore(pose.rideId,pose);
  const carried = sharedRides.held;
  riding = (mode === 'scooter' || mode === 'bike') && carried?.kind === mode && carried.id === pose.rideId;
  if (riding) rideType = mode;
  else sharedRides.releaseHeld();
  if (flying) flight.launch(player,{y:ground+altitude,yaw:heading,hover:true});
  else {
    player.altitude = 0;
    if (floorY > support + .12) startDrop(player);
    else player.floorY = support;
  }
  eyeFloor = player.floorY;
  player.yaw = yaw;
  updateMode();
  return true;
}
function nearbyExchange() {
  const target = challengeRunning && challengeGame.target;
  return target?.interaction && challengeGame.canInteract(interactionPose()) ? target.interaction : null;
}
function nearbyPostcard() {
  const id = challengeRunning && challengeGame.target?.inspect;
  return id && challengeGame.canInspect(id, interactionPose()) ? id : null;
}

function showPanel(dialog) {
  lastChallengeTick = undefined;
  for (const shown of document.querySelectorAll('dialog[open]')) {
    if (shown !== dialog) shown.close();
  }
  releaseControls();
  if (!dialog.open) {
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  syncSoundPause();
  if (dialog === mapDialog || dialog === helpDialog)
    dialog.querySelector('[data-rescue]').hidden = !active || !campus || story.showing || Boolean(delivery?.animating);
  if (dialog === mapDialog) refreshMaps();
}

function crossDistrict(){
  if(leavingDistrict)return;
  if(riding)sharedRides.remember(parkingPose());
  pauseChallenge();
  leavingDistrict=true;
  const [x,z]=(atQuarry?onCampusMap:onQuarryMap)([player.x,player.z]);
  const mode=flying?'fly':riding?rideType:'walk';
  const next=new URL(location.href);next.search='';next.hash='';
  const pose={view:atQuarry?'walk':'quarry-trail',crossing:'1',mode,x,z,
    heading:flying?flight.state.yaw:traveler.motion.yaw,look:player.yaw,pitch:player.pitch,
    speed:flying?flight.state.speed:traveler.motion.speed,eye:flying?flight.state.y:player.floorY};
  for(const [key,value] of Object.entries(pose))next.searchParams.set(key,typeof value==='number'?value.toFixed(4):value);
  if(atQuarry && classRun)next.searchParams.set('classRun','1');
  if(trailDestination)next.searchParams.set('trail',trailDestination);
  if(riding && sharedRides.held)next.searchParams.set('ride',sharedRides.held.id);
  audio.setPaused(true);
  location.replace(next.href);
}
function resumeCrossing(){
  const q=new URLSearchParams(location.search);
  if(q.get('crossing')!=='1')return false;
  const n=k=>q.has(k)?Number(q.get(k)):NaN;
  const x=n('x'),z=n('z'),heading=n('heading'),lookYaw=n('look'),pitch=n('pitch'),speed=n('speed'),eye=n('eye');
  if(![x,z,heading,lookYaw,pitch,speed,eye].every(Number.isFinite)||!campus||crossesDistrict(atQuarry,x,z))return false;
  const bounds=campus.bounds;
  if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ)return false;
  Object.assign(player,{x,z,yaw:heading,pitch,floorY:campus.surfaceHeight(x,z),altitude:0});
  eyeFloor=player.floorY;resetTraveler();start(false);
  const mode=q.get('mode'), rideId=q.get('ride');
  if (mode === 'fly' && challengeGame.flightUnlocked) setTravelMode('fly');
  else if (rideId && sharedRides.held?.id === rideId && sharedRides.held.kind === mode) setTravelMode(mode,{heldId:rideId});
  if(flying)flight.launch(player,{y:Math.max(eye,campus.flightFloor(x,z)+.2),yaw:heading,speed:Math.min(67,Math.max(0,speed))});
  if(riding)traveler.motion.speed=Math.max(-2,Math.min(27,speed));
  player.yaw=lookYaw;player.pitch=pitch;
  if(['campus','quarry'].includes(q.get('trail')))setTrailDestination(q.get('trail'));
  if(!atQuarry && q.get('classRun')==='1')playChallenge(challenges.find(c=>c.id==='late-for-class'),true);
  const arrived = new URL(location.href);
  arrived.search = atQuarry ? '?view=quarry-trail' : '?view=walk';
  try { history.replaceState(history.state,'',arrived); } catch {}
  canvas.focus({preventScroll:true});return true;
}
function setTrailDestination(destination){
  guided=null;trailDestination=destination;classRun=null;
  const trail=atQuarry?quarryLocalTrail:trailPoints;
  regionalArrows=destination==='campus'?[...trail].reverse():trail;
  get('quarry-race').hidden=true;updateResume();
  get('active-route').hidden=false;
  get('route-title').textContent=destination==='quarry'?'Quarry Trail via Henley Bridge':'UT campus via Henley Bridge';
}
function updateRegionalRoute(){
  if(classRun){
    const progress=routeProgress(classRun,player.x,player.z);
    get('route-status').textContent=(riding?'':'Grab a scooter · ')+Math.round(progress.remaining)+' m to START';
    return;
  }
  const [x,z]=atQuarry?onCampusMap([player.x,player.z]):[player.x,player.z];
  const leg=trailPosition(x,z),remain=trailDestination==='quarry'?trailLength-leg.at:leg.at;
  if(remain<8&&leg.distance<12){
    const destination=trailDestination==='quarry'?'Quarry Trail':'Henley Bridge · UT campus';
    stopGuidedWalk();announce('Arrived at '+destination);return;
  }
  get('route-status').textContent=(leg.distance>35?'Route '+Math.round(leg.distance)+' m away':leg.name)+' · '+(remain/1000).toFixed(1)+' km left';
}
function startRegionalRoute(){
  if(!campus)return;
  pauseChallenge();
  mapDialog.close();
  const path=atQuarry?[...quarryLocalTrail].reverse():trailPoints;
  const direction=atQuarry?'campus':'quarry';
  // Keep the rider's vehicle for the long trip. Arrive at rest facing
  // the route, so a boost or a drift can't carry over into the first turn.
  extras?.leave();
  hideaways?.leave();
  stopGuidedWalk();
  arriveAtRouteStart(path);
  if (flying) flight.launch(player,{yaw:player.yaw,y:campus.flightFloor(player.x,player.z)+15,hover:true});
  updateMode();
  start(false);
  setTrailDestination(direction);refreshHud();refreshMaps();renderFrame();canvas.focus({preventScroll:true});
}
get('quarry-race').addEventListener('click',()=>{
  if(!atQuarry)return;
  setTrailDestination('campus');
  classRun=quarryRaceApproach([player.x,player.z],district.mapData.roads,campus.canStand,district.walks);
  regionalArrows=classRun.points;
  updateRegionalRoute();refreshMaps();
  get('route-title').textContent='Late for Class · Ride out via Cherokee Trail';
  announce('Head north on Cherokee Trail to start the clock');
  canvas.focus({preventScroll:true});
});
function leaveForDistrict(event){
  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    pauseChallenge();
    parkBeforeTravel();
  }
}
get('district-travel').addEventListener('click',leaveForDistrict);
get('map-regional-route').addEventListener('click',startRegionalRoute);

function stopGuidedWalk() {
  guided=null;trailDestination=null;regionalArrows=null;classRun=null;
  get('quarry-race').hidden=!district;updateResume();
  get('active-route').hidden=true;
}
function arriveAtRouteStart(points) {
  const [first,second] = points;
  Object.assign(player,{x:first[0],z:first[1],floorY:campus.surfaceHeight(...first),altitude:0,pitch:.035,
    yaw:Math.atan2(first[0]-second[0],first[1]-second[1])});
  eyeFloor=player.floorY;
  resetTraveler();
}
function startGuidedWalk(destination='ayres') {
  if (!campus) return;
  pauseChallenge();
  parkBeforeTravel();
  stopGuidedWalk();
  if (mapDialog.open) mapDialog.close();
  start(false);
  flying=riding=false;
  updateMode();
  guided=walks[destination];
  updateResume();
  arriveAtRouteStart(guided.points);
  selected=destination;
  get('route-title').textContent=guided.title;
  get('active-route').hidden=false;
  refreshHud(); refreshMaps(); renderFrame(); canvas.focus({preventScroll:true});
}
function updateGuidedWalk() {
  const {points,distance:walkLengths}=guided;
  let bestDistance=Infinity, progress=0;
  for(let i=1;i<points.length;i++) {
    const [a,b]=[points[i-1],points[i]],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=THREE.MathUtils.clamp(((player.x-a[0])*dx+(player.z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
    const d=Math.hypot(player.x-a[0]-dx*t, player.z-a[1]-dz*t);
    if(d<bestDistance){bestDistance=d;progress=walkLengths[i-1]+(walkLengths[i]-walkLengths[i-1])*t;}
  }
  const remain=walkLengths.at(-1)-progress;
  if(remain<5 && bestDistance<6) {
    const title=guided.title;
    markVisited(guided===walks.neyland?'neyland':'ayres');
    stopGuidedWalk();
    announce(title+' walk complete.');
    return;
  }
  const [,leg]=guided.legs.find(([end])=>progress<end);
  get('route-status').textContent=bestDistance>17?'Route is '+Math.round(bestDistance)+' m away · see map':
    leg+' · '+Math.round(remain)+' m left';
}
get('map-walk').addEventListener('click',()=>startGuidedWalk());
get('map-neyland').addEventListener('click',()=>startGuidedWalk('neyland'));
get('end-route').addEventListener('click',()=>{stopGuidedWalk();refreshMaps();});
function changeMapZoom(factor,from,to) {
  moveMap(mapCanvas,fullMapView,factor,from,to);
  refreshMaps();
}
get('zoom-in').addEventListener('click', () => changeMapZoom(1.6));
get('zoom-out').addEventListener('click', () => changeMapZoom(1 / 1.6));
get('zoom-home').addEventListener('click', () => {
  mapLookup=null;
  get('map-lookup').hidden=true;
  changeMapZoom(0);
});
const mapOverlay = get('map-markers');
const pointers = new Map();
let mapMoved = false;
function mapContact(event) {
  const box=mapCanvas.getBoundingClientRect();
  return {x:event.clientX-box.left,y:event.clientY-box.top};
}
function mapGesture() {
  const [a,b]=pointers.values();
  return b ? {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))} : a;
}
mapDialog.addEventListener('wheel', event => {
  if (!get('full-map').contains(event.target) || !event.deltaY) return;
  event.preventDefault();
  const step=event.deltaMode ? Math.sign(event.deltaY) : THREE.MathUtils.clamp(event.deltaY/70,-1,1);
  changeMapZoom(1.16**(-step),mapContact(event));
}, { passive:false });
mapOverlay.addEventListener('pointerdown', event => {
  if (event.button!==0 || pointers.size>=2) return;
  mapMoved=pointers.size>0;
  pointers.set(event.pointerId,mapContact(event));
  event.target.setPointerCapture(event.pointerId);
});
mapOverlay.addEventListener('pointermove', event => {
  if (!pointers.has(event.pointerId)) return;
  const before=mapGesture(), point=mapContact(event);
  if (!mapMoved && Math.hypot(point.x-before.x,point.y-before.y)<5) return;
  mapMoved=true;
  pointers.set(event.pointerId,point);
  const after=mapGesture();
  changeMapZoom(before.span ? after.span/before.span : 1,before,after);
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  mapOverlay.addEventListener(type,event=>pointers.delete(event.pointerId));
}
// A gesture that starts on a landmark must never fast-travel on release.
mapOverlay.addEventListener('click',event=>{
  if (mapMoved && event.detail) event.stopPropagation();
},true);
mapDialog.addEventListener('close',()=>pointers.clear());
for (const style of ['streets', 'aerial']) {
  get('map-' + style).addEventListener('click', () => {
    mapAerial = style === 'aerial';
    get('map-streets').setAttribute('aria-pressed', String(!mapAerial));
    get('map-aerial').setAttribute('aria-pressed', String(mapAerial));
    refreshMaps();
  });
}
window.addEventListener('aerialready', refreshMaps);
const referenceList=get('building-references');
for(const b of campusFootprints.filter(b=>buildingName(b)&&exteriorProfiles[b.id]?.source).sort((a,b)=>buildingName(a).localeCompare(buildingName(b)))){
  const li=document.createElement('li'),link=document.createElement('a');
  link.href=exteriorProfiles[b.id].source;link.textContent=buildingName(b);
  link.target='_blank';link.rel='noopener noreferrer';li.append(link);referenceList.append(li);
}
function visitBuilding(id, entrance) {
  if(id==='quarry-trail') {
    get('building-select').value = '';
    if (challengeRunning) {
      const [x,z]=trailPoints[0];
      locateOnMap(x,z,'Route to Quarry Trail · Henley Bridge');
    } else get('district-travel').click();
    return;
  }
  if (challengeRunning) {
    const pin = id === 'neyland-west' ? westTowerPoint(-14) : id === 'union-bus' ? [121,-101] : null;
    const entry = pin ? {x:pin[0], z:pin[1]} : directory.find(row => row.id === id);
    if (entry) locateOnMap(entry.x,entry.z,get('building-select').selectedOptions[0].textContent);
    get('building-select').value = '';
    return;
  }
  if(id==='w155024557'&&!district&&campus){
    arriveAtBuilding({x:78,z:-24,lookX:82,lookZ:-20,pitch:.04},'McClung Tower · Try the Sky Deck lift');
    return;
  }
  if(id==='neyland-west'&&!district&&campus){
    const [x,z]=westTowerPoint(-14),[lookX,lookZ]=westTowerPoint(4);
    arriveAtBuilding({x,z,lookX,lookZ,pitch:.07},'Neyland Stadium · West entrance');
    return;
  }
  if(id==='union-bus'&&!district&&campus){
    arriveAtBuilding({x:121,z:-101,lookX:111.64,lookZ:-101.88,pitch:-.08},'Volunteer Boulevard · Middle Drive bus stop');
    return;
  }
  if(district && campus){
    const view = district.buildingArrival(id,campus);
    if(view) arriveAtBuilding(view, district.buildingName(id));
    return;
  }
  const entry = directory.find(row => row.id === id);
  if (!entry || !campus) return;
  if (entry.name === 'Neyland Stadium') {
    get('building-select').value = '';
    jumpTo('neyland');
    return;
  }
  const view = buildingView(entry, campus.canStand, entrance);
  if (!view) return;
  let message = entry.name;
  if (entry.id===ROBINSON_ID) message = entrance==='geier' ? 'Robinson Hall · Take the courtyard stairs and follow the hall to the front desk.' : 'Robinson Hall · Walk through the arched entrance to the front desk.';
  else if (entry.id===hperId) message = 'HPER · Walk under the overhang and take the doors on your left.';
  arriveAtBuilding(view,message);
}
function arriveAtBuilding(view,message) {
  pauseChallenge();
  parkBeforeTravel();
  stopGuidedWalk();
  if (mapDialog.open) mapDialog.close();
  start(false);
  flying = riding = false;
  updateMode();
  Object.assign(player, { x:view.x, z:view.z, altitude:0, floorY:campus.surfaceHeight(view.x,view.z),
    yaw:Math.atan2(view.x-view.lookX,view.z-view.lookZ), pitch:view.pitch??.17 });
  eyeFloor=player.floorY;
  resetTraveler();
  get('building-select').value = '';
  refreshHud();
  refreshMaps();
  renderFrame();
  announce(message);
  canvas.focus();
}
get('building-select').addEventListener('change',event=>visitBuilding(event.target.value));
get('download-data').addEventListener('click', () => {
  const data=district ? district.mapData : {...geography,roofHeights,canopy,hardscapeSurvey,groundSurvey,districtCover,medianSurvey,westDeckSurvey,
    streetSurvey:{...streetSurvey,campusStreetIds:[...streetSurvey.campusStreetIds]}};
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = district ? 'quarry-trail-map.json' : 'knoxville-osm-geography.json';
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
});

get('map-stadium-flight').addEventListener('click',flyOverDestination);
get('explore-button').addEventListener('click',()=>{start();announce(touchQuery.matches?'Push the stick to walk · Tap a ride nearby':'WASD or arrows to walk · E to interact');});
get('resume-errand').addEventListener('click',()=>playChallenge(challenges.find(c=>c.id===challengeGame.active?.id)));
get('skip-story').addEventListener('click',()=>story.skip());
get('play-button').addEventListener('click', () => play());
get('keep-exploring').addEventListener('click', () => {
  dismissDelivery();
  canvas.focus({preventScroll:true});
});
for (const id of ['challenges-button','challenge-hud']) get(id).addEventListener('click', () => openChallenges());
get('map-button').addEventListener('click', () => showPanel(mapDialog));
get('minimap-button').addEventListener('click', () => showPanel(mapDialog));
get('fallback-map').addEventListener('click', () => showPanel(mapDialog));
for (const button of document.querySelectorAll('[data-rescue]')) button.addEventListener('click',rescuePlayer);
get('help-button').addEventListener('click', () => showPanel(helpDialog));

function syncSoundPause() {
  const paused = !active || restoringGraphics || windowBlurred || document.hidden || Boolean(document.querySelector('dialog[open]'));
  audio.setPaused(paused);
  if (paused) showSoundCue('');
}
function showSoundCue(text) {
  const cue = get('sound-cue');
  if (cue.textContent !== (text || '')) cue.textContent = text || '';
  if (cue.hidden !== !text) cue.hidden = !text;
}
function enableSoundAfterGesture(event) {
  if (soundOn && renderer && !get('app').inert && !document.hidden && !soundButton.contains(event?.target ?? null)) {
    audio.unlock().then(ready => { if (ready) audioReady = true; });
  }
}
// Touch Safari grants audio playback on the completing tap. Keyboard-only
// players and direct links into the world get the same first-gesture unlock.
document.addEventListener('click', enableSoundAfterGesture);
document.addEventListener('pointerup', enableSoundAfterGesture);
document.addEventListener('keydown', event => { if (!event.repeat) enableSoundAfterGesture(event); });
function refreshSoundButton() {
  soundButton.setAttribute('aria-pressed', String(soundOn));
  soundButton.title = soundOn ? 'Mute campus sound' : 'Turn campus sound on';
  get('sound-label').textContent = soundOn ? 'Sound on' : 'Sound off';
  get('sound-volume').value = String(Math.round(volume * 100));
  get('volume-value').textContent = Math.round(volume * 100) + '%';
  get('sound-directions').checked = soundDirections;
  if (!soundOn || !soundDirections) showSoundCue('');
}
function saveSound() {
  try { localStorage.setItem(atmosphereKey, JSON.stringify({soundOn, volume, soundDirections})); } catch {}
}
soundButton.addEventListener('click', event => {
  soundOn = !soundOn;
  if (soundOn && volume === 0) { volume = defaultVolume; audio.setVolume(volume); }
  audio.setMuted(!soundOn);
  if (soundOn) enableSoundAfterGesture();
  refreshSoundButton();
  saveSound();
  if (active && event.detail) canvas.focus({preventScroll:true});
});
get('sound-directions').addEventListener('change', event => {
  soundDirections = event.target.checked;
  refreshSoundButton();
  saveSound();
});
get('sound-volume').addEventListener('input', event => {
  volume = event.target.valueAsNumber / 100;
  soundOn = volume > 0;
  audio.setVolume(volume);
  audio.setMuted(!soundOn);
  refreshSoundButton();
  saveSound();
});
syncSoundPause();
get('center-view').addEventListener('click', () => { centerView(); canvas.focus({preventScroll:true}); });
const sensitivityInput = get('look-speed');
const freeLookInput = get('free-look');
const invertInput = get('invert-look'), followInput = get('follow-turns');
function showCameraPreferences() {
  freeLookInput.checked = cameraPrefs.freeLook;
  canvas.classList.toggle('free-look',cameraPrefs.freeLook);
  get('free-look-options').hidden = !cameraPrefs.freeLook;
  sensitivityInput.value = cameraPrefs.sensitivity;
  get('look-speed-value').textContent = cameraPrefs.sensitivity + '×';
  invertInput.checked = cameraPrefs.invertY;
  followInput.checked = cameraPrefs.follow;
}
function saveCameraPreferences() {
  cameraPrefs.freeLook = freeLookInput.checked;
  cameraPrefs.sensitivity = sensitivityInput.valueAsNumber;
  cameraPrefs.invertY = invertInput.checked;
  cameraPrefs.follow = followInput.checked;
  try { localStorage.setItem(cameraPrefsKey, JSON.stringify(cameraPrefs)); } catch {}
  showCameraPreferences();
  refreshLookHints();
}
freeLookInput.addEventListener('change', () => {
  saveCameraPreferences();
  if (!cameraPrefs.freeLook) {
    look.release();
    centerView();
  }
});
sensitivityInput.addEventListener('input', saveCameraPreferences);
invertInput.addEventListener('change', saveCameraPreferences);
followInput.addEventListener('change', () => {
  followHeading = followInput.checked;
  saveCameraPreferences();
});
showCameraPreferences();
refreshLookHints();
get('walk-button').addEventListener('click', () => {
  if(sprintingToField()){
    announce(touchQuery.matches?'Push fully forward to sprint':'Hold Shift to sprint');
    return;
  }
  if (!riding && !flying) { findRide(); return; }
  setTravelMode('walk');
  canvas.focus({preventScroll:true});
});
get('fly-button').addEventListener('click', () => {
  setTravelMode(flying ? 'walk' : 'fly');
  if (!document.querySelector('dialog[open]')) canvas.focus({preventScroll:true});
});
get('home-button').addEventListener('click', () => {
  parkBeforeTravel();
  flying = riding = false;
  resetPosition();
  updateMode();
  refreshHud();
  refreshMaps();
  renderFrame();
  canvas.focus();
});
function clearFlightLift() {
  clearTimeout(liftPulseTimer);
  flightLift=0;
  liftPointer=null;
  get('fly-up').classList.remove('held');
  get('fly-down').classList.remove('held');
}
for (const [id,direction] of [['fly-up',1],['fly-down',-1]]) {
  const button=get(id);
  button.addEventListener('pointerdown',event=>{
    if (!flying || liftPointer!==null || event.button!==0) return;
    event.preventDefault();
    liftPointer=event.pointerId;
    button.setPointerCapture(event.pointerId);
    flightLift=direction;
    button.classList.add('held');
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(event,e=>{if (e.pointerId===liftPointer) clearFlightLift();});
  }
  // A keyboard or assistive activation of the touch button gives a short pitch input.
  button.addEventListener('click',event=>{
    if (event.detail!==0 || !flying || liftPointer!==null) return;
    clearTimeout(liftPulseTimer);
    flightLift=direction;
    liftPulseTimer=setTimeout(()=>{if(liftPointer===null) clearFlightLift();},360);
  });
}
function rollInFlight() {
  if (!flying) return;
  const turn = Number(keys.has('KeyD') || keys.has('ArrowRight')) -
    Number(keys.has('KeyA') || keys.has('ArrowLeft')) + stick.x;
  const direction = Math.abs(turn)>.15 ? Math.sign(turn) : flight.state.bank>.08 ? -1 : 1;
  if (!flight.roll(direction) && !flight.state.roll) announce('Gain a little speed and height to roll.');
}
get('fly-roll').addEventListener('click',rollInFlight);
// The stamp uses the live campus scene, but has its own landscape lens
// so the player can approach a stop from either side, even in portrait.
const postcardViews = {
  seal:      { fov:53, from:[79.4,46.8,-103.85], to:[76.55,40.42,-101.3] },
  pedbridge: { fov:47, from:[211.75,42,-228.9], to:[248,41,-271.2] },
  ayres:     { fov:60, from:[349,58,-438], to:[363,68,-392] },
};

function stampPostcard(id) {
  const view = postcardViews[id];
  if (!view) return false;
  const lens = new THREE.PerspectiveCamera(view.fov, 8/5, camera.near, camera.far);
  lens.position.set(...view.from);
  lens.lookAt(...view.to);
  const hidden = [traveler.root, goalBeacon?.group, guideArrows?.mesh, guideArrows?.signs].filter(o=>o?.visible);
  try {
    for (const object of hidden) object.visible=false;
    renderer.render(scene, lens);
    return challengeBoard.capture(id, canvas);
  } finally {
    for (const object of hidden) object.visible=true;
    renderer.render(scene, camera);
  }
}

function inspectNearby(ride = promptedRide) {
  if (!canInteract()) return;
  if(!ride && !riding && (extras?.onBus || extras?.playing || hideaways?.inside || (!nearbyExchange()&&!nearbyPostcard())) &&
     (hideaways?.inside ? hideaways.interact() : extras?.interact() || hideaways?.interact())){
    refreshHud();refreshMaps();canvas.focus({preventScroll:true});return;
  }
  if (ride) {
    setTravelMode(ride.kind,{target:ride});
    return;
  }
  if (inspectButton.hidden) {
    if (riding) setTravelMode('walk');
    return;
  }
  if (nearbyExchange()) {
    const target = challengeGame.target;
    handleChallengeEvent(challengeGame.interact(interactionPose()), target);
    canvas.focus({preventScroll:true});
    return;
  }
  const postcard = nearbyPostcard();
  if (postcard) {
    const event = challengeGame.inspect(postcard,interactionPose());
    if (event) {
      markVisited(postcard);
      challengeMarker.update(null);
      const captured = stampPostcard(postcard);
      if (event.type !== 'complete') openGuide(postcard, captured);
      handleChallengeEvent(event);
      return;
    }
  }
  if (campus?.nearDeskSign?.(player.x,player.z)) announce(ROBINSON_DEDICATION);
  else if (nearbyLandmark) openGuide(nearbyLandmark.id);
}
// A passing student can move between touch-down and release. Act on the
// vehicle the player tapped and let the proximity check validate its new pose.
let pressedRide;
inspectButton.addEventListener('pointerdown', () => { pressedRide = promptedRide; });
inspectButton.addEventListener('pointercancel', () => { pressedRide = undefined; });
inspectButton.addEventListener('click', event => {
  inspectNearby(event.detail ? pressedRide : promptedRide);
  pressedRide = undefined;
});

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('close', syncSoundPause);
  dialog.querySelector('.close-button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

window.addEventListener('keydown', (event) => {
  if (get('app').inert || windowBlurred || event.altKey || event.ctrlKey || event.metaKey) return;
  if (story.showing && !document.querySelector('dialog[open]')) {
    if(event.code==='Escape') story.skip();
    else if (['KeyE','Enter','NumpadEnter','Space'].includes(event.code) && !event.repeat) story.advance();
    if (event.code !== 'Tab') event.preventDefault();
    return;
  }
  const dialog = document.querySelector('dialog[open]');
  if (dialog) {
    if (dialog === mapDialog && event.code === 'KeyM' && !event.repeat && !event.target.closest('input,select,textarea')) {
      mapDialog.close();
      event.preventDefault();
    }
    return;
  }
  if (event.code === 'KeyM' && !event.repeat) {
    showPanel(mapDialog);
    event.preventDefault();
    return;
  }
  if (event.key === '?' && !event.repeat) {
    showPanel(helpDialog);
    event.preventDefault();
    return;
  }
  if (!active) return;
  if (event.code === 'KeyU') {
    if (!event.repeat) rescuePlayer();
    event.preventDefault();
    return;
  }
  if (event.code === 'Escape') {
    if (event.repeat) return;
    if (!look.consumeEscape()) showPanel(helpDialog);
    event.preventDefault();
    return;
  }
  if (event.code === 'Tab' && look.locked) look.release();
  if (event.code === 'KeyC' && cameraPrefs.freeLook && !event.repeat) {
    centerView();
    event.preventDefault();
    return;
  }
  if (event.code === 'KeyE') {
    if (!event.repeat) {
      // A doorway or passing rider can come into reach between HUD updates.
      refreshHud();
      if (!inspectButton.hidden || riding) inspectNearby();
    }
    event.preventDefault();
  } else if (event.code === 'KeyF' && !event.repeat) {
    setTravelMode(flying ? 'walk' : 'fly');
    event.preventDefault();
  } else if (event.code === 'KeyR' && flying) {
    if (!event.repeat) rollInFlight();
    event.preventDefault();
  } else if (['KeyB','KeyV'].includes(event.code) && !event.repeat) {
    const mode = event.code==='KeyV' ? 'scooter' : 'bike';
    setTravelMode(riding && rideType===mode ? 'walk' : mode);
    event.preventDefault();
  } else if (!riding && !flying && (event.code === 'Space' || event.code === 'KeyJ')) {
    if (event.code === 'Space' && event.target.closest('button, a')) return;
    event.preventDefault();
    if (!event.repeat) requestJump();
  } else if (movementKeys.has(event.code)) {
    // A held key must not reactivate the throttle after a dialog or a tab switch.
    if (event.repeat && !keys.has(event.code)) { event.preventDefault(); return; }
    if (delivery?.animating || extras?.onBus) return;
    if (event.code === 'Space' && event.target.closest('button, a')) return;
    event.preventDefault();
    // After using the toolbar or closing a menu, movement hands keyboard
    // focus back to the scene so Space brakes instead of reopening a panel.
    if (document.activeElement !== canvas && event.code !== 'Space' && !event.code.startsWith('Shift'))
      canvas.focus({preventScroll:true});
    keys.add(event.code);
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
function releaseControls() {
  walking.release();
  styleRun?.release();
  keys.clear();
  look.release();
  clearStick();
  clearFlightLift();
  if (player.fallSpeed == null) traveler?.stop();
}
// A background window can still receive animation frames. Stop the same
// clock for Davy, the chase, traffic, and the audio until control returns.
window.addEventListener('blur', () => {
  windowBlurred = true;
  lastChallengeTick = undefined;
  releaseControls();
  syncSoundPause();
});
window.addEventListener('focus', () => {
  windowBlurred = false;
  lastFrame = 0;
  lastChallengeTick = undefined;
  syncSoundPause();
});
document.addEventListener('visibilitychange', () => {
  lastChallengeTick = undefined;
  lastFrame = 0;
  if (document.hidden) { student?.persist(); saveActiveJourney(); releaseControls(); }
  syncSoundPause();
});
window.addEventListener('pagehide', () => { student?.persist(); saveActiveJourney(); audio.setPaused(true); });
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    // The other district may have parked this ride while this scene was frozen.
    leavingDistrict = true;
    location.reload();
  } else syncSoundPause();
});

function requestJump() {
  if (!onFoot() || traveler.recovering || windowBlurred || document.querySelector('dialog[open]')) return;
  walking.press();
}
// Fire on touch-down, even when the other thumb is steering. Ignore the
// synthetic click on release, but support keyboard and assistive activation.
jumpButton.addEventListener('pointerdown',event=>{
  if (event.button!==0) return;
  event.preventDefault();
  requestJump();
});
jumpButton.addEventListener('click',event=>{ if (!event.detail) requestJump(); });
const clearStick = bindTouchStick(joystick, stick);
for (const button of document.querySelectorAll(
  '.top-actions button, .view-controls button, #fly-roll, #minimap-button, #guide-toggle, ' +
  '#challenge-hud, #end-route, #resume-errand, #quarry-race'
)) bindTouchAction(button);
bindTouchAction(inspectButton, () => {
  inspectNearby(pressedRide);
  pressedRide = undefined;
});
// Stack messages with the current objective on touch screens, leaving
// the driver and both thumb zones clear even when prompts appear.
const placeLabel = document.querySelector('.location-label');
function positionTouchHud() {
  if (touchQuery.matches) {
    document.querySelector('.status-bar').prepend(placeLabel);
    get('activity-overlays').append(get('guide-tip'),get('toast'));
  } else {
    const bar = document.querySelector('.scene-bottom');
    bar.prepend(placeLabel);
    get('story-box').before(get('guide-tip'));
    bar.before(get('toast'));
  }
}
positionTouchHud();
touchQuery.addEventListener('change', () => {
  positionTouchHud();
  clearStick();
  joystick.hidden = !active || !touchQuery.matches;
  updateMode();
  refreshLookHints();
});


// Mobile browsers can evict WebGL while a tab is in the background.
// Three restores its resources first. Rebuild the one-shot shadow map and
// draw a frame before we let a timer, the rider or the traffic move again.
function watchGraphicsContext() {
  const loader=get('campus-loader'), retry=get('loading-retry');
  let timeout;
  canvas.addEventListener('webglcontextlost', event=>{
    event.preventDefault();
    if (!loader.hidden || restoringGraphics) return;
    restoringGraphics=true;
    lastChallengeTick=undefined;
    student?.persist();
    saveActiveJourney();
    releaseControls();
    syncSoundPause();
    get('app').inert=true;
    loader.classList.remove('loader-finishing');
    loader.hidden=loader.inert=false;
    get('loading-meter').hidden=get('loading-percent').hidden=true;
    get('loading-stage').textContent='Restoring the campus view…';
    timeout=setTimeout(()=>{
      get('loading-stage').textContent='The 3D view is taking a while to return.';
      retry.textContent='Reload game';
      retry.onclick=event=>{event.preventDefault();location.reload();};
      retry.hidden=false;
    },8000);
  });
  canvas.addEventListener('webglcontextrestored', ()=>{
    if (!restoringGraphics) return;
    renderer.shadowMap.needsUpdate=true;
    resize();
    clearTimeout(timeout);
    retry.hidden=loader.hidden=loader.inert=true;
    restoringGraphics=get('app').inert=false;
    lastFrame=0;
    lastChallengeTick=undefined;
    syncSoundPause();
    if (active && !story.showing && !document.querySelector('dialog[open]')) canvas.focus({preventScroll:true});
  });
}

export async function startGame(showStage) {
  await showStage(18, atQuarry ? 'Opening Quarry Trail' : 'Opening Rocky Top');
  const region = atQuarry ? (await import('./quarry-district.js')).quarryDistrict : null;
  if(region){
    district=region;
    guides=region.guides;
    landmarks=region.landmarks;
    selected=landmarks[0].id;
    Object.assign(fullMapView,region.mapCenter,{district:region.map});
    region.configureInterface();
  }
  const entries = district ? district.directory : [...directory,
    {id:'neyland-west',name:'Neyland Stadium · West entrance'},
    {id:'union-bus',name:'Bus stop · Volunteer Boulevard at Middle Drive'},
    {id:'quarry-trail',name:'Quarry Trail apartments (off campus)'}
  ].sort((a,b)=>a.name.localeCompare(b.name));
  for(const entry of entries)get('building-select').add(new Option(entry.name,entry.id));
  visited=readProgress();
  refreshSoundButton();
  await initializeWorld(showStage);
  soundButton.hidden = !campus || !(window.AudioContext || window.webkitAudioContext);
  get('sound-settings').hidden = soundButton.hidden;
  if(atQuarry)get('map-regional-route').innerHTML='Follow the route to UT campus <span>Start at the Cherokee Trail entrance</span>';
  const linkedErrand = challenges.find(c => c.id === arrival.searchParams.get('errand') && c.steps.some(s => s.marker === 'handoff'));
  if(restoreActiveJourney()){ /* The tab reloaded during a challenge. */ }
  else if(resumeCrossing()){ /* The boundary crossing restored the traveler. */ }
  else if(district && campus){
    const query=new URLSearchParams(location.search),stop=query.get('stop');
    const building=district.directory.find(b=>String(b.number)===query.get('building'));
    if(building)visitBuilding(building.id);
    else if(Object.hasOwn(guides,stop))jumpTo(stop);
    else {
      start();
      if(atQuarry && query.get('classRun')==='1')get('quarry-race').click();
    }
  }
  else if(campus && !district && linkedErrand)playChallenge(linkedErrand);
  else if(campus && initialView==='arcade')openChallenges(null,true);
  else if(campus && initialView==='challenges')openChallenges();
  else if(campus && ['neyland','gate-21'].includes(initialView))jumpTo('neyland');
  else if(campus && initialView==='neyland-west')visitBuilding('neyland-west');
  else if(campus && ['hodges','seal','tailgate'].includes(initialView))jumpTo(initialView);
  else if(campus && initialView==='bus')visitBuilding('union-bus');
  else if(campus && initialView==='mcclung')visitBuilding('w155024557');
  else if(campus && initialView==='hper')visitBuilding(hperId);
  else if(campus && initialView==='union-plaza')arriveAtBuilding(
    {x:119.59,z:-272.65,lookX:131.3,lookZ:-303.7,pitch:.035},'Student Union · 21st Mortgage Plaza');
  else if(campus && initialView==='brown-music')arriveAtBuilding(
    {x:-211.60,z:162.34,lookX:-180.6,lookZ:130.1,pitch:.035},'Brown Hall · Music Center walkway');
  else if(campus && (initialView==='robinson'||initialView==='robinson-hall'))visitBuilding(ROBINSON_ID);
  else if(campus && initialView==='robinson-geier')visitBuilding(ROBINSON_ID,'geier');
  else if(campus && (initialView==='andy-holt'||initialView==='fraternity-park')){
    const startPoints=initialView==='andy-holt'?[hperPoint(20,51.6),hperPoint(-4,51.8)]:
      [[-275.80,603.06],[-262.95,618.39]];
    arriveAtRouteStart(startPoints);
    start(false);
    canvas.focus({preventScroll:true});
  }
  else if(campus && initialView==='walk'){
    start();
    if (challengeGame.active)announce('Your errand is saved. Tap Resume to keep going.');
  }
  else if(campus && ['fly','bike','scooter','haslam-terrace'].includes(initialView)){
    const atHaslam = initialView==='haslam-terrace';
    // Face the open stretch of terrace beside the bridge lamp pylon.
    arriveAtRouteStart(atHaslam ? [[143.12,-159.14,37.45],[145.91,-156.28]] : neylandWalk);
    start(false);
    canvas.focus({preventScroll:true});
  }
  get('map-regional-route').hidden=!campus;
  get('building-picker').hidden = !campus;
  get('ride-map-key').hidden = !campus;
  if (campus) {
    if (!riding) sharedRides.releaseHeld();
    updateMode();
  } else get('map-stadium-flight').hidden = true;
  for(const id of ['map-walk','map-neyland'])get(id).hidden=Boolean(district)||!campus;
  populateStops();
  refreshHud();
  refreshMaps();
  new ResizeObserver(resize).observe(stage);
  if (campus) {
    renderFrame();
    watchGraphicsContext();
    requestAnimationFrame(frame);
  }
  return Boolean(campus);
}
