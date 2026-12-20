// Shared helpers for ShopSathi pages. Loaded before each page's own script.
// Hostnames where service worker and push notifications are enabled. Add the new domain here when it changes.
const PUSH_ALLOWED_HOSTS=['shopsathi.pages.dev'];
const pushHostAllowed=()=>PUSH_ALLOWED_HOSTS.includes(location.hostname);
const SUPABASE_URL='https://gooscpeznchqkowvimdo.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_ycYEaPx6KQvoHMShbx_xeQ_SmYUl3Bl';
// Public VAPID key (safe to ship); used by seller, admin and customer push subscriptions.
const VAPID_PUBLIC_KEY='BGZNOIzufQrnCLRPV6OlQgTOm7BGVVW05u8Gsao435CwgC91Y5Oi41euwQeVeFxW-fja0j-OWqKTey_wLE3FX40';
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(v){return '₹'+Number(v||0).toLocaleString('en-IN')}
function urlB64ToUint8Array(b64){const pad='='.repeat((4-b64.length%4)%4);const raw=atob((b64+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)))}
