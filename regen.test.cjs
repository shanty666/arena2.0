const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('data/balance.js','utf8') + '\n' +
  fs.readFileSync('modules/housing.js','utf8') + '\n' + fs.readFileSync('modules/carpenter.js','utf8') + '\n' + fs.readFileSync('modules/progress.js','utf8');
let now = 0;
const ctx = vm.createContext({ Date: {now:()=>now}, save() {}, player:null, enemy:null });
vm.runInContext(source,ctx);
function check(maxHp,level,initial=0,steps=true) {
  now=0;ctx.player={hp:initial,maxHp,level,lastHpRegen:0};
  const interval=ctx.hpRegenInterval(level);
  if(steps) {
    for(let i=0; i<60 && ctx.player.hp<maxHp; i++) {
      now+=interval;ctx.tickHpRegen();
      assert.ok(Number.isInteger(ctx.player.hp) && ctx.player.hp<=maxHp);
    }
  } else {now=60*interval;ctx.tickHpRegen();}
  assert.equal(ctx.player.hp,maxHp);
  assert.equal(ctx.player.hpRegenRemainder,0);
  return now;
}
for(const maxHp of [56,100,200,500]) for(let l=0;l<=13;l++) {
  assert.equal(check(maxHp,l),Math.min(10,5+l)*60000);
  check(maxHp,l,0,false);
}
for(const l of [0,5]) {
  const maxHp=56,interval=ctx.hpRegenInterval(l);
  now=0;ctx.player={hp:0,maxHp,level:l,lastHpRegen:0};
  now=interval;ctx.enemy={};ctx.tickHpRegen();assert.equal(ctx.player.hp,0);
  ctx.enemy=null;ctx.player.lastHpRegen=now;
  now+=interval-1;ctx.tickHpRegen();assert.equal(ctx.player.hp,0);
  now++;ctx.tickHpRegen();assert.equal(ctx.player.hp,1);assert.equal(ctx.player.hpRegenRemainder,68);
  const old=JSON.parse(JSON.stringify(ctx.player));
  ctx.player=old;now+=interval+1;ctx.tickHpRegen();assert.equal(ctx.player.hp,3);
  assert.equal(ctx.player.hpRegenRemainder,36);
  assert.equal(ctx.player.lastHpRegen,now-1);
  assert.equal(check(100,l,30),50*interval);
}
console.log('Regeneration: all levels, integer HP, offline, reload, combat guard, residual time passed.');
