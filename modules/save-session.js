"use strict";
// One writer on Web Locks browsers; compare the exact previous save everywhere.
// Older WebViews without Web Locks use optimistic conflict detection, not a server lock.
const HERO_SAVE_KEY="book_classic_save", TAKEOVER_KEY=HERO_SAVE_KEY+"_takeover", LEASE_KEY=HERO_SAVE_KEY+"_lease";
let fallbackOwner=null;
function readSaveLease(){try{return JSON.parse(localStorage.getItem(LEASE_KEY));}catch{return null;}}
function ownsSaveLease(){return !fallbackOwner||readSaveLease()?.owner===fallbackOwner;}
function releaseSaveLease(){if(fallbackOwner&&ownsSaveLease())localStorage.removeItem(LEASE_KEY);fallbackOwner=null;}
let saveExpected, saveBlocked=false, saveLoading=false, saveDeferred=false, releaseSaveLock=null, takeoverPending=null;
const TAKEOVER_WAIT=5000;
function liveTakeover(raw){
  try{const r=JSON.parse(raw);return !!r?.id&&Date.now()<r.until&&localStorage.getItem(TAKEOVER_KEY)===raw;}
  catch{return false;}
}
function saveSessionActive(){return !saveBlocked;}
function saveNotice(text,action,label="Обновить вкладку"){
  saveBlocked=true;
  const dialog=document.getElementById("saveAccess");
  if(!dialog)return;
  document.getElementById("saveAccessText").textContent=text;
  const button=document.getElementById("saveAccessAction");
  button.disabled=false;button.textContent=label;button.onclick=action||(()=>location.reload());
  dialog.oncancel=e=>e.preventDefault();
  if(!dialog.open)dialog.showModal();
}
function saveConflict(){
  saveNotice("Герой уже изменился в другой вкладке. Здесь игра остановлена, чтобы не потерять прогресс.");
  releaseSaveLock?.();releaseSaveLock=null;releaseSaveLease();
}
function writeHeroSave(raw){
  if(saveBlocked||saveLoading)return false;
  try{
    if(!ownsSaveLease()){saveConflict();return false;}
    const previous=localStorage.getItem(HERO_SAVE_KEY);
    if(saveExpected!==undefined&&previous!==saveExpected){saveConflict();return false;}
    if(raw!==previous)localStorage.setItem(HERO_SAVE_KEY,raw);
    saveExpected=raw;return true;
  }catch(error){
    saveNotice("Не удалось записать сохранение. Не закрывай игру: попробуй сохранить ещё раз.",()=>{
      saveBlocked=false;
      if(save()){if(liveTakeover(takeoverPending))yieldSaveSession();else{takeoverPending=null;document.getElementById("saveAccess").close();}}
    },"Повторить сохранение");
    console.warn("Arena save failure",error);return false;
  }
}
function yieldSaveSession(){
  takeoverPending=null;
  saveNotice("Другая вкладка запросила продолжение. Эта вкладка остановлена. Если другая уже закрыта, обнови эту вкладку.");
  releaseSaveLock?.();releaseSaveLock=null;
}
function checkpointHeroTime(ms){
  if(saveBlocked||saveLoading||!player)return;
  try{
    const raw=localStorage.getItem(HERO_SAVE_KEY);
    if(saveExpected!==undefined&&raw!==saveExpected){saveConflict();return;}
    const stored=JSON.parse(raw);
    if(stored?.name===player.name&&(stored.activeMs??0)<ms){
      stored.activeMs=ms;writeHeroSave(JSON.stringify(stored));
    }
  }catch(error){console.warn("Arena clock checkpoint",error)}
}
function startSaveSession(init){
  let waitingRequest=null;
  function cancelTakeover(){
    if(!waitingRequest)return;
    try{if(localStorage.getItem(TAKEOVER_KEY)===waitingRequest)localStorage.removeItem(TAKEOVER_KEY);}catch{}
    waitingRequest=null;
  }
  window.addEventListener("pagehide",cancelTakeover);
  function begin(){
    try{
      saveExpected=localStorage.getItem(HERO_SAVE_KEY);saveBlocked=false;
      saveLoading=true;saveDeferred=false;
      const d=document.getElementById("saveAccess");if(d.open)d.close();init();
      saveLoading=false;
      if(saveDeferred&&!saveBlocked)save();
    }catch(error){saveNotice("Не удалось прочитать сохранение. Данные не были изменены.");console.error(error);}
    finally{saveLoading=false;saveDeferred=false;}
  }
  function fallback(takeover=false){
    try{
      const lease=readSaveLease();
      if(!takeover&&lease&&Date.now()-lease.at<300000){
        saveNotice("Герой открыт в другой вкладке. Продолжить здесь?",()=>fallback(true),"Продолжить здесь");
        return;
      }
      fallbackOwner=String(Date.now())+"-"+Math.random();
      const refresh=()=>localStorage.setItem(LEASE_KEY,JSON.stringify({owner:fallbackOwner,at:Date.now()}));
      refresh();
      if(!ownsSaveLease()){saveConflict();return;}
      begin();
      setInterval(()=>{if(!saveBlocked&&fallbackOwner){if(ownsSaveLease())refresh();else saveConflict();}},20000);
      window.addEventListener("pagehide",releaseSaveLease);
      window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
    }catch(error){saveNotice("Не удалось открыть сохранение. Обнови вкладку.");console.warn(error);}
  }
  function acquire(takeover=false){
    if(!navigator.locks?.request){fallback();return;}
    // A mobile WebView may be suspended while holding its lock. Never force it:
    // give the player a way out of the wait without touching either save.
    const abort=takeover?new AbortController():null;
    const timeout=abort?setTimeout(()=>{cancelTakeover();abort.abort();},TAKEOVER_WAIT):null;
    const request=navigator.locks.request(HERO_SAVE_KEY,{ifAvailable:!takeover,...(abort?{signal:abort.signal}:{})},lock=>{
      if(timeout!==null)clearTimeout(timeout);
      if(takeover)cancelTakeover();
      if(!lock){
        saveNotice("Игра уже открыта в другой вкладке. Продолжить здесь и остановить ту вкладку?",()=>{
          try{
            waitingRequest=JSON.stringify({id:String(Date.now())+"-"+Math.random(),until:Date.now()+TAKEOVER_WAIT});
          }
          catch(error){saveNotice("Не удалось переключить вкладку. Закрой предыдущую вкладку и обнови эту.");return;}
          document.getElementById("saveAccessText").textContent="Ждём, пока предыдущая вкладка закончит сохранение.";
          document.getElementById("saveAccessAction").disabled=true;
          acquire(true);
        },"Продолжить здесь");
        return;
      }
      return new Promise(resolve=>{
        releaseSaveLock=resolve;
        window.addEventListener("pagehide",e=>{if(e.persisted){saveBlocked=true;releaseSaveLock?.();releaseSaveLock=null;}});
        window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
        begin();
      });
    });
    // The lock request is queued before notifying the holder.
    if(takeover)try{localStorage.setItem(TAKEOVER_KEY,waitingRequest);}
    catch(error){abort.abort();cancelTakeover();}
    request.catch(error=>{
      if(timeout!==null)clearTimeout(timeout);
      if(takeover)cancelTakeover();
      if(error.name==="AbortError"){saveNotice("Предыдущая вкладка не отвечает. Закрой её и обнови эту вкладку.");return;}
      if(error.name==="SecurityError"||error.name==="NotSupportedError"){fallback();return;}
      saveNotice("Не удалось открыть сохранение. Обнови вкладку.");console.warn(error);
    });
  }
  async function handleTakeover(raw){
    if(!liveTakeover(raw))return;
    try{
      // A closed requester may not have fired pagehide; its queued lock is gone.
      if(navigator.locks?.query&&!(await navigator.locks.query()).pending.some(lock=>lock.name===HERO_SAVE_KEY))return;
    }catch{return;}
    if(!releaseSaveLock||saveBlocked||!liveTakeover(raw))return;
    takeoverPending=raw;
    if(!player||save()){
      if(liveTakeover(raw))yieldSaveSession();else takeoverPending=null;
    }
  }
  function start(){
    window.addEventListener("storage",e=>{
      if(e.key===LEASE_KEY&&fallbackOwner&&!saveBlocked&&!ownsSaveLease())saveConflict();
      else if(e.key===HERO_SAVE_KEY&&saveExpected!==undefined&&!saveBlocked&&localStorage.getItem(HERO_SAVE_KEY)!==saveExpected)saveConflict();
      else if(e.key===TAKEOVER_KEY&&releaseSaveLock&&!saveBlocked)handleTakeover(e.newValue);
    });
    acquire();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
}
