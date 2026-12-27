/* خوش‌آمدگویی، معرفی PDF، تخفیف‌ها و کاشی‌های تصویری صفحهٔ اول */
(() => {
const D = window.SITE_DATA, esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const tiles = [["shop","🛍","فروشگاه"],["prayers","📖","ادعیه"],["maddahi","🎙","مداحی"],["clips","🎬","نماهنگ"],["gallery","🖼","گالری"],["salawat","📿","صلوات"],["martyrs","🌷","شهدا"],["books","📚","کتابخانه"]];
const base = window.plusViews.home;
window.plusViews.home = el => {
  base(el);
  el.querySelector(".circles")?.remove();
  const off = (D.coupons || []).filter(c => c.isActive);
  const mag = (D.magazine || []).map((x, i) => [x, x.at || 0, i]).sort((a, b) => b[1] - a[1] || b[2] - a[2])[0]?.[0];
  el.insertAdjacentHTML("afterbegin", `<section class="card welcome"><h1>سلام، خوش آمدید</h1><p>اینجا «ریحانة الحسین ۳۱۵» است، به یاد دختر سه‌سالهٔ امام حسین (ع). دعایی بخوانید، صلواتی بفرستید و اگر دلتان خواست، کنار ما خادم باشید.</p></section>
  <section class="card" id="intro"><h2>معرفی ما</h2><div id="introFile"><p>فایل معرفی به‌زودی اینجا قرار می‌گیرد.</p></div><label class="admin-only">بارگذاری PDF معرفی (تا ۸ مگابایت)<input type="file" id="introUp" accept="application/pdf"></label></section>
  ${mag ? `<a class="card offers" href="#magazine"><h2>تازه از نشریه</h2>${mag.image ? `<img src="${esc(mag.image)}" alt="" style="max-width:100%;border-radius:12px">` : ""}<h3>${esc(mag.title)}</h3><p class="muted">${esc(String(mag.text || "").slice(0, 120))}</p></a>` : `<section class="card"><h2>تازه از نشریه</h2><p>هنوز مطلبی در نشریه منتشر نشده است.</p></section>`}
  <a class="card offers" href="#shop"><h2>تخفیف‌ها و خبرهای فروشگاه</h2><p>${esc(D.site.notice)}</p>${off.map(c => `<p>کد <b>${esc(c.code)}</b>: ${Number(c.discountPercent).toLocaleString("fa-IR")}٪ تخفیف</p>`).join("")}</a>
  <nav class="tiles" aria-label="بخش‌ها">${tiles.map(([h, i, t]) => `<a class="card" href="#${h}" data-k="${h}"><i aria-hidden="true">${i}</i><b>${t}</b></a>`).join("")}</nav>`);
  el.querySelector("#introUp").onchange = e => { const file = e.target.files[0]; if (!file) return; if (file.size > 8e6) return alert("فایل بزرگ‌تر از ۸ مگابایت است");
    const r = new FileReader(); r.onload = () => rhApi("upload", {kind:"intro", file:r.result.split(",")[1]}).then(() => { alert("فایل معرفی ثبت شد"); window.plusViews.home(el); }).catch(x => alert(x.message)); r.readAsDataURL(file); };
  fetch("media.php").then(r => r.json()).then(m => {
    (m.home || []).forEach(f => { const a = el.querySelector(`[data-k="${f.replace(/\.[^.]+$/, "").toLowerCase()}"]`);
      a?.querySelector("i").replaceWith(Object.assign(document.createElement("img"), {src:"uploads/home/" + encodeURIComponent(f), alt:""})); });
    const box = el.querySelector("#intro"), f = m.pdf?.[0];
    if (box && f) { el.querySelector("#introFile").innerHTML = `<a class="btn primary" href="uploads/pdf/${encodeURIComponent(f)}" target="_blank">دیدن فایل PDF معرفی</a>`; }
  }).catch(() => {});
};
const menu = document.getElementById("menuBtn");
addEventListener("DOMContentLoaded", () => document.getElementById("dockMenu").onclick = e => { e.stopPropagation(); menu.click(); });
})();
/* خوش‌آمدگویی همیشه اولین بخش باشد */
(() => { const prev = window.afterRender;
window.afterRender = (page, el) => { prev?.(page, el); const w = page === "home" && el.querySelector(".welcome"); if (w) el.prepend(w); }; })();
/* پایین صفحهٔ اول: لوگو، کیو‌آر کد و اینماد */
(() => {
const ENAMAD = {id: "", code: ""}; // شناسه و کدی که enamad.ir به شما می‌دهد
const prev = window.afterRender;
window.afterRender = (page, el) => {
  prev?.(page, el);
  if (page !== "home" || el.querySelector(".brandfoot")) return;
  const q = `id=${encodeURIComponent(ENAMAD.id)}&Code=${encodeURIComponent(ENAMAD.code)}`;
  const seal = ENAMAD.id && ENAMAD.code ? `<a referrerpolicy="origin" target="_blank" href="https://trustseal.enamad.ir/?${q}"><img referrerpolicy="origin" src="https://trustseal.enamad.ir/logo.aspx?${q}" alt="نماد اعتماد الکترونیکی"></a>` : "<span>جای نماد اینماد</span>";
  el.insertAdjacentHTML("beforeend", `<footer class="brandfoot"><img class="mark" src="logo.png" alt="ریحانة الحسین"><div class="slots"><div class="qr"><span>جای کیو‌آر کد</span></div><div>${seal}</div></div></footer>`);
  fetch("media.php").then(r => r.json()).then(m => {
    const f = m.qr?.[0];
    if (f) el.querySelector(".brandfoot .qr").replaceChildren(Object.assign(document.createElement("img"), {src:"uploads/qr/" + encodeURIComponent(f), alt:"کیو‌آر کد"}));
  }).catch(() => {});
};
})();
