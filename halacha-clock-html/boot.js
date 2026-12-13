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

// השעון ממלא את המסך (באותו יחס כמו השעון) ותמיד במרכז. ההסברים לא דורסים את השעון:
//   מסך רחב (רווח של 260 פיקסל לפחות מימין לשעון) — הכפתור באמצע הרווח הימני, וההסברים נפתחים באותו רווח;
//   אחרת (טלפון) — הכפתור שורה אחת מתחת לשעון, וההסברים נפתחים מתחתיו (גוללים למטה)
layoutScreen(innerWidth, innerHeight);
{
  const gap = (innerWidth - SCREEN.width) / 2, wide = gap >= 260;
  document.body.classList.add(wide ? "wide" : "narrow");
  const det = document.getElementById("help"), sum = det.querySelector("summary"), help = det.querySelector(".help");
  if (wide) {
    const left = innerWidth - gap;                       // הקצה הימני של השעון
    sum.style.left = (left + gap / 2) + "px";
    Object.assign(help.style, { left: (left + 12) + "px", width: (gap - 24) + "px" });
  } else {
    det.style.top = ((innerHeight + SCREEN.height) / 2 + 24) + "px";   // שורה אחת מתחת לשעון
  }
}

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
