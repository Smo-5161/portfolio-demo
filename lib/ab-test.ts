// A/B test "CTA wording": the hero's secondary button. A = "Get in touch" (outlined), B = "Work with
// me" (filled, like "View portfolio"). Demonstration only: the portfolio's traffic is far too low
// for a usable result (see the Lab).
import { CONSENT_KEY } from "./tracking";

export const AB_TEST = {
  id: "cta_wording",
  storageKey: "ab_cta_wording",
  variants: ["A", "B"] as const,
  /** URL parameter that forces a variant for a demo, without storing it or counting it. */
  forceParam: "cta",
  /** The button under test (app/page.tsx). */
  buttonId: "cta-get-in-touch",
};

export type CtaVariant = (typeof AB_TEST.variants)[number];

/**
 * Runs inline at the top of <body>, before anything is painted:
 * 1. picks the visitor's variant: the stored one if cookies were accepted, otherwise a 50/50 draw
 *    kept in memory only (nothing is written to the device before consent);
 * 2. sets <html data-cta-variant>, read by ctaScript right after the button;
 * 3. pushes the variant to the dataLayer as a variable only. The experience_impression event is
 *    pushed later by TrackingEvents, once Consent Mode defaults are in place.
 * ?cta=A or ?cta=B forces a variant for the demo links: never stored, and flagged "_forced" so
 * these visits can be excluded from the analysis.
 */
export const abScript = `(function(){
var k='${AB_TEST.storageKey}',ok=['A','B'],v=null,f=null,c=null;
try{f=new URLSearchParams(location.search).get('${AB_TEST.forceParam}');}catch(e){}
try{c=localStorage.getItem('${CONSENT_KEY}');if(c==='granted'){v=localStorage.getItem(k);}else{localStorage.removeItem(k);}}catch(e){}
if(ok.indexOf(f)<0){f=null;
if(ok.indexOf(v)<0){v=Math.random()<0.5?'A':'B';if(c==='granted'){try{localStorage.setItem(k,v);}catch(e){}}}}
var p=f||v;
document.documentElement.setAttribute('data-cta-variant',p);
window.dataLayer=window.dataLayer||[];
window.dataLayer.push({ab_variant:f?p+'_forced':p});
})();`;

/**
 * Runs inline right after the button, while the page is still being parsed (before the first
 * paint): variant B gets its wording and filled style. The server HTML holds variant A; the
 * button has suppressHydrationWarning so React keeps what this script set.
 */
export const ctaScript = `(function(){
var a=document.getElementById('${AB_TEST.buttonId}');
if(a&&document.documentElement.getAttribute('data-cta-variant')==='B'){a.textContent='Work with me';a.className='btn btn-primary';}
})();`;

/** Called by the cookie banner: keep the variant for later visits on "Accept", forget it on "Refuse". */
export function rememberVariant(choice: "granted" | "denied") {
  try {
    if (choice === "denied") return localStorage.removeItem(AB_TEST.storageKey);
    const forced = new URLSearchParams(window.location.search).has(AB_TEST.forceParam);
    const variant = document.documentElement.dataset.ctaVariant;
    if (!forced && variant) localStorage.setItem(AB_TEST.storageKey, variant);
  } catch {}
}
