import {createClient} from '@supabase/supabase-js';
export function service(){
 const url=process.env.VITE_SUPABASE_URL;
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key) throw new Error('Server Supabase environment variables are missing.');
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
export function response(res,status,body){res.setHeader('Cache-Control','private, no-store');return res.status(status).json(body);}
export async function authorize(req,res,adminOnly=false){
 const token=req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
 if(!token){response(res,401,{error:'Please sign in.'});return null;}
 const db=service();
 const {data:{user},error}=await db.auth.getUser(token);
 if(error||!user){response(res,401,{error:'Session expired. Please sign in again.'});return null;}
 const {data:profile,error:profileError}=await db.from('profiles').select('role').eq('id',user.id).single();
 if(profileError||!profile||(adminOnly&&profile.role!=='admin')){response(res,403,{error:'You do not have permission.'});return null;}
 return {db,user,profile};
}
