/* نمایش فایل‌های پوشه‌های uploads در گالری، نماهنگ و مداحی */
(() => {
const esc = v => String(v).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const map = {gallery:"gallery", clips:"clips"};
const prev = window.afterRender;
window.afterRender = async (page, el) => {
  prev?.(page, el);
  const dir = map[page]; if (!dir) return;
  let files; try { files = (await (await fetch("media.php")).json())[dir]; } catch { return; }
  if (!files?.length || location.hash.slice(1).split("/")[0] !== page || el.querySelector(".folder")) return;
  const cards = files.map(f => {
    const src = `uploads/${dir}/${encodeURIComponent(f)}`, title = esc(f.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
    const body = dir === "gallery" ? `<a href="${src}" target="_blank"><img loading="lazy" src="${src}" alt="${title}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:14px"></a>`
      : dir === "clips" ? `<video controls preload="metadata" playsinline style="width:100%;border-radius:14px" src="${src}"></video>`
      : `<audio controls preload="none" style="width:100%" src="${src}"></audio>`;
    return `<div class="card">${body}<h3>${title}</h3><a href="${src}" download data-dl="${title}">دانلود</a></div>`;
  }).join("");
  el.insertAdjacentHTML("beforeend", `<section class="folder"><h2>${{gallery:"عکس‌های تازه", clips:"نماهنگ‌های تازه", audio:"مداحی‌های تازه"}[dir]}</h2><div class="grid">${cards}</div></section>`);
};
})();
