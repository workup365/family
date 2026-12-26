export const species=[
['화륵몬','불','일반',17250,90,180,['물'],{'풀':20},'풀 공격을 받으면 20% 확률로 다음 공격 1.5배.','화륵활활몬',0xff682d],
['워터워터','물','일반',15000,60,150,[],{'불':10},'상대의 내성과 자신에게 불리한 특기를 무시. 약점은 적용.','워터웨이브',0x38c7ff],
['버섯버섯','풀','일반',14700,80,170,['불'],{},'물 일반 공격을 5% 확률로 무효화하고 피해의 5% 회복.','버섯킹',0xa9df58],
['볼트릭','전기','희귀',13500,105,210,['땅'],{'전기':20},'일반 공격 시 10% 확률로 추가 공격.','썬더볼트릭',0xf9d548],
['록크러','바위','전설',22500,85,200,['물','풀'],{'불':30},'체력 30% 이하일 때 받는 피해 20% 감소.','록타이탄',0xc89a70],
['윈드윙','바람','희귀',12750,95,185,['전기'],{'풀':20},'교체 후 첫 공격 피해 2배.','스톰윙',0x63e5c6],
['솔라링','빛','희귀',15000,80,220,['어둠'],{'빛':20},'필살기 사용 후 최대 체력 5% 회복.','솔라라이온',0xffd06b],
['메탈론','강철','전설',24000,80,190,['불','전기'],{'바위':35},'상대 필살기 피해 15% 감소.','메탈제왕',0x99bccd],
['드라칸','드래곤','신화',18000,115,260,['얼음'],{'불':20},'상대를 쓰러뜨리면 다음 공격 피해 2배.','드라카이저',0xef6263],
['네뷸론','우주','환상',16500,90,300,[],{},'일반 공격 시 5% 확률로 필살기 게이지 5 추가.','갤럭시론',0xb19aff]
].map((a,id)=>({id,name:a[0],type:a[1],rank:a[2],hp:a[3],atk:a[4],ult:a[5],weak:a[6],res:a[7],skill:a[8],evo:a[9],color:a[10]}));
export const rankColor={'일반':'#b4c6d6','희귀':'#69b7ff','전설':'#ffc95c','환상':'#bf9cff','신화':'#ff8c82'};
export const modes=[
{label:'튜토리얼',hp:.5,atk:.5,interval:1000,delay:Infinity,shield:1,gold:5000,xp:100,swap:20000},
{label:'쉬움',hp:1,atk:1.2,interval:700,delay:3000,shield:2,gold:300,xp:50,swap:20000},
{label:'보통',hp:1.3,atk:1.5,interval:500,delay:1500,shield:3,gold:700,xp:100,swap:20000},
{label:'어려움',hp:2.5,atk:2.7,interval:250,delay:0,shield:3,gold:2000,xp:300,swap:20000},
{label:'지옥',hp:5.5,atk:5.8,interval:90,delay:0,shield:5,gold:10000,xp:1000,swap:15000}];
export const nameOf=m=>m.evo===2?'울트라 '+species[m.id].evo:m.evo===1?species[m.id].evo:species[m.id].name;
export function growth(lv){let g=1;for(let l=2;l<=lv;l++)g+=l%10===0?.13:l%5===0?.07:.03;return g}
export function stats(m){const d=species[m.id],mul=m.ratio*growth(m.lv)*(m.evo===2?15:m.evo===1?3:1)*Math.pow(1.1,m.up||0);return {hp:Math.floor(d.hp*mul+1e-6),atk:Math.floor(d.atk*mul+1e-6),ult:Math.floor(d.ult*mul+1e-6)}}
export function ratio(uniform=false){let r=Math.random(),a=0.5,b=3;if(!uniform){[a,b]=r<.2?[.5,.9]:r<.8?[.9,1.2]:r<.95?[1.2,1.5]:r<.99?[1.5,2]:r<.999?[2,2.5]:[2.5,3]}return Math.round((a+Math.random()*(b-a))*100)/100}
export function wildId(){let r=Math.random()*100,ids=r<64.1?[0,1,2]:r<91.6?[3,5,6]:r<96.6?[4,7]:r<99?[9]:[8];return ids[Math.floor(Math.random()*ids.length)]}
export function newMon(id,r=ratio()){return {uid:Date.now().toString(36)+Math.random().toString(36).slice(2,8),id,ratio:r,lv:1,xp:0,evo:0,up:0}}
export function exp(m,amount){m.xp+=amount;while(m.lv<150&&m.xp>=m.lv*1000){m.xp-=m.lv*1000;m.lv++}}
export function captureChance(m,ball){let base=Math.min(40,15/Math.pow(m.ratio,2.5));return ball===2?100:Math.min(100,base+(ball===1?40:0))}
export function fleeChance(fails){return Math.min(100,3+Math.floor(fails/5)*7.5)}
export function synergy(team){let ids=team.filter(m=>m.hp>0).map(m=>m.id);let has=(...a)=>a.every(i=>ids.includes(i));let s={names:[],atk:1,ult:1,heal:0,castheal:0,extra:0,charge:0};if(has(0,1,2)){s.names.push('매운 버섯라면');s.ult=1.3;s.heal=.03;s.castheal=.05}else if(has(0,1)){s.names.push('라면 끓이기');s.ult=1.2}
if(has(3,5,1)){s.names.push('번개 용오름');s.extra=.15;s.charge+=15}else if(has(3,5)){s.names.push('뇌폭풍');s.extra=.05}
if(has(2,6)){s.names.push('광합성');s.heal+=.01}if(has(4,7)){s.names.push('라이벌 동맹');s.atk=1.2}if(has(8,9)){s.names.push('우주의 지배자');s.charge+=10}return s}
