/*
 * ==================================================================================
 *  halacha_core.js — החישובים של שעון ההלכה (JavaScript)
 *  מפתח: sgbmzm. כל הזכויות שמורות.
 *  ספרייה חיצונית: astronomy-engine (רישיון MIT, Don Cross).
 * ==================================================================================
 *
 *  הקובץ הזה משמש את פני השעון ל־Zepp (watchface/index.js) ואת האתר (halacha-clock-html).
 *  הוא אינו חלק מתוכנת המחשב (כוכבים וזמנים) ולא מאפליקציית האנדרואיד, שמשתמשות ב־cu_core בפייתון.
 *
 *  מה יש כאן (בלי ממשק, בלי אחסון ובלי @zos — רק חישובים וטקסט):
 *    - ΔT מטבלה של Skyfield
 *    - לוח עברי עצמאי (המרת תאריכים וגימטריה, מחלקת HDate)
 *    - רשימת ערים ואזורי זמן (כולל כללי שעון קיץ וטבלת IANA ההיסטורית)
 *    - astronomy-engine: מיקום שמש/ירח/כוכבים, וחיפוש זריחות ושקיעות
 *    - שעה זמנית (כמו calculate_temporal_time בפייתון)
 *    - חגים, תעניות, עומר ופרשת השבוע
 *    - כלי התאריך: מידע על השנה העברית, יום הולדת ובר/בת מצווה, ראיית הירח
 *
 *  המקור הקובע הוא הבסיס בפייתון (cu-core). הקובץ נבדק מולו.
 *
 *  ** עורכים רק ב־cu-core, בתיקייה js_halacha_clock. **
 *  העותקים בשעון (sgbmzm-zepp-apps/apps/halacha/watchface) ובאתר (cochavim-uzmanim/halacha-clock-html)
 *  מתעדכנים מכאן בפעולת הסנכרון הידנית (sync_js_halacha_clock) — שינוי שנעשה שם יימחק בסנכרון הבא.
 *  (12/12/2026: הועבר כמו שהוא מתוך watchface/index.js, בלי שינוי בקוד.)
 * ==================================================================================
 */

import {
  Body, DeltaT_EspenakMeeus, Ecliptic, Equator, GeoVector, Horizon, Illumination, KM_PER_AU,
  Observer, ObserverVector, SearchAltitude, SearchMoonPhase, SetDeltaTFunction, SiderealTime
} from "astronomy-engine";

// ΔT (TT − UT): ההפרש בין הזמן האסטרונומי האחיד לזמן לפי סיבוב כדור הארץ.
// astronomy-engine משתמש כברירת מחדל בנוסחת Espenak–Meeus (2006), שכבר היום רחוקה מהערך שנמדד
// (2025: כ־74 שניות במקום כ־69), ובעתיד יותר (2100: כ־203 במקום כ־96).
// במקומה — טבלה שנתית (1 בינואר, 1850–2151) מתוך Skyfield, שבו משתמשת אפליקציית האנדרואיד:
// ערכים שנמדדו (IERS) ומודל ארוך הטווח של Stephenson, Morrison ו־Hohenkerk (2016). בין שנים — אינטרפולציה.
// זה משפיע בעיקר על זמן המולד (ההתקבצות) ועל מיקום הירח; על זמני השמש — רק שברי שנייה
const DELTA_T_1850 = [9.34,9.67,9.98,10.23,10.37,10.36,10.18,9.88,9.54,9.24,9.04,8.99,9.01,8.97,8.76,8.25,7.38,6.22,4.91,3.58,2.37,1.36,0.56,-0.1,-0.65,-1.13,-1.58,-2.01,-2.43,-2.83,-3.21,-3.58,-3.91,-4.17,-4.34,-4.39,-4.31,-4.14,-3.97,-3.86,-3.88,-4.07,-4.37,-4.69,-4.93,-5.02,-4.87,-4.47,-3.86,-3.02,-1.98,-0.75,0.62,2.06,3.51,4.92,6.24,7.49,8.7,9.9,11.14,12.43,13.75,15.06,16.32,17.48,18.52,19.44,20.25,20.98,21.62,22.19,22.69,23.12,23.49,23.79,24.02,24.2,24.32,24.39,24.42,24.41,24.38,24.32,24.24,24.16,24.09,24.04,24.06,24.17,24.42,24.83,25.35,25.92,26.51,27.05,27.51,27.89,28.24,28.58,28.93,29.32,29.7,30,30.2,30.41,30.76,31.34,32.03,32.65,33.07,33.36,33.62,33.96,34.44,35.09,35.95,36.93,37.95,38.95,39.93,40.95,42.14,43.37,44.48,45.48,46.46,47.52,48.53,49.59,50.54,51.38,52.17,52.96,53.79,54.34,54.87,55.32,55.82,56.3,56.86,57.57,58.31,59.12,59.98,60.79,61.63,62.3,62.97,63.47,63.83,64.09,64.3,64.47,64.57,64.69,64.85,65.15,65.46,65.78,66.07,66.32,66.6,66.91,67.28,67.64,68.1,68.59,68.97,69.22,69.36,69.36,69.29,69.2,69.18,69.14,69.11,69.1,69.08,69.07,69.08,69.09,69.12,69.16,69.2,69.26,69.33,69.41,69.51,69.61,69.72,69.85,69.98,70.13,70.28,70.45,70.63,70.81,71.01,71.22,71.44,71.67,71.92,72.17,72.43,72.7,72.99,73.28,73.59,73.9,74.23,74.57,74.92,75.28,75.64,76.02,76.41,76.82,77.23,77.65,78.08,78.52,78.98,79.44,79.92,80.4,80.9,81.4,81.92,82.45,82.98,83.53,84.09,84.66,85.24,85.83,86.43,87.04,87.66,88.29,88.94,89.59,90.25,90.93,91.61,92.3,93.01,93.72,94.45,95.18,95.93,96.68,97.45,98.22,99.01,99.81,100.62,101.44,102.26,103.1,103.95,104.81,105.68,106.56,107.45,108.35,109.26,110.18,111.11,112.05,113,113.97,114.94,115.92,116.91,117.91,118.93,119.95,120.98,122.03,123.08,124.14,125.21,126.3,127.39,128.49,129.61,130.73,131.87,133.01,134.16,135.33,136.5,137.69,138.88,140.09,141.3,142.52,143.76,145,146.26,147.52];
SetDeltaTFunction(ut => {
  const y = 2000 + (ut + 0.5) / 365.2425 - 1850; // ut = ימים מ־1.1.2000 12:00
  if (y < 0 || y >= DELTA_T_1850.length - 1) return DeltaT_EspenakMeeus(ut);
  const i = Math.floor(y), fr = y - i;
  return DELTA_T_1850[i] + (DELTA_T_1850[i + 1] - DELTA_T_1850[i]) * fr;
});

// ==================================================
// לוח עברי — מימוש עצמאי (במקום @hebcal/hdate)
// האלגוריתם הסטנדרטי: מולד תשרי, דחיות מולד זקן / לא אד"ו / גטר"ד / בט"ו תקפ"ט,
// ומבנה החודשים לפי אורך השנה (353–355 / 383–385). מספור ימים: R.D. (1 = 1/1/0001 לועזי).
// מספור חודשים כמו ב־hebcal/pyluach: ניסן=1 ... אלול=6, תשרי=7 ... שבט=11, אדר (א׳)=12, אדר ב׳=13
// ==================================================
const HEB_EPOCH = -1373427; // R.D. של א׳ תשרי שנה 1 פחות 1 (נבדק מול hebcal ו־pyluach)

// האם שנה עברית מעוברת: שנים 3, 6, 8, 11, 14, 17, 19 במחזור של 19 שנים
const hebLeap = y => (7 * y + 1) % 19 < 7;
// מספר החודשים בשנה: 13 במעוברת, 12 בפשוטה
const hebMonthsInYear = y => (hebLeap(y) ? 13 : 12);

// ימים מבריאת העולם עד א׳ תשרי של שנה y (כולל דחיות מולד זקן ולא אד"ו).
// months = חודשים שעברו עד מולד תשרי; parts = חלקים (1080 בשעה, 25920 ביום) — מולד בהר"ד + 29 יום 12 שעות 793 חלקים לחודש.
// התנאי (3*(day+1))%7<3 מכסה את שתי הדחיות: ראש השנה לא חל באד"ו, ומולד אחרי חצות היום (מולד זקן)
function hebElapsed0(y) {
  const months = Math.floor((235 * y - 234) / 19);
  const parts = 12084 + 13753 * months;
  let day = months * 29 + Math.floor(parts / 25920);
  if ((3 * (day + 1)) % 7 < 3) day++;
  return day;
}
// + דחיות גטר"ד ובט"ו תקפ"ט (שמונעות שנה של 356 או 382 ימים)
// כמו hebElapsed0, ובנוסף דחיות גטר"ד ובט"ו תקפ"ט — שמונעות שנה של 356 או 382 ימים.
// התוצאות נשמרות במטמון (elapsedCache), כי משתמשים בהן הרבה פעמים
const elapsedCache = {};
function hebElapsed(y) {
  if (elapsedCache[y] !== undefined) return elapsedCache[y];
  const ny0 = hebElapsed0(y - 1), ny1 = hebElapsed0(y), ny2 = hebElapsed0(y + 1);
  const corr = ny2 - ny1 === 356 ? 2 : ny1 - ny0 === 382 ? 1 : 0;
  return (elapsedCache[y] = ny1 + corr);
}
// אורך השנה העברית בימים: 353/354/355 (פשוטה) או 383/384/385 (מעוברת)
const hebYearDays = y => hebElapsed(y + 1) - hebElapsed(y);

// מספר הימים בחודש m של שנה y (29 או 30).
// מרחשוון וכסלו משתנים לפי אורך השנה: שנה "שלמה" (355/385) — שניהם 30; "חסרה" (353/383) — שניהם 29
function hebDaysInMonth(m, y) {
  switch (m) {
    case 2: case 4: case 6: case 10: case 13: return 29;
    case 12: return hebLeap(y) ? 30 : 29;
    case 8: return hebYearDays(y) % 10 === 5 ? 30 : 29; // חשוון מלא בשנה שלמה
    case 9: return hebYearDays(y) % 10 === 3 ? 29 : 30; // כסלו חסר בשנה חסרה
    default: return 30;
  }
}

// תאריך עברי -> מספר יום R.D. (מספר רץ של ימים, שבו 1 = 1 בינואר שנה 1 לועזית).
// מתחילים מא׳ תשרי, ומוסיפים את ימי החודשים שעברו (השנה מתחילה בתשרי=7 ונגמרת באלול=6)
function hebToAbs(y, m, d) {
  let days = d;
  if (m < 7) {
    for (let i = 7; i <= hebMonthsInYear(y); i++) days += hebDaysInMonth(i, y);
    for (let i = 1; i < m; i++) days += hebDaysInMonth(i, y);
  } else {
    for (let i = 7; i < m; i++) days += hebDaysInMonth(i, y);
  }
  return HEB_EPOCH + hebElapsed(y) + days - 1;
}

// מספר יום R.D. -> תאריך עברי { yy: שנה, mm: חודש, dd: יום }.
// מנחשים את השנה לפי האורך הממוצע של שנה עברית, מתקנים לפי א׳ תשרי, ואז מוצאים את החודש
function absToHeb(abs) {
  let y = Math.floor((abs - HEB_EPOCH) / 365.24682220597794);
  while (hebToAbs(y + 1, 7, 1) <= abs) y++;
  while (hebToAbs(y, 7, 1) > abs) y--;
  let m = abs < hebToAbs(y, 1, 1) ? 7 : 1;
  while (abs > hebToAbs(y, m, hebDaysInMonth(m, y))) m++;
  return { yy: y, mm: m, dd: abs - hebToAbs(y, m, 1) + 1 };
}

// תאריך לועזי (גרגוריאני) -> מספר יום R.D. (נוסחה סטנדרטית: ימי השנים שעברו + ימי החודשים + היום)
function gregToAbs(y, m, d) {
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const py = y - 1;
  return 365 * py + Math.floor(py / 4) - Math.floor(py / 100) + Math.floor(py / 400) +
    Math.floor((367 * m - 362) / 12) + (m <= 2 ? 0 : leap ? -1 : -2) + d;
}

// גימטריה (כמו pyluach / hebcal): 15=ט״ו, 16=ט״ז, גרש לאות אחת, גרשיים לפני האות האחרונה
const GEM_ONES = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"];
const GEM_TENS = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
const GEM_HUND = ["", "ק", "ר", "ש", "ת"];
// מספר (עד 999) -> אותיות עם גרש/גרשיים. למשל 6 = "ו׳", 15 = "ט״ו", 787 = "תשפ״ז"
function gematriya(num) {
  num %= 1000;
  let s = "";
  let h = Math.floor(num / 100);
  while (h > 4) { s += "ת"; h -= 4; }
  s += GEM_HUND[h];
  const rest = num % 100;
  if (rest === 15) s += "טו";
  else if (rest === 16) s += "טז";
  else s += GEM_TENS[Math.floor(rest / 10)] + GEM_ONES[rest % 10];
  return s.length === 1 ? s + "׳" : s.slice(0, -1) + "״" + s.slice(-1);
}

// שנה עם האלפים, כמו ב־pyluach: 5787 = "ה׳תשפ״ז", 6000 = "ו׳"
function gematriyaYear(y) {
  const th = Math.floor(y / 1000), rest = y % 1000;
  return (th ? gematriya(th) : "") + (rest ? gematriya(rest) : "");
}

// בשנה מעוברת: "אדר-א" ו"אדר-ב" (צמוד, עם מקף); בשנה פשוטה: "אדר"
const HEB_MONTH_NAMES = ["", "ניסן", "אייר", "סיון", "תמוז", "אב", "אלול", "תשרי", "מרחשוון", "כסלו", "טבת", "שבט", "אדר", "אדר-ב"];

// תאריך עברי. אותו ממשק שהשעון השתמש בו קודם מ־@hebcal/hdate, כדי ששאר הקוד לא ישתנה:
//   abs()            מספר יום R.D. (נוח לחישובי הפרש ימים)
//   getFullYear()    שנה עברית (למשל 5787)
//   getMonth()       חודש: ניסן=1 ... תשרי=7 ... אדר/אדר-א=12, אדר-ב=13
//   getDate()        יום בחודש
//   getDay()         יום בשבוע: 0=ראשון ... 6=שבת
//   add(n)           התאריך אחרי n ימים
//   onOrAfter(dow)   היום הראשון ביום dow בשבוע, מהיום והלאה (למשל השבת הקרובה: onOrAfter(6))
//   renderGematriya() התאריך כטקסט, למשל "ו׳ כסלו ה׳תשפ״ז"
// כל הנתונים נבדקו יום־יום מול hebcal ומול pyluach בשנים 1700–2400 בלי הבדלים
class HDate {
  // new HDate(Date)  — לפי היום הלועזי של ה־Date ב־UTC
  // new HDate(abs)   — מספר יום R.D.
  // new HDate(d, m, y)
  constructor(a, m, y) {
    if (y !== undefined) {
      this._abs = hebToAbs(y, m, a);
    } else if (typeof a === "number") {
      this._abs = a;
    } else {
      this._abs = gregToAbs(a.getUTCFullYear(), a.getUTCMonth() + 1, a.getUTCDate());
    }
    const h = absToHeb(this._abs);
    this.yy = h.yy; this.mm = h.mm; this.dd = h.dd;
  }
  abs() { return this._abs; }
  getFullYear() { return this.yy; }
  getMonth() { return this.mm; }
  getDate() { return this.dd; }
  getDay() { return ((this._abs % 7) + 7) % 7; } // 0=ראשון ... 6=שבת
  add(n) { return new HDate(this._abs + n); }
  // היום הראשון ב־dow (0=ראשון ... 6=שבת) מהיום הזה והלאה
  onOrAfter(dow) { const a = this._abs + 6; return new HDate(a - (((a - dow) % 7) + 7) % 7); }
  // שם החודש בעברית. בשנה מעוברת: "אדר-א" (חודש 12) ו"אדר-ב" (חודש 13)
  getMonthName() {
    return this.mm === 12 && hebLeap(this.yy) ? "אדר-א" : HEB_MONTH_NAMES[this.mm];
  }
  // למשל "ו׳ כסלו ה׳תשפ״ז"
  renderGematriya() { return gematriya(this.dd) + " " + this.getMonthName() + " " + gematriyaYear(this.yy); }
  // עזרים כלליים (בלי ליצור תאריך)
  static isLeapYear(y) { return hebLeap(y); }
  static daysInMonth(m, y) { return hebDaysInMonth(m, y); }
}
// אזור הזמן של ישראל (ברירת המחדל לערים ברשימה)
const ISRAEL_TZ = "Asia/Jerusalem";

// --------------------------------------------------
// ערים  (שם, רוחב, אורך, גובה, אזור זמן)
// --------------------------------------------------

// יוצר עיר: שם, קו רוחב (צפון +), קו אורך (מזרח +), גובה במטרים, אזור זמן.
// הרשימה נוצרת מ־cu_core/locations.py (המקור היחיד לכל התוכנות): משנים או מוסיפים שם בלבד, ומריצים make_js_tables.py.
// אזור זמן חדש צריך גם טבלה ב־TZ_HIST (הסקריפט מדפיס אותה), ואם הכללים שלו לא של אירופה — קוד ב־getOffsetMinutes
const L = (name, lat, lon, alt = 0, tz = ISRAEL_TZ) => ({ name, lat, lon, alt, tz });

const LOCATIONS = [
  // <locations> נוצר אוטומטית מ־cu_core/locations.py (make_js_tables.py) — לא לערוך ביד
  L("קו-המשווה-0-0", 0, 0, 0, "Etc/UTC"),
  L("הקוטב-הצפוני", 90, 0, 0, "Etc/UTC"),
  L("ניו יורק", 40.7143528, -74.0059731, 9.8, "America/New_York"),
  L("לייקווד", 40.077069, -74.19851, 16, "America/New_York"),
  L("אופקים", 31.309, 34.61, 170),
  L("אילת", 29.55, 34.95, 0),
  L("אלעד", 32.05, 34.95, 150),
  L("אריאל", 32.1, 35.17, 521),
  L("אשדוד", 31.79, 34.641, 0),
  L("אשקלון", 31.65, 34.56, 60),
  L("באר שבע", 31.24, 34.79, 0),
  L("בית שאן", 32.5, 35.5, -120),
  L("בית שמש", 31.74, 34.98, 300),
  L("ביתר עילית", 31.69, 35.12, 800),
  L("בני ברק", 32.083156, 34.832722, 0),
  L("דימונה", 31.07, 35.03, 570),
  L("הר רומם", 30.5100176, 34.6089109, 1000),
  L("הרצליה", 32.16, 34.84, 0),
  L("זכרון יעקב", 32.57, 34.95, 170),
  L("חברון", 31.53, 35.09, 950),
  L("חדרה", 32.43, 34.92, 53),
  L("חיפה", 32.8, 34.991, 300),
  L("חרשה", 31.944738, 35.1485598, 760),
  L("טבריה", 32.79, 35.531, 0),
  L("טלזסטון", 31.78, 35.1, 720),
  L("ירוחם", 30.99, 34.91, 0),
  L("ירושלים", 31.776812, 35.235694, 750),
  L("כרמיאל", 32.915, 35.292, 315),
  L("לוד", 31.95, 34.89, 0),
  L("מגדל העמק", 32.67, 35.23, 0),
  L("מודיעין עילית", 31.940826, 35.037057, 320),
  L("מיצד", 31.585503, 35.187587, 937),
  L("מירון", 32.98, 35.43, 700),
  L("מצפה רמון", 30.6097894, 34.8120107, 855),
  L("נהריה", 33.01, 35.1, 25),
  L("נחליאל", 31.9743, 35.14038, 575),
  L("נצרת עילית", 32.7, 35.32, 0),
  L("נתיבות", 31.42, 34.59, 142),
  L("נתניה", 32.34, 34.86, 0),
  L("עכו", 32.93, 35.08, 0),
  L("עמנואל", 32.16, 35.13, 406),
  L("עפולה", 32.6, 35.29, 60),
  L("ערד", 31.26, 35.21, 640),
  L("פתח תקווה", 32.09, 34.88, 0),
  L("צפת", 32.962, 35.496, 850),
  L("קצרין", 32.98, 35.69, 0),
  L("קרית גת", 31.61, 34.77, 159),
  L("קרית שמונה", 33.2, 35.56, 0),
  L("ראש העין", 32.08, 34.95, 90),
  L("ראשון לציון", 31.96, 34.8, 0),
  L("רחובות", 31.89, 34.81, 76),
  L("רכסים", 32.74, 35.08, 154),
  L("רמלה", 31.92, 34.86, 0),
  L("רעננה", 32.16, 34.85, 71),
  L("שדרות", 31.52, 34.59, 0),
  L("תל אביב", 32.01, 34.75, 0),
  L("תפרח", 31.32, 34.67, 173),
  L("אומן", 48.74732, 30.23332, 211, "Europe/Kiev"),
  L("אמסטרדם", 52.38108, 4.88845, 15, "Europe/Amsterdam"),
  L("וילנה", 54.672298, 25.2697, 112, "Europe/Vilnius"),
  L("ז'שוב", 50.0332, 21.985848, 209, "Europe/Warsaw"),
  L("לונדון", 51.5001524, -0.1262362, 14.6, "Europe/London"),
  L("מוסקווה", 55.755786, 37.617633, 151, "Europe/Moscow"),
  L("סטוקהולם", 59.33, 18.06, 28, "Europe/Stockholm"),
  L("פראג", 50.0878114, 14.4204598, 191, "Europe/Prague"),
  L("פריז", 48.8566667, 2.3509871, 35, "Europe/Paris"),
  L("פרנקפורט", 50.1115118, 8.6805059, 106, "Europe/Berlin"),
  L("קהיר", 30.00022, 31.231873, 23, "Africa/Cairo"),
  L("רומא", 41.8954656, 12.4823243, 20, "Europe/Rome"),
  L("רמרוג (ר\"ת)", 48.518606, 4.3034152, 101, "Europe/Paris"),
  // </locations>
];

const DEFAULT_LOCATION = LOCATIONS.find(l => l.name === "ירושלים");

// --------------------------------------------------
// אזורי זמן
// --------------------------------------------------

// מספר בשתי ספרות: 5 -> "05"
const pad = n => String(n).padStart(2, "0");

// היום בחודש של יום ראשון האחרון בחודש m (1–12) של שנה y (לחישוב תחילת/סוף שעון קיץ)
const lastSunday = (y, m) => {
  const d = new Date(Date.UTC(y, m, 0));
  return d.getUTCDate() - d.getUTCDay();
};

// היום בחודש של יום ראשון ה־n בחודש m (לשעון הקיץ של ארה״ב)
const nthSunday = (y, m, n) =>
  1 + ((7 - new Date(Date.UTC(y, m - 1, 1)).getUTCDay()) % 7) + (n - 1) * 7;

// אזורים עם כלל שעון קיץ אירופי: היסט בסיס בדקות
const EU_BASE = {
  "Europe/London": 0,
  "Europe/Paris": 60, "Europe/Berlin": 60, "Europe/Prague": 60,
  "Europe/Amsterdam": 60, "Europe/Rome": 60, "Europe/Stockholm": 60,
  "Europe/Kiev": 120, "Europe/Vilnius": 120, "Europe/Warsaw": 60
};

// אזורים עם היסט קבוע
const FIXED = { "Europe/Moscow": 180 };

// ---------- שעון קיץ היסטורי (כמו באפליקציית האנדרואיד, שמשתמשת ב־zoneinfo) ----------
// לפני 1918: אזור זמן לפי קו האורך של המקום, בשעות שלמות (כמו get_location_timezone_by_year באנדרואיד:
//   round(lon/15) שעות, בלי שעון קיץ).
// מ־1918 ועד השנה שממנה הכללים שבקוד (getOffsetMinutes) מדויקים: טבלת כל המעברים ההיסטוריים,
// שהופקה ממאגר אזורי הזמן הרשמי (IANA tz) — אותו מאגר שבאנדרואיד ובפייתון.
// מבנה: אזור: [השנה שממנה הכללים מדויקים, "היסט התחלתי,מעבר,מעבר,..."]; כל מעבר = "דקות-מהמעבר-הקודם:היסט+1000"
// (שניהם בבסיס 36). המעבר הראשון נמדד מ־1.1.1918 00:00 UTC. ההיסטים בדקות מ־UTC.
const TZ_HIST_EPOCH = Date.UTC(1918, 0, 1);
const TZ_HIST = {
  "Asia/Jerusalem": [2013, "120,70oo0:ws,3rk0:v4,1g80:ws,m1c0:v4,4ns0:ws,6ls0:v4,4ow0:ws,6ls0:v4,54g0:ws,6540:v4,54g0:ws,6540:v4,hk80:yg,3480:ws,1vs0:v4,5l40:ws,5og0:v4,54g0:ws,4ow0:v4,6400:ws,6ww0:v4,4yw0:ws,5m80:v4,5eg0:ws,4r40:v4,8fc0:ws,2t40:v4,8fc0:ws,2t40:v4,87k0:ws,3o80:v4,6hc0:ws,4jc0:v4,5998o:ws,30uc:v4,5u1o:ws,43qc:v4,1jixo:ws,1ao0:v4,151s0:ws,3gg0:v4,74o0:ws,4bic:v4,7zto:ws,3gec:v4,6sho:ws,4nqc:v4,6hdo:ws,4jac:v4,7cho:ws,3vyc:v4,69lo:ws,4r2c:v4,6hdo:ws,4yuc:v4,6hdo:ws,4yuc:v4,6f5o:ws,4tac:v4,6f5o:ws,4lic:v4,6mxo:ws,4tac:v4,5zlo:ws,5pic:v4,5qpo:ws,5gmc:v4,5rto:ws,58uc:v4,6f90:ws,4r2c:v4,6wxo:ws,5eco:v4,5plo:ws,56mc:v4,5qpo:ws,5xac:v4,5b5o:ws,5tyc:v4,5rto:ws,56mc:v4,5wbc:ws,5w6c:v4,5c9o:ws,5oec:v4,5k1o:ws,58uc:v4,5zlo:ws,5w6c:v4,5c9o:ws,5oec:v4,5k1o:ws,58uc:v4,67do:ws,5oec:v4,5k1o:ws,5gmc:v4"],
  "America/New_York": [2007, "-300,2r7o:l4,6hac:jg,4r5o:l4,6hac:jg,4r5o:l4,6p2c:jg,5eho:l4,4r2c:jg,6p5o:l4,4jac:jg,6p5o:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6p5o:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6p5o:l4,4jac:jg,6p5o:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6p5o:l4,4jac:jg,6p5o:l4,4r2c:jg,6hdo:l4,4r2c:jg,44xo:l4,150mc:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6p5o:l4,4jac:jg,6p5o:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,4r2c:jg,6hdo:l4,5tyc:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5tyc:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5tyc:jg,5eho:l4,5tyc:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5tyc:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,25to:l4,92mc:jg,3o9o:l4,7k6c:jg,5m9o:l4,5tyc:jg,5eho:l4,5tyc:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5tyc:jg,5eho:l4,5tyc:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,5m9o:l4,5m6c:jg,4yxo:l4,69ic:jg,4yxo:l4,6hac:jg,4r5o:l4,6hac:jg,4r5o:l4,6hac:jg,4yxo:l4,69ic:jg,4yxo:l4,69ic:jg,4yxo:l4,6hac:jg,4r5o:l4,6hac:jg,4r5o:l4,6hac:jg,4yxo:l4,69ic:jg,4yxo:l4,69ic:jg,4yxo:l4,69ic:jg,4yxo:l4,6hac:jg,4r5o:l4,6hac:jg,4r5o:l4,6hac:jg,4yxo:l4,69ic:jg,4yxo:l4,69ic:jg,4yxo:l4,6hac:jg,4r5o:l4,6hac:jg,4r5o:l4,6hac:jg"],
  "Europe/London": [1996, "0,2j7c:tg,5v40:rs,5l40:tg,5nc0:rs,5l40:tg,6ig0:rs,4xs0:tg,5nc0:rs,5dc0:tg,61s0:rs,61s0:tg,4jc0:rs,6hc0:tg,4yw0:rs,6hc0:tg,56o0:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,69k0:tg,56o0:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,56o0:rs,61s0:tg,56o0:rs,5u00:tg,5m80:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,56o0:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,6p40:rs,30w0:tg,de6c:v4,30w0:tg,7cg0:v4,3w00:tg,7cg0:v4,43s0:tg,74o0:v4,56o0:tg,62w0:v4,37k0:tg,2ldo:rs,5u00:tg,5eg0:rs,4yw0:tg,v2c:v4,3o80:tg,2ldo:rs,43s0:tg,74o0:rs,4r40:tg,6hc0:rs,56o0:tg,5u00:rs,5eg0:tg,5u00:rs,5m80:tg,5u00:rs,5eg0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,56o0:rs,69k0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,56o0:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,5eg0:tg,6p40:rs,4jc0:tg,6p40:rs,4r40:tg,6hc0:rs,4jc0:tg,6p40:rs,4jc0:tg,6p40:rs,4jc0:tg,6p40:rs,4jc0:tg,6ww0:rs,3gg0:tg,15p40:rs,4bk0:tg,6ww0:rs,4bk0:tg,6ww0:rs,4bk0:tg,6ww0:rs,4bk0:tg,6ww0:rs,4jc0:tg,6p40:rs,4jc0:tg,6p40:rs,4jc0:tg,6ww0:rs,4bk0:tg,6ww0:rs,4bk0:tg,6ww0:rs,4r2c:tg,6hc0:rs,4r40:tg,6hc0:rs,4r40:tg,6hc0:rs,4r40:tg,6p40:rs,4r40:tg,6hc0:rs,4r40:tg,6hc0:rs,4r40:tg,6hc0:rs,4r40:tg,6hc0:rs,4r40:tg,6p40:rs,4jc0:tg,6p40:rs,4r40:tg,6hc0:rs,4r40:tg,6hc0:rs,4r40:tg,6hc0:rs,4r40:tg,6hc0:rs,4r40:tg,6hc0:rs"],
  "Europe/Paris": [1996, "0,23ic:tg,6ig0:rs,4i80:tg,6q80:rs,42o0:tg,7s00:rs,4ds0:tg,6y00:rs,4ns0:tg,61s0:rs,74o0:tg,43s0:rs,5eg0:tg,5u00:rs,5m80:tg,5m80:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,5eg0:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,56o0:rs,5m80:tg,5m80:rs,5eg0:tg,61s0:rs,5m80:tg,5m80:rs,5eg0:tg,5u00:rs,61s0:tg,56o0:rs,5m80:tg,5m80:rs,5eg0:tg,5u00:rs,61s0:tg,6p40:rs,3110:tg,3f5c:v4,qut0:tg,4jc0:v4,5u00:tg,5m80:v4,5sso:tg,5fnc:v4,55k0:tg,9k5yc:v4,5m6c:tg,5u3c:v4,5eg0:tg,5u00:v4,5m80:tg,5m80:v4,5m80:tg,5u00:v4,5eg0:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg"],
  "Europe/Berlin": [1996, "60,37lo:v4,4r40:tg,6qu80:v4,t600:tg,4jc0:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,1lqc:ws,3so0:v4,1p5o:tg,4jc0:v4,5fk0:tg,5l5o:v4,12uc:ws,1iec:v4,30xo:tg,61s0:v4,56o0:tg,5u00:v4,5eg0:tg,9jy80:v4,5eg0:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg"],
  "Europe/Prague": [1996, "60,37lo:v4,4r40:tg,6qu80:v4,t600:tg,4jc0:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,6p40:v4,4q00:tg,1q9o:rs,2lc0:tg,1q6c:v4,56o0:tg,61s0:v4,56o0:tg,5sw0:v4,5fk0:tg,98i00:v4,5m80:tg,5u00:v4,5eg0:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg"],
  "Europe/Amsterdam": [1996, "60,37lo:v4,4r40:tg,1qoo:rs,3es0:tg,6p40:rs,43s0:tg,7s00:rs,4ds0:tg,6y00:rs,4ns0:tg,61s0:rs,61s0:tg,56o0:rs,5eg0:tg,5u00:rs,5m80:tg,5m80:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,5el0:rs,61s0:tg,56o0:rs,5u00:tg,5eg0:rs,61s0:tg,56o0:rs,5m80:tg,5m80:rs,5eg0:tg,61s0:rs,5m80:tg,5m80:rs,5eg0:tg,5u00:rs,61s0:tg,56o0:rs,5m80:tg,5m80:rs,5eg0:tg,5u00:rs,61s0:tg,6p40:rs,30w0:tg,2mg0:v4,rnic:tg,4jc0:v4,5u00:tg,5m80:v4,55k0:tg,62w0:v4,55k0:tg,7k80:v4,4co0:tg,9jpc0:v4,5eg0:tg,5u00:v4,5m80:tg,5m80:v4,5m80:tg,5u00:v4,5eg0:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg"],
  "Europe/Rome": [1996, "60,23ic:v4,6iec:tg,4i9o:v4,6p2c:tg,56po:v4,5m6c:tg,66i1o:v4,qurc:tg,4jc0:v4,5u00:tg,5m80:v4,55k0:tg,62w0:v4,54co:tg,5nfc:v4,69k0:tg,4yso:v4,69k0:tg,4jfc:v4,6p40:tg,5irgo:v4,3vyc:tg,7k9o:v4,3o80:tg,7k80:v4,3o80:tg,7s00:v4,3o80:tg,7k80:v4,3o80:tg,7cg0:v4,3w00:tg,7k80:v4,3w00:tg,7k80:v4,3o80:tg,7cg0:v4,3w00:tg,7k80:v4,3o80:tg,7k80:v4,3o80:tg,7cg0:v4,3w00:tg,7k80:v4,3w00:tg,7cg0:v4,3w00:tg,5u3c:v4,5eg0:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg"],
  "Europe/Stockholm": [1996, "60,37lo:v4,4r40:tg,6qu80:v4,t600:tg,4jc0:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,1lqc:ws,3so0:v4,1p5o:tg,4jc0:v4,5fk0:tg,5l5o:v4,12uc:ws,1iec:v4,30xo:tg,61s0:v4,56o0:tg,5u00:v4,5eg0:tg,9jy80:v4,5eg0:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg"],
  "Europe/Kiev": [1997, "122,1zdwm:v4,1x602:ws,3itic:v4,clio:tg,4jc0:v4,5u00:tg,10ko:ws,bpmso:yg,5nac:ws,5m9o:yg,5nac:ws,5m9o:yg,5nac:ws,5ndo:yg,5mbc:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,30uc:ws,e1nc:v4,5m80:ws,5m80:v4,5m80:ws,5m80:v4,5m80:ws,5m80:v4,5m80:ws,5m80:v4,5u00:ws,6hdo:v4"],
  "Europe/Warsaw": [1996, "60,37lo:v4,b9ic:ws,4r40:v4,uiso:tg,5nm50:v4,qls0:tg,4jc0:v4,5u00:tg,5m80:v4,5oec:tg,6dyc:v4,5qmc:tg,529o:v4,5fnc:tg,6g80:v4,4r40:tg,61s0:v4,56o0:tg,5u00:v4,5eg0:tg,2ef2c:v4,3o80:tg,5m80:v4,5m80:tg,7k80:v4,3w00:tg,5m80:v4,5m80:tg,7cg0:v4,3w00:tg,7cg0:v4,3w00:tg,7cg0:v4,3w00:tg,7k80:v4,3o80:tg,3x2w0:v4,5eg0:tg,5u00:v4,5m80:tg,5m80:v4,5m80:tg,5u00:v4,5eg0:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m9o:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5u00:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg,5m80:v4,5m80:tg"],
  "Europe/Vilnius": [2003, "96,jytd:tg,8ioz:v4,2quc:tg,67e9o:ws,a10o:v4,fbao:tg,4jc0:v4,5u00:tg,5m80:v4,3p70:ws,bhbyc:yg,5nac:ws,5m9o:yg,5nac:ws,5m9o:yg,5nac:ws,5ndo:yg,5mbc:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,b8ho:v4,5m80:ws,5u00:v4,5m80:ws,5m80:v4,5m80:ws,5m80:v4,5m80:ws,5m80:v4,5m80:ws,5m80:v4,5m80:ws,5m80:v4,5u00:ws,6hc0:v4,4r40:ws,6hc0:v4,b8ho:tg,4r40:v4"],
  "Europe/Moscow": [2015, "151,4nkh:zb,3axo:xn,7ymc:zb,xjj:yg,1exc:ws,gy00:yg,11qc:104,5280:yg,xdo:ws,b9lo:v4,2f1do:ws,fwfqc:yg,5nac:ws,5m9o:yg,5nac:ws,5m9o:yg,5nac:ws,5ndo:yg,5mbc:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5u00:ws,b8ho:v4,3gg0:ws,25qc:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5m80:yg,5m80:ws,5u00:yg,6hc0:ws,4r40:yg,6hc0:ws,4r40:yg,6hc0:ws,4r40:yg,6p40:ws,4jc0:yg,6p40:ws,4jc0:yg,6p40:ws,4r40:yg,6hc0:ws,4r40:yg,6hc0:ws,4r40:yg,6p40:ws,4jc0:yg,6p40:ws,4jc0:yg,6p40:ws,4jc0:yg,6p40:ws,4r40:yg,6hc0:ws,4r40:yg,6hc0:ws,4r40:yg,6p40:ws,4jc0:yg,14eec:ws"],
  "Africa/Cairo": [2015, "120,721go:ws,2emc:v4,61to:ws,4r2c:v4,62xo:ws,6g6c:v4,4tdo:ws,6lqc:v4,4oxo:ws,6lqc:v4,54ho:ws,652c:v4,3lvlo:ws,4fyc:v4,6jlo:ws,4pyc:v4,6jnc:ws,4oxo:v4,6lqc:ws,4oxo:v4,6kmc:ws,4oxo:v4,6kmc:ws,4oxo:v4,6kmc:ws,4oxo:v4,6lqc:ws,4oxo:v4,6kmc:ws,4oxo:v4,6kmc:ws,4q1o:v4,6jic:ws,4q1o:v4,6kmc:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6kmc:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6kmc:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6kmc:ws,4q1o:v4,6jic:ws,4q1o:v4,95yc:ws,23lo:v4,8ric:ws,2i1o:v4,6kmc:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6kmc:ws,4q1o:v4,6p2c:ws,4kho:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6kmc:ws,4q1o:v4,6jic:ws,4q1o:v4,6jic:ws,4q1o:v4,6g4o:ws,4r2c:v4,6hdo:ws,4r2c:v4,6hdo:ws,4r2c:v4,6hdo:ws,4r2c:v4,6p5o:ws,4r2c:v4,6hdo:ws,4r2c:v4,6hdo:ws,4r2c:v4,6hdo:ws,4r2c:v4,6hdo:ws,4r2c:v4,6p5o:ws,4r2c:v4,6hdo:ws,4r2c:v4,6hdo:ws,4jac:v4,6p5o:ws,43qc:v4,74po:ws,3vyc:v4,7cho:ws,3o6c:v4,7s1o:ws,36ec:v4,xdo:ws,nac:v4,14u1o:ws,1amc:v4,12xo:ws,1q6c:v4"],
};
const tzHistCache = {};
function tzHistOffset(zone, ms) {
  let tab = tzHistCache[zone];
  if (!tab) {
    const parts = TZ_HIST[zone][1].split(",");
    tab = { init: +parts[0], times: [], offs: [] };
    let t = TZ_HIST_EPOCH;
    for (let i = 1; i < parts.length; i++) {
      const [d, o] = parts[i].split(":");
      t += parseInt(d, 36) * 60000;
      tab.times.push(t);
      tab.offs.push(parseInt(o, 36) - 1000);
    }
    tzHistCache[zone] = tab;
  }
  // חיפוש בינארי: המעבר האחרון שכבר קרה
  let lo = 0, hi = tab.times.length - 1, idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (tab.times[mid] <= ms) { idx = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return idx < 0 ? tab.init : tab.offs[idx];
}
// עיגול כמו round בפייתון (חצי — למספר הזוגי)
const pyRound = x => { const r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; };
// לפני 1918: הפרש בשעות שלמות לפי קו האורך (כמו באנדרואיד)
function lonZoneOffset(location) {
  const lon = location.lon || 0;
  const h = Math.abs(pyRound(lon / 15)) % 24;
  return h === 0 ? 0 : (lon >= 0 ? 1 : -1) * h * 60;
}

// ההפרש מ־UTC בדקות, למיקום ולרגע נתון (כולל שעון קיץ). למשל ישראל בחורף: 120.
// השעון לא יודע אזורי זמן בעצמו, לכן הכללים כתובים כאן:
//   ישראל: שעון קיץ מיום שישי שלפני יום ראשון האחרון של מרץ (02:00) עד יום ראשון האחרון של אוקטובר (02:00)
//   ניו יורק: מיום ראשון השני במרץ עד יום ראשון הראשון בנובמבר
//   אירופה: מיום ראשון האחרון של מרץ עד יום ראשון האחרון של אוקטובר (01:00 UTC)
//   קהיר: +2, ומשנת 2023 שעון קיץ מיום שישי האחרון של אפריל (00:00) עד יום חמישי האחרון של אוקטובר (24:00)
//   "device": מיקום GPS רחוק מכל עיר — לפי השעון עצמו
//   שנים מוקדמות: לפני 1918 לפי קו האורך, ומ־1918 טבלת שעון הקיץ ההיסטורית (TZ_HIST)
function getOffsetMinutes(location, date) {
  const y = date.getUTCFullYear();
  const t = date.getTime();
  const zone = location.tz;
  const between = (start, end) => t >= start && t < end;

  // שנים היסטוריות (ראו למעלה): לפני 1918 — לפי קו האורך; אחר כך — טבלת המעברים עד שהכללים הנוכחיים נכנסו לתוקף
  if (t < TZ_HIST_EPOCH) return lonZoneOffset(location);
  if (TZ_HIST[zone] && y < TZ_HIST[zone][0]) return tzHistOffset(zone, t);

  if (zone === ISRAEL_TZ) {
    return between(
      Date.UTC(y, 2, lastSunday(y, 3) - 2, 0),
      Date.UTC(y, 9, lastSunday(y, 10), -1)
    ) ? 180 : 120;
  }

  if (zone === "America/New_York") {
    return between(
      Date.UTC(y, 2, nthSunday(y, 3, 2), 7),
      Date.UTC(y, 10, nthSunday(y, 11, 1), 6)
    ) ? -240 : -300;
  }

  if (EU_BASE[zone] !== undefined) {
    return EU_BASE[zone] + (between(
      Date.UTC(y, 2, lastSunday(y, 3), 1),
      Date.UTC(y, 9, lastSunday(y, 10), 1)
    ) ? 60 : 0);
  }

  if (zone === "Africa/Cairo") {
    if (y < 2023) return 120;
    const lastDow = (m, dow) => { const d = new Date(Date.UTC(y, m, 0)); return d.getUTCDate() - ((d.getUTCDay() - dow + 7) % 7); };
    return between(
      Date.UTC(y, 3, lastDow(4, 5), -2),        // שישי האחרון של אפריל 00:00 מקומי = 22:00 UTC ביום הקודם
      Date.UTC(y, 9, lastDow(10, 4), 21)        // חמישי האחרון של אוקטובר 24:00 מקומי (קיץ) = 21:00 UTC
    ) ? 180 : 120;
  }

  // מיקום GPS רחוק מכל עיר ברשימה: אזור הזמן של השעון עצמו
  if (zone === "device") return -date.getTimezoneOffset();

  return FIXED[zone] || 0;
}

// מפרק רגע לשנה/חודש/יום/שעה/דקה/שנייה לפי השעון המקומי של המיקום
function getZonedParts(date, location) {
  const d = new Date(date.getTime() + getOffsetMinutes(location, date) * 60000);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds()
  };
}

// הרגע (במילישניות UTC) של חצות הלילה המקומית בתחילת התאריך הנתון במיקום
function localMidnightUTC(year, month, day, location) {
  const t = Date.UTC(year, month - 1, day, 0, 0, 0);
  return t - getOffsetMinutes(location, new Date(t)) * 60000;
}

// השעה המקומית כטקסט "HH:MM:SS"
function formatLocalTime(date, location) {
  const p = getZonedParts(date, location);
  return pad(p.hour) + ":" + pad(p.minute) + ":" + pad(p.second);
}

// התאריך הלועזי המקומי כטקסט "DD/MM/YYYY"
function formatGregorianDate(date, location) {
  const p = getZonedParts(date, location);
  return pad(p.day) + "/" + pad(p.month) + "/" + p.year;
}

// ההפרש מ־UTC כטקסט, למשל "UTC+02" או "UTC+05:30"
function formatUtcOffset(date, location) {
  const offset = getOffsetMinutes(location, date);
  const abs = Math.abs(offset);
  const minutes = abs % 60;
  return "UTC" + (offset >= 0 ? "+" : "-") + pad(Math.floor(abs / 60)) + (minutes ? ":" + pad(minutes) : "");
}

// סימן כיוון שמאל-לימין בלתי נראה (LRM), כמו LTR בקוד הפייתון והקוטלין.
// בשעון שמוגדר בעברית הטקסט נפרס מימין לשמאל, ואז מינוס בתחילת מספר "קופץ" לימין.
// LRM אחד לפני המספר מספיק כדי שהמינוס (וסימן המעלות) יישארו במקום.
const LRM = "\u200E";
const ltr = s => LRM + s;

// שורת הקואורדינטות בכרטיס המיקום (רוחב, אורך, גובה; ב־GPS גם "(GPS)")
const coordsText = l =>
  `רוחב: ${ltr(l.lat.toFixed(2))} | אורך: ${ltr(l.lon.toFixed(2))} | גובה: ${ltr(Math.round(l.alt))}מ׳` +
  (l.isGps ? " (GPS)" : ""); // ב־GPS הגובה תמיד 0

// --------------------------------------------------
// Astronomy Engine
// --------------------------------------------------

// "צופה" של astronomy-engine לכל מיקום (נוצר פעם אחת ונשמר במטמון)
const observerCache = {};

function getObserver(location) {
  return observerCache[location.name] ||
    (observerCache[location.name] = new Observer(location.lat, location.lon, location.alt));
}

// גובה ואזימוט (במעלות) של גוף שמיימי (שמש/ירח/כוכב) לרגע ולמיקום נתונים.
// גובה = מעל האופק (+) או מתחתיו (-); אזימוט = כיוון מהצפון, בכיוון השעון (90 = מזרח)
function getCelestialPosition(body, date, location) {
  const observer = getObserver(location);
  const eq = Equator(body, date, observer, true, true);
  // בלי פרמטר שבירה: גובה גאומטרי, כמו altaz() של Skyfield בלי טמפרטורה ולחץ
  const hor = Horizon(date, observer, eq.ra, eq.dec);
  return { altitude: hor.altitude, azimuth: hor.azimuth };
}

// רדיוס משווני (ק״מ) לחישוב קוטר זוויתי — אותם ערכים כמו באפליקציית האנדרואיד (NASA fact sheet)
const BODY_RADIUS_KM = {
  [Body.Sun]: 696342.0, [Body.Moon]: 1738.1, [Body.Mercury]: 2440.5, [Body.Venus]: 6051.8,
  [Body.Mars]: 3396.2, [Body.Jupiter]: 71492.0, [Body.Saturn]: 60268.0
};

// עיצוב מספרים למסך הנתונים
// שעות -> "13h 14m 41.27s" (כמו Skyfield). signed=true: ‏±12 שעות עם סימן, כמו זווית שעה ב־Skyfield
// (hadec: שלילי = מזרחית למרידיאן, לפני המעבר; חיובי = מערבית, אחרי המעבר)
const fmtHms = (h, signed) => {
  let v = signed ? mod(h + 12, 24) - 12 : mod(h, 24);
  const sign = v < 0 ? "-" : "";
  let cs = Math.round(Math.abs(v) * 360000); // מאיות שנייה
  const hh = Math.floor(cs / 360000); cs -= hh * 360000;
  const mm = Math.floor(cs / 6000); cs -= mm * 6000;
  const ss = (cs / 100).toFixed(2).padStart(5, "0");
  return ltr(`${sign}${pad(signed ? hh : hh % 24)}h ${pad(mm)}m ${ss}s`) + LRM;
};
const fmtDeg = (deg, digits) => ltr(deg.toFixed(digits) + "°");
// מעלות עשרוניות עם כיוון, כמו באנדרואיד: "-9.3096° (דרום)"
const fmtNorthSouth = deg => ltr(deg.toFixed(4) + "°") + (deg >= 0 ? " (צפון)" : " (דרום)");
const fmtThousands = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// זווית (במעלות) בין שני וקטורים
function vectorAngle(a, b) {
  const dot = a.x * b.x + a.y * b.y + a.z * b.z;
  const len = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) * Math.sqrt(b.x * b.x + b.y * b.y + b.z * b.z);
  return Math.acos(Math.max(-1, Math.min(1, dot / len))) * 180 / Math.PI;
}
const vsub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

// כל הנתונים של גוף אחד ברגע נתון, כטקסטים מוכנים לתצוגה — לפי אותן הגדרות כמו באפליקציית האנדרואיד:
//   גובה, אזימוט, עלייה ישרה, נטייה, זווית שעה — טופוצנטרי (ממיקום הצופה), של התאריך
//   מרחק, אורך ורוחב במלקה — גאוצנטרי (ממרכז כדור הארץ), אקליפטיקה של התאריך
//   קוטר זוויתי — 2·arcsin(רדיוס משווני / מרחק גאוצנטרי), בדקות קשת
//   תאורה — טופוצנטרית: לפי זווית המופע בגוף, בין הכיוון אל השמש לכיוון אל הצופה
//   אלונגציה — הזווית בין הגוף לשמש, טופוצנטרית
//   אלונגציה במלקה ("אורך ראשון") — הפרש האורך הקצר מהשמש (0–180°), מזרח/מערב
//
// חישובים (כל 2 שניות כשהמסך פתוח):
//   Equator(גוף) + Horizon  — כמו במסך הראשי (שם הם מחושבים בכל מקרה כל שנייה)
//   GeoVector(גוף), GeoVector(שמש) — מיקום גאוצנטרי: מרחק, אורך/רוחב, תאורה, אלונגציה
//   Illumination(גוף) — רק בשביל הבהירות (מגניטודה)
//   ObserverVector, Ecliptic, SiderealTime — המרות זולות (בלי חישוב מסלולים)
function bodyDetailsData(body, date, location) {
  const obs = getObserver(location);
  const eq = Equator(body, date, obs, true, true);
  const hor = Horizon(date, obs, eq.ra, eq.dec);
  const geo = GeoVector(body, date, true);
  // המרחק — מהווקטור בלי תיקון הסטייה (aberration): התיקון נועד לכיוון בלבד, אבל ב־astronomy-engine הוא משנה גם את האורך
  // (בכוכבי הלכת עד ~1.6e-4 מ־Skyfield; בלי התיקון — פי ~5 פחות. נבדק מול cu_core/astro.py, 12/12/2026)
  const distAu = GeoVector(body, date, false).Length(), distKm = distAu * KM_PER_AU;
  // זווית שעה = זמן כוכבי מקומי פחות עלייה ישרה (עלייה ישרה טופוצנטרית של התאריך — כמו HourAngle)
  const lst = SiderealTime(date) + location.lon / 15;
  const d = {
    alt: fmtDeg(hor.altitude, 3),
    az: fmtDeg(hor.azimuth, 3),
    ra: fmtHms(eq.ra),
    dec: fmtNorthSouth(eq.dec),
    ha: fmtHms(lst - eq.ra, true),
    distKm: ltr(fmtThousands(distKm)) + " ק״מ",
    distAu: ltr(distAu.toFixed(5) + " AU") + LRM
  };
  const r = BODY_RADIUS_KM[body];
  // LRM גם בסוף — כדי שסימן דקות הקשת יישאר מימין למספר
  if (r) d.diam = ltr((2 * Math.asin(r / distKm) * 180 / Math.PI * 60).toFixed(4) + " ′") + LRM;
  try { d.mag = ltr(Illumination(body, date).mag.toFixed(2)); } catch (e) {}
  const ecl = Ecliptic(geo);
  d.eclLon = fmtDeg(ecl.elon, 4);
  d.eclLat = fmtNorthSouth(ecl.elat);
  if (body !== Body.Sun) {
    const sunGeo = GeoVector(Body.Sun, date, true);
    const obsVec = ObserverVector(date, obs, false); // מרכז כדור הארץ -> הצופה (J2000, כמו GeoVector)
    // תאורה טופוצנטרית: זווית המופע = הזווית בגוף בין הכיוון לשמש לכיוון לצופה
    const phaseAngle = vectorAngle(vsub(sunGeo, geo), vsub(obsVec, geo));
    d.illum = ltr(((1 + Math.cos(phaseAngle * Math.PI / 180)) / 2 * 100).toFixed(2) + " %") + LRM;
    // אלונגציה טופוצנטרית: הזווית אצל הצופה בין הגוף לשמש
    const phase = mod(ecl.elon - Ecliptic(sunGeo).elon, 360); // הפרש האורך מהשמש, 0–360 מזרחה
    const side = phase < 180 ? " (מזרח)" : " (מערב)";
    d.elong = ltr(vectorAngle(vsub(geo, obsVec), vsub(sunGeo, obsVec)).toFixed(2) + "°") + side;
    d.elongEcl = ltr(Math.min(phase, 360 - phase).toFixed(2) + "°") + side;
  }
  return d;
}

// --------------------------------------------------
// זריחות, שקיעות, חצות ומשוואת הזמן
// (כמו get_main_data_for_app בפייתון: מחושב מחדש רק כשמשתנים
//  המיקום, התאריך המקומי, ההפרש מגריניץ או זוויות גרא/מגא)
// --------------------------------------------------

const DAY_MS = 86400000;

// שארית חלוקה שתמיד חיובית (גם למספרים שליליים)
const mod = (a, n) => ((a % n) + n) % n;
// הפרש השעון המקומי הממוצע מ־UTC: 4 דקות לכל מעלת אורך (מזרח +)
const lmtOffsetMs = l => Math.round(240 * l.lon) * 1000;

// תאריך לועזי + מספר ימים (גם שלילי), למשל אתמול/מחר
function shiftDate(y, m, d, days) {
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

// חיפוש אחד: הרגע הראשון אחרי from שבו מרכז השמש עובר את הזווית, ורק אם הוא לפני until
// SearchAltitude = גובה גאומטרי, כמו horizon_degrees בסקייפילד
function searchSun(observer, direction, deg, from, until) {
  try {
    const r = SearchAltitude(Body.Sun, observer, direction, new Date(from), (until - from) / DAY_MS, deg);
    const ms = r ? r.date.getTime() : null;
    return ms !== null && ms < until ? ms : null;
  } catch (e) {
    return null;
  }
}

// כמו searchSun, אבל אחורה: הרגע האחרון לפני before שבו מרכז השמש עובר את הזווית, ורק אם הוא אחרי since.
// (SearchAltitude עם מספר ימים שלילי מחפש אחורה בזמן).
function searchSunBefore(observer, direction, deg, before, since) {
  try {
    const r = SearchAltitude(Body.Sun, observer, direction, new Date(before - 5000), -(before - 5000 - since) / DAY_MS, deg);
    const ms = r ? r.date.getTime() : null;
    return ms !== null && ms > since ? ms : null;
  } catch (e) {
    return null;
  }
}

// הזריחות והשקיעות של זווית אחת ליום אחד — בשרשרת, כל אירוע מתחיל מהקודם (כמו מסגרת היממה בבסיס, cu_core/rise_set.py):
//   sunriseToday     — הזריחה הראשונה בתאריך (מחצות לחצות)
//   sunsetToday      — השקיעה הראשונה אחרי זריחת היום (יכולה להיות אחרי חצות)
//   sunsetYesterday  — השקיעה האחרונה לפני זריחת היום (יכולה להיות אחרי חצות של היום)
//   sunriseTomorrow  — הזריחה הראשונה אחרי שקיעת היום
//   sunriseYesterday — רק כששקיעת אתמול נופלת אחרי חצות: הזריחה שלפניה (אחרת null)
//   sunsetTomorrow   — רק כשזריחת מחר נופלת לפני החצות הבאה: השקיעה שאחריה (אחרת null)
// למה בשרשרת: בקיץ במקומות צפוניים השמש יורדת מתחת לזווית של מג"א קרוב לחצות, ואז ביום אזרחי אחד
// יכולות להיות שתי שקיעות (אחרי חצות, ושוב לפני החצות הבאה), או שקיעה שקודמת לזריחה.
// חיפוש נפרד מחצות לחצות לקח את הראשונה, והשעה הזמנית הציגה "לילה" באמצע היום (נמצא בבדיקה מול Skyfield, 12/12/2026).
// כל חיפוש שמתחיל מאירוע מתחיל 5 שניות אחריו (או לפניו, אחורה): חיפוש שמתחיל בדיוק ברגע של אירוע
// מחזיר לפעמים את האירוע עצמו, גם כשהוא בכיוון ההפוך.
// אותו מספר חיפושים כמו קודם (sunriseYesterday / sunsetTomorrow — רק במקרים הנדירים שצריך אותם).
// כשאין זריחה בתאריך (קרוב לקוטב) — כמו קודם: כל אירוע בחלון של היום שלו.
// b = גבולות היום: yesterdayStart, todayStart, tomorrowStart, windowEnd (חצות מקומית).
// s = האובייקט שבו נשמרות התוצאות (undefined = עוד לא חושב, null = אין אירוע). כל שדה מחשב קודם את מה שהוא תלוי בו.
const RS_FIELDS = ["sunriseToday", "sunsetToday", "sunsetYesterday", "sunriseTomorrow", "sunriseYesterday", "sunsetTomorrow"];

function riseSetField(observer, deg, b, s, field) {
  if (s[field] !== undefined) return s[field];
  const need = f => riseSetField(observer, deg, b, s, f);
  let v = null;
  if (field === "sunriseToday") {
    v = searchSun(observer, +1, deg, b.todayStart, b.tomorrowStart);
  } else if (field === "sunsetToday") {
    const sr = need("sunriseToday");
    v = sr !== null ? searchSun(observer, -1, deg, sr + 5000, sr + DAY_MS)
                    : searchSun(observer, -1, deg, b.todayStart, b.tomorrowStart);
  } else if (field === "sunsetYesterday") {
    const sr = need("sunriseToday");
    v = sr !== null ? searchSunBefore(observer, -1, deg, sr, sr - DAY_MS)
                    : searchSun(observer, -1, deg, b.yesterdayStart, b.todayStart);
  } else if (field === "sunriseTomorrow") {
    if (need("sunriseToday") === null) v = searchSun(observer, +1, deg, b.tomorrowStart, b.windowEnd);
    else {
      const ss = need("sunsetToday");
      v = ss !== null ? searchSun(observer, +1, deg, ss + 5000, ss + DAY_MS) : null;
    }
  } else if (field === "sunriseYesterday") {
    const ssY = need("sunsetYesterday");
    v = ssY !== null && ssY >= b.todayStart ? searchSunBefore(observer, +1, deg, ssY, ssY - DAY_MS) : null;
  } else if (field === "sunsetTomorrow") {
    const srT = need("sunriseTomorrow");
    v = srT !== null && srT < b.tomorrowStart ? searchSun(observer, -1, deg, srT + 5000, srT + DAY_MS) : null;
  }
  s[field] = v;
  return v;
}

// כל השדות בבת אחת (לאתר; בשעון הם מחושבים אחד־אחד בתור)
function riseSetAll(observer, deg, b) {
  const s = {};
  RS_FIELDS.forEach(f => riseSetField(observer, deg, b, s, f));
  return s;
}

// כמו calculate_temporal_time בפייתון.
// מחשב את השעה הזמנית ברגע nowMs לפי הזריחות והשקיעות של זווית אחת (rs):
//   לפני הזריחה  -> לילה, משקיעת אתמול עד זריחת היום
//   בין זריחה לשקיעה -> יום
//   אחרי השקיעה -> לילה, משקיעת היום עד זריחת מחר
// מחזיר: clock ("HH:MM:SS" זמניות), secTH (אורך שעה זמנית בשניות), label ("יום"/"לילה"),
//        start (תחילת היום/הלילה), events (שני האירועים הקובעים — למסך הפירוט)
const NO_CLOCK = { clock: "--:--", secTH: 0, label: "?" };

function temporalTime(nowMs, rs, dayStart, dayEnd) {
  const { sunriseToday: sr, sunsetToday: ss, sunsetYesterday: ssY, sunriseTomorrow: srT, sunriseYesterday: srY,
          sunsetTomorrow: ssT } = rs;
  let a, b, label;
  // באיזה תאריך האירוע (לתצוגה) — שקיעה יכולה ליפול אחרי חצות (ראו riseSetField)
  const day = ms => (ms < dayStart ? "אתמול" : ms >= dayEnd ? "מחר" : "היום");

  // events = שני האירועים שקבעו את השעה הזמנית (לפי הסדר בזמן), לתצוגת הפירוט
  let events;
  if (srY && ssY && nowMs >= dayStart && nowMs >= srY && nowMs < ssY) {
    // אחרי חצות, אבל השמש עוד לא שקעה (שקיעת אתמול אחרי חצות): היום של אתמול עוד נמשך
    a = srY; b = ssY; label = "יום"; events = [["rise", day(srY), srY], ["set", day(ssY), ssY]];
  } else if (sr && ssY && nowMs >= dayStart && nowMs >= ssY && nowMs < sr) {
    a = sr; b = ssY; label = "לילה"; events = [["set", day(ssY), ssY], ["rise", day(sr), sr]];
  } else if (sr && ss && nowMs >= sr && nowMs < ss) {
    a = sr; b = ss; label = "יום"; events = [["rise", day(sr), sr], ["set", day(ss), ss]];
  } else if (srT && srT < dayEnd && nowMs >= srT && nowMs < dayEnd) {
    // לפני חצות, אבל השמש כבר זרחה שוב (זריחת מחר לפני חצות): היום של מחר כבר התחיל
    if (!ssT) return NO_CLOCK;
    a = srT; b = ssT; label = "יום"; events = [["rise", day(srT), srT], ["set", day(ssT), ssT]];
  } else if (ss && srT && nowMs >= ss && nowMs < dayEnd) {
    a = srT; b = ss; label = "לילה"; events = [["set", day(ss), ss], ["rise", day(srT), srT]];
  } else return NO_CLOCK;

  const start = Math.min(a, b), end = Math.max(a, b);
  const secTH = (end - start) / 12 / 1000;

  const A = (nowMs - start) / 1000 / secTH + 0.0000001;
  const h = Math.floor(A);
  const B = (A - h) * 60 + 0.0000001;
  const m = Math.floor(B);
  const s = Math.floor((B - m) * 60 + 0.0000001);

  return { clock: pad(h) + ":" + pad(m) + ":" + pad(s), secTH, label, start, events };
}

// כמו seconds_to_time_str בפייתון
function secondsToTimeStr(sec) {
  if (sec === null) return "--:--";
  sec = mod(sec, 86400);
  return pad(Math.floor(sec / 3600)) + ":" + pad(Math.floor((sec % 3600) / 60)) + ":" + pad(Math.floor(sec % 60));
}

// אורך שעה זמנית כטקסט: "51.8 דקות (00:51:50)"
const minutesText = secTH => `${(Math.round(secTH / 6) / 10).toFixed(1)} דקות (${secondsToTimeStr(secTH)})`;

// שעה:דקה:שנייה של רגע נתון במילישניות (לפי שעון "UTC" של הרגע שכבר הוזז)
function clockOf(ms) {
  const t = new Date(ms);
  return pad(t.getUTCHours()) + ":" + pad(t.getUTCMinutes()) + ":" + pad(t.getUTCSeconds());
}

// --------------------------------------------------
// תאריך עברי, פרשה ואירועים
// --------------------------------------------------

// שמות ימי השבוע (0=ראשון)
const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
// הטקסט שמוצג אם חישוב התאריך העברי נכשל
const HEB_ERROR = "שגיאה בתאריך העברי";

// מטמון של התאריך העברי (מחושב מחדש רק כשמשתנה היום, המיקום או "אחרי שקיעה")
let hebrewCache = { key: null, value: null };

// --------------------------------------------------
// חגים, תעניות, ראש חודש, עומר ופרשת השבוע
// העתקה של הלוגיקה של pyluach כפי שמשמשת ב־logic_api.py (כולל השמות שהוחלפו שם)
// חודשים: ניסן=1 ... תשרי=7 ... אדר/אדר א=12, אדר ב=13 (זהה ב־pyluach וב־hebcal)
// --------------------------------------------------

// שמות הפרשות לפי הסדר (0 = בראשית), בלי ניקוד (שהשעון עלול לא להציג טוב)
const PARSHIOT = [
  'בראשית', 'נח', 'לך-לך', 'וירא', 'חיי-שרה', 'תולדות', 'ויצא', 'וישלח',
  'וישב', 'מקץ', 'ויגש', 'ויחי', 'שמות', 'וארא', 'בא', 'בשלח', 'יתרו',
  'משפטים', 'תרומה', 'תצווה', 'כי-תשא', 'ויקהל', 'פקודי', 'ויקרא', 'צו',
  'שמיני', 'תזריע', 'מצורע', 'אחרי-מות', 'קדושים', 'אמור', 'בהר', 'בחוקותי',
  'במדבר', 'נשא', 'בהעלותך', 'שלח', 'קורח', 'חוקת', 'בלק', 'פינחס', 'מטות',
  'מסעי', 'דברים', 'ואתחנן', 'עקב', 'ראה', 'שופטים', 'כי-תצא', 'כי-תבוא',
  'ניצבים', 'וילך', 'האזינו', 'וזאת-הברכה'
];

// קידומת "יום כמה" בחגים מרובי ימים (למשל "ג׳ חנוכה")
const DAY_PREFIX = ["", "א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ז׳", "ח׳"];

// יום בשבוע כמו ב־pyluach: 1=ראשון ... 7=שבת
const pyWeekday = hd => hd.getDay() + 1;
// תאריך עברי לפי שנה, חודש, יום
const hdOf = (y, m, d) => new HDate(d, m, y);

// כמו utils._fast_day: שם התענית ביום הזה, או null.
// כולל דחיית תענית שחלה בשבת ליום ראשון, והקדמת תענית אסתר ליום חמישי
function fastDayName(hd) {
  const y = hd.getFullYear(), m = hd.getMonth(), d = hd.getDate(), wd = pyWeekday(hd);
  const adar = HDate.isLeapYear(y) ? 13 : 12;
  if (m === 7) {
    if ((wd === 1 && d === 4) || (wd !== 7 && d === 3)) return "צום גדליה";
  } else if (m === 10 && d === 10) {
    return "צום עשרה בטבת";
  } else if (m === adar) {
    if ((wd === 5 && d === 11) || (wd !== 7 && d === 13)) return "תענית אסתר";
  } else if (m === 4) {
    if ((wd === 1 && d === 18) || (wd !== 7 && d === 17)) return "צום שבעה עשר בתמוז";
  } else if (m === 5) {
    if ((wd === 1 && d === 10) || (wd !== 7 && d === 9)) return "צום תשעה באב";
  }
  return null;
}

// כמו utils._festival: מחזיר [שם, חודש-של-היום-הראשון, יום-ראשון] או null
function festival(hd, israel) {
  const y = hd.getFullYear(), m = hd.getMonth(), d = hd.getDate();
  if (m === 7) {
    if (d === 1 || d === 2) return ["ראש השנה", 7, 1];
    if (d === 10) return ["יום כיפור"];
    if (d >= 15 && d <= 21) return ["סוכות", 7, 15];
    if (d === 22) return ["שמיני עצרת"];
    if (d === 23 && !israel) return ["שמחת תורה"];
  } else if (m === 9 || m === 10) {
    const kislev = HDate.daysInMonth(9, y);
    if ((m === 9 && d >= 25 && d <= kislev) || (m === 10 && d >= 1 && d < 8 - (kislev - 25))) {
      return ["חנוכה", 9, 25];
    }
  } else if (m === 11 && d === 15) {
    return ["ט״ו בשבט"];
  } else if (m === 12) {
    const leap = HDate.isLeapYear(y);
    if (d === 14) return [leap ? "פורים קטן" : "פורים"];
    if (d === 15 && !leap) return ["שושן פורים"];
  } else if (m === 13) {
    if (d === 14) return ["פורים"];
    if (d === 15) return ["שושן פורים"];
  } else if (m === 1) {
    if (d >= 15 && d <= (israel ? 21 : 22)) return ["פסח", 1, 15];
  } else if (m === 2 && d === 14) {
    return ["פסח שני"];
  } else if (m === 2 && d === 18) {
    return ["ל״ג לעומר (בעומר)"];
  } else if (m === 3 && (d === 6 || (!israel && d === 7))) {
    return israel ? ["שבועות"] : ["שבועות", 3, 6];
  } else if (m === 5 && d === 15) {
    return ["ט״ו באב"];
  }
  return null;
}

// כמו heb_date.holiday(israel, hebrew=True, prefix_day=True): קודם תענית ואחר כך חג
function holidayName(hd, israel) {
  const fast = fastDayName(hd);
  if (fast) return fast;
  const f = festival(hd, israel);
  if (!f) return null;
  if (f.length === 1) return f[0];
  const n = hd.abs() - hdOf(hd.getFullYear(), f[1], f[2]).abs() + 1;
  return DAY_PREFIX[n] + " " + f[0];
}

// ימים טובים בלבד (לא חול המועד). ראו הערה בתשובה על הרשימה בפייתון
function isYomTov(hd, israel) {
  const m = hd.getMonth(), d = hd.getDate();
  if (m === 7) return d === 1 || d === 2 || d === 10 || d === 15 || d === 22 || (!israel && (d === 16 || d === 23));
  if (m === 1) return d === 15 || d === 21 || (!israel && (d === 16 || d === 22));
  if (m === 3) return d === 6 || (!israel && d === 7);
  return false;
}

// כמו calculate_omer_day
function omerDay(hd) {
  const m = hd.getMonth(), d = hd.getDate();
  if (m === 1 && d >= 16) return d - 15;
  if (m === 2) return 15 + d;
  if (m === 3 && d <= 5) return 44 + d;
  return null;
}

// כמו parshios._parshaless
function parshaless(hd, israel) {
  const m = hd.getMonth(), d = hd.getDate();
  if (israel && ((m === 7 && d === 23) || (m === 1 && d === 22) || (m === 3 && d === 7))) return false;
  if (m === 7 && (d === 1 || d === 2 || d === 10 || (d >= 15 && d <= 23))) return true;
  if (m === 1 && d >= 15 && d <= 22) return true;
  if (m === 3 && (d === 6 || d === 7)) return true;
  return false;
}

// כמו parshios._gentable: מיפוי יום-שבת (abs) -> מערך מספרי פרשות, או null בשבת של חג
// הטבלה נבנית פעם אחת לכל שנה (ישראל / חו״ל בנפרד) ונשמרת ב־parshaCache.
// כוללת חיבור פרשות (ויקהל-פקודי וכו׳) לפי סוג השנה, כמו ב־pyluach
let parshaCache = {};

function parshaTable(year, israel) {
  const key = year + (israel ? "i" : "d");
  if (parshaCache[key]) return parshaCache[key];

  const list = [51, 52];
  for (let i = 0; i < 52; i++) list.push(i);

  const table = {};
  const leap = HDate.isLeapYear(year);
  const pesachDay = pyWeekday(hdOf(year, 1, 15));
  const rh = hdOf(year, 7, 1);
  const erevPesach = hdOf(year, 1, 14).abs();
  const tishaBeav = hdOf(year, 5, 9).abs();
  const nextRhDay = pyWeekday(hdOf(year + 1, 7, 1));
  if (pyWeekday(rh) > 4) list.shift();

  for (let shabbos = rh.onOrAfter(6).abs(); new HDate(shabbos).getFullYear() === year; shabbos += 7) {
    if (parshaless(new HDate(shabbos), israel)) {
      table[shabbos] = null;
      continue;
    }
    const p = list.shift();
    const parsha = [p];
    if (
      (p === 21 && Math.floor((erevPesach - shabbos) / 7) < 3) ||        // ויקהל-פקודי
      ((p === 26 || p === 28) && !leap) ||                                // תזריע-מצורע, אחרי-קדושים
      (p === 31 && !leap && (!israel || pesachDay !== 7)) ||              // בהר-בחוקותי
      (p === 38 && !israel && pesachDay === 5) ||                         // חוקת-בלק
      (p === 41 && Math.floor((tishaBeav - shabbos) / 7) < 2) ||          // מטות-מסעי
      (p === 50 && nextRhDay > 4)                                         // ניצבים-וילך
    ) {
      parsha.push(list.shift());
    }
    table[shabbos] = parsha;
  }

  if (Object.keys(parshaCache).length > 3) parshaCache = {};
  parshaCache[key] = table;
  return table;
}

// כמו parshios.getparsha_string: פרשת השבת הקרובה (או של היום אם שבת)
function parshaName(hd, israel) {
  const shabbos = hd.onOrAfter(6);
  const p = parshaTable(shabbos.getFullYear(), israel)[shabbos.abs()];
  return p ? p.map(n => PARSHIOT[n]).join(", ") : null;
}

// כל המידע על היום העברי: שורת האירועים ונתונים לצבע הרקע
function hebrewDayInfo(hd, israel) {
  const holiday = holidayName(hd, israel);
  const fast = fastDayName(hd) !== null;
  const yomTov = isYomTov(hd, israel);
  const roshChodesh = hd.getDate() === 30 || hd.getDate() === 1;
  const omer = omerDay(hd);

  const parts = [];
  if (holiday) parts.push(holiday);
  if (roshChodesh) parts.push("ראש חודש");
  if (omer) parts.push(`יום ${omer} לעומר (${Math.floor(omer / 7)}ש'+${omer % 7})`);
  parts.push(`פרשת ${parshaName(hd, israel) || "חג"}`);

  return {
    line: parts.join("  |  "),
    isShabat: hd.getDay() === 6,
    isYomTov: yomTov,
    isTaanit: fast,
    isLite: Boolean((holiday && !yomTov && !fast) || roshChodesh)
  };
}

// מחזיר { date, events } — מחושב פעם אחת ליום/לאחר שקיעה, ולא כל שנייה
// התאריך מתחלף בשקיעה לפי זווית הגרא שנבחרה (כמו בפייתון)
function getHebrewInfo(now, location, sunsetToday) {
  let hd, key, afterSunset, d;
  try {
    d = getZonedParts(now, location);
    afterSunset = sunsetToday !== null && now.getTime() > sunsetToday;

    key = [location.name, d.year, d.month, d.day, afterSunset].join("_");
    if (hebrewCache.key === key) return hebrewCache.value;

    hd = new HDate(new Date(Date.UTC(d.year, d.month - 1, d.day, 12)));
    if (afterSunset) hd = hd.add(1, "d");
  } catch (e) {
    return { date: HEB_ERROR, events: "", afterSunset: false };
  }

  let date;
  try {
    // מהשקיעה עד 12 בלילה: "ליל:" לפני התאריך, כמו בפייתון
    date = (afterSunset ? "ליל: " : "") + DAYS[hd.getDay()] + ", " + hd.renderGematriya(true);
  } catch (e) {
    date = HEB_ERROR;
  }

  let info;
  try {
    info = hebrewDayInfo(hd, location.tz === ISRAEL_TZ);
  } catch (e) {
    info = { line: "", isShabat: false, isYomTov: false, isTaanit: false, isLite: false };
  }

  hebrewCache = { key, value: Object.assign({ date, events: info.line, afterSunset, hd, greg: { year: d.year, month: d.month, day: d.day } }, info) };
  return hebrewCache.value;
}

// ==================================================
// כלים: "מידע על השנה העברית" ו"תאריך עברי / יום הולדת / בר מצווה"
// העתקה של hyi.py ו־yhum.py מאפליקציית האנדרואיד (אותם טקסטים ואותם חישובים),
// על בסיס הלוח העברי שלנו (HDate). התוצאות מוצגות בקיצור, כשורות "שם — ערך" בעמודים (openTextScreen).
// נבדק מול הקוד בפייתון על אלפי שנים ותאריכים.
// ==================================================
const WD_NAMES = ["", "ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"]; // 1=ראשון ... 7=שבת
const WD_LETTERS = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז"];
// חלקים: 1080 בשעה, 25920 ביום, 181440 בשבוע. יתרון חודש = 1 יום 12 שעות 793 חלקים (מודולו שבוע),
// מולד בהר"ד = יום ב׳ 5 שעות 204 חלקים
const MOLAD_ITARON = 39673, MOLAD_BAHARAD = 57444, WEEK_PARTS = 181440, DAY_PARTS = 25920;

// מספר השנה במחזור של n שנים (0 נחשב n), ומספר המחזור
function machzorOf(y, n) {
  let k = y % n, m = Math.floor(y / n) + 1;
  if (k === 0) { k = n; m--; }
  return [k, m];
}
// נוסחת לוינגר: חודשים שעברו ממולד בהר"ד עד מולד תשרי של שנה y
const moladMonths = y => Math.floor((235 * (y - 1) + 1) / 19);
// מולד בחלקים מתחילת השבוע (מודולו שבוע)
const moladPartsOf = months => (months * MOLAD_ITARON + MOLAD_BAHARAD) % WEEK_PARTS;
// חלקים -> [יום בשבוע 1–7, שעות, חלקים] (יום 0 = שבת = 7)
function partsToDhc(p) {
  let d = Math.floor(p / DAY_PARTS);
  const rem = p - d * DAY_PARTS;
  if (d === 0) d = 7;
  return [d, Math.floor(rem / 1080), rem % 1080];
}


// תיאור סוג השנה לפי מספר הימים בה
const YEAR_TYPE_TEXT = {
  353: "שנה פשוטה חסרה (כלומר: בת 353 ימים, מרחשוון וכסלו חסרים)",
  354: "שנה פשוטה כסדרה (כלומר: בת 354 ימים, מרחשוון חסר וכסלו מלא)",
  355: "שנה פשוטה שלמה (כלומר: בת 355 ימים, מרחשוון וכסלו מלאים)",
  383: "שנה מעוברת חסרה (כלומר: בת 383 ימים, מרחשוון וכסלו חסרים)",
  384: "שנה מעוברת כסדרה (כלומר: בת 384 ימים, מרחשוון חסר וכסלו מלא)",
  385: "שנה מעוברת שלמה (כלומר: בת 385 ימים, מרחשוון וכסלו מלאים)"
};

// בכמה תקופת ניסן לפי שמואל רחוקה ממולד ניסן (לפי "שערים ללוח העברי", ר׳ שר שלום, עמ׳ 148).
// מחזיר חלקים עם סימן: שלילי = התקופה לפני המולד, חיובי = אחריו
function tkufatNissanVsMolad(y) {
  const [k, m] = machzorOf(y, 19);
  const a = 282084, b = 483349; // 10 ימים 21 שעות 204 חלקים; 18 ימים 15 שעות 589 חלקים
  const AB = [null, [0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 2], [4, 2], [4, 3], [5, 3], [6, 3],
    [6, 4], [7, 4], [8, 4], [8, 5], [9, 5], [10, 5], [10, 6], [11, 6], [11, 7]];
  return (m - 1) * 1565 - 191802 + AB[k][0] * a - AB[k][1] * b;
}

// ---------- מידע על השנה העברית (החישובים של main_result ב־hyi.py) ----------
// hebYearData — כל הנתונים; hebYearItems — תצוגה מקוצרת לשעון (שורות "שם: ערך")
function hebYearData(y) {
  const leap = hebLeap(y);
  const [k19, m19] = machzorOf(y, 19), [k28, m28] = machzorOf(y, 28);
  const months = moladMonths(y), parts = moladPartsOf(months), molad = partsToDhc(parts);
  const wd = (m, d, yy) => pyWeekday(hdOf(yy === undefined ? y : yy, m, d));
  const rh = wd(7, 1), rhNext = wd(7, 1, y + 1);
  const days = hebYearDays(y);
  const pesach = wd(1, 15);
  const shmita = y % 7 || 7;
  const names = leap
    ? ["תשרי", "מרחשוון", "כסלו", "טבת", "שבט", "אדר א׳", "אדר ב׳", "ניסן", "אייר", "סיון", "תמוז", "אב", "אלול", "תשרי הבא"]
    : ["תשרי", "מרחשוון", "כסלו", "טבת", "שבט", "אדר", "ניסן", "אייר", "סיון", "תמוז", "אב", "אלול", "תשרי הבא"];
  let p = parts;
  const moladot = names.map(n => { const r = [n, partsToDhc(p)]; p = (p + MOLAD_ITARON) % WEEK_PARTS; return r; });
  return {
    y, leap, days, k19, m19, k28, m28, months, parts, molad,
    dechia: mod(rh - molad[0], 7), rh, rhNext,
    siman: [WD_LETTERS[rh], { 3: "ח", 4: "כ", 5: "ש" }[days % 10], WD_LETTERS[pesach]],
    shmita,
    maaser: shmita === 7 ? "שמיטה (הפקר, אין מעשרות)" : maaserOf(shmita),
    churban: y < 3830 ? y - 3830 : y - 3829, // שלילי = לפני החורבן. ג'תתל = שנה 1, ג'תתכט = שנה 1 לפני (תוקן: קודם יצאה שנה אחת יותר מדי לפני החורבן)
    holidays: [
      ["ראש השנה", rh], ["יום כיפור", wd(7, 10)], ["סוכות", wd(7, 15)], ["חנוכה (נר א׳)", wd(9, 25)],
      ["פורים", wd(leap ? 13 : 12, 14)], ["פסח", pesach], ["שבועות", wd(3, 6)], ["תשעה באב", wd(5, 9)]
    ],
    moladot,
    tkufa: tkufatNissanVsMolad(y)
  };
}

// מולד ממוצע מוחלט: חלקים מתחילת השבוע של מולד בהר"ד, אחרי months חודשים (חודש = 29 ימים 12 שעות 793 חלקים)
const moladAbsParts = months => MOLAD_BAHARAD + months * 765433;
// רגע בחלקים (כמו moladAbsParts) -> "dd/mm/yyyy, HH:MM (זמן ירושלים ממוצע)".
// היום העברי מתחיל ב־18:00. מולד בהר"ד: יום 2 (שני) — היום של א׳ תשרי שנה 1
function partsCivilText(p) {
  const dayIdx = Math.floor(p / DAY_PARTS), rem = p - dayIdx * DAY_PARTS;
  let abs = hebToAbs(1, 7, 1) + dayIdx - 2 - 1; // היום הלועזי שבערבו התחיל היום העברי
  let civilMin = rem / 18 + 18 * 60;           // 18 חלקים בדקה; מ־18:00 של אותו יום לועזי
  if (civilMin >= 24 * 60) { civilMin -= 24 * 60; abs += 1; }
  const dt = new Date((abs - gregToAbs(1970, 1, 1)) * 86400000);
  const two = n => (n < 10 ? "0" : "") + n;
  return `${two(dt.getUTCDate())}/${two(dt.getUTCMonth() + 1)}/${dt.getUTCFullYear()}, ${two(Math.floor(civilMin / 60))}:${two(Math.floor(civilMin % 60))} (זמן ירושלים ממוצע)`;
}

// שורות טבלת מולדות: שם | יום | שעה | חלקים
const MOLAD_TABLE_HEAD = { cols: ["", "יום", "שעה", "חלקים"], hdr: true };
const moladRow = (name, [d, h, c]) => ({ cols: [name, WD_NAMES[d], `${h}`, `${c}`] });
// המעשר לפי השנה בשמיטה (1–6)
const maaserOf = n => ([3, 6].includes(n) ? "מעשר עני" : "מעשר שני");

// "שבת 2ש׳ 1063ח׳"
const dhcShort = ([d, h, c]) => `${WD_NAMES[d]} ${h}ש׳ ${c}ח׳`;

// פריטי תצוגה: { h } כותרת, { k, v } שורה עם שם וערך, { t } טקסט, { n } הערה קטנה
function hebYearItems(y) {
  const D = hebYearData(y);
  const g = y >= 3761 ? y - 3760 : y - 3761;
  const I = [];
  I.push({ h: "תקציר" });
  I.push({ k: "שנה", v: `${gematriyaYear(y)} (${y})` });
  I.push({ k: "לועזית", v: g > 0 ? `${g}` : `${g} (אסטרונומית: ${y - 3760})` });
  I.push({ k: "סוג השנה", v: `${YEAR_TYPE_TEXT[D.days].split(" (")[0].replace("שנה ", "")} (${D.days} ימים)`, kw: 0.3 });
  I.push({ k: "סימן השנה", v: D.siman.join(" | ") });
  I.push({ n: "א׳ ראש השנה | חסרה / כסדרה / שלמה | א׳ פסח" });
  I.push({ k: "לשמיטה", v: D.shmita === 7 ? "שנת השמיטה" : `שנה ${D.shmita} · ${D.maaser}` });
  // פירות האילן שחנטו לפני ט"ו בשבט שייכים לשנה הקודמת
  const prevShmita = D.shmita === 1 ? 7 : D.shmita - 1;
  I.push({ n: `בפירות האילן לפני ט״ו בשבט: ${prevShmita === 7 ? "שביעית" : maaserOf(prevShmita)}` });
  I.push({ k: "במחזור קטן", v: `${D.k19} (מחזור ${D.m19})` });
  I.push({ k: "במחזור גדול", v: `${D.k28} (מחזור ${D.m28})` });
  I.push({ k: "לחורבן בית שני", v: D.churban > 0 ? `${D.churban}` : `${-D.churban} לפני`, kw: 0.52 });

  I.push({ h: "המועדים חלים ביום" });
  D.holidays.forEach(([n, w]) => I.push({ k: n, v: n === "תשעה באב" && w === 7 ? "שבת (נדחה לא׳)" : WD_NAMES[w] }));

  I.push({ h: "מולד תשרי וראש השנה" });
  I.push(MOLAD_TABLE_HEAD);
  I.push(moladRow("מולד תשרי", D.molad));
  I.push({ k: "דחיית ר״ה", v: D.dechia === 0 ? "אין" : D.dechia === 1 ? "יום אחד" : "יומיים" });
  I.push({ k: "ר״ה שנה הבאה", v: WD_NAMES[D.rhNext] });
  I.push({ k: "חודשים מבהר״ד", v: `${D.months}`, kw: 0.48 });
  I.push({ k: "מולד בחלקים", v: `${D.parts}` });

  I.push({ page: true });
  I.push({ h: "מולדות החודשים" });
  I.push({ n: "השעות נמנות מתחילת היום ב־18:00; 1080 חלקים בשעה" });
  I.push(MOLAD_TABLE_HEAD);
  D.moladot.forEach(([n, dhc]) => I.push(moladRow(n, dhc)));

  // תקופת ניסן לפי שמואל לעומת מולד ניסן (המולד הממוצע של הלוח). מוצגים שניהם ביום/שעות/חלקים
  // (שעות מ־18:00 בערב הקודם), וגם בתאריך ושעה רגילים לפי זמן ירושלים הממוצע — כדי שיהיה קל לבדוק
  const ta = Math.abs(D.tkufa);
  const td = Math.floor(ta / DAY_PARTS), th = Math.floor((ta % DAY_PARTS) / 1080), tc = ta % 1080;
  const nisanParts = moladAbsParts(moladMonths(y) + (D.leap ? 7 : 6)), tkufaParts = nisanParts + D.tkufa;
  I.push({ page: true });
  I.push({ h: "מידע על תקופת ניסן (שמואל)" });
  I.push(MOLAD_TABLE_HEAD);
  I.push(moladRow("מולד ניסן", partsToDhc(nisanParts % WEEK_PARTS)));
  I.push({ n: partsCivilText(nisanParts) });
  I.push(moladRow("תקופת ניסן", partsToDhc(tkufaParts % WEEK_PARTS)));
  I.push({ n: partsCivilText(tkufaParts) });
  I.push({ t: `התקופה ${D.tkufa < 0 ? "לפני" : "אחרי"} המולד ב${td === 1 ? "יום אחד" : "־" + td + " ימים"}, ${th} שעות ו־${tc} חלקים` });

  // בסוף — עמוד עם המידע הכללי על סוגי השנים
  I.push({ page: true });
  I.push({ h: "סוגי השנים בלוח העברי" });
  I.push({ n: "בלוח הקבוע 14 סוגי שנים: 7 פשוטות ו־7 מעוברות" });
  [["פשוטה חסרה", 353, "בחג זחא"], ["פשוטה כסדרה", 354, "גכה הכז"], ["פשוטה שלמה", 355, "בשה השא זשג"],
   ["מעוברת חסרה", 383, "בחה החא זחג"], ["מעוברת כסדרה", 384, "גכז"], ["מעוברת שלמה", 385, "בשז השג זשה"]]
    .forEach(([n, d, s]) => I.push({ k: `${n} (${d})`, v: s, kw: 0.58 }));
  return I;
}

// ---------- תאריך עברי / יום הולדת / בר מצווה (החישובים של get_yhum_result ב־yhum.py) ----------

// שנה לדוגמה מכל אחד מ־14 סוגי השנים, עם שכיחות הסוג באחוזים (סדר יורד של שכיחות).
// לפי טבלת השכיחות בספר: ע׳ מרצבך וע׳ רביב, הלוח העברי הקבוע, כרמל, ירושלים תשפ"א
const YEAR_TYPE_SAMPLES = [
  [5789, 18.0451, "הכז"], [5788, 13.7153, "זשג"], [5783, 11.7967, "בשה"], [5795, 6.6571, "השג"],
  [5786, 6.2484, "גכה"], [5790, 5.8015, "בחה"], [5784, 5.8015, "זחג"], [5777, 5.71, "בחג"],
  [5782, 5.2632, "גכז"], [5779, 4.7248, "בשז"], [5787, 4.7248, "זשה"], [5781, 4.3298, "זחא"],
  [5768, 3.8692, "החא"], [5785, 3.3125, "השא"]
];

// תאריך עברי -> "dd/mm/yyyy" לועזי
function hdGregText(hd) {
  const dt = new Date((hd.abs() - gregToAbs(1970, 1, 1)) * 86400000);
  const two = n => (n < 10 ? "0" : "") + n;
  return `${two(dt.getUTCDate())}/${two(dt.getUTCMonth() + 1)}/${dt.getUTCFullYear()}`;
}

// באיזה חודש חל התאריך בשנה אחרת (טיפול באדרים):
// נולד באדר-ב — בשנה פשוטה: אדר; נולד באדר של שנה פשוטה — בשנה מעוברת: אדר-ב (adarSheni) או אדר-א.
// נולד באדר-א — תמיד חודש 12 (אדר-א במעוברת, אדר בפשוטה)
function monthInYear(hd, y, adarSheni) {
  const m = hd.getMonth();
  if (m === 13 && !hebLeap(y)) return 12;
  if (m === 12 && !hebLeap(hd.getFullYear()) && hebLeap(y) && adarSheni) return 13;
  return m;
}

// באיזה יום בשבוע יחול התאריך בכל אחד מ־14 סוגי השנים (כמו births_weekdays + analyze_event).
// מחזיר { days: [[יום 0–7, אחוזים, [סוגי שנים]], ...] ממוין מהשכיח, never: [ימים שלא יחול בהם] }. יום 0 = התאריך לא קיים
function birthWeekdayStats(hd, adarSheni) {
  const d = hd.getDate();
  const byDay = [];
  YEAR_TYPE_SAMPLES.forEach(([yy, pct, type]) => {
    const m = monthInYear(hd, yy, adarSheni);
    const day = d > hebDaysInMonth(m, yy) ? 0 : pyWeekday(hdOf(yy, m, d));
    let e = byDay.find(x => x[0] === day);
    if (!e) byDay.push(e = [day, 0, []]);
    e[1] += pct;
    if (!e[2].includes(type)) e[2].push(type);
  });
  const days = byDay.map((e, i) => [e, i]).sort((a, b) => b[0][1] - a[0][1] || a[1] - b[1]).map(x => x[0]);
  return { days, never: [1, 2, 3, 4, 5, 6, 7].filter(x => !byDay.some(e => e[0] === x)) };
}
const pctText = p => (Math.round(p * 10) / 10).toFixed(1) + "%";

// תאריך בר/בת מצווה: אותו תאריך אחרי n שנים (13 / 12), עם החריגים:
// אדרים (כמו ביום ההולדת); ל׳ באדר-א, ל׳ מרחשוון או ל׳ כסלו שאינם קיימים בשנה ההיא — היום שאחריו
function mitsvaDate(hd, n, adarSheni) {
  const y = hd.getFullYear() + n, d = hd.getDate();
  const m = monthInYear(hd, y, adarSheni);
  if (d > hebDaysInMonth(m, y)) return hdOf(y, m, hebDaysInMonth(m, y)).add(1);
  return hdOf(y, m, d);
}

// hd = התאריך העברי (אחרי שקיעה — כבר של היום הבא); greg = { year, month, day } לועזי; afterSunset — האם אחרי השקיעה
function birthdayItems(hd, greg, afterSunset, israel) {
  const I = [];
  const two = n => (n < 10 ? "0" : "") + n;
  const gText = `${two(greg.day)}/${two(greg.month)}/${greg.year}`;
  const parsha = h => parshaName(h, israel) || "אין (שבת של חג)";
  const adarPashut = hd.getMonth() === 12 && !hebLeap(hd.getFullYear());

  I.push({ h: "התאריך" });
  I.push({ t: `${afterSunset ? "ליל: " : ""}${WD_NAMES[pyWeekday(hd)]}, ${hd.renderGematriya()}` });
  I.push({ n: afterSunset ? `(${WD_NAMES[pyWeekday(hd.add(-1))]}, ${gText} — לאחר השקיעה)` : `(${gText})` });
  I.push({ k: "פרשת השבוע", v: parsha(hd) });
  I.push({ k: "שבוע שעבר", v: parsha(hd.add(-7)) });

  const mitsva = (isBar, adarSheni, title) => {
    const n = isBar ? 13 : 12;
    const m = mitsvaDate(hd, n, adarSheni);
    I.push({ h: title || `${isBar ? "בר" : "בת"} מצווה (+${n})` });
    if (m.getDate() !== hd.getDate()) I.push({ n: "התאריך לא קיים בשנה ההיא — חל ביום שאחריו" });
    I.push({ t: `${WD_NAMES[pyWeekday(m)]}, ${m.renderGematriya()}` });
    I.push({ n: `(${hdGregText(m)}) — מתחיל בשקיעה שלפני` });
    I.push({ k: "פרשת השבוע", v: parsha(m) });
    return m;
  };
  const bar = mitsva(true, true), bat = mitsva(false, true);
  if (adarPashut) {
    // שיטה דחויה: בשנה מעוברת — באדר א׳
    if (mitsvaDate(hd, 13, false).abs() !== bar.abs()) mitsva(true, false, "בר מצווה — לשיטה הדחויה (אדר א׳)");
    if (mitsvaDate(hd, 12, false).abs() !== bat.abs()) mitsva(false, false, "בת מצווה — לשיטה הדחויה (אדר א׳)");
  }

  const stats = (adarSheni, title) => {
    const S = birthWeekdayStats(hd, adarSheni);
    I.push({ h: title });
    I.push({ k: "יום", m: "סוגי השנים", v: "שכיחות", hdr: true });
    // שורה לכל יום: היום (מימין), סוגי השנים (באמצע), האחוזים (משמאל)
    S.days.forEach(([day, pct, types]) => I.push({ k: day === 0 ? "לא קיים" : WD_NAMES[day], m: types.join(", "), v: pctText(pct) }));
    if (S.never.length) I.push({ k: "לעולם לא", v: S.never.map(x => WD_NAMES[x]).join(", "), kw: 0.34 });
  };
  stats(true, "יום ההולדת חל ביום");
  if (adarPashut) stats(false, "לשיטה הדחויה (אדר א׳)");
  I.push({ n: "השכיחות לפי:" });
  I.push({ n: "מרצבך ורביב, הלוח העברי הקבוע (תשפ״א)" });
  return I;
}

// ==================================================
// ראיית הירח: ירח ראשון (ערב, אחרי המולד) / ירח אחרון (בוקר, לפני המולד), למולד הבא או הקודם.
// העתקה של get_moon_info מאפליקציית האנדרואיד (Skyfield), על בסיס astronomy-engine:
//   1. "מולד" = ההתקבצות האסטרונומית (אורך מלקה נראה של הירח = של השמש) הבאה / הקודמת (עד 31 יום).
//   2. ירח ראשון: השקיעה הבאה של מרכז השמש ושל מרכז הירח אחרי המולד (גובה 0°, בלי שבירת אור);
//      ירח אחרון: הזריחה הקודמת של השמש ושל הירח לפני המולד.
//   3. שעת הראייה: מהשקיעה (זריחה) של השמש, 0.6 מהשהייה בין השמש לירח.
//   4. בשעה זו: גובה ואזימוט הירח והשמש (טופוצנטרי, בלי שבירה), אחוז התאורה (טופוצנטרי),
//      והקוטר הנראה של הירח -> עובי הסהר = קוטר × תאורה.
//   5. קריטריון הופמן (יודעי בינה ד, תשס"ז, עמ' 54–71): מקדם = הפרש גובה שמש-ירח + 7.37 × √עובי,
//      מנורמל: (מקדם − 12.2) / 5.2. 1 ומעלה = ראייה ודאית בעין; אם פחות — עוברים ליום הבא (או הקודם).
// ==================================================
const MOON_EQ_RADIUS_KM = 1738.1;

// פרשנות ערך הקריטריון (כמו באנדרואיד)
function hoffmanText(f) {
  if (f <= -0.7) return "לא ייראה, אפילו במשקפת";
  if (f < 0) return "במשקפת — אולי";
  if (f < 0.5) return "אולי — בקושי רב";
  if (f < 1) return "כנראה שכן — ייתכן קושי";
  return "כן — כשאין עננים";
}

// כל החישובים. מחזיר { molad: Date, days: [...] } או { molad, error }
function moonSightData(isNew, isNext, now, location) {
  const obs = getObserver(location);
  const DAY = 86400000;
  const mt = SearchMoonPhase(0, now, isNext ? 31 : -31);
  if (!mt) return { molad: null, days: [], error: "לא נמצא מולד" };
  // astronomy-engine מחשב את המופע בלי סטיית האור (aberration), ולכן ההתקבצות שלו יוצאת כ־35 שניות
  // מוקדם מזו של Skyfield/נאס"א (שבהם האורכים "נראים", עם סטיית האור). מתקנים בכמה צעדי ניוטון
  let tMs = mt.date.getTime();
  for (let k = 0; k < 3; k++) {
    const d = new Date(tMs);
    const diff = mod(Ecliptic(GeoVector(Body.Moon, d, true)).elon - Ecliptic(GeoVector(Body.Sun, d, true)).elon + 180, 360) - 180;
    tMs -= diff / 12.19 * DAY; // הירח מתקדם כ־12.19° ביום יחסית לשמש
  }
  const molad = new Date(tMs);
  const dir = isNew ? +1 : -1; // ירח ראשון: קדימה מהמולד; ירח אחרון: אחורה
  const days = [];
  let target = molad.getTime();
  for (let i = 0; i < 10; i++) {
    // ירח ראשון: שקיעה (direction −1) הבאה; ירח אחרון: זריחה (direction +1) הקודמת
    const rsDir = isNew ? -1 : +1;
    const sunT = SearchAltitude(Body.Sun, obs, rsDir, new Date(target), dir * 1, 0);
    const moonT = SearchAltitude(Body.Moon, obs, rsDir, new Date(target), dir * 1.2, 0);
    if (!sunT || !moonT) return { molad, days, error: "אין זריחה או שקיעה במקום זה ביום זה", errorAt: new Date(target) };
    const sunMs = sunT.date.getTime(), moonMs = moonT.date.getTime();
    const vision = new Date(sunMs + dir * Math.abs(moonMs - sunMs) * 0.6);
    const mEq = Equator(Body.Moon, vision, obs, true, true);
    const sEq = Equator(Body.Sun, vision, obs, true, true);
    const mHor = Horizon(vision, obs, mEq.ra, mEq.dec);
    const sHor = Horizon(vision, obs, sEq.ra, sEq.dec);
    // תאורה טופוצנטרית: לפי זווית הפאזה (שמש–ירח–צופה)
    const mVec = vsub(GeoVector(Body.Moon, vision, true), ObserverVector(vision, obs, false));
    const sunFromMoon = vsub(GeoVector(Body.Sun, vision, true), GeoVector(Body.Moon, vision, true));
    const phase = vectorAngle({ x: -mVec.x, y: -mVec.y, z: -mVec.z }, sunFromMoon);
    const illum = 100 * (1 + Math.cos(phase * Math.PI / 180)) / 2;
    const distKm = mEq.dist * KM_PER_AU;
    const diamArcmin = 2 * Math.asin(MOON_EQ_RADIUS_KM / distKm) * 180 / Math.PI * 60;
    const thickness = diamArcmin * illum / 100;
    const heightDiff = Math.abs(mHor.altitude - sHor.altitude);
    const factor = (heightDiff + 7.37 * Math.sqrt(thickness) - 12.2) / 5.2;
    let text = hoffmanText(factor);
    if (isNew && moonMs < sunMs) text = "הירח שוקע לפני השמש — לא ייראה, אפילו במשקפת";
    else if (!isNew && moonMs > sunMs) text = "הירח זורח אחרי השמש — לא ייראה, אפילו במשקפת";
    days.push({ vision, sunMs, moonMs, alt: mHor.altitude, az: mHor.azimuth, factor, text, illum, thickness, heightDiff,
      sheiya: Math.abs(moonMs - sunMs) / 60000 });
    if (factor >= 1 || !factor) break;
    target += dir * (DAY + 60000); // יום ודקה קדימה (ירח ראשון) או אחורה (ירח אחרון), כמו באנדרואיד
  }
  return { molad, days };
}

// תאריך עברי של רגע (לפי היום הלועזי המקומי, בלי מעבר בשקיעה — כמו באנדרואיד)
function hdOfMoment(date, location) {
  const p = getZonedParts(date, location);
  return new HDate(gregToAbs(p.year, p.month, p.day));
}

function moonSightItems(isNew, isNext, now, location) {
  const D = moonSightData(isNew, isNext, now, location);
  const I = [];
  const tm = d => ltr(formatLocalTime(d, location));
  const dateLine = d => {
    const hd = hdOfMoment(d, location);
    return `${WD_NAMES[pyWeekday(hd)]}, ${hd.renderGematriya()}`;
  };
  const gDate = d => ltr(formatGregorianDate(d, location)) + LRM;
  if (!D.molad) return [{ t: D.error }];
  I.push({ h: `המולד ${isNext ? "הבא" : "הקודם"} (התקבצות)` });
  I.push({ t: dateLine(D.molad) });
  I.push({ k: "תאריך ושעה", v: `${gDate(D.molad)} ${tm(D.molad)}`, kw: 0.34 });
  I.push({ h: "הסתברות הראייה" });
  I.push({ t: "לפי קריטריון הופמן" });
  I.push({ n: "יודעי בינה ד (תשס״ז), עמ׳ 54–71" });
  I.push({ n: "ערך 1 ומעלה: ייראה בעין כשאין עננים. בעמודים הבאים — יום אחר יום, עד שהראייה ודאית" });
  // כל יום בעמוד נפרד
  D.days.forEach((d, i) => {
    I.push({ page: true });
    const vh = hdOfMoment(d.vision, location); // בכותרת בלי השנה (כדי שתיכנס בשורה)
    I.push({ h: `${isNew ? "מוצאי " : ""}${WD_NAMES[pyWeekday(vh)]}, ${gematriya(vh.getDate())} ${vh.getMonthName()}` });
    I.push({ k: "שעת הראייה", v: `${gDate(d.vision)} ${tm(d.vision)}`, kw: 0.34 });
    I.push({ k: "קריטריון הופמן", v: ltr(d.factor.toFixed(1)) + LRM, kw: 0.5 });
    I.push({ t: "פרשנות: " + d.text });
    I.push({ k: "גובה הירח", v: ltr(d.alt.toFixed(1) + "°") + LRM });
    I.push({ k: "אזימוט", v: ltr(d.az.toFixed(1) + "°") + LRM });
    I.push({ k: isNew ? "בין השקיעות" : "בין הזריחות", v: `${Math.floor(d.sheiya)} דקות` });
    I.push({ k: isNew ? "שקיעת שמש" : "זריחת שמש", v: tm(new Date(d.sunMs)) });
    I.push({ k: isNew ? "שקיעת ירח" : "זריחת ירח", v: tm(new Date(d.moonMs)) });
    if (i < D.days.length - 1) I.push({ n: `הראייה לא מובטחת — לחצו "הבא" ל${isNew ? "יום שאחריו" : "יום שלפניו"}` });
  });
  if (D.error) {
    I.push({ page: true });
    I.push({ h: "שגיאה" });
    I.push({ t: D.error });
  }
  return I;
}

// קוד הצבע של שורת התאריך העברי: 2=שבת/יום טוב, 3=תענית, 1=חג קל/ראש חודש, 0=רגיל
// (הצבעים עצמם ב־DATE_COLORS)
function dateColorCode(heb, gregIsSaturday, sunAltitude) {
  // ממוצאי שבת (שקיעה) עד שהשמש 6 מעלות תחת האופק עדיין צבע של שבת
  const shabatBeforeMotsaei6 = gregIsSaturday && heb.afterSunset && sunAltitude !== null && sunAltitude > -6;
  if (heb.isShabat || heb.isYomTov || shabatBeforeMotsaei6) return 2;
  if (heb.isTaanit) return 3;
  if (heb.isLite) return 1;
  return 0;
}

// מייצאים את כל השמות: השעון משתמש בחלק, והאתר והבדיקות מול הפייתון — בשאר
export {
  BODY_RADIUS_KM, DAYS, DAY_MS, DAY_PARTS, DAY_PREFIX, DEFAULT_LOCATION, DELTA_T_1850, EU_BASE,
  FIXED, GEM_HUND, GEM_ONES, GEM_TENS, HDate, HEB_EPOCH, HEB_ERROR, HEB_MONTH_NAMES,
  ISRAEL_TZ, L, LOCATIONS, LRM, MOLAD_BAHARAD, MOLAD_ITARON, MOLAD_TABLE_HEAD, MOON_EQ_RADIUS_KM,
  NO_CLOCK, PARSHIOT, TZ_HIST, TZ_HIST_EPOCH, WD_LETTERS, WD_NAMES, WEEK_PARTS, YEAR_TYPE_SAMPLES,
  YEAR_TYPE_TEXT, absToHeb, birthWeekdayStats, birthdayItems, bodyDetailsData, clockOf, coordsText, dateColorCode,
  dhcShort, elapsedCache, fastDayName, festival, fmtDeg, fmtHms, fmtNorthSouth, fmtThousands,
  formatGregorianDate, formatLocalTime, formatUtcOffset, gematriya, gematriyaYear, getCelestialPosition, getHebrewInfo, getObserver,
  getOffsetMinutes, getZonedParts, gregToAbs, hdGregText, hdOf, hdOfMoment, hebDaysInMonth, hebElapsed,
  hebElapsed0, hebLeap, hebMonthsInYear, hebToAbs, hebYearData, hebYearDays, hebYearItems, hebrewCache,
  hebrewDayInfo, hoffmanText, holidayName, isYomTov, lastSunday, lmtOffsetMs, localMidnightUTC, lonZoneOffset,
  ltr, maaserOf, machzorOf, minutesText, mitsvaDate, mod, moladAbsParts, moladMonths,
  moladPartsOf, moladRow, monthInYear, moonSightData, moonSightItems, nthSunday, observerCache, omerDay,
  pad, parshaCache, parshaName, parshaTable, parshaless, partsCivilText, partsToDhc, pctText,
  RS_FIELDS, pyRound, pyWeekday, riseSetAll, riseSetField, searchSun, searchSunBefore, secondsToTimeStr, shiftDate, temporalTime, tkufatNissanVsMolad, tzHistCache,
  tzHistOffset, vectorAngle, vsub
};
