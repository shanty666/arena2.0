const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=vm.createContext({URL,document:{baseURI:'https://example.test/arena2.0/'},player:{gender:'Ж',avatarUrl:7}});
vm.runInContext(fs.readFileSync('modules/combat/opponents.js','utf8'),game);
assert.equal(game.getPlayerAvatar(),7);
assert.equal(game.heroArt(7,{}),'');
assert.equal(game.getBotAvatar('Дикий волк','М'),10);
assert.equal(game.getBotAvatar('Скелет','М'),11);
const ids=[...game.MALE_AVATARS,...game.FEMALE_AVATARS];
assert.equal(new Set(ids).size,6);
for(const id of ids){
 game.player.avatarUrl=id;
 assert.equal(game.getPlayerAvatar(),id);
 assert.match(game.portrait(id),new RegExp(id+'-face.webp'));
 for(const [stage,eq] of [[0,{}],[1,{weapon:{}}],[1,{chest:{}}],[2,{chest:{},shield:{}}]]){
  assert.equal(game.heroStage(eq),stage);
  assert.equal(game.heroArt(id,eq),'url(https://example.test/arena2.0/assets/avatars/'+id+'-'+stage+'.webp)');
  assert.ok(fs.existsSync('assets/avatars/'+id+'-'+stage+'.webp'));
 }
 assert.ok(fs.existsSync('assets/avatars/'+id+'-face.webp'));
}
console.log('PASS: six distinct identities, 18 equipment states, six matching portraits, legacy IDs and monster fallbacks.');
