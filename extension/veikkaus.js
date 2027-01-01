'use strict';
// Insert the user's chosen text file into the file control only. There are
// intentionally no submit, confirmation, payment or login actions here.
function fileInput(panel){
 const inputs=[...panel.querySelectorAll('input[type="file"]')].filter(input=>{
  const types=input.accept.toLowerCase().split(',').map(s=>s.trim());
  return !input.disabled&&!input.matches(':disabled')&&
   (!input.accept||types.some(t=>['.txt','text/plain','text/*','*/*'].includes(t)))
 });
 return inputs.length===1&&!inputs[0].files.length?inputs[0]:null
}
function asFile(item){
 return new File([item.text],'Vakio_a_'+item.draw.id+'_'+item.count+'r.txt',{type:'text/plain'})
}
function supplyFile(input,file){
 const files=new DataTransfer();
 files.items.add(file);
 input.files=files.files;
 const verify=()=>{
  if(input.files.length!==1||input.files[0]!==file||input.disabled||input.matches(':disabled'))throw Error('input')
 };
 verify();
 input.dispatchEvent(new Event('input',{bubbles:true}));
 verify();
 input.dispatchEvent(new Event('change',{bubbles:true}));
 if(input.files.length!==1||input.files[0]!==file)throw Error('changed')
}
async function start(){
 const send=type=>chrome.runtime.sendMessage({type});
 const preview=await send('preview');
 if(!preview)return;
 const {draw,count,until}=preview;
 const path='/fi/pottivedot/vakio/a_'+draw.id+'/pelitiedosto';
 const onDraw=()=>location.pathname===path&&Date.now()<until;
 if(!onDraw())return;
 const host=document.createElement('div'),root=host.attachShadow({mode:'closed'});
 root.innerHTML='<style>:host{display:block;color-scheme:light}section{font:15px/1.45 system-ui,sans-serif;background:#effbf5;color:#12383b;border:1px solid #78b9a2;border-radius:12px;padding:16px;margin:12px 0}b{font-size:17px}p{margin:8px 0}button{font:600 14px system-ui;background:white;color:#12383b;border:1px solid #a6c2b9;border-radius:8px;padding:10px;cursor:pointer;margin:4px 8px 0 0}button:first-of-type{background:#006c56;color:white}button:disabled{opacity:.55;cursor:default}summary{cursor:pointer}ol{padding-left:25px}a{color:inherit}</style>'+
  '<section aria-label="Vakio-siirto"><b>Vakio-siirto</b><p id="summary"></p>'+
  '<details><summary>Tarkista ottelujärjestys</summary><ol></ol></details>'+
  '<p id="note" role="status"></p><button id="load">Lisää pelitiedosto</button>'+
  '<button id="save">Lataa TXT</button><button id="close">Sulje</button></section>';
 const at=id=>root.getElementById(id);
 at('summary').textContent=draw.name+' · '+count+(count===1?' rivi':' riviä')+' · '+
  (draw.unit*count/100).toLocaleString('fi-FI',{style:'currency',currency:'EUR'});
 draw.matches.forEach(name=>{
  const li=document.createElement('li');li.textContent=name;root.querySelector('ol').appendChild(li)
 });
 let used=false;
 const panel=()=>document.querySelector('[role="tabpanel"][id$="-tabpanel-fileBased"]:not([hidden])');
 const observe=new MutationObserver(refresh);
 const timer=setTimeout(dispose,Math.max(0,until-Date.now()));
 function dispose(){observe.disconnect();clearTimeout(timer);host.remove()}
 function refresh(){
  if(Date.now()>=until){dispose();return}
  if(!onDraw()){host.remove();return}
  const area=panel();
  if(!area){host.remove();return}
  if(host.parentNode!==area)area.prepend(host);
  if(used)return;
  const available=!!fileInput(area);
  at('load').disabled=!available;
  at('note').textContent=available?'Lisää rivit tarkistettavaksi. Vahvistat pelin erikseen Veikkauksessa.':
   'Kirjaudu Veikkaukseen. Jos tyhjää tiedostokenttää ei löydy, lataa TXT ja lisää se itse.'
 }
 at('close').onclick=()=>{dispose();send('discard').catch(()=>{})};
 async function use(event,manual){
  if(!event.isTrusted||used||!onDraw()||!panel()?.contains(host))return;
  const input=fileInput(panel());
  if(!manual&&!input){refresh();return}
  used=true;
  at('load').disabled=at('save').disabled=true;
  try{
   const item=await send('take');
   if(!item||item.count!==count||item.until!==until||item.draw.id!==draw.id||
      item.draw.unit!==draw.unit||!onDraw()||!host.isConnected)throw Error('expired');
   const file=asFile(item);
   if(manual){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);link.download=file.name;
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
    at('note').textContent='Valitse ladattu tiedosto Veikkauksessa. Tarkista tiedot ennen hyväksymistä.'
   }else{
    if(!panel()||fileInput(panel())!==input)throw Error('changed');
    supplyFile(input,file);
    at('note').textContent='Tiedostokenttään lisättiin '+count+(count===1?' rivi.':' riviä.')+' Tarkista Veikkauksen näyttämä rivimäärä ja hinta. Peliä ei ole vahvistettu.'
   }
  }catch{
   at('note').textContent='Siirtoa ei voitu varmistaa. Tarkista Veikkauksessa tiedosto ja omat pelisi ennen uutta yritystä. Tarkista myös kierros, hinta ja ottelut.'
  }
 }
 at('load').onclick=event=>use(event,false);
 at('save').onclick=event=>use(event,true);
 observe.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','hidden','accept','aria-selected']});
 refresh()
}
start().catch(()=>{});
