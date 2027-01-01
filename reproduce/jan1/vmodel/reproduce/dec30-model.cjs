const day=d=>Date.parse(d)/86400000, sum=a=>a.reduce((s,v)=>s+v,0), norm=a=>a.map(v=>v/sum(a)), mark=o=>o.length==3&&o.every(v=>Number.isFinite(v)&&v>1)?norm(o.map(v=>1/v)):null, mix=(a,b,t)=>a.map((v,i)=>t*v+(1-t)*b[i]), best=p=>p.indexOf(Math.max(...p)),clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function pois(x,y,r=0){
 let q=[0,0,0];
 for(let i=0,u=Math.exp(-x);i<24;i++,u*=x/i)for(let j=0,v=Math.exp(-y);j<24;j++,v*=y/j){
 let dc=i+j>2||i>1||j>1?1:i?(j?1-r:1+y*r):(j?1+x*r:1-x*y*r);
 q[1+Math.sign(j-i)]+=u*v*Math.max(0,dc)}
 return norm(q)
}
// All historical rows are chronological. Rebuild the league using matches strictly before the date.
function fit(data,t){
 const g=data.filter(m=>day(m[1])<t),n=g.length,base=[0,1].map(k=>(sum(g.map(m=>m[4+k]))+30*(k?1.2:1.50))/(n+30));
 let T={};function team(k){return T[k]??={elo:1500,n:0,nx:0,last:0,log:[],A:[1,1],D:[1,1],f:0}}
 for(let m of g){
 let [,d,a,b,h,v,x,y]=m,l=team(a),r=team(b),dt=day(d);
 let e=1/(1+10**((r.elo-l.elo-55)/400)),chg=23*((1+Math.sign(h-v))/2-e);
 l.elo+=chg;r.elo-=chg;
 let ok=x!=null&&y!=null&&t-dt>=8;
 let w=Math.pow(0.5,(t-dt)/90);
 for(let [s,o,z,hg,vg,hx,vx] of [[l,r,0,h,v,x,y],[r,l,1,v,h,y,x]]){
 s.n++;s.last=dt;s.nx+=+ok;s.log.push({o,z,w,hg,vg,gf:ok?.35*hg+.65*hx:hg,ga:ok?.35*vg+.65*vx:vg})
 }}
 for(let k=0;k<4;k++){
 let step=[];
 for(let s of Object.values(T))for(let j=0;j<2;j++){
 let a=7,b=7,c=7,d=7;
 for(let m of s.log){let {z,w,o}=m;a+=w*(j?m.gf:m.hg);b+=w*base[z]*o.D[j];c+=w*(j?m.ga:m.vg);d+=w*base[1-z]*o.A[j]}
 step.push([s,j,a/b,c/d])
 }
 for(let [s,j,a,d] of step){s.A[j]=a;s.D[j]=d}
 }
 for(let s of Object.values(T)){
 s.f=sum(s.log.slice(-5).map(m=>m.gf-m.ga-base[m.z]*s.A[1]*m.o.D[1]+base[1-m.z]*s.D[1]*m.o.A[1]))/5
 }
 return {T,base}
}
function predict(f,h,v,t){
 let {T,base}=f,l=T[h],r=T[v];if(!l||!r)return null;
 let alt=[0,1].map(j=>[base[0]*l.A[j]*r.D[j],base[1]*r.A[j]*l.D[j]]);
 let rest=clamp(t-l.last,2,7)-clamp(t-r.last,2,7);
 let swing=.06*clamp(l.f-r.f,-2,2)+.018*rest;
 alt.push(alt[1].map((x,i)=>x*Math.exp((i?-1:1)*swing)));
 let a=clamp((l.elo-r.elo)/380,-.8,.8);
 alt.push([base[0]*Math.exp(a),base[1]*Math.exp(-a)]);
 return {alt:alt.map(z=>z.map(v=>clamp(v,.22,4.2))),n:[l.n,r.n],nx:[l.nx,r.nx],last:[l.last,r.last],elo:[l.elo,r.elo],form:[l.f,r.f]}
}

module.exports={day,fit,predict,pois,norm,mark};
