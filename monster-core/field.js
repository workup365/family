// Chunked meadow; no movement boundary. Slots respawn independently after 45 seconds.
import {ratio,wildId} from './data.js';
export const CHUNK=14;
export const cell=n=>Math.floor((n+CHUNK/2)/CHUNK);
function rng(seed,x,z){let n=(seed^Math.imul(x,1597334677)^Math.imul(z,3812015801))>>>0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
export function createField(tutorial,seed=Math.floor(Math.random()*4294967296)){return {seed,tutorial,x:0,z:3,slots:new Map(),ignore:null,visited:new Set()}}
export function getChunk(f,cx,cz){let r=rng(f.seed,cx,cz),key=cx+','+cz,biome='초원';let spots=[[-4.8,-4.4],[0,-4.9],[4.8,-4.4],[-4.5,0],[4.5,0],[-3.6,4.3],[3.6,4.3]],monsters=spots.map(([x,z],i)=>{let slot=key+':'+i,state=f.slots.get(slot);if(state&&state.until>Date.now())return null;let gen=state?.gen||0,mr=rng(f.seed^Math.imul(gen+1,124571),cx*11+i,cz);let id=f.tutorial?(i+Math.abs(cx+cz))%3:wildId(mr);return {uid:'field-'+f.seed+'-'+cx+'-'+cz+'-'+i+'-'+gen,slot,id,ratio:ratio(false,mr),lv:1,xp:0,evo:0,up:0,x:cx*CHUNK+x+(mr()-.5)*.9,z:cz*CHUNK+z+(mr()-.5)*.9}}).filter(Boolean);let plants=Array.from({length:6},()=>({x:cx*CHUNK+(r()-.5)*12,z:cz*CHUNK+(r()-.5)*12,size:.35+r()*.8,type:r()<.15?0:r()<.25?1:2}));return {key,cx,cz,biome,monsters,plants}}
export function nearby(f,radius=1){let cx=cell(f.x),cz=cell(f.z),out=[];for(let z=cz-radius;z<=cz+radius;z++)for(let x=cx-radius;x<=cx+radius;x++)out.push(getChunk(f,x,z));return out}
export function finishMonster(f,m,removed){if(!f||!m)return;if(removed){const prev=f.slots.get(m.slot);f.slots.set(m.slot,{gen:(prev?.gen||0)+1,until:Date.now()+45000})}else f.ignore=m.uid}
