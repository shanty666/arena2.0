(()=>{
const id=x=>document.getElementById(x), root=document.documentElement;
function art(n){return '<i aria-hidden="true" class="pen" style="background-position:'+n%4*100/3+'% '+Math.floor(n/4)*100/3+'%"></i>'}
const select=id('scaleUI'),bar=id('grip');
select.value=localStorage.getItem('classicScale')||'100%';
let ratio=Number(localStorage.getItem('classicSplit'))||.205;
window.fitTown=adjust;function adjust(){
 const z=parseInt(select.value)/100||1;
 root.style.setProperty('--mag',z);
 root.style.setProperty('--boxH',innerHeight/z+'px');
 const max=Math.min(.55,Math.max(.22,1-(["city","tavern"].includes(currentTab)?370:540)*z/innerHeight));
 const r=Math.min(max,Math.max(.16,ratio));
 root.style.setProperty('--dockH',Math.max(145,innerHeight*r/z)+'px');
 bar.setAttribute('aria-valuenow',Math.round(r*100));bar.setAttribute('aria-valuemax',Math.round(max*100));
}
select.onchange=()=>{localStorage.setItem('classicScale',select.value);adjust()};
addEventListener('resize',adjust);adjust();
function change(v){ratio=Math.min(.55,Math.max(.16,v));adjust();localStorage.setItem('classicSplit',ratio)}
bar.onpointerdown=e=>{if(typeof pinnedChat!=="undefined"&&pinnedChat()&&pinnedChatCollapsed)setPinnedChatCollapsed(false);bar.setPointerCapture(e.pointerId);e.preventDefault()};
bar.onpointermove=e=>{if(bar.hasPointerCapture(e.pointerId))change(1-e.clientY/innerHeight)};
bar.ondblclick=()=>change(.205);
bar.onkeydown=e=>{if(['ArrowUp','ArrowDown','Home'].includes(e.key)){e.preventDefault();change(e.key==='Home'?.205:ratio+(e.key==='ArrowUp'?.03:-.03))}};
const light=id('light');
light.value=localStorage.getItem('classicGlow')??55;
function glow(){
 root.style.setProperty('--glow',light.value/100);
 id('brightness').value=light.value+'%';
}
light.oninput=()=>{glow();localStorage.setItem('classicGlow',light.value)};glow();
const labelSize=id('cityLabelSize');
const savedLabelSize=Number(localStorage.getItem('classicCityLabelSize')??80);
labelSize.value=Number.isFinite(savedLabelSize)?Math.max(70,Math.min(120,savedLabelSize)):80;
function resizeLabels(){
 root.style.setProperty('--city-label-scale',Number(labelSize.value)/100);
 id('cityLabelPercent').textContent=labelSize.value+'%';
}
labelSize.oninput=()=>{resizeLabels();localStorage.setItem('classicCityLabelSize',labelSize.value)};
resizeLabels();
function tick(){id('clock').textContent=new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})}
tick();setInterval(tick,10000);
id('leave').onclick=()=>{if(enemy){switchTab('fight');alert('Сначала заверши бой.');return}if(player){save();id('pause').showModal()}};
window.renderHall=()=>{
 const articles=chatLoad().filter(m=>m.channel==='system').slice(-5).reverse(), box=id('news');
 box.replaceChildren();
 for(const m of articles){
  const card=document.createElement('article'), date=document.createElement('time'), content=document.createElement('p');
  if(m.ts)date.textContent=new Date(m.ts).toLocaleString('ru',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
  content.textContent=m.text;card.append(date,content);box.append(card);
 }
 if(!articles.length)box.textContent='Пока новых объявлений нет.';
 id('hallPopulation').textContent=(loadOnlineList()?.list?.length||0)+' жителей в городе';
};
id('council').onclick=()=>switchTab('hall');
if(player&&currentTab==='hall')renderHall();
const icons={'🏟':1,'🏢':15,'🤖':5,'🏆':13,'🔧':3,'🥊':9,'💍':12,'🏃':8,'💎':13,'📅':15,'🎉':13,'💔':14,'💥':2,'😵':5,'🎯':0,'🔰':4,'🗺':15,'🪓':2,'🪖':5,'🪢':7,'👢':8,'🦿':11,'👂':13,'📿':13,'💼':7,'👩':5,'👨':5,'⚔':1,'🗡':0,'💀':2,'💨':8,'🌀':9,'👤':5,'🛡':4,'🔨':3,'💚':14,'🏰':5,'🌲':8,'🕳':0,'👻':13,'👑':12,'🏫':15,'🔒':7,'🟢':12,'🎁':13,'🧪':14,'📜':15,'💰':12,'🔥':3,'🎒':7,'✨':13};
const drawings={
 '🔒':'<path d="M6 11V7a6 6 0 0 1 12 0v4h-3V7a3 3 0 0 0-6 0v4Z"/><rect x="4" y="10" width="16" height="12" rx="2"/><path d="M12 14v5" stroke-width="3"/>',
 '🌲':'<path fill="#55704e" d="M12 1 6 9h3l-5 5h4l-6 6h20l-6-6h4l-5-5h3Z"/><path d="M12 19v4" stroke-width="3"/>',
 '🕳':'<path d="M1 21 5 7 12 3 20 8 23 21Z"/><path fill="#543319" d="M7 21Q12 2 17 21Z"/>',
 '🏰':'<path d="M2 3h3v3h3V3h2v8h4V3h2v3h3V3h3v19H2Z"/><path fill="#734126" d="M9 22V16Q12 11 15 16V22Z"/>',
 '🟢':'<circle cx="12" cy="12" r="7" fill="#507142"/>'
};
function paint(node){
 if(node.nodeType===3){
  if(!node.parentElement||node.parentElement.closest('script,style,option,textarea,.cm-text,.arms,.cm-author,.online-player-name,.online-name,svg'))return;
  const bits=node.data.split(/(\p{Extended_Pictographic}\uFE0F?)/u);
  if(!bits.some((v,i)=>i%2&&icons[Array.from(v)[0]]!==undefined))return;
  const out=document.createDocumentFragment();
  bits.forEach((v,i)=>{if(i%2&&icons[Array.from(v)[0]]!==undefined){const el=document.createElement('span');const key=Array.from(v)[0];el.innerHTML=drawings[key]?'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="#cdad71" stroke="#674426" style="vertical-align:middle">'+drawings[key]+'</svg>':art(icons[key]);out.append(el.firstChild)}else if(v)out.append(v)});
  node.replaceWith(out);
 }else if(node.nodeType===1)Array.from(node.childNodes).forEach(paint)
}
paint(document.body);
new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(paint))).observe(document.body,{subtree:true,childList:true});
})();
