(() => {
"use strict";
const D = window.SITE_DATA, S = D.site;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fa = n => Number(n).toLocaleString("fa-IR");
const money = n => fa(n) + " تومان";
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("rh_" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("rh_" + k, JSON.stringify(v)); } catch {} }
};
let toastTimer;
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 2500); }
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast("کپی شد"); }
  catch { modal(`<h2>متن را کپی کنید</h2><textarea rows="10">${esc(text)}</textarea>`); }
}
function modal(html) { $("#modalBody").innerHTML = html; const m = $("#modal"); if (!m.open) m.showModal(); }
$("#modal .x").onclick = () => $("#modal").close();
const cover = (img, icon) => img ? `<div class="cover" style="background-image:url('${esc(encodeURI(img))}')"></div>` : `<div class="cover">${icon}</div>`;
const today = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
const iso = d => d.toISOString().slice(0, 10);

/* ---------- فهرست ---------- */
const PAGES = [
  ["home","خانه","🏠"],["prayers","ادعیه و زیارات","📖"],["shop","فروشگاه","🛍"],["maddahi","مداحی","🎙"],
  ["calendar","تقویم و اوقات","🗓"],["salawat","صلوات‌شمار","📿"],["clips","نماهنگ","🎬"],["gallery","گالری","🖼"],["books","کتابخانه","📚"],
  ["news","اخبار و کانال","📰"],["contact","پیشنهاد و پشتیبانی","✉️"],["search","جست‌وجو","🔎"],["saved","ذخیره‌ها","⭐"],["occasions","مناسبت‌ها","🕌"],["facts","دانستنی‌ها","💡"],["ask","پرسش و پاسخ","❓"],["polls","نظرسنجی","📊"],["nazr","نذر صلوات","🤲"],["months","ماه‌های قمری","🌙"],["magazine","نشریه","📔"],["kits","مناسبت‌نامه","📝"],["martyrs","شهدا","🌷"],["account","حساب من","👤"],["admin","مدیریت محتوا","⚙️"],["manage","داشبورد مدیر","📊"]
];
let cart = store.get("cart", []).filter(c => D.products.some(p => p.id === c.id));
const saveCart = () => { store.set("cart", cart); drawNav(); };
// بخش‌های فهرست؛ صفحه‌های هر گروه بالای همان صفحه به‌صورت دکمه می‌آیند
const GROUPS = [["خانه","🏠",["home"]],["فروشگاه","🛍",["shop"]],["ادعیه و زیارات","📖",["prayers"]],["تقویم و اذان","🗓",["calendar"]],["شهدا","🌷",["martyrs"]],
  ["صلوات و نذر","📿",["salawat"]],["مداحی","🎙",["maddahi"]],["نماهنگ","🎬",["clips"]],["گالری","🖼",["gallery"]],["اخبار","📰",["news"]],["کتاب","📚",["books","magazine","facts"]],
  ["ذخیره‌ها","⭐",["saved"]],["ارتباط با ما","✉️",["contact","ask","polls"]],["حساب من","👤",["account"]],["مدیریت محتوا","⚙️",["admin"]],["داشبورد مدیر","📊",["manage"]]];
const label = id => PAGES.find(p => p[0] === id)[1];
function drawNav() {
  const cur = route().page, n = cart.reduce((a, c) => a + c.qty, 0);
  $("#nav").innerHTML = GROUPS.map(([name, icon, ids]) =>
    `<a href="#${ids[0]}" ${ids.includes(cur) ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon}</span>${name}${ids[0] === "shop" && n ? `<span class="count">${fa(n)}</span>` : ""}</a>`).join("");
  const ids = GROUPS.find(g => g[2].includes(cur))?.[2] || [];
  $("#subnav").innerHTML = ids.length > 1 ? ids.map(id => `<a href="#${id}" ${id === cur ? 'aria-current="page"' : ""}>${label(id)}</a>`).join("") : "";
}
function setMenu(open) { $("#side").classList.toggle("open", open); $("#scrim").hidden = !open; $("#menuBtn").setAttribute("aria-expanded", open); }
$("#menuBtn").onclick = () => setMenu(!$("#side").classList.contains("open"));
$("#scrim").onclick = () => setMenu(false);
addEventListener("keydown", e => e.key === "Escape" && setMenu(false));

/* ---------- جست‌وجو ---------- */
const norm = s => String(s).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\u064B-\u065F\u0670]/g, "").toLowerCase();
$("#q").oninput = e => {
  const q = norm(e.target.value.trim()), box = $("#results");
  box.hidden = !q; if (!q) return;
  const hits = [
    ...D.prayers.map(p => [p.title, "prayers/" + p.id]), ...D.products.map(p => [p.title, "shop/" + p.id]),
    ...D.news.map(n => [n.title, "news"])
  ].filter(h => norm(h[0]).includes(q)).slice(0, 8);
  box.innerHTML = (hits.length ? hits.map(h => `<a href="#${h[1]}">${esc(h[0])}</a>`).join("") : "نتیجه‌ای پیدا نشد.") + `<a href="#search">جست‌وجوی پیشرفته</a>`;
};
$("#results").onclick = () => { $("#q").value = ""; $("#results").hidden = true; setMenu(false); };

/* ---------- پخش‌کننده (بیرون از صفحه‌هاست، با تعویض صفحه قطع نمی‌شود) ---------- */
const audio = $("#audio");
let current = -1, repeat = false;
const blobs = {};
function ambient(i) { // نوای زمینه ساختگی
  if (blobs[i]) return blobs[i];
  const sr = 16000, dur = 14, n = sr * dur, v = new DataView(new ArrayBuffer(44 + n * 2));
  const str = (o, s) => [...s].forEach((c, k) => v.setUint8(o + k, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
  const f = [[220,277.18,329.63,440],[196,246.94,293.66,392],[246.94,293.66,369.99,493.88]][i % 3];
  const w = (hz, t) => Math.sin(2 * Math.PI * hz * t);
  for (let k = 0; k < n; k++) {
    const t = k / sr, step = Math.floor(t / 3.5) % 4, b = f[step], env = Math.min(1, t / 1.5, (dur - t) / 1.5);
    const s = w(b,t)*.38 + w(b*1.5,t)*.18 + w(f[(step+1)%4],t)*.22*(.55+.45*w(.25,t)) + w(b*.5,t)*.22;
    v.setInt16(44 + k * 2, Math.max(-1, Math.min(1, s * env * .45)) * 32767, true);
  }
  return blobs[i] = URL.createObjectURL(new Blob([v], {type:"audio/wav"}));
}
const PL = [{title:"مداحی امام حسین (ع)", artist:"", file:"music/imam-hossein.mp3"}, ...D.tracks.filter(t => t.file && t.file !== "music/imam-hossein.mp3")];
const loaded = fetch("media.php").then(r => r.json()).then(m => (m.audio || []).forEach(f => PL.push({title:f.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "), artist:"", file:"uploads/audio/" + encodeURIComponent(f)}))).catch(() => {});
function playTrack(i) {
  if (!PL.length) return toast("هنوز فایلی برای پخش نیست");
  current = (i + PL.length) % PL.length;
  const t = PL[current];
  audio.src = t.file;
  $("#pTitle").textContent = t.title;
  audio.play().catch(() => toast(t.file ? `فایل ${t.file} پیدا نشد` : "پخش ممکن نشد"));
}
$("#pPlay").onclick = () => current < 0 ? playTrack(0) : audio.paused ? audio.play().catch(() => toast("فایل صوتی پیدا نشد")) : audio.pause();
let shuffle = false;
const next = () => playTrack(shuffle && PL.length > 1 ? (current + 1 + Math.floor(Math.random() * (PL.length - 1))) % PL.length : current + 1);
$("#pNext").onclick = next;
$("#pShuffle").onclick = e => { shuffle = !shuffle; e.currentTarget.setAttribute("aria-pressed", shuffle); };
$("#pList").onclick = () => {
  modal(`<h2>فهرست پخش</h2><div class="stack">${PL.map((t, i) => `<button data-t="${i}" aria-current="${i === current}">${esc(t.title)}</button>`).join("")}</div>`);
  $$("#modalBody [data-t]").forEach(b => b.onclick = () => { playTrack(+b.dataset.t); $("#modal").close(); });
};
$("#pPrev").onclick = () => playTrack(current < 0 ? -1 : current - 1);
$("#pRepeat").onclick = e => { repeat = !repeat; audio.loop = repeat; e.currentTarget.setAttribute("aria-pressed", repeat); };
audio.onplay = () => $("#pPlay").textContent = "⏸";
audio.onpause = () => $("#pPlay").textContent = "▶";
audio.onended = next;
audio.ontimeupdate = () => $("#pSeek").value = audio.duration ? audio.currentTime / audio.duration * 100 : 0;
$("#pSeek").oninput = e => { if (audio.duration) audio.currentTime = e.target.value / 100 * audio.duration; };

/* ---------- تقویم ---------- */
const JM = ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
const WD = ["ش","ی","د","س","چ","پ","ج"];
const parts = cal => { const f = new Intl.DateTimeFormat("en-US-u-ca-" + cal, {year:"numeric",month:"numeric",day:"numeric",timeZone:"UTC"});
  return d => { const o = {}; f.formatToParts(d).forEach(p => o[p.type] = parseInt(p.value, 10)); return {y:o.year, m:o.month, d:o.day}; }; };
const jal = parts("persian"), hijRaw = parts("islamic-civil");
const addDays = (d, n) => new Date(+d + n * 864e5);
const hij = d => hijRaw(addDays(d, S.hijriOffset || 0));
const JOCC = {"1-1":["عید نوروز",1],"1-2":["نوروز",1],"1-3":["نوروز",1],"1-4":["نوروز",1],"1-12":["روز جمهوری اسلامی",1],"1-13":["روز طبیعت",1],"3-14":["رحلت امام خمینی (ره)",1],"3-15":["قیام ۱۵ خرداد",1],"11-22":["پیروزی انقلاب اسلامی",1],"12-29":["ملی شدن صنعت نفت",1]};
const HOCC = {"1-9":["تاسوعای حسینی",1],"1-10":["عاشورای حسینی",1],"2-5":["شهادت حضرت رقیه (س)"],"2-20":["اربعین حسینی",1],"2-28":["رحلت پیامبر (ص) و شهادت امام حسن (ع)",1],"3-8":["شهادت امام حسن عسکری (ع)",1],"3-17":["ولادت پیامبر (ص) و امام صادق (ع)",1],"6-3":["شهادت حضرت فاطمه (س)",1],"6-20":["ولادت حضرت فاطمه (س)"],"7-13":["ولادت امام علی (ع)",1],"7-27":["مبعث",1],"8-3":["ولادت امام حسین (ع)"],"8-4":["ولادت حضرت عباس (ع)"],"8-15":["نیمه شعبان",1],"9-19":["ضربت خوردن امام علی (ع)"],"9-21":["شهادت امام علی (ع)",1],"10-1":["عید فطر",1],"10-25":["شهادت امام صادق (ع)",1],"11-11":["ولادت امام رضا (ع)"],"12-10":["عید قربان",1],"12-18":["عید غدیر",1]};
function occasions(d) {
  const j = jal(d), h = hij(d), out = [];
  if (JOCC[`${j.m}-${j.d}`]) out.push(JOCC[`${j.m}-${j.d}`]);
  if (HOCC[`${h.m}-${h.d}`]) out.push(HOCC[`${h.m}-${h.d}`]);
  // آخر صفر (۲۹ یا ۳۰): شهادت امام رضا (ع)
  if (h.m === 2 && hij(addDays(d, 1)).m === 3) out.push(["شهادت امام رضا (ع)", 1]);
  return out;
}
function fromJalali(y, m, d) { // تبدیل با جست‌وجو حول تاریخ تقریبی
  let t = new Date(Date.UTC(y + 621, 2, 21));
  t = addDays(t, (m <= 7 ? (m - 1) * 31 : (m - 1) * 30 + 6) + d - 1);
  for (let k = -3; k <= 3; k++) { const c = addDays(t, k), j = jal(c); if (j.y === y && j.m === m && j.d === d) return c; }
  return null;
}
function toDate(type, y, m, d) {
  if (![y, m, d].every(Number.isInteger) || m < 1 || m > 12 || d < 1 || d > 31) return null;
  if (type === "g") { const t = new Date(Date.UTC(y, m - 1, d)); return y > 1800 && y < 2200 && t.getUTCDate() === d ? t : null; }
  if (y < 1200 || y > 1600) return null;
  if (type === "j") return fromJalali(y, m, d);
  const t = addDays(new Date(Date.UTC(622, 6, 16)), Math.round((y - 1) * 354.367 + (m - 1) * 29.53 + d - 1));
  for (let k = -6; k <= 6; k++) { const c = addDays(t, k), h = hij(c); if (h.y === y && h.m === m && h.d === d) return c; }
  return null;
}
const CITIES = {c0:["تهران",35.69,51.39],c1:["مشهد",36.26,59.62],c2:["اصفهان",32.65,51.67],c3:["شیراز",29.59,52.58],c4:["تبریز",38.10,46.27],c5:["قم",34.64,50.88],c6:["کرج",35.84,50.94],c7:["اهواز",31.32,48.67],c8:["کرمانشاه",34.31,47.07],c9:["ارومیه",37.55,45.07],c10:["رشت",37.28,49.58],c11:["زاهدان",29.50,60.86],c12:["همدان",34.80,48.51],c13:["کرمان",30.28,57.08],c14:["یزد",31.90,54.37],c15:["اردبیل",38.25,48.30],c16:["بندرعباس",27.18,56.27],c17:["اراک",34.09,49.69],c18:["زنجان",36.67,48.49],c19:["سنندج",35.31,47.00],c20:["قزوین",36.27,50.00],c21:["خرم‌آباد",33.49,48.36],c22:["گرگان",36.84,54.44],c23:["ساری",36.56,53.06],c24:["بجنورد",37.47,57.33],c25:["بوشهر",28.92,50.84],c26:["بیرجند",32.87,59.22],c27:["ایلام",33.64,46.42],c28:["شهرکرد",32.33,50.86],c29:["سمنان",35.58,53.39],c30:["یاسوج",30.67,51.59]};
window.rhCities = CITIES;
function prayerTimes(date, key) {
  const [, lat, lng] = CITIES[key], R = Math.PI / 180, d = date / 864e5 + 2440588 - 2451545;
  const g = R * ((357.529 + .98560028 * d) % 360), q = (280.459 + .98564736 * d) % 360;
  const L = R * ((q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) % 360), e = R * (23.439 - 3.6e-7 * d);
  const RA = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R / 15, dec = Math.asin(Math.sin(e) * Math.sin(L));
  let eqt = q / 15 - (RA + 24) % 24; if (eqt > 12) eqt -= 24; if (eqt < -12) eqt += 24;
  const noon = 12 + 3.5 - lng / 15 - eqt;
  const ha = a => Math.acos(Math.max(-1, Math.min(1, (Math.sin(a) - Math.sin(lat*R) * Math.sin(dec)) / (Math.cos(lat*R) * Math.cos(dec))))) / R / 15;
  const fajr = noon - ha(-17.7*R), sunset = noon + ha(-.833*R);
  const fmt = h => { const m = Math.round(((h % 24 + 24) % 24) * 60) % 1440; return `${fa(Math.floor(m/60))}:${String(m%60).padStart(2,"0").replace(/\d/g, x => "۰۱۲۳۴۵۶۷۸۹"[x])}`; };
  return [["اذان صبح",fmt(fajr)],["طلوع",fmt(noon - ha(-.833*R))],["ظهر",fmt(noon)],["عصر",fmt(noon + ha(Math.atan(1 / (1 + Math.tan(Math.abs(lat*R - dec))))))],["غروب",fmt(sunset)],["مغرب",fmt(noon + ha(-4.5*R))],["نیمه‌شب",fmt((sunset + fajr + 24) / 2)]];
}
window.rhTimes = k => prayerTimes(today(), k);
const long = (d, cal) => new Intl.DateTimeFormat("fa-IR-u-ca-" + cal, {day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(d);

/* ---------- صفحه‌ها ---------- */
const views = {};
["books","search","saved","facts","ask","polls","nazr","magazine","martyrs"].forEach(k => views[k] = el => window.moreViews[k](el));
addEventListener("rh-ordered", () => { cart = []; saveCart(); if (route().page === "shop") views.shop($("#view")); });
views.clips = el => { el.innerHTML = `<h1>نماهنگ</h1><div class="grid">${(D.clips || []).map(c => `<div class="card"><video controls preload="metadata" playsinline style="width:100%;border-radius:14px" src="${esc(encodeURI(c.file))}"></video><h3>${esc(c.title)}</h3><a href="${esc(encodeURI(c.file))}" download data-dl="${esc(c.title)}">دانلود</a></div>`).join("") || "<p>هنوز نماهنگی منتشر نشده است.</p>"}</div>`;
  $$("video", el).forEach(v => v.onplay = () => { $("#audio").pause(); $$("video", el).forEach(o => o !== v && o.pause()); }); };
views.account = el => window.accountView(el);
views.admin = el => { el.innerHTML = "<p>در حال بررسی دسترسی…</p>"; rhApi("me").catch(() => ({})).then(d => { if (route().page !== "admin") return; if (d.user?.role === "admin") adminView(el); else el.innerHTML = `<div class="card"><h1>ویژهٔ مدیر</h1><p>با حساب مدیر از «حساب من» وارد شوید.</p></div>`; }); };

views.home = el => {
  const tiles = [["prayers","📖","ادعیه و زیارات","عاشورا، فرج، عهد و…"],["shop","🛍","فروشگاه","محصولات فرهنگی"],["maddahi","🎙","مداحی","پخش و درخواست مراسم"],["salawat","📿","صلوات‌شمار","ذکر و نذر صلوات"]];
  el.innerHTML = `<div class="bento">
    <div class="notice s12">${esc(S.notice)}</div>
    <section class="card hero s8" ${S.heroImage ? `style="background-image:linear-gradient(#0003,#000b),url('${esc(encodeURI(S.heroImage))}')"` : ""}>
      <h1>${esc(S.heroTitle)}</h1><p>${esc(S.heroText)}</p><div><a class="btn" href="#prayers/ziyarat-ashura">خواندن زیارت عاشورا</a></div></section>
    <section class="card hadith s4"><h2>حدیث روز</h2><blockquote>${esc(D.hadith.arabic)}</blockquote><p>${esc(D.hadith.persian)}</p><p class="muted">${esc(D.hadith.source)}</p></section>
    ${tiles.map(t => `<a class="card tile s3" href="#${t[0]}"><i aria-hidden="true">${t[1]}</i><div><h3>${t[2]}</h3><p class="muted">${t[3]}</p></div></a>`).join("")}
    <section class="card s12"><div class="tabs" role="tablist"><button role="tab" data-t="news">اخبار</button><button role="tab" data-t="channel">پیام‌های کانال</button></div><div id="feed"></div><a class="muted" href="#news">دیدن همه ←</a></section>
  </div>`;
  const feed = k => {
    $("#feed", el).innerHTML = (k === "news" ? D.news.map(n => [n.title, n.summary]) : D.channel.map(c => [c.title, c.content])).slice(0, 2)
      .map(([t, b]) => `<div class="item"><h3>${esc(t)}</h3><p class="muted">${esc(b)}</p></div>`).join("");
    $$("[data-t]", el).forEach(b => b.setAttribute("aria-selected", b.dataset.t === k));
  };
  $$("[data-t]", el).forEach(b => b.onclick = () => feed(b.dataset.t)); feed("news");
};

views.prayers = (el, id) => {
  if (window.quranPage?.(el, id)) return;
  if (id === "dua") id = undefined;
  const p = D.prayers.find(x => x.id === id) || D.prayers[0];
  const favs = store.get("favs", []), size = store.get("font", 20), night = store.get("night", false), tr = store.get("tr", true);
  el.innerHTML = `<h1>ادعیه و زیارات</h1><div class="reader-wrap">
    <div class="card stack plist">${D.prayers.map(x => `<button data-id="${x.id}" aria-current="${x.id === p.id}">${favs.includes(x.id) ? "❤ " : ""}${esc(x.title)}</button>`).join("")}</div>
    <article class="card reader ${night ? "night" : ""}"><h2>${esc(p.title)}</h2><p class="muted">${esc(p.description)}</p>
      <div class="row"><button id="minus">A−</button><button id="plus">A+</button><button id="tr" aria-pressed="${tr}">ترجمه</button><button id="night" aria-pressed="${night}">حالت شب</button><button id="fav" aria-pressed="${favs.includes(p.id)}">علاقه‌مندی</button></div>
      <div class="text"><div style="font-size:${size}px">${esc(p.arabic)}</div>${tr ? `<hr><h3>ترجمه</h3><div style="font-size:${size-4}px">${esc(p.persian)}</div>` : ""}</div></article></div>`;
  const set = (k, v) => { store.set(k, v); views.prayers(el, p.id); };
  $$("[data-id]", el).forEach(b => b.onclick = () => location.hash = "prayers/" + b.dataset.id);
  $("#minus", el).onclick = () => set("font", Math.max(16, size - 2));
  $("#plus", el).onclick = () => set("font", Math.min(34, size + 2));
  $("#tr", el).onclick = () => set("tr", !tr);
  $("#night", el).onclick = () => set("night", !night);
  $("#fav", el).onclick = () => set("favs", favs.includes(p.id) ? favs.filter(x => x !== p.id) : [...favs, p.id]);
};

function addToCart(id, option) {
  const p = D.products.find(x => x.id === id);
  const have = cart.filter(c => c.id === id).reduce((a, c) => a + c.qty, 0); // موجودی برای همه رنگ‌ها با هم
  if (have >= p.stock) return toast("موجودی کافی نیست");
  const row = cart.find(c => c.id === id && c.option === option);
  row ? row.qty++ : cart.push({id, option, qty:1});
  saveCart(); toast("به سبد اضافه شد");
}
function openProduct(id) {
  const p = D.products.find(x => x.id === id); if (!p) return;
  modal(`${cover(p.image, "🛍")}<h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><p class="price">${money(p.price)}</p>
    ${p.options.length ? `<select id="opt" aria-label="گزینه">${p.options.map(o => `<option>${esc(o)}</option>`).join("")}</select>` : ""}
    <p></p><button class="primary" id="add" ${p.stock ? "" : "disabled"}>افزودن به سبد</button>`);
  $("#add").onclick = () => { addToCart(id, $("#opt")?.value || ""); $("#modal").close(); if (route().page === "shop") { history.replaceState(null, "", "#shop"); render(); } };
}
let coupon = "", buyer = {};
views.shop = (el, id) => {
  const cats = ["همه", ...new Set(D.products.map(p => p.category))];
  const price = c => D.products.find(p => p.id === c.id).price;
  const sub = cart.reduce((a, c) => a + price(c) * c.qty, 0);
  const cp = D.coupons.find(c => c.code === coupon && c.isActive && sub >= c.minOrderAmount);
  const off = cp ? Math.min(Math.round(sub * cp.discountPercent / 100), cp.maxDiscount) : 0;
  const ship = !sub || sub - off >= S.freeShippingFrom ? 0 : S.shippingFee;
  el.innerHTML = `<h1>فروشگاه فرهنگی</h1><div class="row"><input id="ps" type="search" placeholder="جست‌وجوی محصول" aria-label="جست‌وجوی محصول"><select id="pc" aria-label="دسته">${cats.map(c => `<option>${esc(c)}</option>`).join("")}</select><select id="pm" aria-label="سقف قیمت"><option value="0">همهٔ قیمت‌ها</option>${[250000,500000,1000000,2000000].map(v => `<option value="${v}">تا ${money(v)}</option>`).join("")}</select><button id="pw" aria-pressed="false">❤ علاقه‌مندی‌ها</button></div><p></p>
    <div class="grid" id="pg"></div><p></p>
    <section class="card stack"><h2>سبد خرید</h2>${cart.length ? cart.map((c, i) => { const p = D.products.find(x => x.id === c.id); return `<div class="row item"><span style="flex:1">${esc(p.title)} ${c.option ? `<small class="muted">(${esc(c.option)})</small>` : ""}</span><button data-d="${i},-1" aria-label="کم کردن">−</button><b>${fa(c.qty)}</b><button data-d="${i},1" aria-label="زیاد کردن">+</button></div>`; }).join("") : `<p class="muted">سبد خالی است.</p>`}
    ${cart.length ? `<div class="row"><input id="code" placeholder="کد تخفیف" value="${esc(coupon)}" aria-label="کد تخفیف"><button id="apply">اعمال</button></div>
      <p>جمع: ${money(sub)} | تخفیف: ${money(off)} | ارسال: ${ship ? money(ship) : "رایگان"}<br><b class="price">مبلغ تقریبی: ${money(sub - off + ship)}</b></p>
      <form id="order" class="stack"><input name="n" required placeholder="نام و نام خانوادگی" aria-label="نام" value="${esc(buyer.n)}"><input name="t" required type="tel" pattern="[0-9۰-۹+]{8,14}" placeholder="شماره تماس" aria-label="شماره تماس" value="${esc(buyer.t)}"><textarea name="a" required placeholder="نشانی کامل" aria-label="نشانی">${esc(buyer.a)}</textarea>
      <button class="primary">ثبت سفارش</button><p class="muted">مبلغ نهایی هنگام ثبت محاسبه می‌شود.</p></form>` : ""}</section>`;
  const grid = () => {
    const q = norm($("#ps", el).value), c = $("#pc", el).value, max = +$("#pm", el).value, only = $("#pw", el).getAttribute("aria-pressed") === "true", wish = store.get("wish", []);
    $("#pg", el).innerHTML = D.products.filter(p => (c === "همه" || p.category === c) && norm(p.title + p.description).includes(q) && (!max || p.price <= max) && (!only || wish.includes(p.id))).map(p =>
      `<div class="card">${cover(p.image, "🛍")}<h3>${esc(p.title)}</h3><p class="price">${money(p.price)} ${p.oldPrice ? `<del class="muted">${fa(p.oldPrice)}</del>` : ""}</p><button data-p="${p.id}">مشاهده و خرید</button> <button data-w="${p.id}" aria-pressed="${wish.includes(p.id)}" aria-label="علاقه‌مندی">❤</button></div>`).join("") || `<p>محصولی پیدا نشد.</p>`;
    $$("[data-p]", el).forEach(b => b.onclick = () => openProduct(b.dataset.p));
    $$("[data-w]", el).forEach((b, i) => b.onclick = () => { const id = D.products.find(p => String(p.id) === b.dataset.w).id, w = store.get("wish", []); store.set("wish", w.includes(id) ? w.filter(x => x !== id) : [...w, id]); grid(); });
  };
  $("#ps", el).oninput = grid; $("#pc", el).onchange = grid; $("#pm", el).onchange = grid;
  $("#pw", el).onclick = e => { e.currentTarget.setAttribute("aria-pressed", e.currentTarget.getAttribute("aria-pressed") !== "true"); grid(); };
  grid();
  const keep = () => { const f = $("#order", el); if (f) buyer = Object.fromEntries(new FormData(f)); };
  $$("[data-d]", el).forEach(b => b.onclick = () => {
    keep(); const [i, d] = b.dataset.d.split(",").map(Number);
    if (d > 0) addToCart(cart[i].id, cart[i].option); else { cart[i].qty--; cart = cart.filter(c => c.qty > 0); saveCart(); }
    views.shop(el);
  });
  if (cart.length) {
    $("#apply", el).onclick = () => { keep(); coupon = $("#code", el).value.trim().toUpperCase(); views.shop(el); toast(D.coupons.some(c => c.code === coupon && sub >= c.minOrderAmount) ? "کد اعمال شد" : "کد معتبر نیست"); };
    $("#order", el).onsubmit = e => {
      e.preventDefault(); keep();
      rhOrder({name:buyer.n, phone:buyer.t, coupon, items:cart.map(c => ({id:c.id, qty:c.qty, option:c.option}))});
    };
  }
  if (id) openProduct(id);
};

views.maddahi = el => {
  const P = D.pricing;
  el.innerHTML = `<h1>مداحی</h1><section class="card stack"><input id="mq" type="search" placeholder="نام مداحی را بنویسید" aria-label="جست‌وجوی مداحی"><div id="ml"></div></section>
    <details class="card md-req"><summary>درخواست مداح برای مراسم</summary><form class="stack" id="calc"><label>نوع مراسم<select name="k">${Object.keys(P.multipliers).map(k => `<option>${esc(k)}</option>`).join("")}</select></label>
    <label>مدت (ساعت)<input name="h" type="number" min="1" max="12" value="2"></label><label>فاصله (کیلومتر)<input name="km" type="number" min="0" max="1000" value="0"></label><p class="price" id="est"></p>
    <input name="who" required placeholder="نام شما" aria-label="نام"><input name="tel" type="tel" required placeholder="شماره تماس" aria-label="شماره تماس"><input name="date" required placeholder="تاریخ مراسم" aria-label="تاریخ مراسم"><textarea name="note" placeholder="محل و توضیحات" aria-label="توضیحات"></textarea><button class="primary">ارسال درخواست</button></form></details>`;
  const list = () => {
    const word = $("#mq", el).value.trim();
    $("#ml", el).innerHTML = PL.map((t, i) => t.title.includes(word) ? `<div class="row item"><button data-i="${i}" aria-label="پخش ${esc(t.title)}">▶</button><span style="flex:1"><b>${esc(t.title)}</b></span><a href="${esc(t.file)}" download data-dl="${esc(t.title)}">دانلود</a></div>` : "").join("") || "<p>مداحی‌ای با این نام پیدا نشد.</p>";
    $$("[data-i]", el).forEach(b => b.onclick = () => playTrack(+b.dataset.i));
  };
  $("#mq", el).oninput = list; list(); loaded.then(() => el.querySelector("#mq") && list());
  const f = $("#calc", el);
  f.oninput = () => {
    const h = Math.min(12, Math.max(1, +f.h.value || 1)), km = Math.min(1000, Math.max(0, +f.km.value || 0));
    $("#est", el).textContent = "برآورد: " + money(Math.round(P.basePrice * P.multipliers[f.k.value] + (h - 1) * P.extraHourPrice + km * P.perKmTravelFee));
  };
  f.onsubmit = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); rhMsg(`درخواست مداحی\nنام: ${v.who}\nتماس: ${v.tel}\nتاریخ: ${v.date}\nنوع: ${v.k}\nمدت: ${v.h} ساعت، فاصله: ${v.km} کیلومتر\n${$("#est", el).textContent}\n${v.note}`); };
  f.oninput();
};

let sel = null, view = null, city = store.get("city", "c0"); if (!CITIES[city]) city = "c0";
views.calendar = el => {
  sel ??= today(); view ??= jal(sel);
  let first = fromJalali(view.y, view.m, 1);
  const days = []; for (let d = first; jal(d).m === view.m; d = addDays(d, 1)) days.push(d);
  const notes = store.get("notes", {}), key = iso(sel);
  el.innerHTML = `<h1>تقویم و اوقات شرعی</h1><div class="bento"><section class="card s7">
    <div class="row"><button id="prev">→ ماه قبل</button><b style="flex:1;text-align:center">${JM[view.m-1]} ${fa(view.y).replace(/٬/g,"")}</b><button id="now">امروز</button><button id="next">ماه بعد ←</button></div><p></p>
    <div class="cal">${WD.map(w => `<b>${w}</b>`).join("")}${"<span></span>".repeat((first.getUTCDay() + 1) % 7)}${days.map((d, i) => `<button data-k="${i}" class="${occasions(d).some(o => o[1]) || d.getUTCDay() === 5 ? "holiday" : ""} ${iso(d) === iso(today()) ? "today" : ""}" aria-pressed="${iso(d) === key}">${fa(i+1)}<small>${fa(hij(d).d)}</small></button>`).join("")}</div></section>
    <section class="card s5 stack"><h2>${long(sel, "persian")}</h2><p class="muted">قمری: ${long(addDays(sel, S.hijriOffset || 0), "islamic-civil")}<br>میلادی: ${long(sel, "gregory")}</p>
      ${occasions(sel).map(o => `<p>🔸 ${o[0]}</p>`).join("")}
      <select id="city" aria-label="شهر">${Object.entries(CITIES).map(([k, c]) => `<option value="${k}" ${k === city ? "selected" : ""}>${c[0]}</option>`).join("")}</select>
      <div class="times">${prayerTimes(sel, city).map(t => `<div><small>${t[0]}</small><br><b>${t[1]}</b></div>`).join("")}</div>
      <textarea id="note" placeholder="یادداشت این روز (فقط در همین مرورگر)" aria-label="یادداشت">${esc(notes[key])}</textarea><button id="save">ذخیره یادداشت</button>
      <p class="muted">تاریخ قمری محاسباتی است و ممکن است یک روز با تقویم رسمی فرق داشته باشد. اوقات تقریبی است.</p></section>
    <form class="card s12 stack" id="conv"><h2>تبدیل تاریخ</h2><div class="row"><select name="type" aria-label="مبدأ"><option value="j">از شمسی</option><option value="h">از قمری</option><option value="g">از میلادی</option></select><input name="y" type="number" required placeholder="سال" aria-label="سال"><input name="m" type="number" required min="1" max="12" placeholder="ماه" aria-label="ماه"><input name="d" type="number" required min="1" max="31" placeholder="روز" aria-label="روز"><button class="primary">تبدیل</button></div></form></div>`;
  $("#conv", el).onsubmit = e => {
    e.preventDefault(); const f = e.target.elements, t = toDate(f.type.value, +f.y.value, +f.m.value, +f.d.value);
    if (!t) return toast("این تاریخ معتبر نیست");
    sel = t; view = jal(t); views.calendar(el); toast("تاریخ روی تقویم نمایش داده شد"); scrollTo(0, 0);
  };
  const go = n => { let m = view.m + n, y = view.y; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } view = {y, m}; views.calendar(el); };
  $("#prev", el).onclick = () => go(-1); $("#next", el).onclick = () => go(1);
  $("#now", el).onclick = () => { sel = today(); view = jal(sel); views.calendar(el); };
  $$("[data-k]", el).forEach(b => b.onclick = () => { sel = days[+b.dataset.k]; views.calendar(el); });
  $("#city", el).onchange = e => { city = e.target.value; store.set("city", city); views.calendar(el); };
  $("#save", el).onclick = () => { const v = $("#note", el).value.trim(); v ? notes[key] = v : delete notes[key]; store.set("notes", notes); toast("ذخیره شد"); };
};

views.salawat = el => {
  const s = {total:0, daily:0, goal:315, ...store.get("salawat", {})};
  if (s.date !== iso(today())) { s.daily = 0; s.date = iso(today()); }
  el.innerHTML = `<h1>صلوات‌شمار</h1><div class="card" style="max-width:460px;margin:auto;text-align:center"><p>اللّهُمَّ صَلِّ عَلی مُحَمَّدٍ وَ آلِ مُحَمَّدٍ وَ عَجِّلْ فَرَجَهُمْ</p>
    <button class="counter" id="tap" aria-label="یک صلوات">${fa(s.daily)}</button><progress id="bar" max="${s.goal}" value="${s.daily}" aria-label="پیشرفت"></progress>
    <p>مجموع: <b id="tot">${fa(s.total)}</b></p><label>هدف امروز (هر عددی)<input id="goal" type="number" inputmode="numeric" min="1" max="10000000" value="${s.goal}"></label><p></p><button id="reset">صفر کردن امروز</button></div>`;
  const save = () => { store.set("salawat", s); $("#tap", el).textContent = fa(s.daily); $("#tot", el).textContent = fa(s.total); $("#bar", el).max = s.goal; $("#bar", el).value = s.daily; };
  $("#tap", el).onclick = () => { s.daily++; s.total++; navigator.vibrate?.(20); save(); };
  $("#goal", el).onchange = e => { s.goal = Math.min(1e7, Math.max(1, Math.floor(+e.target.value) || 315)); e.target.value = s.goal; $("#bar", el).max = s.goal; save(); };
  $("#reset", el).onclick = () => { s.daily = 0; save(); };
};

views.gallery = el => {
  el.innerHTML = `<h1>گالری</h1><div class="grid">${D.gallery.map((g, i) => `<div class="card">${cover(g.image, "🖼")}<h3>${esc(g.title)}</h3><p class="muted">${esc(g.category)}</p><button data-g="${i}">بزرگ‌نمایی</button></div>`).join("")}</div>`;
  $$("[data-g]", el).forEach(b => b.onclick = () => { const g = D.gallery[+b.dataset.g]; modal(`${g.image ? `<img src="${esc(encodeURI(g.image))}" alt="${esc(g.title)}" style="width:100%;border-radius:14px">` : cover("", "🖼")}<h2>${esc(g.title)}</h2><p>${esc(g.caption)}</p>`); });
};
views.publications = el => {
  el.innerHTML = `<h1>انتشارات</h1><div class="grid">${D.publications.map(p => `<div class="card">${cover("", "📚")}<h3>${esc(p.title)}</h3><p class="muted">${esc(p.author)}</p><p>${esc(p.description)}</p>${p.file ? `<a class="btn primary" href="${esc(encodeURI(p.file))}" target="_blank" rel="noopener">مطالعه و دانلود PDF</a>` : `<span class="muted">فایل PDF هنوز اضافه نشده</span>`}</div>`).join("")}</div>`;
};
views.news = el => {
  el.innerHTML = `<h1>اخبار و کانال</h1><div class="bento"><section class="card s7">${D.news.map((n, i) => `<div class="item"><h3>${n.pinned ? "📌 " : ""}${esc(n.title)}</h3><p class="muted">${esc(n.summary)}</p><button data-n="${i}">متن کامل</button></div>`).join("")}</section>
    <section class="card s5"><div class="row"><a class="btn" href="${esc(S.rubika)}">روبیکا</a><a class="btn" href="${esc(S.telegram)}" target="_blank" rel="noopener">تلگرام</a></div>${D.channel.map(c => `<div class="item"><h3>${esc(c.title)}</h3><p class="muted" style="white-space:pre-line">${esc(c.content)}</p></div>`).join("")}</section></div>`;
  $$("[data-n]", el).forEach(b => b.onclick = () => { const n = D.news[+b.dataset.n]; modal(`<h2>${esc(n.title)}</h2><p style="white-space:pre-line">${esc(n.content)}</p>`); });
};
views.contact = el => {
  el.innerHTML = `<h1>پیشنهاد و پشتیبانی</h1><form class="card stack" id="fb" style="max-width:560px"><input name="n" required placeholder="نام شما" aria-label="نام"><select name="k" aria-label="نوع"><option>پیشنهاد</option><option>انتقاد</option><option>پشتیبانی</option></select><textarea name="m" rows="5" required placeholder="پیام شما" aria-label="پیام"></textarea><button class="primary">کپی متن پیام</button><p class="muted">پیام خودکار ارسال نمی‌شود؛ بعد از کپی آن را در <a href="${esc(S.rubika)}"><u>کانال روبیکا</u></a> یا برای مدیر بفرستید.</p></form>`;
  $("#fb", el).onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); rhMsg(`${f.k} از ${f.n}:\n${f.m}`); };
};

/* ---------- مسیریابی (دکمه بازگشت مرورگر کار می‌کند) ---------- */
function route() {
  const [page, id] = location.hash.slice(1).split("/");
  return views[page] ? {page, id} : {page:"home"};
}
function render() {
  const {page, id} = route();
  if ($("#modal").open) $("#modal").close();
  views[page]($("#view"), id);
  window.afterRender?.(page, $("#view"));
  drawNav(); setMenu(false);
  document.title = PAGES.find(p => p[0] === page)[1] + " | " + S.name;
}
Object.assign(views, window.plusViews);
addEventListener("hashchange", () => { if (location.hash === "#view") return; render(); scrollTo(0, 0); });
render();
})();
