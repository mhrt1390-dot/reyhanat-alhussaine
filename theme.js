/* تاریک و روشن، و میزان پیشرفت مطالعه */
(() => {
const root = document.documentElement;
let saved; try { saved = localStorage.getItem("rh_theme"); } catch {}
const b = Object.assign(document.createElement("button"), {className:"theme-btn glass"});
const set = t => { root.dataset.theme = t; b.textContent = t === "dark" ? "☀️ روشن" : "🌙 تاریک"; };
set(saved || "light");
b.onclick = () => { set(root.dataset.theme === "dark" ? "light" : "dark"); try { localStorage.setItem("rh_theme", root.dataset.theme); } catch {} };
const bar = Object.assign(document.createElement("div"), {className:"progress", role:"progressbar", ariaLabel:"پیشرفت مطالعه"});
document.body.append(b, bar);
const prog = () => { const max = root.scrollHeight - innerHeight; const p = location.hash.startsWith("#prayers") && max > 0 ? Math.min(100, Math.round(scrollY / max * 100)) : 0; bar.style.width = p + "%"; bar.ariaValueNow = p; bar.title = p + "%"; };
addEventListener("scroll", prog, {passive:true}); addEventListener("hashchange", prog);
})();
