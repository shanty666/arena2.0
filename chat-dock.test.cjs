const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const nodes={},prefs=new Map();
function node(id){if(nodes[id])return nodes[id];const classes=new Set();return nodes[id]={id,attrs:{},classList:{add(x){classes.add(x)},remove(x){classes.delete(x)},contains(x){return classes.has(x)},toggle(x,on){if(on)classes.add(x);else classes.delete(x)}},setAttribute(k,v){this.attrs[k]=v},appendChild(n){n.parentNode=this},matches(){return false},focus(){}};}
const context=vm.createContext({window:{innerWidth:1920},document:{getElementById:node,body:node('body'),addEventListener(){}},localStorage:{getItem:k=>prefs.get(k)||null,setItem:(k,v)=>prefs.set(k,v)},player:{name:'Тест'},currentTab:'city',CHAT_OPEN:false,CHAT_ACTIVE_TAB:'general',setInterval(){},setTimeout(){},chatLoad:()=>[]});
vm.runInContext(fs.readFileSync(__dirname+'/modules/chat.js','utf8').split('(function init()')[0],context);
vm.runInContext('switchChatTab=()=>{};renderChatOnlineList=()=>{};syncDock()',context);
const box=node('chatOverlay'),game=node('game');assert.equal(box.parentNode,node('city'));assert.ok(box.classList.contains('pinned'));assert.equal(context.CHAT_OPEN,true);
context.setPinnedChatCollapsed(true);assert.ok(game.classList.contains('chatCollapsed'));assert.equal(context.CHAT_OPEN,false);assert.equal(prefs.get('classicChatCollapsed'),'1');assert.equal(node('chatCollapse').attrs['aria-expanded'],'false');
context.currentTab='quests';context.syncDock();assert.equal(box.parentNode,game);assert.ok(game.classList.contains('chatCollapsed'));assert.equal(context.CHAT_OPEN,false);
context.currentTab='fight';context.syncDock();assert.equal(box.parentNode,node('fight'));assert.ok(!box.classList.contains('pinned'));assert.equal(context.CHAT_OPEN,true);
context.currentTab='city';context.syncDock();assert.equal(box.parentNode,node('city'));assert.ok(game.classList.contains('chatCollapsed'));context.setPinnedChatCollapsed(false);assert.equal(prefs.get('classicChatCollapsed'),'0');assert.equal(context.CHAT_OPEN,true);
context.window.innerWidth=390;context.syncDock();assert.equal(box.parentNode,node('body'));assert.ok(!box.classList.contains('dock'));assert.ok(box.classList.contains('hidden'));assert.equal(context.CHAT_OPEN,false);
context.window.innerWidth=1920;context.syncDock();assert.equal(box.parentNode,node('city'));assert.ok(box.classList.contains('pinned'));assert.equal(context.CHAT_OPEN,true);console.log('Pinned chat: city, long panels, collapsed preference, arena dock, mobile overlay and viewport transition OK');
