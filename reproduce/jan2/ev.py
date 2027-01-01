from pathlib import Path
import json,math,itertools,numpy as np
R=Path(__file__).resolve().parent
D=json.loads((R/'search-result.json').read_text());K=13;N=3**K;pow3=[3**i for i in range(K)];marks='1X2'
def code(s):return sum(marks.index(c)*pow3[i] for i,c in enumerate(s))
def row(c):return ''.join(marks[c//p%3] for p in pow3)
n0=np.zeros(N,dtype=np.int64)
for l in (R/'vakio_1.txt').read_text().splitlines()[2:]:
 a=l.split();n0[code(''.join(a[:K]))]=round(float(a[K])*4)
def adjacency(v):
 cube=v.reshape((3,)*K);out=np.zeros_like(cube)
 for ax in range(K):out+=cube.sum(axis=ax,keepdims=True)-cube
 return out.ravel()
n1=adjacency(n0);twice=adjacency(n1)-n1-26*n0
assert np.all(twice%2==0)
n2=twice//2;triple=adjacency(n2)-24*n1-2*n2
assert np.all(triple%3==0)
n3=triple//3
counts=[n0,n1,n2,n3];sizes=[1,26,312,2288]
for d in range(4):assert counts[d].min()>=0 and counts[d].sum()==n0.sum()*sizes[d]
P=np.ones(N);idx=np.arange(N)
for i,m in enumerate(D['matches']):P*=np.array(m['p'])[idx//pow3[i]%3]
assert abs(P.sum()-1)<1e-12
def neighbors(c,d):
 if d==0:yield c;return
 digits=[c//p%3 for p in pow3]
 for js in itertools.combinations(range(K),d):
  for vals in itertools.product(*[[a for a in range(3) if a!=digits[j]] for j in js]):yield c+sum((v-digits[j])*pow3[j] for j,v in zip(js,vals))
def money(v):return math.floor((v+1e-9)*100)/100
# 10-correct can be reduced from ordinary 15% to 9% under the rules.
# Use 9% as conservative tier pool for this snapshot, not 15%.
pools=[D['impliedFullHitPool'][0],D['turnoverEUR']*.13,D['turnoverEUR']*.09,D['turnoverEUR']*.09]
for g in D['groups']:
 n=g['existingUnits'];inds=np.flatnonzero(n0==n);ranked=inds[np.argsort(-P[inds],kind='stable')[:5]]
 assert [row(c) for c in ranked]==[r['row'] for r in g['rows']]
 for r in g['rows']:
  c=code(r['row']);er=[];pr=[];pays=[]
  for d in range(4):
   outcomes=list(neighbors(c,d));assert len(outcomes)==sizes[d]
   value=0;mass=0;payvals=[]
   for y in outcomes:
    payout=money(pools[d]/(int(counts[d][y])+1))
    if d>0 and payout<2:payout=0
    value+=P[y]*payout;mass+=P[y];payvals.append(payout)
   er.append(value);pr.append(mass);pays.append([min(payvals),max(payvals)])
  r.update(expectedReturnByTierOrdinary=er,exactHitProbabilityByTier=pr,payoutRangeByTierOrdinary=pays,expectedReturnOrdinary=sum(er),evOrdinary=sum(er)-.25,roiOrdinary=sum(er)/.25-1)
  bonus=P[c]*(max(200000,money(pools[0]))-money(pools[0])) if n==0 else 0
  r.update(expectedReturnWithConditionalGuarantee=sum(er)+bonus,evWithConditionalGuarantee=sum(er)+bonus-.25,roiWithConditionalGuarantee=(sum(er)+bonus)/.25-1)
  r['fullHitPayoutOrdinary']=money(pools[0]/(n+1))
  r['fullHitPayoutSoleGuarantee']=max(200000,money(pools[0])) if n==0 else r['fullHitPayoutOrdinary']
  assert r['fullHitPayoutOrdinary']>=5000
  sensitivity=[]
  for extra in [0,1,2,5]:
   ret=0
   for d in range(4):
    for y in neighbors(c,d):
     payout=money(pools[d]/(int(counts[d][y])+1+extra))
     if d==0 and n+extra==0:payout=max(200000,payout)
     if d>0 and payout<2:payout=0
     ret+=P[y]*payout
   sensitivity.append({'additionalIdenticalUnits':extra,'fullHitPayout':max(200000,money(pools[0])) if n+extra==0 else money(pools[0]/(n+1+extra)),'roi':ret/.25-1})
  r['sensitivity']=sensitivity
  print(n,r['row'],'1/',round(1/r['p']),'pay',r['fullHitPayoutOrdinary'],'EVbase',round(r['evOrdinary'],4),'ROIbase',round(100*r['roiOrdinary'],1),'ROIsole',round(100*r['roiWithConditionalGuarantee'],1),'deviations',r['deviations'])
# Direct independent count checks, including distances 0/1/2/3.
for g in D['groups']:
 c=code(g['rows'][0]['row'])
 for y in [c,next(neighbors(c,1))]:
  dist=np.zeros(N,dtype=np.int8)
  for j,p in enumerate(pow3):dist+=(idx//p%3!=y//p%3)
  for d in range(4):assert int(n0[dist==d].sum())==int(counts[d][y])
allrows=[r for g in D['groups'] for r in g['rows']];allcodes=[code(r['row']) for r in allrows]
def hamming(a,b):return sum(a//p%3!=b//p%3 for p in pow3)
for r,c in zip(allrows,allcodes):
 ret=0;bonus=0
 for d in range(4):
  for y in neighbors(c,d):
   own=sum(hamming(y,z)==d for z in allcodes);payout=money(pools[d]/(int(counts[d][y])+own))
   if d==0 and int(counts[d][y])+own==1:bonus+=P[y]*(max(200000,payout)-payout)
   if d>0 and payout<2:payout=0
   ret+=P[y]*payout
 r['portfolioReturnOrdinary']=ret;r['portfolioReturnWithConditionalGuarantee']=ret+bonus
D['tenRowPortfolio']={'priceEUR':2.5,'fullHitProbability':sum(r['p'] for r in allrows),'expectedReturnOrdinary':sum(r['portfolioReturnOrdinary'] for r in allrows),'expectedReturnWithConditionalGuarantee':sum(r['portfolioReturnWithConditionalGuarantee'] for r in allrows)}
D['lowerTierMethod']={'basis':'Conservative frozen snapshot, 13/12/11/10 tiers; reallocation excluded; 10 tier uses minimum 9% instead of normal 15%; own row(s) in winning counts; own stakes not added to pool; lower prizes below EUR2 omitted; cents truncated','poolShares':[.26,.13,.09,.09],'source':'https://www.finlex.fi/fi/viranomaiset/maarayskokoelmat/sisaministerio/2026/2','section':'24.3 pages70-71','futureStakesForecast':False,'soleGuarantee':'EUR200000 only if exactly one base winning unit at closing'}
D['checks'].update(independentProbabilityEnumeration=True,neighborCountsCheckedDirectly=True,allProbabilityMass=float(P.sum()),allRowsHave13Matches=True,allMinWinPass=True)
(R/'result.json').write_text(json.dumps(D,ensure_ascii=False,indent=2));print('Portfolio',D['tenRowPortfolio'])
