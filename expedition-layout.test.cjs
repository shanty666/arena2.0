const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("modules/expedition.js","utf8");
const maps=[...src.matchAll(/map:\[(.*?)\]/g)].map(m=>JSON.parse("["+m[1]+"]"));
const c=vm.createContext({});vm.runInContext(src,c);
let total=0,big=0,guarded=[0,0,0],names=new Set(),positions=new Set();
function paths(map,blocked=new Set()){
 const sy=map.findIndex(row=>row.includes("S")),sx=map[sy].indexOf("S"),q=[[sx,sy]],seen=new Set();
 while(q.length){const [x,y]=q.shift(),k=x+":"+y,v=map[y]?.[x];if(!v||v==="#"||seen.has(k)||blocked.has(v))continue;
  seen.add(k);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([x+a,y+b]);}
 return seen;
}
let seed=520381;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let n=0;n<10000;n++){
 const mirrors=maps.map(()=>random()<.5),p=c.dungeonLayout(maps,mirrors,random);
 let guardedCount=0,rareCount=0,keys=[];
 for(let f=0;f<3;f++){
  const map=p.maps[f],pass=paths(map),withoutOptional=paths(map,new Set(["O"])),withoutMandatory=paths(map,new Set(["F","O"]));
  assert.equal(pass.size,map.join("").replaceAll("#","").length);
  let count=0,target=null;
  for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
   const k=f+":"+x+":"+y,v=map[y][x];
   if(v==="X"||v==="B")target=x+":"+y;
   if(v==="T"||v==="O"){count++;keys.push(k);assert.ok(p.finds[k]);if(p.finds[k]==="p_big"){rareCount++;assert.equal(f,2)}}
   if(v==="O")guardedCount++;
   if(["O","F","B"].includes(v)){
    assert.ok(p.mobs[k]);assert.ok(["Пещерный паук","Летучая мышь-вампир","Слепой краб","Пещерный тролль"].includes(p.mobs[k][0]));
    names.add(p.mobs[k][1]);
   }
  }
  assert.equal(count,f===2?3:2);assert.ok(withoutOptional.has(target));if(f<2)assert.equal(withoutMandatory.has(target),false);
 }
 assert.equal(keys.length,7);assert.equal(Object.keys(p.finds).length,7);assert.ok(guardedCount<=2);assert.ok(rareCount<=1);
 assert.ok(Object.values(p.finds).every(v=>["p_small","ore","stone","t1","p_big"].includes(v)));
 positions.add(keys.join("|"));guarded[guardedCount]++;big+=rareCount;total++;
}
assert.ok(positions.size>9000);assert.ok(guarded.every(n=>n>3000&&n<3700));
assert.ok(big>700&&big<1050);
assert.deepEqual([...names].sort(),["Пещерный паук","Летучая мышь-вампир","Слепой краб","Подземный ползун","Каменный часовой","Каменный страж","Древний страж штольни"].sort());
console.log("PASS",total,"layouts",positions.size,"unique placements",guarded,"optional guard counts; rare 200HP potions",big, "seven caches; all routes viable; mandatory gates preserved; seven names");
