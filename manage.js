/* داشبورد مدیر */
(() => {
const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const fa = n => Number(n || 0).toLocaleString("fa-IR");
const date = s => new Date(s).toLocaleString("fa-IR", {dateStyle:"short", timeStyle:"short"});
const ST = {new:"جدید", paid:"پرداخت‌شده", sent:"ارسال‌شده", canceled:"لغو"};
const fail = e => alert(e.message || "ارتباط با سرور برقرار نشد");
const post = (a, body, then) => rhApi(a, body).then(then).catch(fail);
const csv = (name, rows) => { const cell = v => { v = String(v ?? ""); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  Object.assign(document.createElement("a"), {href:URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\n")], {type:"text/csv"})), download:name}).click(); };
const table = (head, rows) => `<div class="tbl"><table><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("") || `<tr><td>موردی نیست</td></tr>`}</table></div>`;
const tabs = {
  async "بارگذاری"(box) {
    const dirs = {audio:["مداحی (mp3, m4a)",".mp3,.m4a"], gallery:["عکس گالری",".jpg,.jpeg,.png,.webp"], books:["کتاب (PDF)",".pdf"], pdf:["PDF معرفی",".pdf"], clips:["نماهنگ (mp4, webm)",".mp4,.webm"], home:["عکس کاشی صفحهٔ اول",".jpg,.jpeg,.png,.webp"], logo:["لوگوی دایره",".jpg,.jpeg,.png,.webp"], qr:["کیو‌آر کد",".jpg,.jpeg,.png,.webp"]};
    const tiles = {shop:"فروشگاه", prayers:"ادعیه", maddahi:"مداحی", clips:"نماهنگ", gallery:"گالری", salawat:"صلوات", martyrs:"شهدا", books:"کتابخانه"};
    const opt = o => Object.entries(o).map(([k, v]) => `<option value="${k}">${Array.isArray(v) ? v[0] : v}</option>`).join("");
    box.innerHTML = `<form class="card stack" id="up"><label>چه چیزی می‌گذارید؟<select name="dir">${opt(dirs)}</select></label><label class="nm">عنوان<input name="title" maxlength="60" placeholder="خالی: نام خود فایل"></label><label class="tl" hidden>برای کدام کاشی<select name="tile">${opt(tiles)}</select></label><label>فایل<input type="file" name="file" required></label><progress max="1" value="0" hidden></progress><button class="primary">بارگذاری</button><p class="msg" role="status"></p></form><div id="files"></div>`;
    const f = box.querySelector("#up"), msg = f.querySelector(".msg"), bar = f.querySelector("progress"), list = box.querySelector("#files");
    const send = data => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open("POST", "server.php?a=media"); x.setRequestHeader("X-RH", "1");
      x.upload.onprogress = e => bar.value = e.loaded / e.total;
      x.onload = () => { let r = {}; try { r = JSON.parse(x.responseText); } catch {} x.status === 200 && r.ok ? ok() : no(new Error(r.error || "خطا در بارگذاری")); };
      x.onerror = () => no(new Error("اتصال قطع شد")); x.send(data); });
    const show = async () => {
      const dir = f.elements.dir.value, all = await fetch("media.php?t=" + Date.now()).then(r => r.json()).catch(() => ({}));
      list.innerHTML = (all[dir] || []).map((n, i) => `<div class="row item"><span style="flex:1">${esc(n)}</span><button type="button" data-i="${i}">حذف</button></div>`).join("") || "<p>هنوز فایلی در این بخش نیست.</p>";
      list.querySelectorAll("[data-i]").forEach(b => b.onclick = async () => { const n = all[dir][b.dataset.i]; if (!confirm(`«${n}» حذف شود؟`)) return;
        const d = new FormData(); d.set("dir", dir); d.set("delete", n); try { await send(d); show(); } catch (e) { msg.textContent = e.message; } });
    };
    const pick = () => { const d = f.elements.dir.value; f.file.accept = dirs[d][1]; f.querySelector(".tl").hidden = d !== "home"; f.querySelector(".nm").hidden = d === "home" || d === "pdf"; msg.textContent = ""; show(); };
    f.elements.dir.onchange = pick; pick();
    f.onsubmit = async e => { e.preventDefault(); const file = f.file.files[0], d = new FormData(), button = f.querySelector("button");
      d.set("dir", f.elements.dir.value); d.set("name", f.elements.dir.value === "home" ? f.tile.value : f.elements.title.value.trim() || file.name.replace(/\.[^.]+$/, "")); d.set("file", file);
      button.disabled = true; bar.hidden = false; msg.textContent = "در حال بارگذاری…";
      try { await send(d); msg.textContent = "بارگذاری شد."; f.file.value = f.elements.title.value = ""; show(); } catch (x) { msg.textContent = x.message; }
      button.disabled = false; bar.hidden = true; };
  },
  async "کسب‌وکار"(box) {
    const [s, o] = await Promise.all([rhApi("sales"), rhApi("orders")]);
    const days = Object.entries(s.days), month = d => new Date(d).toLocaleDateString("fa-IR-u-ca-persian", {year:"numeric", month:"long"});
    const iso = n => new Date(Date.now() - n * 864e5).toLocaleDateString("sv-SE");
    const since = n => days.filter(([d]) => d >= iso(n)).reduce((a, [, v]) => a + v, 0);
    const months = {}; days.forEach(([d, v]) => months[month(d)] = (months[month(d)] || 0) + v);
    const last = Object.entries(months).slice(-6), max = Math.max(1, ...last.map(x => x[1]));
    const stats = {"درآمد امروز":since(0), "۷ روز اخیر":since(6), "۳۰ روز اخیر":since(29), "کل درآمد":s.sum, "میانگین هر سفارش":Math.round(s.sum / (s.count || 1))};
    box.innerHTML = `<div class="stats">${Object.entries(stats).map(([k, v]) => `<div><b>${fa(v)}</b><small>${k} (تومان)</small></div>`).join("")}<div><b>${fa(o.items.filter(x => x.status === "new").length)}</b><small>سفارش در انتظار</small></div></div>
      <div class="card stack"><h3>درآمد ماهانه</h3>${last.map(([k, v]) => `<div><small>${k}: ${fa(v)} تومان</small><div style="height:10px;border-radius:5px;background:#8b1e24;width:${v / max * 100}%"></div></div>`).join("") || "<p>هنوز فروش پرداخت‌شده‌ای ثبت نشده است.</p>"}</div>
      <h3>پرفروش‌ترین‌ها</h3>${table(["محصول", "تعداد"], Object.entries(s.items).slice(0, 5).map(([k, v]) => [esc(k), fa(v)]))}`;
  },
  async "خلاصه"(box) { const d = await rhApi("overview"); box.innerHTML = `<div class="stats">${Object.entries(d).map(([k, v]) => `<div><b>${fa(v)}</b><small>${k}</small></div>`).join("")}</div><a class="btn" href="#admin">مدیریت محتوا</a>`; },
  async "کاربران"(box) { const {items} = await rhApi("users");
    box.innerHTML = `<input type="search" placeholder="نام یا شماره" aria-label="جست‌وجوی کاربر"><div></div>`;
    const draw = q => { box.lastChild.innerHTML = items.filter(u => (u.name + u.phone).includes(q)).slice(0, 50).map(u => `<details class="card" data-id="${u.id}"><summary>${esc(u.name || u.phone)} · ${fa(u.balance)} تومان</summary><p>${esc(u.phone)} · ${fa(u.orders)} سفارش</p>
      <form class="row" data-a="setuser"><select name="role">${[["user","کاربر"],["admin","مدیر"],["blocked","مسدود"]].map(([v, t]) => `<option value="${v}" ${u.role === v ? "selected" : ""}>${t}</option>`).join("")}</select><input name="note" value="${esc(u.note)}" placeholder="یادداشت"><button>ثبت</button></form>
      <form class="row" data-a="credit"><input name="amount" type="number" required placeholder="مبلغ (منفی = برداشت)"><input name="note" placeholder="بابت"><button>کیف پول</button></form></details>`).join("");
      $$("form", box).forEach(f => f.onsubmit = e => { e.preventDefault(); const body = {id:+f.parentElement.dataset.id, ...Object.fromEntries(new FormData(f))}; if (confirm("انجام شود؟")) post(f.dataset.a, body, () => tabs["کاربران"](box)); }); };
    box.firstChild.oninput = e => draw(e.target.value); draw(""); },
  async "کیف پول"(box) { const {items} = await rhApi("txs"); box.innerHTML = table(["زمان","کاربر","مبلغ","بابت"], items.map(t => [date(t.at), esc(t.name || t.phone), fa(t.amount), esc(t.note)])); },
  async "سفارش‌ها"(box) { const {items} = await rhApi("orders");
    box.innerHTML = items.map(o => `<form class="card stack" data-id="${o.id}"><b>سفارش ${fa(o.id)} · ${fa(o.total)} تومان</b><small>${esc(o.name)} ${esc(o.phone)} · ${date(o.at)}<br>${esc(o.items)}</small><div class="row"><select name="status">${Object.entries(ST).map(([v, t]) => `<option value="${v}" ${o.status === v ? "selected" : ""}>${t}</option>`).join("")}</select><input name="payref" value="${esc(o.payref)}" placeholder="پیگیری واریز"><button>ثبت</button></div></form>`).join("") || "<p>سفارشی نیست.</p>";
    $$("form", box).forEach(f => f.onsubmit = e => { e.preventDefault(); post("setorder", {id:+f.dataset.id, ...Object.fromEntries(new FormData(f))}, () => alert("ثبت شد")); }); },
  async "گزارش فروش"(box) {
    box.innerHTML = `<form class="row"><label>از<input type="date" name="from"></label><label>تا<input type="date" name="to"></label><button class="primary">نمایش</button></form><div></div>`;
    const show = async () => { const f = new FormData(box.firstChild), d = await rhApi(`sales&from=${f.get("from") || "0000"}&to=${f.get("to") || "9999"}`), days = Object.entries(d.days), max = Math.max(1, ...days.map(x => x[1]));
      box.lastChild.innerHTML = `<div class="stats"><div><b>${fa(d.sum)}</b><small>فروش (تومان)</small></div><div><b>${fa(d.count)}</b><small>سفارش موفق</small></div></div>${days.slice(-14).map(([k, v]) => `<div class="bar"><small>${new Date(k).toLocaleDateString("fa-IR")}</small><i style="width:${v / max * 55}%"></i><small>${fa(v)}</small></div>`).join("")}<h3>فروش محصولات</h3>${table(["محصول","تعداد"], Object.entries(d.items).map(([t, n]) => [esc(t), fa(n)]))}<button>خروجی اکسل (CSV)</button>`;
      $("button", box.lastChild).onclick = () => csv("sales.csv", [["روز","فروش"], ...days, [], ["محصول","تعداد"], ...Object.entries(d.items)]); };
    box.firstChild.onsubmit = e => { e.preventDefault(); show().catch(fail); }; await show(); },
  async "پشتیبان"(box) { const {items} = await rhApi("backups");
    box.innerHTML = `<div class="row"><a class="btn primary" href="server.php?a=backup">دانلود پشتیبان همین لحظه</a><button id="now">ساخت نسخه روی سرور</button></div>${table(["فایل","زمان","حجم (KB)"], items.map(b => [esc(b.name), date(b.at), fa(Math.ceil(b.size / 1024))]))}
      <form class="card stack"><h3>بازگردانی</h3><input type="file" accept=".sqlite" required><input type="password" required placeholder="رمز مدیر"><button>بازگردانی</button></form>`;
    $("#now", box).onclick = () => post("backupnow", {}, () => tabs["پشتیبان"](box));
    $("form", box).onsubmit = e => { e.preventDefault(); const [file, pass] = e.target, r = new FileReader(); if (!confirm("اطلاعات فعلی جایگزین شود؟")) return;
      r.onload = () => post("restore", {file:r.result.split(",")[1], pass:pass.value}, () => alert("بازگردانی شد")); r.readAsDataURL(file.files[0]); }; },
  async "امنیت"(box) { const {items} = await rhApi("seclog"); box.innerHTML = table(["زمان","رویداد","IP","جزئیات"], items.map(l => [date(l.at), esc(l.event), esc(l.ip), esc(l.detail)])); }
};
let cur = "کسب‌وکار";
window.plusViews.manage = async el => {
  const me = await rhApi("me").catch(() => null);
  if (!me) { el.innerHTML = `<div class="card"><h1>سرور در دسترس نیست</h1><p>پنل مدیریت فقط وقتی کار می‌کند که سایت روی هاست دارای PHP باشد. باز کردن فایل‌ها روی گوشی کافی نیست.</p></div>`; return; }
  const {user} = me;
  if (user?.role !== "admin") { el.innerHTML = `<div class="card"><h1>ویژهٔ مدیر</h1><p>با حساب مدیر <a href="#account">وارد شوید</a>.</p><p>ساخت حساب مدیر: در «حساب من» با یک شمارهٔ تازه و «کد راه‌اندازی» (مقدار SETUP_CODE در فایل rh_private/.env) ثبت‌نام کنید.</p></div>`; return; }
  el.innerHTML = `<h1>داشبورد مدیر</h1><div class="row mtabs">${Object.keys(tabs).map(t => `<button aria-pressed="${t === cur}">${t}</button>`).join("")}</div><div></div>`;
  $$(".mtabs button", el).forEach(b => b.onclick = () => { cur = b.textContent; window.plusViews.manage(el); });
  tabs[cur](el.lastChild).catch(fail);
};
})();
