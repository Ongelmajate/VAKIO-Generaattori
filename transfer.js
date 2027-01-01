// Use original (zero-based) result indexes, never positions in the sorted view.
const selectedRows=new Set();
const vakioBase='https://vedot-icasino.veikkaus.fi/fi/pottivedot/vakio';
const generatorHost='https://vakio13-hajarivit-26.kroger-janne.chatgpt.site';

function validSelection(list,count){
 return Array.isArray(list)&&list.length<=count&&new Set(list).size===list.length&&
        list.every(i=>Number.isSafeInteger(i)&&i>=0&&i<count)
}
function playFile(lines,selection,width){
 if(!selection.size)throw Error('Valitse ainakin yksi rivi.');
 if(![12,13,14].includes(width)||selection.size>MAX_ROWS||!validSelection([...selection],lines.length))
  throw Error('Rivivalinta on muuttunut. Valitse rivit uudelleen.');
 const rows=lines.filter((_,i)=>selection.has(i)).map(l=>l.s);
 if(rows.some(s=>typeof s!=='string'||s.length!==width||!/^[1X2]+$/.test(s))||new Set(rows).size!==rows.length)
  throw Error('Tarkista rivien merkit ja poista kaksoiskappaleet.');
 return rows.join('\n')+'\n'
}
// Only the numeric draw identifier is reused. Never open a supplied URL as-is.
function drawUrl(id){
 if(!/^[1-9]\d{0,11}$/.test(String(id)))throw Error('Virheellinen kierrostunnus.');
 return vakioBase+'/a_'+id+'/pelitiedosto'
}
function fileTarget(raw){
 const value=raw.trim();
 if(!value)return vakioBase;
 let url;
 try{url=new URL(value)}catch{}
 const part=url?.pathname.match(/^\/fi\/pottivedot\/vakio\/a_([1-9]\d{0,11})(?:\/[a-z-]+)?\/?$/);
 if(!part||url.origin!==new URL(vakioBase).origin||url.username||url.password)
  throw Error('Liitä Vakio-kierroksen osoite sivulta vedot-icasino.veikkaus.fi tai tyhjennä kenttä.');
 return drawUrl(part[1])
}
function transferBar(pages){
 return '<section class="sendBar sb hideprint" aria-label="Rivien valinta">'+
  '<div class="tools"><button onclick="chooseRows(true)">Valitse kaikki ('+fmt(out.lines.length)+')</button>'+
  (pages>1?'<button onclick="chooseRows(true,true)">Valitse sivu</button>':'')+
  '<button class="link" id="clearRows" onclick="chooseRows(false)">Tyhjennä valinta</button></div>'+
  '<div class="tools"><strong id="chosenTotal" role="status"></strong>'+
  '<button class="strong" id="sendSelected" onclick="openTransfer()">Vie Veikkaukseen</button></div></section>'
}
function chooseRow(box){
 const index=Number(box.dataset.index);
 if(box.checked)selectedRows.add(index);else selectedRows.delete(index);
 updateSelection()
}
function chooseRows(on,pageOnly=false){
 if(!on)selectedRows.clear();
 else if(pageOnly)all('.rowChoice').forEach(box=>selectedRows.add(Number(box.dataset.index)));
 else out.lines.forEach((_,i)=>selectedRows.add(i));
 for(const box of all('.rowChoice'))box.checked=selectedRows.has(Number(box.dataset.index));
 updateSelection()
}
function updateSelection(){
 const n=selectedRows.size,cost=rowCost(currentPlan(),n);
 el('chosenTotal').textContent=n?'Valittu '+rowText(n)+(cost.total===null?'':' · arvio '+money(cost.total)):'Valitse rivit';
 el('sendSelected').disabled=el('clearRows').disabled=!n
}
function addonInstructions(){
 if(location.origin!==generatorHost)return '<a href="'+generatorHost+'" target="_blank" rel="noopener noreferrer">Avaa verkkoversio</a> laajennuksen käyttöä varten.';
 return '<a href="./Vakio-siirto.zip" download="Vakio-siirto.zip">Lataa Vakio-siirto 1.0.2 (ZIP)</a> ja pura paketti. Avaa Edgessä <b>edge://extensions</b> tai Chromessa <b>chrome://extensions</b>. Ota kehittäjätila käyttöön ja lataa purettu kansio. Päivitä generaattori ja muodosta tai avaa tallennetut rivit uudelleen.'
}
function fileName(n,id=''){
 return 'Vakio'+matchCount()+(id?'_a_'+id:'')+'_'+n+'r_'+new Date().toISOString().replace(/\D/g,'').slice(0,17)+'.txt'
}
function checkedRows(){
 if(!out)throw Error('Muodosta ensin rivit.');
 return playFile(out.lines,selectedRows,matchCount())
}
function openTransfer(){
 let txt;
 try{txt=checkedRows()}catch(e){return flash(e.message)}
 const n=selectedRows.size,plan=currentPlan(),cost=rowCost(plan,n);
 const addon=location.origin===generatorHost&&document.documentElement.dataset.vakioSiirto==='1';
 const needsUpdate=addon&&document.documentElement.dataset.vakioVersio!=='1.0.2';
 const fixtureList=ids.map(i=>'<li>'+esc(label(i))+'</li>').join('');
 const historical=round.ref!=null||played()>0;
 const fallback='<label for="drawLink">Veikkauksen kierroslinkki (valinnainen)</label>'+
  '<input class="full" id="drawLink" type="url" autocomplete="off" placeholder="Liitä Vakio-kierroksen osoite" oninput="checkLink()">'+
  '<p class="sub">Ilman linkkiä valitse kierros itse. Kirjaudu Veikkauksessa ja lisää ladattu TXT kohdassa <b>Pelitiedosto</b>.</p>'+
  '<div class="tools"><button id="exportOpen" class="strong" onclick="exportSelection(true)">Lataa ja avaa Veikkaus</button>'+
  '<button onclick="exportSelection(false)">Lataa vain TXT</button></div>'+
  '<div id="fileStatus" role="status"></div>';
 popup('Vie Veikkaukseen',
  '<div class="sendSummary"><b>'+rowText(n)+' · '+matchCount()+' kohdetta</b>'+
  '<span>'+(cost.total===null?'Rivihintaa ei annettu':'Oma arvio '+money(cost.total)+' ('+money(plan.price)+' / rivi)')+'</span></div>'+
  '<p><b>'+esc(round.name)+'</b></p>'+
  (historical?'<p class="notice">Tämä kierros sisältää esimerkkitietoja tai tuloksia. Vertaa otteluita avoimeen kierrokseen ennen siirtoa.</p>':'')+
  '<details class="filePreview"><summary>Tarkista ottelut ja valitut rivit</summary><ol>'+fixtureList+'</ol>'+
  '<textarea aria-label="Valitut pelirivit hakujärjestyksessä" readonly spellcheck="false" rows="'+Math.min(7,n)+'">'+txt.trimEnd()+'</textarea></details>'+
  '<p>Veikkaus käyttää kierroksen vähimmäispanosta. Tarkista ottelujärjestys, rivimäärä ja loppusumma ennen kuin hyväksyt pelin Veikkauksessa.</p>'+
  (needsUpdate?'<p class="notice">Päivitä Vakio-siirto versioon 1.0.2 ennen suoraa siirtoa. Tallenna kierros, <a href="./Vakio-siirto.zip" download="Vakio-siirto.zip">lataa päivitys</a> ja seuraa paketin ohjetta. Voit myös siirtää rivit TXT-tiedostolla.</p>':'')+
  (addon&&!needsUpdate?'<div id="addonArea"><p role="status">Haetaan Veikkauksen avoimia kierroksia…</p></div><details id="manualFile"><summary>Siirrä TXT-tiedostolla</summary>'+fallback+'</details>':
    fallback+'<details><summary>Suora siirto Edgessä ja Chromessa</summary><p>Laajennuksella voit tuoda rivit suoraan Veikkauksen tiedostokenttään. Tallenna kierros ennen asennusta.</p><p>'+addonInstructions()+'</p></details>'));
 el('dialog').scrollTop=0;
 el('exportOpen').reviewedFile=txt;
 if(addon&&!needsUpdate)requestDraws(el('addonArea'),txt)
}
function checkLink(){
 el('fileStatus').textContent='';
 try{fileTarget(el('drawLink').value);el('modalErr').textContent='';el('exportOpen').disabled=false}
 catch(e){el('modalErr').textContent=e.message;el('exportOpen').disabled=true}
}
function exportSelection(open){
 try{
  const text=checkedRows();
  if(text!==el('exportOpen').reviewedFile)throw Error('Rivivalinta muuttui. Sulje ikkuna ja tarkista valinta uudelleen.');
  const target=open?fileTarget(el('drawLink').value):null;
  const name=fileName(selectedRows.size,target?.match(/\/a_(\d+)\//)?.[1]);
  dl(name,text,'text/plain;charset=utf-8');
  el('fileStatus').innerHTML='<p class="sub">Lataus käynnistetty. <b>'+name+'</b></p>'+
    (open?'<a target="_blank" rel="noopener noreferrer" href="'+target+'">Avaa Veikkaus uudelleen</a>':'');
  if(open)window.open(target,'_blank','noopener,noreferrer')
 }catch(e){el('modalErr').textContent=e.message}
}

function requestDraws(area,reviewedFile=checkedRows()){
 const current=()=>area.isConnected&&area===el('addonArea')&&el('dialog').open;
 const fail=()=>{
  area.removeEventListener('vakio-draws',receive);
  if(!current())return;
  area.innerHTML='<p class="notice">Avoimia kierroksia ei saatu. Voit käyttää TXT-tiedostoa.</p>';
  el('manualFile').open=true
 };
 const timer=setTimeout(fail,12000);
 function receive(){
  clearTimeout(timer);
  if(!current())return;
  try{
   const list=JSON.parse(area.dataset.draws).filter(d=>d.matches.length===matchCount()&&d.closeTime>Date.now());
   if(!list.length){
    area.innerHTML='<p class="notice">Yhtään '+matchCount()+' kohteen kierrosta ei ole nyt saatavilla.</p>';
    el('manualFile').open=true;return
   }
   showDraws(area,list,reviewedFile)
  }catch{fail()}
 }
 area.addEventListener('vakio-draws',receive,{once:true});
 area.dispatchEvent(new Event('vakio-request',{bubbles:true}))
}
function compareMatches(ours,theirs){
 // Split the fixture before normalizing punctuation within a club's name.
 function norm(s){
  const value=s.normalize('NFC').trim().toLocaleLowerCase('fi').replace(/\s+/gu,' ').replace(/[‐‑‒–—−]/gu,'-');
  if(!value||!value.includes('-'))return value;
  const separators=[...value.matchAll(/(?<= )-(?= )/g)];
  const at=separators.length===1?separators[0].index:value.indexOf('-')===value.lastIndexOf('-')?value.indexOf('-'):-1;
  if(at<0)return '';
  const home=value.slice(0,at).trim(),away=value.slice(at+1).trim();
  return home&&away?JSON.stringify([home,away]):''
 }
 const a=ours.map(norm),b=theirs.map(norm);
 const different=Array.from({length:Math.max(a.length,b.length)},(_,i)=>!a[i]||a[i]!==b[i]);
 const repeated=list=>list.some((name,i)=>name&&list.indexOf(name)!==i);
 const duplicate=repeated(a)||repeated(b);
 const unmatched=new Set(b.filter((name,i)=>name&&different[i]));
 return {different,duplicate,exact:!duplicate&&a.length>0&&a.length===b.length&&!different.some(Boolean),
  reordered:!duplicate&&a.some((name,i)=>different[i]&&unmatched.has(name))}
}
function showDraws(area,draws,reviewedFile=checkedRows()){
 const names=round.matches.map(m=>m.name);
 const matching=draws.filter(d=>compareMatches(names,d.matches).exact);
 area.innerHTML='<label for="drawSelect">Veikkauksen avoin kierros</label><select class="full" id="drawSelect"><option value="">Valitse kierros</option>'+
  draws.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.name)+' · '+new Date(d.closeTime).toLocaleString('fi-FI',{timeZone:'Europe/Helsinki',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+money(d.unit/100)+' / rivi</option>').join('')+
  '</select><div id="drawReview"></div>';
 const pick=area.querySelector('#drawSelect');
 pick.onchange=()=>{
  if(!area.isConnected||area!==el('addonArea')||!el('dialog').open)return;
  const d=draws.find(x=>String(x.id)===pick.value);
  const review=area.querySelector('#drawReview');
  el('modalErr').textContent='';review.replaceChildren();
  if(!d)return;
  const check=compareMatches(names,d.matches),plan=currentPlan(),total=d.unit*selectedRows.size;
  const over=plan.budgetCents!==null&&total>plan.budgetCents;
  const confirm=!check.exact||(plan.unit!==null&&plan.unit!==d.unit);
  review.innerHTML='<p><b>'+rowText(selectedRows.size)+' × '+money(d.unit/100)+' = '+money(total/100)+'</b></p>'+
   (plan.unit!==null&&plan.unit!==d.unit?'<p class="warnTxt">Veikkauksen rivihinta poikkeaa antamastasi.</p>':'')+
   (check.exact?'<p class="goodTxt">Ottelut ovat samassa järjestyksessä.</p>':
    '<p class="warnTxt">Ottelunimissä on eroja. Tarkista jokainen kohde.</p>'+
    table(['#','Generaattori','Veikkaus'],d.matches.map((s,i)=>'<tr><td>'+(i+1)+'</td><td class="left">'+esc(label(i))+'</td><td class="left '+(check.different[i]?'miss':'')+'">'+esc(s)+'</td></tr>').join(''),'drawCompare'))+
   (over||check.reordered||check.duplicate?'<p class="notice">'+(over?'Rivien hinta ylittää budjetin. Vähennä rivejä.':check.duplicate?'Sama ottelu on listalla useasti. Tarkista puuttuvat ja toistuvat ottelut.':'Ottelut ovat eri järjestyksessä. Korjaa järjestys ja muodosta rivit uudelleen.')+'</p>':
    (confirm?'<label class="acceptOrder"><input type="checkbox" id="reviewCheck">Tarkistin ottelut, järjestyksen ja hinnan.</label>':'')+
    '<button class="strong" id="directSend" '+(confirm?'disabled':'')+'>Siirrä Veikkauksen välilehdelle</button><p class="sub" id="directStatus" role="status">Lisää tiedosto ja vahvista peli Veikkauksessa.</p>');
  const button=el('directSend');
  if(!button)return;
  if(confirm)el('reviewCheck').onchange=e=>button.disabled=!e.target.checked;
  button.onclick=()=>{
   delete button.dataset.draft;
   try{
    if(button.disabled||d.closeTime<=Date.now())throw Error('Tarkista kierros ja sen sulkeutumisaika.');
    const now=currentPlan();
    if(checkedRows()!==reviewedFile||now.unit!==plan.unit||now.budgetCents!==plan.budgetCents||
       JSON.stringify(names)!==JSON.stringify(round.matches.map(m=>m.name)))
     throw Error('Rivit tai kierroksen tiedot muuttuivat. Sulje ikkuna ja tarkista valinta uudelleen.');
    button.dataset.draft=JSON.stringify({draw:d,text:reviewedFile})
   }catch(e){el('modalErr').textContent=e.message;return}
   button.disabled=pick.disabled=true;
   if(confirm)el('reviewCheck').disabled=true;
   el('directStatus').textContent='Avataan Veikkaus…';
   const done=()=>{
    if(!button.isConnected)return;
    if(button.dataset.result==='pending'){
     el('directStatus').textContent='Samat rivit odottavat jo Veikkauksen välilehdellä. Käytä sitä tai sulje se ennen uutta siirtoa. Uutta luonnosta ei avattu.';
     return
    }
    const ok=button.dataset.result==='ok';
    el('directStatus').textContent=ok?'Rivit siirrettiin välilehdelle. Lisää tiedosto Veikkauksessa. Peliä ei ole vahvistettu.':'Siirtoa ei voitu varmistaa. Tarkista avautuneet välilehdet ja käytä tarvittaessa TXT-tiedostoa.';
    if(!ok)el('manualFile').open=true
   };
   const timer=setTimeout(done,15000);
   button.addEventListener('vakio-result',()=>{clearTimeout(timer);done()},{once:true})
  }
 };
 if(matching.length===1){pick.value=String(matching[0].id);pick.onchange()}
}
