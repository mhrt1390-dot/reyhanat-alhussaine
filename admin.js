/* ساعت، بستن فهرست، و پنل مدیریت محتوا */
(() => {
const side = document.getElementById("side");
const t = Object.assign(document.createElement("button"), {className:"side-toggle glass", textContent:"☰", ariaLabel:"فهرست"});
const sync = off => { document.body.classList.toggle("no-side", off); t.setAttribute("aria-expanded", !off); try { localStorage.setItem("rh_noside", +off); } catch {} };
t.onclick = () => sync(!document.body.classList.contains("no-side"));
document.body.append(t);
try { sync(localStorage.getItem("rh_noside") === "1"); } catch {}
const c = document.createElement("div"); c.className = "clock"; side.prepend(c);
const tick = () => c.textContent = new Date().toLocaleTimeString("fa-IR"); tick(); setInterval(tick, 1000);
})();
window.adminView = el => {
  const D = window.SITE_DATA;
  const names = {prayers:"دعا و زیارت",products:"محصولات و موجودی",tracks:"مداحی",clips:"نماهنگ",occasions:"مناسبت‌ها",facts:"دانستنی‌ها",shorts:"کلیپ کوتاه",polls:"نظرسنجی",hadiths:"حدیث‌ها",months:"ماه‌های قمری",magazine:"نشریه",kits:"مناسبت‌نامه",martyrs:"شهدا",gallery:"گالری",news:"اخبار",publications:"انتشارات"};
  let key = "prayers";
  const h = v => String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
  const draw = () => {
    el.innerHTML = `<h1>پنل مدیریت محتوا</h1><div class="card adm stack">
    <p>تغییرها را اعمال کنید، «دانلود data.js» را بزنید و فایل را جایگزین فایل روی هاست کنید. عکس و صوت را جدا در هاست بارگذاری و نشانی آن را اینجا بنویسید.</p>
    <div class="row">${Object.keys(names).map(k=>`<button data-k="${k}" aria-pressed="${k===key}">${names[k]}</button>`).join("")}</div>
    ${(D[key] || []).map((it,i)=>`<details><summary>${h(it.title||it.name||it.caption||"مورد "+(i+1))}</summary>${Object.entries(it).map(([f,v])=>`<label>${h(f)}<textarea rows="${String(v).length>80?6:1}" data-i="${i}" data-f="${h(f)}">${h(typeof v==="object"?JSON.stringify(v):v)}</textarea></label>`).join("")}<button data-del="${i}">حذف</button></details>`).join("")}
    <div class="row"><button id="add">افزودن مورد تازه</button><button id="pub" class="btn">انتشار روی سایت</button><label>بارگذاری عکس، mp3 یا PDF (تا ۸ مگابایت)<input type="file" id="up"></label><output id="path"></output><fieldset class="stack"><legend>آپلود نماهنگ (mp4 یا webm)</legend><select id="kind"><option value="clips">نماهنگ</option><option value="shorts">کلیپ کوتاه</option></select><input id="ct" placeholder="عنوان نماهنگ"><input type="file" id="cf" accept="video/mp4,video/webm"><button id="cu" type="button">آپلود و انتشار</button></fieldset><button id="dl" class="btn">دانلود data.js (پشتیبان)</button></div></div>`;
    el.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { key = b.dataset.k; draw(); });
    el.querySelectorAll("textarea").forEach(a => a.onchange = () => {
      const it = D[key][a.dataset.i], old = it[a.dataset.f];
      try { it[a.dataset.f] = typeof old === "string" ? a.value : JSON.parse(a.value); a.setCustomValidity(""); }
      catch { a.setCustomValidity("مقدار نامعتبر"); a.reportValidity(); }
    });
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { if (b.dataset.sure) { D[key].splice(b.dataset.del,1); draw(); } else { b.dataset.sure = 1; b.textContent = "برای حذف دوباره بزنید"; } });
    el.querySelector("#add").onclick = () => {
      const S = {magazine:{id:0,title:"",text:"",image:"",file:""}, shorts:{id:0,title:"",file:""}, clips:{id:0,title:"",file:""}, occasions:{id:0,title:"",text:"",hadith:"",poster:"",audio:""}, kits:{id:0,title:"",text:"",file:""}, martyrs:{id:0,title:"",text:"",image:""}, polls:{id:0,title:"",options:""}};
      const base = S[key] || D[key]?.[0] || {id:0,title:""}; D[key] ||= [];
      const it = Object.fromEntries(Object.entries(base).map(([f,v]) => [f, typeof v==="number"?0:typeof v==="boolean"?false:Array.isArray(v)?[]:""]));
      if ("id" in base) it.id = typeof base.id==="number" ? Math.max(0,...D[key].map(x=>x.id))+1 : "item-"+Date.now();
      it.at = Date.now(); D[key].push(it); draw(); el.querySelector("details:last-of-type").open = true;
    };
    el.querySelector("#cu").onclick = async e => {
      const file = el.querySelector("#cf").files[0], title = el.querySelector("#ct").value.trim(), btn = e.target;
      if (!file || !title) return alert("عنوان و فایل را وارد کنید");
      const fd = new FormData(); fd.append("video", file); fd.append("title", title); const kind = el.querySelector("#kind").value; fd.append("kind", kind); btn.disabled = true; btn.textContent = "در حال آپلود…";
      try {
        const r = await fetch("server.php?a=clip", {method:"POST", headers:{"X-RH":"1"}, body:fd}), x = await r.json();
        if (!r.ok) throw Error(x.error);
        (D[kind] ||= []).unshift(x.clip); if ((D.rev || "") === x.old) D.rev = x.rev; key = kind; alert("نماهنگ منتشر شد"); draw();
      } catch (err) { alert(err.message || "آپلود ناموفق بود؛ حجم مجاز هاست را بررسی کنید"); btn.disabled = false; btn.textContent = "آپلود و انتشار"; }
    };
    el.querySelector("#pub").onclick = () => rhApi("publish", {data:D}).then(x => { D.rev = x.rev; alert("منتشر شد"); }).catch(e => alert(e.message));
    el.querySelector("#up").onchange = e => { const r = new FileReader(); r.onload = () => rhApi("upload", {file:r.result.split(",")[1]}).then(x => el.querySelector("#path").textContent = x.path).catch(x => alert(x.message)); r.readAsDataURL(e.target.files[0]); };
    el.querySelector("#dl").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["window.SITE_DATA = " + JSON.stringify(D,null,1) + ";\n"], {type:"text/javascript"}));
      a.download = "data.js"; a.click();
    };
  };
  draw();
};
