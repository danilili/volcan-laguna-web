/**
 * Internal traffic (D4ny and Bea): `?interno=1` on any page marks this
 * browser, `?interno=0` clears it. GA4 gets `traffic_type: "internal"`
 * (components/analytics/GoogleAnalytics.tsx) and web_trafico gets
 * `interno = true` (lib/telemetria.ts).
 *
 * The mark lives in localStorage. The proxy cannot read that, so the script
 * mirrors it in a cookie, renewed on every page load.
 */

export const MARCA_INTERNO = "vl_interno";
export const PARAM_INTERNO = "interno";

/**
 * Runs before hydration and before the GA tag: reads the parameter, drops it
 * from the address bar (so neither GA nor a shared link carries it) and leaves
 * the result in `window.vlInterno`. Each step fails on its own: with storage
 * blocked, the URL still gets cleaned.
 */
export const SCRIPT_INTERNO = `(function(){
var k="${MARCA_INTERNO}",p=null,on=false;
try{var u=new URL(location.href);p=u.searchParams.get("${PARAM_INTERNO}");if(p!==null){u.searchParams.delete("${PARAM_INTERNO}");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}}catch(e){}
try{if(p==="1")localStorage.setItem(k,"1");else if(p==="0")localStorage.removeItem(k);on=localStorage.getItem(k)==="1"}catch(e){on=p==="1"}
window.vlInterno=on;
try{var s="; path=/; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");if(on)document.cookie=k+"=1; max-age=31536000"+s;else if(document.cookie.indexOf(k+"=")>-1)document.cookie=k+"=; max-age=0"+s}catch(e){}
})();`;

/** Server side: the parameter wins, because on that first request the cookie is not there yet (or not gone yet). */
export function esInterno(param: string | null, cookie: string | undefined): boolean {
  if (param === "1") return true;
  if (param === "0") return false;
  return cookie === "1";
}
