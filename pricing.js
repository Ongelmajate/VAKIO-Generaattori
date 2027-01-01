// Monetary amounts are parsed and multiplied in whole cents.
const MAX_ROWS=4000;
function parseCents(input,name){
 const value=String(input??'').trim();
 if(!value)throw Error('Anna '+name.toLowerCase()+'.');
 const match=/^(\d+)(?:[,.](\d{0,2}))?$|^[,.](\d{1,2})$/.exec(value);
 if(!match)throw Error(name+' annetaan euroina enintään kahden desimaalin tarkkuudella.');
 const cents=Number((match[1]||'0')+(match[2]||match[3]||'').padEnd(2,'0'));
 if(!Number.isSafeInteger(cents))throw Error(name+' on liian suuri.');
 if(cents<=0)throw Error(name+' on annettava positiivisena lukuna.');
 return cents
}
function rowPlan({mode,qty,budget,price}){
 const countMode=mode==='count';
 if(!countMode&&mode!=='budget')throw Error('Valitse rivimäärä tai budjetti.');
 const text=String(qty??'').trim();
 if(countMode&&!text)throw Error('Anna rivimäärä.');
 if(countMode&&!/^\d+$/.test(text))throw Error('Anna rivimäärä kokonaislukuna.');
 const budgetCents=countMode?null:parseCents(budget,'Budjetti');
 const unit=countMode&&!String(price??'').trim()?null:parseCents(price,'Rivihinta');
 const limit=countMode?Number(text):Math.floor(budgetCents/unit);
 if(!countMode&&!limit)throw Error('Budjetti ei riitä yhteen riviin.');
 if(limit<1||limit>MAX_ROWS)throw Error('Yhdellä haulla voi muodostaa 1–4 000 riviä.');
 if(unit!==null&&!Number.isSafeInteger(unit*limit))throw Error('Kokonaishinta on liian suuri.');
 return {limit,unit,budgetCents,price:unit===null?null:unit/100}
}
function rowCost(plan,n){
 const cents=plan.unit===null?null:plan.unit*n;
 return {total:cents===null?null:cents/100,unused:plan.budgetCents===null?null:(plan.budgetCents-cents)/100}
}
function settlement(cost,paid){
 if(cost===null)return null;
 return {net:paid-cost,roi:paid/cost-1}
}
// A v3 file saved a budget but no price. Restore the exact lines by count
// unless the user specifically opts into the historical calculation.
function legacySettings(s,lines,oldPrice){
 if(oldPrice)return {...s,mode:'budget',qty:'',price:'0,25'};
 return {...s,mode:'count',qty:lines?.length?String(lines.length):'',price:'',order:s.order==='ev'?'balanced':s.order,
         turn:'',pot:'',emin:'',emax:'',paymin:'',paymax:''}
}
