// node arena.test.cjs [repetitions] [--fists]. Real combat and pair timers, deterministic clock, no DOM rendering.
const assert=require('node:assert/strict');
const read=f=>require('node:fs').readFileSync(__dirname+'/'+f,'utf8');
const noop=()=>{}, node={style:{},classList:{add:noop,remove:noop},addEventListener:noop,removeAttribute:noop,querySelector:()=>node};
const document={getElementById:()=>node,querySelector:()=>node,querySelectorAll:()=>[],addEventListener:noop};
const count=Number(process.argv[2]||10);
assert.ok(Number.isSafeInteger(count)&&count>0);
const src=read('modules/combat/exchanges.js');
const pairs=src.slice(0,src.indexOf(' function closePanels()'))+`
 render=paint=syncDock=noop;docked=()=>true;
 return {tick,game:()=>game,resolve,begin,`+src.slice(src.indexOf('start,submit,center,paint,channel')).replace('center,','');
const game=require('./load-game.cjs').replace(/^const exchanges=.*$/m,'const arena13={seconds:60,mode:"",end:noop};');
require('node:vm').compileFunction([read('data/items.js'),read('data/balance.js'),
 'const matchMedia=()=>({matches:false,addEventListener:noop});',game,pairs,
 '('+run.toString()+')();'].join('\n'),['document','window','setTimeout','setInterval','noop','Math','Date','count','assert','fistGroups'])
 (document,{},noop,noop,noop,Object.create(Math),{now:()=>0},count,assert,process.argv.includes("--fists"));

function run(){
 let seed=7001,t=0,outcome;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 Date.now=()=>t;
 const items=new Map(SHOP_TABLE.map(x=>[x.id,x]));
 getTemplate=id=>items.get(id)||null;
 renderHome=wearSlot=save=recalcMaxHp=renderBattleScreen=addLog=chatSave=chatAdd=switchChatTab=showTotals=pushHistory=noop;
 chatLoad=()=>[];
 fighterName=()=>'';
 getFatigueLevel=()=>({dmgMult:1,dodgeMult:1});
 victory=()=>{outcome=1};defeat=()=>{outcome=0};
 const groups={};
 function record(key,rounds){
   const row=groups[key]??={wins:0,rounds:[]};
   row.wins+=outcome;row.rounds.push(rounds);
 }
 function hero(level,ap,style,outfit,upg){
   const b=generateBot({level,ap},{ap,style,outfit,upg});
   player={...b.baseStats,level,ap,equipment:b.equipMap,moves:b.moves,hp:b.hp,maxHp:b.hp,dailyProgress:{}};
   combatState={dodgeBoost:0,damage:[0,0]};battleRounds=0;
 }
 function action(pattern){
   const deck=moveDeck(player);
   const skill=deck.find(id=>!waitForMove(player,id,battleRounds+1)&&(id!==17||player.hp<player.maxHp*.8));
   const fixed=pattern==='fixed'||(pattern==='change'&&battleRounds<5);
   const hits=fixed?ZONES:pattern==='change'?ZONES.slice().reverse():randomTwoZones();
   const blocks=fixed?ZONES.slice().reverse():pattern==='change'?ZONES:randomTwoZones();
   if(pattern==='random'&&maxBlockZones()===3){
     const rest=ZONES.filter(z=>!blocks.includes(z));
     blocks.push(rest[Math.floor(Math.random()*rest.length)]);
   }
   return {hits:hits.slice(0,maxAttackZones()),blocks:blocks.slice(0,maxBlockZones()),skill};
 }
 for(let level=1;level<=5;level++)for(const style of Object.keys(BOT_PATHS)){
  for(const ap of [0,XP_TABLE[level].length-1])for(let i=0;i<count;i++){
   for(const [outfit,upg] of [['bare',0],['partial',0],['full',0],['full',3]]){
    arena13.mode='duel';arena13.unarmed=false;
    hero(level,ap,style,outfit,upg);
    enemy=makePvPEnemy();if(!enemy){console.warn('miss duel',level,ap,style,outfit,upg);continue;}
    const band=duelBand(battlePower(player),battlePower(enemy));assert.ok(band);
    initSkillState();
    const pattern=['random','fixed','change'][i%3];
    while(player.hp>0&&enemy.hp>0){
     const choice=action(pattern);
     battleRounds++;
     resolveMoves(choice,botAction(enemy,player));
     assert.ok(battleRounds<200&&Number.isFinite(player.hp+enemy.hp));
    }
    outcome=Number(player.hp>0);
    if(pattern==='random')for(const key of [band,style,level,botMind(enemy).level.name])record('random '+key,battleRounds);
    for(const key of ['duel',band,pattern,style,botMind(enemy).level.name,level,outfit+upg,ap?'late':'early'])record(key,battleRounds);
   }
   for(const size of [2,3]){
    arena13.mode='group';arena13.unarmed=fistGroups;
    hero(level,ap,style,'full',0);
    if(fistGroups)player.hp=player.maxHp=50+6*player.end;
    const lineup=balancedGroup(player,size);if(!lineup){console.warn('miss group',size,level,ap,style);continue;}
    if(fistGroups){
      assert.ok(isUnarmedBattle());
      assert.ok([...lineup.ours,...lineup.theirs].every(b=>!Object.keys(b.equipMap).length));
      assert.equal(weaponAt(player),null);
    }
    enemy=lineup.theirs[0];initSkillState();outcome=.5;t=0;
    exchanges.start({...lineup,own:0});
    while(exchanges.active){
     t+=250;exchanges.tick();
     if(!exchanges.active)break;
     assert.ok(t<1800000,'group timeout');
     if(player.hp<=0||t%4000)continue;
     const options=exchanges.game().pairs.filter(p=>p.a===player&&p.b.hp>0&&p.from!==player);
     const p=options.find(q=>q.from)||options.find(q=>q.ready<=t);
     if(!p)continue;
     enemy=p.b;skillState=p.state;
     const choice=action('random');
     if(p.from)exchanges.resolve(p,choice,t);else exchanges.begin(p,player,choice,t);
    }
    record('group'+size,battleRounds);
   }
  }
 }
 assert.equal(groups.duel.rounds.length,240*count);
 for(const size of [2,3])assert.equal(groups["group"+size].rounds.length,60*count);
 for(const [key,r] of Object.entries(groups)){
   const a=r.rounds.sort((a,b)=>a-b),n=a.length;
   console.log(key,n,(100*r.wins/n).toFixed(1),a[Math.floor(n*.5)],a[Math.floor(n*.9)]);
 }
}
