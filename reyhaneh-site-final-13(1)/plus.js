(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const fa = n => Number(n || 0).toLocaleString("fa-IR");
const en = s => String(s).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
const get = (k, d) => { try { return JSON.parse(localStorage.getItem("rh_" + k)) ?? d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem("rh_" + k, JSON.stringify(v)); } catch {} };
const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 3000); };
const day = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString("en-CA"); };
const faDay = k => new Date(k + "T12:00").toLocaleDateString("fa-IR", {day:"numeric", month:"long"});
const stat = (n, t) => `<div><b>${n}</b><small>${t}</small></div>`;

/* صلوات و رکوردها */
const load = () => { const s = {total:0, goal:315, days:{}, bestRun:0, ...get("salawat", {})};
  if (s.date && s.daily && !s.days[s.date]) s.days[s.date] = s.daily;
  s.date = day(); s.daily = s.days[s.date] || 0; return s; };
const info = s => { const best = Object.entries(s.days).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  let streak = 0; for (let i = s.days[day()] ? 0 : 1; s.days[day(i)]; i++) streak++;
  return {best, streak}; };
let run = 0, last = 0, timer;
const sync = async s => { try { const {user} = await rhApi("me"); if (!user) return;
  const r = await rhApi("sal", {data: s.owner && s.owner !== user.phone ? {} : s});
  set("salawat", {...r.data, owner:user.phone, date:day(), daily:r.data.days[day()] || 0}); } catch {} };
function salawat(el) {
  const s = load(), {best, streak} = info(s), week = [6,5,4,3,2,1,0].map(i => [day(i), s.days[day(i)] || 0]), max = Math.max(1, ...week.map(w => w[1]));
  el.innerHTML = `<h1>صلوات‌شمار</h1><div class="card center"><p>اللّهُمَّ صَلِّ عَلی مُحَمَّدٍ وَ آلِ مُحَمَّدٍ</p><button class="counter" aria-label="یک صلوات">${fa(s.daily)}</button>
  <div class="chips">${[5,10,14,100].map(n => `<button data-n="${n}">+${fa(n)}</button>`).join("")}</div><form class="row add"><input type="number" min="1" max="10000" required placeholder="تعداد دلخواه"><button class="primary">ثبت</button></form><progress max="${s.goal}" value="${s.daily}"></progress><form class="row goal"><label>هدف امروز <input type="number" inputmode="numeric" min="1" max="10000000" required value="${s.goal}"></label><button>ثبت هدف</button></form><button type="button" class="reset">صفر کردن شمارش امروز</button></div>
  <h2>رکوردهای تو</h2><div class="stats">${stat(fa(best[1]), best[0] ? "بیشترین در یک روز، " + faDay(best[0]) : "بیشترین در یک روز")}${stat(fa(s.bestRun), "بیشترین پشت سر هم")}${stat(fa(streak), "روز پیوسته")}${stat(fa(s.total), "مجموع")}</div>
  <div class="card chart">${week.map(([k, n]) => `<div><small>${fa(n)}</small><i style="height:${n / max * 80}px"></i><small>${new Date(k + "T12:00").toLocaleDateString("fa-IR", {weekday:"short"})}</small></div>`).join("")}</div>
  <div class="badges">${[[100,"آغاز راه"],[1000,"هزار صلوات"],[3150,"عهد ۳۱۵"],[14000,"چهارده هزار"]].map(([n, t]) => `<span class="${s.total >= n ? "on" : ""}">${t}</span>`).join("")}</div>`;
  const add = n => {
    const before = Math.max(0, ...Object.entries(s.days).filter(([k]) => k !== s.date).map(x => x[1]));
    run = Date.now() - last < 60000 ? run + n : n; last = Date.now();
    s.days[s.date] = s.daily += n; s.total += n; s.bestRun = Math.max(s.bestRun, run);
    set("salawat", s); navigator.vibrate?.(20); salawat(el);
    if (before && s.daily > before && s.daily - n <= before) toast("رکورد روزانه‌ات را شکستی، قبول باشد");
    clearTimeout(timer); timer = setTimeout(() => sync(s), 2000);
  };
  $(".reset", el).onclick = async () => {
    if (!s.daily || !confirm("شمارش امروز صفر شود؟")) return;
    clearTimeout(timer); run = 0; s.total = Math.max(0, s.total - s.daily); s.daily = s.days[s.date] = 0;
    set("salawat", s); salawat(el); toast("شمارش امروز صفر شد");
    try { const {user} = await rhApi("me"); if (user) await rhApi("sal", {reset:s.date}); } catch { toast("روی سرور صفر نشد؛ اتصال را بررسی کنید"); }
  };
  $(".counter", el).onclick = () => add(1);
  $$("[data-n]", el).forEach(b => b.onclick = () => add(+b.dataset.n));
  $(".add", el).onsubmit = e => { e.preventDefault(); const n = Math.floor(+e.target[0].value); if (n >= 1 && n <= 10000) add(n); };
  $(".goal", el).onsubmit = e => { e.preventDefault(); const g = Math.floor(+e.target[0].value); if (!(g >= 1 && g <= 1e7)) return; s.goal = g; set("salawat", s); salawat(el); toast("هدف ثبت شد"); clearTimeout(timer); timer = setTimeout(() => sync(s), 500); };
}

/* ایده‌ها */
async function ideas(el) {
  el.innerHTML = `<h1>ایده‌ها</h1><form class="card stack"><h2>ایده‌ات را بنویس</h2><select name="cat">${["جشنواره","محتوا","طراحی","فروشگاه","سایر"].map(c => `<option>${c}</option>`).join("")}</select><input name="title" required maxlength="80" placeholder="عنوان ایده"><textarea name="body" required maxlength="1000" rows="4" placeholder="توضیح ایده"></textarea><button class="primary">ارسال ایده</button><small>برای ارسال وارد حساب شو. ایده پس از تأیید مدیر برای همه دیده می‌شود.</small></form><div id="wall" class="grid"></div>`;
  const f = $("form", el); Object.assign(f.title, {value:get("draft", "")}); f.title.oninput = () => set("draft", f.title.value);
  f.onsubmit = e => { e.preventDefault(); rhApi("addidea", Object.fromEntries(new FormData(f))).then(() => { set("draft", ""); toast("ایده ثبت شد"); ideas(el); }).catch(x => toast(x.message || "ارتباط با سرور برقرار نشد")); };
  try { const {items, admin} = await rhApi("ideas");
    $("#wall", el).innerHTML = items.map(i => `<div class="card"><small>${esc(i.cat)}${+i.ok ? "" : " · در انتظار تأیید"}</small><h3>${esc(i.title)}</h3><p>${esc(i.body)}</p><button data-like="${i.id}">❤ ${fa(i.likes)}</button> ${admin && !+i.ok ? `<button data-ok="${i.id}">تأیید</button>` : ""}</div>`).join("") || "<p>اولین ایده را تو بفرست.</p>";
    $$("[data-like],[data-ok]", el).forEach(b => b.onclick = () => rhApi(b.dataset.ok ? "okidea" : "like", {id:+(b.dataset.ok || b.dataset.like)}).then(() => ideas(el)).catch(x => toast(x.message)));
  } catch { $("#wall", el).innerHTML = "<p>فهرست ایده‌ها در دسترس نیست.</p>"; }
}
window.plusViews = {salawat, ideas};

/* ورود و حساب کاربری */
const adminView = window.accountView;
let mode = "login";
window.accountView = async el => {
  let user; try { ({user} = await rhApi("me")); } catch { el.innerHTML = `<div class="card">ارتباط با سرور برقرار نشد.</div>`; return; }
  if (!user) {
    const reg = mode === "register";
    el.innerHTML = `<form class="card stack auth"><div class="logo">۳۱۵</div><div class="seg"><button type="button" data-m="login" aria-pressed="${!reg}">ورود</button><button type="button" data-m="register" aria-pressed="${reg}">ثبت‌نام</button></div>
    ${reg ? `<label>نام<input name="name" required autocomplete="name"></label>` : ""}<label>شماره موبایل<input name="phone" inputmode="tel" required placeholder="09123456789" autocomplete="username"></label>
    <label>رمز عبور<input name="pass" type="password" required minlength="8" autocomplete="${reg ? "new" : "current"}-password"></label><label class="row"><input type="checkbox" id="show">نمایش رمز</label>
    ${reg ? `<meter min="0" max="4" low="2" value="0"></meter><details><summary>کد مدیر دارم</summary><input name="code" type="password"></details>` : ""}<p class="err" role="alert"></p><button class="primary">${reg ? "ساخت حساب" : "ورود"}</button></form>`;
    const f = $("form", el);
    $$("[data-m]", el).forEach(b => b.onclick = () => { mode = b.dataset.m; accountView(el); });
    $("#show", el).onchange = e => f.pass.type = e.target.checked ? "text" : "password";
    if (reg) f.pass.oninput = () => { const p = f.pass.value; $("meter", el).value = [p.length >= 8, p.length >= 12, /\d/.test(p), /[^\d]/.test(p)].filter(Boolean).length; };
    f.onsubmit = async e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); v.phone = en(v.phone).trim();
      try { await rhApi(mode, v); await sync(load()); accountView(el); } catch (x) { $(".err", el).textContent = x.message; } };
    return;
  }
  await sync(load());
  const s = load(), {best, streak} = info(s), {orders, balance} = await rhApi("mine");
  const level = s.total >= 14000 ? "خادم" : s.total >= 1000 ? "همراه" : "زائر";
  el.innerHTML = `<div class="card profile"><div class="logo">${esc((user.name || "؟")[0])}</div><div><h1>سلام ${esc(user.name || user.phone)}</h1><small>رتبه: ${level}</small></div></div>
  <div class="stats">${stat(fa(s.total), "صلوات")}${stat(fa(best[1]), "رکورد روز")}${stat(fa(streak), "روز پیوسته")}${stat(fa(balance), "کیف پول (تومان)")}</div>
  <details class="card" open><summary>سفارش‌های من</summary>${orders.map(o => `<p>${esc(o.items)}<br><small>${fa(o.total)} تومان · ${({new:"ثبت شد",paid:"پرداخت شد",sent:"ارسال شد",canceled:"لغو شد"})[o.status] || esc(o.status)}</small></p>`).join("") || `<p>هنوز سفارشی نداری. <a href="#shop">رفتن به فروشگاه</a></p>`}</details>
  <details class="card"><summary>تنظیمات</summary><form class="stack"><input name="name" value="${esc(user.name)}" placeholder="نام"><input name="old" type="password" placeholder="رمز فعلی"><input name="pass" type="password" placeholder="رمز تازه (اختیاری)"><label class="row"><input type="checkbox" name="sms" ${+user.sms ? "checked" : ""}>پیامک جشنواره‌ها</label><button>ذخیره</button></form></details>
  <div class="row"><a class="btn" href="#saved">⭐ ذخیره‌ها</a><a class="btn" href="#ideas">💡 ایده‌ها</a>${user.role === "admin" ? `<a class="btn primary" href="#manage">داشبورد مدیر</a>` : ""}<button id="out">خروج</button></div>`;
  $("form", el).onsubmit = e => { e.preventDefault(); rhApi("profile", Object.fromEntries(new FormData(e.target))).then(() => toast("ذخیره شد")).catch(x => toast(x.message)); };
  $("#out", el).onclick = () => rhApi("logout", {}).then(() => accountView(el));
  
};
})();

/* نوآوری: امروز برای تو، باغ ریحان، کارت‌ساز */
(() => {
const fa = n => Number(n).toLocaleString("fa-IR");
const hijri = d => { const o = {}; new Intl.DateTimeFormat("en-US-u-ca-islamic-civil", {month:"numeric", day:"numeric"}).formatToParts(d).forEach(p => o[p.type] = parseInt(p.value, 10));
  return o.month + "-" + o.day; };
const EVENTS = {"1-10":"عاشورای حسینی","2-5":"شهادت حضرت رقیه (س)","2-20":"اربعین حسینی","3-17":"ولادت پیامبر (ص)","6-3":"شهادت حضرت فاطمه (س)","6-20":"ولادت حضرت فاطمه (س)","7-13":"ولادت امام علی (ع)","7-27":"مبعث","8-3":"ولادت امام حسین (ع)","8-15":"نیمه شعبان","9-21":"شهادت امام علی (ع)","10-1":"عید فطر","12-10":"عید قربان","12-18":"عید غدیر"};
function nextEvent() { const off = window.SITE_DATA.site.hijriOffset || 0;
  for (let i = 0; i < 380; i++) { const n = EVENTS[hijri(new Date(Date.now() + (i + off) * 864e5))]; if (n) return [n, i]; } }
function suggestion() { const now = new Date(), d = now.getDay(), h = now.getHours();
  if (d === 4 && h >= 15) return ["doa-komeil", "شب جمعه، وقت دعای کمیل"];
  if (d === 2 && h >= 15) return ["doa-tawassul", "شب چهارشنبه، دعای توسل"];
  if (d === 5 && h < 13) return ["doa-nodbeh", "صبح جمعه، دعای ندبه"];
  if (h < 11) return ["doa-ahd", "صبحت را با دعای عهد شروع کن"];
  return ["ziyarat-ashura", "چند دقیقه با زیارت عاشورا"]; }

async function card(title, text, foot) {
  await document.fonts.ready;
  const c = Object.assign(document.createElement("canvas"), {width:1080, height:1350}), x = c.getContext("2d");
  x.fillStyle = "#8b1e24"; x.fillRect(0, 0, 1080, 1350); x.fillStyle = "#f8efdc"; x.beginPath(); x.roundRect(60, 60, 960, 1230, 48); x.fill();
  x.direction = "rtl"; x.textAlign = "center"; x.fillStyle = "#8b1e24"; x.font = "bold 52px Vazirmatn, Tahoma"; x.fillText(title, 540, 190);
  let size = 56, lines;
  do { x.font = `bold ${size}px Vazirmatn, Tahoma`; lines = [""];
    for (const w of text.split(/\s+/)) { const t = (lines.at(-1) + " " + w).trim(); x.measureText(t).width > 820 && lines.at(-1) ? lines.push(w) : lines[lines.length - 1] = t; }
    size -= 4; } while (lines.length * size * 2 > 800 && size > 28);
  x.fillStyle = "#2b1113"; lines.forEach((l, i) => x.fillText(l, 540, 700 - (lines.length - 1) * size + i * size * 2));
  x.fillStyle = "#8b1e24"; x.font = "34px Vazirmatn, Tahoma"; x.fillText(foot, 540, 1160); x.fillText("ریحانة الحسین ۳۱۵", 540, 1235);
  c.toBlob(async b => { const file = new File([b], "reyhaneh.png", {type:"image/png"});
    if (navigator.canShare?.({files:[file]})) { try { await navigator.share({files:[file]}); } catch {} return; }
    Object.assign(document.createElement("a"), {href:URL.createObjectURL(b), download:file.name}).click(); });
}
const button = (label, run) => Object.assign(document.createElement("button"), {textContent:label, onclick:run});

const before = window.afterRender;
window.afterRender = (page, el) => {
  before?.(page, el);
  if (page !== "home") return;
  const [id, line] = suggestion(), next = nextEvent();
  el.insertAdjacentHTML("afterbegin", `<section class="card today"><h2>امروز برای تو</h2><p>${line}</p><a class="btn primary" href="#prayers/${id}">شروع</a>${next ? `<p class="count">${next[1] ? `<b>${fa(next[1])}</b> روز تا ${next[0]}` : `امروز ${next[0]} است`}</p>` : ""}</section>`);
  const h = el.querySelector(".hadith");
  if (h) h.append(button("🖼 ساخت کارت حدیث", () => card("حدیث", h.querySelector("blockquote").textContent + " — " + h.querySelector("p").textContent, h.querySelector(".muted").textContent)));
};


})();

/* صفحه اول تازه، روبیکا، نذر، کلیپ کوتاه، پخش‌کننده */
(() => {
const D = window.SITE_DATA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const fa = n => Number(n || 0).toLocaleString("fa-IR");
const RUBIKA = "https://rubika.ir/seyede_roghayeh_315";
const city = () => { try { const c = JSON.parse(localStorage.getItem("rh_city")); return window.rhCities[c] ? c : "c0"; } catch { return "c0"; } };

window.plusViews.home = el => {
  const links = [["prayers","📖","ادعیه"],["maddahi","🎙","مداحی"],["clips","🎬","نماهنگ"],["shorts","📱","کلیپ"],["gallery","🖼","گالری"],["martyrs","🌷","شهدا"],["publications","📚","انتشارات"],["shop","🛍","فروشگاه"]];
  el.innerHTML = `<div class="circles">${links.map(([h, i, t]) => `<a href="#${h}"><i>${i}</i>${t}</a>`).join("")}</div>
  <section class="card azan"><div class="row"><h2>اذان امروز</h2><select aria-label="مرکز استان">${Object.entries(window.rhCities).map(([k, c]) => `<option value="${k}" ${k === city() ? "selected" : ""}>${c[0]}</option>`).join("")}</select></div><div class="times"></div></section>
  <section class="card"><h2>تازه‌ترین اخبار</h2>${D.news.slice(0, 3).map(n => `<div class="item"><h3>${esc(n.title)}</h3><p class="muted">${esc(n.summary)}</p></div>`).join("")}<a href="#news">همهٔ اخبار</a></section>
  <section class="card hadith"><h2>حدیث</h2><blockquote>${esc(D.hadith.arabic)}</blockquote><p>${esc(D.hadith.persian)}</p><p class="muted">${esc(D.hadith.source)}</p></section>
  <section class="card rubika"><h2>پیام‌های کانال روبیکا</h2><div class="feed"></div><a class="btn primary" href="${RUBIKA}" target="_blank" rel="noopener">رفتن به کانال</a></section>`;
  const times = () => $(".times", el).innerHTML = window.rhTimes(city()).map(([n, t]) => `<div><small>${n}</small><br><b>${t}</b></div>`).join("");
  $("select", el).onchange = e => { localStorage.setItem("rh_city", JSON.stringify(e.target.value)); times(); }; times();
  const show = list => { const f = $(".feed", el); if (f) f.innerHTML = list.map(m => typeof m === "string" ? `<div class="msg">${esc(m)}</div>` : `<div class="msg">${/^uploads\/feed\/[\w-]+\.(jpg|png|webp)$/.test(m.image || "") ? `<img loading="lazy" src="${m.image}" alt="پوستر کانال" style="max-width:100%;border-radius:12px">` : ""}<div style="white-space:pre-wrap">${esc(m.text)}</div><small class="muted">${new Date(m.at * 1000).toLocaleDateString("fa-IR", {year:"numeric", month:"long", day:"numeric"})}</small></div>`).join(""); };
  const local = D.channel.map(c => c.title + "\n" + c.content);
  const pull = () => rhApi("feed").then(r => show(r.items.length ? r.items : local)).catch(() => show(local));
  pull(); const t = setInterval(() => $(".rubika", el) ? pull() : clearInterval(t), 60000);
};

const inner = window.plusViews.salawat;
window.plusViews.salawat = el => { el.innerHTML = "<div></div><div></div>"; inner(el.children[0]); window.moreViews.nazr(el.children[1]); };

const drawShorts = (el, L) => {
  el.innerHTML = `<h1>کلیپ کوتاه</h1><div class="shorts explore">${(L).map((c, i) => `<article class="card"><video playsinline loop muted preload="metadata" src="${esc(c.file)}#t=0.1"></video><button class="open-clip" aria-label="دیدن ${esc(c.title)}">▶</button><button class="close-clip" aria-label="بستن">✕</button><h3>${esc(c.title)}</h3><div class="row"><button data-like="${i}">❤ ۰</button><button data-share="${esc(c.title)}" data-url="${esc(c.file)}">اشتراک</button></div><div class="cm"></div><form class="row"><input required maxlength="300" placeholder="نظرت را بنویس"><button>ارسال</button></form></article>`).join("") || "<p>هنوز کلیپی منتشر نشده است. مدیر از پنل مدیریت کلیپ اضافه می‌کند.</p>"}</div>`;
  $$("article", el).forEach((a, i) => {
    const clip = L[i].file;
    const load = () => rhApi("clip&c=" + encodeURIComponent(clip)).then(r => {
      $("[data-like]", a).textContent = "❤ " + fa(r.likes); $("[data-like]", a).setAttribute("aria-pressed", r.mine);
      $(".cm", a).innerHTML = r.comments.map(m => `<p><b>${esc(m.name || "کاربر")}</b>: ${esc(m.body)} ${+m.ok ? "" : "<small>(در انتظار تأیید)</small>"} ${r.admin && !+m.ok ? `<button data-ok="${m.id}">تأیید</button>` : ""}${r.admin ? `<button data-del="${m.id}">حذف</button>` : ""}</p>`).join("");
      $$("[data-ok],[data-del]", a).forEach(b => b.onclick = () => send(b.dataset.ok ? "okcomment" : "delcomment", {id:+(b.dataset.ok || b.dataset.del)}));
    }).catch(() => {});
    const send = (act, body) => rhApi(act, body).then(load).catch(x => alert(x.message || "ارتباط با سرور برقرار نشد"));
    $("[data-like]", a).onclick = () => send("cliplike", {clip});
    $("form", a).onsubmit = e => { e.preventDefault(); send("comment", {clip, body:e.target[0].value}).then(() => e.target.reset()); };
    $("video", a).onplay = () => { $("#audio").pause(); $$("video", el).forEach(v => v !== $("video", a) && v.pause()); };
    const v = $("video", a);
    $(".open-clip", a).onclick = () => { a.classList.add("open"); v.controls = true; v.muted = false; v.play().catch(() => {}); load(); };
    $(".close-clip", a).onclick = () => { a.classList.remove("open"); v.controls = false; v.muted = true; v.pause(); };
  });
};

window.plusViews.shorts = async el => {
  el.innerHTML = "<h1>کلیپ کوتاه</h1>";
  const m = await fetch("media.php").then(r => r.json()).catch(() => ({}));
  if (!location.hash.startsWith("#shorts")) return;
  drawShorts(el, [...(D.shorts || []), ...(m.shorts || []).map(f => ({file:"uploads/shorts/" + encodeURIComponent(f), title:f.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ")}))]);
};

const player = $("#player"), audio = $("#audio");
const fab = Object.assign(document.createElement("button"), {className:"fab", textContent:"🎵", ariaLabel:"پخش‌کننده"});
document.body.append(fab);
fab.onclick = () => player.classList.toggle("open");
player.insertAdjacentHTML("beforeend", `<span class="time"></span><input class="vol" type="range" min="0" max="1" step="0.05" value="1" aria-label="صدا"><select class="sleep" aria-label="خاموشی خودکار"><option value="0">⏲ خاموشی</option><option value="15">۱۵ دقیقه</option><option value="30">۳۰ دقیقه</option><option value="60">۶۰ دقیقه</option></select>`);
const clock = s => `${fa(Math.floor(s / 60))}:${String(Math.floor(s % 60)).padStart(2, "0").replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d])}`;
audio.addEventListener("timeupdate", () => $(".time", player).textContent = audio.duration ? clock(audio.currentTime) + " / " + clock(audio.duration) : "");
$(".vol", player).oninput = e => audio.volume = e.target.value;
let sleep; $(".sleep", player).onchange = e => { clearTimeout(sleep); if (+e.target.value) sleep = setTimeout(() => audio.pause(), e.target.value * 60000); };
audio.addEventListener("play", () => { fab.classList.add("spin"); player.classList.add("open"); });
audio.addEventListener("pause", () => fab.classList.remove("spin"));
document.body.insertAdjacentHTML("beforeend", `<footer class="foot"><a href="${RUBIKA}" target="_blank" rel="noopener">📱 کانال روبیکا</a></footer>`);
})();

addEventListener("hashchange",d);function d(){document.querySelectorAll(".dock a").forEach(a=>a.toggleAttribute("data-on",a.hash===(location.hash||"#home")))}d();document.getElementById("audio").addEventListener("play",()=>document.body.classList.add("playing"))
