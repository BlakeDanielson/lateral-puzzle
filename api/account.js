import {send,bodyOf,checkRequest,failure,limitAi} from '../lib/http.mjs';
import {GameError} from '../lib/game-service.mjs';
import {publicConfig,requireUser,clients,customerFor,membershipFor,checkoutFor,SITE_URL} from '../lib/membership.mjs';
import {sessionGuides} from '../data/session-guides.mjs';
export default async function handler(req,res){
 try{
  if(req.method==='GET')return send(res,200,publicConfig());
  checkRequest(req); limitAi(req);
  const input=await bodyOf(req);
  if(!['status','checkout','portal','guide'].includes(input?.action))throw new GameError(400,'Unknown account action.');
  const user=await requireUser(req);
  if(input.action==='checkout' && !publicConfig().checkoutEnabled)throw new GameError(503,'Paid enrollment is not open yet. Your account and free samples remain available.');
  const {db,stripe,priceId}=clients();
  const customer=await customerFor(user,db,stripe,input.action==='checkout');
  if(input.action==='checkout')return send(res,200,await checkoutFor(user,customer,stripe,priceId));
  if(input.action==='portal'){
   if(!customer)throw new GameError(404,'There is no billing account to manage yet.');
   const portal=await stripe.billingPortal.sessions.create({customer,return_url:SITE_URL+'/account'});
   return send(res,200,{url:portal.url});
  }
  const membership=await membershipFor(customer,stripe,priceId);
  if(input.action==='guide'){
   if(!membership.active)throw new GameError(403,'An active paid membership is required for this guide.');
   const guide=sessionGuides.find(g=>g.id===input.id);
   if(!guide)throw new GameError(404,'Guide not found.');
   return send(res,200,{guide});
  }
  return send(res,200,{email:user.email,active:membership.active,hasBillingAccount:Boolean(customer),
   cancelsAtPeriodEnd:membership.subscription?.cancel_at_period_end===true,
   guides:membership.active?sessionGuides.map(({id,title,focus})=>({id,title,focus})):[]});
 }catch(error){if(error instanceof GameError)failure(res,error);else send(res,503,{error:'Membership is temporarily unavailable. Please try again shortly.'});}
}
