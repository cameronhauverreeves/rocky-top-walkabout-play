import { examLeadCap } from './seal-curse.js';
import { medalTimes } from './campus-sidequests.js';
import { storyTime as clock } from './campus-story.js';
import { challengeBadge } from './challenge-cards.js';

// Each event teaches a single decision. Keep the target, navigation and
// clock in place while the short hint changes with the player's situation.
export function arcadeGuide(challenge, run, riding, touch, occupied) {
  const {id,steps}=challenge;
  const {step,curse,heat=0}=run;
  const target=steps[step];
  const sprint=touch?'Push fully to sprint':'Hold Shift to sprint';
  const total=steps.length-(target.heist?0:1);
  const guide={count:run.readyOrigin?'READY':step||target.heist ? step+'/'+total : 'START',
    fill:step/total,segments:total,kind:'progress',hint:''};
  if (run.readyOrigin) guide.hint='Move to start the clock';
  else if (target.heist) {
    const verb=occupied?'Steal':riding?'Swap':'Ride';
    const button=touch?'Tap '+verb:'Press E to '+verb.toLowerCase();
    guide.hint=button+(occupied?' · +6s':' · Steals give +6s');
  } else if (id==='storm-field') {
    guide.hint=!step ? (riding?'Hop off at the flags':sprint+' · Dodge the vests') : 'Skim gold −1s · Red tag +6s';
  } else if (id==='game-day-chaos') {
    guide.hint=!step ? (riding?'Dodge the fans before kickoff':sprint+' or find a ride') : 'Skim gold +1s · Hit red −4s';
  } else if (id==='late-for-class') {
    guide.hint=!riding ? 'Find a scooter for the 4.3 km ride' :
      !step ? 'Ride through START to race' : target.timeGate ? 'Between the flags +5s' : 'Up the Hill steps to Ayres!';
  } else if (id==='floor-lava') {
    if(!step) guide.hint='Stay on pavement · Grass heats up';
    else {
      guide.fill=heat;
      guide.kind=heat>.6?'danger':heat>0?'warm':'cool';
      guide.hint=heat>0 ? 'Heat '+Math.ceil(heat*100)+'% · '+(run.cooling?'Cooling down':'Get off grass!') :
        run.singed ? 'Cool again · Finish this leg' :
        (riding ? (touch?'Hop':'J') : (touch?'Jump':'Space'))+' over grass · Clean −2s';
    }
  } else if (id==='seal-curse') {
    if (!curse) guide.hint=(riding?'Keep riding':sprint)+' · Outrun the exams';
    else {
      const lead=Math.ceil(curse.gap)+' m';
      guide.fill=curse.gap/examLeadCap;
      guide.kind=curse.breakLeft>0?'ice':curse.urgent?'danger':curse.rushing?'warm':'cool';
      guide.hint=curse.breakLeft>0 ? 'Exams frozen · '+Math.ceil(curse.breakLeft)+'s' :
        curse.urgent ? 'Exams '+lead+' back! '+(riding?'Go!':touch?'Sprint!':'Shift!') :
        curse.rushing ? 'Exam rush! · '+lead+' lead' : 'Exams '+lead+' behind · '+(step===1?'Freeze at bridge':'Keep going');
    }
  }
  return guide;
}

const lossTitles={
  'scooter-heist':'Time’s up!',
  'seal-curse':'The exams caught you!',
  'game-day-chaos':'Missed kickoff!',
  'late-for-class':'Missed the bell!'
};
export function reportLines(challenge, result) {
  const {elapsed,bonus,step,clean,burns,dodges,tags}=result.stats;
  const id=challenge.id, cleared=result.failed?Math.max(0,step-1):challenge.steps.length-1;
  const counted=(n,label)=>n+' '+label+(n===1?'':'s');
  const details={
    'scooter-heist':[(result.failed?step:5)+' of 5 scooters',bonus/6+' stolen · +'+bonus+'s'],
    'storm-field':[counted(dodges,'clean dodge'),counted(tags,'tag')+' · +'+6*tags+'s'],
    'game-day-chaos':[counted(dodges,'clean dodge'),counted(tags,'hit')+' · −'+4*tags+'s'],
    'floor-lava':[clean+' of 5 cool legs',counted(burns,'overheat')+' · +'+5*burns+'s'],
    'late-for-class':[bonus/5+' of 6 bonuses','+'+bonus+'s before the bell'],
    'seal-curse':[cleared?'Bridge freeze earned':'Missed the freeze',result.failed?'Caught by exams':'Closest call · '+Math.ceil(result.stats.tightest)+' m']
  }[id];
  const [gold,silver]=medalTimes[id];
  const next=elapsed>silver?silver:gold;
  const tip=result.failed ? {
    'scooter-heist':'Swap without getting off. Look for passing riders to earn 6 extra seconds.',
    'game-day-chaos':'Try the bike at Hodges. Give the fans room around tight turns.',
    'late-for-class':'Hit boost strips on the straights. Take corners wide if you need to.',
    'seal-curse':cleared?'Keep moving up the Hill. Sprint during exam rushes.':'Keep moving! Cross the bridge to freeze the exams for 4 seconds.'
  }[id] : result.medal==='Gold' ? (result.personalBest?'You beat the Gold target of '+clock(gold)+'!':'Best time · '+clock(result.bestSeconds)) :
    'Save '+(Math.max(1,Math.ceil(10*(elapsed-next)))/10)+'s for '+(next===gold?'Gold':'Silver')+' · '+clock(next);
  return {details,tip,title:result.failed?lossTitles[id]:result.medal+' medal'};
}

export function fillScorecard(box,challenge,result,retry,more,explore) {
  const {details,tip,title}=reportLines(challenge,result);
  box.replaceChildren();
  function add(parent,tag,cls,text) {
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    parent.append(node);
    return node;
  }
  const hero=add(box,'div','arcade-hero','');
  const art=add(hero,'img','arcade-mark','');
  art.src=challengeBadge(challenge.id);
  art.alt='';
  const score=add(hero,'div','arcade-score','');
  add(score,'span','arcade-rank',title);
  add(score,'strong','arcade-time',clock(result.stats.elapsed));
  const improvement=result.previousBest-result.stats.elapsed;
  const pb=improvement>=.1?'Best by '+improvement.toFixed(1)+'s':'Personal best';
  add(score,'span','arcade-caption',result.failed?'On the clock':result.personalBest?pb:'Finish time');
  const row=add(box,'div','arcade-stats','');
  for(const detail of details)add(row,'span','',detail);
  add(box,'p','arcade-tip',tip);
  if(result.earnedFlight)add(box,'p','arcade-wings','Flight unlocked! Use Fly to take off.');
  const buttons=add(box,'div','arcade-actions','');
  const primary=challenge.id==='scooter-heist'?'Play again here':'Retry from start';
  for(const [label,action] of [[primary,()=>retry(challenge)],['All challenges',more],['Explore',explore]]) {
    const button=add(buttons,'button','',label);
    button.type='button';
    button.addEventListener('click',action);
  }
}
