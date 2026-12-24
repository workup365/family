import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import {SUPABASE_URL,SUPABASE_KEY} from './config.js';
export const db = SUPABASE_KEY.startsWith('PASTE_') ? null : createClient(SUPABASE_URL,SUPABASE_KEY);
export async function rpc(name,args={}){const {data,error}=await db.rpc(name,args);if(error)throw error;return data;}
