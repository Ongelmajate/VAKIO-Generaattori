'use strict';
// A page may request the public list. Only a physical activation of the
// transfer button can start a transfer. Never forward arbitrary URLs.
document.documentElement.dataset.vakioSiirto='1';
document.documentElement.dataset.vakioVersio=chrome.runtime.getManifest().version;
document.addEventListener('vakio-request',async event=>{
 const area=event.target;
 if(area.id!=='addonArea'||!area.closest('dialog[open]'))return;
 let result;
 try{result=await chrome.runtime.sendMessage({type:'draws'})}catch{}
 area.dataset.draws=JSON.stringify(result?.draws??null);
 area.dispatchEvent(new Event('vakio-draws'))
});
document.addEventListener('click',async event=>{
 if(!event.isTrusted||event.target.id!=='directSend')return;
 const button=event.target;
 if(!button.closest('dialog[open] #addonArea')||!button.dataset.draft)return;
 let result;
 try{
  const draft=JSON.parse(button.dataset.draft);
  delete button.dataset.draft;
  result=await chrome.runtime.sendMessage({type:'send',draft})
 }catch{}
 button.dataset.result=result?.ok?'ok':result?.reason==='pending'?'pending':'failed';
 button.dispatchEvent(new Event('vakio-result'))
});
