const CUSTOMER_VAPID_PUBLIC_KEY='BGZNOIzufQrnCLRPV6OlQgTOm7BGVVW05u8Gsao435CwgC91Y5Oi41euwQeVeFxW-fja0j-OWqKTey_wLE3FX40';
function customerB64ToUint8Array(b64){const pad='='.repeat((4-b64.length%4)%4);const raw=atob((b64+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)))}
async function enableCustomerPush(silent){
 try{
  if(location.hostname!=='shopsathi.pages.dev'){if(!silent)showCustomerNotice('Notifications are available only on shopsathi.pages.dev.');return}
  if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window)){if(!silent)showCustomerNotice('Your browser does not support push notifications.');return}
  let permission=Notification.permission;if(permission!=='granted'){if(silent)return;permission=await Notification.requestPermission()}
  if(permission!=='granted'){if(!silent)showCustomerNotice('Notification permission was not granted.');return}
  const reg=await navigator.serviceWorker.register('/shopsathi-sw.js',{scope:'/'});
  await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:customerB64ToUint8Array(CUSTOMER_VAPID_PUBLIC_KEY)});
  const {data:{user},error:userError}=await sb.auth.getUser();if(userError||!user)throw new Error('Please login again.');
  const j=sub.toJSON();const {error}=await sb.from('push_subscriptions').upsert({user_id:user.id,role:'customer',endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth},{onConflict:'endpoint'});
  if(error)throw error;
  await refreshCustomerPushButton();if(!silent)showCustomerNotice('Order notifications enabled successfully.');
 }catch(e){console.error('Customer push setup:',e);if(!silent)showCustomerNotice('Unable to enable notifications: '+(e.message||e))}
}
async function refreshCustomerPushButton(){const btn=document.getElementById('customerPushToggle');if(!btn)return;let enabled=false;try{if('Notification'in window&&Notification.permission==='granted'&&'serviceWorker'in navigator&&'PushManager'in window){const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();const {data:{user}}=await sb.auth.getUser();if(sub&&user){const {data,error}=await sb.from('push_subscriptions').select('id').eq('user_id',user.id).eq('role','customer').eq('endpoint',sub.endpoint).limit(1);enabled=!error&&!!data?.length}}}catch(_){enabled=false}btn.textContent=enabled?'✓ Order Notifications Enabled':'Enable Order Notifications';btn.disabled=enabled;btn.setAttribute('aria-pressed',String(enabled));}
