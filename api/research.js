import {authorize,response} from '../server/auth.js';

// Only fetch from fixed public endpoints. Never fetch a user-supplied URL.
export async function biography(pageId,fetcher=fetch){
 const u=new URL('https://en.wikipedia.org/w/api.php');
 const p={action:'query',pageids:pageId,prop:'extracts|info|pageprops',inprop:'url',explaintext:'1',exsectionformat:'wiki',format:'json',formatversion:'2'};
 for(const [k,v] of Object.entries(p))u.searchParams.set(k,v);
 const r=await fetcher(u,{headers:{'User-Agent':'WhatALadPodcastHQ/1.2 (https://podcast-hq-ochre.vercel.app)'},signal:AbortSignal.timeout(8500)});
 if(!r.ok)throw Error('Biography source unavailable.');
 const data=await r.json();const page=data.query?.pages?.[0];
 if(data.error||!page||page.missing||page.pageprops?.disambiguation!==undefined||!page.extract?.trim())return null;
 // Keep relevant article prose, removing bibliography and navigation sections.
 const cleaned=page.extract.split(/^==\s*(?:References|External links|See also|Further reading|Bibliography|Notes|Sources)\s*==\s*$/im)[0].trim();
 const truncated=cleaned.length>26000;const text=cleaned.slice(0,26000).trim();
 return {title:page.title,text,truncated,url:'https://en.wikipedia.org/?curid='+page.pageid,revision_url:page.lastrevid?'https://en.wikipedia.org/w/index.php?oldid='+page.lastrevid:null,license_url:'https://creativecommons.org/licenses/by-sa/4.0/'};
}
export default async function handler(req,res){
 try{
  if(req.method!=='GET')return response(res,405,{error:'Method not allowed.'});
  if(!await authorize(req,res))return;
  const id=req.query?.pageid;
  if(typeof id!=='string'||!/^\d{1,12}$/.test(id)||Number(id)<1)return response(res,400,{error:'Select a valid biography first.'});
  const bio=await biography(id);
  if(!bio)return response(res,404,{error:'No biography text was found. Try another match or export your notes instead.'});
  return response(res,200,{bio});
 }catch{return response(res,502,{error:'Biography retrieval is temporarily unavailable. Try again or export your notes instead.'});}
}
