const KEY='monster-core-accounts-v1', LEGACY='monster-core-v1';
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
export const blank=()=>({version:1,mons:[],team:[],gold:0,mega:0,goldball:0,stone:0,ultra:0,dust:0,tutorial:false,hell:false,seen:[],dexCaught:[],firstOfferUsed:false,guideSeen:false,net:0,wins:0,explores:0});
export function profile(nick='트레이너',progress=blank()){return {id:id(),nick,style:0,closet:[],wear:{},level:1,xp:0,friends:[],progress}}
export function loadAccounts(storage){try{let a=JSON.parse(storage.getItem(KEY));if(a?.profiles?.length&&a.profiles.some(p=>p.id===a.active))return a}catch{}let p;try{p=JSON.parse(storage.getItem(LEGACY));if(p?.version!==1)p=blank()}catch{p=blank()}let t=profile('트레이너',p);gain(t,(p.mons?.length||0)*50+(p.wins||0)*100);return {active:t.id,profiles:[t]}}
export const saveAccounts=(storage,a)=>storage.setItem(KEY,JSON.stringify(a));
export const activeProfile=a=>a.profiles.find(p=>p.id===a.active);
export function gain(t,n){t.xp+=n;while(t.level<150&&t.xp>=t.level*100){t.xp-=t.level*100;t.level++}}
export const friendCode=t=>'MC-'+t.id+'-'+encodeURIComponent(t.nick).replace(/-/g,'%2D');
export function parseFriend(code){const m=String(code).trim().match(/^MC-([A-F0-9]{16})-(.+)$/i);if(!m)return null;try{let nick=decodeURIComponent(m[2]);if(!nick||nick.length>20||/[\u0000-\u001F\u007F]/.test(nick))return null;return {id:m[1].toUpperCase(),nick}}catch{return null}}
export function addFriend(t,code){const f=parseFriend(code);if(!f)return '친구 코드가 올바르지 않아.';if(f.id===t.id)return '내 코드는 추가할 수 없어.';if(t.friends.some(x=>x.id===f.id))return '이미 친구 목록에 있어.';t.friends.push(f);return ''}
