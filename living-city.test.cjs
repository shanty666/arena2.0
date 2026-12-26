const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const context=vm.createContext({window:{},player:null});
vm.runInContext(fs.readFileSync("modules/living-city.js","utf8")+";window.city=livingCity;",context);
const city=context.window.city;
const board=Array(64).fill(0);
board[42]=1; board[35]=-1; board[49]=1;
const first=city.moves(board,1);
assert.deepEqual(JSON.parse(JSON.stringify(first)),[{i:42,j:28,k:35}],"взятие обязательно");
city.apply(board,first[0]);
assert.equal(board[35],0);
board[21]=-1;
const second=city.moves(board,1,28);
assert.equal(second[0].j,14);
city.apply(board,second[0]);
assert.equal(board[21],0);
board.fill(0);board[10]=1;
const crown=city.moves(board,1).find(m=>m.j===1);
city.apply(board,crown);assert.equal(board[1],2);
assert.equal(city.points({}),0);
assert.equal(city.points({cityStories:{lantern:3,letter:2,order:99}}),1);
assert.deepEqual(Array.from(city.titles({cityStories:{lantern:3,letter:3,order:3},tavernGames:10})),["Добрый сосед","Уважаемый горожанин","Завсегдатай таверны"]);
console.log("Живой город: обязательное взятие, цепочка, дамка, репутация и титулы OK");

// Сюжетное продолжение: старые пять поручений, репутация и экономика неизменны.
const dom={},node=id=>dom[id]??={dataset:{},replaceChildren(){this.innerHTML=''}};
let saves=0;
Object.assign(context,{document:{getElementById:node,querySelectorAll:()=>[]},
 player:{name:'Hero',level:0,money:10,exp:0,equipment:{},cityStories:{lantern:2}},
 enemy:null,exchanges:{active:false},arena13:{waiting:false},currentTab:'hall',currentLocation:'forest',
 saveSessionActive:()=>true,save:()=>{saves++},ownsHouse:()=>false,renderLocationTabs:()=>{},
 esc:s=>s,forestBeast:e=>e?.location==='forest'&&/волк/i.test(e.name)?'wolf':'',addLog:()=>{}});
assert.equal(city.mysteryStage(),null);assert.equal(city.advanceMystery('inspect'),false);
context.player.cityStories.lantern=3;
assert.equal(city.mysteryStage(),'offer');assert.equal(city.advanceMystery('forgive'),false);
const original=JSON.stringify(context.player.cityStories);
function go(tab,next){context.currentTab=tab;assert.equal(city.advanceMystery(next),true,next);}
function intro(){go('hall','inspect');go('fight','tavern');go('tavern','choose');}
intro();go('tavern','peaceGuard');go('fight','peaceTrail');go('fight','forge');go('forge','finish');go('hall','forgive');
assert.equal(city.mysteryStage(),'done');assert.equal(city.advanceMystery('confess'),false);
assert.equal(city.storyCount(),2);assert.ok(!city.titles().includes('Хранитель огня'));assert.ok(!city.titles().includes('Хранитель историй'));assert.equal(city.points(),1);
assert.equal(context.player.money,10);assert.equal(context.player.exp,0);assert.equal(JSON.stringify(context.player.cityStories),original);
assert.match(city.history(),/заступился/);assert.match(city.history(),/10 сюжетов/);
context.player=JSON.parse(JSON.stringify(context.player));assert.equal(city.mysteryStage(),'done');assert.equal(city.storyCount(),2);assert.ok(!city.titles().includes('Хранитель историй'));
// Второй путь, отмена охоты, проверка ненужных побед и обязательного выбора.
delete context.player.lanternMystery;delete context.player.lanternMysteryEnding;
intro();go('tavern','hunt');assert.equal(city.mysteryVictory({name:'Дикий волк',location:'arena'},false),false);
assert.equal(city.mysteryVictory({name:'Древень',location:'forest'},false),false);
assert.equal(city.mysteryVictory({name:'Дикий волк',location:'forest'},true),false);
context.enemy={};context.currentTab='fight';assert.equal(city.advanceMystery('peaceGuard'),false);context.enemy=null;
go('fight','peaceGuard');go('fight','hunt');
const writes=saves;assert.equal(city.mysteryVictory({name:'Дикий волк',location:'forest'},false),true);
assert.equal(saves,writes,'выдача улики должна сохраниться вместе с итогом боя');
assert.equal(city.mysteryVictory({name:'Дикий волк',location:'forest'},false),false);
go('forge','finish');go('hall','confess');assert.match(city.history(),/сам признался/);
assert.equal(city.storyCount(),2);assert.ok(!city.titles().includes('Хранитель огня'));assert.ok(!city.titles().includes('Хранитель историй'));assert.equal(city.points(),1);
assert.equal(context.player.money,10);assert.equal(context.player.exp,0);assert.equal(JSON.stringify(context.player.cityStories),original);
// Legacy five + new sequel = six distinct stories, no new title yet.
for(const story of city.stories)context.player.cityStories[story.id]=story.steps.length;
assert.equal(city.storyCount(),6);assert.ok(city.titles().includes('Почётный житель'));assert.ok(!city.titles().includes('Хранитель историй'));
// Test-only future stories exercise the threshold: unknown IDs never count.
context.player.cityStories.fake=3;assert.equal(city.storyCount(),6);
for(let i=0;i<4;i++){const id='test_future_'+i;city.stories.push({id,steps:[[]]});context.player.cityStories[id]=1;assert.equal(city.storyCount(),7+i);assert.equal(city.titles().includes('Хранитель историй'),i===3);}
assert.equal(city.titles().filter(x=>x==='Хранитель историй').length,1);
city.stories.push(city.stories.at(-1));assert.equal(city.storyCount(),10);
console.log('Тайна фонаря: две ветви, отмена, неправильный маршрут, уникальные сюжеты, титул только на 10/10, прежняя экономика и репутация OK');
