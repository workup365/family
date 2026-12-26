import {setupMissions} from './missions.js?v=301a';
import {setupCards} from './cards.js?v=301a';
import {db,rpc} from './api.js';
const $=id=>document.getElementById(id);let context=null,active=null, generation=0;
// 가족 선택 및 공동 미션 참여자 표시 순서만 변경 (ID·권한·DB 유지).
const memberOrder=new Map([['재윤',0],['재준',1],['엄마',2],['아빠',3]]);
const sortMembers=members=>[...members].sort((a,b)=>
 (memberOrder.get(a.member_name)??memberOrder.size)-(memberOrder.get(b.member_name)??memberOrder.size));
const modules=[['✅','미션 수행'],['🎯','목표 달성'],['📚','학습'],['📖','나만의 책장'],['🎨','나만의 작품'],['🃏','카드도감'],['💬','가족 소통'],['💌','가족 우체통'],['📅','가족 일정'],['⚙️','관리자']];
for(const [emoji,name] of modules){const el=document.createElement('div');el.className='module';const icon=document.createElement('span');icon.textContent=emoji;const label=document.createElement('strong');label.textContent=name;const small=document.createElement('small');small.textContent='연결 예정';el.append(icon,label,small);$('modules').append(el);}
function showLogin(){missionUI.close();cardsUI.close();context=null;active=null;$('login').hidden=false;$('home').hidden=true;$('profiles').hidden=true;$('logout').hidden=true;$('profiles').replaceChildren();}
function choose(member){active=member;$('greeting').textContent=`${member.member_name}님, 오늘도 즐겁게!`;$('balance').textContent=`보유 ${Number(member.balance??0).toLocaleString('ko-KR')} ${context.settings?.currency_name??'P'}`;for(const b of $('profiles').children)b.setAttribute('aria-pressed',String(b.dataset.id===String(member.member_id??member.id)));missionUI.refresh();cardsUI.refresh();}
async function load(session){const ticket=++generation;showLogin();if(!session)return;try{const families=await rpc('get_my_families');if(!Array.isArray(families)||families.length!==1)throw Error('가족 연결이 한 개일 때만 지원하는 초기 버전입니다.');const c=await rpc('get_family_context',{p_family_id:families[0].family_id??families[0].id});if(ticket!==generation)return;if(!Array.isArray(c.members)||!c.members.length)throw Error('구성원 정보를 확인해 주세요.');c.members=sortMembers(c.members);context=c;familyId=families[0].family_id??families[0].id;for(const m of c.members){const b=document.createElement('button');b.textContent=m.member_name;b.dataset.id=m.member_id??m.id;b.onclick=()=>choose(m);$('profiles').append(b);}choose(c.members[0]);$('login').hidden=true;$('home').hidden=false;$('profiles').hidden=false;$('logout').hidden=false;$('status').textContent='';}catch(e){if(ticket===generation)$('status').textContent='가족 정보를 불러오지 못했어요. 다시 로그인해 주세요.';}}
const cardsUI=setupCards({db,rpc,getActive:()=>active,getFamilyId:()=>familyId,getContext:()=>context});
const missionUI=setupMissions({db,rpc,renderDailyReward:cardsUI.renderDaily,getContext:()=>context,getActive:()=>active,refreshBalance:async()=>{const c=context;if(!c)return;const id=c.family?.id??c.family?.family_id??c.family_id??familyId;const fresh=await rpc('get_family_context',{p_family_id:id});if(context!==c)return;for(const m of c.members){const f=fresh.members.find(x=>(x.member_id??x.id)===(m.member_id??m.id));if(f)m.balance=f.balance;}if(active)$('balance').textContent=`보유 ${Number(active.balance??0).toLocaleString('ko-KR')} ${c.settings?.currency_name??'P'}`;},getFamilyId:()=>familyId});
let familyId=null;
// 입력값은 URL/form serialization 없이 Supabase 인증 API로만 전달한다.
const loginForm=$('loginForm'),loginEmail=$('loginEmail'),loginPassword=$('loginPassword'),loginSubmit=$('loginSubmit');
let loginBusy=false;
const setLoginReady=ready=>{loginEmail.disabled=!ready;loginPassword.disabled=!ready;loginSubmit.disabled=!ready;};
setLoginReady(false);
loginForm.addEventListener('submit',async e=>{
 e.preventDefault();
 if(!db||loginBusy||loginSubmit.disabled)return;
 if(!loginForm.checkValidity()){loginForm.reportValidity();return;}
 loginBusy=true;loginSubmit.disabled=true;$('status').textContent='';
 try{
  const {data,error}=await db.auth.signInWithPassword({email:loginEmail.value.trim(),password:loginPassword.value});
  if(error||!data?.session)throw Error('AUTH_FAILED');
  loginForm.reset();await load(data.session);
 }catch(_){$('status').textContent='로그인하지 못했어요. 이메일과 비밀번호를 확인하고 다시 시도해 주세요.';}
 finally{loginPassword.value='';loginBusy=false;loginSubmit.disabled=false;}
});
if(!db){
 $('status').textContent='로그인 설정을 확인해 주세요.';
}else{
 $('logout').onclick=async()=>{try{const {error}=await db.auth.signOut();if(error)throw error;++generation;showLogin();}catch(_){$('status').textContent='로그아웃하지 못했어요. 다시 시도해 주세요.';}};
 db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){++generation;showLogin();}});
 // 기존 세션 확인과 submit handler 준비가 끝난 뒤에만 입력을 허용.
 $('status').textContent='로그인 준비 중…';
 db.auth.getSession().then(async ({data,error})=>{
  if(error)throw error;
  $('status').textContent='';await load(data.session);
 }).catch(()=>{$('status').textContent='로그인 연결을 확인해 주세요. 다시 로그인할 수 있어요.';}).finally(()=>setLoginReady(true));
}
