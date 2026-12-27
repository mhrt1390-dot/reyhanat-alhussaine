/* پخش‌کنندهٔ تازه: چیدمان، جلو و عقب، سرعت و کنترل از صفحهٔ قفل */
(() => {
const p = document.getElementById("player"), a = document.getElementById("audio");
const get = id => document.getElementById(id), title = get("pTitle");
const make = (cls, ...kids) => { const d = document.createElement("div"); d.className = cls; d.append(...kids.filter(Boolean)); return d; };
const btn = (text, label, run) => Object.assign(document.createElement("button"), {type:"button", textContent:text, ariaLabel:label, onclick:run});
const skip = s => { if (a.duration) a.currentTime = Math.min(a.duration, Math.max(0, a.currentTime + s)); };
const speeds = [1, 1.25, 1.5, 0.75]; let n = 0;
const speed = btn("۱×", "سرعت پخش", () => { n = (n + 1) % speeds.length; a.playbackRate = a.defaultPlaybackRate = speeds[n]; speed.textContent = speeds[n].toLocaleString("fa-IR") + "×"; });
const disc = make("pl-disc"); disc.textContent = "۳۱۵";
p.classList.remove("glass"); p.classList.add("pl");
p.append(
  make("pl-head", disc, title, btn("✕", "بستن پخش‌کننده", () => p.classList.remove("open"))),
  make("pl-seek", get("pSeek"), p.querySelector(".time")),
  make("pl-main", get("pShuffle"), get("pPrev"), btn("−۱۰", "ده ثانیه عقب", () => skip(-10)), get("pPlay"), btn("+۱۰", "ده ثانیه جلو", () => skip(10)), get("pNext"), get("pRepeat")),
  make("pl-more", get("pList"), speed, p.querySelector(".vol"), p.querySelector(".sleep")));
p.querySelector(".p-info").remove();
get("pList").textContent = "فهرست";
a.addEventListener("play", () => disc.classList.add("on"));
a.addEventListener("pause", () => disc.classList.remove("on"));
if ("mediaSession" in navigator) {
  const ms = navigator.mediaSession;
  a.addEventListener("play", () => ms.metadata = new MediaMetadata({title:title.textContent, artist:"ریحانة الحسین ۳۱۵", artwork:[{src:"icon-512.png", sizes:"512x512", type:"image/png"}]}));
  Object.entries({play:() => a.play(), pause:() => a.pause(), previoustrack:() => get("pPrev").click(), nexttrack:() => get("pNext").click(), seekbackward:() => skip(-10), seekforward:() => skip(10)})
    .forEach(([k, f]) => { try { ms.setActionHandler(k, f); } catch {} });
}
})();
