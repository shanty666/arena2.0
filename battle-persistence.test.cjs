const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const log={children:[],replaceChildren(){this.children=[]},appendChild(n){this.children.push(n)}};
const game=vm.createContext({document:{getElementById:()=>log,createElement:()=>({dataset:{}})}});
vm.runInContext(`
const player={name:'Hero',hp:0,maxHp:100},enemy0={name:'Enemy',hp:45,maxHp:100},ally={name:'Ally',hp:60,maxHp:80};
let enemy=enemy0,currentLocation='arena',isDuel=false,battleRounds=9,turnDeadline=30000,battleRecording=true;
let attackZones=['head'],blockZones=['belly'],battleEvents=['round 9'],skillState={p:{ready:[Infinity,8],next:10},selectedSkill:1};
let combatState={xp:new Map([[enemy0,{hp:100,damage:55,factor:1}]]),damage:[55,100],questActed:true,firstCoins:10};
const LOCATIONS=[{id:'arena'}],BOT_LEVELS=[{name:'Master'}],botBrains=new WeakMap();
botBrains.set(enemy0,{level:BOT_LEVELS[0],trait:'Tactician',state:{ready:[Infinity]},history:new WeakMap([[player,[{hits:['head'],blocks:[],damage:10}]]]),lastAttacker:player});
const arena13={snapshot:()=>({active:'group',selected:'group',match:{seconds:60,unarmed:true},used:true}),restore(s){this.record=s}};
let roster=[player,ally,enemy0];
const exchanges={active:true,fighters:()=>roster,snapshot:ref=>({ours:[0,1],foes:[2],pairs:[{a:0,b:2,from:ref(enemy),until:31000}],own:0}),restore(s,get,shared){this.record=s;this.rival=get(s.pairs[0].from);this.shared=shared;roster=[get(0),get(1),get(2)]}};
`,game);
vm.runInContext(fs.readFileSync(__dirname+'/modules/combat/persistence.js','utf8'),game);
vm.runInContext(`
const raw=JSON.stringify(captureBattle()),saved=JSON.parse(raw);
enemy=null;skillState=null;player.hp=25;combatState={};battleRecording=false;
restoreBattle(saved);
globalThis.result={zeroHp:player.hp,level:botBrains.get(enemy).level===BOT_LEVELS[0],
 ready:skillState.p.ready[0]===Infinity,botReady:botBrains.get(enemy).state.ready[0]===Infinity,
 xp:combatState.xp.get(enemy).damage,history:botBrains.get(enemy).history.get(player)[0].damage,
 target:botBrains.get(enemy).lastAttacker===player,pair:exchanges.rival===enemy,shared:exchanges.shared===skillState.p,
 from:exchanges.record.pairs[0].from,deadline:turnDeadline,round:battleRounds,used:arena13.record.used};
`,game);
assert.deepEqual(JSON.parse(JSON.stringify(game.result)),{zeroHp:0,level:true,ready:true,botReady:true,xp:55,history:10,target:true,pair:true,shared:true,from:2,deadline:30000,round:9,used:true});
assert.throws(()=>vm.runInContext('restoreBattle({version:0})',game),/сохранённого боя/);
assert.throws(()=>vm.runInContext('restoreBattle({...saved,deadline:null})',game),/сохранённого боя/);
console.log('PASS battle checkpoint: exact references, XP contribution, per-bot memory, consumed one-shot skill, fallen hero and pending action.');
