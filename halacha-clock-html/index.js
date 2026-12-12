/*
 * ==================================================================================
 *  שעון ההלכה — פני שעון ל־Zepp OS (Amazfit Bip Max 432×514; Bip 6 / Active 2 Square / GTS 4 390×450)
 *  מפתח: sgbmzm
 * ==================================================================================
 *
 *  מה השעון מציג (מלמעלה למטה):
 *    1. כותרת: סמל סוללה עם אחוזים | "שעון ההלכה".
 *    2. כרטיס מיקום: שם העיר / GPS שמור, וקואורדינטות. לחיצה כפולה — תפריט בחירת מיקום.
 *    3. תאריך עברי (מתחלף בשקיעת הגרא; "ליל:" מהשקיעה עד חצות) בצבע לפי שבת/חג/תענית.
 *       לחיצה כפולה — כלים: "מידע על השנה העברית", "יום הולדת ובר מצווה", וראיית ירח ראשון / אחרון
 *       (למולד הבא / הקודם, לפי קריטריון הופמן) — שורות קצרות בעמודים.
 *    4. שורת פרשה / חג / תענית / עומר.
 *    5. שעות זמניות: מגא (שמאל) וגרא (ימין), עם אורך שעה זמנית בדקות וכפתורי זווית.
 *       לחיצה כפולה על כרטיס — מסך פירוט (הזריחה והשקיעה הקובעות + 12 השעות).
 *    מסכים משניים (בחירת מיקום, פירוט) נסגרים כשמסך השעון כבה, וחוזרים למסך הראשי
 *    (חוץ ממסך ה־GPS, שבו מחכים בלי לגעת עד שנמצא מיקום).
 *    6. ירח / כוכב לכת (שמאל) ושמש (ימין): גובה ואזימוט. לחיצה כפולה — מסך נתונים מלא
 *       (עלייה ישרה, נטייה, זווית שעה, מרחק, קוטר, תאורה, אלונגציה...); בו גם "הגוף הקודם" / "הגוף הבא" (ירח, כוכבי הלכת).
 *    7. ארבעה שעונים קטנים: זמן מהשקיעה, שעון מקומי ממוצע, שעון מקומי אמיתי, UTC.
 *    8. השעה הרגילה, ומשני צידיה התאריך הלועזי ו־UTC/הפרש השעות.
 *    לחיצה כפולה על השעה הגדולה — בחירת תאריך ושעה: "הצג רגע נבחר" מקפיא את כל השעון
 *    לרגע שנבחר, כולל שניות (השעה בכתום, כותרת "זמן ידני (קפוא)"); חזרה לזמן אמיתי בכפתור, או לבד אחרי 10 דקות.
 *    + מסך תמיד דולק (AOD) עם המידע העיקרי בלבד.
 *
 *  החישובים עצמם (לוח עברי, ערים ואזורי זמן, astronomy-engine, שעה זמנית, חגים ופרשות, כלי התאריך)
 *  נמצאים בקובץ halacha_core.js שבאותה תיקייה — המשותף לשעון ולאתר. מקורו ב־cu-core (js_halacha_clock).
 *
 *  מבנה הקובץ (לפי הסדר; מה שמסומן ב־[core] נמצא ב־halacha_core.js):
 *    - קבועי מסך ופינות מעוגלות
 *    - [core] לוח עברי עצמאי (המרת תאריכים וגימטריה) — במקום ספריית hebcal (שהיא ברישיון GPL)
 *    - דיבוג (DEBUG_TIME / DEBUG_LOG, ומסך דיבוג נסתר: 5 לחיצות רצופות על שורת השעונים הקטנים)
 *    כל המסכים המשניים נפתחים בלחיצה כפולה, כדי שנגיעה אחת (כמו הנגיעה שמדליקה את המסך) לא תפתח תפריט.
 *    - [core] רשימת ערים ואזורי זמן (כולל כללי שעון קיץ)
 *    - [core] astronomy-engine: מיקום שמש/ירח/כוכבים, וחיפוש זריחות ושקיעות
 *    - מנוע הזמנים: תור חישובים ברקע + שמירה בזיכרון השעון (LocalStorage)
 *    - [core] שעה זמנית (כמו calculate_temporal_time בפייתון)
 *    - [core] חגים, תעניות, עומר ופרשת השבוע (העתקה של הלוגיקה של pyluach)
 *    - עזרי טקסט (מדידת רוחב והתאמת גופן), צבעים
 *    - GPS ואחסון הגדרות
 *    - מסך תמיד דולק (AOD)
 *    - Page: בניית המסך, עדכון כל שנייה, תפריט מיקום, מסך GPS, מסך פירוט זמנים
 *
 *  עקרונות ביצועים:
 *    - חישובים כבדים (זריחה/שקיעה לכל זווית, חצות) רצים פעם ביום, אחד־אחד ברקע,
 *      ונשמרים בזיכרון — כך שהשעון לא נתקע ולא מחשב שוב אחרי הפעלה מחדש.
 *    - בכל שנייה מעדכנים רק טקסט שבאמת השתנה (ציור מחדש עולה הרבה בשעון).
 *    - כשהשעון לא מוצג — העדכון של כל שנייה נעצר.
 *
 *  כל הגבהים הם גאומטריים (מרכז השמש, בלי שבירת אור), כמו ב־Skyfield בפייתון.
 *  ספריות חיצוניות: astronomy-engine (רישיון MIT).
 * ==================================================================================
 */

import * as hmUI from "@zos/ui";
import { getDeviceInfo } from "@zos/device";
import { LocalStorage } from "@zos/storage";
import * as interaction from "@zos/interaction";
import * as sensor from "@zos/sensor";
import * as zosApp from "@zos/app";
import { Body, MoonPhase, SearchHourAngle } from "astronomy-engine";

// החישובים (לוח עברי, זמנים, אסטרונומיה, כלי התאריך) — בקובץ halacha_core.js, המשותף לשעון ולאתר
import {
  DAYS, DAY_MS, DEFAULT_LOCATION, HDate, ISRAEL_TZ, LOCATIONS, LRM, birthdayItems,
  bodyDetailsData, clockOf, coordsText, dateColorCode, formatGregorianDate, formatLocalTime, formatUtcOffset, gematriyaYear,
  getCelestialPosition, getHebrewInfo, getObserver, getOffsetMinutes, getZonedParts, hebYearItems, hebrewCache, lmtOffsetMs,
  RS_FIELDS, localMidnightUTC, ltr, minutesText, mod, moonSightItems, pad, riseSetField, secondsToTimeStr,
  shiftDate, temporalTime
} from "./halacha_core.js";

// ==================================================
// מסך: גודל, אזורי קצה ופינות מעוגלות
// ==================================================

// רוחב וגובה המסך בפיקסלים (Bip Max: 432×514; Bip 6 / Active 2 Square / GTS 4: 390×450)
const { width: DEVICE_WIDTH, height: DEVICE_HEIGHT } = getDeviceInfo();

// קנה מידה: כל העיצוב תוכנן ל־Bip Max (432×514). בשעון אחר כל המידות מוקטנות לפי
// היחס הקטן מבין הרוחב והגובה — כדי שהכל ייכנס גם לגובה (ב־390×450 היחס לפי הגובה קטן יותר).
// הרוחב של הכרטיסים נקבע לפי DEVICE_WIDTH, כך שהם ממלאים את כל רוחב המסך.
// (במקום px של @zos/utils, שמקטין רק לפי הרוחב ולכן היה חותך את התחתית)
// השם sz ולא px בכוונה: הבנייה של Zepp מחליפה כל קריאה ל־px(מספר) במספר קבוע שחושב מראש לפי designWidth,
// וב־zpm 3.5.0 ה־Bip Max נחשב ברוחב 390 — כך כל הגבהים קטנו פי 390/432.
const DESIGN_W = 432, DESIGN_H = 514;
const SCALE = Math.min(DEVICE_WIDTH / DESIGN_W, DEVICE_HEIGHT / DESIGN_H);
const sz = v => Math.round(v * SCALE);

// אזור "בטוח" בקצה העליון והתחתון של המסך: שם לא שמים כפתורים, כי לחיצה עם תזוזה קלה
// נקלטת כהחלקה של המערכת (מלמעלה/מלמטה) ופותחת את התפריטים של השעון במקום ללחוץ על הכפתור.
// אם עדיין נפתח תפריט מערכת — להגדיל; אם יש יותר מדי מקום ריק — להקטין
const EDGE_SAFE = sz(40);

// רדיוס הפינות המעוגלות של המסך, בפיקסלים אמיתיים (לפי רשימת המכשירים של Zepp):
// Bip Max — 80; מסך 390×450 (Bip 6, Active 2 Square, GTS 4) — 86; מסך 320×380 (Bip 5 Unity) — 69.
// אם עדיין נחתך — להגדיל; אם יש רווח מיותר — להקטין
const SCREEN_CORNER_R =
  DEVICE_WIDTH === 432 ? 80 :
  DEVICE_WIDTH === 390 ? 86 :
  DEVICE_WIDTH === 320 ? 69 :
  Math.round(DEVICE_WIDTH * 0.22);

// כמה צריך להזיז פנימה (מכל צד) רכיב שנמצא בגובה y עד y+h, כדי שלא ייחתך בפינה המעוגלת.
// מחשב לפי מעגל ברדיוס SCREEN_CORNER_R בכל פינה, ובודק את הקצה העליון והתחתון של הרכיב.
// מחזיר 0 לרכיב שנמצא באמצע המסך (רחוק מהפינות)
function cornerInset(y, h) {
  const R = SCREEN_CORNER_R;
  const at = yy => {
    const d = yy < R ? R - yy : yy > DEVICE_HEIGHT - R ? yy - (DEVICE_HEIGHT - R) : 0;
    const dd = Math.min(d, R);
    return dd > 0 ? R - Math.sqrt(R * R - dd * dd) : 0;
  };
  return Math.ceil(Math.max(at(y), at(y + h)));
}

// זיכרון קבוע של השעון (נשמר גם אחרי כיבוי/הפעלה): מיקום נבחר, זוויות, זמני היום וכו׳
const storage = new LocalStorage();

// ==================================================
// דיבוג: הצגת הנתונים לרגע שתבחר במקום לרגע הנוכחי
// null = רגיל (הזמן האמיתי של השעון)
// לדוגמה: "2026-11-20T16:45:00+02:00"  (שעון ישראל בחורף +02:00, בקיץ +03:00, או Z ל־UTC)
// ==================================================
const DEBUG_TIME = null;
const DEBUG_TICK = true; // true = השעון ממשיך לרוץ מהרגע שנבחר, false = הזמן קפוא

// הודעות לקונסול (דיבוג): false בגרסה לחנות, true בזמן פיתוח
// (אפשר גם להדליק/לכבות בזמן ריצה, ממסך הדיבוג הנסתר)
let DEBUG_LOG = false;
const dlog = (...args) => { if (DEBUG_LOG || DEBUG_TIME) console.log(...args); };

// מונים למסך הדיבוג (5 לחיצות רצופות על שורת השעונים הקטנים). זולים: חיבור/השוואה בכל אירוע
const DBG = {
  startMs: Date.now(), widgets: 0, created: 0, deleted: 0,
  updCount: 0, updTotalMs: 0, updMaxMs: 0,
  jobCount: 0, jobTotalMs: 0, jobMaxMs: 0,
  wakes: 0, lastGapMs: 0, pauses: 0, resumes: 0, cacheClears: 0, opens: {}
};
function resetDbgCounters() {
  Object.assign(DBG, { updCount: 0, updTotalMs: 0, updMaxMs: 0, jobCount: 0, jobTotalMs: 0, jobMaxMs: 0,
    wakes: 0, pauses: 0, resumes: 0, cacheClears: 0, opens: {} });
}
// יצירה/מחיקה של רכיבים דרך עטיפה — כדי לספור כמה רכיבים חיים יש (בדיקת דליפות)
function createW(type, props) {
  const w = hmUI.createWidget(type, props);
  DBG.created++; DBG.widgets++;
  return w;
}
function deleteW(w) {
  hmUI.deleteWidget(w);
  DBG.deleted++; DBG.widgets--;
}
// מספר הגרסה — מתעדכן אוטומטית ע״י "node version.js next" (יחד עם app.json); הבנייה בודקת שהם תואמים.
// (Zepp לא מספקים לפני שעון את הגרסה מתוך החבילה, לכן היא כתובה גם כאן)
const APP_VERSION = "2.0.0";
function appVersionText() {
  return APP_VERSION;
}

const DEBUG_START_MS = DEBUG_TIME ? new Date(DEBUG_TIME).getTime() : NaN;
const REAL_START_MS = Date.now();

if (DEBUG_TIME) {
  dlog(isNaN(DEBUG_START_MS)
    ? `[DEBUG] DEBUG_TIME לא תקין: "${DEBUG_TIME}" — מוצג הזמן האמיתי`
    : `[DEBUG] מוצג זמן דיבוג מ־${new Date(DEBUG_START_MS).toISOString()}`);
}

// "עכשיו" של השעון. בדרך כלל הזמן האמיתי; אם DEBUG_TIME מוגדר — הרגע שנבחר
// (ממשיך לרוץ ממנו אם DEBUG_TICK=true). כל הקוד משתמש בזה במקום new Date()
function getNow() {
  if (FROZEN_MS !== null) return new Date(FROZEN_MS);
  return getRealNow();
}

// הזמן האמיתי (או זמן הדיבוג), בלי הקפאה — למסך הכבוי ולכפתור "חזור לעכשיו"
function getRealNow() {
  if (isNaN(DEBUG_START_MS)) return new Date();
  return new Date(DEBUG_START_MS + (DEBUG_TICK ? Date.now() - REAL_START_MS : 0));
}

// הקפאת זמן (מסך "בחירת תאריך ושעה"): כשמוגדר — כל השעון מציג את הנתונים לרגע הזה, בלי להתקדם.
// FROZEN_SET_AT = מתי הוקפא (זמן אמיתי) — לחזרה אוטומטית לזמן אמיתי אחרי FROZEN_KEEP_MS
let FROZEN_MS = null;
let FROZEN_SET_AT = 0;
const FROZEN_KEEP_MS = 10 * 60 * 1000;
const FROZEN_COLOR = 0xff9800;

// צבעים עיקריים (0xRRGGBB)
const GREEN = 0x00ff00, WHITE = 0xffffff, GRAY = 0xaaaaaa, TURQ = 0x40E0D0;
const ZMANIM_STORAGE_KEY = "zmanimDayV2"; // V2 (12/12/2026): נוסף sunriseYesterday, והחיפוש בשרשרת — זמנים שנשמרו בגרסה הקודמת לא נטענים
const WORK_BUDGET_MS = 120; // רק אם אין setTimeout: כמה זמן מותר לחישובים הכבדים בכל שנייה
const WORK_STEP_DELAY_MS = 30; // הפסקה בין חישוב לחישוב, כדי שהשעון יגיב ללחיצות בינתיים

// מצב החישובים של היום הנוכחי.
// sets[deg] = { sunsetYesterday, sunriseToday, sunsetToday, sunriseTomorrow, sunriseYesterday } (ראו riseSetField ב־halacha_core.js)
// ערך undefined = עדיין לא חושב, null = אין אירוע (למשל בקוטב)
// מטמון של "אחוז מהמסלול" של הירח (מחושב פעם ב־10 שניות)
let moonPhaseCache = { t: -Infinity, text: "--" };

// zm = כל נתוני הזמנים של היום הנוכחי:
//   baseKey  מזהה היום (מיקום + תאריך + הפרש UTC); כשמשתנה — מתחילים יום חדש
//   base     גבולות הזמן: חצות אתמול/היום/מחר, וסוף החלון
//   sets     זריחות ושקיעות לכל זווית
//   chatzot  חצות היום (לחישוב שעון מקומי אמיתי)
//   queue    חישובים שעוד לא בוצעו (רצים אחד־אחד ברקע)
let zm = { baseKey: null, base: null, sets: {}, chatzot: undefined, queue: [] };

// טוען מהזיכרון את זמני היום שכבר חושבו (רק אם הם של אותו יום ואותו מיקום)
function loadZmanimFromStorage(baseKey) {
  if (FROZEN_MS !== null) return null; // בזמן מוקפא — לא נוגעים בזמנים השמורים של היום האמיתי
  try {
    const saved = JSON.parse(storage.getItem(ZMANIM_STORAGE_KEY) || "null");
    if (saved && saved.baseKey === baseKey) return saved;
  } catch (e) {}
  return null;
}

// שומר בזיכרון את זמני היום — כדי שאחרי הפעלה מחדש לא יצטרך לחשב שוב
function saveZmanimToStorage() {
  if (FROZEN_MS !== null) return;
  try {
    storage.setItem(ZMANIM_STORAGE_KEY, JSON.stringify({ baseKey: zm.baseKey, sets: zm.sets, chatzot: zm.chatzot }));
  } catch (e) {}
}

// מכין את רשימת החישובים הדרושים (בלי לבצע אותם).
// degs = הזוויות שנבחרו (גרא, מגא). הסדר בתור נקבע מחדש בכל קריאה, כך שזווית שנבחרה
// עכשיו קופצת לראש התור, וחישוב של זווית שכבר לא נבחרה נדחה לסוף.
function prepareZmanim(now, location, degs) {
  const d = getZonedParts(now, location);
  const baseKey = [location.name, d.year, d.month, d.day, getOffsetMinutes(location, now)].join("_");

  if (zm.baseKey !== baseKey) {
    const y = shiftDate(d.year, d.month, d.day, -1);
    const t = shiftDate(d.year, d.month, d.day, 1);
    const todayStart = localMidnightUTC(d.year, d.month, d.day, location);
    const saved = loadZmanimFromStorage(baseKey);
    zm = {
      baseKey,
      base: {
        location,
        yesterdayStart: localMidnightUTC(y.year, y.month, y.day, location),
        todayStart,
        tomorrowStart: localMidnightUTC(t.year, t.month, t.day, location),
        windowEnd: todayStart + 2 * DAY_MS
      },
      sets: saved ? saved.sets : {},
      chatzot: saved ? saved.chatzot : undefined,
      queue: []
    };
  }

  const b = zm.base;
  const observer = getObserver(location);
  const q = zm.queue;

  if (zm.chatzot === undefined && !q.some(j => j.id === "chatzot")) {
    q.push({
      id: "chatzot",
      deg: null,
      run() {
        try {
          zm.chatzot = SearchHourAngle(Body.Sun, observer, 0, new Date(b.todayStart)).time.date.getTime();
        } catch (e) {
          zm.chatzot = null;
        }
      }
    });
  }

  degs.forEach(deg => {
    if (!zm.sets[deg]) zm.sets[deg] = {};
    const s = zm.sets[deg];
    // חיפוש אחד בכל משימה, בשרשרת: כל אירוע מתחיל מהקודם (riseSetField ב־halacha_core.js).
    // משימה שהאירוע שהיא תלויה בו עוד לא חושב — מחשבת אותו קודם (כך הסדר בתור לא משנה)
    RS_FIELDS.forEach(field => {
      const id = deg + ":" + field;
      if (s[field] === undefined && !q.some(j => j.id === id)) {
        q.push({ id, deg, run() { riseSetField(observer, deg, b, s, field); } });
      }
    });
  });

  // סדר עדיפות: הזוויות המוצגות (שתי הראשונות), אחריהן חצות, ואחריהן השאר
  const prio = j => (j.deg === null ? 1.5 : degs.indexOf(j.deg) < 0 ? 99 : degs.indexOf(j.deg));
  q.sort((a, b) => prio(a) - prio(b));
}

// מריץ חישובים מהתור עד שנגמר הזמן המוקצב (לפחות חישוב אחד)
function runZmanimJobs(budgetMs) {
  if (zm.queue.length === 0) return;
  const start = Date.now();
  do {
    zm.queue.shift().run();
  } while (zm.queue.length > 0 && Date.now() - start < budgetMs);

  if (zm.queue.length === 0) {
    saveZmanimToStorage();
    const loc = zm.base.location;
    const f = ms => (ms === null || ms === undefined ? "--" : formatLocalTime(new Date(ms), loc));
    const parts = Object.keys(zm.sets).map(deg => `${deg}°: ${f(zm.sets[deg].sunriseToday)}-${f(zm.sets[deg].sunsetToday)}`);
    dlog(`[Zmanim] ${loc.name} | ${parts.join(" | ")} | חצות ${f(zm.chatzot)}`);
  }
}

// מחזיר את נתוני הזווית רק כשכל האירועים כבר חושבו
function getRiseSet(deg) {
  const s = zm.sets[deg];
  if (!s) return null;
  for (const f of RS_FIELDS) {
    if (s[f] === undefined) return null;
  }
  return s;
}

// קוד צבע כמו bg_color_code בפייתון: 2=שבת/יו"ט, 3=תענית, 1=חג קל/ראש חודש, 0=רגיל
// [צבע רקע, צבע טקסט]. במצב רגיל נשאר העיצוב המקורי של השעון
const DATE_COLORS = {
  0: [0x161616, 0x00ff00],
  1: [0x00bcd4, 0x000000],
  2: [0xffff00, 0x000000],
  3: [0xd3d3d3, 0x000000]
};

// רוחב טקסט בשורה אחת בפיקסלים: מדידה אמיתית עם getTextLayout, ואם אין — הערכה לפי סוג התווים
function textWidth(text, size) {
  try {
    if (typeof hmUI.getTextLayout === "function") {
      const l = hmUI.getTextLayout(text, { text_size: size, text_width: DEVICE_WIDTH * 4, wrapped: 0 });
      if (l && l.width > 0) return l.width;
    }
  } catch (e) {}
  let em = 0;
  for (const ch of text) em += /[0-9]/.test(ch) ? 0.6 : ch === ":" || ch === "/" ? 0.35 : 0.62;
  return Math.ceil(em * size);
}

// הגודל הגדול ביותר (עד maxSize) שבו הטקסט נכנס בשורה אחת ברוחב width.
// משתמש ב־hmUI.getTextLayout שמודד את הרוחב האמיתי בפיקסלים; אם אינו קיים — לא מקטינים
// מחזיר את גודל הגופן הגדול ביותר (בין maxSize ל־minSize) שבו הטקסט נכנס ברוחב width בשורה אחת
function fitTextSize(text, width, maxSize, minSize) {
  if (typeof hmUI.getTextLayout !== "function") return maxSize;
  try {
    for (let size = maxSize; size > minSize; size--) {
      const l = hmUI.getTextLayout(text, { text_size: size, text_width: width * 4, wrapped: 0 });
      if (!l || l.width <= width) return size;
    }
  } catch (e) {
    return maxSize;
  }
  return minSize;
}

// --------------------------------------------------
// הגוף שמוצג בכרטיס השמאלי: הירח או כוכב לכת הנראה בעין
// --------------------------------------------------

const BODIES = [
  { body: Body.Moon, name: "ירח" },
  { body: Body.Mercury, name: "כוכב חמה" },
  { body: Body.Venus, name: "נוגה" },
  { body: Body.Mars, name: "מאדים" },
  { body: Body.Jupiter, name: "צדק" },
  { body: Body.Saturn, name: "שבתאי" }
];

// צבעי כפתורי הזוויות: הנבחר — אפור בינוני עם טקסט שחור; האחר — אפור כהה עם טקסט אפור
function angleBtnColors(selected) {
  return selected
    ? { normal_color: 0xa0a0a0, press_color: 0xc0c0c0, color: 0x000000 }
    : { normal_color: 0x2a2a2a, press_color: 0x555555, color: 0x9a9a9a };
}

// --------------------------------------------------
// אחסון
// --------------------------------------------------

// ---------- מיקום GPS אחרון ----------
const GPS_FIX_KEY = "gpsLastFix";       // { lat, lon, ms } — ms = רגע השמירה (UTC)
const GPS_SELECTED = "__GPS__";         // הערך שנשמר כשהמיקום הנבחר הוא GPS

// טוען את מיקום ה־GPS האחרון שנשמר (או null אם אין)
function loadGpsFix() {
  try {
    const f = JSON.parse(storage.getItem(GPS_FIX_KEY) || "null");
    if (f && typeof f.lat === "number" && typeof f.lon === "number" && typeof f.ms === "number") return f;
  } catch (e) {}
  return null;
}

// שומר מיקום GPS (רק כשהמשתמש לוחץ "שמור עכשיו")
function saveGpsFix(fix) {
  try { storage.setItem(GPS_FIX_KEY, JSON.stringify(fix)); } catch (e) {}
}

// מרחק בקילומטרים בין שתי נקודות על כדור הארץ (נוסחת haversine) — למציאת העיר הקרובה ל־GPS
function distanceKm(lat1, lon1, lat2, lon2) {
  const k = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * k / 2) ** 2 +
    Math.cos(lat1 * k) * Math.cos(lat2 * k) * Math.sin((lon2 - lon1) * k / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// בונה "מיקום" מקריאת GPS שמורה.
// אזור זמן: בתוך ישראל (בקירוב) — שעון ישראל; ליד עיר מחו״ל ברשימה (עד 300 ק״מ) — אזור הזמן שלה;
// אחרת — אזור הזמן של השעון עצמו. בכל מקרה אזור הזמן מסומן במסך כמשוער: "(!)" אחרי ההפרש.
// גובה: תמיד 0 ב־GPS (ומסומן כך בשורת הקואורדינטות).
function gpsLocation(fix) {
  if (!fix) return null;
  let near = null, best = Infinity;
  LOCATIONS.forEach(l => {
    const d = distanceKm(fix.lat, fix.lon, l.lat, l.lon);
    if (d < best) { best = d; near = l; }
  });
  const inIsrael = fix.lat >= 29.4 && fix.lat <= 33.4 && fix.lon >= 34.2 && fix.lon <= 35.95;
  const tz = inIsrael ? ISRAEL_TZ : (near && near.tz !== ISRAEL_TZ && best <= 300 ? near.tz : "device");
  const loc = { name: "GPS", lat: fix.lat, lon: fix.lon, alt: 0, tz, isGps: true, fixMs: fix.ms };
  const p = getZonedParts(new Date(fix.ms), loc);
  // השם כולל את רגע הקריאה, ולכן שונה בכל רענון (וכך גם כל המטמונים מתחדשים).
  // LRM סביב התאריך: כדי שהתאריך והשעה יוצגו בסדר הנכון גם בשעון בעברית
  const when = `${pad(p.day)}/${pad(p.month)}/${String(p.year).slice(2)} ${pad(p.hour)}:${pad(p.minute)}`;
  loc.name = `GPS שמור (${LRM}${when}${LRM})`;
  return loc;
}

// המיקום שנבחר בפעם הקודמת (עיר מהרשימה או GPS שמור); אם אין — ירושלים
function getSavedLocation() {
  try {
    const savedName = storage.getItem("selectedLocationName");
    if (savedName === GPS_SELECTED) {
      const g = gpsLocation(loadGpsFix());
      if (g) return g;
    }
    const found = savedName && LOCATIONS.find(l => l.name === savedName);
    if (found) return found;
  } catch (e) {}
  return DEFAULT_LOCATION;
}

// מספר שנשמר בזיכרון (זווית, גוף שמיימי וכו׳), או ברירת מחדל אם אין / לא תקין
function getSavedNumber(key, defaultValue) {
  try {
    const val = storage.getItem(key);
    if (val !== undefined && val !== null && val !== "") {
      const parsed = Number(val);
      if (!isNaN(parsed)) return parsed;
    }
  } catch (e) {}
  return defaultValue;
}

// --------------------------------------------------
// מסך תמיד דולק (AOD)
// --------------------------------------------------
// במסך הכבוי מוצגים: כותרת (אחוזי סוללה | שעון ההלכה), שם המיקום, התאריך העברי,
// השעה הזמנית לפי גרא (שעות:דקות), השעה (שעות:דקות), התאריך הלועזי ואזור הזמן.
// באפור/לבן על שחור ובאותם מקומות כמו במסך הרגיל. אין שם חישובים אסטרונומיים חדשים —
// רק חשבון על הזריחה והשקיעה שכבר חושבו ונשמרו.
// כדי שהמערכת תפעיל את המסך הזה צריך "lockscreen": 1 ב־app.json.
const AOD_RECTS_KEY = "aodRectsV1";       // מיקומי הרכיבים, נשמרים מהמסך הרגיל לשימוש במסך הכבוי
const AOD_TICK_MS = 20000;
// פער בטיימר של כל שנייה שמעיד שהמסך היה כבוי (הטיימר לא רץ כשהמסך כבוי)
const WAKE_GAP_MS = 4000;
// כמה זמן מסך נתוני שמש/ירח נשאר פתוח גם אחרי כיבוי והדלקה של המסך (אחר כך — חזרה למסך הראשי)
const BODY_DETAILS_KEEP_MS = 10 * 60 * 1000;                // במסך הכבוי בודקים פעם ב־20 שניות אם הדקה התחלפה

// רמת התצוגה "רק במסך הכבוי". אם המערכת לא מכירה — לא יוצרים רכיבי AOD בכלל
function aodShowLevel() {
  try {
    const L = hmUI.show_level;
    if (!L) return undefined;
    return L.ONLY_AOD !== undefined ? L.ONLY_AOD : L.ONAL_AOD;
  } catch (e) {
    return undefined;
  }
}

// האם השעון רץ עכשיו בתוך המסך הכבוי (מופע נפרד של השעון)
function isAodScene() {
  try {
    return typeof zosApp.getScene === "function" && zosApp.SCENE_AOD !== undefined &&
      zosApp.getScene() === zosApp.SCENE_AOD;
  } catch (e) {
    return false;
  }
}

// ==================================================
// מסך השעון (Page)
// ==================================================
// סדר הפעולה:
//   build()          — בונה את כל המסך (או רק את המסך הכבוי, אם השעון רץ בתוכו)
//   updateDisplay()  — נקרא כל שנייה: מחשב ומעדכן רק טקסטים שהשתנו
//   toggleMenu()     — תפריט בחירת מיקום (מסתיר את המסך הראשי)
//   openGpsRefresh() — מסך רענון GPS
//   openZmanimDetails() — מסך פירוט השעות הזמניות
//   onScreenPause/Resume — עצירה/חידוש של העדכון כשהשעון מוסתר/מוצג
Page({
  state: {
    timerId: null,        // הטיימר של כל שנייה
    isMenuOpen: false,    // האם פתוח מסך משני (תפריט מיקום / GPS / פירוט)
    menuWidgets: [],      // הרכיבים של המסך המשני (נמחקים בסגירה)
    w: {},          // ווידג'טים שמתעדכנים / מוסתרים כשהתפריט פתוח
    angleBtns: [],  // { btn, key, value }
    lastText: {},   // הטקסט האחרון שהוצג בכל ווידג'ט
    fit: {},        // שורות עם התאמת גודל גופן
    selectedLocation: getSavedLocation(),
    // ברירות המחדל (בהפעלה הראשונה, לפני שנבחרה זווית): גרא -0.833°, מגא -16°
    selectedGraAngle: getSavedNumber("selectedGraAngle", -0.833),
    selectedMagAngle: getSavedNumber("selectedMagAngle", -16),
    selectedBody: Math.min(Math.max(getSavedNumber("selectedBodyIndex", 0), 0), BODIES.length - 1)
  },

  // צובע מחדש את כפתורי הזוויות (הנבחר בהיר, האחר כהה) אחרי בחירת זווית
  updateButtonStyles() {
    // ב־BUTTON, עדכון דרך prop.MORE עובד רק כשמעבירים גם x, y, w, h,
    // לכן שולחים את כל המאפיינים של הכפתור עם הצבע החדש
    this.state.angleBtns.forEach(({ btn, key, value, props }) => {
      btn.setProperty(hmUI.prop.MORE, Object.assign({}, props, angleBtnColors(this.state[key] === value)));
    });
  },

  // מריץ את החישובים הכבדים אחד-אחד ברקע. בין חישוב לחישוב השעון חופשי לטפל בלחיצות
  scheduleZmanimWork() {
    const s = this.state;
    if (zm.queue.length === 0) return;
    if (typeof setTimeout !== "function") {
      runZmanimJobs(WORK_BUDGET_MS); // גיבוי: אם אין setTimeout — כמו קודם, בתקציב זמן לכל שנייה
      return;
    }
    if (s.workTimer) return;
    s.workTimer = setTimeout(() => {
      s.workTimer = null;
      // כשהתפריט או מסך ה־GPS פתוחים — לא מחשבים, כדי שהלחיצות שם יגיבו מיד
      if (s.isMenuOpen) { this.scheduleZmanimWork(); return; }
      // האם עוד חסר משהו למה שמוצג עכשיו (הזוויות הנבחרות + חצות)?
      const neededNow = () => zm.queue.some(j =>
        j.deg === null || j.deg === s.selectedGraAngle || j.deg === s.selectedMagAngle);
      const wasNeeded = neededNow();
      const jt = Date.now();
      runZmanimJobs(0); // חישוב אחד בלבד
      const jdt = Date.now() - jt;
      DBG.jobCount++; DBG.jobTotalMs += jdt; if (jdt > DBG.jobMaxMs) DBG.jobMaxMs = jdt;
      // ברגע שמה שמוצג מוכן — מציגים מיד, בלי לחכות לשנייה הבאה ובלי לחכות לזוויות האחרות
      if (wasNeeded && !neededNow()) this.updateDisplay(false);
      if (zm.queue.length > 0) this.scheduleZmanimWork();
    }, s.isMenuOpen ? 500 : WORK_STEP_DELAY_MS);
  },

  // העדכון הראשי — נקרא כל שנייה (ובכל שינוי בחירה).
  // מחשב את כל הטקסטים של המסך, ומעדכן רק את אלה שהשתנו מהפעם הקודמת.
  // doWork=false: בלי להפעיל את החישובים הכבדים ברקע (בהצגה הראשונה, כדי שהמסך יעלה מהר)
  updateDisplay(doWork) {
    const now = getNow();
    const loc = this.state.selectedLocation;

    let time, date, zone;
    const frozen = FROZEN_MS !== null;
    try {
      time = formatLocalTime(now, loc);
      date = formatGregorianDate(now, loc);
      zone = formatUtcOffset(now, loc);
    } catch (e) {
      time = "שגיאה באזור זמן";
      date = "--/--/----";
      zone = "UTC?";
    }

    let sun = null, moon = null;
    try {
      sun = getCelestialPosition(Body.Sun, now, loc);
      moon = getCelestialPosition(BODIES[this.state.selectedBody].body, now, loc);
    } catch (e) {
      sun = moon = null;
    }

    // ---------- זמנים ----------
    const s = this.state;
    const nowMs = now.getTime();
    const graDeg = s.selectedGraAngle, magDeg = s.selectedMagAngle;

    // החישובים הכבדים (זריחות/שקיעות/חצות) רצים בחלקים, ורק אחרי שהמסך כבר מוצג
    try {
      // רק הזוויות שנבחרו. זווית אחרת מחושבת רק כשבוחרים בה, ונשמרת עד שינוי שדורש חישוב חדש
      prepareZmanim(now, loc, [graDeg, magDeg]);
      if (doWork !== false) this.scheduleZmanimWork();
    } catch (e) {}

    const b = zm.base;
    const graRS = getRiseSet(graDeg);
    const magRS = getRiseSet(magDeg);
    const clockFor = rs => (rs ? temporalTime(nowMs, rs, b.todayStart, b.tomorrowStart) : null);
    const gra = clockFor(graRS);
    const mag = clockFor(magRS);

    // זמן מהשקיעה האחרונה (לפי שקיעת הגרא שנבחרה)
    const ss = graRS ? graRS.sunsetToday : null;
    const ssY = graRS ? graRS.sunsetYesterday : null;
    // השקיעה האחרונה שכבר הייתה (שקיעת אתמול יכולה ליפול אחרי חצות — אז רגע לפניה אין "שקיעה אחרונה" ידועה)
    const lastSunset = ss && nowMs >= ss ? ss : ssY && nowMs >= ssY ? ssY : null;
    const sinceSunset = lastSunset ? (nowMs - lastSunset) / 1000 : null;

    // שעון מקומי ממוצע, ושעון מקומי אמיתי = ממוצע + משוואת הזמן
    const lmtMs = nowMs + lmtOffsetMs(loc);
    const eotMs = typeof zm.chatzot === "number"
      ? 12 * 3600000 - mod(zm.chatzot + lmtOffsetMs(loc), DAY_MS)
      : null;

    // מיקום הירח במסלולו החודשי — הספרה השלישית משתנה בערך כל 25 שניות, לכן מחושב פעם ב־10 שניות
    const isMoon = s.selectedBody === 0;
    if (isMoon && Math.abs(nowMs - moonPhaseCache.t) >= 10000) {
      let text = "--";
      try {
        // רווח לפני ה־%, ו־LRM לפני המספר ואחרי ה־% — כך ה־% נשאר מימין למספר גם בשעון בעברית
        text = ltr((MoonPhase(now) / 360 * 100).toFixed(3) + " %") + LRM + " מהמסלול";
      } catch (e) {}
      moonPhaseCache = { t: nowMs, text };
    }

    // התאריך העברי מחכה לשקיעת הגרא, כדי לא להציג לרגע תאריך שגוי
    const heb = graRS ? getHebrewInfo(now, loc, ss) : null;
    const alt = p => (p ? ltr(p.altitude.toFixed(3) + "°") : "--");
    const az = p => (p ? `אזימוט: ${p.azimuth.toFixed(2)}°` : "אזימוט: --");

    // שעון מוקפא: השעה הגדולה בכתום (עם שניות, לדיוק), והכותרת "זמן ידני (קפוא)" מוצגת. מתעדכן רק כשהמצב משתנה
    if (this.state.clockFrozen !== frozen) {
      this.state.clockFrozen = frozen;
      const st = this.state;
      if (st.w.v_time && st.timeProps) {
        try { st.w.v_time.setProperty(hmUI.prop.MORE, Object.assign({}, st.timeProps, { text: time, color: frozen ? FROZEN_COLOR : GREEN })); } catch (e) {}
        st.lastText.v_time = time;
      }
      (st.frozenBanner || []).forEach(w => { try { w.setProperty(hmUI.prop.VISIBLE, frozen && !st.isMenuOpen); } catch (e) {} });
    }

    const texts = {
      // עד שהשקיעה של היום חושבה (למשל אחרי מעבר יום או בחירת זמן ידני) — "מחשב..." במקום התאריך הקודם
      v_date: heb ? heb.date : "מחשב תאריך...",
      v_parsha_events: heb ? heb.events : "",
      v_location: loc.name,
      v_coords: coordsText(loc),
      v_time: time,
      v_tz_top: zone.slice(0, 3),
      // LRM לפני: שה־+/- יישאר משמאל למספר. ב־GPS אזור הזמן משוער — "(!)" אחרי ההפרש,
      // ו־LRM גם בסוף כדי שה־(!) יישאר מימין למספר בשעון בעברית
      v_tz_bottom: zone.length > 3 ? ltr(zone.slice(3) + (loc.isGps ? "(!)" + LRM : "")) : "",
      v_greg_dm: date.slice(0, 5),
      v_greg_y: date.slice(6),
      v_moon_altitude: alt(moon),
      v_moon_azimuth: az(moon),
      v_body_title: BODIES[s.selectedBody].name,
      v_moon_percent: isMoon ? moonPhaseCache.text : "", // אחוז מהמסלול החודשי — רק לירח
      v_sun_altitude: alt(sun),
      v_sun_azimuth: az(sun),
      v_mag_title: mag ? "מגא - " + mag.label : "מגא",
      v_gra_title: gra ? "גרא - " + gra.label : "גרא",
      v_mag_val: mag ? mag.clock : "--:--",
      v_gra_val: gra ? gra.clock : "--:--",
      v_mag_min: mag ? minutesText(mag.secTH) : "מחשב...",
      v_gra_min: gra ? minutesText(gra.secTH) : "מחשב...",
      v_time_sunset: graRS ? secondsToTimeStr(sinceSunset) : "--:--",
      v_time_mean_local: clockOf(lmtMs),
      v_time_true_local: eotMs !== null ? clockOf(lmtMs + eotMs) : "--:--:--",
      v_time_utc: clockOf(nowMs)
    };

    // מעדכנים ווידג'ט רק כשהטקסט שלו באמת השתנה — ציור מחדש עולה הרבה בשעון
    const w = s.w, last = s.lastText, fit = s.fit;
    for (const k in texts) {
      const t = texts[k];
      if (t === undefined || !w[k] || last[k] === t) continue;
      last[k] = t;
      const f = fit[k];
      if (f) {
        // שורה עם התאמת גופן: מקטינים רק אם הטקסט לא נכנס, ורק כמה שצריך
        const size = fitTextSize(t, f.props.w, f.max, f.min);
        if (size !== f.size) {
          f.size = size;
          this.restyleText(k);
          continue;
        }
      }
      w[k].setProperty(hmUI.prop.TEXT, t);
    }

    // צבע הרקע והטקסט של התאריך העברי לפי שבת/חג/תענית (כמו באנדרואיד)
    if (s.dateBg) {
      const p = getZonedParts(now, loc);
      const gregIsSaturday = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() === 6;
      const code = heb ? dateColorCode(heb, gregIsSaturday, sun ? sun.altitude : null) : 0;
      if (code !== s.dateBg.code) {
        const [bg, fg] = DATE_COLORS[code];
        s.dateBg.code = code;
        // ב־Zepp, עדכון דרך MORE דורש את כל המאפיינים (כמו בכפתורים)
        w.v_date_bg.setProperty(hmUI.prop.MORE, Object.assign({}, s.dateBg.props, { color: bg }));
        fit.v_date.color = fg;
        this.restyleText("v_date");
      }
    }
  },

  // מצייר מחדש שורת טקסט עם גודל/צבע חדשים (MORE עם כל המאפיינים)
  restyleText(key) {
    const f = this.state.fit[key];
    this.state.w[key].setProperty(hmUI.prop.MORE, Object.assign({}, f.props, {
      text: this.state.lastText[key] !== undefined ? this.state.lastText[key] : f.props.text,
      text_size: f.size,
      color: f.color
    }));
  },

  // בחירת מיקום מהרשימה
  selectLocation(loc) {
    this.state.selectedLocation = loc;
    try { storage.setItem("selectedLocationName", loc.isGps ? GPS_SELECTED : loc.name); } catch (e) {}
    this.toggleMenu(false);
    this.updateDisplay();
  },

  // הסתרה/הצגה של ווידג'טי המסך הראשי. מדלגים על ווידג'ט שלא נוצר בשעון (undefined),
  // ורושמים בקונסול את שמו — כדי שווידג'ט חסר אחד לא יתקע את כל המסך
  setMainVisible(visible) {
    const w = this.state.w;
    Object.keys(w).forEach(k => {
      if (!w[k] || typeof w[k].setProperty !== "function") {
        dlog("[UI] ווידג'ט חסר: " + k);
        return;
      }
      try { w[k].setProperty(hmUI.prop.VISIBLE, visible); } catch (e) { dlog("[UI] " + k + ": " + e); }
    });
    // הבהרת הרקע של לחיצה ראשונה — חוזרת לרגיל כשהמסך הראשי מוסתר
    if (!visible) (this.state.tapHL || []).forEach(reset => { try { reset(); } catch (e) {} });
    // כותרת "זמן ידני (קפוא)" — רק כשהזמן מוקפא והמסך הראשי מוצג
    (this.state.frozenBanner || []).forEach(b => {
      try { b.setProperty(hmUI.prop.VISIBLE, visible && FROZEN_MS !== null); } catch (e) {}
    });
  },

  // פותח (open=true) או סוגר את תפריט בחירת המיקום.
  // התפריט: כותרת עם "חזרה" ו"רענון GPS", רשת ערים בעמודים (קודם/הבא), וכפתור "מיקום GPS שמור".
  // בסגירה (open=false) נסגר כל מסך משני — גם מסך ה־GPS ומסך הפירוט — והמסך הראשי חוזר
  toggleMenu(open) {
    if (open) DBG.opens.menu = (DBG.opens.menu || 0) + 1;
    const s = this.state;
    if (s.isMenuOpen === open) return;
    s.isMenuOpen = open;
    this.setMainVisible(!open);

    if (!open) {
      this.removeMenuWidgets();
      this.scheduleZmanimWork(); // ממשיכים חישובים שנעצרו בזמן שהתפריט היה פתוח
      return;
    }

    const add = w => { s.menuWidgets.push(w); return w; };
    const current = s.selectedLocation;

    add(createW(hmUI.widget.FILL_RECT, {
      x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x050505
    }));

    // ---------- כותרת: כפתור חזרה + המיקום הנוכחי ----------
    const margin = sz(10);
    const headerH = sz(58);   // כפתורים גבוהים יותר — קל יותר לפגוע בהם
    const backW = sz(120);
    // מרחק מהצד לכל שורה: לפחות margin, ויותר ליד הפינות המעוגלות
    const side = (y, h) => Math.max(margin, cornerInset(y, h) + sz(4));

    // "נוכחי" בראש המסך — טקסט בלבד, בתוך האזור העליון שבו אין כפתורים
    const curY = sz(4), curH = EDGE_SAFE - sz(6);
    const curSide = side(curY, curH);
    const curText = "נוכחי: " + current.name;
    add(createW(hmUI.widget.TEXT, {
      text: curText,
      x: curSide, y: curY, w: DEVICE_WIDTH - curSide * 2, h: curH,
      color: GREEN, text_size: fitTextSize(curText, DEVICE_WIDTH - curSide * 2, sz(24), sz(16)),
      align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));

    // כפתורי חזרה ורענון GPS — מתחת לאזור העליון
    const headY = EDGE_SAFE, headBtnH = headerH - sz(6);
    const headRowSide = side(headY, headBtnH);
    add(createW(hmUI.widget.BUTTON, {
      x: headRowSide, y: headY, w: backW, h: headBtnH, radius: sz(8),
      normal_color: 0x333333, press_color: 0x555555,
      text: "חזרה", color: WHITE, text_size: sz(22),
      click_func: () => this.toggleMenu(false)
    }));
    const gpsBtnW = sz(160);
    add(createW(hmUI.widget.BUTTON, {
      x: DEVICE_WIDTH - headRowSide - gpsBtnW, y: headY, w: gpsBtnW, h: headBtnH, radius: sz(8),
      normal_color: 0x0d47a1, press_color: 0x1565c0,
      text: "רענון GPS", color: WHITE, text_size: sz(22),
      click_func: () => this.openGpsRefresh()
    }));

    // ---------- רשימה בעמודים ----------
    // שעון מסך (watchface) לא תומך ב־SCROLL_LIST ולא בגלילה, לכן הרשימה מחולקת לעמודים.
    // כפתורי הערים נוצרים פעם אחת; במעבר עמוד רק מתעדכן הטקסט/הצבע שלהם (מהיר יותר מיצירה מחדש).
    // שורת "GPS שמור" קבועה בתחתית כל העמודים, מעל כפתורי הניווט.
    const cols = 2;
    const gap = sz(6);
    const btnH0 = sz(42); // גובה רצוי לכפתור עיר
    // מלמטה למעלה: כפתור GPS שמור (קבוע), מעליו ניווט בין עמודים, פס מפריד, ומעליהם הערים
    // כפתור GPS: כותרת קטנה (לא לחיצה) ומתחתיה כפתור רגיל בשורה אחת, קצת רחוק מקצה המסך
    const gpsH = sz(60);
    const gpsY = DEVICE_HEIGHT - EDGE_SAFE - gpsH; // מעל האזור התחתון שבו אין כפתורים
    // הכיתוב מתחת לכפתור, בתוך האזור התחתון (טקסט מותר שם — רק כפתורים לא)
    const gpsLabelY = gpsY + gpsH + sz(2);
    const gpsLabelH = Math.min(sz(26), DEVICE_HEIGHT - gpsLabelY - sz(4));
    const navH = sz(52);
    const navY = gpsY - gap - navH;
    const sepY = navY - sz(7);
    const sepSide = side(sepY, 1);
    add(createW(hmUI.widget.FILL_RECT, {
      x: sepSide, y: sepY, w: DEVICE_WIDTH - sepSide * 2, h: sz(1), color: 0x555555
    }));
    // הערים ממלאות את כל הגובה שנשאר: מספר השורות מעוגל, וגובה הכפתור מותאם (לא פחות מ־34)
    const gridY = headY + headBtnH + sz(8);
    const gridBottom = sepY - sz(6);
    const avail = gridBottom - gridY + gap;
    const rows = Math.max(1, Math.round(avail / (btnH0 + gap)));
    const btnH = Math.max(sz(34), Math.floor(avail / rows) - gap);
    const perPage = rows * cols;
    const pages = Math.max(1, Math.ceil(LOCATIONS.length / perPage));
    const curIndex = LOCATIONS.indexOf(current);
    s.menuPage = curIndex >= 0 ? Math.floor(curIndex / perPage) : 0;

    const btnColors = isCur => ({ normal_color: isCur ? 0x004400 : 0x1a1a1a, color: isCur ? GREEN : WHITE });

    // מספר העמוד
    const navBtnW = sz(130);
    const navSide = side(navY, navH);
    const pageText = add(createW(hmUI.widget.TEXT, {
      text: "", x: navSide + navBtnW, y: navY, w: DEVICE_WIDTH - navSide * 2 - navBtnW * 2, h: navH,
      color: GRAY, text_size: sz(22), align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));

    // כפתורי הערים נמחקים ונוצרים מחדש בכל מעבר עמוד (עדכון כפתור קיים דרך MORE
    // בשעון מבטל את הלחיצה שלו, ולכן לא משתמשים בו כאן)
    let pageWidgets = [];
    const renderPage = () => {
      pageWidgets.forEach(w => deleteW(w));
      pageWidgets = [];
      const first = s.menuPage * perPage;
      LOCATIONS.slice(first, first + perPage).forEach((loc, i) => {
        const y = gridY + Math.floor(i / cols) * (btnH + gap);
        const rowSide = side(y, btnH); // שורות ליד הפינות צרות יותר
        const btnW = Math.floor((DEVICE_WIDTH - rowSide * 2 - gap * (cols - 1)) / cols);
        const col = cols - 1 - (i % cols); // בעברית העמודה הראשונה מימין
        const isCur = loc === current;
        pageWidgets.push(createW(hmUI.widget.BUTTON, Object.assign({
          x: rowSide + col * (btnW + gap), y, w: btnW, h: btnH, radius: sz(8),
          press_color: 0x333333, text: loc.name, text_size: sz(24),
          click_func: () => this.selectLocation(loc)
        }, btnColors(isCur))));
      });
      pageText.setProperty(hmUI.prop.TEXT, `${s.menuPage + 1}/${pages}`);
    };
    // כדי שסגירת התפריט תמחק גם את כפתורי העמוד הנוכחי
    s.menuPageWidgets = () => pageWidgets;

    // כפתור GPS שמור — קבוע בתחתית, תמיד כחול. כפתור רגיל עם הטקסט שלו בלבד (בלי טקסט
    // שמונח מעליו), כך שכל השטח מגיב ללחיצה ומאיר כשלוחצים. מתחתיו כיתוב קטן שאינו לחיץ.
    const gpsLoc = gpsLocation(loadGpsFix());
    const labelSide = side(gpsLabelY, gpsLabelH);
    const labelText = gpsLoc ? "בחר מיקום GPS אחרון שנשמר" : "אין מיקום GPS שמור";
    add(createW(hmUI.widget.TEXT, {
      text: labelText, x: labelSide, y: gpsLabelY, w: DEVICE_WIDTH - labelSide * 2, h: gpsLabelH,
      color: 0x90caf9, text_size: fitTextSize(labelText, DEVICE_WIDTH - labelSide * 2, sz(20), sz(15)),
      align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));
    const gpsSide = side(gpsY, gpsH);
    const gpsW = DEVICE_WIDTH - gpsSide * 2;
    const gpsText = gpsLoc ? gpsLoc.name : "לחץ לאיתור מיקום GPS";
    add(createW(hmUI.widget.BUTTON, {
      x: gpsSide, y: gpsY, w: gpsW, h: gpsH, radius: sz(10),
      normal_color: 0x0d47a1, press_color: 0x42a5f5,
      text: gpsText, color: WHITE,
      // הכפתור צר יותר בגלל הפינות המעוגלות — הגופן מוקטן רק אם הטקסט לא נכנס
      text_size: fitTextSize(gpsText, gpsW - sz(16), sz(24), sz(16)),
      // בלי מיקום שמור: לחיצה פותחת ישר את מסך הרענון
      click_func: () => (gpsLoc ? this.selectLocation(gpsLoc) : this.openGpsRefresh())
    }));

    // כפתורי מעבר בין עמודים (מסתובבים: אחרי האחרון חוזרים לראשון)
    const goPage = delta => {
      s.menuPage = (s.menuPage + delta + pages) % pages;
      renderPage();
    };
    add(createW(hmUI.widget.BUTTON, {
      x: DEVICE_WIDTH - navSide - navBtnW, y: navY, w: navBtnW, h: navH, radius: sz(8),
      normal_color: 0x333333, press_color: 0x555555,
      text: "הקודם", color: WHITE, text_size: sz(22),
      click_func: () => goPage(-1)
    }));
    add(createW(hmUI.widget.BUTTON, {
      x: navSide, y: navY, w: navBtnW, h: navH, radius: sz(8),
      normal_color: 0x333333, press_color: 0x555555,
      text: "הבא", color: WHITE, text_size: sz(22),
      click_func: () => goPage(+1)
    }));

    renderPage();
  },

  // ==================================================
  // רענון GPS: מסך לוויינים ודיוק. ברגע שמתקבל מיקום יציב וטוב ה־GPS נכבה, והנתונים שנקלטו
  // נשארים על המסך. המיקום נשמר כ"GPS אחרון" (ממוצע הקריאות) רק בלחיצה על "שמור עכשיו".
  // ==================================================
  openGpsRefresh() {
    DBG.opens.gps = (DBG.opens.gps || 0) + 1;
    const STABLE_FIXES = 5;        // כמה קריאות רצופות נדרשות
    const STABLE_JITTER_M = 10;    // תזוזה מרבית בין הקריאות
    const STABLE_SATS = 8;         // מינימום לוויינים בשימוש

    const s = this.state;
    this.removeMenuWidgets(); // התפריט נעלם; isMenuOpen נשאר true כך שהמסך הראשי מוסתר
    const add = w => { s.menuWidgets.push(w); return w; };

    add(createW(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x050505 }));

    const sideAt = (y, h) => Math.max(sz(10), cornerInset(y, h) + sz(4));

    // כותרת בראש המסך — טקסט בלבד, בתוך האזור העליון שבו אין כפתורים
    const titleSide = sideAt(sz(4), EDGE_SAFE - sz(6));
    add(createW(hmUI.widget.TEXT, {
      text: "רענון GPS", x: titleSide, y: sz(4), w: DEVICE_WIDTH - titleSide * 2, h: EDGE_SAFE - sz(6),
      color: WHITE, text_size: sz(24), align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));

    // כפתור חזרה מתחת לאזור העליון, ולידו ההנחיה
    const headY = EDGE_SAFE, headBtnH = sz(48), backW = sz(110);
    const headSide = sideAt(headY, headBtnH);
    add(createW(hmUI.widget.BUTTON, {
      x: headSide, y: headY, w: backW, h: headBtnH, radius: sz(8),
      normal_color: 0x333333, press_color: 0x555555,
      text: "חזרה", color: WHITE, text_size: sz(22),
      // חזרה לתפריט המיקומים (ה־GPS נכבה בדרך)
      click_func: () => { this.toggleMenu(false); this.toggleMenu(true); }
    }));
    const lines = {};
    const hintProps = {
      text: "", x: headSide + backW + sz(6), y: headY, w: DEVICE_WIDTH - headSide * 2 - backW - sz(6), h: headBtnH,
      color: WHITE, text_size: sz(20), align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    };
    lines.hint = { w: add(createW(hmUI.widget.TEXT, hintProps)), props: hintProps, text: "", color: WHITE };

    // כפתור "שמור עכשיו" — מעל האזור התחתון שבו אין כפתורים
    const btnH = sz(52), btnY = DEVICE_HEIGHT - EDGE_SAFE - btnH, btnSide = sideAt(btnY, btnH);

    // שורות המידע — ממלאות את המקום שבין כפתור החזרה לכפתור השמירה
    const keys = ["status", "quality", "sats", "signal", "lat", "lon", "jitter", "time", "msg"];
    const big = { status: true, quality: true };
    const top = headY + headBtnH + sz(4);
    const lineH = Math.min(sz(36), Math.floor((btnY - sz(4) - top) / keys.length));
    keys.forEach((k, i) => {
      const y = top + i * lineH;
      const side = sideAt(y, lineH);
      const props = {
        text: "", x: side, y, w: DEVICE_WIDTH - side * 2, h: lineH,
        color: big[k] ? GREEN : WHITE, text_size: big[k] ? sz(26) : sz(22),
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      };
      lines[k] = { w: add(createW(hmUI.widget.TEXT, props)), props, text: "", color: props.color };
    });

    const t = {
      lines, geo: null, gnss: null, error: null, startMs: Date.now(), fixMs: null,
      fixes: [], lastStatus: "", timer: null, onChange: null, onGnss: null, done: false, saved: false
    };
    s.gpsTest = t;
    lines.hint.w.setProperty(hmUI.prop.TEXT, "אנא המתן לאיתור מיקום");
    lines.hint.text = "אנא המתן לאיתור מיקום";

    // עדכון שורה רק כשמשהו השתנה; שינוי צבע דרך MORE עם כל המאפיינים (כמו בכפתורים)
    const set = (k, txt, color) => {
      const L = t.lines[k];
      try {
        if (color !== undefined && color !== L.color) {
          L.color = color;
          L.text = txt;
          L.w.setProperty(hmUI.prop.MORE, Object.assign({}, L.props, { text: txt, color }));
        } else if (txt !== L.text) {
          L.text = txt;
          L.w.setProperty(hmUI.prop.TEXT, txt);
        }
      } catch (e) {}
    };

    const meters = (a, b) => {
      const k = Math.PI / 180;
      const x = (b.lon - a.lon) * k * Math.cos(((a.lat + b.lat) / 2) * k);
      const y = (b.lat - a.lat) * k;
      return Math.sqrt(x * x + y * y) * 6371000;
    };
    const average = () => t.fixes.reduce(
      (a, f) => ({ lat: a.lat + f.lat / t.fixes.length, lon: a.lon + f.lon / t.fixes.length }), { lat: 0, lon: 0 });

    // סיום: מכבים את החיישן ואת הרענון, ומשאירים את המסך עם ההודעה האחרונה
    const finish = (msg, color, statusText, statusColor) => {
      t.done = true;
      this.stopGpsSensor(t);
      if (t.timer) { try { clearInterval(t.timer); } catch (e) {} t.timer = null; }
      if (statusText) set("status", statusText, statusColor);
      set("msg", msg, color);
    };

    const save = () => {
      if (t.saved || t.fixes.length === 0) return;
      t.saved = true;
      const avg = average();
      const fix = { lat: avg.lat, lon: avg.lon, ms: Date.now() };
      saveGpsFix(fix);
      dlog(`[GPS] נשמר: ${fix.lat}, ${fix.lon} (ממוצע ${t.fixes.length} קריאות)`);
      // אם GPS הוא המיקום הנבחר — עוברים מיד לקריאה החדשה
      if (s.selectedLocation && s.selectedLocation.isGps) s.selectedLocation = gpsLocation(fix);
      finish(t.geo ? "המיקום נשמר. ה־GPS כובה" : "המיקום נשמר", GREEN, "נשמר: " + gpsLocation(fix).name, GREEN);
      set("hint", "");
    };

    // כפתור "שמור עכשיו" בתחתית
    add(createW(hmUI.widget.BUTTON, {
      x: btnSide, y: btnY, w: DEVICE_WIDTH - btnSide * 2, h: btnH, radius: sz(8),
      normal_color: 0x2a2a2a, press_color: 0x555555,
      text: "שמור עכשיו", color: WHITE, text_size: sz(22),
      click_func: () => {
        if (t.saved) return;
        if (t.fixes.length === 0) set("msg", "אין עדיין מיקום לשמירה", 0xffc107);
        else save();
      }
    }));

    // יצירת החיישן — אחרי שהמסך כבר צויר, כדי שהלחיצה על "רענון GPS" תגיב מיד
    const startSensor = () => {
    if (s.gpsTest !== t) return; // המסך נסגר בינתיים
    try {
      if (!sensor || typeof sensor.Geolocation !== "function") throw new Error("אין Geolocation ב־@zos/sensor");
      t.geo = new sensor.Geolocation();
      t.onChange = () => {
        try {
          const st = t.geo.getStatus();
          if (st === "A") {
            const lat = t.geo.getLatitude(), lon = t.geo.getLongitude();
            if (typeof lat === "number" && typeof lon === "number") {
              if (t.fixMs === null) t.fixMs = Date.now();
              t.fixes.push({ lat, lon });
              if (t.fixes.length > STABLE_FIXES) t.fixes.shift();
            }
          } else {
            t.fixes = []; // איבוד קליטה: מתחילים לספור יציבות מחדש
          }
          t.lastStatus = st;
        } catch (e) {
          t.error = "onChange: " + e;
        }
      };
      t.geo.onChange(t.onChange);
      if (typeof t.geo.onGnssChange === "function") {
        t.onGnss = info => { t.gnss = info; };
        t.geo.onGnssChange(t.onGnss);
      }
      t.geo.start();
      dlog("[GPS] start()");
    } catch (e) {
      t.error = String(e && e.message ? e.message : e);
      dlog("[GPS] שגיאה: " + t.error);
    }
    };
    if (typeof setTimeout === "function") setTimeout(startSensor, 50);
    else startSensor();

    const refresh = () => {
      if (t.done) return;
      const elapsed = Math.round((Date.now() - t.startMs) / 1000);
      const mmss = pad(Math.floor(elapsed / 60)) + ":" + pad(elapsed % 60);

      if (t.error) {
        finish(t.error, 0xff5252, "שגיאה", 0xff5252);
        return;
      }

      const hasFix = t.lastStatus === "A" && t.fixes.length > 0;
      set("status", hasFix ? "יש מיקום GPS" : "מחפש לוויינים...", hasFix ? GREEN : 0xffc107);

      const g = t.gnss;
      const used = g && typeof g.nb_used_satellite === "number" ? g.nb_used_satellite : null;
      const valid = g && typeof g.nb_valid_satellite === "number" ? g.nb_valid_satellite : null;
      const cn = g && typeof g.top4_cn_val === "number" ? g.top4_cn_val : null;
      set("sats", `לוויינים: בשימוש ${used === null ? "?" : used} / נראים ${valid === null ? "?" : valid}`);
      set("signal", `עוצמת אות: ${cn === null ? "?" : cn}${g && g.is_dualband ? "  (דו-תדרי)" : ""}`);

      let jitter = null;
      if (t.fixes.length >= 3) {
        const avg = average();
        jitter = Math.max(...t.fixes.map(f => meters(avg, f)));
      }
      set("jitter", jitter === null ? "תזוזה: --" : `תזוזה בין קריאות: ±${ltr(Math.round(jitter))} מ׳`);

      let q = "--", qc = GRAY;
      if (hasFix) {
        const good = (used === null || used >= STABLE_SATS) && (jitter === null || jitter <= STABLE_JITTER_M);
        const fair = (used === null || used >= 5) && (jitter === null || jitter <= 30);
        if (good) { q = "דיוק: טוב"; qc = GREEN; }
        else if (fair) { q = "דיוק: בינוני"; qc = 0xffc107; }
        else { q = "דיוק: חלש"; qc = 0xff5252; }
      }
      set("quality", q, qc);

      const last = t.fixes[t.fixes.length - 1];
      set("lat", last ? "רוחב: " + ltr(last.lat.toFixed(5)) : "רוחב: --");
      set("lon", last ? "אורך: " + ltr(last.lon.toFixed(5)) : "אורך: --");
      set("time", t.fixMs !== null
        ? `מיקום אחרי ${Math.round((t.fixMs - t.startMs) / 1000)} ש׳  (${mmss})`
        : "זמן חיפוש: " + mmss);

      // מיקום יציב וטוב: מכבים מיד את ה־GPS ומשאירים את הנתונים שנקלטו לשמירה בלחיצה
      const stable = hasFix && t.fixes.length >= STABLE_FIXES && jitter !== null && jitter <= STABLE_JITTER_M &&
        (used === null || used >= STABLE_SATS);
      if (stable) {
        finish("לשמירת המיקום לחץ ״שמור עכשיו״", GREEN, "נמצא מיקום יציב — ה־GPS כובה", GREEN);
        set("hint", "הנתונים נקלטו. ה־GPS כבוי", GRAY);
        dlog("[GPS] מיקום יציב — ה־GPS כובה, ממתין ל״שמור עכשיו״");
        return;
      }
      set("msg", hasFix ? "ממתין לקריאה יציבה..." : "", GRAY);
    };

    refresh();
    t.timer = setInterval(refresh, 1000);
  },

  // ==================================================
  // פירוט גרא/מגא: האירועים שלפיהם נקבעה השעה הזמנית, אורך השעה, וזמני כל 12 השעות
  // ==================================================
  openZmanimDetails(kind) {
    DBG.opens.zmanim = (DBG.opens.zmanim || 0) + 1;
    const s = this.state;
    if (s.isMenuOpen) return;
    const t0 = Date.now();
    const log = msg => dlog(`[Details] ${msg} (${Date.now() - t0} ms)`);
    log("פתיחה " + kind);

    s.isMenuOpen = true;
    this.setMainVisible(false);
    const add = w => { s.menuWidgets.push(w); return w; };
    add(createW(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x050505 }));

    const sideAt = (y, h) => Math.max(sz(10), cornerInset(y, h) + sz(4));

    // כפתור חזרה — נוצר ראשון, כדי שתמיד אפשר יהיה לצאת גם אם משהו בהמשך נכשל
    const headY = EDGE_SAFE, headH = sz(48), backW = sz(110), headSide = sideAt(headY, headH);
    add(createW(hmUI.widget.BUTTON, {
      x: headSide, y: headY, w: backW, h: headH, radius: sz(8),
      normal_color: 0x333333, press_color: 0x555555,
      text: "חזרה", color: WHITE, text_size: sz(22),
      click_func: () => this.toggleMenu(false)
    }));

    // (החזרה למסך הראשי נעשית כשהמסך כבה — ראו onScreenPause)

    // שורת טקסט. fitW = מדידת רוחב והקטנת גופן אם צריך — רק לשורות בודדות, כי המדידה
    // (getTextLayout) איטית בשעון, ומדידה של כל שורה בנפרד עלולה לתקוע את המסך
    const line = (txt, y, h, size, color, x0, w0, fitW) => {
      const sd = sideAt(y, h);
      const x = x0 !== undefined ? x0 : sd;
      const w = w0 !== undefined ? w0 : DEVICE_WIDTH - sd * 2;
      return add(createW(hmUI.widget.TEXT, {
        text: txt, x, y, w, h, color, text_size: fitW ? fitTextSize(txt, w, size, sz(14)) : size,
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      }));
    };

    try {
      const loc = s.selectedLocation;
      const isGra = kind === "gra";
      const deg = isGra ? s.selectedGraAngle : s.selectedMagAngle;
      const name = isGra ? "גרא" : "מגא";
      const names = isGra ? { rise: "זריחה", set: "שקיעה" } : { rise: "עלות השחר", set: "צאת הכוכבים דר״ת" };
      const degText = ltr(deg + "°") + LRM;
      const time = ms => ltr(formatLocalTime(new Date(ms), loc));

      const nowMs = getNow().getTime();
      const rs = getRiseSet(deg);
      const tt = rs && zm.base ? temporalTime(nowMs, rs, zm.base.todayStart, zm.base.tomorrowStart) : null;
      log("נתונים מוכנים");

      // כותרת בראש המסך (טקסט בלבד — האזור העליון בלי כפתורים)
      const title = tt && tt.events ? `שיטה: ${name} ${degText} — ${tt.label}` : `שיטה: ${name} ${degText}`;
      line(title, sz(4), EDGE_SAFE - sz(6), sz(24), WHITE, undefined, undefined, true);

      let y = headY + headH + sz(6);
      const lineH = sz(30);
      if (!tt || !tt.events) {
        line(rs ? "אין נתונים לשעה זמנית כרגע" : "מחשב... נסה שוב בעוד רגע", y, lineH, sz(22), 0xffc107);
      } else {
        // הזריחה והשקיעה שלפיהן נקבעה השעה הזמנית — שם, זווית ויום, ומתחת תאריך ושעה מלאים
        // למשל: "זריחה קובעת (-0.833°, היום)" / "עלות השחר קובע (-16°, היום)". LRM סביב הזווית — שהמינוס והמעלות יישארו במקום
        tt.events.forEach(([type, day, ms]) => {
          line(`${names[type]} ${isGra ? "קובעת" : "קובע"} (${ltr(deg + "°")}${LRM}, ${day})`, y, lineH, sz(22), TURQ, undefined, undefined, true);
          y += lineH;
          line(ltr(formatGregorianDate(new Date(ms), loc) + " " + formatLocalTime(new Date(ms), loc)) + LRM, y, lineH, sz(22), WHITE);
          y += lineH;
        });

        // אורך השעה הזמנית
        line("אורך שעה זמנית בדקות קבועות", y, lineH, sz(20), TURQ);
        y += lineH;
        line(minutesText(tt.secTH), y, lineH, sz(22), WHITE);
        y += lineH + sz(3);

        // קו מפריד קטן
        add(createW(hmUI.widget.FILL_RECT, {
          x: Math.floor(DEVICE_WIDTH * 0.3), y, w: Math.floor(DEVICE_WIDTH * 0.4), h: sz(1), color: 0x555555
        }));
        y += sz(4);
        log("כותרות");

        // חצות לפי astronomy-engine — רק אם כבר חושב (בשביל "מקומי אמיתי"); אין חישוב נוסף בשבילו
        const astroChatzot = typeof zm.chatzot === "number" ? zm.chatzot : null;

        // 12 השעות הזמניות בשתי עמודות: 1–6 מימין, 7–12 משמאל. שעה 6 = חצות.
        // גודל הגופן נמדד פעם אחת לפי השורה הרחבה ביותר, ומשמש לכל 12 השורות
        const hourMs = tt.secTH * 1000;
        const rowsNeeded = astroChatzot !== null ? 7 : 6;
        const rowH = Math.min(sz(34), Math.floor((DEVICE_HEIGHT - EDGE_SAFE - y) / rowsNeeded));
        const sd = sideAt(y, rowH * 6);
        const colW = Math.floor((DEVICE_WIDTH - sd * 2 - sz(6)) / 2);
        const hourSize = fitTextSize("זמנית 12: 00:00:00", colW, sz(22), sz(14));
        for (let k = 1; k <= 12; k++) {
          const row = (k - 1) % 6, rightCol = k <= 6;
          const x = rightCol ? sd + colW + sz(6) : sd;
          const ms = tt.start + k * hourMs;
          const label = k === 6 ? "חצות (6)" : "זמנית " + k;
          line(`${label}: ${time(ms)}`, y + row * rowH, rowH, hourSize, ms <= nowMs ? GRAY : WHITE, x, colW);
        }
        if (astroChatzot !== null) {
          line("חצות היום האסטרונומי: " + time(astroChatzot), y + 6 * rowH, rowH, hourSize, 0xffc107);
        }
        log("שעות");
      }
    } catch (e) {
      // אם משהו נכשל — מציגים את השגיאה (וכפתור החזרה כבר קיים)
      const msg = "שגיאה: " + (e && e.message ? e.message : e);
      dlog("[Details] " + msg + (e && e.stack ? " " + e.stack : ""));
      try { line(msg, headY + headH + sz(10), sz(60), sz(18), 0xff5252); } catch (e2) {}
    }

    log("סיום, " + s.menuWidgets.length + " ווידג'טים");
  },

  // ---------- מסך נתונים של שמש / ירח / כוכב לכת ----------
  // which: "sun" — השמש; "body" — הגוף שנבחר בכרטיס הירח (ירח או כוכב לכת).
  // הנתונים מחושבים מיד אחרי הפתיחה ומתעדכנים פעם ב־2 שניות כל עוד המסך פתוח (ראו startTicking).
  // המסך נסגר כמו שאר המסכים המשניים — ב"חזרה" או כשמסך השעון כבה
  openBodyDetails(which) {
    DBG.opens.body = (DBG.opens.body || 0) + 1;
    const s = this.state;
    if (s.isMenuOpen) return;
    const isSun = which === "sun";
    const info = isSun ? { body: Body.Sun, name: "שמש" } : BODIES[s.selectedBody];
    const isMoon = info.body === Body.Moon;

    s.isMenuOpen = true;
    this.setMainVisible(false);
    const add = w => { s.menuWidgets.push(w); return w; };
    add(createW(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x050505 }));

    const sideAt = (y, h) => Math.max(sz(10), cornerInset(y, h) + sz(4));

    // כפתור חזרה — ראשון, כמו במסך הפירוט של גרא/מגא
    const headY = EDGE_SAFE, headH = sz(48), backW = sz(110), headSide = sideAt(headY, headH);
    add(createW(hmUI.widget.BUTTON, {
      x: headSide, y: headY, w: backW, h: headH, radius: sz(8),
      normal_color: 0x333333, press_color: 0x555555,
      text: "חזרה", color: WHITE, text_size: sz(22),
      click_func: () => this.toggleMenu(false)
    }));

    // החלפת הגוף (לא בשמש): "הגוף הקודם" מימין, "הגוף הבא" משמאלו. המסך נבנה מחדש מיד,
    // והבחירה נשמרת — גם הכרטיס במסך הראשי מציג את הגוף החדש
    if (!isSun) {
      const switchBody = d => {
        s.selectedBody = (s.selectedBody + d + BODIES.length) % BODIES.length;
        try { storage.setItem("selectedBodyIndex", s.selectedBody); } catch (e) {}
        moonPhaseCache = { t: -Infinity, text: "--" }; // חישוב מחדש כשחוזרים לירח
        this.removeMenuWidgets();
        s.isMenuOpen = false;
        this.openBodyDetails("body");
      };
      const gap = sz(6), bw = Math.floor((DEVICE_WIDTH - 2 * headSide - backW - 2 * gap) / 2);
      const bx = DEVICE_WIDTH - headSide - bw;
      const bs = fitTextSize("הגוף הקודם", bw - sz(10), sz(20), sz(14));
      add(createW(hmUI.widget.BUTTON, {
        x: bx, y: headY, w: bw, h: headH, radius: sz(8), normal_color: 0x333333, press_color: 0x555555,
        text: "הגוף הקודם", color: WHITE, text_size: bs, click_func: () => switchBody(-1)
      }));
      add(createW(hmUI.widget.BUTTON, {
        x: bx - gap - bw, y: headY, w: bw, h: headH, radius: sz(8), normal_color: 0x1b4f72, press_color: 0x2874a6,
        text: "הגוף הבא", color: WHITE, text_size: bs, click_func: () => switchBody(1)
      }));
    }

    // כותרת (באזור העליון — טקסט בלבד)
    add(createW(hmUI.widget.TEXT, {
      text: `${info.name} — נתונים`, x: sz(10), y: sz(4), w: DEVICE_WIDTH - sz(20), h: EDGE_SAFE - sz(6),
      color: WHITE, text_size: sz(24), align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));

    // השורות (שם הנתון מימין, הערך משמאל). שורות שלא רלוונטיות לגוף הזה לא מוצגות
    const keys = [
      ["alt", "גובה"], ["az", "אזימוט"], ["ra", "עלייה ישרה"], ["dec", "נטייה"], ["ha", "זווית שעה"],
      ["distKm", "מרחק"], ["distAu", "מרחק (AU)"], ["diam", "קוטר זוויתי"],
      ["illum", "תאורה"], ["mag", "בהירות"],
      ["elong", "אלונגציה"], ["elongEcl", "אלונגציה במלקה"],
      ["eclLon", "אורך במלקה"], ["eclLat", "רוחב במלקה"]
    ].filter(([k]) =>
      !(isMoon && k === "distAu") &&
      !(isSun && (k === "illum" || k === "elong" || k === "elongEcl")));

    const top = headY + headH + sz(6);
    const rowH = Math.min(sz(32), Math.floor((DEVICE_HEIGHT - sz(16) - top) / keys.length)); // רווח בתחתית — פינות מעוגלות
    let size = Math.min(sz(21), rowH - sz(6));
    const values = {};
    // שוליים אחידים לכל השורות — לפי השורה שהכי קרובה לפינה המעוגלת, כך שהכל מיושר
    let sd = sz(24);
    keys.forEach((_, i) => { sd = Math.max(sd, cornerInset(top + i * rowH, rowH) + sz(14)); });
    // גודל גופן אחד לכל השורות: הגדול ביותר שבו נכנסים התווית הארוכה והערך הארוך (שתי מדידות בלבד)
    {
      const w = DEVICE_WIDTH - 2 * sd, labelW = Math.floor(w * 0.48), valueW = w - labelW - sz(6);
      size = Math.min(fitTextSize("אלונגציה במלקה", labelW, size, sz(15)),
                      fitTextSize("‎-10h 10m 10.34s‎", valueW, size, sz(15)));
    }
    keys.forEach(([k, label], i) => {
      const y = top + i * rowH;
      const w = DEVICE_WIDTH - 2 * sd, labelW = Math.floor(w * 0.48);
      add(createW(hmUI.widget.TEXT, {
        text: label, x: sd + w - labelW, y, w: labelW, h: rowH, color: TURQ, text_size: size,
        align_h: hmUI.align.RIGHT, align_v: hmUI.align.CENTER_V
      }));
      values[k] = {
        w: add(createW(hmUI.widget.TEXT, {
          text: "--", x: sd, y, w: w - labelW - sz(6), h: rowH, color: WHITE, text_size: size,
          align_h: hmUI.align.LEFT, align_v: hmUI.align.CENTER_V
        })),
        text: "--"
      };
    });

    // חישוב ועדכון הערכים (רק טקסט שהשתנה מצויר מחדש)
    const refresh = () => {
      let d = null;
      try { d = bodyDetailsData(info.body, getNow(), s.selectedLocation); } catch (e) { dlog("[Body] " + e); }
      for (const [k] of keys) {
        const v = values[k], txt = d && d[k] !== undefined ? d[k] : "--";
        if (v.text === txt) continue;
        v.text = txt;
        try { v.w.setProperty(hmUI.prop.TEXT, txt); } catch (e) {}
      }
    };
    // המסך מוצג מיד (עם "--"), והחישוב הראשון רץ רגע אחרי — כדי שהפתיחה לא תחכה לחישובים
    s.bodyDetails = { refresh, last: Date.now(), opened: Date.now() };
    const mine = s.bodyDetails;
    setTimeout(() => { if (s.bodyDetails === mine) refresh(); }, 30);
  },

  // ---------- כלים לתאריך העברי (לחיצה על התאריך העברי) ----------
  // מסך בחירה: "מידע על השנה העברית" / "יום הולדת ובר מצווה", ו־4 כפתורי ראיית הירח
  // (ירח ראשון / אחרון × מולד הבא / קודם). שניהם לפי התאריך שמוצג בשעון
  // (הזמן הנוכחי, או הזמן הידני כשהזמן קפוא; אחרי השקיעה — התאריך של הלילה)
  openHebTools() {
    const s = this.state;
    if (s.isMenuOpen) return;
    const heb = hebrewCache.value;
    if (!heb || !heb.hd) return; // התאריך עוד מחושב
    DBG.opens.hebTools = (DBG.opens.hebTools || 0) + 1;
    const hd = heb.hd, greg = heb.greg, afterSunset = heb.afterSunset;
    const israel = s.selectedLocation.tz === ISRAEL_TZ;

    s.isMenuOpen = true;
    this.setMainVisible(false);
    const add = w => { s.menuWidgets.push(w); return w; };
    add(createW(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x050505 }));
    const sideAt = (y, h) => Math.max(sz(12), cornerInset(y, h) + sz(6));
    const btn = (txt, y, h, onClick, colors) => {
      const sd = sideAt(y, h);
      return add(createW(hmUI.widget.BUTTON, Object.assign({
        x: sd, y, w: DEVICE_WIDTH - 2 * sd, h, radius: sz(10), normal_color: 0x333333, press_color: 0x555555,
        text: txt, color: WHITE, text_size: sz(24), click_func: onClick
      }, colors || {})));
    };

    add(createW(hmUI.widget.TEXT, {
      text: "לוח עברי וירח", x: sz(10), y: sz(4), w: DEVICE_WIDTH - sz(20), h: EDGE_SAFE - sz(6),
      color: WHITE, text_size: sz(24), align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));
    const headY = EDGE_SAFE, headH = sz(48), headSide = sideAt(headY, headH);
    add(createW(hmUI.widget.BUTTON, {
      x: headSide, y: headY, w: sz(110), h: headH, radius: sz(8), normal_color: 0x333333, press_color: 0x555555,
      text: "חזרה", color: WHITE, text_size: sz(22), click_func: () => this.toggleMenu(false)
    }));

    // התאריך שלפיו מחושב
    let y = headY + headH + sz(14);
    const dSide = sideAt(y, sz(36));
    add(createW(hmUI.widget.TEXT, {
      text: heb.date, x: dSide, y, w: DEVICE_WIDTH - 2 * dSide, h: sz(36),
      color: FROZEN_MS !== null ? FROZEN_COLOR : GREEN,
      text_size: fitTextSize(heb.date, DEVICE_WIDTH - 2 * dSide, sz(26), sz(16)),
      align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));
    y += sz(36) + sz(10);

    const bh = sz(62), gap = sz(10);
    btn("מידע על השנה " + gematriyaYear(hd.getFullYear()), y, bh, () => {
      this.openTextScreen("מידע על השנה העברית", () => hebYearItems(hd.getFullYear()));
    }, { normal_color: 0x0d4a52, press_color: 0x16707a });
    y += bh + gap;
    btn("יום הולדת ובר מצווה", y, bh, () => {
      this.openTextScreen("יום הולדת ובר מצווה", () => birthdayItems(hd, greg, afterSunset, israel));
    }, { normal_color: 0x3b2a5a, press_color: 0x5a4185 });
    y += bh + gap + sz(4);

    // ראיית הירח: שתי שורות (ירח ראשון / ירח אחרון), בכל שורה "מולד קודם" ו"מולד הבא".
    // החישוב לפי הרגע שמוצג בשעון (עכשיו, או הזמן הידני) ולפי המיקום הנבחר
    const loc = s.selectedLocation;
    const moonRow = (label, isNew) => {
      const lh = sz(26), rh = sz(54), sd = sideAt(y, lh + rh);
      add(createW(hmUI.widget.TEXT, {
        text: label, x: sd, y, w: DEVICE_WIDTH - 2 * sd, h: lh, color: 0xffc107, text_size: sz(20),
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      }));
      y += lh;
      const half = Math.floor((DEVICE_WIDTH - 2 * sd - sz(8)) / 2);
      const open = isNext => this.openTextScreen(
        `${isNew ? "ירח ראשון" : "ירח אחרון"} — מולד ${isNext ? "הבא" : "קודם"}`,
        () => moonSightItems(isNew, isNext, getNow(), loc));
      // מימין לשמאל: "מולד קודם" מימין, "מולד הבא" משמאל
      add(createW(hmUI.widget.BUTTON, {
        x: sd + half + sz(8), y, w: half, h: rh, radius: sz(10), normal_color: 0x333333, press_color: 0x555555,
        text: "מולד קודם", color: WHITE, text_size: sz(22), click_func: () => open(false)
      }));
      add(createW(hmUI.widget.BUTTON, {
        x: sd, y, w: half, h: rh, radius: sz(10), normal_color: 0x1b4f72, press_color: 0x2874a6,
        text: "מולד הבא", color: WHITE, text_size: sz(22), click_func: () => open(true)
      }));
      y += rh + sz(6);
    };
    moonRow("ירח ראשון (ערב, אחרי המולד)", true);
    moonRow("ירח אחרון (בוקר, לפני המולד)", false);
  },


  // מסך תוצאות של הכלים, מותאם לשעון: כותרות קטנות, שורות "שם — ערך" בשתי עמודות, והערות קטנות.
  // makeItems = פונקציה שמחזירה פריטים ({ h } / { k, v, kw } / { t } / { n }) — מחושבת רק כאן.
  // הפריטים מחולקים לעמודים לפי הגובה, ו"הקודם"/"הבא" למעלה מחליפים עמוד
  // (גלילה באצבע לא עובדת בפני שעון — ההחלקה שייכת למערכת).
  // בכל החלפת עמוד נמחקים רכיבי העמוד הקודם ונוצרים רק של העמוד הנוכחי
  openTextScreen(title, makeItems) {
    const s = this.state;
    // מוחקים את המסך הקודם (מסך הבחירה) בלי לחזור למסך הראשי
    this.removeMenuWidgets();
    s.isMenuOpen = true;
    this.setMainVisible(false);
    DBG.opens.text = (DBG.opens.text || 0) + 1;
    const add = w => { s.menuWidgets.push(w); return w; };
    add(createW(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x050505 }));
    const sideAt = (y, h) => Math.max(sz(12), cornerInset(y, h) + sz(6));

    // כותרת וכפתורים: חזרה משמאל; "הבא" ו"הקודם" מימין; מספר העמוד ביניהם
    add(createW(hmUI.widget.TEXT, {
      text: title, x: sz(10), y: sz(4), w: DEVICE_WIDTH - sz(20), h: EDGE_SAFE - sz(6),
      color: WHITE, text_size: sz(24), align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));
    const headY = EDGE_SAFE, headH = sz(48), headSide = sideAt(headY, headH);
    const backW = sz(96), arrowW = sz(78);
    add(createW(hmUI.widget.BUTTON, {
      x: headSide, y: headY, w: backW, h: headH, radius: sz(8), normal_color: 0x333333, press_color: 0x555555,
      text: "חזרה", color: WHITE, text_size: sz(22), click_func: () => this.toggleMenu(false)
    }));
    const pageLabel = add(createW(hmUI.widget.TEXT, {
      text: "", x: headSide + backW + sz(2), y: headY, w: DEVICE_WIDTH - 2 * headSide - backW - 2 * arrowW - sz(10), h: headH,
      color: GRAY, text_size: sz(20), align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));

    // אזור התוכן ושוליים אחידים (לפי הפינות המעוגלות)
    // (התחתית נעצרת לפני עיקר העיגול של הפינות, כדי שהשורות יהיו רחבות)
    const top = headY + headH + sz(6), bottom = DEVICE_HEIGHT - sz(34), areaH = bottom - top;
    let sd = sz(12);
    for (let yy = top; yy < bottom; yy += sz(10)) sd = Math.max(sd, cornerInset(yy, sz(10)) + sz(6));
    const areaW = DEVICE_WIDTH - 2 * sd;

    const SIZE = sz(20), NOTE = sz(17);
    const rowH = sz(29), headRowH = sz(31), noteLineH = sz(22), textLineH = sz(27);

    // "מחשב..." מוצג מיד, והחישוב רץ רגע אחרי (חישובי הירח לוקחים זמן בשעון)
    const wait = add(createW(hmUI.widget.TEXT, {
      text: "מחשב...", x: sd, y: top, w: areaW, h: sz(60), color: GRAY, text_size: sz(24),
      align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));
    const mine = s.textScreen = { opened: Date.now() };
    const finish = () => {
      if (s.textScreen !== mine) return; // המסך כבר נסגר
      try { wait.setProperty(hmUI.prop.TEXT, ""); } catch (e) {}
      let items;
      try { items = makeItems(); } catch (e) { items = [{ t: "שגיאה בחישוב: " + (e && e.message ? e.message : e) }]; }

      // הערכת מספר השורות של טקסט שגולש (רוחב תו ממוצע — מדידה אחת; הערכה זהירה)
      let avgW = 0.56;
      try {
        if (typeof hmUI.getTextLayout === "function") {
          const sample = "השנה המבוקשת היא שנה מעוברת שלמה (כלומר: בת 385 ימים)";
          const l = hmUI.getTextLayout(sample, { text_size: 100, text_width: 100 * 80, wrapped: 0 });
          if (l && l.width > 0) avgW = l.width / sample.length / 100;
        }
      } catch (e) {}
      const lineCount = (txt, size) => {
        let n = 1, cur = 0;
        const cw = avgW * size * 1.12;
        txt.split(" ").forEach(word => {
          const w = word.length * cw;
          if (cur > 0 && cur + cw + w > areaW) { n++; cur = w; } else cur += (cur > 0 ? cw : 0) + w;
          while (cur > areaW) { n++; cur -= areaW; }
        });
        return n;
      };
      const itemH = it => it.page ? 0
        : it.h !== undefined ? headRowH
        : it.k !== undefined || it.cols ? rowH
        : it.n !== undefined ? lineCount(it.n, NOTE) * noteLineH + sz(2)
        : lineCount(it.t, SIZE) * textLineH;

      // חלוקה לעמודים. כותרת לא נשארת לבד בתחתית עמוד
      const pages = [];
      let cur = [], used = 0;
      items.forEach((it, i) => {
        if (it.page) { if (cur.length) { pages.push(cur); cur = []; used = 0; } return; } // עמוד חדש
        const h = itemH(it);
        const next = items[i + 1];
        const need = it.h !== undefined && next ? h + itemH(next) : h;
        if (cur.length && used + need > areaH) { pages.push(cur); cur = []; used = 0; }
        cur.push([it, h]); used += h;
      });
      if (cur.length) pages.push(cur);
      if (!pages.length) pages.push([]);

      // ציור עמוד
      let pageWidgets = [];
      s.menuPageWidgets = () => { const w = pageWidgets; pageWidgets = []; return w; };
      const mk = props => { const w = createW(hmUI.widget.TEXT, props); pageWidgets.push(w); return w; };
      const wrapStyle = hmUI.text_style ? { text_style: hmUI.text_style.WRAP } : {};
      let page = 0;
      const show = () => {
        pageWidgets.forEach(w => deleteW(w));
        pageWidgets = [];
        let y = top;
        pages[page].forEach(([it, h]) => {
          if (it.h !== undefined) {
            mk({ text: it.h, x: sd, y, w: areaW, h, color: 0xffc107, text_size: SIZE,
              align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V });
          } else if (it.cols) {
            // שורת טבלה (מימין לשמאל): שם | יום | שעה | חלקים. hdr = שורת כותרות
            const fr = [0.34, 0.26, 0.16, 0.24];
            let xr = sd + areaW;
            it.cols.forEach((c, ci) => {
              const cw = Math.floor(areaW * fr[ci]);
              xr -= cw;
              mk({ text: c, x: xr, y, w: cw, h, text_size: it.hdr ? NOTE : SIZE,
                color: it.hdr ? 0xffc107 : ci === 0 ? TURQ : WHITE,
                align_h: ci === 0 ? hmUI.align.RIGHT : hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V });
            });
          } else if (it.k !== undefined && it.m !== undefined) {
            // שלוש עמודות: שם | אמצע (אפור, קטן) | ערך. hdr = שורת כותרות (מקרא)
            const kw = Math.floor(areaW * 0.22), vw = sz(66);
            const hc = it.hdr ? 0xffc107 : null;
            mk({ text: it.k, x: sd + areaW - kw, y, w: kw, h, color: hc || TURQ, text_size: it.hdr ? NOTE : SIZE,
              align_h: hmUI.align.RIGHT, align_v: hmUI.align.CENTER_V });
            mk({ text: it.m, x: sd + vw + sz(4), y, w: areaW - kw - vw - sz(8), h, color: hc || GRAY, text_size: NOTE,
              align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V });
            mk({ text: it.v, x: sd, y, w: vw, h, color: hc || WHITE, text_size: it.hdr ? NOTE : SIZE,
              align_h: hmUI.align.LEFT, align_v: hmUI.align.CENTER_V });
          } else if (it.k !== undefined) {
            const kw = Math.floor(areaW * (it.kw || 0.42));
            mk({ text: it.k, x: sd + areaW - kw, y, w: kw, h, color: TURQ, text_size: SIZE,
              align_h: hmUI.align.RIGHT, align_v: hmUI.align.CENTER_V });
            mk({ text: it.v, x: sd, y, w: areaW - kw - sz(8), h, color: WHITE, text_size: SIZE,
              align_h: hmUI.align.LEFT, align_v: hmUI.align.CENTER_V });
          } else if (it.n !== undefined) {
            mk(Object.assign({ text: it.n, x: sd, y, w: areaW, h, color: GRAY, text_size: NOTE,
              align_h: hmUI.align.CENTER_H, align_v: hmUI.align.TOP }, wrapStyle));
          } else {
            mk(Object.assign({ text: it.t, x: sd, y, w: areaW, h, color: WHITE, text_size: SIZE,
              align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V }, wrapStyle));
          }
          y += h;
        });
        pageLabel.setProperty(hmUI.prop.TEXT, `${page + 1}/${pages.length}`);
      };
      const go = d => {
        const np = Math.max(0, Math.min(pages.length - 1, page + d));
        if (np === page) return;
        page = np;
        show();
      };
      const arrowX = DEVICE_WIDTH - headSide - arrowW;
      add(createW(hmUI.widget.BUTTON, {
        x: arrowX, y: headY, w: arrowW, h: headH, radius: sz(8), normal_color: 0x333333, press_color: 0x555555,
        text: "הקודם", color: WHITE, text_size: sz(20), click_func: () => go(-1)
      }));
      add(createW(hmUI.widget.BUTTON, {
        x: arrowX - arrowW - sz(4), y: headY, w: arrowW, h: headH, radius: sz(8), normal_color: 0x1b4f72, press_color: 0x2874a6,
        text: "הבא", color: WHITE, text_size: sz(20), click_func: () => go(1)
      }));
      show();
    };
    setTimeout(finish, 30);
  },

  // ---------- הקפאת זמן: בחירת תאריך ושעה ----------
  // מסך עם − / + ליום, חודש, שנה, שעה, דקה ושנייה, ותצוגה של התאריך העברי.
  // "הצג רגע נבחר" — כל השעון מציג את הנתונים לרגע שנבחר, בלי להתקדם (FROZEN_MS).
  // "הצג זמן אמיתי" — חזרה לשעה הנוכחית. "חזור לעכשיו" — מחזיר את השדות לרגע הנוכחי (בלי להקפיא).
  openTimeTravel() {
    DBG.opens.time = (DBG.opens.time || 0) + 1;
    const s = this.state;
    if (s.isMenuOpen) return;
    const loc = s.selectedLocation;
    s.isMenuOpen = true;
    this.setMainVisible(false);
    const add = w => { s.menuWidgets.push(w); return w; };
    add(createW(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x050505 }));
    const sideAt = (y, h) => Math.max(sz(10), cornerInset(y, h) + sz(6));
    const btn = (txt, x, y, w, h, onClick, colors) => add(createW(hmUI.widget.BUTTON, Object.assign({
      x, y, w, h, radius: sz(8), normal_color: 0x333333, press_color: 0x555555,
      text: txt, color: WHITE, text_size: sz(24), click_func: onClick
    }, colors || {})));
    const label = (txt, x, y, w, h, size, color) => add(createW(hmUI.widget.TEXT, {
      text: txt, x, y, w, h, color, text_size: size,
      align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));

    // השעה "על הקיר" במיקום הנבחר, שמורה כ־UTC כדי לחשב בקלות (+יום, +שעה...)
    const toWall = date => {
      const p = getZonedParts(date, loc);
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    };
    let wall = toWall(getNow());
    let minuteStep = 1, secondStep = 1;

    // כותרת
    label(FROZEN_MS !== null ? "זמן ידני (קפוא) — בחר רגע" : "בחירת תאריך ושעה", sz(10), sz(4), DEVICE_WIDTH - sz(20), EDGE_SAFE - sz(6), sz(22), WHITE);

    // חזרה (שמאל) ו"חזור לעכשיו" (ימין)
    const headY = EDGE_SAFE, headH = sz(46), headW = sz(120), headSide = sideAt(headY, headH);
    btn("חזרה", headSide, headY, headW, headH, () => this.toggleMenu(false));
    const nowW = sz(170);
    btn("חזור לעכשיו", DEVICE_WIDTH - headSide - nowW, headY, nowW, headH, () => { wall = toWall(getRealNow()); render(); },
      { text_size: fitTextSize("חזור לעכשיו", nowW - sz(12), sz(24), sz(16)) });

    // שש שורות (הגובה מחושב כך שהכל ייכנס מעל הכפתורים שבתחתית)
    const rows = [
      ["day", "יום"], ["month", "חודש"], ["year", "שנה"], ["hour", "שעה"], ["minute", "דקה"], ["second", "שנייה"]
    ];
    const botH = sz(50), botY = DEVICE_HEIGHT - EDGE_SAFE - botH, hebH = sz(32);
    const top = headY + headH + sz(6);
    const rowH = Math.min(sz(54), Math.floor((botY - sz(4) - hebH - top) / rows.length));
    const bW = sz(76), bH = rowH - sz(6);
    const values = {};
    const change = (key, dir) => {
      const d = new Date(wall);
      if (key === "day") wall += dir * DAY_MS;
      else if (key === "hour") wall += dir * 3600000;
      else if (key === "minute") wall += dir * minuteStep * 60000;
      else if (key === "second") wall += dir * secondStep * 1000;
      else {
        // חודש / שנה: היום בחודש נשמר, ואם אין יום כזה בחודש החדש — היום האחרון בו
        let y = d.getUTCFullYear(), m = d.getUTCMonth() + (key === "month" ? dir : 0);
        if (key === "year") y += dir;
        y += Math.floor(m / 12); m = mod(m, 12);
        const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
        wall = Date.UTC(y, m, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
      }
      // טווח הבחירה (גם בשביל דיוק החישובים האסטרונומיים): 1850–2150
      wall = Math.max(Date.UTC(1850, 0, 1), Math.min(Date.UTC(2150, 11, 31, 23, 59, 59), wall));
      render();
    };
    // כל שורה (מימין לשמאל): שם  [רווח]  +  ערך  −  [רווח]
    const nameW = sz(78), gapW = sz(14), valW = sz(92);
    rows.forEach(([key, name], i) => {
      const y = top + i * rowH, sd = sideAt(y, rowH), by = y + Math.floor((rowH - bH) / 2);
      const groupW = nameW + gapW + bW + valW + bW;
      const right = DEVICE_WIDTH - Math.max(sd, Math.floor((DEVICE_WIDTH - groupW) / 2));
      const fs = Math.min(sz(26), rowH - sz(8));
      label(name, right - nameW, y, nameW, rowH, Math.min(sz(24), rowH - sz(8)), TURQ);
      const plusX = right - nameW - gapW - bW;
      btn("+", plusX, by, bW, bH, () => change(key, 1), { text_size: sz(32) });
      values[key] = label("", plusX - valW, y, valW, rowH, fs, GREEN);
      btn("−", plusX - valW - bW, by, bW, bH, () => change(key, -1), { text_size: sz(32) });
    });
    // לחיצה על שורת הדקות / השניות מחליפה צעד: 1 / 10
    try {
      values.minute.addEventListener(hmUI.event.CLICK_UP, () => { minuteStep = minuteStep === 1 ? 10 : 1; render(); });
      values.second.addEventListener(hmUI.event.CLICK_UP, () => { secondStep = secondStep === 1 ? 10 : 1; render(); });
    } catch (e) {}

    // התאריך העברי של היום שנבחר (לפי התאריך האזרחי; אחרי השקיעה השעון עצמו יציג "ליל:")
    const hebY = top + rows.length * rowH;
    const heb = label("", sz(10), hebY, DEVICE_WIDTH - sz(20), hebH, sz(22), TURQ);

    // למטה תמיד שני כפתורים באותו רוחב: "הצג זמן אמיתי" (ירוק) משמאל, "הצג רגע נבחר" (כתום) מימין
    const botSide = sideAt(botY, botH);
    const apply = () => {
      // השעה "על הקיר" -> UTC, לפי ההפרש באותו רגע עצמו (נכון גם ביום של מעבר לשעון קיץ/חורף)
      const guess = wall - getOffsetMinutes(loc, new Date(wall)) * 60000;
      const ms = wall - getOffsetMinutes(loc, new Date(guess)) * 60000;
      this.freezeTime(ms);
    };
    const SHOW = "הצג רגע נבחר", REAL = "הצג זמן אמיתי";
    const half = Math.floor((DEVICE_WIDTH - 2 * botSide - sz(8)) / 2);
    const fs = Math.min(fitTextSize(REAL, half - sz(12), sz(24), sz(14)), fitTextSize(SHOW, half - sz(12), sz(24), sz(14)));
    btn(REAL, botSide, botY, half, botH, () => { if (FROZEN_MS !== null) this.unfreezeTime(); this.toggleMenu(false); },
      { normal_color: 0x1b5e20, press_color: 0x2e7d32, text_size: fs });
    btn(SHOW, botSide + half + sz(8), botY, half, botH, apply,
      { normal_color: 0x8a4b00, press_color: 0xb06000, text_size: fs });

    const render = () => {
      const d = new Date(wall);
      const set = (k, t) => { try { values[k].setProperty(hmUI.prop.TEXT, t); } catch (e) {} };
      set("day", `${d.getUTCDate()}`);
      set("month", `${d.getUTCMonth() + 1}`);
      set("year", `${d.getUTCFullYear()}`);
      set("hour", pad(d.getUTCHours()));
      set("minute", pad(d.getUTCMinutes()) + (minuteStep === 10 ? "×10" : ""));
      set("second", pad(d.getUTCSeconds()) + (secondStep === 10 ? "×10" : ""));
      let hebText = "";
      try {
        const hd = new HDate(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12)));
        hebText = `${DAYS[hd.getDay()]}, ${hd.renderGematriya()}`;
      } catch (e) {}
      try { heb.setProperty(hmUI.prop.TEXT, hebText); } catch (e) {}
    };
    render();
  },

  // מקפיא את השעון ברגע ms (UTC) וסוגר את מסך הבחירה
  freezeTime(ms) {
    const s = this.state;
    FROZEN_MS = ms;
    FROZEN_SET_AT = Date.now();
    moonPhaseCache = { t: -Infinity, text: "--" };
    dlog("[Freeze] " + new Date(ms).toISOString());
    this.toggleMenu(false);
  },

  // חזרה לזמן אמיתי
  unfreezeTime() {
    if (FROZEN_MS === null) return;
    FROZEN_MS = null;
    moonPhaseCache = { t: -Infinity, text: "--" };
    dlog("[Freeze] חזרה לזמן אמיתי");
    if (!this.state.isMenuOpen) {
      this.setMainVisible(true);
      this.updateDisplay();
    }
  },

  // ---------- מסך דיבוג נסתר ----------
  // נפתח ב־5 לחיצות רצופות על שורת השעונים הקטנים. מציג מונים ומצב, ומתעדכן כל שנייה כשהוא פתוח.
  // נסגר ב"חזרה". בכיבוי מסך הוא נשאר פתוח (כמו מסך נתוני שמש/ירח) — עד 10 דקות מפתיחתו
  openDebugScreen() {
    const s = this.state;
    if (s.isMenuOpen) return;
    DBG.opens.debug = (DBG.opens.debug || 0) + 1;
    s.isMenuOpen = true;
    this.setMainVisible(false);
    const add = w => { s.menuWidgets.push(w); return w; };
    add(createW(hmUI.widget.FILL_RECT, { x: 0, y: 0, w: DEVICE_WIDTH, h: DEVICE_HEIGHT, color: 0x050505 }));
    const sideAt = (y, h) => Math.max(sz(12), cornerInset(y, h) + sz(6));
    const btn = (txt, x, y, w, h, onClick) => add(createW(hmUI.widget.BUTTON, {
      x, y, w, h, radius: sz(8), normal_color: 0x333333, press_color: 0x555555,
      text: txt, color: WHITE, text_size: sz(20), click_func: onClick
    }));

    add(createW(hmUI.widget.TEXT, {
      text: "דיבוג", x: sz(10), y: sz(4), w: DEVICE_WIDTH - sz(20), h: EDGE_SAFE - sz(6),
      color: 0xffc107, text_size: sz(24), align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    }));
    const headY = EDGE_SAFE, headH = sz(42), headSide = sideAt(headY, headH);
    btn("חזרה", headSide, headY, sz(110), headH, () => this.toggleMenu(false));
    // מחיקת הזמנים השמורים — למעלה מימין (המקום האמצעי למטה נשאר ריק)
    btn("מחק זמנים", DEVICE_WIDTH - headSide - sz(130), headY, sz(130), headH, () => {
      try { storage.removeItem ? storage.removeItem(ZMANIM_STORAGE_KEY) : storage.setItem(ZMANIM_STORAGE_KEY, ""); } catch (e) {}
      zm.baseKey = null; // היום יחושב מחדש בעדכון הבא
      DBG.cacheClears++;
    });

    // פעולות למטה: הודעות קונסול (משמאל) ואיפוס מונים (מימין); באמצע — ריק
    const botH = sz(46), botY = DEVICE_HEIGHT - EDGE_SAFE - botH, botSide = sideAt(botY, botH);
    const bw = Math.floor((DEVICE_WIDTH - 2 * botSide - sz(12)) / 3);
    const logBtn = btn("", botSide, botY, bw, botH, () => { DEBUG_LOG = !DEBUG_LOG; paintLog(); });
    btn("אפס מונים", botSide + 2 * (bw + sz(6)), botY, bw, botH, () => { resetDbgCounters(); refresh(); });
    const paintLog = () => {
      try { logBtn.setProperty(hmUI.prop.MORE, {
        x: botSide, y: botY, w: bw, h: botH, radius: sz(8),
        normal_color: DEBUG_LOG ? 0x1b5e20 : 0x333333, press_color: 0x555555,
        text: DEBUG_LOG ? "לוג: פעיל" : "לוג: כבוי", color: WHITE, text_size: sz(20),
        click_func: () => { DEBUG_LOG = !DEBUG_LOG; paintLog(); }
      }); } catch (e) {}
    };
    paintLog();

    // שורות טקסט (מיושרות לימין, גופן קטן)
    const top = headY + headH + sz(4), nRows = 13;
    const rowH = Math.floor((botY - sz(4) - top) / nRows);
    let sd = sz(14);
    for (let i = 0; i < nRows; i++) sd = Math.max(sd, cornerInset(top + i * rowH, rowH) + sz(10));
    const lines = [];
    for (let i = 0; i < nRows; i++) {
      lines.push({ w: add(createW(hmUI.widget.TEXT, {
        text: "", x: sd, y: top + i * rowH, w: DEVICE_WIDTH - 2 * sd, h: rowH,
        color: i % 2 ? 0xdddddd : 0xffffff, text_size: Math.min(sz(18), rowH - sz(3)),
        align_h: hmUI.align.RIGHT, align_v: hmUI.align.CENTER_V
      })), text: "" });
    }

    const refresh = () => {
      const now = Date.now(), up = Math.round((now - DBG.startMs) / 1000);
      const avg = DBG.updCount ? (DBG.updTotalMs / DBG.updCount).toFixed(1) : "-";
      const jobAvg = DBG.jobCount ? (DBG.jobTotalMs / DBG.jobCount).toFixed(0) : "-";
      const pct = (() => { try { return s.battery ? s.battery.getCurrent() + "%" : "?"; } catch (e) { return "?"; } })();
      const opens = Object.keys(DBG.opens).map(k => `${k}:${DBG.opens[k]}`).join(" ") || "-";
      const angles = Object.keys(zm.sets || {}).join(", ") || "-";
      const L = s.selectedLocation;
      const texts = [
        `גרסה: ${appVersionText()}  |  מסך ${DEVICE_WIDTH}×${DEVICE_HEIGHT}`,
        `קנה מידה ${SCALE.toFixed(3)}  |  פינות ${SCREEN_CORNER_R}`,
        `רכיבים חיים: ${DBG.widgets}  (ראשי ${Object.keys(s.w).length}, משני ${s.menuWidgets.length})`,
        `נוצרו ${DBG.created}  |  נמחקו ${DBG.deleted}`,
        `עדכון: ממוצע ${avg} ms, מקס ${DBG.updMaxMs} ms (${DBG.updCount})`,
        `חישובי רקע: בתור ${zm.queue.length}, בוצעו ${DBG.jobCount}, ממוצע ${jobAvg} ms, מקס ${DBG.jobMaxMs} ms`,
        `זוויות שחושבו: ${angles}`,
        `פועל ${Math.floor(up / 3600)}:${pad(Math.floor(up / 60) % 60)}:${pad(up % 60)}  |  הדלקות ${DBG.wakes} (פער אחרון ${Math.round(DBG.lastGapMs / 1000)}s)`,
        `pause ${DBG.pauses} / resume ${DBG.resumes}  |  סוללה ${pct}`,
        `מסכים: ${opens}`,
        `לחיצות: בודדות (לא פתחו) ${DBG.singleTaps || 0}  |  כפולות ${DBG.doubleTaps || 0}`,
        `מיקום: ${L.name.replace(/[‎]/g, "")}  |  ${L.tz}`,
        `זמן ${FROZEN_MS !== null ? "מוקפא" : "אמיתי"}  |  מחיקות זמנים ${DBG.cacheClears}`
      ];
      texts.forEach((t, i) => {
        if (lines[i].text === t) return;
        lines[i].text = t;
        try { lines[i].w.setProperty(hmUI.prop.TEXT, t); } catch (e) {}
      });
    };
    refresh();
    s.debugScreen = { refresh, last: Date.now(), opened: Date.now() };
  },

  // מכבה את חיישן ה־GPS (מבטל את ההאזנה ועוצר) — חשוב לסוללה
  stopGpsSensor(t) {
    try {
      if (t && t.geo) {
        if (t.onChange) t.geo.offChange(t.onChange);
        if (t.onGnss && typeof t.geo.offGnssChange === "function") t.geo.offGnssChange(t.onGnss);
        t.geo.stop();
        t.geo = null;
        dlog("[GPS] stop()");
      }
    } catch (e) {}
  },

  // סוגר את מצב רענון ה־GPS: עוצר את טיימר התצוגה ואת החיישן
  stopGpsTest() {
    const s = this.state;
    const t = s.gpsTest;
    if (!t) return;
    s.gpsTest = null;
    try { if (t.timer) clearInterval(t.timer); } catch (e) {}
    this.stopGpsSensor(t);
  },

  // מוחק את כל הרכיבים של המסך המשני הפתוח (וגם עוצר GPS)
  removeMenuWidgets() {
    const s = this.state;
    this.stopGpsTest();
    const pageWidgets = s.menuPageWidgets ? s.menuPageWidgets() : [];
    s.menuWidgets.concat(pageWidgets).forEach(w => deleteW(w));
    s.menuWidgets = [];
    s.menuPageWidgets = null;
    s.bodyDetails = null;
    s.debugScreen = null;
    s.textScreen = null;
  },

  // ---------- מסך תמיד דולק ----------
  // יוצר את רכיבי המסך הכבוי. rects = מיקומים (כמו במסך הרגיל)
  createAodWidgets(rects) {
    const s = this.state;
    const level = aodShowLevel();
    if (level === undefined || !rects) return;
    const mk = (r, size, color) => !r ? null : createW(hmUI.widget.TEXT, {
      x: r.x, y: r.y, w: r.w, h: r.h, text: "", color, text_size: size,
      align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V, show_level: level
    });
    try {
      s.aod = {
        date: mk(rects.date, sz(30), 0x9a9a9a),
        graTitle: mk(rects.graTitle, sz(20), 0x9a9a9a),
        gra: mk(rects.gra, sz(50), 0xcfcfcf),
        time: mk(rects.time, rects.timeSize || sz(48), WHITE),
        // המיקום, התאריך הלועזי ואזור הזמן (משני צידי השעה), ואחוזי הסוללה (בכותרת)
        loc: mk(rects.loc, sz(25), 0x9a9a9a),
        gregDm: mk(rects.v_greg_dm, rects.sideSize || sz(25), 0x9a9a9a),
        gregY: mk(rects.v_greg_y, rects.sideSize || sz(25), 0x9a9a9a),
        tzTop: mk(rects.v_tz_top, rects.sideSize || sz(25), 0x9a9a9a),
        tzBottom: mk(rects.v_tz_bottom, rects.sideSize || sz(25), 0x9a9a9a),
        batt: mk(rects.batt, rects.battSize || sz(22), 0x9a9a9a),
        // "| שעון ההלכה" — בטורקיז מעומעם, כמו הכותרת אבל בלי הרקע
        bar: mk(rects.bar, rects.battSize || sz(22), 0x666666),
        brand: mk(rects.brand, rects.brandSize || sz(26), 0x4fa39c),
        last: {}
      };
      // אם רכיבי המסך הכבוי (שנמצאים מעל השורה) תופסים נגיעות גם במסך הרגיל — שיעבירו אותן לשורת השעה
      const ct = s.mainTaps && s.mainTaps.clock;
      if (ct) [s.aod.time, s.aod.gregDm, s.aod.gregY, s.aod.tzTop, s.aod.tzBottom].forEach(w => {
        if (!w) return;
        try { w.addEventListener(hmUI.event.CLICK_DOWN, ct.down); w.addEventListener(hmUI.event.CLICK_UP, ct.up); } catch (e) {}
      });
      dlog("[AOD] רכיבים נוצרו");
    } catch (e) {
      s.aod = null;
      dlog("[AOD] שגיאה ביצירה: " + e);
    }
  },

  // מעדכן את רכיבי המסך הכבוי — רק כשהטקסט משתנה (בפועל פעם בדקה)
  updateAod() {
    const s = this.state, a = s.aod;
    if (!a) return;
    // המסך הכבוי מציג תמיד את הזמן האמיתי — גם כשהשעון הראשי מוקפא
    const now = getRealNow(), nowMs = now.getTime(), loc = s.selectedLocation;
    const deg = s.selectedGraAngle;
    const frozenMain = FROZEN_MS !== null;

    let time = "--:--";
    try { time = formatLocalTime(now, loc).slice(0, 5); } catch (e) {}

    let rs = null;
    // כשהשעון הראשי מוקפא, זמני היום בזיכרון שייכים לרגע המוקפא — לא מציגים מהם במסך הכבוי
    if (!frozenMain) try {
      prepareZmanim(now, loc, [deg, s.selectedMagAngle]);
      rs = getRiseSet(deg);
      // במופע של המסך הכבוי אין חישוב ברקע: אם חסר משהו (נדיר — בדרך כלל נטען מהזיכרון),
      // מחשבים כאן רק את ארבעת האירועים של זווית הגרא
      if (!rs && s.aodScene) {
        zm.queue = zm.queue.filter(j => {
          if (j.deg !== deg) return true;
          j.run();
          return false;
        });
        saveZmanimToStorage();
        rs = getRiseSet(deg);
      }
    } catch (e) {}

    const gra = rs && zm.base ? temporalTime(nowMs, rs, zm.base.todayStart, zm.base.tomorrowStart) : null;
    const heb = rs ? getHebrewInfo(now, loc, rs.sunsetToday) : null;

    let gdate = "", zone = "";
    try { gdate = formatGregorianDate(now, loc); zone = formatUtcOffset(now, loc); } catch (e) {}
    let batt = "";
    try {
      const pct = s.battery ? s.battery.getCurrent() : null;
      if (typeof pct === "number" && !isNaN(pct)) batt = Math.max(0, Math.min(100, Math.round(pct))) + "%";
    } catch (e) {}

    const texts = {
      loc: loc.name,
      gregDm: gdate.slice(0, 5),
      gregY: gdate.slice(6),
      tzTop: zone.slice(0, 3),
      tzBottom: zone.length > 3 ? ltr(zone.slice(3) + (loc.isGps ? "(!)" + LRM : "")) : "",
      batt,
      bar: "|",
      brand: "שעון ההלכה",
      date: heb ? heb.date : "",
      graTitle: gra ? "גרא - " + gra.label : "גרא",
      gra: gra && gra.clock.length >= 5 ? gra.clock.slice(0, 5) : "--:--",
      time
    };
    for (const k in texts) {
      if (a.last[k] === texts[k] || !a[k]) continue;
      a.last[k] = texts[k];
      try { a[k].setProperty(hmUI.prop.TEXT, texts[k]); } catch (e) {}
    }
  },

  // הטיימר של כל שנייה (מסך רגיל)
  startTicking() {
    const s = this.state;
    if (s.timerId) return;
    s.lastTickMs = Date.now();
    s.timerId = setInterval(() => {
      // זיהוי "המסך כבה ונדלק": כשהמסך כבוי השעון לא מריץ את הטיימר הזה, ולכן אחרי ההדלקה
      // יש פער גדול מאז הפעם הקודמת. אז: סוגרים מסך משני (חוזרים לראשי) ומעדכנים סוללה מיד
      const nowMs = Date.now();
      const gap = nowMs - (s.lastTickMs || nowMs);
      s.lastTickMs = nowMs;
      if (gap > WAKE_GAP_MS) {
        DBG.wakes++; DBG.lastGapMs = gap;
        dlog(`[Wake] פער של ${Math.round(gap / 1000)} שניות — המסך נדלק מחדש`);
        this.closeSecondaryScreen();
        s.battLastCheck = 0;
        // זמן מוקפא יותר מ־10 דקות — חזרה לזמן אמיתי (כדי שהשעון לא יישאר מוקפא בטעות)
        if (FROZEN_MS !== null && nowMs - FROZEN_SET_AT > FROZEN_KEEP_MS) this.unfreezeTime();
      }
      if (!s.isMenuOpen) {
        const t0 = Date.now();
        this.updateDisplay();
        const dt = Date.now() - t0;
        DBG.updCount++; DBG.updTotalMs += dt; if (dt > DBG.updMaxMs) DBG.updMaxMs = dt;
      }
      // מסך הדיבוג פתוח — עדכון כל שנייה
      else if (s.debugScreen) s.debugScreen.refresh();
      // מסך נתוני שמש/ירח פתוח — עדכון פעם ב־2 שניות
      else if (s.bodyDetails && nowMs - s.bodyDetails.last >= 2000) {
        s.bodyDetails.last = nowMs;
        s.bodyDetails.refresh();
      }
      // אחוזי הסוללה — פעם ב־30 שניות (כי הודעת השינוי מהמערכת לא תמיד מגיעה)
      if (s.showBattery && !(Date.now() - (s.battLastCheck || 0) < 30000)) {
        s.battLastCheck = Date.now();
        try { s.showBattery(); } catch (e) {}
      }
      // רכיבי המסך הכבוי מתעדכנים גם עכשיו (פעם ב־10 שניות), כדי שיהיו מוכנים ברגע שהמסך כבה
      if (s.aod && !(Date.now() - (s.aodLastUpdate || 0) < 10000)) {
        s.aodLastUpdate = Date.now();
        this.updateAod();
      }
    }, 1000);
  },

  // סוגר מסך משני פתוח (בחירת מיקום, פירוט גרא/מגא וכו׳) וחוזר למסך הראשי.
  // נקרא כשהמסך כבה (או כשמזהים שהוא כבה ונדלק). כל עוד נוגעים במסך הוא לא כבה,
  // ולכן זה לא מפריע בזמן שימוש.
  // יוצאים מן הכלל: מסך ה־GPS — שם מחכים בלי לגעת עד שנמצא מיקום, ואחר כך לוחצים "שמור עכשיו"
  // (סגירה הייתה מבטלת את החיפוש או מאבדת את המיקום שנמצא); ומסך נתוני שמש/ירח — ב־10 הדקות
  // הראשונות מפתיחתו (וכך גם מסך הדיבוג).
  // מחזיר true אם נסגר מסך
  closeSecondaryScreen() {
    const s = this.state;
    if (!s.isMenuOpen || s.gpsTest) return false;
    // מסך נתוני שמש/ירח: מסתכלים עליו בלי לגעת, לכן הוא לא נסגר בכיבוי מסך —
    // אלא אם עברו כבר BODY_DETAILS_KEEP_MS מאז שנפתח (כדי שלא יישאר פתוח לתמיד אם שוכחים לחזור)
    if (s.bodyDetails && Date.now() - s.bodyDetails.opened < BODY_DETAILS_KEEP_MS) return false;
    // מסך הדיבוג — אותו כלל (צריך לראות בו גם מה קרה בזמן שהמסך היה כבוי)
    if (s.debugScreen && Date.now() - s.debugScreen.opened < BODY_DETAILS_KEEP_MS) return false;
    // מסכי הכלים לתאריך העברי — קוראים בהם טקסט ארוך, אותו כלל
    if (s.textScreen && Date.now() - s.textScreen.opened < BODY_DETAILS_KEEP_MS) return false;
    try { this.toggleMenu(false); } catch (e) {}
    return true;
  },

  // עוצר את הטיימר של כל שנייה
  stopTicking() {
    const s = this.state;
    if (s.timerId) { clearInterval(s.timerId); s.timerId = null; }
  },

  // השעון הוסתר (מסך כבוי / מעבר לווידג'טים / אפליקציה אחרת): עוצרים את העדכון של כל שנייה,
  // ובמקומו בודקים פעם ב־20 שניות רק את המסך הכבוי
  onScreenPause() {
    const s = this.state;
    DBG.pauses++;
    dlog("[AOD] pause");
    this.stopTicking();
    // אם המערכת מודיעה על הסתרה — סוגרים כבר עכשיו מסך משני
    if (this.closeSecondaryScreen()) this.stopTicking(); // toggleMenu(false) מפעיל עדכון — המסך כבוי, אין צורך
    if (s.aod && !s.aodTimer) {
      this.updateAod();
      s.aodTimer = setInterval(() => this.updateAod(), AOD_TICK_MS);
    }
  },

  // השעון חזר להיות מוצג: חוזרים לעדכון של כל שנייה
  onScreenResume() {
    const s = this.state;
    DBG.resumes++;
    dlog("[AOD] resume");
    if (s.aodTimer) { clearInterval(s.aodTimer); s.aodTimer = null; }
    if (!s.isMenuOpen) this.updateDisplay();
    // הסוללה מתעדכנת מיד כשהשעון חוזר להיות מוצג (בלי לחכות ל־30 שניות)
    if (s.showBattery) { s.battLastCheck = Date.now(); try { s.showBattery(); } catch (e) {} }
    this.startTicking();
  },

  // בנייה כשהשעון רץ בתוך המסך הכבוי: רק רכיבי ה־AOD, בלי המסך הרגיל ובלי חישובים ברקע
  buildAodScene() {
    const s = this.state;
    s.aodScene = true;
    s.w = {};
    let rects = null;
    try { rects = JSON.parse(storage.getItem(AOD_RECTS_KEY) || "null"); } catch (e) {}
    if (!rects) {
      // ברירת מחדל (אם המסך הרגיל עוד לא נבנה אף פעם) — בערך המיקומים של המסך הרגיל
      rects = {
        date: { x: sz(10), y: sz(98), w: DEVICE_WIDTH - sz(20), h: sz(34) },
        graTitle: { x: sz(196), y: sz(168), w: sz(216), h: sz(16) },
        gra: { x: sz(196), y: sz(185), w: sz(216), h: sz(50) },
        time: { x: sz(115), y: sz(452), w: sz(202), h: sz(52) },
        timeSize: sz(42)
      };
    }
    dlog("[AOD] build (מופע מסך כבוי)");
    try { if (sensor && typeof sensor.Battery === "function") s.battery = new sensor.Battery(); } catch (e) {}
    this.createAodWidgets(rects);
    this.updateAod();
    s.aodTimer = setInterval(() => this.updateAod(), AOD_TICK_MS);
  },

  // בונה את המסך כשהשעון נטען. כאן נקבעים כל המיקומים והגדלים.
  // הסדר: רקע, מיקום, תאריך עברי ופרשה, מגא/גרא, ירח/שמש, שעונים קטנים, שעה ותאריך,
  // סוללה וכותרת, רכיבי המסך הכבוי, ולבסוף הפעלת העדכון של כל שנייה
  build() {
    if (isAodScene()) { this.buildAodScene(); return; }
    const s = this.state;
    s.w = {};
    s.lastText = {};
    s.fit = {};
    s.aodRects = {};  // מיקומים לרכיבי המסך הכבוי (כמו ברכיבים המקבילים במסך הרגיל)
    s.angleBtns = [];
    const W = s.w;
    const loc = s.selectedLocation;

    const R = sz(10);
    const cardX = sz(16);
    const cardW = DEVICE_WIDTH - sz(32);

    // ---------- עזרי ציור ----------
    const fill = (x, y, w, h, color, extra) =>
      createW(hmUI.widget.FILL_RECT, { x, y, w, h, color, ...extra });

    const border = (x, y, w, h) =>
      createW(hmUI.widget.RECT, { x, y, w, h, radius: R, color: 0x333333, line_width: sz(1) });

    const text = (txt, x, y, w, h, size, color) =>
      createW(hmUI.widget.TEXT, {
        text: txt, x, y, w, h, color, text_size: size,
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      });

    // כל המסכים המשניים נפתחים בלחיצה כפולה (שתי לחיצות תוך 0.8 שנייה) — כדי שנגיעה אחת
    // (למשל הנגיעה שמדליקה את המסך) לא תפתח תפריט. הפתיחה מיד בלחיצה השנייה.
    // כרטיס לחיץ בכל מקום: הטקסטים שמעל הכפתור "בולעים" את הלחיצה, לכן אותה פעולה נרשמת
    // גם על כל ווידג'ט בכרטיס; אירועים בהפרש של פחות מ־100 אלפיות הם אותה לחיצה
    // משוב: בלחיצה הראשונה רקע הכרטיס מתבהר משמעותית (hl.set), ונשאר בהיר כל זמן שאפשר ללחוץ שוב —
    // כך רואים שהלחיצה נקלטה ושצריך עוד אחת. חוזר לרגיל בלחיצה השנייה (והמסך נפתח) או כשהזמן עבר
    const DOUBLE_TAP_MS = 800;
    // הלחיצות נספרות ברגע הנגיעה (CLICK_DOWN) — אמין יותר מהשחרור, שלא תמיד מגיע (למשל כשהאצבע זזה קצת).
    // הפעולה עצמה רצה בשחרור של הלחיצה השנייה (כדי שהשחרור לא ייפול על כפתור במסך שנפתח),
    // ואם השחרור לא הגיע — אחרי 0.35 שנייה.
    // מחזיר { down, up, click }: down/up לרכיבי טקסט ורקע, click ל־click_func של כפתור (שמדווח רק בשחרור)
    const makeTap = (action, hl) => {
      let first = 0, lastDown = 0, timer = null, pending = false, pendTimer = null;
      const show = v => { if (hl && hl.set) hl.set(v); };
      const clear = tm => { if (tm && typeof clearTimeout === "function") clearTimeout(tm); };
      const fire = () => {
        if (!pending) return;
        pending = false; clear(pendTimer); pendTimer = null;
        show(false);
        action();
      };
      const down = () => {
        const t = Date.now();
        if (t - lastDown < 100) return; // אותה נגיעה (כמה רכיבים מדווחים יחד)
        lastDown = t;
        clear(timer); timer = null;
        if (first && t - first <= DOUBLE_TAP_MS) {
          first = 0; pending = true;
          DBG.doubleTaps = (DBG.doubleTaps || 0) + 1;
          pendTimer = setTimeout(fire, 350);
        } else {
          first = t; show(true);
          DBG.singleTaps = (DBG.singleTaps || 0) + 1;
          timer = setTimeout(() => { timer = null; if (first === t) first = 0; show(false); }, DOUBLE_TAP_MS);
        }
      };
      return { down, up: fire, click: () => { down(); fire(); } };
    };
    // הבהרת רקע הכרטיס: משנים את הצבע של רכיב הרקע עצמו (FILL_RECT או BUTTON) ב־prop.MORE,
    // עם כל ההגדרות המקוריות (MORE מחליף את כל ההגדרות — גם את click_func של כפתור).
    // normal = פונקציה שמחזירה את הצבע הרגיל (בתאריך העברי — לפי שבת/חג)
    const TAP_HL_COLOR = 0x505050;
    s.tapHL = []; // פונקציות "החזר לרגיל" — נקראות כשהמסך הראשי מוסתר
    // רקע כהה — מבהירים; רקע בהיר (שבת/חג בתאריך העברי: צהוב, תכלת, אפור) — מכהים, כדי שהשינוי יבלוט
    const lighten = c => {
      const r = (c >> 16) & 0xff, g = (c >> 8) & 0xff, b = c & 0xff;
      const dark = (r * 299 + g * 587 + b * 114) / 1000 < 128;
      const ch = v => Math.max(0, Math.min(255, Math.round(dark ? v + (255 - v) * 0.35 : v * 0.6)));
      return (ch(r) << 16) | (ch(g) << 8) | ch(b);
    };
    // targets: [[רכיב, הגדרות, כפתור?, צבע-רגיל()], ...] — כמה רקעים שנדלקים יחד (למשל תאריך + פרשה)
    const tapHighlight = (hl, ...targets) => {
      let on = false;
      hl.set = v => {
        if (v === on) return;
        on = v;
        targets.forEach(([widget, props, isButton, normal]) => {
          const key = isButton ? "normal_color" : "color";
          const base = normal ? normal() : props[key];
          const c = v ? (base === 0x161616 || base === 0x0a0a0a ? TAP_HL_COLOR : lighten(base)) : base;
          try { widget.setProperty(hmUI.prop.MORE, Object.assign({}, props, { [key]: c })); } catch (e) {}
        });
      };
      s.tapHL.push(() => hl.set(false));
    };
    // tap = פונקציה (לחיצה בשחרור) או { down, up } מ־makeTap
    const tappable = (tap, widgets) => {
      widgets.forEach(w => {
        if (!w) return;
        try {
          if (typeof tap === "function") w.addEventListener(hmUI.event.CLICK_UP, tap);
          else { w.addEventListener(hmUI.event.CLICK_DOWN, tap.down); w.addEventListener(hmUI.event.CLICK_UP, tap.up); }
        } catch (e) {}
      });
    };

    const fitText = (key, txt, x, y, w, h, size, minSize, color) => {
      const props = {
        text: txt, x, y, w, h, color, text_size: size,
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      };
      s.fit[key] = { props, max: size, min: minSize, size, color };
      return createW(hmUI.widget.TEXT, props);
    };

    // card שומר את רכיב הרקע ואת הגדרותיו ב־lastCard (בשביל הבהרת הרקע בלחיצה)
    let lastCard = null;
    const card = (x, y, w, h, txt = "", size = sz(15), color = WHITE) => {
      const props = { x, y, w, h, color: 0x161616, radius: R };
      lastCard = { w: createW(hmUI.widget.FILL_RECT, props), props };
      border(x, y, w, h);
      return text(txt, x, y, w, h, size, color);
    };

    const divider = y => fill(sz(16), y, DEVICE_WIDTH - sz(32), sz(1), WHITE);
    const vline = (x, y, h) => fill(x, y, sz(1), h, GRAY);

    // ---------- רקע ----------
    fill(0, 0, DEVICE_WIDTH, DEVICE_HEIGHT, 0x0a0a0a);

    // ---------- שורה עליונה: "שעון [סוללה] ההלכה" (נבנית בסוף ה־build) ----------
    // מתחתיה המיקום, ואחריו כל השאר — שירד ב־TOP_DY בגלל השורה העליונה.
    // בתחתית: השעונים הקטנים, ומתחתם השעון הגדול עם התאריך ואזור הזמן
    const TOP_DY = sz(24);
    const topRowY = sz(2), topRowH = sz(30);

    // ---------- מיקום ----------
    const locY = topRowY + topRowH + sz(3), locH = sz(58);
    const locHL = {}, locTap = makeTap(() => this.toggleMenu(true), locHL);
    const locBtnProps = {
      x: cardX, y: locY, w: cardW, h: locH, radius: R,
      normal_color: 0x161616, press_color: 0x333333, text: "",
      click_func: locTap.click
    };
    W.locSelectBtn = createW(hmUI.widget.BUTTON, locBtnProps);
    const locBorder = border(cardX, locY, cardW, locH);
    W.v_location = text(loc.name, cardX + sz(4), locY + sz(2), cardW - sz(8), sz(24), sz(25), GREEN);
    s.aodRects.loc = { x: cardX + sz(4), y: locY + sz(2), w: cardW - sz(8), h: sz(24) };
    W.v_coords = fitText("v_coords", coordsText(loc), cardX + sz(4), locY + sz(31), cardW - sz(8), sz(22), sz(20), sz(15), GRAY);
    tappable(locTap, [locBorder, W.v_location, W.v_coords]);
    tapHighlight(locHL, [W.locSelectBtn, locBtnProps, true]);

    W.divider1 = divider(sz(71) + TOP_DY);

    // ---------- תאריך עברי ופרשה ----------
    // שורות התאריך העברי והאירועים: רחבות יותר משאר הכרטיסים,
    // והגופן מוקטן אוטומטית רק כשהטקסט לא נכנס (fitTextSize)
    const hebX = sz(6), hebW = DEVICE_WIDTH - sz(12);
    const fitLine = (key, y, h, initText, maxSize, minSize, color, bgColor) => {
      const bgProps = { x: hebX, y, w: hebW, h, radius: R, color: bgColor };
      const bgWidget = fill(hebX, y, hebW, h, bgColor, { radius: R });
      border(hebX, y, hebW, h);
      const props = {
        text: initText, x: hebX + sz(4), y, w: hebW - sz(8), h,
        color, text_size: maxSize, align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      };
      W[key] = createW(hmUI.widget.TEXT, props);
      s.fit[key] = { props, max: maxSize, min: minSize, size: maxSize, color };
      return { bgWidget, bgProps };
    };

    const dateLine = fitLine("v_date", sz(74) + TOP_DY, sz(34), "טוען תאריך עברי...", sz(35), sz(22), GREEN, 0x161616);
    W.v_date_bg = dateLine.bgWidget;
    // לחיצה על התאריך העברי — כלים: מידע על השנה העברית / יום הולדת ובר מצווה
    s.dateBg = { props: dateLine.bgProps, code: 0 };
    // שורת הפרשה נשארת במקומה (רווח קבוע מתחת לרקע של התאריך) אבל נמוכה ב־LAYOUT_DY,
    // וכל מה שמתחתיה עולה ב־LAYOUT_DY — כדי לפנות מקום לסוללה בתחתית
    const LAYOUT_DY = sz(5);
    const parshaLine = fitLine("v_parsha_events", sz(111) + TOP_DY, sz(30) - LAYOUT_DY, "", sz(20), sz(14), TURQ, 0x161616);
    // לחיצה כפולה על התאריך העברי או על שורת הפרשה — כלים: מידע על השנה, יום הולדת, ראיית הירח.
    // שני הרקעים נדלקים יחד, כל אחד מהצבע שלו (רקע התאריך משתנה בשבת/חג; רקע הפרשה קבוע)
    {
      const hl = {}, tap = makeTap(() => this.openHebTools(), hl);
      tappable(tap, [W.v_date_bg, W.v_date, parshaLine.bgWidget, W.v_parsha_events]);
      tapHighlight(hl,
        [W.v_date_bg, dateLine.bgProps, false, () => (DATE_COLORS[s.dateBg ? s.dateBg.code : 0] || DATE_COLORS[0])[0]],
        [parshaLine.bgWidget, parshaLine.bgProps, false]);
    }

    W.divider2 = divider(sz(143) - LAYOUT_DY + TOP_DY);

    // ---------- מגא / גרא ----------
    const midY = sz(146) - LAYOUT_DY + TOP_DY, midH = sz(71);
    const magW = sz(170);
    const graW = cardW - magW - sz(6);
    const graX = cardX + magW + sz(6);

    // לחיצה על כרטיס גרא/מגא פותחת את פירוט הזריחות/השקיעות והשעות הזמניות
    // הכרטיס כולל גם את שורת פירוט הדקות שמתחת לשעה הזמנית — כרטיס אחד, אזור לחיצה אחד, רקע אחד
    const zmCardH = midH + sz(22);
    const magCard = card(cardX, midY, magW, zmCardH), magBg = lastCard;
    W.v_mag_title = text("מגא", cardX + sz(2), midY + sz(3), magW - sz(4), sz(16), sz(20), WHITE);
    W.v_mag_val = text("04:24:11", cardX + sz(2), midY + sz(27), magW - sz(4), sz(40), sz(40), GREEN);


    const graCard = card(graX, midY, graW, zmCardH), graBg = lastCard;
    W.v_gra_title = text("גרא", graX + sz(4), midY + sz(3), graW - sz(8), sz(16), sz(20), WHITE);
    W.v_gra_val = text("02:55:23", graX + sz(4), midY + sz(20), graW - sz(8), sz(50), sz(55), GREEN);
    Object.assign(s.aodRects, {
      graTitle: { x: graX + sz(4), y: midY + sz(3), w: graW - sz(8), h: sz(16) },
      gra: { x: graX + sz(4), y: midY + sz(20), w: graW - sz(8), h: sz(50) }
    });


    const row1Y = midY + midH + sz(2);
    const row2Y = row1Y + sz(24);

    // כפתורי זוויות: באותו רוחב בשתי הקבוצות, עם רווח ביניהם, וממורכזים בכרטיס שלהם
    const btnGap = sz(10);
    const btnW = Math.floor((magW - 2 * sz(6) - btnGap) / 2);
    const btnH = sz(24);

    const angleGroup = (x, w, key, minKey, options) => {
      W[minKey] = text("--", x, row1Y, w, sz(18), sz(18), TURQ);
      const startX = x + Math.floor((w - (2 * btnW + btnGap)) / 2);
      options.forEach(([value, label, name], i) => {
        const props = {
          x: startX + i * (btnW + btnGap),
          y: row2Y,
          w: btnW,
          h: btnH,
          radius: Math.floor(btnH / 2), // קצוות מעוגלים לגמרי
          text: label,
          text_size: sz(18),
          // בתוך props כדי שיישלח שוב בכל עדכון MORE (שמחליף את כל הגדרות הכפתור)
          click_func: () => {
            s[key] = value;
            try { storage.setItem(key, value); } catch (e) {}
            this.updateButtonStyles();
            this.updateDisplay(); // חישוב מחדש מיד לפי הזווית החדשה
          }
        };
        const btn = createW(hmUI.widget.BUTTON, {
          ...props,
          ...angleBtnColors(s[key] === value)
        });
        W[name] = btn;
        s.angleBtns.push({ btn, key, value, props });
      });
    };

    angleGroup(cardX, magW, "selectedMagAngle", "v_mag_min", [[-16, ltr("-16°"), "magBtn1"], [-19.75, ltr("-19.75°"), "magBtn2"]]);
    angleGroup(graX, graW, "selectedGraAngle", "v_gra_min", [[0, ltr("0°"), "graBtn1"], [-0.833, ltr("-0.833°"), "graBtn2"]]);

    // לחיצה כפולה על כרטיס גרא/מגא (כולל שורת הדקות) — פירוט הזריחות/השקיעות והשעות הזמניות
    [["mag", magCard, magBg, W.v_mag_title, W.v_mag_val, W.v_mag_min], ["gra", graCard, graBg, W.v_gra_title, W.v_gra_val, W.v_gra_min]]
      .forEach(([which, cardW_, bg, ...texts]) => {
        const hl = {}, tap = makeTap(() => this.openZmanimDetails(which), hl);
        tappable(tap, [bg.w, cardW_, ...texts]);
        tapHighlight(hl, [bg.w, bg.props, false]);
      });

    W.divider3 = divider(sz(272) - LAYOUT_DY + TOP_DY);

    // ---------- ירח / שמש ----------
    const celY = sz(275) - LAYOUT_DY + TOP_DY, celH = sz(103);

    // כרטיס הירח: לחיצה כפולה — מסך נתונים של הגוף. החלפת הגוף (ירח, כוכב חמה, נוגה, מאדים, צדק, שבתאי)
    // בכפתורים "הגוף הקודם" / "הגוף הבא" שבמסך הנתונים, והגוף שנבחר נשאר בכרטיס
    const bodyHL = {}, bodyTap = makeTap(() => this.openBodyDetails("body"), bodyHL);
    const bodyBtnProps = {
      x: cardX, y: celY, w: magW, h: celH, radius: R,
      normal_color: 0x161616, press_color: 0x333333, text: "",
      click_func: bodyTap.click
    };
    W.bodySelectBtn = createW(hmUI.widget.BUTTON, bodyBtnProps);
    const bodyBorder = border(cardX, celY, magW, celH);
    W.v_body_title = text(BODIES[s.selectedBody].name, cardX + sz(2), celY + sz(3), magW - sz(4), sz(16), sz(20), WHITE);
    W.v_moon_altitude = fitText("v_moon_altitude", "--", cardX + sz(2), celY + sz(27), magW - sz(4), sz(30), sz(40), sz(28), GREEN);
    W.v_moon_azimuth = text("אזימוט: --", cardX + sz(2), celY + sz(63), magW - sz(4), sz(18), sz(18), TURQ);
    W.v_moon_percent = fitText("v_moon_percent", "--", cardX + sz(2), celY + sz(83), magW - sz(4), sz(18), sz(18), sz(14), 0xffaa00);
    tappable(bodyTap, [bodyBorder, W.v_body_title, W.v_moon_altitude, W.v_moon_azimuth, W.v_moon_percent]);
    tapHighlight(bodyHL, [W.bodySelectBtn, bodyBtnProps, true]);

    // כרטיס השמש: לחיצה כפולה — מסך נתונים של השמש
    const sunHL = {}, sunTap = makeTap(() => this.openBodyDetails("sun"), sunHL);
    const sunBtnProps = {
      x: graX, y: celY, w: graW, h: celH, radius: R,
      normal_color: 0x161616, press_color: 0x333333, text: "",
      click_func: sunTap.click
    };
    W.sunSelectBtn = createW(hmUI.widget.BUTTON, sunBtnProps);
    const sunBorder = border(graX, celY, graW, celH);
    W.v_sun_title = text("שמש - גובה", graX + sz(4), celY + sz(3), graW - sz(8), sz(16), sz(20), WHITE);
    W.v_sun_altitude = fitText("v_sun_altitude", "--", graX + sz(4), celY + sz(25), graW - sz(8), sz(55), sz(55), sz(38), GREEN);
    W.v_sun_azimuth = text("אזימוט: --", graX + sz(4), celY + sz(83), graW - sz(8), sz(16), sz(18), TURQ);
    tappable(sunTap, [sunBorder, W.v_sun_title, W.v_sun_altitude, W.v_sun_azimuth]);
    tapHighlight(sunHL, [W.sunSelectBtn, sunBtnProps, true]);

    vline(cardX + magW + sz(3), midY + sz(4), sz(118));
    vline(cardX + magW + sz(3), celY + sz(4), celH - sz(8));

    W.divider4 = divider(sz(380) - LAYOUT_DY + TOP_DY);

    // ---------- תחתית: ארבע עמודות זמן, ומתחתן השעה והתאריך ----------
    const colsY = sz(383) - LAYOUT_DY + TOP_DY, colsH = sz(45);
    // במקום קו מלא: שלושה קווים אפורים נפרדים מתחת לשעונים הקטנים, כמו הקווים האנכיים —
    // "מהשקיעה" | "מקומי ממוצע"+"מקומי אמיתי" (מעל השעה) | "utc", עם רווח קטן ביניהם
    {
      const q = Math.floor(cardW / 4), y = colsY + colsH + sz(2), g = sz(4);
      [[cardX, cardX + q], [cardX + q, cardX + 3 * q], [cardX + 3 * q, cardX + cardW]].forEach(([x1, x2]) =>
        fill(x1 + g, y, x2 - x1 - 2 * g, sz(1), GRAY));
    }
    const timeY = colsY + colsH + sz(5), timeH = sz(52);
    const timeX = sz(10), timeW = DEVICE_WIDTH - sz(20);

    card(timeX, timeY, timeW, timeH);

    // השעה ממורכזת בדיוק מתחת לאמצע של ארבע העמודות (בין "מקומי ממוצע" ל"מקומי אמיתי").
    // משני צידיה שני בלוקים של שתי שורות: יום/חודש מעל השנה (משמאל), ו־UTC מעל ההפרש (מימין).
    // כל בלוק ממורכז בצד שלו, כך שהמרחק שלו מהשעה ומהקצה שווה.
    const centerX = cardX + 2 * Math.floor(cardW / 4);
    const sideSize = sz(25);
    // הקצוות של הבלוקים: מסגרת הכרטיס, או יותר פנימה אם הפינה המעוגלת של המסך חותכת את השורה התחתונה.
    // אותו קצה לשתי השורות בכל בלוק, ושני הצדדים סימטריים — כך שהרווח משני צידי השעה שווה
    const halfH = Math.floor(timeH / 2);
    const sideInset = Math.max(timeX, cornerInset(timeY + timeH - halfH - sz(2), halfH) + sz(4));
    const innerL = sideInset, innerR = DEVICE_WIDTH - sideInset;

    // שני קווים אנכיים משני צידי השעה — בהמשך לקווים שתוחמים את "מקומי ממוצע" ו"מקומי אמיתי" שמעליה.
    // השעה בגודל הגדול ביותר (עד 48) שנכנס ביניהם עם רווח, והבלוקים ממורכזים בין כל קו לקצה
    const colLineL = cardX + Math.floor(cardW / 4), colLineR = cardX + 3 * Math.floor(cardW / 4);
    // רקע לאזור השעה הגדולה (בצבע הרקע הכללי — לא נראה), כדי שיהיה מה להבהיר בלחיצה
    const clockBgProps = { x: cardX, y: timeY, w: cardW, h: timeH, color: 0x0a0a0a, radius: R }; // כל רוחב השורה
    const clockBg = createW(hmUI.widget.FILL_RECT, clockBgProps);
    vline(colLineL, timeY + sz(4), timeH - sz(8));
    vline(colLineR, timeY + sz(4), timeH - sz(8));
    let clockSize = sz(36);
    for (let size = sz(48); size > sz(36); size--) {
      if (textWidth("00:00:00", size) + 2 * sz(8) <= colLineR - colLineL) { clockSize = size; break; }
    }
    const clockHalf = Math.ceil(textWidth("00:00:00", clockSize) / 2);

    W.v_time = text("--:--:--", centerX - clockHalf - sz(10), timeY, 2 * clockHalf + sz(20), timeH, clockSize, GREEN);
    s.timeProps = {
      text: "--:--:--", x: centerX - clockHalf - sz(10), y: timeY, w: 2 * clockHalf + sz(20), h: timeH,
      color: GREEN, text_size: clockSize, align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
    };
    s.clockFrozen = false;
    s.aodRects.time = { x: centerX - clockHalf - sz(10), y: timeY, w: 2 * clockHalf + sz(20), h: timeH };
    s.aodRects.timeSize = clockSize;

    const twoLines = (x1, x2, topKey, bottomKey, topText) => {
      const w = x2 - x1;
      const line = (txt, y) => createW(hmUI.widget.TEXT, {
        text: txt, x: x1, y, w, h: halfH, color: WHITE, text_size: sideSize,
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      });
      W[topKey] = line(topText, timeY + sz(2));
      // גם השורה העליונה מקבלת התאמת גופן (במסכים צרים יותר, למשל 390×450, "16/11" צמוד לקווים)
      s.fit[topKey] = {
        props: { text: topText, x: x1, y: timeY + sz(2), w, h: halfH, color: WHITE, text_size: sideSize,
          align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V },
        max: sideSize, min: sz(16), size: sideSize, color: WHITE
      };
      s.aodRects[topKey] = { x: x1, y: timeY + sz(2), w, h: halfH };
      s.aodRects[bottomKey] = { x: x1, y: timeY + timeH - halfH - sz(2), w, h: halfH };
      s.aodRects.sideSize = sideSize;
      // השורה התחתונה מקבלת התאמת גופן: "+02 (!)" ב־GPS מתכווץ רק אם לא נכנס
      const bottomProps = {
        text: "", x: x1, y: timeY + timeH - halfH - sz(2), w, h: halfH, color: WHITE, text_size: sideSize,
        align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      };
      W[bottomKey] = createW(hmUI.widget.TEXT, bottomProps);
      s.fit[bottomKey] = { props: bottomProps, max: sideSize, min: sz(16), size: sideSize, color: WHITE };
    };
    // התאריך משמאל; UTC והפרש מימין — בדיוק מתחת לעמודת שעון UTC
    twoLines(innerL, colLineL, "v_greg_dm", "v_greg_y", "");
    twoLines(colLineR + sz(1), innerR, "v_tz_top", "v_tz_bottom", "UTC");

    // ---------- ארבע עמודות זמן (מעל השעה) ----------
    const colW = Math.floor(cardW / 4);
    const clockTapWidgets = [];

    card(cardX, colsY, cardW, colsH);
    for (let i = 1; i < 4; i++) vline(cardX + i * colW, colsY + sz(4), colsH - sz(8));

    [
      ["v_time_sunset", "מהשקיעה"],
      ["v_time_mean_local", "מקומי ממוצע"],
      ["v_time_true_local", "מקומי אמיתי"],
      ["v_time_utc", "utc (גריניץ)"]
    ].forEach(([key, label], i) => {
      const x = cardX + colW * i + sz(2);
      const w = (i < 3 ? colW : cardW - colW * 3) - sz(4);
      W[key] = text("00:00:00", x, colsY + sz(4), w, sz(26), sz(23), GREEN);
      clockTapWidgets.push(W[key], text(label, x, colsY + sz(27), w, sz(17), sz(13), GRAY)); // ממורכז מתחת לשעון שלו
    });
    // השעונים הקטנים: רק 5 לחיצות רצופות (כל אחת תוך 0.5 שנייה מהקודמת) — מסך הדיבוג הנסתר.
    // פחות לחיצות — כלום.
    // השעה הגדולה: לחיצה כפולה — בחירת תאריך ושעה / הקפאת זמן
    const smallClocksTap = (() => {
      let count = 0, lastEvent = 0, lastTap = 0;
      return () => {
        const t = Date.now();
        if (t - lastEvent < 100) return; // אותה לחיצה (שני רכיבים מדווחים יחד)
        lastEvent = t;
        if (t - lastTap > 500) count = 0; // הפסקה ארוכה — מתחילים לספור מחדש
        lastTap = t;
        count++;
        if (count >= 5) { count = 0; this.openDebugScreen(); }
      };
    })();
    tappable(smallClocksTap, clockTapWidgets.filter(Boolean));
    const clockHL = {}, clockTap = makeTap(() => this.openTimeTravel(), clockHL);
    tappable(clockTap, [clockBg, W.v_time, W.v_greg_dm, W.v_greg_y, W.v_tz_top, W.v_tz_bottom]);
    s.mainTaps = { clock: clockTap }; // גם רכיבי המסך הכבוי שמעל השורה מקבלים את הלחיצה (createAodWidgets)
    tapHighlight(clockHL, [clockBg, clockBgProps, false]);

    // ---------- מיקום ----------
    // ---------- סוללה: בשורה העליונה, באמצע, בין "שעון" ל"ההלכה" ----------
    // מתעדכנת רק כשרמת הסוללה משתנה
    {
      const bY = topRowY, bH = topRowH;
      // סמל סוללה אפור עם המספר בתוכו. המילוי תמיד מלא, בגוון כהה (לא ירוק),
      // כדי שלא ייראה כמו עוד נתון אסטרונומי; צבע רק בסוללה חלשה
      const iconH = Math.max(sz(12), bH - sz(1));
      const textSize = Math.max(sz(10), iconH - sz(5));
      const iconW = textWidth("100%", textSize) + sz(10), nubW = sz(3);
      // סדר משמאל לימין: סוללה | שעון ההלכה — הקבוצה כולה ממורכזת
      // "שעון ההלכה" בגופן גדול מהמספר שבסוללה
      const brandTxt = "שעון ההלכה", gap = sz(8), brandSize = Math.min(sz(28), topRowH - sz(2));
      const brandW = textWidth(brandTxt, brandSize) + sz(4), barW = textWidth("|", textSize) + sz(2);
      const groupW = iconW + nubW + gap + barW + gap + brandW;
      const groupX = centerX - Math.floor(groupW / 2);
      const gx = groupX;
      const iconY = bY + Math.floor((bH - iconH) / 2);

      // רקע כותרת: "תווית" מעוגלת בטורקיז כהה מאחורי הסוללה ו"שעון ההלכה" —
      // גוון שונה מהכרטיסים האפורים, כדי שיהיה ברור שזו כותרת ולא חלק מהתוכן
      const HEADER_BG = 0x0f2e2e, padX = sz(12);
      fill(groupX - padX, topRowY, groupW + 2 * padX, topRowH, HEADER_BG, { radius: Math.floor(topRowH / 2) });
      // כותרת "זמן ידני (קפוא)" — מעל הכותרת הרגילה, מוסתרת עד שמקפיאים זמן (לא חלק מ־W)
      s.frozenBannerRect = { x: groupX - padX, y: topRowY, w: groupW + 2 * padX, h: topRowH };

      W.batt_body = createW(hmUI.widget.RECT, {
        x: gx, y: iconY, w: iconW, h: iconH, radius: sz(4), color: GRAY, line_width: sz(1)
      });
      W.batt_nub = fill(gx + iconW, iconY + Math.floor(iconH / 3), nubW, Math.max(sz(2), iconH - 2 * Math.floor(iconH / 3)), GRAY);
      const levelProps = { x: gx + sz(2), y: iconY + sz(2), w: iconW - sz(4), h: Math.max(sz(2), iconH - sz(4)), radius: sz(2), color: 0x1f4f4f };
      W.batt_level = createW(hmUI.widget.FILL_RECT, levelProps);
      s.aodRects.batt = { x: gx, y: iconY, w: iconW, h: iconH };
      s.aodRects.battSize = textSize;
      W.batt_text = createW(hmUI.widget.TEXT, {
        text: "", x: gx, y: iconY, w: iconW, h: iconH,
        color: 0xc0c0c0, text_size: textSize, align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
      });

      {
        const label = (txt, x, w, color, size) => createW(hmUI.widget.TEXT, {
          text: txt, x, y: topRowY, w, h: topRowH, color, text_size: size || textSize,
          align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
        });
        const barX = gx + iconW + nubW + gap;
        W.brand_bar = label("|", barX, barW, GRAY);
        W.brand = label(brandTxt, barX + barW + gap, brandW, TURQ, brandSize);
        s.aodRects.bar = { x: barX, y: topRowY, w: barW, h: topRowH };
        s.aodRects.brand = { x: barX + barW + gap, y: topRowY, w: brandW, h: topRowH };
        s.aodRects.brandSize = brandSize;
      }

      let lastPct = null;
      const showBattery = () => {
        let pct = null;
        try { pct = s.battery ? s.battery.getCurrent() : null; } catch (e) {}
        if (typeof pct !== "number" || isNaN(pct)) return;
        pct = Math.max(0, Math.min(100, Math.round(pct)));
        if (pct === lastPct) return;
        lastPct = pct;
        W.batt_text.setProperty(hmUI.prop.TEXT, pct + "%");
        // טורקיז־אפרפר רגיל (בולט מעט על רקע הכותרת); כתום עד 30%; אדום עד 15%
        const color = pct <= 15 ? 0x8b1a1a : pct <= 30 ? 0x7a5200 : 0x1f4f4f;
        // המילוי תמיד ברוחב מלא (כדי שהסמל ייראה כסוללה שלמה); הכמות מוצגת במספר בלבד
        W.batt_level.setProperty(hmUI.prop.MORE, Object.assign({}, levelProps, { color }));
      };
      // עדכון הסוללה: (1) הודעת שינוי מהמערכת (onChange) — שבפועל לא תמיד מגיעה,
      // ולכן גם (2) קריאה יזומה פעם ב־30 שניות בטיימר הרגיל, ו־(3) בכל פעם שהשעון חוזר להיות מוצג.
      // הקריאה עצמה זולה מאוד, והמסך מתעדכן רק אם האחוז השתנה
      s.showBattery = showBattery;
      try {
        if (sensor && typeof sensor.Battery === "function") {
          s.battery = new sensor.Battery();
          s.batteryCb = showBattery;
          s.battery.onChange(showBattery);
        }
      } catch (e) {}
      showBattery();
    }

    // כשהתפריט פתוח: החלקה ימינה / כפתור "חזרה" של השעון סוגרים את התפריט במקום לצאת מהאפליקציה
    try {
      if (typeof interaction.onGesture === "function") {
        interaction.onGesture({
          callback: event => {
            if (s.isMenuOpen && event === interaction.GESTURE_RIGHT) {
              this.toggleMenu(false);
              return true; // מונע את ברירת המחדל (יציאה)
            }
            return false;
          }
        });
      }
      if (typeof interaction.onKey === "function") {
        interaction.onKey({
          callback: (key, keyEvent) => {
            if (s.isMenuOpen && key === interaction.KEY_BACK && keyEvent === interaction.KEY_EVENT_CLICK) {
              this.toggleMenu(false);
              return true;
            }
            return false;
          }
        });
      }
    } catch (e) {}

    // הצגה ראשונה בלי חישובים כבדים, כדי שהמסך יעלה מיד
    this.updateDisplay(false);

    // החישובים הכבדים מתחילים רגע אחרי שהמסך הוצג
    if (typeof setTimeout === "function") {
      setTimeout(() => { if (!s.isMenuOpen) this.updateDisplay(); }, 50);
    }

    // ---------- מסך תמיד דולק: אותם מקומות כמו התאריך, שעון הגרא והשעה ----------
    {
      const dateP = s.fit.v_date ? s.fit.v_date.props : null;
      const rects = Object.assign({}, s.aodRects, {
        date: dateP ? { x: dateP.x, y: dateP.y, w: dateP.w, h: dateP.h } : null
      });
      if (rects.date) {
        try { storage.setItem(AOD_RECTS_KEY, JSON.stringify(rects)); } catch (e) {}
        this.createAodWidgets(rects);
      }
    }

    // ---------- כותרת "זמן ידני (קפוא)" (מעל הכותרת הרגילה; מוצגת רק כשהזמן מוקפא) ----------
    s.frozenBanner = [];
    if (s.frozenBannerRect) {
      const r = s.frozenBannerRect;
      try {
        s.frozenBanner.push(createW(hmUI.widget.FILL_RECT, {
          x: r.x, y: r.y, w: r.w, h: r.h, radius: Math.floor(r.h / 2), color: 0x8a4b00
        }));
        s.frozenBanner.push(createW(hmUI.widget.TEXT, {
          text: "זמן ידני (קפוא)", x: r.x, y: r.y, w: r.w, h: r.h, color: WHITE, text_size: Math.min(sz(24), r.h - sz(4)),
          align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V
        }));
        s.frozenBanner.forEach(w => w.setProperty(hmUI.prop.VISIBLE, false));
      } catch (e) {}
    }

    // מעקב אחרי הסתרה/הצגה של השעון — כדי לעצור את העדכון של כל שנייה כשהמסך לא מוצג
    try {
      if (hmUI.widget.WIDGET_DELEGATE !== undefined) {
        s.delegate = createW(hmUI.widget.WIDGET_DELEGATE, {
          resume_call: () => this.onScreenResume(),
          pause_call: () => this.onScreenPause()
        });
      }
    } catch (e) {}

    this.startTicking();
  },

  // נקרא כשהשעון נסגר (למשל החלפת פני שעון): עוצרים טיימרים, חיישנים והאזנות
  onDestroy() {
    if (this.state.aodTimer) { clearInterval(this.state.aodTimer); this.state.aodTimer = null; }
    try { if (this.state.battery && this.state.batteryCb) this.state.battery.offChange(this.state.batteryCb); } catch (e) {}
    if (this.state.timerId) {
      clearInterval(this.state.timerId);
      this.state.timerId = null;
    }
    if (this.state.workTimer && typeof clearTimeout === "function") {
      clearTimeout(this.state.workTimer);
      this.state.workTimer = null;
    }
    this.removeMenuWidgets();
    try {
      if (typeof interaction.offGesture === "function") interaction.offGesture();
      if (typeof interaction.offKey === "function") interaction.offKey();
    } catch (e) {}
  }
});
