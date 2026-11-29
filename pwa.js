{
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

const btn = document.getElementById("installBtn");
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let deferred = null, tip = null;

// Always offer the button (unless we're already running as the installed app).
// If the browser gives us its install prompt we use it; otherwise we show how to install by hand.
btn.hidden = standalone();
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e;
  btn.hidden = false;
});

function howTo() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return "In Safari, tap the <b>Share</b> button, then <b>Add to Home Screen</b>.";
  if (/Android/.test(ua)) return "Open the browser menu <b>⋮</b> and tap <b>Install app</b> (or <b>Add to Home screen</b>).";
  if (/Edg\//.test(ua)) return "Open the menu <b>…</b> → <b>Apps</b> → <b>Install this site as an app</b>, or click the install icon in the address bar.";
  if (/Firefox\//.test(ua)) return "Firefox on desktop can't install web apps. Open this page in <b>Chrome</b> or <b>Edge</b> to install it.";
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return "In Safari on Mac: <b>File</b> → <b>Add to Dock</b>.";
  return "Click the <b>install icon</b> at the right end of the address bar, or open the menu <b>⋮</b> → <b>Cast, save and share</b> → <b>Install page as app</b>.";
}
function closeTip() { tip?.remove(); tip = null; }
btn.addEventListener("click", async () => {
  if (deferred) {
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    return;
  }
  if (tip) return closeTip();
  tip = document.createElement("div");
  tip.className = "install-tip";
  tip.setAttribute("role", "dialog");
  tip.innerHTML = `<b>Install Docker Stations as an app</b><p>${howTo()}</p><p class="small">Once installed, it opens in its own window and works offline.</p><button type="button" class="dbtn">Got it</button>`;
  tip.querySelector("button").addEventListener("click", closeTip);
  document.body.appendChild(tip);
});
document.addEventListener("click", (e) => { if (tip && !e.target.closest(".install-tip") && e.target !== btn) closeTip(); });
window.addEventListener("appinstalled", () => { btn.hidden = true; closeTip(); });

let note = null;
function showOffline() {
  if (navigator.onLine) { note?.remove(); note = null; return; }
  if (note) return;
  note = document.createElement("div");
  note.className = "offline";
  note.setAttribute("role", "status");
  note.textContent = "You're offline. Everything in the guide still works.";
  document.body.appendChild(note);
}
window.addEventListener("online", showOffline);
window.addEventListener("offline", showOffline);
showOffline();
}
