/* ==================================================================================
 *  boot.js — מפעיל באתר את פני השעון עצמם (index.js, המועתק מ־sgbmzm-zepp-apps/apps/halacha/watchface).
 *  מפתח: sgbmzm. כל הזכויות שמורות.
 *
 *  מצב בדיקה (לא מופיע באתר עצמו, רק בכתובת):
 *    ?time=2026-07-18T12:00:00+01:00  — השעון מתחיל מהרגע הזה וממשיך לרוץ
 *    ?device=390                      — מסך בצורה של GTS 4 / Bip 6 / Active 2 Square (390×450) במקום Bip Max
 * ================================================================================== */
import { setRoot, SCREEN } from "./zos_web.js";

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
await import("./index.js");

// שינוי גודל החלון: השעון מחשב את המידות פעם אחת, לכן טוענים מחדש
let rt = null;
addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => location.reload(), 400); });
