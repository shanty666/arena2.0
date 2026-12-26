"use strict";
const shopNode=id=>document.getElementById(id);
const departments=[
 ['Оружие','weapon','weapons','knives','swords','axes','clubs'],
 ['Броня','chest','chest','helmet','wrists','bracers','belt','legs','greaves'],
 ['Щиты','shield','shield'],['Украшения','ring1','rings','earrings','amulets'],
 ['Зелья','potion','potions'],['Свитки','scroll','scrolls'],['Рыбалка','scroll','fishingSupplies']
];
const narrowShop=matchMedia('(max-width: 899px)');
let pickedGoods=null;
currentShopLevel=null;
function switchShopTab(tab){
 if(!!SHOP_CATEGORIES[currentShopTab]?.filter!==!!SHOP_CATEGORIES[tab]?.filter)currentShopLevel=null;
 currentShopTab=tab;
 pickedGoods=null;
 shopNode('goodsSearch').value='';
 renderShop();
}
function switchShopLevel(lvl){currentShopLevel=Number(lvl);renderShop()}
shopNode('goodsType').onchange=e=>switchShopTab(e.target.value);
shopNode('shopLevelTabs').onchange=e=>switchShopLevel(e.target.value);
for(const control of ['goodsSearch','goodsFit','goodsBudget'])shopNode(control).oninput=renderShop;
narrowShop.addEventListener('change',()=>{if(player&&currentTab==='shop')renderShop()});
function shopReason(d,cat){
 if(!cat.isScrolls&&!checkMinLevel(d))return 'Нужен уровень '+d.minLvl;
 if(cat.isFishing)return d.id==='rod'&&fishStock('rod')?'Улучшенная удочка уже куплена':'';
 if(!cat.filter)return '';
 const req=checkRequirements(d);
 if(!req.ok)return 'Нужно: '+req.missing.join(', ');
 if(d.slot==='shield'&&getTemplate(player.equipment.weapon?.id)?.twoHand)return 'Сними двуручное оружие';
 if(d.twoHand&&player.equipment.shield)return 'При примерке левая рука освободится';
 return '';
}
function shopOptions(id,options,value){
 const field=shopNode(id);
 field.replaceChildren(...options.map(([key,label])=>new Option(label,key)));
 field.value=value;
 field.hidden=options.length<2;
}
function renderShop(){
 if(!player)return;
 const cat=SHOP_CATEGORIES[currentShopTab], gear=!!cat.filter;
 const group=departments.find(g=>g.slice(2).includes(currentShopTab));
 const nav=shopNode('departments');
 if(!nav.children.length)for(const [title,slot,tab] of departments){
  const button=document.createElement('button');
  button.innerHTML=gearImage({slot})+title;
  button.onclick=()=>switchShopTab(tab);
  nav.append(button);
 }
 [...nav.children].forEach((el,i)=>el.setAttribute('aria-pressed',departments[i]===group));
 shopNode('shopMoney').textContent=player.money.toLocaleString('ru');
 shopOptions('goodsType',group.slice(2).map(key=>[key,key==='weapons'?'Всё оружие':SHOP_CATEGORIES[key].title.replace(/^[^А-Я]+/u,'')]),currentShopTab);
 const pool=gear?SHOP_TABLE.filter(cat.filter):cat.isPotions?POTIONS:cat.isFishing?FISH_GOODS:SCROLLS;
 const levels=[...new Set(pool.map(d=>d.minLvl).filter(Boolean))].sort((a,b)=>a-b);
 const nearest=levels.reduce((best,l)=>Math.abs(l-player.level)<Math.abs(best-player.level)?l:best,levels[0]);
 const level=currentShopLevel===null?(gear?nearest||0:0):levels.includes(currentShopLevel)?currentShopLevel:0;
 shopOptions('shopLevelTabs',[[0,'Все уровни'],...levels.map(l=>[l,l+' ур.'])],level);
 shopNode('goodsFit').parentElement.hidden=!gear;
 const q=shopNode('goodsSearch').value.trim().toLowerCase();
 const goods=pool.filter(d=>(!level||d.minLvl===level)&&d.name.toLowerCase().includes(q)
  &&(!shopNode('goodsBudget').checked||player.money>=d.price)
  &&(!gear||!shopNode('goodsFit').checked||!shopReason(d,cat)));
 const list=shopNode('shopContent');
 const page=shopNode('tryPage');
 shopNode('shop').querySelector('.ledger').append(page);
 page.hidden=true;
 list.innerHTML='<div class="columns"><span>Товар</span><span>Ур.</span><span>'+(gear?(group===departments[0]?'Урон':'Прочн.'):'Есть')+'</span><span>Цена</span></div>';
 if(!goods.length){
  list.insertAdjacentHTML('beforeend','<p>Ничего не найдено. Измени фильтры или запрос.</p>');
  return;
 }
 const rows=goods.map(d=>{
  const row=document.createElement('button');
  row.className='goodsRow';
  const stat=gear?(isWeapon(d)?d.dmgMin+'–'+d.dmgMax:getMaxDurability(d)):cat.isFishing?fishStock(d.id):(cat.isScrolls?player.scrolls:player.potions)?.[d.id]||0;
  row.innerHTML='<span>'+(cat.isFishing?'<span class="fishIcon">'+d.icon+'</span>':gearImage(gear?d:{slot:group[1]}))+'<b>'+esc(d.name)+'</b></span><span>'+(d.minLvl||'—')+'</span><span>'+stat+'</span><span class="coins">'+d.price+'</span>';
  row.onclick=()=>select(d,row,true);
  list.append(row);
  return row;
 });
 function select(d,row,clicked){
  const close=clicked&&narrowShop.matches&&pickedGoods===d&&!page.hidden;
  pickedGoods=close?null:d;
  rows.forEach(el=>el.setAttribute('aria-pressed',!close&&el===row));
  page.hidden=close;
  if(close)return;
  if(narrowShop.matches)row.after(page);
  showShopProduct(d,cat,page);
  if(clicked&&narrowShop.matches)row.scrollIntoView({block:'start'});
 }
 const match=goods.indexOf(pickedGoods);
 if(match>=0||!narrowShop.matches)select(goods[Math.max(0,match)],rows[Math.max(0,match)],false);
}
function showShopProduct(d,cat,page){
 const gear=!!cat.filter,reason=shopReason(d,cat),left=player.money-d.price;
 const line=(name,value)=>'<div class="pair"><span>'+name+'</span><b>'+value+'</b></div>';
 let info='';
 if(gear){
  const eq=player.equipment,slot=d.slot==='ring1'&&eq.ring1&&!eq.ring2?'ring2':d.slot;
  const old=eq[slot];
  const zones=Object.entries(d.ranges||{}).map(([z,v])=>ZONES[Object.values(ARMOR_KEY).indexOf(z)]+" "+v.join("–"));
  const notes=[d.line,weaponNote(d),zones.length?"Броня · "+zones.join(", "):"",d.pairDamage?"В паре "+d.pairDamage+" к урону обеих рук":""].filter(Boolean);
  info=(notes.length?'<small class="goodsNote">'+esc(notes.join(" · "))+'</small>':'')+'<small class="goodsCurrent">Сейчас: '+(old?esc(getTemplate(old.id).name):'Свободно')+'</small>'+
   (window.shopCompare?.(old,makeItemInstance(d.id),slot)||'')+
   '<small>Прочность '+getMaxDurability(d)+(d.twoHand?' · Двуручное':'')+(reqText(d)?' · '+esc(reqText(d)):'')+'</small>';
 }else info='<p>'+esc(d.desc)+'</p>'+line('В наличии',cat.isFishing?fishStock(d.id):(cat.isPotions?player.potions:player.scrolls)?.[d.id]||0);
 page.innerHTML='<h3>'+(gear?'Примерочная':'Описание')+'</h3>'+
  (gear?'<div class="heroPrint">'+(window.shopModel?.()||portrait(getPlayerAvatar()))+gearImage(d)+'</div>':cat.isFishing?'<span class="fishIcon">'+d.icon+'</span>':gearImage({slot:cat.isPotions?'potion':'scroll'}))+
  '<h4>'+esc(d.name)+'</h4>'+info+(reason?'<p class="loss">'+esc(reason)+'</p>':'')+
  '<hr>'+line('Цена',d.price)+line(left<0?'Не хватает':'Останется',Math.abs(left))+
  '<footer>'+(gear?'<button data-try="'+esc(d.id)+'">Примерить</button>':'')+'<button class="buyNow">Купить</button></footer>';
 const buy=page.querySelector('.buyNow');
 buy.disabled=left<0||!!reason&&!(d.twoHand&&checkMinLevel(d)&&checkRequirements(d).ok);
 buy.onclick=()=>(gear?buyItem:cat.isPotions?buyPotion:cat.isFishing?buyFishSupply:buyScroll)(d.id);
}
function bonusText(b) {
  if (!b) return "—";
  const signed=v=>(v>0?"+":"")+Number(v.toFixed(2));
  const stats={str:"силы",agi:"ловк.",intu:"инту.",end:"вын.",hpFlat:"HP",dmgBonus:"к урону",dmgReduction:"снижение урона"};
  const rates={crit:"крит",dodge:"уворот",antiCrit:"анти-крит",antiDodge:"анти-уворот"};
  const direct={block:"блок",armorPierce:"пробитие блока",parry:"парирование"};
  const p=[];
  for(const [k,label] of Object.entries(stats))if(b[k])p.push(signed(b[k])+" "+label);
  for(const [k,label] of Object.entries(rates))if(b[k])p.push(signed(b[k]/10)+"% "+label);
  for(const [k,label] of Object.entries(direct))if(b[k])p.push(signed(b[k])+"% "+label);
  if(b.critDmg)p.push(signed(b.critDmg*100)+"% крит.урон");
  if(b.counter)p.push(signed(b.counter)+" МФ контрудара");
  return p.join(", ");
}

function reqText(item) {
  if (!item.req) return "";
  var parts = [];
  for (var stat in item.req) parts.push(STAT_NAMES[stat] + " ≥ " + item.req[stat]);
  return parts.join(", ");
}

