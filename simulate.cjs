// node simulate.cjs [samples per row] [seed] > results.csv
const vm = require('node:vm');
const read = f => require('node:fs').readFileSync(__dirname+'/'+f,'utf8');
const core = require('./load-game.cjs');
const count = Number(process.argv[2] || 500);
let seed = Number(process.argv[3] || 20260701);
if (!Number.isSafeInteger(count) || count<1 || !Number.isSafeInteger(seed)) throw Error('Invalid count or seed');
const rng = Object.create(Math);
rng.random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const noop = ()=>{};
const nodes = {};
const element = id => nodes[id] ??= {style:{},classList:{add:noop, remove:noop},addEventListener:noop};
const dom = {getElementById:element,querySelector:element,querySelectorAll:()=>[],addEventListener:noop};
// Run the actual game code with a local DOM, timers and RNG.
vm.compileFunction(['const matchMedia=()=>({matches:false,addEventListener:noop});',read('data/items.js'),read('data/balance.js'),core,
  '('+simulate.toString()+')();'].join('\n'),
  ['document','window','setTimeout','setInterval','Math','noop','count','emit'])
  (dom,{},noop,noop,rng,noop,count,console.log);

function simulate(){
  const wear = wearSlot, recalc = recalcMaxHp, hit = strike;
  let landed, minimal, broken;
  strike = function(att,def,...args){
    const hp=def.hp;
    hit(att,def,...args);
    if(att===player && hp>def.hp){
      landed++;
      if(hp-def.hp===1) minimal++;
    }
  };
  addLog = renderBattleScreen = save = resetTurnDeadline = wearSlot = recalcMaxHp = noop;
  fighterName = ()=>'';
  let outcome;
  victory = ()=>{outcome=1; enemy=null};
  defeat = ()=>{outcome=-1; enemy=null};
  const turn = document.getElementById('fightBtn').onclick;
  const templates = new Map(SHOP_TABLE.map(t=>[t.id,t]));
  getTemplate = id=>templates.get(id)||null;
  const names = ['str','agi','intu','end'];
  const originalBonus = getEquipBonus;
  // Fixed durability allows caching within a fight.
  getEquipBonus = ()=>player.cached || originalBonus();
  function profile(level,main,gear,upg=0,weaponType=''){
    let points=12+AP_REWARDS[level][0];
    for(let i=0;i<level;i++) points+=AP_REWARDS[i].slice(0,XP_TABLE[i].length).reduce((a,b)=>a+b,0);
    const p=player={name:main,level,fatigue:0,str:1,agi:1,intu:1,end:1,equipment:{}};
    const secondary=main==='end'?'str':'end';
    p[main]+=Math.ceil(points*0.65);
    p[secondary]+=Math.floor(points*0.35);
    syncEndurance();
    const pool=SHOP_TABLE.filter(t=>checkMinLevel(t)&&checkRequirements(t).ok);
    if(gear) for(const slot of SLOTS){
      if(slot==='shield' && getTemplate(p.equipment.weapon?.id)?.twoHand) continue;
      const score=t=>slot==='weapon'?t.dmgMin+t.dmgMax:t.price;
      const best=pool.filter(t=>t.slot===slot && (slot!=='weapon'||!weaponType||t.type===weaponType))
        .sort((a,b)=>score(b)-score(a))[0];
      if(best) p.equipment[slot]={id:best.id,dur:getMaxDurability(best),upg:slot==='weapon'?upg:0};
    }
    p.cached=originalBonus();
    p.hp=p.maxHp=50+(p.end+p.cached.end)*6+p.cached.hpFlat;
    return p;
  }
  function mirror(p){
    player=p;
    const wr=getWeaponRange(p);
    player=null;
    const bot={...p,baseStats:p,equipMap:p.equipment,equipBonus:p.cached,dmgMin:wr.min,dmgMax:wr.max};
    for(const key of names) bot[key]+=p.cached[key];
    return bot;
  }
  function duel(a,b,mode){
    outcome=0;
    player={...a,dailyProgress:{}};
    if(mode==='wear'){
      player.equipment=structuredClone(a.equipment);
      player.cached=null;
    }
    enemy=b?{...b}:mode==='pvp'?makePvPEnemy():getBossConfig(currentLocation)?makeBossEnemy():makeEnemy();
    if(!enemy) throw Error([currentLocation,player.level,player.name,battlePower(player)]);
    combatState={dodgeBoost:0}; battleRounds=0; skillState=null;turnDeadline=Infinity;
    initSkillState();
    
    while(!outcome && battleRounds<500){
      const n=maxBlockZones();
      attackZones=maxAttackZones()===2?randomTwoZones():[randomZone()];
      blockZones=[];
      while(blockZones.length<n){
        const z=randomZone();
        if(!blockZones.includes(z)) blockZones.push(z);
      }
      if(skillState && mode!=='passive'){
        for(let i=0;i<3;i++) if(canUseSkill(i)){skillState.selectedSkill=moveDeck(player)[i];break}
      }
      turn();
      if(!Number.isFinite(player.hp)|| (enemy&&!Number.isFinite(enemy.hp))) throw Error('Invalid HP');
    }
    if(player.equipment.weapon?.dur===0) broken++;
    return [outcome,battleRounds];
  }
  emit('level,mode,location,build,opponent,weapon,upgrade,slots,hp,fights,wins,losses,capped,meanRounds,p50,p90,landed,oneDamage,brokenWeapon');
  function row(a,mode,loc,b=null){
    landed=minimal=broken=0;
    wearSlot=mode==='wear'?wear:noop;
    recalcMaxHp=mode==='wear'?recalc:noop;
    currentLocation=loc;
    let wins=0,losses=0,total=0;
    const rounds=[];
    for(let i=0;i<count;i++){
      const [result,r]=duel(a,b,mode);
      wins+=result===1; losses+=result===-1; total+=r; rounds.push(r);
    }
    rounds.sort((x,y)=>x-y);
    emit([a.level,mode,loc,a.name,b?.name||'bot',a.equipment.weapon?.id||'-',
      a.equipment.weapon?.upg||0,Object.keys(a.equipment).length,a.hp,count,wins,losses,
      count-wins-losses,(total/count).toFixed(2),rounds[Math.ceil(count*.5)-1],rounds[Math.ceil(count*.9)-1],landed,minimal,broken].join(','));
  }
  if(process.argv[4]==='pairs'){
    const singles=SHOP_TABLE.filter(t=>t.slot==='weapon' && !t.twoHand);
    for(const right of singles) for(const left of singles){
      const p=profile(MAX_LEVEL,'str',false);
      // Equal stat fixture. Both sides use the same primary, no armor or skills.
      const total=names.reduce((sum,k)=>sum+p[k],0);
      for(const k of names) p[k]=Math.floor(total/4);
      p.str+=total%4;
      const make=(second,name)=>{
        player={...p,name,equipment:{weapon:makeItemInstance(right.id),shield:makeItemInstance(second)},cached:null};
        player.cached=originalBonus();
        player.hp=player.maxHp=50+(player.end+player.cached.end)*6+player.cached.hpFlat;
        return player;
      };
      const pair=make(left.id,left.id), guard=make('p_s_legkiy_krugly','guard');
      row(pair,'pairFirst','duel',mirror(guard));
      row(guard,'guardFirst','duel',mirror(pair));
    }
    return;
  }
  for(let l=0;l<=MAX_LEVEL;l++){
    const bare=names.map(k=>profile(l,k,false));
    const bots=bare.map(mirror);
    for(const a of bare) for(const b of bots) row(a,'bare','duel',b);
    for(const k of names){
      const a=profile(l,k,true);
      for(const loc of LOCATIONS) if(l>=loc.minLevel) row(a,'auto',loc.id);
      row(a,'passive','arena');
      row(a,'pvp','arena');
      if(a.equipment.weapon) for(const u of [3,5]) row(profile(l,k,true,u),'upgrade','arena');
      for(const type of new Set(SHOP_TABLE.filter(t=>t.slot==='weapon').map(t=>t.type))){
        const p=profile(l,k,true,0,type);
        if(p.equipment.weapon) row(p,'weapon','arena');
      }
    }
  }
  for(let l=0;l<=MAX_LEVEL;l++) for(const k of names) row(profile(l,k,true),'wear','arena');
  for(let l=0;l<=MAX_LEVEL;l++){
    const profiles=names.map(k=>profile(l,k,true));
    const opponents=profiles.map(mirror);
    for(const a of profiles) for(const b of opponents) row(a,'equipped','duel',b);
  }
}
