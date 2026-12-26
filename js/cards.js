// 30-1: 보상 판정·추첨·저장은 서버 RPC로만 처리한다.
export function setupCards({db,rpc,getActive,getFamilyId}){
 const $=id=>document.getElementById(id),page=$('cardPage'),list=$('cardCollection'),notice=$('cardNotice');
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const uid=m=>m?.member_id??m?.id;
 let seq=0;
 const safeCard=c=>c&&typeof c.card_id==='string'&&typeof c.card_name==='string';
 const imageFor=(img,url,family)=>{
  if(typeof url!=='string')return;
  if(/^assets\/monsters\/\d{3}\.webp$/.test(url)){img.src=url;return;}
  // 등록된 공개 몬스터 이미지의 정확한 HTTPS 경로만 허용 (기존 비공개 Storage 보호 유지).
  if(/^https:\/\/workup365\.github\.io\/family\/assets\/monsters\/\d{3}\.webp$/.test(url)){img.src=url;return;}
  const prefix='storage://card-images/';
  if(url.startsWith(prefix)){
   const path=url.slice(prefix.length);
   if(!path.startsWith(family+'/')||path.split('/').some(x=>x==='..'||x==='.'))return;
   db.storage.from('card-images').createSignedUrl(path,120).then(({data,error})=>{if(!error&&data?.signedUrl&&img.isConnected)img.src=data.signedUrl;}).catch(()=>{});
  }
 };
 const appendCard=(parent,c,owned=true)=>{
  if(!safeCard(c))return;
  const a=node('article',null,'monster-card'+(owned?'':' locked'));
  if(owned){const img=node('img');img.alt=c.card_name;img.loading='lazy';imageFor(img,c.image_url,getFamilyId());a.append(img);}
  else{a.append(node('div','?','monster-locked'));}
  a.append(node('strong',owned?c.card_name:'미획득 카드'));
  if(owned)a.append(node('small',`${c.rarity??c.rarity_code??''}${c.quantity!=null?' · '+Number(c.quantity)+'장':''}`));
  parent.append(a);
 };
 const close=()=>{seq++;page.hidden=true;list.replaceChildren();notice.textContent='';$('modules').hidden=false;};
 async function refresh(){
  if(page.hidden||!getActive())return;
  const ticket=++seq,f=getFamilyId(),m=uid(getActive());
  notice.textContent='도감을 불러오는 중…';list.replaceChildren();
  try{
   const result=await rpc('get_member_card_catalog',{p_family_id:f,p_member_id:m,p_limit:200});
   if(seq!==ticket||page.hidden)return;
   if(!Array.isArray(result))throw Error('CATALOG_RESPONSE');
   const cards=result;
   notice.textContent=`수집 ${cards.filter(c=>c.is_discovered===true).length} / ${cards.length}종`;
   for(const c of cards)appendCard(list,c,c.is_discovered===true);
   if(!cards.length)list.append(node('p','아직 등록된 카드가 없어요.','mission-empty'));
  }catch(_){if(seq===ticket)notice.textContent='카드도감을 불러오지 못했어요. 다시 시도해 주세요.';}
 }
 const tile=$('modules').children[5];tile.tabIndex=0;tile.setAttribute('role','button');tile.querySelector('small').textContent='내 몬스터 모음';
 tile.onclick=()=>{$('modules').hidden=true;page.hidden=false;refresh();};tile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tile.click();}};
 $('cardBack').onclick=close;$('cardRefresh').onclick=refresh;
 async function renderDaily(target,{family,member,isCurrent,stillCurrent}){
  if(!isCurrent||getActive()?.member_type==='PARENT')return;
  const block=node('section',null,'daily-pack');let pending=false;
  try{
   const args={p_family_id:family,p_member_id:member};
   const status=await rpc('get_daily_pack_30',args);
   if(!stillCurrent())return;
   if(!status||(!status.eligible&&!status.opened))return;
   target.append(block);
   function renderOpened(cards){
    block.replaceChildren(node('strong','🎉 오늘의 카드팩 개봉 완료!'),node('p','획득한 카드는 도감에 저장했어요.'));
    const grid=node('div',null,'monster-reveal');for(const c of cards??[])appendCard(grid,c,true);block.append(grid);
   }
   if(status.opened){renderOpened(status.cards);return;}
   block.append(node('strong','🎉 ALL CLEAR!'),node('p','오늘의 무료 몬스터 카드팩'));
   const icon=node('div','★','daily-pack-icon');icon.setAttribute('aria-hidden','true');block.append(icon);
   const open=node('button','카드팩 3장 열기','daily-pack-open');open.type='button';const message=node('p','','daily-pack-message');block.append(open,message);
   open.onclick=async()=>{
    if(pending||!stillCurrent())return;pending=true;open.disabled=true;message.textContent='카드팩을 열고 있어요…';
    try{const result=await rpc('open_daily_pack_30',args);if(!stillCurrent())return;if(!result?.opened||!Array.isArray(result.cards)||result.cards.length!==3)throw Error('PACK_RESPONSE');renderOpened(result.cards);}
    catch(_){if(stillCurrent())message.textContent='지금은 개봉하지 못했어요. 다시 시도해 주세요.';}
    finally{pending=false;open.disabled=false;}
   };
  }catch(_){if(stillCurrent())target.append(node('p','카드팩 보상 확인에 실패했어요. 새로고침 후 다시 확인해 주세요.','daily-pack-message'));}
 }
 return {close,refresh,renderDaily};
}
