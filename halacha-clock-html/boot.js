/* ==================================================================================
 *  boot.js — מפעיל באתר את פני השעון עצמם (apps/halacha/watchface/index.js של מאגר השעון).
 *  המקור: מאגר השעון sgbmzm/sgbmzm-zepp-apps, תיקייה web/. באתר (cochavim-uzmanim) זה עותק — לא לערוך שם.
 *  הנתיב לקוד השעון נקבע ב־import map שב־index.html ("watchface/"): במאגר השעון ../apps/halacha/watchface/, באתר ./
 *  מפתח: sgbmzm. כל הזכויות שמורות.
 *
 *  מצב בדיקה (לא מופיע באתר עצמו, רק בכתובת):
 *    ?time=2026-07-18T12:00:00+01:00  — השעון מתחיל מהרגע הזה וממשיך לרוץ
 *    ?device=390                      — מסך בצורה של GTS 4 / Bip 6 / Active 2 Square (390×450) במקום Bip Max
 * ================================================================================== */
import { setRoot, SCREEN, layoutScreen } from "./zos_web.js";

const params = new URLSearchParams(location.search);
const t = params.get("time");
if (t && !isNaN(new Date(t).getTime())) {
  const RealDate = Date, off = new RealDate(t).getTime() - RealDate.now();
  class ShiftedDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(RealDate.now() + off); else super(...a); }
    static now() { return RealDate.now() + off; }
  }
  globalThis.Date = ShiftedDate;
}

// פריסה: במסך רחב — השעון ולידו ההסברים; אחרת (טלפון) — השעון ממלא את המסך, וההסברים מתחת (גלילה)
const PANEL = 380;
const wide = innerWidth - innerHeight * (SCREEN.base[0] / SCREEN.base[1]) >= PANEL;
document.body.classList.toggle("wide", wide);
layoutScreen(wide ? innerWidth - PANEL - 24 : innerWidth, innerHeight);

const screen = document.getElementById("screen");
screen.style.width = SCREEN.width + "px";
screen.style.height = SCREEN.height + "px";
// פינות מעוגלות כמו מסך השעון (106 ב־Bip Max, 86 ב־390×450, לפי הגודל)
screen.style.borderRadius = Math.round((SCREEN.base[0] === 390 ? 86 : 106) * SCREEN.k) + "px";
setRoot(screen);

// השעון קורא ל־Page({...}) כשהקובץ נטען — כאן בונים אותו מיד
globalThis.Page = def => {
  try { if (def.onInit) def.onInit(); def.build(); } catch (e) { console.error(e); }
  addEventListener("pagehide", () => { try { def.onDestroy && def.onDestroy(); } catch (e) {} });
};
await import("watchface/index.js");

// שינוי רוחב החלון: השעון מחשב את המידות פעם אחת, לכן טוענים מחדש.
// (רק רוחב: בטלפון הגובה משתנה כשגוללים ושורת הכתובת נעלמת)
let rt = null, lastW = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === lastW) return;
  clearTimeout(rt); rt = setTimeout(() => location.reload(), 400);
});
