/* دایرهٔ لوگوی کانال با خط پیشرفت پیمایش */
(() => {
const ring = Object.assign(document.createElement("a"), {className:"ring", href:"https://rubika.ir/seyede_roghayeh_315", target:"_blank", rel:"noopener", ariaLabel:"کانال روبیکا"});
ring.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="track" cx="32" cy="32" r="29"/><circle class="line" cx="32" cy="32" r="29" pathLength="100"/></svg><span class="logo">۳۱۵</span>`;
document.body.append(ring);
const line = ring.querySelector(".line"), logo = ring.querySelector(".logo");
const draw = () => { const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  line.style.strokeDashoffset = 100 - p * 100; line.style.opacity = p > 0.005 ? 1 : 0; };
addEventListener("scroll", draw, {passive:true}); addEventListener("resize", draw);
new ResizeObserver(draw).observe(document.body); draw();
fetch("media.php").then(r => r.json()).then(m => {
  const files = m.logo || []; if (!files.length) return;
  const img = Object.assign(document.createElement("img"), {alt:""}); let i = 0;
  const show = () => img.src = "uploads/logo/" + encodeURIComponent(files[i++ % files.length]);
  show(); logo.replaceChildren(img); if (files.length > 1) setInterval(show, 5000);
}).catch(() => {});
})();
