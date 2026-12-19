const fs=require('node:fs'),vm=require('node:vm');
const g={};for(const f of ['items','balance']) vm.runInNewContext(fs.readFileSync(__dirname+'/data/'+f+'.js','utf8'),g);
let budget=16;
const points=g.XP_TABLE.map((t,i)=>{const a=budget+g.AP_REWARDS[i][0];budget+=g.AP_REWARDS[i].slice(0,t.length).reduce((x,y)=>x+y,0);return [a,budget]});
const quote=s=>'"'+String(s).replaceAll('"','""')+'"';
console.log('id,name,type,slot,minLevel,requiredPoints,earliestLevel,price,durability,hands,min,max,avg,requirements,bonuses,armor,equivalent');
const fmt=o=>Object.entries(o||{}).map(([k,v])=>k+'='+v).join(' ');
const key=({name,id,...x})=>JSON.stringify(x);
for(const t of g.SHOP_TABLE){
 const min=g.STAT_KEYS.reduce((s,k)=>s+(t.req?.[k]||1),0);
 const level=points.findIndex(([,v],i)=>i>=t.minLvl&&v>=min);
 const same=g.SHOP_TABLE.find(u=>u!==t&&key(t)===key(u));
 console.log([t.id,quote(t.name),t.type,t.slot,t.minLvl,min,level,t.price,t.dur,t.slot==='weapon'?(t.twoHand?2:1):'',t.dmgMin,t.dmgMax,t.dmgMin?(t.dmgMin+t.dmgMax)/2:'',fmt(t.req),fmt(t.bonus),fmt(t.zoneArmor),same?.id].join(','));
}
