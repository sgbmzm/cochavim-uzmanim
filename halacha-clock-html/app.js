/* ==================================================================================
 *  שעון ההלכה — גרסת אתר (app.js): הממשק בלבד — HTML ו־CSS במקום hmUI של Zepp.
 *  מפתח: sgbmzm. כל הזכויות שמורות.
 *
 *  החישובים (לוח עברי, ערים ואזורי זמן, ΔT, שעה זמנית, חגים ופרשות, כלי התאריך) — בקובץ halacha_core.js,
 *  המשותף לאתר ולפני השעון ל־Zepp. לא לערוך אותו כאן: המקור ב־cu-core (js_halacha_clock), ומשם מסנכרנים.
 *  astronomy-engine 2.1.19 (רישיון MIT, Don Cross) — בקובץ astronomy-engine-2.1.19.min.mjs (מוגדר ב־index.html).
 *  כל הגבהים גאומטריים (מרכז השמש, בלי שבירת אור), כמו ב־Skyfield.
 * ================================================================================== */

import { Body, MoonPhase, SearchHourAngle } from "astronomy-engine";
import {
  DAY_MS, DEFAULT_LOCATION, HEB_ERROR, ISRAEL_TZ, LOCATIONS, LRM, clockOf, coordsText,
  dateColorCode, formatGregorianDate, formatLocalTime, formatUtcOffset, getCelestialPosition, getHebrewInfo, getObserver, getOffsetMinutes,
  getZonedParts, lmtOffsetMs, localMidnightUTC, ltr, minutesText, mod, pad, searchSun,
  secondsToTimeStr, shiftDate, temporalTime
} from "./halacha_core.js";
const $ = id => document.getElementById(id);
const storage = {
  getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  setItem(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
};

// נתוני היום: גבולות הזמן, וזריחות/שקיעות לכל זווית (בדפדפן מחשבים מיד — אין צורך בתור)
let zmDay = { key: null };
function dayBase(now, loc) {
  const d = getZonedParts(now, loc);
  const key = [loc.name, d.year, d.month, d.day, getOffsetMinutes(loc, now)].join("_");
  if (zmDay.key !== key) {
    const y = shiftDate(d.year, d.month, d.day, -1), t = shiftDate(d.year, d.month, d.day, 1);
    const todayStart = localMidnightUTC(d.year, d.month, d.day, loc);
    zmDay = {
      key, loc, todayStart,
      yesterdayStart: localMidnightUTC(y.year, y.month, y.day, loc),
      tomorrowStart: localMidnightUTC(t.year, t.month, t.day, loc),
      windowEnd: todayStart + 2 * DAY_MS, sets: {}, chatzot: undefined
    };
  }
  return zmDay;
}
function riseSet(b, deg) {
  if (b.sets[deg]) return b.sets[deg];
  const o = getObserver(b.loc);
  return (b.sets[deg] = {
    sunriseToday: searchSun(o, +1, deg, b.todayStart, b.tomorrowStart),
    sunsetToday: searchSun(o, -1, deg, b.todayStart, b.tomorrowStart),
    sunsetYesterday: searchSun(o, -1, deg, b.yesterdayStart, b.todayStart),
    sunriseTomorrow: searchSun(o, +1, deg, b.tomorrowStart, b.windowEnd)
  });
}
function chatzotOf(b) {
  if (b.chatzot === undefined) {
    try { b.chatzot = SearchHourAngle(Body.Sun, getObserver(b.loc), 0, new Date(b.todayStart)).time.date.getTime(); }
    catch (e) { b.chatzot = null; }
  }
  return b.chatzot;
}
const DATE_COLORS = { 0: ["#161616", "#00ff00"], 1: ["#00bcd4", "#000"], 2: ["#ffff00", "#000"], 3: ["#d3d3d3", "#000"] };

const BODIES = [
  { body: Body.Moon, name: "ירח" },
  { body: Body.Mercury, name: "כוכב חמה" },
  { body: Body.Venus, name: "נוגה" },
  { body: Body.Mars, name: "מאדים" },
  { body: Body.Jupiter, name: "צדק" },
  { body: Body.Saturn, name: "שבתאי" }
];
let moonPhaseCache = { t: -Infinity, text: "--" };

// ==================================================
// אחסון ומיקום GPS
// ==================================================
const GPS_FIX_KEY = "gpsLastFix", GPS_SELECTED = "__GPS__";
function loadGpsFix() {
  try {
    const f = JSON.parse(storage.getItem(GPS_FIX_KEY) || "null");
    if (f && typeof f.lat === "number" && typeof f.lon === "number" && typeof f.ms === "number") return f;
  } catch (e) {}
  return null;
}
const saveGpsFix = fix => storage.setItem(GPS_FIX_KEY, JSON.stringify(fix));
function distanceKm(lat1, lon1, lat2, lon2) {
  const k = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * k / 2) ** 2 + Math.cos(lat1 * k) * Math.cos(lat2 * k) * Math.sin((lon2 - lon1) * k / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}
// אזור זמן ל־GPS: בתוך ישראל — שעון ישראל; ליד עיר מחו״ל ברשימה — שלה; אחרת — של המכשיר
function gpsLocation(fix) {
  if (!fix) return null;
  let near = null, best = Infinity;
  LOCATIONS.forEach(l => { const d = distanceKm(fix.lat, fix.lon, l.lat, l.lon); if (d < best) { best = d; near = l; } });
  const inIsrael = fix.lat >= 29.4 && fix.lat <= 33.4 && fix.lon >= 34.2 && fix.lon <= 35.95;
  const tz = inIsrael ? ISRAEL_TZ : (near && near.tz !== ISRAEL_TZ && best <= 300 ? near.tz : "device");
  const loc = { name: "GPS", lat: fix.lat, lon: fix.lon, alt: 0, tz, isGps: true, fixMs: fix.ms };
  const p = getZonedParts(new Date(fix.ms), loc);
  loc.name = `GPS שמור (${LRM}${pad(p.day)}/${pad(p.month)}/${String(p.year).slice(2)} ${pad(p.hour)}:${pad(p.minute)}${LRM})`;
  return loc;
}
function getSavedLocation() {
  const savedName = storage.getItem("selectedLocationName");
  if (savedName === GPS_SELECTED) { const g = gpsLocation(loadGpsFix()); if (g) return g; }
  return (savedName && LOCATIONS.find(l => l.name === savedName)) || DEFAULT_LOCATION;
}
function getSavedNumber(key, def) {
  const v = storage.getItem(key);
  if (v !== null && v !== "") { const n = Number(v); if (!isNaN(n)) return n; }
  return def;
}

// ==================================================
// המסך הראשי
// ==================================================
const S = {
  loc: getSavedLocation(),
  gra: getSavedNumber("selectedGraAngle", 0),
  mag: getSavedNumber("selectedMagAngle", -16),
  body: Math.min(Math.max(getSavedNumber("selectedBodyIndex", 0), 0), BODIES.length - 1),
  last: {}, dateCode: -1
};

function setText(id, t) {
  if (t === undefined || S.last[id] === t) return;
  S.last[id] = t;
  const el = $(id);
  if (el) el.textContent = t;
}

function update() {
  const now = new Date(), nowMs = now.getTime(), loc = S.loc;
  let time, date, zone;
  try { time = formatLocalTime(now, loc); date = formatGregorianDate(now, loc); zone = formatUtcOffset(now, loc); }
  catch (e) { time = "שגיאה באזור זמן"; date = "--/--/----"; zone = "UTC?"; }

  let sun = null, body = null;
  try { sun = getCelestialPosition(Body.Sun, now, loc); body = getCelestialPosition(BODIES[S.body].body, now, loc); } catch (e) {}

  const b = dayBase(now, loc);
  const graRS = riseSet(b, S.gra), magRS = riseSet(b, S.mag);
  const gra = temporalTime(nowMs, graRS, b.todayStart, b.tomorrowStart);
  const mag = temporalTime(nowMs, magRS, b.todayStart, b.tomorrowStart);

  const ss = graRS.sunsetToday, ssY = graRS.sunsetYesterday;
  const sinceSunset = ss && ssY ? (nowMs - (nowMs < ss ? ssY : ss)) / 1000 : null;
  const lmtMs = nowMs + lmtOffsetMs(loc);
  const ch = chatzotOf(b);
  const eotMs = typeof ch === "number" ? 12 * 3600000 - mod(ch + lmtOffsetMs(loc), DAY_MS) : null;

  const isMoon = S.body === 0;
  if (isMoon && Math.abs(nowMs - moonPhaseCache.t) >= 10000) {
    let text = "--";
    try { text = ltr((MoonPhase(now) / 360 * 100).toFixed(3) + " %") + LRM + " מהמסלול"; } catch (e) {}
    moonPhaseCache = { t: nowMs, text };
  }

  const heb = getHebrewInfo(now, loc, ss);
  const alt = p => (p ? ltr(p.altitude.toFixed(3) + "°") : "--");
  const az = p => (p ? `אזימוט: ${p.azimuth.toFixed(2)}°` : "אזימוט: --");

  const texts = {
    v_date: heb.date,
    v_parsha_events: heb.events,
    v_location: loc.name,
    v_coords: coordsText(loc),
    v_time: time,
    v_tz_top: zone.slice(0, 3),
    v_tz_bottom: zone.length > 3 ? ltr(zone.slice(3) + (loc.isGps ? "(!)" + LRM : "")) : "",
    v_greg_dm: date.slice(0, 5),
    v_greg_y: date.slice(6),
    v_moon_altitude: alt(body),
    v_moon_azimuth: az(body),
    v_body_title: BODIES[S.body].name,
    v_moon_percent: isMoon ? moonPhaseCache.text : "",
    v_sun_altitude: alt(sun),
    v_sun_azimuth: az(sun),
    v_mag_title: "מגא - " + mag.label,
    v_gra_title: "גרא - " + gra.label,
    v_mag_val: mag.clock,
    v_gra_val: gra.clock,
    v_mag_min: mag.secTH ? minutesText(mag.secTH) : "--",
    v_gra_min: gra.secTH ? minutesText(gra.secTH) : "--",
    v_time_sunset: secondsToTimeStr(sinceSunset),
    v_time_mean_local: clockOf(lmtMs),
    v_time_true_local: eotMs !== null ? clockOf(lmtMs + eotMs) : "--:--:--",
    v_time_utc: clockOf(nowMs)
  };
  for (const k in texts) setText(k, texts[k]);

  // צבע שורת התאריך העברי לפי שבת/חג/תענית
  if (heb.date !== HEB_ERROR) {
    const p = getZonedParts(now, loc);
    const gregIsSaturday = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() === 6;
    const code = dateColorCode(heb, gregIsSaturday, sun ? sun.altitude : null);
    if (code !== S.dateCode) {
      S.dateCode = code;
      const [bg, fg] = DATE_COLORS[code];
      $("v_date").style.backgroundColor = bg;
      $("v_date").style.color = fg;
    }
  }
}

function paintAngleButtons() {
  document.querySelectorAll(".ab").forEach(btn => {
    btn.classList.toggle("on", Number(btn.dataset.v) === S[btn.dataset.k]);
  });
}

function safeUpdate() { try { update(); } catch (e) { console.error(e); } }
function tick() { safeUpdate(); setTimeout(tick, 1000 - (Date.now() % 1000) + 5); }

// ==================================================
// מסכים משניים (תפריט מיקום / GPS / פירוט). כפתור "חזרה" של הטלפון סוגר אותם
// ==================================================
let curOv = null;
function hideOv() {
  if (!curOv) return;
  $(curOv).hidden = true;
  if (curOv === "gps") { stopGps(); G = null; }
  curOv = null;
  document.documentElement.classList.remove("lock");
}
function openOv(id) {
  const had = !!curOv;
  hideOv();
  curOv = id;
  $(id).hidden = false;
  $(id).scrollTop = 0;
  document.documentElement.classList.add("lock");
  try { had ? history.replaceState({ ov: id }, "") : history.pushState({ ov: id }, ""); } catch (e) {}
}
function closeOv() {
  if (!curOv) return;
  hideOv();
  try { if (history.state && history.state.ov) history.back(); } catch (e) {}
  safeUpdate();
}
window.addEventListener("popstate", () => { if (curOv) { hideOv(); safeUpdate(); } });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeOv(); });
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", closeOv));

function selectLocation(loc) {
  S.loc = loc;
  storage.setItem("selectedLocationName", loc.isGps ? GPS_SELECTED : loc.name);
  closeOv();
}

function openMenu() {
  const cur = S.loc;
  $("m_cur").textContent = "נוכחי: " + cur.name;
  const box = $("m_cities");
  box.innerHTML = LOCATIONS.map((l, i) => `<button class="city${l === cur ? " on" : ""}" data-i="${i}">${l.name}</button>`).join("");
  const g = gpsLocation(loadGpsFix());
  $("m_saved").textContent = g ? g.name : "לחץ לאיתור מיקום GPS";
  $("m_saved_l").textContent = g ? "בחר מיקום GPS אחרון שנשמר" : "אין מיקום GPS שמור";
  $("m_saved").onclick = () => (g ? selectLocation(g) : openGps());
  openOv("menu");
  const on = box.querySelector(".on");
  if (on) on.scrollIntoView({ block: "center" });
}
$("m_cities").addEventListener("click", e => {
  const b = e.target.closest(".city");
  if (b) selectLocation(LOCATIONS[Number(b.dataset.i)]);
});
$("m_gps").addEventListener("click", () => openGps());

// ---------- רענון GPS ----------
let G = null;
const gset = (k, txt, color) => { const el = $("g_" + k); el.textContent = txt; el.style.color = color || ""; };
function stopGps() {
  if (!G) return;
  try { if (G.watch !== null) navigator.geolocation.clearWatch(G.watch); } catch (e) {}
  G.watch = null;
  clearInterval(G.timer);
}
function gpsAverage() {
  const n = G.fixes.length;
  return G.fixes.reduce((a, f) => ({ lat: a.lat + f.lat / n, lon: a.lon + f.lon / n }), { lat: 0, lon: 0 });
}
const meters = (a, b) => {
  const k = Math.PI / 180;
  const x = (b.lon - a.lon) * k * Math.cos(((a.lat + b.lat) / 2) * k), y = (b.lat - a.lat) * k;
  return Math.sqrt(x * x + y * y) * 6371000;
};
function gpsFinish(msg, color, status, statusColor) {
  G.done = true;
  stopGps();
  if (status) gset("status", status, statusColor);
  gset("msg", msg, color);
}
function gpsRefresh() {
  if (!G || G.done) return;
  const el = Math.round((Date.now() - G.start) / 1000);
  const mmss = pad(Math.floor(el / 60)) + ":" + pad(el % 60);
  if (G.err) { gpsFinish(G.err, "#ff5252", "שגיאה", "#ff5252"); gset("hint", ""); return; }
  const has = G.fixes.length > 0;
  gset("status", has ? "יש מיקום GPS" : "מחפש מיקום...", has ? "#00ff00" : "#ffc107");
  let jitter = null;
  if (G.fixes.length >= 3) { const avg = gpsAverage(); jitter = Math.max(...G.fixes.map(f => meters(avg, f))); }
  const acc = G.acc;
  gset("acc", acc === null ? "דיוק מדווח: --" : `דיוק מדווח: ±${ltr(Math.round(acc))} מ׳`);
  gset("jitter", jitter === null ? "תזוזה: --" : `תזוזה בין קריאות: ±${ltr(Math.round(jitter))} מ׳`);
  let q = "--", qc = "#aaa";
  if (has) {
    if (acc <= 20 && (jitter === null || jitter <= 10)) { q = "דיוק: טוב"; qc = "#00ff00"; }
    else if (acc <= 60 && (jitter === null || jitter <= 30)) { q = "דיוק: בינוני"; qc = "#ffc107"; }
    else { q = "דיוק: חלש"; qc = "#ff5252"; }
  }
  gset("quality", q, qc);
  const last = G.fixes[G.fixes.length - 1];
  gset("lat", last ? "רוחב: " + ltr(last.lat.toFixed(5)) : "רוחב: --");
  gset("lon", last ? "אורך: " + ltr(last.lon.toFixed(5)) : "אורך: --");
  gset("time", G.fixMs !== null ? `מיקום אחרי ${Math.round((G.fixMs - G.start) / 1000)} ש׳  (${mmss})` : "זמן חיפוש: " + mmss);
  if (G.fixes.length >= 3 && acc <= 20 && jitter !== null && jitter <= 10) {
    gpsFinish("לשמירת המיקום לחץ ״שמור עכשיו״", "#00ff00", "נמצא מיקום יציב — האיתור הופסק", "#00ff00");
    gset("hint", "הנתונים נקלטו", "#aaa");
    return;
  }
  gset("msg", has ? "ממתין לקריאה יציבה..." : "", "#aaa");
}
function openGps() {
  openOv("gps");
  G = { fixes: [], start: Date.now(), fixMs: null, acc: null, err: null, done: false, saved: false, watch: null, timer: null };
  ["status", "quality", "acc", "lat", "lon", "jitter", "time", "msg"].forEach(k => gset(k, ""));
  gset("hint", "אנא המתן לאיתור מיקום");
  const g = G;
  if (!("geolocation" in navigator)) g.err = "הדפדפן לא תומך באיתור מיקום";
  else {
    try {
      g.watch = navigator.geolocation.watchPosition(p => {
        if (G !== g || g.done) return;
        if (g.fixMs === null) g.fixMs = Date.now();
        g.fixes.push({ lat: p.coords.latitude, lon: p.coords.longitude });
        if (g.fixes.length > 5) g.fixes.shift();
        g.acc = p.coords.accuracy;
      }, e => {
        if (G !== g) return;
        g.err = e.code === 1 ? "אין הרשאה לאיתור מיקום — יש לאשר בדפדפן" : e.code === 3 ? "תם הזמן לאיתור מיקום" : "המיקום לא זמין";
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 });
    } catch (e) { g.err = "איתור מיקום לא זמין כאן"; }
  }
  g.timer = setInterval(gpsRefresh, 1000);
  gpsRefresh();
}
$("g_back").addEventListener("click", () => openMenu());
$("g_save").addEventListener("click", () => {
  if (!G || G.saved) return;
  if (G.fixes.length === 0) { gset("msg", "אין עדיין מיקום לשמירה", "#ffc107"); return; }
  G.saved = true;
  const avg = gpsAverage();
  const fix = { lat: avg.lat, lon: avg.lon, ms: Date.now() };
  saveGpsFix(fix);
  const loc = gpsLocation(fix);
  if (S.loc.isGps) S.loc = loc;
  gpsFinish("המיקום נשמר. לבחירה בו — חזרה לתפריט", "#00ff00", "נשמר: " + loc.name, "#00ff00");
  gset("hint", "");
});

// ---------- פירוט גרא/מגא ----------
function openDetails(kind) {
  const isGra = kind === "gra", deg = isGra ? S.gra : S.mag, name = isGra ? "גרא" : "מגא";
  const names = isGra ? { rise: "זריחה", set: "שקיעה" } : { rise: "עלות השחר", set: "צאת הכוכבים דר״ת" };
  const loc = S.loc, now = new Date(), nowMs = now.getTime();
  const b = dayBase(now, loc), rs = riseSet(b, deg);
  const tt = temporalTime(nowMs, rs, b.todayStart, b.tomorrowStart);
  const degText = `<bdi dir="ltr">${deg}°</bdi>`;
  const T = ms => ltr(formatLocalTime(new Date(ms), loc));
  let h = `<div class="dt">שיטה: ${name} ${degText}${tt.events ? " — " + tt.label : ""}</div>`;
  if (!tt.events) h += `<div class="warn">אין נתונים לשעה זמנית כרגע</div>`;
  else {
    tt.events.forEach(([type, day, ms]) => {
      h += `<div class="tq">${names[type]} ${isGra ? "קובעת" : "קובע"} (${degText}, ${day})</div>` +
        `<div class="dv">${ltr(formatGregorianDate(new Date(ms), loc) + " " + formatLocalTime(new Date(ms), loc))}${LRM}</div>`;
    });
    h += `<div class="tq">אורך שעה זמנית בדקות קבועות</div><div class="dv">${minutesText(tt.secTH)}</div><div class="mini"></div><div class="hours">`;
    // שתי עמודות: 1–6 מימין, 7–12 משמאל. שעה 6 = חצות
    for (let r = 1; r <= 6; r++) {
      for (const k of [r, r + 6]) {
        const ms = tt.start + k * tt.secTH * 1000;
        h += `<div class="${ms <= nowMs ? "past" : ""}">${k === 6 ? "חצות (6)" : "זמנית " + k}: ${T(ms)}</div>`;
      }
    }
    h += "</div>";
    const ch = chatzotOf(b);
    if (typeof ch === "number") h += `<div class="yel">חצות היום האסטרונומי: ${T(ch)}</div>`;
  }
  $("d_body").innerHTML = h;
  openOv("details");
}

// ---------- אירועים במסך הראשי ----------
$("locBtn").addEventListener("click", openMenu);
$("graCard").addEventListener("click", () => openDetails("gra"));
$("magCard").addEventListener("click", () => openDetails("mag"));
$("bodyBtn").addEventListener("click", () => {
  S.body = (S.body + 1) % BODIES.length;
  storage.setItem("selectedBodyIndex", S.body);
  moonPhaseCache = { t: -Infinity, text: "--" };
  safeUpdate();
});
document.querySelectorAll(".ab").forEach(btn => btn.addEventListener("click", () => {
  const key = btn.dataset.k, v = Number(btn.dataset.v);
  S[key] = v;
  storage.setItem(key === "gra" ? "selectedGraAngle" : "selectedMagAngle", v);
  paintAngleButtons();
  safeUpdate();
}));
document.addEventListener("visibilitychange", () => { if (!document.hidden) safeUpdate(); });

paintAngleButtons();
tick();
