/* جست‌وجوی پیشرفته، ذخیره و اشتراک، ذکر، تازه‌ها، مناسبت‌ها، دانستنی‌ها، پرسش و پاسخ */
(() => {
const D = window.SITE_DATA;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const norm = s => String(s).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\u064B-\u065F\u0670\u200c]/g, "").toLowerCase();
const saved = () => { try { return JSON.parse(localStorage.getItem("rh_saved")) || []; } catch { return []; } };
const TYPES = {prayers:"دعا و زیارت",news:"اخبار",tracks:"مداحی",clips:"نماهنگ",products:"محصول",publications:"انتشارات",facts:"دانستنی",magazine:"نشریه",martyrs:"شهدا"};
const LINK = {prayers:x => "prayers/" + x.id, news:() => "news", tracks:() => "maddahi", clips:() => "clips", products:x => "shop/" + x.id, publications:() => "publications", occasions:() => "occasions", facts:() => "facts", months:() => "months", magazine:() => "magazine", kits:() => "kits", martyrs:() => "martyrs"};
const items = () => Object.keys(TYPES).flatMap(t => (D[t] || []).map(x => {
  const title = x.title || x.name || "";
  return {t, key:t + "|" + title, title, at:x.at || 0, href:"#" + LINK[t](x), body:Object.values(x).filter(v => typeof v === "string").join(" ")};
}));
const card = i => `<div class="card"><small class="muted">${TYPES[i.t]}</small><h3><a href="${esc(i.href)}">${esc(i.title)}</a></h3><button data-save="${esc(i.key)}">${saved().includes(i.key) ? "★ ذخیره شده" : "☆ ذخیره"}</button> <button data-share="${esc(i.title)}" data-url="${esc(i.href)}">اشتراک‌گذاری</button></div>`;
const grid = list => `<div class="grid">${list.map(card).join("") || "<p>موردی نیست.</p>"}</div>`;
document.addEventListener("click", async e => {
  const s = e.target.closest("[data-save]"), h = e.target.closest("[data-share]");
  if (s) { const k = s.dataset.save, l = saved(), on = !l.includes(k); localStorage.setItem("rh_saved", JSON.stringify(on ? [...l, k] : l.filter(x => x !== k))); s.textContent = on ? "★ ذخیره شده" : "☆ ذخیره"; }
  if (h) { const url = new URL(h.dataset.url, location.href).href;
    try { if (navigator.share) await navigator.share({title:h.dataset.share, url}); else { await navigator.clipboard.writeText(h.dataset.share + "\n" + url); alert("پیوند کپی شد"); } } catch {} }
});
window.moreViews = {
  search(el) {
    el.innerHTML = `<h1>جست‌وجوی پیشرفته</h1><div class="row"><input id="sq" type="search" placeholder="همهٔ واژه‌ها را جست‌وجو می‌کند" aria-label="عبارت"><select id="st" aria-label="دسته"><option value="">همهٔ مطالب</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div><div id="sr"></div>`;
    const run = () => { const words = norm(el.querySelector("#sq").value).split(/\s+/).filter(Boolean), t = el.querySelector("#st").value;
      el.querySelector("#sr").innerHTML = words.length || t ? grid(items().filter(i => (!t || i.t === t) && words.every(w => norm(i.body).includes(w)))) : "<p>عبارتی بنویسید یا دسته‌ای انتخاب کنید.</p>"; };
    el.querySelector("#sq").oninput = run; el.querySelector("#st").onchange = run; run();
  },
  saved(el) { el.innerHTML = "<h1>ذخیره‌شده‌ها</h1>" + grid(items().filter(i => saved().includes(i.key))); },
  occasions(el) {
    el.innerHTML = `<h1>آرشیو مناسبت‌ها</h1>${(D.occasions || []).map(o => `<section class="card">${o.poster ? `<img src="${esc(o.poster)}" alt="پوستر ${esc(o.title)}" loading="lazy" style="max-width:100%">` : ""}<h2>${esc(o.title)}</h2><p>${esc(o.text)}</p>${o.hadith ? `<blockquote>${esc(o.hadith)}</blockquote>` : ""}${o.audio ? `<audio controls preload="none" src="${esc(o.audio)}" style="width:100%"></audio>` : ""}<button data-share="${esc(o.title)}" data-url="#occasions">اشتراک‌گذاری</button></section><p></p>`).join("")}`;
  },
  facts(el) { el.innerHTML = `<h1>دانستنی‌های مذهبی</h1><div class="grid">${(D.facts || []).map(f => `<div class="card"><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p><button data-save="${esc("facts|" + f.title)}">${saved().includes("facts|" + f.title) ? "★ ذخیره شده" : "☆ ذخیره"}</button></div>`).join("")}</div>`; },
  ask(el) {
    el.innerHTML = `<h1>پرسش و پاسخ مذهبی</h1><form class="card stack adm"><textarea name="body" required maxlength="1000" placeholder="پرسش شما" aria-label="پرسش"></textarea><button>ارسال پرسش</button><p class="muted">برای پرسیدن باید وارد حساب شوید. پرسش و پاسخِ آن برای همه نمایش داده می‌شود؛ اطلاعات شخصی ننویسید.</p></form><div id="qa"></div>`;
    el.querySelector("form").onsubmit = e => { e.preventDefault(); rhApi("ask", Object.fromEntries(new FormData(e.target))).then(() => { e.target.reset(); alert("پرسش ثبت شد"); }).catch(x => alert(x.message)); };
    rhApi("qa").then(d => el.querySelector("#qa").innerHTML = d.items.map(q => `<div class="card"><h3>${esc(q.body)}</h3><p>${q.answer ? esc(q.answer) : "در انتظار پاسخ"}</p></div><p></p>`).join("")).catch(() => {});
  }
};
window.afterRender = (page, el) => {
  if (page === "prayers") el.querySelector("article .row")?.insertAdjacentHTML("beforeend", `<button data-share="${esc(el.querySelector("article h2").textContent)}" data-url="${esc(location.hash || "#prayers")}">اشتراک‌گذاری</button>`);
};
})();

/* کلیپ کوتاه، نظرسنجی، حدیث تصادفی، نذر صلوات */
(() => {
const D = window.SITE_DATA;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const fail = e => alert(e.message || "ارتباط با سرور برقرار نشد");
const all = [D.hadith, ...(D.hadiths || [])];
const hadith = all[Math.floor(Math.random() * all.length)];
window.moreViews.shorts = el => {
  el.innerHTML = `<h1>کلیپ‌های کوتاه</h1><div style="max-width:360px;margin:auto">${(D.shorts || []).map(c => `<div class="card"><video controls playsinline loop preload="metadata" src="${esc(c.file)}" style="width:100%;aspect-ratio:9/16;border-radius:14px;background:#000"></video><h3>${esc(c.title)}</h3><button data-share="${esc(c.title)}" data-url="${esc(c.file)}">اشتراک‌گذاری</button></div><p></p>`).join("") || "<p>هنوز کلیپی منتشر نشده است.</p>"}</div>`;
  const v = [...el.querySelectorAll("video")];
  v.forEach(x => x.onplay = () => { document.getElementById("audio").pause(); v.forEach(o => o !== x && o.pause()); });
};
window.moreViews.polls = el => {
  const draw = async () => {
    const r = await rhApi("polls").catch(() => ({counts:[]}));
    el.innerHTML = `<h1>نظرسنجی مذهبی</h1>${(D.polls || []).map(p => `<section class="card stack"><h2>${esc(p.title)}</h2>${String(p.options).split("|").map((o, i) => `<button data-poll="${p.id}" data-choice="${i}">${esc(o)}: ${Number(r.counts.find(c => c.poll == p.id && c.choice == i)?.n || 0).toLocaleString("fa-IR")} رأی</button>`).join("")}</section><p></p>`).join("")}<p class="muted">برای رأی دادن وارد حساب شوید. هر کاربر در هر موضوع یک رأی دارد.</p>`;
    el.querySelectorAll("[data-poll]").forEach(b => b.onclick = () => rhApi("vote", {poll:+b.dataset.poll, choice:+b.dataset.choice}).then(draw).catch(fail));
  };
  draw();
};
window.moreViews.nazr = el => {
  el.innerHTML = `<h1>نذر صلوات</h1><div class="card stack" style="text-align:center"><p>مجموع صلوات‌های اهدایی</p><p id="tot" style="font-size:44px">…</p><form class="stack"><input name="n" type="number" min="1" max="100000" required placeholder="تعداد صلوات" aria-label="تعداد"><button>ثبت نذر</button></form><p class="muted">برای ثبت، وارد حساب شوید.</p></div>`;
  const load = () => rhApi("nazr").then(r => el.querySelector("#tot").textContent = Number(r.total).toLocaleString("fa-IR")).catch(() => {});
  el.querySelector("form").onsubmit = e => { e.preventDefault(); rhApi("addnazr", {n:+e.target.n.value}).then(() => { e.target.reset(); load(); alert("قبول باشد"); }).catch(fail); };
  load();
};
const before = window.afterRender;
window.afterRender = (page, el) => {
  before(page, el);
  const box = page === "home" && el.querySelector(".hadith");
  if (box) box.innerHTML = `<h2>حدیث</h2><blockquote>${esc(hadith.arabic)}</blockquote><p>${esc(hadith.persian)}</p><p class="muted">${esc(hadith.source)}</p>`;
};
})();

/* ماه‌های قمری، نشریه، مناسبت‌نامه، شهدا */
(() => {
const D = window.SITE_DATA;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const img = x => x.image ? `<img src="${esc(x.image)}" alt="${esc(x.title)}" loading="lazy" style="max-width:100%;border-radius:14px">` : "";
const share = (x, page) => `<button data-share="${esc(x.title)}" data-url="#${page}">اشتراک‌گذاری</button>`;
const list = (el, title, html) => el.innerHTML = `<h1>${title}</h1><div class="grid">${html || "<p>هنوز مطلبی منتشر نشده است.</p>"}</div>`;
window.moreViews.months = el => {
  const now = +new Intl.DateTimeFormat("en-US-u-ca-islamic-civil", {month:"numeric"}).format(new Date(Date.now() + (D.site.hijriOffset || 0) * 864e5));
  el.innerHTML = `<h1>آرشیو ماه‌های قمری</h1>${(D.months || []).map((m, i) => `<details class="card" ${i + 1 === now ? "open" : ""}><summary><b>${esc(m.title)}</b>${i + 1 === now ? " (ماه جاری)" : ""}</summary><h3>اعمال</h3><p style="white-space:pre-line">${esc(m.deeds)}</p><p style="white-space:pre-line">${esc(m.text)}</p>${share(m, "months")}</details><p></p>`).join("")}`;
};
window.moreViews.magazine = el => list(el, "نشریه ریحانة الحسین", (D.magazine || []).map(x => `<article class="card">${img(x)}<h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${x.file ? `<a class="btn" href="${esc(x.file)}" target="_blank" rel="noopener">خواندن و دانلود</a> ` : ""}${share(x, "magazine")}</article>`).join(""));
window.moreViews.kits = el => {
  list(el, "مناسبت‌نامه", (D.kits || []).map((x, i) => `<article class="card"><h3>${esc(x.title)}</h3><p style="white-space:pre-line">${esc(x.text)}</p>${x.file ? `<a href="${esc(x.file)}" download>دانلود فایل</a> ` : ""}<button data-copy="${i}">کپی متن</button> ${share(x, "kits")}</article>`).join(""));
  el.querySelectorAll("[data-copy]").forEach(b => b.onclick = () => navigator.clipboard.writeText(D.kits[b.dataset.copy].text).then(() => b.textContent = "کپی شد"));
};
window.moreViews.martyrs = el => list(el, "زندگی‌نامه شهدا", (D.martyrs || []).map(x => `<article class="card">${img(x)}<h3>${esc(x.title)}</h3><p style="white-space:pre-line">${esc(x.text)}</p>${share(x, "martyrs")}</article>`).join(""));
})();
