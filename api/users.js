import {authorize,response} from '../server/auth.js';
const fail=(error)=>{if(error)throw new Error(error.message);};
const validId=(id)=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export default async function handler(req,res){
 try{
  const auth=await authorize(req,res,true);if(!auth)return;
  const {db,user}=auth;
  if(req.method==='GET'){
   let list=[],page=1;
   while(true){const {data,error}=await db.auth.admin.listUsers({page,perPage:100});fail(error);list.push(...data.users);if(data.users.length<100)break;page++;}
   const {data:profiles,error}=await db.from('profiles').select('id,display_name,role');fail(error);
   const map=new Map(profiles.map(p=>[p.id,p]));
   return response(res,200,{users:list.map(u=>({id:u.id,email:u.email,display_name:map.get(u.id)?.display_name||'',role:map.get(u.id)?.role||'member',created_at:u.created_at,last_sign_in_at:u.last_sign_in_at}))});
  }
  const b=typeof req.body==='string'?JSON.parse(req.body):req.body||{};
  if(!['POST','PATCH','DELETE'].includes(req.method)){res.setHeader('Allow','GET, POST, PATCH, DELETE');return response(res,405,{error:'Method not allowed.'});}
  if(req.method!=='POST'&&!validId(b.id))return response(res,400,{error:'Invalid user ID.'});
  if(req.method==='DELETE'){
   if(b.id===user.id)return response(res,400,{error:'You cannot delete your own account.'});
   const {error}=await db.auth.admin.deleteUser(b.id);fail(error);return response(res,200,{ok:true});
  }
  const email=String(b.email||'').trim(),name=String(b.display_name||'').trim(),role=b.role;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!name||name.length>120||!['admin','member'].includes(role))return response(res,400,{error:'Enter a valid name, email and role.'});
  if((req.method==='POST'||b.password)&& (typeof b.password!=='string'||b.password.length<12||b.password.length>72))return response(res,400,{error:'Password must have 12–72 characters.'});
  if(req.method==='POST'){
   const {data,error}=await db.auth.admin.createUser({email,password:b.password,email_confirm:true,user_metadata:{display_name:name}});fail(error);
   const {error:profileError}=await db.from('profiles').upsert({id:data.user.id,display_name:name,role});
   if(profileError){await db.auth.admin.deleteUser(data.user.id);fail(profileError);}
  }else{
   if(b.id===user.id&&role!=='admin')return response(res,400,{error:'You cannot remove your own admin access.'});
   const attrs={email,email_confirm:true,user_metadata:{display_name:name}};if(b.password)attrs.password=b.password;
   const {error}=await db.auth.admin.updateUserById(b.id,attrs);fail(error);
   const {error:pError}=await db.from('profiles').upsert({id:b.id,display_name:name,role});fail(pError);
  }
  return response(res,200,{ok:true});
 }catch(e){return response(res,400,{error:e.message||'Unable to manage users.'});}
}
