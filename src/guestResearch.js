const readable=s=>String(s||'').replaceAll('_',' ');
const clean=s=>String(s??'').trim()||'Not recorded';
const nzDate=()=>new Date().toLocaleDateString('en-NZ',{timeZone:'Pacific/Auckland',day:'numeric',month:'long',year:'numeric'});
export const questions=[
 'Where did you grow up, and what first got you into your sport or career?',
 'Who had the biggest influence on your early development?',
 'What was the turning point that changed your career?',
 'What was your toughest setback, and what did you learn from it?',
 'What is a story from behind the scenes that fans would not normally hear?',
 'Who was the biggest character you worked or played with?',
 'What are you doing now, and what is next for you?',
 'What advice would you give a younger version of yourself?'
];
export function guestDetails(w){return [`Guest: ${clean(w.name)}`,`Occupation / background: ${clean(w.occupation)}`,`Priority: ${clean(readable(w.priority))}`,`Outreach: ${clean(readable(w.status))}`,`Contact: ${clean(w.contact)}`,`Wishlist notes: ${clean(w.notes)}`].join('\n');}
export function wishlistText(items){return ['WHAT A LAD | GUEST WISHLIST','Exported: '+nzDate(),`${items.length} guest(s)`,'Internal document - may contain private contact information.',...items.map((w,i)=>`${i+1}. ${guestDetails(w)}`)].join('\n\n'+ '-'.repeat(56)+'\n\n')+'\n';}
export function briefingText(w,bio,videos,notes='',query=''){
 const sections=['WHAT A LAD | GUEST RESEARCH','Prepared: '+nzDate(),'Internal preparation document. Check facts and identities against sources before recording.',guestDetails(w)];
 sections.push('PUBLIC BIOGRAPHY\n'+(bio?`${bio.title}\n\n${bio.text}${bio.truncated?'\n[Extract shortened; read the linked article for the remainder.]':''}\n\nSource: ${bio.url}\n${bio.revision_url?'Revision: '+bio.revision_url+'\n':''}Attribution: Wikipedia contributors, CC BY-SA 4.0 (${bio.license_url}). Plain-text extract; non-biographical end sections omitted.`:'No biography selected. Add verified background in the research notes.'));
 sections.push('INTERVIEW LEADS (NOT VERIFIED)\n'+(query?'Search: '+query+'\n':'')+(videos.length?videos.map((v,i)=>`${i+1}. ${v.title}\n   ${v.channel} | ${(v.published_at||'').slice(0,10)}\n   ${v.url}`).join('\n\n'):'No interview links selected.'));
 sections.push('POSSIBLE INTERVIEW QUESTIONS (GENERAL STARTING POINTS)\n'+questions.map((q,i)=>`${i+1}. ${q}`).join('\n'));
 sections.push('PRODUCER RESEARCH NOTES\n'+(notes.trim()||'Add career milestones, key teams, recent news, topics to verify and tailored follow-up questions here.'));
 return sections.join('\n\n'+'-'.repeat(56)+'\n\n')+'\n';
}
export function downloadText(filename,text){const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function guestFilename(name){return (String(name||'guest').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase().slice(0,100)||'guest');}
