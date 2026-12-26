"use strict";
// One writer on Web Locks browsers; compare the exact previous save everywhere.
// Older WebViews without Web Locks use optimistic conflict detection, not a server lock.
const HERO_SAVE_KEY="book_classic_save", TAKEOVER_KEY=HERO_SAVE_KEY+"_takeover", LEASE_KEY=HERO_SAVE_KEY+"_lease";
let fallbackOwner=null;
function readSaveLease(){try{return JSON.parse(localStorage.getItem(LEASE_KEY));}catch{return null;}}
function ownsSaveLease(){return !fallbackOwner||readSaveLease()?.owner===fallbackOwner;}
function releaseSaveLease(){if(fallbackOwner&&ownsSaveLease())localStorage.removeItem(LEASE_KEY);fallbackOwner=null;}
let saveExpected, saveBlocked=false, releaseSaveLock=null, takeoverPending=false;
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
  if(saveBlocked)return false;
  try{
    if(!ownsSaveLease()){saveConflict();return false;}
    const previous=localStorage.getItem(HERO_SAVE_KEY);
    if(saveExpected!==undefined&&previous!==saveExpected){saveConflict();return false;}
    if(raw!==previous)localStorage.setItem(HERO_SAVE_KEY,raw);
    saveExpected=raw;return true;
  }catch(error){
    saveNotice("Не удалось записать сохранение. Не закрывай игру: попробуй сохранить ещё раз.",()=>{
      saveBlocked=false;
      if(save()){if(takeoverPending)yieldSaveSession();else document.getElementById("saveAccess").close();}
    },"Повторить сохранение");
    console.warn("Arena save failure",error);return false;
  }
}
function yieldSaveSession(){
  takeoverPending=false;
  saveNotice("Игра продолжена в другой вкладке. Эта вкладка остановлена.");
  releaseSaveLock?.();releaseSaveLock=null;
}
function checkpointHeroTime(ms){
  if(saveBlocked||!player)return;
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
  function begin(){
    try{saveExpected=localStorage.getItem(HERO_SAVE_KEY);saveBlocked=false;const d=document.getElementById("saveAccess");if(d.open)d.close();init();}
    catch(error){saveNotice("Не удалось прочитать сохранение. Данные не были изменены.");console.error(error);}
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
    const timeout=abort?setTimeout(()=>abort.abort(),5000):null;
    navigator.locks.request(HERO_SAVE_KEY,{ifAvailable:!takeover,...(abort?{signal:abort.signal}:{})},lock=>{
      if(timeout!==null)clearTimeout(timeout);
      if(!lock){
        saveNotice("Игра уже открыта в другой вкладке. Продолжить здесь и остановить ту вкладку?",()=>{
          try{localStorage.setItem(TAKEOVER_KEY,String(Date.now())+"-"+Math.random());}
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
    }).catch(error=>{
      if(timeout!==null)clearTimeout(timeout);
      if(error.name==="AbortError"){saveNotice("Предыдущая вкладка не отвечает. Закрой её и обнови эту вкладку.");return;}
      if(error.name==="SecurityError"||error.name==="NotSupportedError"){fallback();return;}
      saveNotice("Не удалось открыть сохранение. Обнови вкладку.");console.warn(error);
    });
  }
  function start(){
    window.addEventListener("storage",e=>{
      if(e.key===LEASE_KEY&&fallbackOwner&&!saveBlocked&&!ownsSaveLease())saveConflict();
      else if(e.key===HERO_SAVE_KEY&&saveExpected!==undefined&&!saveBlocked&&localStorage.getItem(HERO_SAVE_KEY)!==saveExpected)saveConflict();
      else if(e.key===TAKEOVER_KEY&&releaseSaveLock&&!saveBlocked){
        takeoverPending=true;
        if(!player||save())yieldSaveSession();
      }
    });
    acquire();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
}
