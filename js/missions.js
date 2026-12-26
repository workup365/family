export function setupMissions({rpc,getContext,getActive,getFamilyId,refreshBalance,renderDailyReward}){
 const $=id=>document.getElementById(id),page=$('missionPage'),list=$('missionList'),date=$('missionDate'),notice=$('missionNotice');
 let seq=0,busy=false,activeTab="required",lastMember=null,lastDate=null,selectedDate=null,followToday=true,lastToday=null;
 const dateFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});
 const today=()=>{const parts=Object.fromEntries(dateFormat.formatToParts(new Date()).map(p=>[p.type,p.value]));return `${parts.year}-${parts.month}-${parts.day}`;};
 const mid=m=>m.member_id??m.id;
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const close=()=>{seq++;activeTab='required';lastMember=null;lastDate=null;selectedDate=null;followToday=true;lastToday=null;page.hidden=true;$('modules').hidden=false;notice.textContent='';list.replaceChildren();};
 const errorText=e=>{const m=String(e?.message??'');if(m.includes('PLAN_CANNOT_BE_EMPTY'))return '이미 계획을 등록했으니 한 가지 이상 남겨 주세요.';if(m.includes('STUDY_PLAN_REQUIRED'))return '먼저 오늘의 공부계획을 저장해 주세요.';if(m.includes('STUDY_PLAN_INCOMPLETE'))return '공부계획을 저장하고 모든 항목을 완료해 주세요.';if(m.includes('PLAN_CHANGED_RELOAD'))return '다른 기기에서 계획이 변경되었어요. 화면을 다시 열어 주세요.';if(m.includes('PLAN_LOCKED'))return '이미 완료 처리한 계획은 수정할 수 없어요.';if(m.includes('MISSION_EXEMPT'))return '오늘은 면제된 미션이에요.';return '처리하지 못했어요. 잠시 후 다시 시도해 주세요.';};
 const refresh=async()=>{
  if(page.hidden||!getActive())return;
  const ticket=++seq,f=getFamilyId(),member=mid(getActive()),now=today(),d=followToday?now:(selectedDate||now),current=d===now;
  date.max=now;date.value=d;selectedDate=d;lastToday=now;
  $('missionTitle').textContent=current?'오늘의 미션':'미션 기록';$('missionReadOnly').hidden=current;$('missionToday').hidden=current;
  if(member!==lastMember||d!==lastDate){activeTab='required';lastMember=member;lastDate=d;}
  const people=getContext().members.filter(p=>p.is_active!==false);
  notice.textContent='불러오는 중…';list.replaceChildren();$('missionProgress').replaceChildren();
  try{
   const relevant=await rpc('get_daily_missions',{p_family_id:f,p_member_id:member,p_date:d});
   if(!Array.isArray(relevant))throw Error('INVALID_MISSIONS');
   if(ticket!==seq)return;
   const groupRows=new Map([[member,relevant]]);
   if(relevant.some(m=>m.mission_type==='GROUP')){
    await Promise.all(people.filter(p=>mid(p)!==member).map(async p=>{const rows=await rpc('get_daily_missions',{p_family_id:f,p_member_id:mid(p),p_date:d});if(!Array.isArray(rows))throw Error('INVALID_MISSIONS');groupRows.set(mid(p),rows);}));
   }
   if(ticket!==seq)return;
   const isExempt=m=>m.is_exempt||m.status==='EXEMPT';
   const required=relevant.filter(m=>m.is_required&&!isExempt(m));
   const optional=relevant.filter(m=>!m.is_required&&!isExempt(m));
   const done=required.filter(m=>m.status==='COMPLETED').length;
   const optionalDone=optional.filter(m=>m.status==='COMPLETED').length;
   const prog=$('missionProgress'),tabs=node('div',null,'mission-tabs');
   tabs.setAttribute('role','group');tabs.setAttribute('aria-label','미션 종류');
   const panels={
    required:node('section',null,'mission-tab-panel'),
    optional:node('section',null,'mission-tab-panel')
   };
   const buttons={};
   function selectTab(key){
    activeTab=key;
    for(const name of ['required','optional']){
     buttons[name].setAttribute('aria-pressed',String(name===key));panels[name].hidden=name!==key;
    }
   }
   for(const [key,label,n,total] of [['required','필수 미션',done,required.length],['optional','선택 미션',optionalDone,optional.length]]){
    const b=node('button',null,'mission-tab mission-tab-'+key);b.type='button';b.id='mission-tab-'+key;
    b.append(node('span',label,'mission-tab-label'),node('strong',`${n} / ${total}`,'mission-tab-count'));
    b.setAttribute('aria-controls','mission-panel-'+key);
    b.onclick=()=>selectTab(key);buttons[key]=b;tabs.append(b);
    panels[key].id='mission-panel-'+key;panels[key].setAttribute('aria-labelledby',b.id);
   }
   prog.append(tabs);
   const bar=node('progress');bar.max=Math.max(1,required.length);bar.value=done;bar.setAttribute('aria-label','필수 미션 진행률');prog.append(bar);
   if(required.length>0&&done===required.length){
    const congrats=node('p','🎉 필수 미션 모두 완료! 정말 잘했어요!','mission-all-clear');congrats.setAttribute('role','status');prog.append(congrats);
   }
   list.append(panels.required,panels.optional);selectTab(activeTab);
   if(current&&renderDailyReward){void renderDailyReward(prog,{family:f,member,isCurrent:current,stillCurrent:()=>ticket===seq&&!page.hidden&&d===today()});}
   if(!relevant.some(m=>m.is_required))panels.required.append(node('p','오늘의 필수 미션이 없어요.','mission-empty'));
   if(!relevant.some(m=>!m.is_required))panels.optional.append(node('p','오늘의 선택 미션이 없어요.','mission-empty'));
   notice.textContent='';
   async function act(fn,msg='✨ 미션 기록이 반영되었어요!'){
    if(busy||ticket!==seq||!current)return;if(d!==today()){await refresh();return;}busy=true;page.setAttribute('aria-busy','true');
    try{await fn();await refreshBalance();if(ticket===seq){await refresh();notice.textContent=msg;}}
    catch(e){if(ticket===seq)notice.textContent=errorText(e);}
    finally{busy=false;page.removeAttribute('aria-busy');}
   }
   const ordered=[...relevant].sort((a,b)=>Number(b.is_required)-Number(a.is_required)||(a.display_order??0)-(b.display_order??0));
   for(const m of ordered){
    const missionPanel=m.is_required?panels.required:panels.optional;
    const recorded=['COMPLETED','PENDING'].includes(m.status);
    const exempt=m.is_exempt||m.status==='EXEMPT';
    const card=node('article',null,'mission-card'),head=node('div',null,'mission-head');
    head.append(node('strong',m.title),node('span',`+${m.reward_points} ${getContext().settings?.currency_name??'P'}`,'mission-reward'));
    card.append(head,node('small',`${m.mission_type==='GROUP'?'공동':'개인'} 미션 · ${exempt?'오늘 면제':m.requires_approval?'승인 필요':'즉시 완료'}`));
    if(m.description)card.append(node('p',m.description));
    if(exempt){card.append(node('p','오늘은 쉬어도 괜찮아요.','mission-done'));missionPanel.append(card);continue;}
    if(m.study_plan_for_mission_id){
     if(!recorded&&current){card.append(node('p','아래 공부계획 실천하기에서 계획을 저장하면 자동 완료돼요.','mission-done'));
      const b=node('button','공부계획으로 이동','mission-check');b.disabled=!current;b.onclick=()=>{const target=$('today-study-plan');if(target){if(panels.required.contains(target))selectTab('required');else selectTab('optional');target.scrollIntoView({behavior:'smooth',block:'start'});}};card.append(b);}
    }else if(m.requires_study_plan){
     card.id='today-study-plan';
     const plan=await rpc('get_self_study_plan_29',{p_family_id:f,p_member_id:member,p_mission_id:m.mission_id,p_date:d});
     if(ticket!==seq)return;
     const saved=Array.isArray(plan.items)?plan.items:[],items=saved.map(x=>({...x}));const editable=current&&!plan.locked&&!recorded;
     const panel=node('div',null,'study-plan'),rows=node('div');panel.append(node('strong','나의 공부계획'),rows);
     const add=node('button','+ 공부 추가');const save=node('button','계획 저장');save.className='mission-check';
     const complete=node('button','✓ 공부계획 모두 실천 완료','mission-check');
     const refreshControls=()=>{const dirty=JSON.stringify(items)!==JSON.stringify(saved);save.disabled=!editable||!dirty||!items.length||items.some(x=>!x.task.trim()||!x.amount.trim());add.disabled=!editable||items.length>=20;complete.disabled=!current||recorded||dirty||!saved.length||!saved.every(x=>x.is_done);};
     const renderRows=()=>{rows.replaceChildren();if(!items.length)rows.append(node('p','오늘 할 숙제나 공부를 추가해요.'));
      items.forEach((item,i)=>{const row=node('div',null,'study-row'),check=node('input');check.type='checkbox';check.checked=!!item.is_done;check.disabled=!editable;check.setAttribute('aria-label',`공부 ${i+1} 완료`);check.onchange=()=>{item.is_done=check.checked;refreshControls();};
       const task=node('input');task.placeholder='무엇을 공부할까?';task.setAttribute('aria-label',`공부 ${i+1} 내용`);task.maxLength=200;task.value=item.task;task.disabled=!editable;task.oninput=()=>{item.task=task.value;refreshControls();};
       const amount=node('input');amount.placeholder='분량 또는 시간';amount.setAttribute('aria-label',`공부 ${i+1} 분량 또는 시간`);amount.maxLength=100;amount.value=item.amount;amount.disabled=!editable;amount.oninput=()=>{item.amount=amount.value;refreshControls();};
       row.append(check,task,amount);if(editable){const remove=node('button','삭제');remove.onclick=()=>{items.splice(i,1);renderRows();};row.append(remove);}rows.append(row);
      });refreshControls();};
     add.onclick=()=>{if(items.length<20){items.push({task:'',amount:'',is_done:false});renderRows();}};
     save.onclick=()=>act(()=>rpc('save_self_study_plan_29',{p_family_id:f,p_member_id:member,p_mission_id:m.mission_id,p_date:d,p_items:items,p_expected_items:saved}),'공부계획을 저장했어요! 첫 등록 보상은 하루 한 번이에요.');
     complete.onclick=()=>act(()=>rpc('complete_mission',{p_family_id:f,p_member_id:member,p_mission_id:m.mission_id}));
     if(editable)panel.append(add,save);if(!recorded&&current)panel.append(complete);renderRows();card.append(panel);
    }else if(m.mission_type==='GROUP'){
     const selected=new Set(),group=node('div',null,'mission-group'),submit=node('button','선택한 가족 완료','mission-check');submit.disabled=true;
     for(const person of people){
      const id=mid(person),other=groupRows.get(id)?.find(x=>x.mission_id===m.mission_id);if(!other)continue;
      const state=other.status,available=!other.is_exempt&&!['EXEMPT','PENDING','COMPLETED'].includes(state);
      const b=node('button',person.member_name+(state==='PENDING'?' · 대기':state==='COMPLETED'?' · 완료':other.is_exempt?' · 면제':''));b.disabled=!current||!available;b.setAttribute('aria-pressed','false');
      b.onclick=()=>{if(selected.has(id))selected.delete(id);else selected.add(id);b.setAttribute('aria-pressed',String(selected.has(id)));submit.disabled=!selected.size;};group.append(b);
     }
     submit.onclick=()=>act(()=>rpc('complete_group_mission',{p_family_id:f,p_mission_id:m.mission_id,p_member_ids:[...selected]}));card.append(group);if(current)card.append(submit);
    }else if(!recorded&&current){
     const b=node('button','✓ 미션 완료','mission-check');b.disabled=!current;b.onclick=()=>act(()=>rpc('complete_mission',{p_family_id:f,p_member_id:member,p_mission_id:m.mission_id}));card.append(b);
    }
    if(recorded){
     card.append(node('p',m.status==='PENDING'?'승인 대기 중':'✓ 완료했어요!','mission-done'));
     if(current&&!m.study_plan_for_mission_id){const b=node('button','완료 취소','mission-cancel');b.disabled=!current;b.onclick=()=>{if(confirm('완료 기록을 취소할까요? 지급된 포인트는 회수될 수 있어요.'))act(()=>rpc('cancel_mission',{p_family_id:f,p_member_id:member,p_record_id:m.record_id}));};card.append(b);}
    }
    if(!current&&!recorded)card.append(node('p','미완료','mission-history-status'));
    missionPanel.append(card);
   }
  }catch(e){if(ticket===seq)notice.textContent=errorText(e);}
 };
 const tile=$('modules').firstElementChild;tile.setAttribute('role','button');tile.tabIndex=0;tile.querySelector('small').textContent='오늘도 도전!';
 tile.onclick=()=>{followToday=true;selectedDate=today();$('modules').hidden=true;page.hidden=false;refresh();};tile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tile.click();}};
 $('missionBack').onclick=close;
 date.onchange=()=>{
  const value=date.value,now=today();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value>now){date.value=selectedDate||now;return;}
  selectedDate=value;followToday=value===now;refresh();
 };
 $('missionToday').onclick=()=>{followToday=true;selectedDate=today();refresh();};
 // 오늘을 보고 있을 때만 자정에 새 날짜로 이동. 과거 조회는 선택한 날짜 유지.
 const refreshIfNewDay=()=>{if(!page.hidden&&!busy&&getActive()&&lastToday!==today()){if(followToday)refresh();else{lastToday=today();date.max=lastToday;}}};

 document.addEventListener('visibilitychange',refreshIfNewDay);
 setInterval(refreshIfNewDay,30000);
 return {close,refresh};
}
