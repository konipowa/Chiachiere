// 📅 Calendario della cerchia: eventi, chi partecipa, promemoria e collegamento al calendario del telefono.
let D;
export function initCalendario(deps) { D = deps; }
const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));
const FEED = 'nznwxjxeralilqzohazd.supabase.co/functions/v1/calendario?t=';
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GIORNI = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];
const STATI = { si: '✅ Ci sono', forse: '🤔 Forse', no: '❌ No' };
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtDay = (d) => d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtTime = (d) => d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
function whenText(e) {
  const s = new Date(e.starts_at);
  if (e.all_day) return `${fmtDay(s)} · tutto il giorno`;
  return `${fmtDay(s)} · ${fmtTime(s)}${e.ends_at ? '–' + fmtTime(new Date(e.ends_at)) : ''}`;
}

/* ---------------- dati ---------------- */
async function loadEvents(from, to) {
  const { data } = await D.sb.from('events').select('*, event_rsvp(user_id,status)').eq('circle_id', D.S.circleId)
    .gte('starts_at', from.toISOString()).lt('starts_at', to.toISOString()).order('starts_at');
  return data || [];
}
export async function nextEvent() {
  const { data } = await D.sb.from('events').select('*').eq('circle_id', D.S.circleId).gte('starts_at', new Date(Date.now() - 3 * 3600e3).toISOString()).order('starts_at').limit(1);
  return data?.[0] || null;
}


/* ---------------- ☀️ meteo (Open-Meteo: gratis, senza chiave) ---------------- */
// previsioni a 16 giorni per la città scelta (di base Trieste); si cambia dal giorno selezionato
const WMO = (c) => c === 0 ? ['☀️', 'sereno'] : c <= 2 ? ['🌤️', 'poco nuvoloso'] : c === 3 ? ['☁️', 'nuvoloso'] : c <= 48 ? ['🌫️', 'nebbia']
  : c <= 57 ? ['🌦️', 'pioviggine'] : c <= 67 ? ['🌧️', 'pioggia'] : c <= 77 ? ['🌨️', 'neve'] : c <= 82 ? ['🌦️', 'rovesci'] : c <= 86 ? ['🌨️', 'rovesci di neve'] : ['⛈️', 'temporale'];
const DEF_LOC = { name: 'Trieste', lat: 45.6495, lon: 13.7768 };
const getLoc = () => { try { return JSON.parse(localStorage.getItem('meteo-loc')) || DEF_LOC; } catch { return DEF_LOC; } };
let meteoCache = null;
// "segui la mia posizione": coordinate dal telefono (al massimo ogni 30 minuti) e nome del posto
function gps() { return new Promise((ok, ko) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(ok, ko, { maximumAge: 30 * 60e3, timeout: 8000 }) : ko()); }
async function placeName(lat, lon) {
  try { const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=it`); const j = await r.json(); return j.city || j.locality || j.principalSubdivision || 'dove sei'; } catch { return 'dove sei'; }
}
async function resolveAuto() {
  const loc = getLoc(); if (!loc.auto) return loc;
  try {
    const p = await gps(), lat = +p.coords.latitude.toFixed(2), lon = +p.coords.longitude.toFixed(2);
    if (lat !== loc.lat || lon !== loc.lon || !loc.name || loc.name === 'dove sei') { const nl = { auto: true, lat, lon, name: await placeName(lat, lon) }; localStorage.setItem('meteo-loc', JSON.stringify(nl)); return nl; }
  } catch {}
  return loc.lat != null ? loc : DEF_LOC;
}
async function loadMeteo(force = false) {
  const loc = await resolveAuto(), key = `${loc.lat},${loc.lon}`;
  if (!force && meteoCache && meteoCache.key === key && Date.now() - meteoCache.at < 3600e3) return meteoCache;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&hourly=weather_code,temperature_2m,precipitation_probability&timezone=Europe%2FRome&forecast_days=16`);
    const j = await r.json(), days = {}, hours = {};
    j.daily.time.forEach((t, i) => (days[t] = { code: j.daily.weather_code[i], max: Math.round(j.daily.temperature_2m_max[i]), min: Math.round(j.daily.temperature_2m_min[i]), rain: j.daily.precipitation_probability_max[i], wind: Math.round(j.daily.wind_speed_10m_max[i]) }));
    j.hourly.time.forEach((t, i) => (hours[t] = { code: j.hourly.weather_code[i], temp: Math.round(j.hourly.temperature_2m[i]), rain: j.hourly.precipitation_probability[i] }));
    meteoCache = { key, at: Date.now(), loc, days, hours };
  } catch { meteoCache = meteoCache && meteoCache.key === key ? meteoCache : { key, at: Date.now(), loc, days: {}, hours: {} }; }
  return meteoCache;
}
const meteoLine = (m) => m ? `${WMO(m.code)[0]} ${WMO(m.code)[1]} · ${m.max}° / ${m.min}°${m.rain != null ? ` · 💧 ${m.rain}%` : ''}${m.wind >= 35 ? ` · 💨 ${m.wind} km/h` : ''}` : null;
// meteo all'ora dell'evento (se è nei prossimi giorni)
function eventMeteo(e) {
  if (!meteoCache) return null;
  const s = new Date(e.starts_at), k = dayKey(s);
  if (!e.all_day) { const hk = `${k}T${pad(s.getHours())}:00`, hm = meteoCache.hours[hk]; if (hm) return `${WMO(hm.code)[0]} ${WMO(hm.code)[1]}, ${hm.temp}°${hm.rain ? ` · 💧 ${hm.rain}%` : ''} (a ${meteoCache.loc.name})`; }
  const dm = meteoCache.days[k]; return dm ? meteoLine(dm) + ` (a ${meteoCache.loc.name})` : null;
}
function pickCity(onDone) {
  const res = D.h('div', { class: 'stack', style: 'margin-top:8px' });
  const inp = D.h('input', { class: 'input', placeholder: 'Scrivi una città…', oninput: () => { clearTimeout(inp.t); inp.t = setTimeout(search, 350); } });
  async function search() {
    const q = inp.value.trim(); if (q.length < 2) return fill(res);
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=it&format=json`); const j = await r.json();
      fill(res, (j.results || []).map((c) => D.h('button', { class: 'btn ghost block', style: 'text-align:left', onclick: () => set({ name: c.name, lat: c.latitude, lon: c.longitude }) }, `📍 ${c.name}`, D.h('span', { class: 'muted small' }, ` ${[c.admin1, c.country].filter(Boolean).join(', ')}`))));
      if (!j.results?.length) fill(res, D.h('p', { class: 'muted small' }, 'Nessuna città trovata.'));
    } catch { fill(res, D.h('p', { class: 'muted small' }, 'Senza connessione non riesco a cercare.')); }
  }
  function set(loc) { localStorage.setItem('meteo-loc', JSON.stringify(loc)); D.closeSheet(); D.toast(`☀️ Meteo di ${loc.name}`); onDone(); }
  const cur = getLoc();
  const follow = D.h('button', { class: 'btn block' + (cur.auto ? '' : ' ghost'), onclick: async () => {
    follow.disabled = true; follow.textContent = '📍 Cerco dove sei…';
    try { const p = await gps(), lat = +p.coords.latitude.toFixed(2), lon = +p.coords.longitude.toFixed(2); set({ auto: true, lat, lon, name: await placeName(lat, lon) }); }
    catch { follow.disabled = false; follow.textContent = '📍 Segui la mia posizione'; D.toast('Non riesco a sapere dove sei: controlla il permesso della posizione'); }
  } }, cur.auto ? `📍 Segui la mia posizione ✓ (${cur.name})` : '📍 Segui la mia posizione');
  D.openSheet(D.h('div', {}, D.h('h2', { style: 'margin-top:0' }, '☀️ Meteo di dove?'),
    D.h('p', { class: 'muted small', style: 'margin:0 0 10px' }, `Adesso: ${cur.auto ? '📍 la tua posizione (' + cur.name + ')' : cur.name}`),
    follow, D.h('p', { class: 'muted small center', style: 'margin:6px 0 12px' }, 'Si aggiorna da solo quando ti sposti. Oppure scegli una città:'), inp,
    res));
  setTimeout(() => inp.focus(), 200);
}

/* ---------------- calendario (schermata) ---------------- */
let view = null;
export async function openCalendario(focusId = null) {
  closeView();
  const root = D.h('div', { class: 'chess-root cal-root' });
  document.body.append(root); document.body.style.overflow = 'hidden';
  const today = new Date(); let month = new Date(today.getFullYear(), today.getMonth(), 1), sel = dayKey(today);
  let events = [], upcoming = [];
  const main = D.h('div', { class: 'cal-main' });
  fill(root, D.h('div', { class: 'cg-top' }, D.h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: closeView }, '✕'),
    D.h('div', { class: 'cg-title' }, D.h('b', {}, '📅 Calendario'), D.h('span', {}, D.S.circles.find((c) => c.id === D.S.circleId)?.name || '')),
    D.h('div', { class: 'row', style: 'gap:6px' }, D.h('button', { class: 'topo-x', 'aria-label': 'Meteo di dove?', title: 'Meteo di dove?', onclick: () => pickCity(() => loadMeteo(true).then(() => view?.reload())) }, '🌤️'),
    D.h('button', { class: 'topo-x', 'aria-label': 'Collega il telefono', title: 'Collega al calendario del telefono', onclick: openCollega }, '🔗'))), main);

  async function reload() {
    const from = new Date(month.getFullYear(), month.getMonth(), 1 - 7), to = new Date(month.getFullYear(), month.getMonth() + 1, 8);
    [events, upcoming] = await Promise.all([loadEvents(from, to), loadEvents(new Date(Date.now() - 3 * 3600e3), new Date(Date.now() + 120 * 864e5))]);
    render();
    if (!meteoCache || Date.now() - meteoCache.at > 3600e3 || meteoCache.key !== `${getLoc().lat},${getLoc().lon}`) loadMeteo().then(() => view && render());
  }
  // 🎂 compleanni dei membri (giorno e mese) per il mese mostrato e i prossimi
  const compleanni = (y, m) => (D.compleanni?.() ? [...D.S.members.values()].filter((p) => p.compleanno && +p.compleanno.slice(0, 2) === m + 1).map((p) => ({ p, k: `${y}-${p.compleanno}` })) : []);
  function prossimiComple() {
    if (!D.compleanni?.()) return [];
    const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
    return [...D.S.members.values()].filter((p) => p.compleanno).map((p) => { let d = new Date(oggi.getFullYear(), +p.compleanno.slice(0, 2) - 1, +p.compleanno.slice(3)); if (d < oggi) d = new Date(oggi.getFullYear() + 1, d.getMonth(), d.getDate()); return { p, d }; })
      .sort((a, b) => a.d - b.d).filter((x) => x.d - oggi < 60 * 864e5);
  }
  function render() {
    const first = new Date(month.getFullYear(), month.getMonth(), 1), offset = (first.getDay() + 6) % 7;
    const bday = new Map(); for (const b of compleanni(month.getFullYear(), month.getMonth())) { if (!bday.has(b.k)) bday.set(b.k, []); bday.get(b.k).push(b.p); }
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const byDay = new Map();
    for (const e of events) { const k = dayKey(new Date(e.starts_at)); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(e); }
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(D.h('span'));
    for (let d = 1; d <= days; d++) {
      const date = new Date(month.getFullYear(), month.getMonth(), d), k = dayKey(date), evs = byDay.get(k) || [];
      const mine = evs.some((e) => e.event_rsvp.some((r) => r.user_id === D.S.me.id && r.status !== 'no'));
      cells.push(D.h('button', { class: 'cal-day' + (k === dayKey(today) ? ' today' : '') + (k === sel ? ' sel' : '') + (evs.length ? ' has' : ''), onclick: () => { sel = k; render(); } },
        D.h('span', {}, d), bday.has(k) ? D.h('em', { class: 'cal-bday' }, '🎂') : null, meteoCache?.days[k] ? D.h('em', { class: 'cal-wx' }, WMO(meteoCache.days[k].code)[0]) : null, evs.length ? D.h('i', { class: 'cal-dot' + (mine ? ' mine' : '') }, evs.length > 1 ? evs.length : '') : null));
    }
    const dayEvs = byDay.get(sel) || [];
    const selDate = new Date(sel + 'T12:00:00');
    fill(main,
      D.h('div', { class: 'card cal-card' },
        D.h('div', { class: 'cal-head' },
          D.h('button', { class: 'btn round ghost small-round', 'aria-label': 'Mese prima', onclick: () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); reload(); } }, '‹'),
          D.h('b', {}, `${MESI[month.getMonth()]} ${month.getFullYear()}`),
          D.h('button', { class: 'btn round ghost small-round', 'aria-label': 'Mese dopo', onclick: () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); reload(); } }, '›')),
        D.h('div', { class: 'cal-grid' }, GIORNI.map((g) => D.h('span', { class: 'cal-wd' }, g)), cells)),
      D.h('div', { class: 'row', style: 'align-items:center;margin:4px 2px 4px' }, D.h('h3', { style: 'margin:0;flex:1' }, fmtDay(selDate)),
        D.h('button', { class: 'btn small', onclick: () => editEvent(null, sel) }, '➕ Evento')),
      D.h('div', { class: 'cal-meteo' }, D.h('div', { class: 'cal-meteo-t' }, meteoCache?.days[sel] ? meteoLine(meteoCache.days[sel]) : meteoCache ? 'Previsioni non ancora disponibili per questo giorno' : 'Carico il meteo…'),
        D.h('button', { class: 'cal-meteo-loc', onclick: () => pickCity(() => loadMeteo(true).then(render)) }, `${getLoc().auto ? '📍' : '🏙️'} ${getLoc().name}`, D.h('b', {}, 'Cambia'))),
      (bday.get(sel) || []).map((p) => D.h('div', { class: 'cal-bday-row' }, D.avatarEl(p, 'sm'), D.h('div', { style: 'flex:1' }, D.h('b', {}, `🎂 Compleanno di ${p.id === D.S.me.id ? 'te!' : p.username}`), D.h('div', { class: 'small muted' }, 'Tutto il giorno')),
        p.id !== D.S.me.id && sel === dayKey(today) ? D.h('button', { class: 'btn small', onclick: async () => { await D.sb.from('messages').insert({ circle_id: D.S.circleId, user_id: D.S.me.id, body: `🎂🎉 Tanti auguri ${p.username}! 🥳` }); D.toast('🎉 Auguri mandati!'); } }, '🎉 Auguri') : null)),
      dayEvs.length ? D.h('div', { class: 'stack' }, dayEvs.map(eventRow)) : (bday.get(sel) || []).length ? null : D.h('p', { class: 'muted small', style: 'margin:0 2px 12px' }, 'Niente in programma questo giorno.'),
      prossimiComple().length ? D.h('div', { class: 'cal-bday-next' }, D.h('b', {}, '🎂 Prossimi compleanni'), ...prossimiComple().slice(0, 5).map((x) => D.h('div', { class: 'row', style: 'gap:8px;align-items:center' }, D.avatarEl(x.p, 'sm'), D.h('span', { style: 'flex:1' }, x.p.id === D.S.me.id ? 'Tu' : x.p.username), D.h('small', { class: 'muted' }, x.d.toDateString() === new Date().toDateString() ? 'oggi! 🎉' : x.d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }))))) : null,
      D.h('h3', { style: 'margin:18px 2px 8px' }, '🔜 Prossimi eventi'),
      upcoming.length ? D.h('div', { class: 'stack' }, upcoming.slice(0, 15).map((e) => eventRow(e, true))) : D.h('p', { class: 'muted small', style: 'margin:0 2px' }, 'Nessun evento in arrivo. Crea il primo con ➕!'),
      D.h('button', { class: 'btn ghost block', style: 'margin-top:16px', onclick: openCollega }, '🔗 Collega al calendario del telefono'));
  }
  function eventRow(e, withDate) {
    const s = new Date(e.starts_at), si = e.event_rsvp.filter((r) => r.status === 'si').length, my = e.event_rsvp.find((r) => r.user_id === D.S.me.id)?.status;
    return D.h('button', { class: 'cal-ev', onclick: () => openEvent(e.id) },
      D.h('div', { class: 'cal-ev-time' }, withDate ? D.h('b', {}, s.getDate()) : null, withDate ? D.h('small', {}, MESI[s.getMonth()].slice(0, 3)) : D.h('b', {}, e.all_day ? 'tutto il g.' : fmtTime(s))),
      D.h('div', { style: 'flex:1;min-width:0;text-align:left' }, D.h('b', { class: 'file-name' }, e.title),
        D.h('div', { class: 'small muted' }, [withDate && !e.all_day ? fmtTime(s) : null, e.place ? '📍 ' + e.place : null, `✅ ${si}`].filter(Boolean).join(' · '))),
      my ? D.h('span', { class: 'cal-my ' + my }, my === 'si' ? '✅' : my === 'forse' ? '🤔' : '❌') : D.h('span', { class: 'cal-my' }, '❔'));
  }
  view = { root, reload, stop: () => {} };
  await reload();
  if (focusId) openEvent(focusId);
}
function closeView() { if (!view) return; view.root.remove(); view = null; document.body.style.overflow = ''; }
export function refreshCalendario(eventId) {
  if (view) view.reload();
  const set = cards.get(eventId);
  if (set) for (const el of [...set]) { if (!el.isConnected) set.delete(el); else fillCard(el, eventId); }
}

/* ---------------- dettaglio evento ---------------- */
export async function openEvent(id) {
  const { data: e } = await D.sb.from('events').select('*, event_rsvp(user_id,status)').eq('id', id).maybeSingle();
  if (!e) return D.toast('Evento non trovato (forse è stato cancellato)');
  if (Date.parse(e.starts_at) - Date.now() < 16 * 864e5 && Date.parse(e.starts_at) > Date.now() - 864e5) await Promise.race([loadMeteo(), new Promise((r) => setTimeout(r, 1500))]);
  const me = D.S.me.id, my = e.event_rsvp.find((r) => r.user_id === me)?.status;
  const answer = async (st) => {
    const q = my === st ? D.sb.from('event_rsvp').delete().eq('event_id', id).eq('user_id', me)
      : D.sb.from('event_rsvp').upsert({ event_id: id, user_id: me, status: st, updated_at: new Date().toISOString() });
    const { error } = await q; if (error) return D.toast(D.errMsg(error));
    D.toast(st === 'si' && my !== st ? 'Ci sei! ✅' : 'Fatto'); refreshCalendario(id); openEvent(id);
  };
  const list = (st) => e.event_rsvp.filter((r) => r.status === st).map((r) => D.person(r.user_id).username);
  D.openSheet(D.h('div', {},
    D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, '📅 ' + e.title), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
    D.h('p', { style: 'margin:8px 0 2px;font-weight:700' }, '🕐 ' + whenText(e)),
    eventMeteo(e) ? D.h('p', { style: 'margin:2px 0' }, eventMeteo(e)) : null,
    e.place ? D.h('p', { style: 'margin:2px 0' }, '📍 ', D.h('a', { href: 'https://maps.google.com/?q=' + encodeURIComponent(e.place), target: '_blank', rel: 'noopener' }, e.place)) : null,
    e.notes ? D.h('p', { class: 'small', style: 'white-space:pre-wrap;margin:6px 0' }, e.notes) : null,
    D.h('p', { class: 'small muted', style: 'margin:4px 0 10px' }, `Creato da ${D.person(e.created_by).username}`),
    D.h('div', { class: 'row', style: 'gap:6px' }, Object.entries(STATI).map(([k, l]) => D.h('button', { class: 'btn small ' + (my === k ? '' : 'ghost'), style: 'flex:1', onclick: () => answer(k) }, l))),
    D.h('div', { class: 'card', style: 'margin-top:10px' }, Object.keys(STATI).map((k) => list(k).length ? D.h('div', { class: 'small', style: 'margin:3px 0' }, D.h('b', {}, `${STATI[k]} (${list(k).length}): `), list(k).join(', ')) : null),
      !e.event_rsvp.length ? D.h('div', { class: 'small muted' }, 'Ancora nessuna risposta.') : null),
    D.h('div', { class: 'row', style: 'gap:6px;margin-top:10px' },
      D.h('a', { class: 'btn ghost small', style: 'flex:1', href: googleLink(e), target: '_blank', rel: 'noopener' }, '📆 Google'),
      D.h('button', { class: 'btn ghost small', style: 'flex:1', onclick: () => downloadIcs(e) }, '🍏 iPhone / altro')),
    D.h('p', { class: 'muted small center', style: 'margin:6px 0 0' }, 'Aggiunge solo questo evento. Per averli tutti in automatico usa 🔗 Collega.'),
    e.created_by === me ? D.h('div', { class: 'row', style: 'gap:6px;margin-top:12px' },
      D.h('button', { class: 'btn plain small', style: 'flex:1', onclick: () => editEvent(e) }, '✏️ Modifica'),
      D.h('button', { class: 'btn plain small', style: 'flex:1', onclick: async () => {
        if (!(await D.askConfirm('🗑️ Cancellare l\'evento?', 'Sparisce per tutti, anche dai calendari collegati.', 'Sì, cancella'))) return;
        const { error } = await D.sb.from('events').delete().eq('id', id); if (error) return D.toast(D.errMsg(error));
        D.closeSheet(); D.toast('Evento cancellato'); refreshCalendario(id);
      } }, '🗑️ Cancella')) : null));
}
const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
function googleLink(e) {
  const s = new Date(e.starts_at);
  let dates;
  if (e.all_day) { const a = dayKey(s).replace(/-/g, ''), b = dayKey(new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1)).replace(/-/g, ''); dates = `${a}/${b}`; }
  else dates = `${icsDate(s)}/${icsDate(e.ends_at || s.getTime() + 3600e3)}`;
  const p = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates, details: (e.notes || '') + '\n\nDa Chiacchiere', location: e.place || '' });
  return 'https://calendar.google.com/calendar/render?' + p;
}
function downloadIcs(e) {
  const esc = (t) => (t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const s = new Date(e.starts_at);
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Chiacchiere//IT', 'BEGIN:VEVENT', `UID:${e.id}@chiacchiere`, `DTSTAMP:${icsDate(new Date())}`];
  if (e.all_day) L.push(`DTSTART;VALUE=DATE:${dayKey(s).replace(/-/g, '')}`, `DTEND;VALUE=DATE:${dayKey(new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1)).replace(/-/g, '')}`);
  else L.push(`DTSTART:${icsDate(s)}`, `DTEND:${icsDate(e.ends_at || s.getTime() + 3600e3)}`);
  L.push(`SUMMARY:${esc(e.title)}`);
  if (e.place) L.push(`LOCATION:${esc(e.place)}`);
  if (e.notes) L.push(`DESCRIPTION:${esc(e.notes)}`);
  L.push('END:VEVENT', 'END:VCALENDAR');
  const blob = new Blob([L.join('\r\n')], { type: 'text/calendar' });
  const a = D.h('a', { href: URL.createObjectURL(blob), download: (e.title.replace(/[^\w]+/g, '_') || 'evento') + '.ics' });
  document.body.append(a); a.click(); a.remove();
}

/* ---------------- nuovo / modifica ---------------- */
export function editEvent(e = null, dayStr = null) {
  const s = e ? new Date(e.starts_at) : null;
  const title = D.h('input', { class: 'input', maxlength: 120, placeholder: 'Es. Pizza da Mario, Calcetto, Compleanno…', value: e?.title || '' });
  const day = D.h('input', { class: 'input', type: 'date', value: s ? dayKey(s) : dayStr || dayKey(new Date()) });
  const t1 = D.h('input', { class: 'input', type: 'time', value: s && !e.all_day ? fmtTime(s) : '20:00' });
  const t2 = D.h('input', { class: 'input', type: 'time', value: e?.ends_at ? fmtTime(new Date(e.ends_at)) : '' });
  const allDay = D.h('input', { type: 'checkbox' }); allDay.checked = !!e?.all_day;
  const times = D.h('div', { class: 'row', style: 'gap:8px' }, D.h('div', { style: 'flex:1' }, D.h('label', {}, 'Inizio'), t1), D.h('div', { style: 'flex:1' }, D.h('label', {}, 'Fine (se vuoi)'), t2));
  allDay.onchange = () => { times.style.display = allDay.checked ? 'none' : ''; };
  allDay.onchange();
  const place = D.h('input', { class: 'input', maxlength: 200, placeholder: 'Dove? (se vuoi)', value: e?.place || '' });
  const notes = D.h('textarea', { class: 'input', maxlength: 1000, rows: 3, placeholder: 'Note (se vuoi)' }, e?.notes || '');
  const err = D.h('div', { class: 'error' });
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, e ? '✏️ Modifica evento' : '➕ Nuovo evento'), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
    D.h('div', { class: 'field', style: 'margin-top:10px' }, D.h('label', {}, 'Cosa'), title),
    D.h('div', { class: 'field' }, D.h('label', {}, 'Giorno'), day),
    D.h('label', { class: 'row', style: 'gap:8px;margin:4px 0 10px;font-weight:700' }, allDay, 'Tutto il giorno'),
    times, D.h('div', { class: 'field', style: 'margin-top:10px' }, D.h('label', {}, 'Dove'), place),
    D.h('div', { class: 'field' }, D.h('label', {}, 'Note'), notes), err,
    D.h('button', { class: 'btn block', onclick: async () => {
      err.textContent = '';
      if (!title.value.trim()) return (err.textContent = 'Scrivi cosa si fa.');
      if (!day.value) return (err.textContent = 'Scegli il giorno.');
      const start = new Date(`${day.value}T${allDay.checked ? '00:00' : t1.value || '20:00'}:00`);
      let end = null;
      if (!allDay.checked && t2.value) { end = new Date(`${day.value}T${t2.value}:00`); if (end <= start) end = new Date(end.getTime() + 864e5); }
      if (e) {
        const { error } = await D.sb.from('events').update({ title: title.value.trim(), starts_at: start.toISOString(), ends_at: end?.toISOString() || null, all_day: allDay.checked,
          place: place.value.trim() || null, notes: notes.value.trim() || null, reminded: start.getTime() < Date.now() }).eq('id', e.id);
        if (error) return (err.textContent = D.errMsg(error));
        D.closeSheet(); D.toast('Evento aggiornato ✓'); refreshCalendario(e.id);
      } else {
        const { data, error } = await D.sb.rpc('event_create', { p_circle: D.S.circleId, p_title: title.value, p_start: start.toISOString(), p_end: end?.toISOString() || null,
          p_all_day: allDay.checked, p_place: place.value, p_notes: notes.value });
        if (error) return (err.textContent = D.errMsg(error));
        D.closeSheet(); D.toast('Evento creato! È anche in chat 📅'); refreshCalendario(data);
      }
    } }, e ? '💾 Salva' : '📅 Crea l\'evento')));
  if (!e) setTimeout(() => title.focus(), 300);
}

/* ---------------- collegamento al telefono ---------------- */
export async function openCollega() {
  const box = D.h('div', {}, D.h('p', { class: 'muted' }, 'Preparo il tuo link…'));
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, '🔗 Calendario del telefono'), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')), box));
  const { data, error } = await D.sb.rpc('my_cal_token');
  if (error || !data?.[0]) return fill(box, D.h('p', { class: 'error' }, D.errMsg(error || { message: 'Non riesco a creare il link' })));
  let { token, solo_miei } = data[0];
  const https = 'https://' + FEED + token, webcal = 'webcal://' + FEED + token;
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function draw() {
    fill(box,
      D.h('p', { class: 'small', style: 'margin-top:8px' }, 'Collegalo una volta sola: gli eventi delle tue cerchie compaiono da soli nel calendario del telefono, con l\'avviso un\'ora prima.'),
      D.h('div', { class: 'seg', style: 'margin:8px 0 12px' },
        D.h('button', { class: solo_miei ? 'on' : '', onclick: () => setSolo(true) }, '✅ Solo dove partecipo'),
        D.h('button', { class: !solo_miei ? 'on' : '', onclick: () => setSolo(false) }, '📅 Tutti gli eventi')),
      D.h('div', { class: 'card' }, D.h('b', {}, '🍏 iPhone'),
        D.h('a', { class: 'btn block', style: 'margin-top:8px', href: webcal }, '➕ Aggiungi al Calendario di iPhone'),
        D.h('p', { class: 'small muted', style: 'margin:6px 0 0' }, 'Si apre il Calendario: tocca "Iscriviti" e poi "Aggiungi". Si aggiorna da solo.')),
      D.h('div', { class: 'card' }, D.h('b', {}, '📆 Google Calendar (Android)'),
        D.h('a', { class: 'btn block ' + (isIos ? 'ghost' : ''), style: 'margin-top:8px', href: 'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(webcal), target: '_blank', rel: 'noopener' }, '➕ Aggiungi a Google Calendar'),
        D.h('p', { class: 'small muted', style: 'margin:6px 0 0' }, 'Si apre Google Calendar: conferma con "Aggiungi". Google si aggiorna con calma (anche qualche ora), quindi un evento nuovo può arrivare in ritardo.')),
      D.h('details', { class: 'small' }, D.h('summary', {}, 'Altri calendari (Outlook, ecc.)'),
        D.h('p', {}, 'Aggiungi un calendario "da URL / da Internet" e incolla questo link:'),
        D.h('div', { class: 'invite-code', style: 'font-size:.7rem;word-break:break-all;letter-spacing:0' }, https),
        D.h('button', { class: 'btn ghost small', style: 'margin-top:6px', onclick: async () => { try { await navigator.clipboard.writeText(https); D.toast('Link copiato 📋'); } catch { D.toast('Tieni premuto sul link per copiarlo'); } } }, '📋 Copia')),
      D.h('p', { class: 'muted small', style: 'margin-top:10px' }, '🔒 Il link è personale: non darlo ad altri.'));
  }
  async function setSolo(v) {
    const { error } = await D.sb.from('cal_tokens').update({ solo_miei: v }).eq('user_id', D.S.me.id);
    if (error) return D.toast(D.errMsg(error));
    solo_miei = v; draw(); D.toast(v ? 'Solo gli eventi a cui partecipi' : 'Tutti gli eventi delle tue cerchie');
  }
  draw();
}

/* ---------------- scheda in chat ---------------- */
const cards = new Map();
export function eventChatCard(id) {
  const box = D.h('div', { class: 'chess-card' }, D.h('p', { class: 'muted small' }, '📅 Carico l\'evento…'));
  if (!cards.has(id)) cards.set(id, new Set());
  cards.get(id).add(box); fillCard(box, id);
  return box;
}
async function fillCard(box, id) {
  const { data: e } = await D.sb.from('events').select('*, event_rsvp(user_id,status)').eq('id', id).maybeSingle();
  if (!e) return fill(box, D.h('p', { class: 'muted small' }, '📅 Evento cancellato'));
  const s = new Date(e.starts_at), my = e.event_rsvp.find((r) => r.user_id === D.S.me.id)?.status;
  const si = e.event_rsvp.filter((r) => r.status === 'si').map((r) => D.person(r.user_id).username);
  fill(box, D.h('div', { class: 'pool-card-body' },
      D.h('div', { class: 'cal-big' }, D.h('small', {}, MESI[s.getMonth()].slice(0, 3)), D.h('b', {}, s.getDate()), D.h('small', {}, e.all_day ? '' : fmtTime(s))),
      D.h('div', { class: 'cc-side' }, D.h('b', {}, e.title), e.place ? D.h('div', { class: 'small muted' }, '📍 ' + e.place) : null,
        D.h('div', { class: 'small', style: 'margin-top:4px' }, si.length ? `✅ ${si.join(', ')}` : 'Ancora nessuno ha detto "ci sono"'))),
    D.h('div', { class: 'row', style: 'gap:6px;margin-top:8px' },
      ['si', 'forse', 'no'].map((k) => D.h('button', { class: 'btn small ' + (my === k ? '' : 'ghost'), onclick: async () => {
        const { error } = await D.sb.from('event_rsvp').upsert({ event_id: id, user_id: D.S.me.id, status: k, updated_at: new Date().toISOString() });
        if (error) return D.toast(D.errMsg(error)); fillCard(box, id);
      } }, STATI[k].split(' ')[0])),
      D.h('button', { class: 'btn small plain', onclick: () => openEvent(id) }, 'Dettagli')));
}
