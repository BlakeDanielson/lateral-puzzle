import {membershipMessage,checkoutNotice} from './account-messages.mjs';
import {createClient} from '@supabase/supabase-js';
import {cleanProgress} from '../public/game-state.js';
const $=id=>document.getElementById(id);
let client,config,session;
const message=text=>{$('account-status').textContent=text;};
async function api(action,extra={}){
 const {data,error}=await client.auth.getSession();
 if(error||!data.session)throw Error('Please sign in again.');
 const response=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${data.session.access_token}`},body:JSON.stringify({action,...extra})});
 const result=await response.json();if(!response.ok)throw Error(result.error||'Please try again.');return result;
}
async function run(button,fn){button.disabled=true;try{await fn();}catch(e){message(e.message||'Please try again.');}finally{button.disabled=false;}}
function textNode(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
async function refresh(){
 const {data,error}=await client.auth.getSession();if(error)throw error;
 $('guides').replaceChildren();$('guide').replaceChildren();$('guide').hidden=true;$('owner-checks').hidden=true;$('member-help').hidden=true;
 session=data.session;if(!session){$('accept-terms').checked=false;}$('signed-out').hidden=Boolean(session);$('signed-in').hidden=!session;
 if(!session){$('guides').replaceChildren();$('guide').replaceChildren();message(config.authEnabled?(new URLSearchParams(location.hash.slice(1)).has('error')?'That sign-in link could not be used. Request a new link below and open it in this browser.':'Sign in with your email. No password to remember.'):'Account signup is opening soon. The free sessions are available now.');return;}
 $('email-display').textContent=session.user.email;
 $('subscribe').disabled=true;$('checkout-notice').hidden=true;
 $('enrollment-note').textContent=config.checkoutEnabled?'$9 USD each month. Renews until cancelled.':'Paid enrollment is not open yet.';
 try{const state=await api('status');$('owner-checks').hidden=!state.canCheckBilling;$('subscribe').hidden=state.active || state.purchaseBlocked;$('subscribe').disabled=!config.checkoutEnabled;$('purchase-terms').hidden=state.active || state.purchaseBlocked;$('manage').hidden=!state.hasBillingAccount;
 message(membershipMessage(state));
 const notice=checkoutNotice(state,new URLSearchParams(location.search).get('checkout'));$('checkout-notice').textContent=notice;$('checkout-notice').hidden=!notice;
 $('member-help').hidden=!state.active;
 $('guides').replaceChildren();for(const guide of state.guides){const row=document.createElement('article');row.append(textNode('h3',guide.title),textNode('p',guide.focus));const button=textNode('button','Open facilitator guide');button.className='button';button.onclick=()=>run(button,async()=>showGuide((await api('guide',{id:guide.id})).guide));row.append(button);$('guides').append(row);}
 }catch(e){message(e.message);}
}
function showGuide(g){
 const box=$('guide');const title=textNode('h2',g.title);title.tabIndex=-1;
 box.replaceChildren(title,textNode('p',g.note));
 const actions=document.createElement('div');actions.className='guide-actions';
 const play=textNode('a','Open this puzzle in a new tab');play.className='button';play.href='/?theme=desk&puzzle='+encodeURIComponent(g.id);play.target='_blank';play.rel='noopener';
 const print=textNode('button','Print / save as PDF');print.className='button secondary';print.onclick=()=>window.print();
 actions.append(play,print);box.append(actions,textNode('p','Read this guide privately: it contains spoilers. Share the puzzle tab with your group.'));
 for(const [heading,body] of [['Run the session',g.run],['Read aloud',g.premise],['Explanation — spoilers',g.solution],['Extension',g.extension]])box.append(textNode('h3',heading),textNode('p',body));
 for(const [heading,items] of [['Canonical facts',g.facts],['Gradual hints',g.hints],['Reflect together',g.reflection]]){if(!items?.length)continue;box.append(textNode('h3',heading));const list=document.createElement('ol');for(const item of items)list.append(textNode('li',item));box.append(list);}
 box.hidden=false;title.focus();box.scrollIntoView({behavior:'instant'});
}
async function importProgress(){
 const raw=localStorage.getItem('lateral-v1');const progress=cleanProgress(JSON.parse(raw||'{}'));
 const {data,error}=await client.from('puzzle_progress').select('puzzle_id').eq('user_id',session.user.id);if(error)throw error;
 const existing=new Set(data.map(row=>row.puzzle_id));
 const rows=Object.entries(progress).filter(([id])=>!existing.has(id)).map(([id,state])=>({user_id:session.user.id,puzzle_id:id,state}));
 if(rows.some(row=>new TextEncoder().encode(JSON.stringify(row.state)).length>30000))throw Error('A saved conversation is too large to import. Your browser copy remains unchanged.');
 if(rows.length){const {error}=await client.from('puzzle_progress').upsert(rows,{onConflict:'user_id,puzzle_id',ignoreDuplicates:true});if(error)throw error;}
 message(`Imported ${rows.length} puzzles. Existing cloud copies were kept.`);
}
async function restoreProgress(){
 const {data,error}=await client.from('puzzle_progress').select('puzzle_id,state').eq('user_id',session.user.id);if(error)throw error;
 const local=cleanProgress(JSON.parse(localStorage.getItem('lateral-v1')||'{}'));
 // Keep this device's work; explicit import/restore never silently replaces a game.
 let count=0;for(const row of data){if(!local[row.puzzle_id]){const safe=cleanProgress({[row.puzzle_id]:row.state});if(safe[row.puzzle_id]){local[row.puzzle_id]=safe[row.puzzle_id];count++;}}}
 localStorage.setItem('lateral-v1',JSON.stringify(local));message(`Restored ${count} puzzles to this browser. Existing browser progress was kept.`);
}
async function exportProgress(){
 const {data,error}=await client.from('puzzle_progress').select('puzzle_id,state,updated_at').eq('user_id',session.user.id);if(error)throw error;
 const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),progress:data},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='lateral-puzzle-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 message(`Downloaded ${data.length} cloud puzzle records. Browser-only progress is not included.`);
}
async function init(){
 const r=await fetch('/api/account');if(!r.ok)throw Error('Accounts are unavailable. Please try again later.');config=await r.json();
 client=createClient(config.supabaseUrl,config.publishableKey,{auth:{flowType:'pkce',detectSessionInUrl:true}});
 $('signin-button').disabled=!config.authEnabled;
 $('signin-form').onsubmit=e=>{e.preventDefault();run($('signin-button'),async()=>{if(!config.authEnabled)throw Error('Sign-in is opening soon.');const {error}=await client.auth.signInWithOtp({email:$('email').value.trim(),options:{emailRedirectTo:location.origin+'/account',data:{adult_facilitator:true}}});if(error)throw error;message('Check your email and open the sign-in link in this browser.');});};
 $('signout').onclick=()=>run($('signout'),async()=>{const {error}=await client.auth.signOut();if(error)throw error;await refresh();});
 $('subscribe').onclick=()=>run($('subscribe'),async()=>{if(!$('accept-terms').checked)throw Error('Please review and confirm the membership terms first.');const r=await api('checkout',{termsAccepted:true});if(new URL(r.url).hostname!=='checkout.stripe.com')throw Error('Invalid checkout destination.');location.assign(r.url);});
 $('manage').onclick=()=>run($('manage'),async()=>{const r=await api('portal');if(new URL(r.url).hostname!=='billing.stripe.com')throw Error('Invalid billing destination.');location.assign(r.url);});
 $('billing-check').onclick=()=>run($('billing-check'),async()=>{const result=await api('billing-check');$('billing-check-result').textContent=result.checks.map(c=>`${c.ok?'PASS':'FAIL'}: ${c.name}${c.error?' — '+c.error:''}`).join('\n')+'\n'+result.scope;});
 $('billing-write-check').onclick=()=>run($('billing-write-check'),async()=>{const result=await api('billing-write-check');$('billing-check-result').textContent=result.checks.map(c=>`${c.ok?'PASS':'FAIL'}: ${c.name}${c.error?' — '+c.error:''}`).join('\n')+'\n'+result.scope;});
 $('export').onclick=()=>run($('export'),exportProgress);
 $('refresh').onclick=()=>run($('refresh'),refresh);$('import').onclick=()=>run($('import'),importProgress);$('restore').onclick=()=>run($('restore'),restoreProgress);
 await refresh();
 client.auth.onAuthStateChange(()=>{setTimeout(()=>refresh().catch(e=>message(e.message)),0);});
}
init().catch(e=>message(e.message));
