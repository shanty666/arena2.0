const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),nodes={},node=id=>nodes[id]??={dataset:{},replaceChildren(){this.innerHTML=''}};
let saves=0,logs=0,started=null;
const g=vm.createContext({window:{},player:null,enemy:null,currentTab:'city',currentLocation:'forest',
 document:{getElementById:node,querySelectorAll:()=>[]},esc:String,arena13:{waiting:false,gates(){g.currentTab='fight';g.currentLocation='forest'}},
 exchanges:{active:false},saveSessionActive:()=>true,save:()=>{saves++},renderLocationTabs:()=>{},ownsHouse:()=>false,
 switchTab:t=>{g.currentTab=t},switchLocation:t=>{g.currentLocation=t},startLocationBattle:n=>{started=n;g.enemy={name:n,location:g.currentLocation}},
 housingAmount:r=>g.player.housingResources?.[r]||0,forestBeast:e=>e?.location==='forest'?(/кабан/i.test(e.name)?'boar':/рыс/i.test(e.name)?'lynx':/медвед/i.test(e.name)?'bear':''):'',addLog:()=>{logs++}});
vm.runInContext(read('modules/city-stories.js')+';globalThis.newStories=cityStories2;',g);
vm.runInContext(read('modules/living-city.js')+';globalThis.oldStories=livingCity;',g);
const c=g.newStories,old=g.oldStories;
function makeHero(level=3){return {name:'Hero',level,money:777,exp:1234,equipment:{},inventory:[{id:'sample'}],housingResources:{pine:1,stone:1},cityStories:{lantern:3,letter:3,order:3,bell:3,merchant:3},lanternMystery:'done',lanternMysteryEnding:'confess'};}
function stage(id){return c.stage(c.stories.find(s=>s.id===id));}
function expect(id,s){assert.equal(stage(id),s,id);}
function act(id,tab,next){g.currentTab=tab;assert.equal(c.action(id,next),true,id+':'+next);}
function gate(){g.currentTab='fight';g.currentLocation='forest';}
function victory(name,location,duel=false,boss=false){return c.victory({name,location,isBoss:boss},duel);}
function snapshot(){return JSON.stringify({money:g.player.money,exp:g.player.exp,inventory:g.player.inventory,housing:g.player.housingResources,old:g.player.cityStories});}
for(let level=0;level<=3;level++){g.player=makeHero(level);for(const s of c.stories)assert.equal(c.stage(s),level>=s.level?'offer':null);}
g.player=makeHero();const economy=snapshot();assert.equal(old.storyCount(),6);
assert.equal(c.action('boar','hunt'),false);assert.equal(c.canHunt('Кабан-секач','forest'),false);
act('boar','tavern','tracks');g.currentTab='tavern';assert.equal(c.action('boar','hunt'),false);gate();act('boar','fight','hunt');assert.ok(c.canHunt('Кабан-секач','forest'));assert.equal(c.canHunt('Кабан-секач','caves'),false);assert.equal(victory('Древень','forest'),false);assert.equal(victory('Кабан-секач','forest',true),false);assert.equal(victory('Кабан-секач','arena'),false);
assert.equal(c.startHunt('boar'),true);assert.equal(started,'Кабан-секач');assert.equal(c.startHunt('boar'),false);g.enemy=null;
let before=saves;assert.equal(victory('Кабан-секач','forest'),true);assert.equal(saves,before);expect('boar','return');assert.equal(victory('Кабан-секач','forest'),false);assert.equal(c.canHunt('Кабан-секач','forest'),false);act('boar','tavern','neighbors');expect('boar','done');assert.equal(c.action('boar','pantry'),false);assert.equal(old.storyCount(),7);
// Peaceful lynx route after selecting and abandoning hunt. No duplicate counters.
act('lynx','tavern','marks');act('lynx','forge','choose');gate();act('lynx','fight','hunt');act('lynx','fight','peace');act('lynx','fight','report');act('lynx','hall','record');assert.equal(old.storyCount(),8);assert.match(c.history(),/не вступая в бой/);
act('shield','hall','smith');act('shield','forge','hunt');gate();assert.equal(c.canHunt('Лесной медведь','forest'),true);assert.equal(victory('Лесной медведь','forest',false,true),false);assert.equal(victory('Лесной медведь-вожак','forest'),true);act('shield','forge','return');act('shield','hall','memory');assert.equal(old.storyCount(),9);assert.ok(!old.titles().includes('Хранитель историй'));
act('echo','mine','talk');act('echo','tavern','choose');gate();act('echo','fight','peace');act('echo','mine','hunt');gate();assert.equal(c.startHunt('echo'),true);assert.equal(g.currentLocation,'caves');assert.equal(started,'Пещерный паук');g.enemy=null;assert.equal(victory('Пещерный тролль','caves'),false);assert.equal(victory('Летучая мышь-вампир','caves'),true);act('echo','hall','record');assert.equal(old.storyCount(),10);assert.ok(old.titles().includes('Хранитель историй'));
act('bench','carpenter','pine');g.currentTab='lumber';g.player.housingResources.pine=0;assert.equal(c.action('bench','design'),false);g.player.housingResources.pine=1;act('bench','lumber','stone');act('bench','mine','design');act('bench','carpenter','dedicate');act('bench','carpenter','travelers');assert.equal(old.storyCount(),11);assert.equal(old.titles().filter(x=>x==='Хранитель историй').length,1);assert.equal(old.points(),5);assert.equal(snapshot(),economy);assert.equal(c.completed().length,5);assert.equal(c.events().length,5);assert.equal(c.action('bench','travelers'),false);
g.player=JSON.parse(JSON.stringify(g.player));assert.equal(old.storyCount(),11);assert.equal(old.titles().filter(x=>x==='Хранитель историй').length,1);assert.match(c.history(),/камень/);assert.match(c.history(),/Герой исследовал пещеру после боя/);
// Alternate choices, independent progress. Test all remaining endings separately.
g.player=makeHero();act('boar','tavern','tracks');gate();act('boar','fight','hunt');assert.equal(victory('Кабан-секач','forest'),true);act('boar','tavern','pantry');assert.match(c.history(),/кладовую/);
act('lynx','tavern','marks');act('lynx','forge','choose');gate();act('lynx','fight','peace');act('lynx','fight','hunt');assert.equal(victory('Рысь','forest'),true);act('lynx','hall','record');assert.match(c.history(),/одолел рысь/);
act('shield','hall','smith');act('shield','forge','hunt');assert.equal(victory('Лесной медведь','forest'),true);act('shield','forge','return');act('shield','hall','veteran');assert.match(c.history(),/вернули память/);
act('echo','mine','talk');act('echo','tavern','choose');gate();act('echo','fight','hunt');act('echo','fight','peace');act('echo','mine','report');act('echo','hall','record');assert.match(c.history(),/безопасной выработке/);
act('bench','carpenter','stone');act('bench','mine','pine');act('bench','lumber','design');act('bench','carpenter','dedicate');act('bench','carpenter','elders');assert.match(c.history(),/сосна/);assert.match(c.history(),/старым жителям/);assert.equal(old.storyCount(),11);assert.equal(snapshot(),economy);
console.log('PASS five stories, all paths and endings, level gates, wrong targets/actions, atomic clue, real 9/10/11 title, no duplicated or extra reward, old progress and resource ownership unchanged');
