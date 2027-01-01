'use strict';
const source='https://vakio13-hajarivit-26.kroger-janne.chatgpt.site';
const target='https://vedot-icasino.veikkaus.fi/fi/pottivedot/vakio/a_';
const endpoint='https://www.veikkaus.fi/api/sport-open-games/v1/games/SPORT/draws';
const key=id=>'vakio-'+id;
const expiry=15*60*1000;
const inProgress=new Set();
const pendingTransfers=new Set();

function publicDraws(data,now){
 return data.filter(d=>d.gameName==='SPORT'&&d.openTime<=now&&d.closeTime>now&&
  Number.isSafeInteger(d.id)&&d.id>0&&[12,13,14].includes(d.rows?.length)&&
  Number.isSafeInteger(d.gameRuleSet?.basePrice)&&d.gameRuleSet.basePrice>0&&
  d.rows.every(row=>row.outcome?.home?.name&&row.outcome?.away?.name))
 .map(d=>({id:d.id,name:d.name+' '+d.listIndex,unit:d.gameRuleSet.basePrice,closeTime:d.closeTime,
  matches:d.rows.map(row=>row.outcome.home.name+' – '+row.outcome.away.name)}))
}
async function getDraws(){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
 try{
  const response=await fetch(endpoint,{credentials:'omit',cache:'no-store',redirect:'error',
   headers:{Accept:'application/json','X-ESA-API-Key':'ROBOT'},signal:controller.signal});
  if(!response.ok)throw Error('draws');
  return publicDraws(await response.json(),Date.now())
 }finally{clearTimeout(timer)}
}
function validateDraft(draft,draws){
 const d=draws.find(x=>x.id===draft?.draw?.id);
 if(!d||d.name!==draft.draw.name||d.unit!==draft.draw.unit||d.closeTime!==draft.draw.closeTime||
    JSON.stringify(d.matches)!==JSON.stringify(draft.draw.matches))throw Error('draw');
 const text=draft.text;
 if(typeof text!=='string'||text.length>60000||!text.endsWith('\n'))throw Error('file');
 const rows=text.slice(0,-1).split('\n');
 if(rows.length>4000||new Set(rows).size!==rows.length||
    rows.some(s=>s.length!==d.matches.length||!/^[1X2]+$/.test(s)))throw Error('rows');
 return {draw:d,text,count:rows.length}
}
function address(d){return target+d.id+'/pelitiedosto'}
async function clearDraft(k){
 await chrome.storage.session.remove(k);
 await chrome.alarms.clear(k)
}
// Compare the set of rows without changing the order in the user's file.
function batchKey(draft){
 return JSON.stringify([draft.draw?.id,draft.text.split('\n').sort()])
}
async function transfer(draft,request){
 const item=validateDraft(draft,await getDraws());
 // The service worker may have restarted while a previous tab was waiting.
 const stored=await chrome.storage.session.get(null);
 if(Object.entries(stored).some(([k,other])=>/^vakio-\d+$/.test(k)&&other?.until>Date.now()&&
    other.draw.id===item.draw.id&&batchKey(other)===request))return {ok:false,reason:'pending'};
 item.until=Math.min(Date.now()+expiry,item.draw.closeTime);
 if(item.until<=Date.now())throw Error('closed');
 const tab=await chrome.tabs.create({url:'about:blank',active:false});
 const k=key(tab.id);
 try{
  await chrome.storage.session.set({[k]:item});
  chrome.alarms.create(k,{when:item.until});
  await chrome.tabs.update(tab.id,{url:address(item.draw),active:true});
  return {ok:true}
 }catch(error){await clearDraft(k);throw error}
}
async function handle(message,sender){
 if(sender.frameId!==0||!sender.tab||sender.id!==chrome.runtime.id)return;
 const url=new URL(sender.url);
 if(url.origin===source){
  if(message.type==='draws')return {draws:await getDraws()};
  if(message.type==='send'){
   const draft=message.draft;
   if(typeof draft?.text!=='string'||draft.text.length>60000)return;
   const request=batchKey(draft);
   if(pendingTransfers.has(request))return {ok:false,reason:'pending'};
   pendingTransfers.add(request);
   try{return await transfer(draft,request)}finally{pendingTransfers.delete(request)}
  }
  return
 }
 if(!['preview','take','discard'].includes(message.type))return;
 const k=key(sender.tab.id);
 if(inProgress.has(k))return;
 inProgress.add(k);
 try{
  const item=(await chrome.storage.session.get(k))[k];
  if(!item||url.origin+url.pathname!==address(item.draw))return;
  if(Date.now()>=item.until||message.type==='discard'){await clearDraft(k);return}
  if(message.type==='preview'){
   const {draw,count,until}=item;
   return {draw,count,until}
  }
  // The draw may have changed while the user was logging in.
  try{
   const latest=validateDraft(item,await getDraws());
   if(Date.now()>=item.until)return;
   return {...latest,until:item.until}
  }finally{await clearDraft(k)}
 }finally{inProgress.delete(k)}
}
chrome.runtime.onMessage.addListener((message,sender,answer)=>{
 handle(message,sender).then(result=>answer(result??null),()=>answer(null));
 return true
});
chrome.tabs.onRemoved.addListener(id=>{clearDraft(key(id)).catch(()=>{})});
chrome.alarms.onAlarm.addListener(({name})=>{
 if(/^vakio-\d+$/.test(name))chrome.storage.session.remove(name)
});
