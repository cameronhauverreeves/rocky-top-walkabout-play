import { challenges, flightChallengeGoal } from './campus-challenges.js';
import { makePath, along } from './campus-surfaces.js';
import { storyTime as clock } from './campus-story.js';
import { chaseTrail } from './strip-chase.js';
import { createChallengeNavigation, nearestStation, onStartGrid, routeFromStation, returnFromChase } from './challenge-navigation.js';
import { parkedRideApproach, heistSuggestion, medalTimes } from './campus-sidequests.js';
import { challengeBadge, installCardStyles } from './challenge-cards.js';
import { arcadeGuide, fillScorecard } from './arcade-guide.js';
import { createChallengeScene } from './challenge-scenes.js';

const photos = {
  'game-ball': './assets/challenge-game-ball.webp',
  'lost-notebook': './assets/challenge-lost-notebook.webp',
  'birdie-duty': './assets/challenge-birdie-duty.webp',
  'smokeys-sprint': './assets/challenge-smokeys-sprint.webp',
  'hilltop-postcards': './assets/challenge-hilltop-postcards.webp',
  'hot-coffee': './assets/challenge-hot-coffee.webp',
  'strip-chase': './assets/challenge-strip-chase.webp',
};

const cargoNames = { football:'Game ball', notebook:'Field notebook', shuttles:'Shuttlecocks', coffee:'Hot coffee', briefcase:'Graded midterms' };
const deliveryReplies = {
  'game-ball': '“That’s our game ball. We’re ready for kickoff!”',
  'lost-notebook': '“My field notes! I’d have had to wing this whole tour.”',
  'birdie-duty': '“Fresh birdies! We can play the deciding game.”',
  'hot-coffee': '“Coffee! Now I can finish grading.”',
  'strip-chase': '“My midterms! Only slightly scuffed.”',
};
const postcardNames = {seal:'University Seal', pedbridge:'Pedestrian Bridge', ayres:'Ayres Hall'};
const printKey = 'rocky-top-walkabout:postcard:';
const distanceText = metres => metres > 1000 ? (metres / 1000).toFixed(2)+' km' : Math.round(metres)+' m';
const groupFor = challenge => challenge.steps.some(step => step.marker === 'handoff') ? 'Campus errands' : 'Race & explore';

export function createChallengeBoard(game, options, storage) {
  const { select, restart, leave, canStand, player, rides, riders } = options;
  let effects;
  function animate() {
    if (effects && effects.id===game.active?.id) effects.update(game.active);
  }
  const get = id => document.getElementById(id);
  const dialog = get('challenge-dialog');
  const hud = get('challenge-hud');
  const cards = new Map();
  const resultBox = get('challenge-result');
  const groups = new Map();
  const find = id => challenges.find(challenge => challenge.id === id);

  const prints = new Map();
  for (const id of Object.keys(postcardNames)) {
    try {
      const saved = storage?.getItem(printKey + id);
      if (saved?.startsWith('data:image/jpeg;base64,')) prints.set(id, saved);
    } catch {}
  }
  function fillPrint(figure, id, url) {
    const image = document.createElement('img');
    const caption = document.createElement('figcaption');
    image.src = url;
    image.alt = 'Your view at ' + postcardNames[id];
    caption.textContent = postcardNames[id];
    figure.replaceChildren(image, caption);
  }
  function capture(id, sceneCanvas) {
    const photo = document.createElement('canvas');
    photo.width = 480;
    photo.height = 300;
    try {
      // Restore the stamp camera’s 8:5 aspect from any screen shape.
      photo.getContext('2d').drawImage(sceneCanvas, 0, 0, photo.width, photo.height);
      const url = photo.toDataURL('image/jpeg', .79);
      prints.set(id, url);
      try { storage?.setItem(printKey + id, url); } catch {}
      fillPrint(get('fresh-postcard'), id, url);
    } catch { return false; }
    return true;
  }
  function prepareAlbum(result) {
    const album = get('postcard-album');
    album.hidden = prints.size === 0;
    if (!prints.size) return;
    const list = get('postcard-prints');
    list.replaceChildren();
    for (const id of Object.keys(postcardNames)) {
      if (!prints.has(id)) continue;
      const figure = document.createElement('figure');
      figure.className = 'postcard-print';
      fillPrint(figure, id, prints.get(id));
      list.append(figure);
    }
    get('postcard-count').textContent = prints.size + ' / 3';
    // Show the third stamp immediately along with the other two.
    const finished = result?.id === 'hilltop-postcards';
    (finished ? resultBox : get('challenge-list')).after(album);
    album.open = finished;
  }

  function createCard(challenge) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'challenge-card';
    const art = document.createElement('img');
    art.alt = '';
    art.src = photos[challenge.id] ?? challengeBadge(challenge.id);
    if (challenge.sidequest) art.className = 'arcade-badge';
    art.width = 132;
    art.height = 120;
    const copy = document.createElement('span');
    copy.className = 'challenge-copy';
    const title = document.createElement('strong');
    title.textContent = challenge.title;
    const description = document.createElement('span');
    description.className = 'challenge-description';
    description.textContent = challenge.description;
    const action = document.createElement('span');
    action.className = 'challenge-card-action';
    const timing = document.createElement('span');
    timing.className = 'challenge-trip';
    const medals = document.createElement('span');
    medals.className = 'challenge-medals';
    const [gold,silver] = medalTimes[challenge.id];
    medals.textContent = 'Gold ' + clock(gold) + ' · Silver ' + clock(silver);
    copy.append(title, description, timing, medals, action);
    button.append(art, copy);
    button.addEventListener('click', () => select(challenge));
    const group = groupFor(challenge);
    if (!groups.has(group)) {
      const section = document.createElement('section');
      const heading = document.createElement('h3');
      heading.textContent = group;
      section.append(heading);
      get('challenge-list').append(section);
      groups.set(group, section);
    }
    const section=groups.get(group);
    section.append(button);
    let link;
    if(challenge.id==='late-for-class'){
      link=document.createElement('a');
      link.className='quarry-approach';
      link.href='?view=quarry-trail&classRun=1';
      link.textContent='Travel to Quarry Trail · Ride from the apartments to START →';
      link.addEventListener('click',options.travel);
      section.append(link);
    }
    return {button, action, timing, link};
  }

  let filters, filter='All';
  function filterCards(value) {
    filter=value;
    dialog.querySelector('.challenge-intro').textContent=value==='Race & explore'?
      'Follow the arrows. The clock starts at the flags or on your first scooter pickup.':
      'Choose a challenge, then find your first stop from wherever you are on campus.';
    for (const [name,group] of groups) group.hidden=filter!=='All' && name!==filter;
    for (const tab of filters.children) tab.setAttribute('aria-pressed',String(tab.value===filter));
  }
  function buildFilters() {
    installCardStyles();
    filters=document.createElement('div');
    filters.className='challenge-filters';
    for (const [name,label] of [['All','All'],['Campus errands','Story'],['Race & explore','Arcade']]) {
      const tab=document.createElement('button');
      tab.type='button';
      tab.value=name;
      tab.textContent=label+' · '+challenges.filter(c=>name==='All'||groupFor(c)===name).length;
      tab.addEventListener('click',()=>filterCards(name));
      filters.append(tab);
    }
    get('challenge-list').before(filters);
  }
  function tripText(c,index) {
    const target=c.steps[index], origin=player?.();
    if(target.heist && index)return index+' of 5 pickups · '+clock(Math.max(0,c.limit+(game.active.bonus??0)-game.active.elapsed))+' left';
    if (target.heist) return 'Start anywhere · '+(options.touch?.()?'Tap to swap':'Press E to swap');
    let remaining=origin && Math.hypot(target.x-origin.x,target.z-origin.z);
    let label=index ? 'next stop' : target.interaction ? 'pickup' : 'start';
    if (target.chase) return game.pausedChase || game.target?.chasing ?
      'Pursuit in progress · The Strip' : 'Bike or scooter · Walgreens on The Strip';
    let prefix=origin ? distanceText(remaining)+' from '+label+' · ' : '';
    if (origin && target.roads) {
      const roads=makePath({points:target.roads});
      const nearest=nearestStation(roads,origin.x,origin.z);
      if (nearest?.dist<70) {
        const points=[[origin.x,origin.z],...routeFromStation(roads,nearest.at),...target.route];
        prefix=distanceText(makePath({points}).length)+' to '+label+' by road · ';
      }
    }
    if(index && c.sidequest)return prefix+'Leg '+index+' of '+(c.steps.length-1);
    if (index) return prefix+'Step '+(index+1)+' of '+c.steps.length;
    const length=c.steps.slice(1).reduce((total,step)=>total+makePath({points:step.route}).length,0);
    if (c.id==='late-for-class') return prefix+'4.3 km race';
    if (c.sidequest) return prefix+distanceText(length)+(c.foot?' sprint':' course');
    return prefix+distanceText(length)+(target.interaction?' delivery':target.inspect?' photo walk':' course');
  }

  function prepare(result, arcadeOnly=false) {
    if (!filters) buildFilters();
    const finished=result && find(result.id);
    const score=Boolean(finished?.sidequest && result.stats);
    dialog.classList.toggle('arcade-result',score);
    get('challenge-heading').textContent=score?finished.title:'Campus challenges';
    if (score) {
      resultBox.hidden=false;
      fillScorecard(resultBox,finished,result,restart,()=>{
        filter='All';
        prepare();
        cards.get(finished.id)?.button.focus();
      },()=>dialog.close());
      dialog.scrollTop=0;
      return;
    }
    resultBox.replaceChildren();
    prepareAlbum(result);
    let completed = 0;
    for (const challenge of challenges) {
      if (!cards.has(challenge.id)) cards.set(challenge.id, createCard(challenge));
      const { button, action, timing } = cards.get(challenge.id);
      const record = game.record(challenge.id);
      const current = game.active?.id === challenge.id;
      timing.textContent=tripText(challenge,current?game.active.step:game.checkpoint(challenge.id));
      if (record.finishes) completed++;
      const paused=challenge.id==='strip-chase' && game.pausedChase;
      const verb = current || paused || game.checkpoint(challenge.id) ? 'Continue' : record.finishes ? 'Replay' : 'Start';
      action.textContent = (verb==='Start' && challenge.sidequest && !challenge.steps[0].heist?'Find start':verb) + ' →';
      action.dataset.medal=record.medal??'';
      action.dataset.record = record.finishes
        ? '✓ '+record.medal+(record.bestSeconds ? ' · '+clock(record.bestSeconds) : '') : '';
      button.setAttribute('aria-label', [verb + ' ' + challenge.title, challenge.description.replace(/[.!]$/, ''),timing.textContent,action.dataset.record].filter(Boolean).join('. '));
      button.classList.toggle('is-current', current);
    }
    // Sort the arcade shelf only when the menu opens. Keep the current
    // event first, and keep each optional approach attached to its card.
    const origin=player?.();
    const proximity=c=>game.active?.id===c.id ? -1 : !origin || c.steps[0].heist ? 0 :
      Math.hypot(c.steps[0].x-origin.x,c.steps[0].z-origin.z);
    const arcade=groups.get('Race & explore');
    for (const c of challenges.filter(c=>groupFor(c)==='Race & explore').sort((a,b)=>proximity(a)-proximity(b))) {
      const card=cards.get(c.id);
      arcade.append(card.button);
      if(card.link)arcade.append(card.link);
    }
    const current=game.active && find(game.active.id);
    filterCards(finished ? groupFor(finished) : arcadeOnly || current?.sidequest ? 'Race & explore' : filter);
    dialog.scrollTop=0;
    get('flight-reward').textContent = game.flightUnlocked
      ? 'Flight unlocked · Use Fly to take off.'
      : 'Unlock flight · ' + game.completedCount + ' of ' + flightChallengeGoal + ' different challenges completed';
    get('challenge-total').textContent = completed + ' of ' + challenges.length + ' completed';
    get('leave-challenge').textContent=current?.sidequest?'End & explore':'Pause & explore';
    get('restart-challenge').textContent=current?.sidequest && game.active.step && !game.target.heist?'Retry from start':'Restart';
    get('leave-challenge').hidden = get('restart-challenge').hidden = !game.active;
    resultBox.hidden = !result;
    if (result) {
      const c = find(result.id);
      resultBox.textContent = '✓ ' + c.title + ' · ' + result.medal + ' medal' +
        (result.elapsed ? ' · ' + clock(result.elapsed) + (result.personalBest ? ' · Personal best!' : '') : '!') + (result.earnedFlight ? ' · Flight unlocked!' : '');
    }
  }

  let cue;
  function feedback(event) {
    const until=performance.now()+1350;
    cue={...event,until};
    if(Number.isFinite(event.split)){
      const delta=Math.abs(event.split).toFixed(1);
      cue.splitAt=until;
      cue.until+=1450;
      cue.comparison=delta==='0.0'?'Level with your best':delta+'s '+(event.split<0?'ahead of':'behind')+' best';
    }
  }
  const approach = createChallengeNavigation(canStand);
  let chasePickup, mapRoute, currentTarget, ridingRoute, chasing, authored, roads, directions, route, lastSearch, paintFrom = 0;
  function track(pose,mode) {
    const target = game.objective;
    hud.hidden = !pose || !target;
    if (hud.hidden) {
      cue=null;
      effects?.dispose();
      effects = null;
      chasePickup = currentTarget = route = mapRoute = lastSearch = null; paintFrom = 0;
      return;
    }
    const challenge = find(game.active.id);
    if (effects && effects.id!==challenge.id) { effects.dispose(); effects=null; }
    if (!effects && options.three && ['storm-field','game-day-chaos','seal-curse','floor-lava'].includes(challenge.id)) {
      effects=createChallengeScene(challenge.id,options);
      animate();
    }
    const sprint = challenge.id === 'smokeys-sprint';
    const startLine = sprint && game.active.step === 0;
    const origin = [pose.x,pose.z];
    // On foot, end at an available rental by the shop. Keep the actual
    // prankster in his lane, ready to take off as soon as Davy rides up.
    const oldPickup=chasePickup;
    let byShop=false;
    chasePickup=null;
    if (target.chase && !target.chasing && mode==='walk') {
      const [shopX,shopZ]=target.route[0];
      const parked=rides?.()??[];
      chasePickup=parked.find(r=>Math.hypot(r.x-shopX,r.z-shopZ)<14) ?? null;
      byShop=!!chasePickup;
      // Both rentals can have been taken on a previous playthrough.
      // In that case, pick up a ride locally before heading to the Strip.
      if (!byShop) {
        const gap=r=>Math.hypot(r.x-pose.x,r.z-pose.z);
        for (const ride of parked) {
          if (!chasePickup || gap(ride)<gap(chasePickup)) chasePickup=ride;
        }
      }
    }
    let scooter,readyToRide;
    if (target.heist) {
      if (mode!=='scooter') game.active.held=null;
      const moving=riders?.()??[];
      game.active.occupied=new Set(moving.map(r=>r.id));
      // Use the exact pickup that E or a tap will take. On multi-level
      // walks the closest scooter in plan view may be on the wrong floor.
      const nearby=options.nearbyScooter?.();
      readyToRide=nearby && !game.active.taken?.includes(nearby.id);
      scooter=readyToRide?nearby:heistSuggestion(game.active,pose,[...(rides?.()??[]),...moving]);
      if(readyToRide)game.active.suggested=scooter.id;
      target.x=scooter?.x??pose.x;
      target.z=scooter?.z??pose.z;
      target.sign=scooter?.occupied?'STEAL +6s':mode==='walk'?'RIDE':'SWAP';
      target.label=scooter?.occupied?'Steal a student’s scooter':game.active.step || mode==='scooter'?'Swap to a fresh scooter':'Grab your first scooter';
    }
    get('challenge-hud-title').textContent = challenge.title;
    const progress=target.heist ? game.active.step : game.active.step + 1;
    const guide=challenge.sidequest && arcadeGuide(challenge,game.active,mode==='bike'||mode==='scooter',options.touch?.(),scooter?.occupied);
    if(target.heist && options.nearbyScooter && !readyToRide){
      const verb=scooter?.occupied?'steal':mode==='walk'?'ride':'swap';
      guide.hint=(options.touch?.()?'Get close, then tap to ':'Get close, then press E to ')+verb;
    }
    get('challenge-hud-count').textContent = guide?guide.count:progress + '/' + challenge.steps.length;
    const bar=get('arcade-meter'), pulse=get('arcade-feedback');
    hud.classList.toggle('arcade-live',!!guide);
    bar.hidden=!guide;
    if (guide) {
      bar.className=guide.kind;
      bar.style.backgroundSize=(100/guide.segments)+'% 100%';
    }
    const now=performance.now();
    const warning=guide && (guide.kind==='danger'||guide.kind==='warm');
    if(cue && (cue.id!==challenge.id || cue.until<now || (!cue.bad && warning)))cue=null;
    pulse.hidden=!cue;
    if(cue){
      const split=cue.splitAt!=null && now>=cue.splitAt;
      pulse.className=(split ? cue.split>0 : cue.bad)?'penalty':'bonus';
      const label=split?cue.comparison:cue.label;
      if(pulse.textContent!==label)pulse.textContent=label;
    }
    get('challenge-next').textContent = chasePickup ? 'Grab a '+chasePickup.kind+(byShop ? ' by Walgreens' : ' for the chase') :
      target.chasing ? 'Catch the rider' : target.label;
    const cargo = get('challenge-cargo');
    cargo.hidden = !target.item || target.marker === 'pickup' || target.marker === 'chase';
    if (!cargo.hidden) cargo.textContent = cargoNames[target.item];

    // Mounting a scooter next to the pickup must replace the approach that
    // was plotted on foot, even when the rider hasn't moved a single metre.
    const riding = (mode==='bike' || mode==='scooter') && !(challenge.foot && game.active.step);
    const goal = chasePickup ?? target;
    const direct = Math.hypot(goal.x-pose.x, goal.z-pose.z);
    if (oldPickup !== chasePickup || target !== currentTarget || ridingRoute !== riding || target.chasing !== chasing) {
      currentTarget = target;
      ridingRoute = riding;
      chasing = target.chasing;
      const line = riding && target.rideRoute ? target.rideRoute : target.route;
      authored = makePath({points:line});
      roads = target.roads ? makePath({points:target.roads}) : null;
      directions = (target.directions ?? []).map(hint => ({
        at:nearestStation(authored,...hint.at).at, text:riding && hint.rideText || hint.text,
      }));
      route = lastSearch = null; paintFrom = 0;
    }
    let closest = route && nearestStation(route,...origin);
    const local = nearestStation(authored,...origin);
    // A detour or switching challenges can put a player anywhere in town. Find
    // a fresh approach on selection and when they stray from the current path.
    const trail=chasing && direct<=95 ? chaseTrail(target) : null;
    const onTrail=trail && nearestStation(trail,...origin);
    const following=onTrail && onTrail.dist<=15;
    if (startLine && onStartGrid(origin,target)) {
      route=authored;
      closest=local;
      lastSearch=null;
    } else if (following) {
      route=trail;
      closest=onTrail;
      lastSearch=null;
    } else if (chasing) {
      // After a detour, route to the nearest actual street node, then
      // continue along this lane to the waiting rider.
      const path=target.path, station=target.station%path.length;
      const join=path.segments.find(s=>s.start+s.length>=station);
      if (lastSearch?.join!==join || ((!closest || closest.dist>14) && Math.hypot(pose.x-lastSearch.x,pose.z-lastSearch.z)>8)) {
        const points=approach(origin,{route:[[join.ax,join.az]]},false,mode);
        lastSearch={join,points,x:pose.x,z:pose.z};
      }
      route=lastSearch.points.length ? makePath({points:[...lastSearch.points,[target.x,target.z]]}) : null;
      closest=route && nearestStation(route,...origin);
    } else if (target.heist || chasePickup) {
      const pickup=chasePickup ?? scooter;
      // Follow a rider directly. Keep a parked scooter's route fixed until
      // a new one is closer or we deviate from the suggested path.
      if (!pickup || pickup.occupied || direct<3.2) {
        route=closest=lastSearch=null;
      } else if (lastSearch?.id!==pickup.id || ((!closest || closest.dist>14) &&
          Math.hypot(pose.x-lastSearch.x,pose.z-lastSearch.z)>8)) {
        const points=parkedRideApproach(origin,pickup,mode,approach,canStand);
        lastSearch={id:pickup.id,x:pose.x,z:pose.z};
        route=points.length ? makePath({points}) : null;
        closest=route && nearestStation(route,...origin);
      }
    } else if (!lastSearch || ((!closest || closest.dist > 14) &&
        Math.hypot(origin[0]-lastSearch[0],origin[1]-lastSearch[1]) > 8)) {
      lastSearch=origin;
      const onCourse = sprint && !startLine;
      let points;
      paintFrom = 0;
      const onRoads = roads && nearestStation(roads,...origin);
      const launch = challenge.id==='game-ball' && pose.x< -758 && pose.z>376 && pose.z<437;
      if (onCourse || (!startLine && local && local.dist < (riding && target.rideRoute ? 8 : 4))) {
        points = onCourse ? target.route : routeFromStation(authored,local.at);
      } else if (onRoads && onRoads.dist < (launch ? 70 : 14)) {
        // A suggested ride by road, past the boost strips, then the usual way in.
        const turnaround = riding && target.turnBack && returnFromChase(pose,target.turnBack,roads);
        const ride = turnaround || routeFromStation(roads,onRoads.at);
        points = [origin,...ride,...target.route];
        // The Commons crossing is the first real turn, unlike incidental
        // connectors from an arbitrary spawn point to a nearby street.
        if (!launch && !turnaround) paintFrom = onRoads.dist;
      } else {
        points = approach(origin,target,startLine,riding ? mode : 'walk');
      }
      route = points.length > 1 ? makePath({points}) : null;
      closest = route && nearestStation(route,...origin);
    }

    // The map only needs the part ahead. Arrow spacing on the pavement
    // uses the longer, anchored path so it never slides under the wheels.
    mapRoute=chasing && closest ? routeFromStation(route,closest.at) : route?.points;
    const hint = local?.dist < 13 && directions.findLast(hint => hint.at <= local.at + 2);
    let text = hint?.text ?? '';
    const missedStrip=sprint && riding && !startLine &&
      (pose.x-target.x)*Math.sin(target.heading)+(pose.z-target.z)*Math.cos(target.heading)>0;
    if (missedStrip) {
      text='Missed the line. Loop back and cross it in the direction of the arrows.';
    } else if (startLine) {
      text = (mode === 'bike' || mode === 'scooter')
        ? 'Cross the line on Andy Holt in the direction of the boost strips.'
        : 'Pick up a bike or scooter by the Andy Holt start line, then ride across.';
    } else if (!route && direct > target.radius + 2) {
      text = 'Head toward the marker. A mapped route will appear near a connected path.';
    }
    if(guide)text=guide.hint;
    const meter=get('chase-gap');
    meter.hidden=!chasing || !riding;
    if (!meter.hidden) {
      meter.style.setProperty('--closing',Math.max(0,Math.min(1,(60-direct)/(60-target.radius))));
      meter.classList.toggle('close',target.reachable);
    }
    if (target.chase) {
      if (chasePickup) text=byShop ? 'Ride toward the briefcase to start the chase.' : 'Then ride to Walgreens on Cumberland.';
      else if (!riding) text=chasing ? 'Grab a ride to get back in the chase.' : 'Pick up a bike or scooter. He’ll wait for you.';
      else if (!chasing) text='Ride toward the briefcase to start.';
      else if (target.resuming) text='Start riding to resume the chase.';
      else if (direct>60 && target.speed<4) text='He’s slowed down. Follow the pin.';
      else if (target.reachable) text='Pull alongside for the grab!';
      else text=direct>48 ? 'Hit a boost to close the gap.' : 'Ride alongside to take the case.';
    }
    if (target.turnBack && riding && direct<42) text='Slow down and pull over by the professor.';
    const landing = mode === 'fly' && direct < 18;
    if (landing) text = 'Land to reach the marker on the ground.';
    const turn = get('challenge-turn');
    turn.hidden = !text || !!cue || (!guide && !target.chase && !startLine && !missedStrip && !landing && direct < target.radius + 1);
    if (!turn.hidden) turn.textContent = text;
    let aim = goal, remaining = direct;
    // Inside a block, give the distance to the actual rider. Following
    // the old approach distance here could send Davy back to the shop.
    if (!following && closest && direct > target.radius && route.length > .01) {
      aim = along(route, closest.at + (closest.dist > 8 ? 0 : 4));
      remaining = closest.dist + route.length - closest.at;
    }
    const angle = pose.yaw - Math.atan2(pose.x-aim.x, pose.z-aim.z);
    get('challenge-bearing').style.transform = 'rotate(' + angle + 'rad)';
    if(guide){
      if(guide.kind==='progress' && game.active.step && !target.heist) {
        const fraction=1-Math.min(1,remaining/Math.max(1,authored.length));
        guide.fill=(game.active.step-1+fraction)/guide.segments;
      }
      get('arcade-fill').style.transform='scaleX('+guide.fill+')';
    }
    get('challenge-distance').textContent = distanceText(remaining) + (following ? ' gap' : '');
    const timer = get('challenge-clock');
    timer.hidden = !challenge.timed && !game.active.step && !game.active.elapsed;
    const left = challenge.limit && Math.max(0,challenge.limit+(game.active.bonus??0)-game.active.elapsed);
    timer.classList.toggle('is-urgent',!!challenge.limit && left<15);
    if (guide && !game.active.step) {
      if(game.active.readyOrigin)timer.textContent=clock(challenge.limit??0);
      else if(target.heist)timer.textContent=challenge.limit+'s on pickup';
      else timer.textContent=challenge.limit?clock(challenge.limit).slice(0,-2)+' at start':'Clock off';
    } else if(guide && challenge.limit) timer.textContent=clock(left)+' left';
    else if (!timer.hidden) timer.textContent=game.active.assisted?'Bronze':clock(left??game.active.elapsed);
    if (challenge.cools && game.active.step > 0) {
      // Count down the coffee's heat; once it is gone, say so plainly.
      const left = challenge.cools - game.active.elapsed;
      timer.hidden = false;
      timer.textContent = left > 0 ? '☕ Hot · ' + clock(left) : '☕ Gone cold';
      timer.classList.toggle('is-cold', left <= 0);
    } else timer.classList.remove('is-cold');
  }
  get('restart-challenge').addEventListener('click', () => {
    if (game.active) restart(find(game.active.id));
  });
  get('leave-challenge').addEventListener('click', leave);
  let nextErrand;
  function receipt(event, recipient) {
    const challenge = find(event.id);
    get('delivery-heading').textContent = '✓ ' + challenge.title + ' complete';
    get('delivery-reply').textContent = [deliveryReplies[event.id], recipient].filter(Boolean).join(' — ');
    const errands = challenges.filter(activity => activity.steps.some(step => step.marker === 'handoff'));
    const index = errands.indexOf(challenge);
    nextErrand = [...errands.slice(index+1), ...errands.slice(0,index)].find(activity => !game.record(activity.id).finishes);
    get('next-errand').textContent = nextErrand ? 'Next · ' + nextErrand.title : 'More challenges';
    get('delivery-reward').hidden = !event.earnedFlight;
    get('delivery-receipt').hidden = false;
  }
  function dismissReceipt() {
    const panel = get('delivery-receipt');
    if (panel.contains(document.activeElement)) get('scene').focus({preventScroll:true});
    panel.hidden = true;
  }
  get('next-errand').addEventListener('click', () => {
    if (nextErrand) select(nextErrand);
    else get('challenges-button').click();
  });
  return { dialog, prepare, track, feedback, animate, capture, receipt, dismissReceipt,
    get chasePickup() { return chasePickup; },
    get mapRoute() { return mapRoute; }, get route() { return route?.points; }, get paintFrom() { return paintFrom; } };
}
