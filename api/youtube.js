import {authorize,response} from '../server/auth.js';
async function youtube(resource,params){
 const key=process.env.YOUTUBE_API_KEY;if(!key)throw new Error('YOUTUBE_API_KEY is not configured on Vercel.');
 const url=new URL('https://www.googleapis.com/youtube/v3/'+resource);
 for(const [k,v] of Object.entries({...params,key}))url.searchParams.set(k,v);
 const r=await fetch(url,{signal:AbortSignal.timeout(12000)});const d=await r.json();
 if(!r.ok)throw new Error('YouTube API: '+(d.error?.message||'Request failed.').replaceAll(key,'[redacted]'));
 return d;
}
export default async function handler(req,res){
 try{
  if(req.method!=='GET')return response(res,405,{error:'Method not allowed.'});
  if(!await authorize(req,res))return;
  const handle=process.env.YOUTUBE_CHANNEL_HANDLE||'@whataladpodcast';
  const channels=await youtube('channels',{part:'snippet,statistics,contentDetails',forHandle:handle});
  const c=channels.items?.[0];if(!c)throw new Error('YouTube channel not found. Check the handle.');
  const uploads=c.contentDetails.relatedPlaylists.uploads;
  let ids=[],pageToken;
  for(let i=0;i<2;i++){
   const p=await youtube('playlistItems',{part:'contentDetails',playlistId:uploads,maxResults:'50',...(pageToken?{pageToken}:{})});
   ids.push(...p.items.map(x=>x.contentDetails.videoId));pageToken=p.nextPageToken;if(!pageToken)break;
  }
  ids=[...new Set(ids)];
  const chunks=[];for(let i=0;i<ids.length;i+=50)chunks.push(ids.slice(i,i+50));
  const results=await Promise.all(chunks.map(chunk=>youtube('videos',{part:'snippet,statistics,contentDetails,status',id:chunk.join(',')})));
  const num=(x)=>x==null?null:Number(x);
  const videos=results.flatMap(r=>r.items||[]).filter(v=>v.status?.privacyStatus==='public').map(v=>({id:v.id,title:v.snippet.title,published_at:v.snippet.publishedAt,thumbnail:v.snippet.thumbnails?.medium?.url||v.snippet.thumbnails?.default?.url,duration:v.contentDetails.duration,views:num(v.statistics.viewCount),likes:num(v.statistics.likeCount),comments:num(v.statistics.commentCount)})).sort((a,b)=>b.published_at.localeCompare(a.published_at));
  return response(res,200,{channel:{title:c.snippet.title,id:c.id,thumbnail:c.snippet.thumbnails?.default?.url,subscribers:c.statistics.hiddenSubscriberCount?null:num(c.statistics.subscriberCount),views:num(c.statistics.viewCount),video_count:num(c.statistics.videoCount),handle},videos,refreshed_at:new Date().toISOString()});
 }catch(e){return response(res,502,{error:e.message||'Could not load YouTube.'});}
}
