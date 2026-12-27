/* قرآن: متن، ترجمه و تفسیر از منبع‌های اصلی دریافت و روی دستگاه نگه داشته می‌شود */
(() => {
const N = ["فاتحه", "بقره", "آل‌عمران", "نساء", "مائده", "انعام", "اعراف", "انفال", "توبه", "یونس", "هود", "یوسف", "رعد", "ابراهیم", "حجر", "نحل", "اسراء", "کهف", "مریم", "طه", "انبیاء", "حج", "مؤمنون", "نور", "فرقان", "شعراء", "نمل", "قصص", "عنکبوت", "روم", "لقمان", "سجده", "احزاب", "سبأ", "فاطر", "یس", "صافات", "ص", "زمر", "غافر", "فصلت", "شورا", "زخرف", "دخان", "جاثیه", "احقاف", "محمد", "فتح", "حجرات", "ق", "ذاریات", "طور", "نجم", "قمر", "الرحمن", "واقعه", "حدید", "مجادله", "حشر", "ممتحنه", "صف", "جمعه", "منافقون", "تغابن", "طلاق", "تحریم", "ملک", "قلم", "حاقه", "معارج", "نوح", "جن", "مزمل", "مدثر", "قیامت", "انسان", "مرسلات", "نبأ", "نازعات", "عبس", "تکویر", "انفطار", "مطففین", "انشقاق", "بروج", "طارق", "اعلی", "غاشیه", "فجر", "بلد", "شمس", "لیل", "ضحی", "شرح", "تین", "علق", "قدر", "بینه", "زلزله", "عادیات", "قارعه", "تکاثر", "عصر", "همزه", "فیل", "قریش", "ماعون", "کوثر", "کافرون", "نصر", "مسد", "اخلاص", "فلق", "ناس"];
const TR = {makarem:"مکارم شیرازی", fooladvand:"فولادوند", ansarian:"انصاریان", ghomshei:"الهی قمشه‌ای"};
const TF = {"persian-mokhtasar":"المختصر فی التفسیر", "fr-tafsir-as-saadi":"تفسیر سعدی"};
const fa = n => Number(n).toLocaleString("fa-IR", {useGrouping:false});
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const pref = (k, d) => { try { return localStorage.getItem("q_" + k) || d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem("q_" + k, v); } catch {} };
async function get(url) {
  let c; try { c = await caches.open("quran-v1"); const hit = await c.match(url); if (hit) return await hit.json(); } catch {}
  const r = await fetch(url); if (!r.ok) throw new Error(r.status);
  try { await c?.put(url, r.clone()); } catch {}
  return r.json();
}
let all;
const local = () => all ||= fetch("quran/quran.json").then(r => r.ok ? r.json() : null).then(d => d?.length === 114 ? d : null).catch(() => null);
async function surah(el, n) {
  const tr = pref("tr", "makarem"), tf = pref("tf", "persian-mokhtasar"), key = location.hash;
  const opts = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${k}"${k === v ? " selected" : ""}>${t}</option>`).join("");
  el.innerHTML = `<h1>سورهٔ ${N[n - 1]}</h1><p><a href="#prayers/quran">همهٔ سوره‌ها</a></p><div class="card stack"><label>ترجمه<select id="qtr">${opts(TR, tr)}</select></label><label>تفسیر<select id="qtf">${opts(TF, tf)}</select></label></div><div id="ayat"><p class="card">در حال دریافت سوره…</p></div>
  <div class="row">${n > 1 ? `<a class="btn" href="#prayers/quran-${n - 1}">سورهٔ قبل</a>` : ""}${n < 114 ? `<a class="btn primary" href="#prayers/quran-${n + 1}">سورهٔ بعد</a>` : ""}</div>`;
  el.querySelector("#qtr").onchange = e => { save("tr", e.target.value); surah(el, n); };
  el.querySelector("#qtf").onchange = e => { save("tf", e.target.value); surah(el, n); };
  const box = el.querySelector("#ayat");
  try {
    const own = tr === "makarem" && tf === "persian-mokhtasar" ? (await local())?.[n - 1] : null;
    const [q, t] = own ? [{data:[{ayahs:own.ayahs.map((a, i) => ({text:a[0], numberInSurah:i + 1}))}, {ayahs:own.ayahs.map(a => ({text:a[1]}))}]}, {ayahs:Object.fromEntries(own.ayahs.map((a, i) => [i + 1, a[2]]))}] : await Promise.all([
      get(`https://api.alquran.cloud/v1/surah/${n}/editions/quran-uthmani,fa.${tr}`),
      get(`https://cdn.jsdelivr.net/gh/meibassam/Quran-Data-JSON@main/tafsir/fa/${tf}/${String(n).padStart(3, "0")}.json`).catch(() => null)]);
    if (location.hash !== key || !box.isConnected) return;
    const [ar, m] = q.data;
    box.innerHTML = (t ? "" : `<p class="card">تفسیر دریافت نشد؛ بعداً دوباره باز کنید.</p>`) + ar.ayahs.map((x, i) => `<article class="card ayah"><p class="arabic" lang="ar">${esc(x.text)} ﴿${fa(x.numberInSurah)}﴾</p><p>${esc(m.ayahs[i].text)}</p>${t?.ayahs?.[x.numberInSurah] ? `<details><summary>تفسیر</summary><p>${esc(t.ayahs[x.numberInSurah])}</p></details>` : ""}</article>`).join("") + `<p class="muted">متن و ترجمه: alquran.cloud · تفسیر: Quran-Data-JSON</p>`;
  } catch { box.innerHTML = `<p class="card">سوره دریافت نشد. اینترنت را بررسی کنید و دوباره باز کنید.</p>`; }
}
window.quranPage = (el, id) => {
  if (!id) { el.innerHTML = `<h1>ادعیه و قرآن</h1><div class="covers"><a href="#prayers/quran"><b>قرآن کریم</b><small>۱۱۴ سوره با ترجمه و تفسیر</small></a><a href="#prayers/dua" class="dua"><b>دعا و زیارت</b><small>زیارت عاشورا و دعاها</small></a></div>`; return true; }
  if (id === "quran") {
    el.innerHTML = `<h1>قرآن کریم</h1><p><a href="#prayers">بازگشت</a></p><input id="qs" type="search" placeholder="نام یا شمارهٔ سوره" aria-label="جست‌وجوی سوره"><div class="surahs">${N.map((s, i) => `<a class="card" data-s="${s} ${i + 1} ${fa(i + 1)}" href="#prayers/quran-${i + 1}"><small>${fa(i + 1)}</small> ${s}</a>`).join("")}</div>`;
    el.querySelector("#qs").oninput = e => el.querySelectorAll("[data-s]").forEach(a => a.hidden = !a.dataset.s.includes(e.target.value.trim()));
    return true;
  }
  const n = +/^quran-(\d+)$/.exec(id)?.[1];
  if (n >= 1 && n <= 114) { surah(el, n); return true; }
  return false;
};
window.plusViews = window.plusViews || {};
window.plusViews.books = async el => {
  el.innerHTML = `<h1>کتابخانه</h1><label class="card admin-only">افزودن کتاب (PDF تا ۸ مگابایت)<input type="file" id="bk" accept="application/pdf"></label><div id="bl" class="grid"></div>`;
  el.querySelector("#bk").onchange = e => { const f = e.target.files[0]; if (!f) return; if (f.size > 8e6) return alert("فایل بزرگ‌تر از ۸ مگابایت است");
    const r = new FileReader(); r.onload = () => rhApi("upload", {kind:"book", name:f.name.replace(/\.pdf$/i, ""), file:r.result.split(",")[1]}).then(() => window.plusViews.books(el)).catch(x => alert(x.message)); r.readAsDataURL(f); };
  const m = await fetch("media.php").then(r => r.json()).catch(() => ({}));
  const box = el.querySelector("#bl"); if (!box) return;
  box.innerHTML = (m.books || []).map(f => { const t = esc(f.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ")), u = "uploads/books/" + encodeURIComponent(f); return `<div class="card"><h3>${t}</h3><a class="btn primary" href="${u}" target="_blank">خواندن</a> <a class="btn" href="${u}" download data-dl="${t}">دانلود</a></div>`; }).join("") || "<p>هنوز کتابی اضافه نشده است.</p>";
};
})();
