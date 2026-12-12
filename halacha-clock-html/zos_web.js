/* ==================================================================================
 *  zos_web.js — מתאם: מממש בדפדפן את ממשקי Zepp OS (@zos/ui, device, storage, sensor, interaction, app)
 *  שפני השעון משתמשים בהם, כדי שהאתר יריץ את index.js של השעון כמו שהוא.
 *  מפתח: sgbmzm. כל הזכויות שמורות.
 *
 *  ב־index.html, ה־import map מפנה את כל "@zos/..." לקובץ הזה.
 *  רק מה שהשעון משתמש בו בפועל: TEXT, BUTTON, FILL_RECT, RECT, WIDGET_DELEGATE; לחיצה (CLICK_DOWN/UP, click_func);
 *  setProperty עם TEXT / MORE / VISIBLE; getTextLayout; אחסון; סוללה ו־GPS מהדפדפן; מקש Esc = "חזרה".
 *  מסך כבוי (AOD) לא קיים באתר: show_level לא מוגדר, ולכן השעון לא יוצר רכיבי AOD.
 *
 *  גודל המסך: "השעון" מקבל את המקום הפנוי בדף באותו יחס כמו השעון האמיתי (Bip Max 432×514, או 390×450 עם ?device=390),
 *  והקוד של השעון מגדיל את עצמו (sz). כך המסך גדול בכל מכשיר.
 *
 *  המקור של הקובץ: מאגר השעון sgbmzm/sgbmzm-zepp-apps, תיקייה web/. באתר (cochavim-uzmanim) זה עותק — לא לערוך שם.
 * ================================================================================== */

const FONT = 'system-ui,-apple-system,"Segoe UI",Arial,"Noto Sans Hebrew",sans-serif';
const params = new URLSearchParams(location.search);
const BASE = params.get("device") === "390" ? [390, 450] : [432, 514];

// ---------- @zos/device ----------
// הגודל נקבע ב־boot.js (layoutScreen) לפי המקום הפנוי בדף — לפני שקוד השעון נטען
export const SCREEN = { width: BASE[0], height: BASE[1], k: 1, base: BASE };
export function layoutScreen(availW, availH) {
  const k = Math.min(availW / BASE[0], availH / BASE[1]);
  Object.assign(SCREEN, { width: Math.floor(BASE[0] * k), height: Math.floor(BASE[1] * k), k });
}
export function getDeviceInfo() { return { width: SCREEN.width, height: SCREEN.height }; }

// ---------- @zos/ui ----------
export const widget = { TEXT: "TEXT", BUTTON: "BUTTON", FILL_RECT: "FILL_RECT", RECT: "RECT", WIDGET_DELEGATE: "WIDGET_DELEGATE" };
export const align = { LEFT: "left", RIGHT: "right", CENTER_H: "center", TOP: "flex-start", BOTTOM: "flex-end", CENTER_V: "center" };
export const text_style = { NONE: 0, WRAP: 1, ELLIPSIS: 2 };
export const event = { CLICK_DOWN: "down", CLICK_UP: "up", MOVE: "move" };
export const prop = { TEXT: "text", MORE: "more", VISIBLE: "visible", X: "x", Y: "y", W: "w", H: "h" };
// show_level לא מוגדר בכוונה — אין מסך כבוי באתר

let root = null;
export function setRoot(el) { root = el; }

const color = c => (typeof c === "number" ? "#" + (c >>> 0).toString(16).padStart(6, "0").slice(-6) : c);
const delegates = [];

function render(w) {
  const p = w.props, el = w.el, st = el.style;
  st.left = (p.x || 0) + "px"; st.top = (p.y || 0) + "px";
  st.width = (p.w || 0) + "px"; st.height = (p.h || 0) + "px";
  st.borderRadius = (p.radius || 0) + "px";
  st.display = w.visible ? "" : "none";
  if (w.type === "FILL_RECT") st.background = color(p.color);
  if (w.type === "RECT") { st.border = (p.line_width || 1) + "px solid " + color(p.color); st.boxSizing = "border-box"; }
  if (w.type === "TEXT" || w.type === "BUTTON") {
    st.color = color(p.color === undefined ? 0xffffff : p.color);
    st.fontSize = (p.text_size || 20) + "px";
    st.alignItems = w.type === "BUTTON" ? "center" : (p.align_v || "flex-start");
    const inner = w.inner;
    inner.textContent = p.text === undefined ? "" : String(p.text);
    inner.style.textAlign = w.type === "BUTTON" ? "center" : (p.align_h || "left");
    const wrap = p.text_style === text_style.WRAP;
    inner.style.whiteSpace = wrap ? "pre-wrap" : "pre";
    inner.style.textOverflow = p.text_style === text_style.ELLIPSIS ? "ellipsis" : "clip";
    if (w.type === "BUTTON") st.background = color(w.pressed && p.press_color !== undefined ? p.press_color : p.normal_color);
    // הגופן בדפדפן רחב יותר מהגופן של השעון: טקסט בשורה אחת שלא נכנס לתיבה — מוקטן עד שייכנס (רק באתר)
    if (!wrap && inner.textContent && w.visible && el.isConnected) {
      const avail = (p.w || 0) - 2, need = inner.scrollWidth;
      if (need > avail && avail > 0) st.fontSize = Math.max(6, Math.floor((p.text_size || 20) * avail / need)) + "px";
    }
  }
  st.pointerEvents = w.clickable() ? "auto" : "none";
  st.cursor = w.clickable() ? "pointer" : "";
}

export function createWidget(type, props) {
  if (type === widget.WIDGET_DELEGATE) {
    const d = { props: props || {}, setProperty() {}, getProperty() {}, addEventListener() {}, removeEventListener() {} };
    delegates.push(d);
    return d;
  }
  const el = document.createElement("div");
  el.className = "zw";
  const w = {
    type, el, props: Object.assign({}, props), visible: true, pressed: false, listeners: { down: [], up: [] },
    clickable() { return !!(this.props.click_func || this.listeners.down.length || this.listeners.up.length); },
    setProperty(k, v) {
      if (k === prop.MORE) Object.assign(this.props, v);
      else if (k === prop.VISIBLE) this.visible = !!v;
      else this.props[k] = v;
      render(this);
    },
    getProperty(k) { return k === prop.MORE ? Object.assign({}, this.props) : k === prop.VISIBLE ? this.visible : this.props[k]; },
    addEventListener(ev, cb) { if (this.listeners[ev]) this.listeners[ev].push(cb); render(this); },
    removeEventListener(ev, cb) { if (this.listeners[ev]) this.listeners[ev] = this.listeners[ev].filter(f => f !== cb); render(this); }
  };
  if (type === "TEXT" || type === "BUTTON") {
    w.inner = document.createElement("span");
    el.appendChild(w.inner);
  }
  const info = e => { const r = root.getBoundingClientRect(); return { x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) }; };
  el.addEventListener("pointerdown", e => {
    e.preventDefault();
    w.pressed = true; render(w);
    w.listeners.down.slice().forEach(f => { try { f(info(e)); } catch (err) { console.error(err); } });
  });
  const up = (e, inside) => {
    if (!w.pressed) return;
    w.pressed = false;
    if (w.el.isConnected) render(w);
    if (!inside) return;
    w.listeners.up.slice().forEach(f => { try { f(info(e)); } catch (err) { console.error(err); } });
    if (w.props.click_func) { try { w.props.click_func(w); } catch (err) { console.error(err); } }
  };
  el.addEventListener("pointerup", e => up(e, true));
  el.addEventListener("pointerleave", e => up(e, false));
  root.appendChild(el);
  render(w);
  return w;
}

export function deleteWidget(w) {
  if (!w) return;
  if (w.el) w.el.remove();
  const i = delegates.indexOf(w);
  if (i >= 0) delegates.splice(i, 1);
}

// מדידת רוחב טקסט בשורה אחת (כמו בשעון: לפי הגופן שבו הטקסט יוצג)
const ctx2d = document.createElement("canvas").getContext("2d");
export function getTextLayout(text, opt) {
  const size = (opt && opt.text_size) || 20;
  ctx2d.font = size + "px " + FONT;
  return { width: Math.ceil(ctx2d.measureText(String(text)).width), height: Math.ceil(size * 1.25) };
}
export function show() {}

// הסתרה/הצגה של הדף = כיבוי/הדלקה של המסך בשעון
document.addEventListener("visibilitychange", () => {
  delegates.slice().forEach(d => {
    try { (document.hidden ? d.props.pause_call : d.props.resume_call)?.(); } catch (e) { console.error(e); }
  });
});

// ---------- @zos/storage ----------
export class LocalStorage {
  // אותם שמות מפתחות כמו באתר הקודם — כדי שמשתמשים ישמרו את המיקום והזוויות שבחרו
  getItem(k, def) { try { const v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } }
  setItem(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  removeItem(k) { try { localStorage.removeItem(k); } catch (e) {} }
  clear() {}
}

// ---------- @zos/sensor ----------
// סוללה: רק בדפדפנים שתומכים (Chrome). בלי תמיכה — Battery לא מוגדר, והשעון מציג "?"
let batteryLevel = null;
const batteryCbs = [];
if (navigator.getBattery) {
  navigator.getBattery().then(b => {
    const upd = () => { batteryLevel = Math.round(b.level * 100); batteryCbs.forEach(f => { try { f(); } catch (e) {} }); };
    b.addEventListener("levelchange", upd); upd();
  }).catch(() => {});
}
export const Battery = navigator.getBattery ? class {
  getCurrent() { return batteryLevel === null ? 100 : batteryLevel; }
  onChange(cb) { batteryCbs.push(cb); }
  offChange(cb) { const i = batteryCbs.indexOf(cb); if (i >= 0) batteryCbs.splice(i, 1); }
} : undefined;

// GPS מהדפדפן: "A" = יש מיקום, "V" = אין עדיין
export class Geolocation {
  constructor() { this.status = "V"; this.lat = null; this.lon = null; this.cbs = []; this.id = null; }
  start() {
    if (!navigator.geolocation) return;
    this.id = navigator.geolocation.watchPosition(p => {
      this.status = "A"; this.lat = p.coords.latitude; this.lon = p.coords.longitude;
      this.cbs.forEach(f => { try { f(); } catch (e) {} });
    }, () => { this.status = "V"; this.cbs.forEach(f => { try { f(); } catch (e) {} }); }, { enableHighAccuracy: true, maximumAge: 0 });
  }
  stop() { if (this.id !== null && navigator.geolocation) navigator.geolocation.clearWatch(this.id); this.id = null; }
  onChange(cb) { this.cbs.push(cb); }
  offChange(cb) { this.cbs = this.cbs.filter(f => f !== cb); }
  getStatus() { return this.status; }
  getLatitude() { return this.lat; }
  getLongitude() { return this.lon; }
}

// ---------- @zos/interaction ----------
// מקש Esc = כפתור "חזרה" של השעון
export const GESTURE_RIGHT = "right", KEY_BACK = "back", KEY_EVENT_CLICK = "click";
let keyCb = null;
export function onGesture() {}
export function offGesture() {}
export function onKey(o) { keyCb = o && o.callback; }
export function offKey() { keyCb = null; }
addEventListener("keydown", e => { if (e.key === "Escape" && keyCb) keyCb(KEY_BACK, KEY_EVENT_CLICK); });

// ---------- @zos/app ----------
export const SCENE_WATCHFACE = 1, SCENE_AOD = 2;
export function getScene() { return SCENE_WATCHFACE; }
