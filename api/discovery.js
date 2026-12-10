import {authorize,response} from '../server/auth.js';

const agent='WhatALadPodcastHQ/1.1 (https://podcast-hq-ochre.vercel.app)';
async function json(url,params,headers={}){
 const u=new URL(url);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);
 const r=await fetch(u,{headers,signal:AbortSignal.timeout(8500)});
 if(!r.ok)throw new Error('The search provider returned '+r.status+'. Please try again later.');
 const d=await r.json();if(d.error)throw new Error('The search provider could not complete the request.');return d;
}
async function people(q){
 const d=await json('https://en.wikipedia.org/w/api.php',{action:'query',generator:'search',gsrsearch:q,gsrnamespace:'0',gsrlimit:'30',prop:'pageprops',ppprop:'wikibase_item',format:'json',formatversion:'2'},{'User-Agent':agent});
 const pages=(d.query?.pages||[]).filter(p=>/^Q\d+$/.test(p.pageprops?.wikibase_item||'')).sort((a,b)=>(a.index||0)-(b.index||0));
 if(!pages.length)return [];
 const wd=await json('https://www.wikidata.org/w/api.php',{action:'wbgetentities',ids:[...new Set(pages.map(p=>p.pageprops.wikibase_item))].join('|'),props:'labels|descriptions|claims',languages:'en',format:'json'},{'User-Agent':agent});
 const seen=new Set();return pages.flatMap(p=>{
 const id=p.pageprops.wikibase_item,e=wd.entities?.[id],claims=e?.claims;
 if(seen.has(id)||!claims?.P31?.some(c=>c.rank!=='deprecated'&&c.mainsnak?.datavalue?.value?.id==='Q5')||claims.P570?.some(c=>c.rank!=='deprecated'&&c.mainsnak?.snaktype==='value'))return [];
 seen.add(id);return [{id,name:e.labels?.en?.value||p.title,description:e.descriptions?.en?.value||'',url:'https://en.wikipedia.org/?curid='+p.pageid,wikidata_url:'https://www.wikidata.org/wiki/'+id}];
 });
}
async function videos(q,order,period){
 const key=process.env.YOUTUBE_API_KEY;if(!key)throw new Error('YOUTUBE_API_KEY is not configured on Vercel.');
 const params={part:'snippet',type:'video',maxResults:'25',q,order,key,relevanceLanguage:'en'};
 if(period!=='all')params.publishedAfter=new Date(Date.now()-Number(period)*86400000).toISOString();
 const d=await json('https://www.googleapis.com/youtube/v3/search',params);
 return (d.items||[]).filter(v=>/^[\w-]{11}$/.test(v.id?.videoId||'')).map(v=>({id:v.id.videoId,title:v.snippet.title,channel:v.snippet.channelTitle,channel_id:v.snippet.channelId,description:v.snippet.description,thumbnail:v.snippet.thumbnails?.medium?.url||v.snippet.thumbnails?.default?.url,published_at:v.snippet.publishedAt,url:'https://www.youtube.com/watch?v='+v.id.videoId}));
}
export default async function handler(req,res){
 try{
 if(req.method!=='GET')return response(res,405,{error:'Method not allowed.'});
 if(!await authorize(req,res))return;
 const {q,mode='people',order='relevance',period='all'}=req.query||{};
 if(typeof q!=='string'||q.trim().length<2||q.length>160||!['people','videos'].includes(mode)||!['relevance','date','viewCount'].includes(order)||!['all','30','90','365'].includes(period))return response(res,400,{error:'Enter a search of 2 to 160 characters and choose valid filters.'});
 const results=mode==='people'?await people(q.trim()):await videos(q.trim(),order,period);
 return response(res,200,{mode,results});
 }catch(e){return response(res,502,{error:e.message==='YOUTUBE_API_KEY is not configured on Vercel.'?e.message:'Guest discovery is temporarily unavailable. Try again or use the other search mode.'});}
}
