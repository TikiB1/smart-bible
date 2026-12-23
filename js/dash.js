// Dashboard data shared by the home screen and the always-visible cards: daily verse, spiritual journey, what is waiting
// today (the bell) and today's service time.
import { S, emit, on, appHidden } from './state.js';
import { api } from './api.js';
import { localDailyVerse } from './bibledata.js';
import { serviceNow, serviceTimes } from './music.js';
import { PLANS } from './plans.js';

export const D = { daily: null, journey: null, today: { plans: [], lessons: [], prayers: 0 }, service: null };
let timer = null, dayTimer = null;

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function todaysService() {
  const now = serviceNow();
  if (now) return now;
  const today = DAYS[new Date().getDay()];
  const mins = new Date().getHours() * 60 + new Date().getMinutes();
  return serviceTimes().find(s => String(s.day).toLowerCase().startsWith(today.slice(0, 3)) && toMin(s.time) > mins) || null;
}
function toMin(t) { const m = String(t).match(/(\d{1,2})(?::(\d{2}))?\s*([ap])?/i); if (!m) return 0; let h = +m[1]; if (m[3]?.toLowerCase() === 'p' && h < 12) h += 12; if (m[3]?.toLowerCase() === 'a' && h === 12) h = 0; return h * 60 + +(m[2] || 0); }

export async function loadDaily() {
  try { D.daily = await localDailyVerse(); } catch (e) { console.warn(e); }
  emit('dash', D);
}

// The next unread day of a plan somebody started, unless they already read in it today.
function planToday({ id, days, today }) {
  const p = PLANS.find((x) => x.id === id); if (!p) return null;
  let day = 1; while (days.includes(day)) day++;
  return day > p.days ? null : { id, name: p.name, day, of: p.days, done: today };
}
export const waiting = () => D.today.plans.filter((p) => !p.done).length + D.today.lessons.length;

export async function loadToday() {
  const [today, journey] = await Promise.allSettled([api('/api/today'), api('/api/journey')]);
  if (today.status === 'fulfilled') D.today = { ...today.value, plans: today.value.plans.map(planToday).filter(Boolean) };
  if (journey.status === 'fulfilled') D.journey = journey.value;
  D.service = todaysService();
  emit('dash', D);
}

export async function loadChurch() {
  try { const r = await api('/api/church'); S.church = r.church; D.churchHome = r; emit('church', r); }
  catch (e) { console.warn(e); }
}

export function startDash() {
  loadDaily();
  loadChurch().then(loadToday);
  if (!timer) {
    timer = setInterval(() => { if (!appHidden()) loadToday(); }, 60000);
    on('news', () => loadChurch().then(loadToday));
    on('store', ({ far }) => { if (far) loadToday(); });          // something arrived from another window or device
  }
  // a new day brings a new verse
  if (!dayTimer) {
    let day = new Date().toDateString();
    dayTimer = setInterval(() => { const d = new Date().toDateString(); if (d !== day) { day = d; loadDaily(); } }, 60000);
  }
}

// Record that the user read, prayed, studied... (fills the journey ring).
export async function track(kind, ref = '') {
  try { await api('/api/activity', { method: 'POST', body: { kind, ref: String(ref).slice(0, 60) } }); await loadToday(); }
  catch (e) { console.warn(e); }
}
