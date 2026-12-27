(() => {
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const api = async (a, body) => {
  const r = await fetch("server.php?a=" + a, body ? {method:"POST", headers:{"X-RH":"1","Content-Type":"application/json"}, body:JSON.stringify(body)} : {});
  const d = await r.json(); if (!r.ok) throw Error(d.error); return d;
};
window.rhApi = api;
const role = u => document.body.classList.toggle("is-admin", u?.role === "admin");
api("me").then(d => role(d.user)).catch(() => {});
const run = p => p.catch(e => alert(e.message || "ارتباط با سرور برقرار نشد"));
api("visit", {}).catch(() => {});
window.rhOrder = o => run((async () => {
  const {user} = await api("me");
  const method = user && confirm("پرداخت از کیف پول؟") ? "wallet" : confirm("پرداخت آنلاین؟") ? "online" : "manual";
  const r = await api("order", {...o, method});
  dispatchEvent(new Event("rh-ordered"));
  if (r.url) location.href = r.url; else alert("سفارش " + r.id + " ثبت شد");
})());
document.addEventListener("click", e => { const a = e.target.closest("[data-dl]"); if (a) api("dl", {title:"دانلود: " + a.dataset.dl}).catch(() => {}); });
document.getElementById("audio").addEventListener("play", () => { const title = document.getElementById("pTitle").textContent; api("dl", {title}).catch(() => {}); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
window.rhMsg = body => run(api("msg", {body}).then(() => alert("پیام ارسال شد")));
const rows = o => `${esc(o.at.slice(0,10))} | ${esc(o.items)} | ${Number(o.total).toLocaleString("fa-IR")} تومان`;
window.accountView = el => run((async () => {
  const {user} = await api("me"); role(user);
  if (!user) {
    el.innerHTML = `<h1>ورود و ثبت‌نام</h1><form class="card stack adm"><input name="phone" placeholder="موبایل" required><input name="pass" type="password" placeholder="رمز (دست‌کم ۸ نویسه)" required><input name="name" placeholder="نام (برای ثبت‌نام)"><input name="code" type="password" placeholder="کد راه‌اندازی (فقط مدیر)"><button value="login">ورود</button><button value="register">ثبت‌نام</button></form>`;
    el.querySelector("form").onsubmit = e => { e.preventDefault(); run(api(e.submitter.value, Object.fromEntries(new FormData(e.target))).then(() => accountView(el))); };
    return;
  }
  const {orders, balance, downloads} = await api("mine");
  el.innerHTML = `<h1>${esc(user.name || user.phone)}</h1><div class="card stack"><p>کیف پول: ${balance.toLocaleString("fa-IR")} تومان</p><details><summary>تاریخچهٔ دانلود و پخش</summary>${downloads.map(x => `<p>${esc(x.title)}</p>`).join("")}</details><h2>سفارش‌های من</h2>${orders.map(o => `<p>${rows(o)} (${esc(o.status)})</p>`).join("") || "<p>هنوز سفارشی ندارید.</p>"}<button id="save">ذخیرهٔ ذخیره‌ها در حساب</button><button id="load">بازیابی ذخیره‌ها</button><button id="out">خروج</button></div><form class="card stack adm" id="prof"><h2>تنظیمات حساب</h2><input name="name" value="${esc(user.name)}" placeholder="نام"><input name="old" type="password" placeholder="رمز فعلی"><input name="pass" type="password" placeholder="رمز تازه (اختیاری)"><label><input type="checkbox" name="sms" style="width:auto" ${+user.sms ? "checked" : ""}> پیامک جشنواره‌ها را دریافت می‌کنم</label><button>ذخیره</button></form><div id="dash"></div>`;
  el.querySelector("#prof").onsubmit = e => { e.preventDefault(); run(api("profile", Object.fromEntries(new FormData(e.target))).then(() => alert("ذخیره شد"))); };
  el.querySelector("#save").onclick = () => run(api("favs", {favs: [...JSON.parse(localStorage.getItem("rh_favs") || "[]"), ...JSON.parse(localStorage.getItem("rh_saved") || "[]").map(k => "s:" + k)]}).then(() => alert("ذخیره شد")));
  el.querySelector("#load").onclick = () => { const all = JSON.parse(user.favs); localStorage.setItem("rh_favs", JSON.stringify(all.filter(k => !k.startsWith("s:")))); localStorage.setItem("rh_saved", JSON.stringify(all.filter(k => k.startsWith("s:")).map(k => k.slice(2)))); alert("بازیابی شد"); };
  el.querySelector("#out").onclick = () => run(api("logout", {}).then(() => accountView(el)));
  if (user.role !== "admin") return;
  const d = await api("dash"), box = el.querySelector("#dash");
  box.innerHTML = `<div class="card stack adm"><h2>گزارش مدیر</h2><a class="btn" href="server.php?a=backup">دانلود پشتیبان</a>
  <p>بازدید (بارگذاری سایت): ${d.visits.map(v => esc(v.day) + ": " + v.n).join("، ")}</p><p>درآمد تأییدشده: ${d.income.map(v => esc(v.month) + ": " + Number(v.sum).toLocaleString("fa-IR")).join("، ") || "—"}</p>
  <form id="bc"><h3>پیام جشنواره (بالای سایت و پیامک)</h3><textarea name="text" required></textarea><button>ارسال</button></form><h3>سفارش‌ها و تطبیق واریزی</h3>${d.orders.map(o => `<form data-a="setorder" data-id="${o.id}"><p>${rows(o)} | ${esc(o.name)} ${esc(o.phone)}</p><select name="status">${["new","paid","sent","canceled"].map(s => `<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select><input name="payref" placeholder="شمارهٔ پیگیری واریز" value="${esc(o.payref)}"><button>ثبت</button></form>`).join("")}
  <h3>کاربران (CRM)</h3>${d.users.map(u => `<form data-a="setuser" data-id="${u.id}"><p>${esc(u.name)} ${esc(u.phone)} | ${u.orders} سفارش</p><select name="role"><option>user</option><option ${u.role==="admin"?"selected":""}>admin</option><option ${u.role==="blocked"?"selected":""}>blocked</option></select><input name="note" placeholder="یادداشت" value="${esc(u.note)}"><button>ثبت</button></form><form data-a="credit" data-id="${u.id}"><input name="amount" type="number" placeholder="شارژ کیف پول (تومان)"><button>شارژ</button></form>`).join("")}
  <h3>پیام‌ها</h3>${d.msgs.map(m => `<p>${esc(m.body)}</p>`).join("")}</div>`;
  const qs = await api("questions");
  box.firstElementChild.insertAdjacentHTML("beforeend", `<h3>پرسش‌های کاربران</h3>${qs.items.map(q => `<form data-a="answer" data-id="${q.id}"><p>${esc(q.body)}</p><textarea name="answer" placeholder="پاسخ">${esc(q.answer)}</textarea><button>ثبت پاسخ</button></form>`).join("")}`);
  const rep = await api("report");
  box.firstElementChild.insertAdjacentHTML("beforeend", `<h3>فروش هر محصول</h3>${Object.entries(rep.sales).map(([t, n]) => `<p>${esc(t)}: ${n}</p>`).join("") || "<p>هنوز فروشی ثبت نشده.</p>"}<h3>موجودی انبار</h3>${rep.stock.map(([t, n]) => `<p>${esc(t)}: ${n}${n < 5 ? " ⚠️" : ""}</p>`).join("")}<label>بازگردانی پشتیبان<input type="file" id="rs" accept=".sqlite"></label>`);
  box.querySelector("#rs").onchange = e => { if (!confirm("اطلاعات فعلی جایگزین شود؟")) return; const r = new FileReader(); r.onload = () => run(api("restore", {file:r.result.split(",")[1]}).then(() => alert("بازگردانی شد"))); r.readAsDataURL(e.target.files[0]); };
  box.querySelector("#bc").onsubmit = e => { e.preventDefault(); if (confirm("ارسال شود؟")) run(api("broadcast", Object.fromEntries(new FormData(e.target))).then(r => alert("منتشر شد. مشترکان پیامک: " + r.count))); };
  box.querySelectorAll("form[data-a]").forEach(f => f.onsubmit = e => { e.preventDefault(); run(api(f.dataset.a, {id:+f.dataset.id, ...Object.fromEntries(new FormData(f))}).then(() => alert("ثبت شد"))); });
})());
})();
