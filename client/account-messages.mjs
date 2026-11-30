export function membershipMessage(state){
 if(state.active){
  if(state.cancellationAt || state.cancelsAtPeriodEnd){const end=state.cancellationAt || state.periodEnd;return end?`Your membership ends on ${new Date(end*1000).toLocaleDateString()}. It will not renew.`:'Your membership is active until the paid period ends. It will not renew.';}
  return state.periodEnd?`Your membership is active. Your current paid period ends on ${new Date(state.periodEnd*1000).toLocaleDateString()}. See Manage billing for renewal details.`:'Your membership is active.';
 }
 const messages={past_due:'Your payment is past due. Open Manage billing to resolve it; do not purchase another subscription.',unpaid:'Your subscription has an unpaid balance. Open Manage billing or contact support.',incomplete:'Your initial payment is not complete. Open Manage billing or contact support before trying to subscribe again.',payment_pending:'Payment is not yet confirmed. Refresh membership in a moment or contact support; do not purchase again.',paused:'Your subscription is paused. Open Manage billing or contact support.',trialing:'A subscription already exists but paid access is not active. Open Manage billing or contact support.',ended:'Your previous membership has ended. You can still play free or start a new membership.',free:'You have a free account.'};
 return messages[state.billingState] || messages.free;
}
export function checkoutNotice(state,outcome){
 if(outcome==='complete')return state.active?'Payment confirmed. Your guides are ready below. Start by reading one privately, then open its puzzle for your group.':'We have not confirmed member access yet. Choose Refresh membership shortly. If Stripe showed a successful payment, do not pay again; contact support if access is still missing.';
 if(outcome==='cancelled')return state.active?'Your existing membership remains active.':'Checkout was closed. No new membership is confirmed here. You can try a free session or return to checkout when ready.';
 return '';
}
