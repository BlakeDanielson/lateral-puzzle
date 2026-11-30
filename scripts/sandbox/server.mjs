// Local-only Stripe integration test runner. Never deployed by Vercel.
import http from 'node:http';
import {randomUUID} from 'node:crypto';
import {writeFile,readFile} from 'node:fs/promises';
import Stripe from 'stripe';
import {createAccountHandler} from '../../api/account.js';
import {checkoutFor,hasPaidAccess,membershipFor} from '../../lib/membership.mjs';
const origin='http://127.0.0.1:8790', csrf=randomUUID(), expectedAccount='acct_1UhH8XDrM2tCG6RD';
const user={id:'sandbox-'+randomUUID(),email:'sandbox@example.com',email_confirmed_at:new Date().toISOString()};
let stripe,priceId,binding,handler,busy=false;
const report=await readFile(new URL('../../docs/business/stripe-sandbox-results.json',import.meta.url),'utf8').then(JSON.parse).catch(()=>({startedAt:new Date().toISOString(),account:expectedAccount,checks:[],objects:{}}));
function record(name,pass,detail){report.checks.push({name,pass,detail});return save();}
async function save(){await writeFile(new URL('../../docs/business/stripe-sandbox-results.json',import.meta.url),JSON.stringify(report,null,2)+'\n');}
const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:binding})})}),upsert:async row=>{binding||={stripe_customer_id:row.stripe_customer_id};return {error:null};}})};
async function call(action,extra={}){let result;const req={method:'POST',headers:{host:'127.0.0.1:8790',origin},body:{action,...extra},socket:{remoteAddress:'fixture-'+randomUUID()}};const res={setHeader(){},end(body){result={status:this.statusCode,...JSON.parse(body)}}};await handler(req,res);return result;}
async function configure(key){
 if(stripe)throw Error('Already configured.');
 if(!/^(sk|rk)_test_[A-Za-z0-9]+$/.test(key))throw Error('Only Stripe test keys are accepted.');
 const candidate=new Stripe(key,{maxNetworkRetries:1,timeout:20000});
 const account=await candidate.accounts.retrieve();if(account.id!==expectedAccount)throw Error('Wrong sandbox account.');
 stripe=candidate;
 if(report.objects.customer){const old=await stripe.customers.retrieve(report.objects.customer);if(old.livemode||!old.metadata.user_id?.startsWith('sandbox-'))throw Error('Not a QA customer');user.id=old.metadata.user_id;binding={stripe_customer_id:old.id};priceId=report.objects.price;}
 else {
 const product=await stripe.products.create({name:'Lateral Puzzle — Sandbox QA',metadata:{purpose:'sandbox-integration-test'}});
 const price=await stripe.prices.create({product:product.id,currency:'usd',unit_amount:900,recurring:{interval:'month'}});
 if(price.livemode)throw Error('Refusing a live price.');priceId=price.id;report.objects.product=product.id;report.objects.price=price.id;
 }
 handler=createAccountHandler({onError:e=>{report.lastError={type:e.type,code:e.code,param:e.param,message:String(e.message).replace(/(?:sk|rk)_(?:test|live)_[A-Za-z0-9]+/g,'[REDACTED]')};},publicConfig:()=>({authEnabled:true,checkoutEnabled:true}),requireUser:async()=>user,clients:()=>({stripe,priceId,db}),SITE_URL:origin,PORTAL_CONFIGURATION:undefined,checkoutFor:(u,c,s,p)=>checkoutFor(u,c,s,p,origin)});
 if(binding)return {resumed:true,customer:binding.stripe_customer_id};
 await record('Sandbox account verified',true,account.id);
 const free=await call('guide',{id:'wet-street'});await record('Free account cannot load paid guide',free.status===403,free.status);
 const first=await call('checkout',{termsAccepted:true});if(first.status!==200)throw Error(first.error);
 const second=await call('checkout',{termsAccepted:true});await record('Repeated checkout reuses session',first.url===second.url);
 const list=await stripe.checkout.sessions.list({customer:binding.stripe_customer_id,status:'open',limit:10});
 const session=list.data.find(s=>s.url===first.url);report.objects.checkout=session.id;report.objects.customer=binding.stripe_customer_id;
 await record('Checkout is test mode with correct price and user',session.livemode===false && session.client_reference_id===user.id && session.metadata.price_id===priceId);
 await save();return {checkoutUrl:first.url};
}
async function verifyPaid(){
 const state=await call('status');await record('Paid membership recognized by account handler',state.active===true,state.status);
 const guide=await call('guide',{id:'wet-street'});await record('Paid account can retrieve guide',guide.status===200&&guide.guide?.id==='wet-street');
 const duplicate=await call('checkout',{termsAccepted:true});await record('Active subscription blocks duplicate purchase',duplicate.status===409,duplicate.status);
 if(!state.active)throw Error('Complete sandbox checkout first.');
 const portal=await call('portal');if(portal.status!==200)throw Error(portal.error);await record('App billing portal session created',true);return {portalUrl:portal.url};
}
async function verifyCancellation(){const state=await call('status');await record('Portal cancellation retains paid access through period end',state.active===true&&state.cancelsAtPeriodEnd===true,state);return state;}
async function waitClock(id){for(let i=0;i<60;i++){const clock=await stripe.testHelpers.testClocks.retrieve(id);if(clock.status==='ready')return;await new Promise(r=>setTimeout(r,1000));}throw Error('Test clock still advancing.');}
async function lifecycle(){
 const now=Math.floor(Date.now()/1000);const clock=await stripe.testHelpers.testClocks.create({frozen_time:now,name:'Lateral QA cancellation and decline'});report.objects.clock=clock.id;
 const customer=await stripe.customers.create({name:'Lateral QA Clock',test_clock:clock.id,payment_method:'pm_card_visa',invoice_settings:{default_payment_method:'pm_card_visa'},metadata:{purpose:'sandbox-integration-test'}});report.objects.clockCustomer=customer.id;
 let sub=await stripe.subscriptions.create({customer:customer.id,items:[{price:priceId}],expand:['latest_invoice']});report.objects.clockSubscription=sub.id;
 await record('Test-clock paid subscription grants access',hasPaidAccess(sub,priceId,now));
 sub=await stripe.subscriptions.update(sub.id,{cancel_at_period_end:true,expand:['latest_invoice']});
 await record('Scheduled cancellation retains access',hasPaidAccess(sub,priceId,now)&&sub.cancel_at_period_end);
 const end=sub.items.data[0].current_period_end;
 await stripe.testHelpers.testClocks.advance(clock.id,{frozen_time:end+60});await waitClock(clock.id);
 sub=await stripe.subscriptions.retrieve(sub.id,{expand:['latest_invoice']});await record('Period-end cancellation revokes access',sub.status==='canceled'&&!hasPaidAccess(sub,priceId,end+60),sub.status);
 const failCustomer=await stripe.customers.create({name:'Lateral QA Decline',payment_method:'pm_card_chargeCustomerFail',invoice_settings:{default_payment_method:'pm_card_chargeCustomerFail'},metadata:{purpose:'sandbox-integration-test'}});report.objects.declineCustomer=failCustomer.id;
 const failed=await stripe.subscriptions.create({customer:failCustomer.id,items:[{price:priceId}],payment_behavior:'default_incomplete',expand:['latest_invoice']});report.objects.declineSubscription=failed.id;
 await record('Failed initial payment never grants access',!hasPaidAccess(failed,priceId)&&failed.status==='incomplete',failed.status);
 // Cancel only fixtures created by this runner. Keep records for review.
 await stripe.subscriptions.cancel(failed.id);
 return {checks:report.checks};
}
const html=`<!doctype html><meta charset="utf-8"><title>Lateral Stripe Sandbox QA</title><h1>Lateral Stripe Sandbox QA</h1><p>Local-only runner. Test keys only. No production database or live Stripe keys are used.</p><form id="setup"><label>Stripe sandbox secret key <input name="key" type="password" autocomplete="off" required></label><button>Connect sandbox</button></form><p><button id="paid">Verify paid access</button> <button id="cancel">Verify portal cancellation</button> <button id="lifecycle">Test expiry and failed payment</button></p><div id="links"></div><pre id="out"></pre><script>
const csrf=${JSON.stringify(csrf)};
async function run(path,body={}){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-QA-CSRF':csrf},body:JSON.stringify(body)});const data=await r.json();document.getElementById('out').textContent=JSON.stringify(data,null,2);for(const [key,label] of [['checkoutUrl','Open sandbox checkout'],['portalUrl','Open sandbox cancellation portal']])if(data[key]){const a=document.createElement('a');a.textContent=label;a.href=data[key];document.getElementById('links').replaceChildren(a);}return data;}
document.getElementById('setup').onsubmit=async e=>{e.preventDefault();const input=e.target.elements.key;const key=input.value;input.value='';await run('/configure',{key});};document.getElementById('paid').onclick=()=>run('/paid');document.getElementById('cancel').onclick=()=>run('/cancel');document.getElementById('lifecycle').onclick=()=>run('/lifecycle');
fetch('/results').then(r=>r.json()).then(d=>document.getElementById('out').textContent=JSON.stringify(d,null,2));</script>`;
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
 if(req.headers.host!=='127.0.0.1:8790'){res.writeHead(403);return res.end();}
 if(req.method==='GET'&&['/','/account'].includes(req.url.split('?')[0])){res.setHeader('Content-Type','text/html');return res.end(html);}
 if(req.method==='GET'&&req.url==='/results'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(report));}
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-qa-csrf']!==csrf){res.writeHead(403);return res.end();}
 res.setHeader('Content-Type','application/json');if(busy){res.writeHead(409);return res.end(JSON.stringify({error:'A check is running.'}));}busy=true;
 try{let body='';for await(const chunk of req){body+=chunk;if(body.length>4096)throw Error('Request too large');}const input=JSON.parse(body||'{}');let result;
 if(req.url==='/configure')result=await configure(input.key);else{if(!stripe)throw Error('Connect sandbox first.');if(req.url==='/paid')result=await verifyPaid();else if(req.url==='/cancel')result=await verifyCancellation();else if(req.url==='/lifecycle')result=await lifecycle();else throw Error('Unknown action');}res.end(JSON.stringify(result));
 }catch(e){res.statusCode=400;res.end(JSON.stringify({error:String(e.message).replace(/(?:sk|rk)_(?:test|live)_[A-Za-z0-9]+/g,'[REDACTED]')}));}finally{busy=false;}
});server.listen(8790,'127.0.0.1',()=>console.log('Sandbox runner ready at '+origin));
