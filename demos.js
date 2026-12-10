{
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const frame = (el, title, sub, inner) => {
  el.innerHTML = `<p class="demo-h">Live demo: ${esc(title)}</p><p class="demo-sub">${sub}</p>${inner}`;
};
const $ = (el, s) => el.querySelector(s);
const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
const ADJ = ["jolly", "brave", "quirky", "sleepy", "eager", "zen", "happy", "clever", "calm", "bold"];
const SCI = ["raman", "bose", "bhabha", "sarabhai", "ramanujan", "kalam", "curie", "turing", "hopper", "lovelace"];
const dockerName = (used) => {
  for (;;) {
    const n = ADJ[Math.floor(Math.random() * ADJ.length)] + "_" + SCI[Math.floor(Math.random() * SCI.length)];
    if (!used.has(n)) return n;
  }
};

/* Small fake terminal shared by demos. term.cmd("docker ps") then term.out("text", "ok"|"bad"|"dim") */
const makeTerm = (box) => ({
  cmd(c) { box.insertAdjacentHTML("beforeend", `<div><span class="pr">$</span> ${esc(c)}</div>`); box.scrollTop = box.scrollHeight; },
  out(t, cls = "") { box.insertAdjacentHTML("beforeend", `<div class="${cls}">${esc(t)}</div>`); box.scrollTop = box.scrollHeight; },
  clear() { box.innerHTML = ""; },
});
const table = (rows) => {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  return rows.map((r) => r.map((c, i) => String(c).padEnd(w[i] + 3)).join("").trimEnd()).join("\n");
};

window.Demos = {
  /* ---------- one image, many containers ---------- */
  imagecontainer(el) {
    const IMAGE = "my-app:1.0", IMG_ID = hex(12);
    let ctrs = [], used = new Set();
    frame(el, "one image, many containers",
      "The image is the recipe. Every <code>docker run</code> makes a new container from it. Write a file inside one container, then run another and see what it gets.",
      `<div class="row">
        <button class="dbtn pri" data-a="run">docker run -d ${IMAGE}</button>
        <button class="dbtn" data-a="ps">docker ps</button>
        <button class="dbtn" data-a="psa">docker ps -a</button>
        <button class="dbtn" data-a="images">docker images</button>
        <button class="dbtn" data-a="reset">Reset</button>
      </div>
      <div style="display:grid;gap:12px">
        <div class="pane"><h4>Image (read-only)</h4>
          <div class="img-card" style="max-width:320px"><b>${IMAGE}</b>ID ${IMG_ID}<br>Files: <code>app.js</code>, <code>package.json</code><br><small style="color:var(--muted)">Never changes when containers change.</small></div>
          <h4 style="margin-top:14px">Containers made from it</h4><div class="boxes" data-ctrs></div></div>
        <div class="pane"><h4>Terminal</h4><div class="term" data-term></div></div>
      </div>`);
    const term = makeTerm($(el, "[data-term]"));
    const paint = () => {
      const box = $(el, "[data-ctrs]");
      if (!ctrs.length) { box.innerHTML = `<p class="empty">No containers yet. Press <b>docker run</b>.</p>`; return; }
      box.innerHTML = ctrs.map((c, i) => `
        <div class="ctr ${c.up ? "" : "off"}" style="--c:var(--blue)">
          <b>${esc(c.name)}</b>
          <span class="mono" style="font-size:12.5px">${c.id}</span> · <span class="${c.up ? "st-run" : "st-exit"}">${c.up ? "Up" : "Exited"}</span><br>
          Files: app.js, package.json${c.notes ? ", <b style='display:inline'>notes.txt</b>" : ""}
          <div class="mini">
            <button type="button" data-a="write" data-i="${i}" ${c.up && !c.notes ? "" : "disabled"}>write notes.txt</button>
            <button type="button" data-a="${c.up ? "stop" : "start"}" data-i="${i}">${c.up ? "stop" : "start"}</button>
            <button type="button" data-a="rm" data-i="${i}">rm</button>
          </div>
        </div>`).join("");
    };
    const ps = (all) => {
      const list = ctrs.filter((c) => all || c.up);
      term.out(table([["CONTAINER ID", "IMAGE", "STATUS", "NAMES"], ...list.map((c) => [c.id, IMAGE, c.up ? "Up" : "Exited (0)", c.name])]), "ok");
      if (!all && ctrs.some((c) => !c.up)) term.out("(stopped containers are hidden; add -a to see them)", "dim");
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.disabled) return;
      const a = b.dataset.a, c = ctrs[Number(b.dataset.i)];
      if (a === "run") {
        const n = { id: hex(12), name: dockerName(used), up: true, notes: false };
        used.add(n.name); ctrs.push(n);
        term.cmd(`docker run -d ${IMAGE}`); term.out(n.id + hex(52));
        if (ctrs.some((x) => x.notes)) term.out(`↳ ${n.name} starts fresh from the image: no notes.txt inside.`, "dim");
      }
      if (a === "ps") { term.cmd("docker ps"); ps(false); }
      if (a === "psa") { term.cmd("docker ps -a"); ps(true); }
      if (a === "images") {
        term.cmd("docker images");
        term.out(table([["REPOSITORY", "TAG", "IMAGE ID", "SIZE"], ["my-app", "1.0", IMG_ID, "182MB"]]), "ok");
        term.out(`(still one image, whatever happens to the ${ctrs.length} container${ctrs.length === 1 ? "" : "s"})`, "dim");
      }
      if (a === "write") {
        c.notes = true;
        term.cmd(`docker exec ${c.name} sh -c "echo hello > notes.txt"`);
        term.out(`notes.txt now exists inside ${c.name} only. The image is unchanged.`, "dim");
      }
      if (a === "stop") { c.up = false; term.cmd(`docker stop ${c.name}`); term.out(c.name); term.out("Stopped, not deleted: its files (and notes.txt) are kept.", "dim"); }
      if (a === "start") { c.up = true; term.cmd(`docker start ${c.name}`); term.out(c.name); if (c.notes) term.out("notes.txt is still there.", "dim"); }
      if (a === "rm") {
        term.cmd(`docker rm ${c.name}`);
        if (c.up) { term.out(`Error: ${c.name} is still running. Stop it first, or force it with docker rm -f.`, "bad"); }
        else {
          ctrs = ctrs.filter((x) => x !== c);
          term.out(c.name);
          term.out(`Container gone${c.notes ? ", and notes.txt went with it" : ""}. The image is still there.`, "dim");
        }
      }
      if (a === "reset") { ctrs = []; used = new Set(); term.clear(); term.out("Ready. Try docker run a few times.", "dim"); }
      paint();
    });
    term.out("Ready. Try docker run a few times.", "dim");
    paint();
  },

  /* ---------- Dockerfile: what each line does, and when ---------- */
  dockerfile(el) {
    const L = [
      ["FROM", "node", "build", "Start from the official <b>node</b> image on Docker Hub: a small Linux system with Node.js and npm already installed. Everything else is built on top of it."],
      ["WORKDIR", "/node-app", "build", "Create the folder <code>/node-app</code> inside the image and make it the current folder. Every later command (COPY, RUN, CMD) runs from here."],
      ["COPY", ". /node-app", "build", "Copy everything from the build context (the <code>.</code> in <code>docker build .</code>, so your project folder) into <code>/node-app</code> in the image. Because WORKDIR is already <code>/node-app</code>, <code>COPY . .</code> would do the same."],
      ["RUN", "npm install", "build", "Run a command <b>while the image is being built</b>. Here it installs express and body-parser, so the image ships with its node_modules ready."],
      ["EXPOSE", "80", "docs", "Only a <b>note</b> saying 'this app listens on port 80'. It does <b>not</b> open the port on your computer. You still need <code>-p</code> when you run it (see the last section)."],
      ["CMD", '["node", "server.js"]', "run", "The command to run <b>when a container starts</b>, not during the build. It starts the Express server. There can be only one CMD; the last one wins."],
    ];
    const WHEN = { build: ["w-build", "docker build"], run: ["w-run", "docker run"], docs: ["w-docs", "just a note"] };
    frame(el, "the Dockerfile, line by line", "Click any line to see what it does. Then press <b>docker build .</b> and <b>docker run</b> to see which lines run at which moment.", `
      <div class="row"><button class="dbtn pri" data-a="build">docker build .</button><button class="dbtn" data-a="run">docker run 609987c</button></div>
      <div class="panes">
        <div class="dfile">${L.map((l, i) => `<button type="button" data-i="${i}"><span><span class="k">${l[0]}</span> ${esc(l[1])}</span><span class="when ${WHEN[l[2]][0]}">${WHEN[l[2]][1]}</span></button>`).join("")}</div>
        <div class="pane"><h4>What this line does</h4><div data-exp><span class="empty">Click a line on the left.</span></div></div>
      </div>
      <div class="term" data-term style="margin-top:12px;height:170px"></div>`);
    const term = makeTerm($(el, "[data-term]"));
    const btns = [...el.querySelectorAll(".dfile button")];
    const show = (i) => {
      btns.forEach((b, j) => b.classList.toggle("on", j === i));
      $(el, "[data-exp]").innerHTML = `<p style="margin:0 0 6px"><b class="mono">${L[i][0]} ${esc(L[i][1])}</b></p><p style="margin:0">${L[i][3]}</p>`;
    };
    let timers = [];
    const light = (idxs, lines) => {
      timers.forEach(clearTimeout); timers = [];
      btns.forEach((b) => b.classList.remove("lit"));
      lines.forEach(([t, cls, i], k) => timers.push(setTimeout(() => {
        btns.forEach((b) => b.classList.remove("lit"));
        if (i !== undefined) { btns[i].classList.add("lit"); show(i); }
        term.out(t, cls);
      }, 420 * k)));
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.i !== undefined) return show(Number(b.dataset.i));
      if (b.dataset.a === "build") {
        term.clear(); term.cmd("docker build .");
        light([], [["[1/4] FROM docker.io/library/node", "", 0], ["[2/4] WORKDIR /node-app", "", 1], ["[3/4] COPY . /node-app", "", 2],
          ["[4/4] RUN npm install   → added 58 packages", "", 3], ["EXPOSE 80 recorded as a note in the image", "dim", 4],
          ["CMD saved for later. It does NOT run now.", "dim", 5], ["writing image sha256:609987c… done", "ok"]]);
      }
      if (b.dataset.a === "run") {
        term.clear(); term.cmd("docker run 609987c");
        light([], [["new container from image 609987c", "dim"], ["running CMD: node server.js", "ok", 5], ["(server listening on port 80 inside the container; the terminal now 'hangs' because it's attached to the server)", "dim"]]);
      }
    });
  },

  /* ---------- ports: why localhost doesn't work without -p ---------- */
  ports(el) {
    let map = null, running = false;
    frame(el, "publishing a port with -p", "Start the container in different ways, then try to open the app from your browser.", `
      <div class="row">
        <button class="dbtn" data-a="none">docker run 609987c</button>
        <button class="dbtn" data-a="80">docker run -p 80:80 609987c</button>
        <button class="dbtn" data-a="3000">docker run -p 3000:80 609987c</button>
      </div>
      <div class="panes">
        <div class="machine"><h4>Your computer (host)</h4>
          <div data-host></div>
          <div class="cbox"><h4>Container (its own little network)</h4><div class="portline ok" data-cport>Express app listening on port 80</div></div>
        </div>
        <div class="fakebrowser"><div class="bar"><button class="dbtn" data-go="80" style="min-height:34px">Open localhost:80</button><button class="dbtn" data-go="3000" style="min-height:34px">Open localhost:3000</button><span data-url>about:blank</span></div><div class="view" data-view><span class="empty">Start a container, then open a URL.</span></div></div>
      </div>`);
    const paint = () => {
      $(el, "[data-cport]").textContent = running ? "Express app listening on port 80" : "(no container running)";
      $(el, "[data-host]").innerHTML = !running ? `<div class="portline">Nothing running yet.</div>`
        : map ? `<div class="portline ok">localhost:${map} ➜ forwards to the container's port 80</div>`
        : `<div class="portline">No ports published. Nothing on your computer leads into the container.</div>`;
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.a) {
        running = true; map = b.dataset.a === "none" ? null : b.dataset.a;
        el.querySelectorAll("[data-a]").forEach((x) => x.classList.toggle("pri", x === b));
        $(el, "[data-view]").innerHTML = `<span class="empty">Container started. Now open a URL.</span>`;
      }
      if (b.dataset.go) {
        const port = b.dataset.go;
        $(el, "[data-url]").textContent = `http://localhost:${port}`;
        const ok = running && map === port;
        $(el, "[data-view]").innerHTML = ok
          ? `<div class="goal"><h5>My Course Goal</h5><p>Learn Docker!</p></div><p class="empty" style="margin:8px 0 0">It works: port ${port} on your computer is forwarded to port 80 in the container.</p>`
          : `<p style="margin:0;font-weight:800">This site can't be reached</p><p class="empty" style="margin:6px 0 0">localhost refused to connect. ${!running ? "No container is running." : map ? `You published port ${map}, not ${port}.` : "The app is running, but only inside the container. Nothing on port " + port + " of your computer leads to it."}</p>`;
      }
      paint();
    });
    paint();
  },

  /* ---------- the full flow with the goals app ---------- */
  fullflow(el) {
    const NAME = "condescending_wozniak";
    let step = 0, up = false, published = false, goal = "Learn Docker!", built = false;
    const S = [
      { t: "Go to the project folder", cmd: 'cd "1. nodejs-app-starting-setup"', out: [], note: "Run every command from inside the folder that holds the Dockerfile." },
      { t: "Build the image", cmd: "docker build .", out: [["[1/4] FROM docker.io/library/node"], ["[2/4] WORKDIR /node-app"], ["[3/4] COPY . /node-app"], ["[4/4] RUN npm install"], ["writing image sha256:609987c… done", "ok"]], fx: () => (built = true), note: "Docker follows the Dockerfile and saves the result as an image. Note the ID: 609987c." },
      { t: "Check the image exists", cmd: "docker images", out: [["REPOSITORY   TAG      IMAGE ID       SIZE", "ok"], ["<none>       <none>   609987c…       1.1GB", "ok"]], note: "No name or tag yet (<none>), so we use the ID. Naming images comes in a later station." },
      { t: "Run it with the port published", cmd: "docker run -p 80:80 609987c", out: [["(terminal is now attached to the running server)", "dim"]], fx: () => { up = true; published = true; }, note: "A new container starts and runs CMD: node server.js. -p 80:80 connects your computer's port 80 to the container's port 80." },
      { t: "Open the app in the browser", cmd: null, out: [], note: "Open http://localhost on the right. Type a new goal and press Set Course Goal: it works!" },
      { t: "See the running container (2nd terminal)", cmd: "docker ps", out: [["CONTAINER ID   IMAGE     STATUS        PORTS                NAMES", "ok"], [`4f2a9c1d8e7b   609987c   Up 2 minutes  0.0.0.0:80->80/tcp   ${NAME}`, "ok"]], note: "The PORTS column now shows the arrow 0.0.0.0:80->80/tcp: your port 80 leads into the container." },
      { t: "Stop the container", cmd: `docker stop ${NAME}`, out: [[NAME]], fx: () => { up = false; }, note: "Refresh the browser: the site is gone, because nothing is running any more." },
      { t: "Start it again", cmd: `docker start ${NAME}`, out: [[NAME]], fx: () => { up = true; goal = "Learn Docker!"; }, note: "The same container starts again (port mapping included). But look at the goal: it's back to \"Learn Docker!\". The goal lived only in the server's memory, so a restart wiped it. Keeping data safe is what volumes are for (a later station)." },
    ];
    frame(el, "the full flow with my goals app", "Press <b>Next step</b> to go from project folder to running app. The browser on the right really works: try setting a goal.", `
      <div class="row"><button class="dbtn pri" data-a="next">Next step</button><button class="dbtn" data-a="reset">Start over</button><span class="meta" data-step></span></div>
      <p data-note style="margin:0 0 12px;font-weight:600"></p>
      <div class="panes">
        <div class="term" data-term style="height:260px"></div>
        <div class="fakebrowser"><div class="bar"><button class="dbtn" data-a="open" style="min-height:34px">Open / refresh localhost</button><span>http://localhost</span></div><div class="view" data-view><span class="empty">Not opened yet.</span></div></div>
      </div>`);
    const term = makeTerm($(el, "[data-term]"));
    const page = () => {
      const v = $(el, "[data-view]");
      if (!(up && published)) {
        v.innerHTML = `<p style="margin:0;font-weight:800">This site can't be reached</p><p class="empty" style="margin:6px 0 0">localhost refused to connect.${built ? "" : " (Nothing has been built or run yet.)"}</p>`;
        return;
      }
      v.innerHTML = `<div class="goal"><h5>My Course Goal</h5><p data-g></p></div>
        <form data-f style="margin-top:10px;display:grid;gap:6px"><label style="font-weight:700;font-size:14px">Course Goal<input data-i type="text" style="display:block;width:100%;margin-top:4px;min-height:38px;padding:0 10px;border-radius:8px;border:1.5px solid var(--line);font:inherit;background:var(--bg);color:var(--ink)"></label>
        <button class="dbtn" style="background:#2f005a;color:#fff;border-color:#2f005a">Set Course Goal</button></form>`;
      $(el, "[data-g]").textContent = goal;
      $(el, "[data-f]").addEventListener("submit", (e) => {
        e.preventDefault();
        const val = $(el, "[data-i]").value.trim();
        if (!val) return;
        goal = val;
        term.out(val, "dim");
        term.out(`↑ server.js logged the new goal (console.log in the container)`, "dim");
        page();
      });
    };
    const paint = () => {
      $(el, "[data-step]").textContent = step < S.length ? `Step ${step + 1} of ${S.length}: ${S[step].t}` : "All done!";
      $(el, "[data-note]").textContent = step === 0 ? "Press Next step to begin." : S[step - 1].note;
      $(el, '[data-a="next"]').disabled = step >= S.length;
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-a]");
      if (!b) return;
      if (b.dataset.a === "next" && step < S.length) {
        const s = S[step];
        if (s.cmd) term.cmd(s.cmd);
        s.out.forEach(([t, c]) => term.out(t, c || ""));
        if (s.fx) s.fx();
        step++;
        if (step === 5 || (step > 5 && $(el, "[data-view] .goal, [data-view] p"))) page();
      }
      if (b.dataset.a === "open") page();
      if (b.dataset.a === "reset") { step = 0; up = published = built = false; goal = "Learn Docker!"; term.clear(); $(el, "[data-view]").innerHTML = `<span class="empty">Not opened yet.</span>`; }
      paint();
    });
    paint();
  },

  /* ---------- VMs vs containers: what it costs to run N apps ---------- */
  vmvscontainer(el) {
    frame(el, "running many apps: VMs vs containers", "Move the slider to run more apps side by side. Rough, illustrative numbers: real ones depend on the app and the machine.", `
      <div class="row"><label style="font-weight:700">Apps to run: <b data-n>3</b></label><input type="range" min="1" max="10" value="3" data-r style="flex:1;min-width:160px"></div>
      <div class="panes">
        <div class="pane"><h4>Virtual machines (each has a full guest OS)</h4><div data-vm></div></div>
        <div class="pane"><h4>Containers (share the host's kernel)</h4><div data-ct></div></div>
      </div>`);
    const bar = (label, val, max, unit, col) => `<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:14px"><span>${label}</span><b>${val} ${unit}</b></div>
      <div style="height:10px;border-radius:6px;background:var(--soft2);overflow:hidden"><i style="display:block;height:100%;width:${Math.max(1.5, Math.min(100, (parseFloat(String(val).replace("~", "")) / max) * 100))}%;background:${col};transition:width .25s"></i></div></div>`;
    const paint = () => {
      const n = Number($(el, "[data-r]").value);
      $(el, "[data-n]").textContent = n;
      $(el, "[data-vm]").innerHTML = bar("Memory used", (n * 1.5).toFixed(1), 15, "GB", "var(--red)") + bar("Disk used", n * 15, 150, "GB", "var(--red)") + bar("Start-up time", "~60", 60, "s", "var(--red)")
        + `<p class="empty" style="margin:6px 0 0">${n} full operating system${n > 1 ? "s" : ""} running, each needing its own RAM, updates and boot time.</p>`;
      $(el, "[data-ct]").innerHTML = bar("Memory used", (n * 0.08).toFixed(2), 15, "GB", "var(--green)") + bar("Disk used", (0.3 + n * 0.01).toFixed(2), 150, "GB", "var(--green)") + bar("Start-up time", "~1", 60, "s", "var(--green)")
        + `<p class="empty" style="margin:6px 0 0">${n} app${n > 1 ? "s" : ""} sharing one kernel. Containers from the same image share its layers on disk.</p>`;
    };
    $(el, "[data-r]").addEventListener("input", paint);
    paint();
  },

  /* ---------- build cache: why the order of COPY and RUN matters ---------- */
  buildcache(el) {
    const FILES = {
      slow: [["FROM", "node", null, 3], ["WORKDIR", "/node-app", null, 0.1], ["COPY", ". /node-app", "any", 0.3], ["RUN", "npm install", null, 12], ["EXPOSE", "80", null, 0], ["CMD", '["node", "server.js"]', null, 0]],
      fast: [["FROM", "node", null, 3], ["WORKDIR", "/node-app", null, 0.1], ["COPY", "package.json /node-app/", "pkg", 0.1], ["RUN", "npm install", null, 12], ["COPY", ". /node-app", "any", 0.3], ["EXPOSE", "80", null, 0], ["CMD", '["node", "server.js"]', null, 0]],
    };
    let mode = "slow", built = false, changed = new Set(), last = null;
    frame(el, "the build cache", "Build once, then change a file and build again. Watch which steps say <b>CACHED</b> and which run again. Then switch to the optimised Dockerfile and compare.", `
      <div class="row"><button class="dbtn" data-m="slow">Dockerfile: COPY . first</button><button class="dbtn" data-m="fast">Dockerfile: package.json first</button></div>
      <div class="row"><button class="dbtn" data-a="code">Edit server.js</button><button class="dbtn" data-a="pkg">Edit package.json (add a package)</button><button class="dbtn pri" data-a="build">docker build .</button></div>
      <div class="panes">
        <div class="dfile" data-df></div>
        <div class="pane"><h4>Result</h4><div data-res><span class="empty">Press docker build .</span></div></div>
      </div>
      <p class="empty" data-changed style="margin:10px 0 0"></p>`);
    const paint = () => {
      el.querySelectorAll("[data-m]").forEach((b) => b.classList.toggle("pri", b.dataset.m === mode));
      $(el, "[data-df]").innerHTML = FILES[mode].map((l, i) => {
        const st = last ? last[i] : null;
        const tag = st === "run" ? `<span class="when w-build">RUN AGAIN</span>` : st === "cached" ? `<span class="when w-docs">CACHED</span>` : "";
        return `<button type="button" tabindex="-1" class="${st === "run" ? "lit" : ""}"><span><span class="k">${l[0]}</span> ${esc(l[1])}</span>${tag}</button>`;
      }).join("");
      $(el, "[data-changed]").textContent = !built ? "Not built yet: the first build runs every step." : changed.size ? `Changed since the last build: ${[...changed].join(", ")}` : "Nothing changed since the last build.";
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.m) { mode = b.dataset.m; built = false; changed.clear(); last = null; $(el, "[data-res]").innerHTML = `<span class="empty">New Dockerfile: press docker build .</span>`; }
      if (b.dataset.a === "code") changed.add("server.js");
      if (b.dataset.a === "pkg") changed.add("package.json");
      if (b.dataset.a === "build") {
        let broken = !built, secs = 0, reran = [];
        last = FILES[mode].map((l) => {
          if (!broken && l[2] === "any" && changed.size) broken = true;
          if (!broken && l[2] === "pkg" && changed.has("package.json")) broken = true;
          if (broken) { secs += l[3]; reran.push(l[0] + " " + l[1]); return "run"; }
          return "cached";
        });
        const npm = reran.some((r) => r.startsWith("RUN npm"));
        $(el, "[data-res]").innerHTML = `<div class="big" style="font-size:34px">${secs.toFixed(1)} s</div>
          <p style="margin:6px 0 0">${!built ? "First build: every step runs." : !reran.length ? "Everything came from the cache." : npm ? "<b>npm install ran again.</b> Every step after the first changed one is rebuilt." : "<b>npm install came from the cache.</b> Only the steps after the change ran."}</p>
          ${built && changed.size === 1 && changed.has("server.js") && npm ? `<p class="empty" style="margin:6px 0 0">You only changed code, yet the packages were reinstalled. Try the other Dockerfile.</p>` : ""}`;
        built = true; changed.clear();
      }
      paint();
    });
    paint();
  },

  /* ---------- image layers + container layer ---------- */
  layerstack(el) {
    const IMG = ["FROM node", "WORKDIR /node-app", "COPY package.json", "RUN npm install", "COPY . /node-app"];
    let ctrs = [];
    frame(el, "image layers and the container layer", "Every container gets its own thin read-write layer on top of the same read-only image layers.", `
      <div class="row"><button class="dbtn pri" data-a="run">docker run (new container)</button><button class="dbtn" data-a="reset">Reset</button></div>
      <div class="boxes" data-ctrs></div>
      <div class="img-card" style="margin-top:10px"><b>Image layers (read-only, shared)</b>${IMG.slice().reverse().map((l, i) => `<div class="portline" style="margin-top:6px">Layer ${IMG.length - i}: ${esc(l)}</div>`).join("")}</div>`);
    const paint = () => {
      $(el, "[data-ctrs]").innerHTML = ctrs.length ? ctrs.map((c, i) => `<div class="ctr" style="--c:var(--amber)"><b>Container ${i + 1}: read-write layer</b>${c.length ? c.map((f) => `<div>+ ${esc(f)}</div>`).join("") : `<span class="empty">empty so far</span>`}
        <div class="mini"><button type="button" data-w="${i}">write a file</button></div></div>`).join("") : `<p class="empty">No containers yet.</p>`;
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.a === "run") ctrs.push([]);
      if (b.dataset.a === "reset") ctrs = [];
      if (b.dataset.w !== undefined) { const c = ctrs[Number(b.dataset.w)]; c.push(["log.txt", "notes.txt", "upload.png", "cache.json"][c.length % 4]); }
      paint();
    });
    paint();
  },

  /* ---------- a tiny Docker CLI playground ---------- */
  cli(el) {
    const NAMES = ["condescending_wozniak", "eager_raman", "brave_kalam", "zen_hopper", "jolly_bose", "calm_turing", "quirky_curie", "happy_sarabhai"];
    let images, ctrs, ni;
    const init = () => {
      images = [{ repo: "node", tag: "latest", id: "a1b2c3d4e5f6", size: "1.1GB" }, { repo: "<none>", tag: "<none>", id: "609987c4b1aa", size: "1.1GB" }];
      ctrs = []; ni = 0;
    };
    init();
    const CHIPS = ["docker images", "docker build -t goals:latest .", "docker run -d -p 3000:80 --name goalsapp --rm goals:latest", "docker ps", "docker logs goalsapp",
      "docker stop goalsapp", "docker ps -a", "docker run -p 80:80 609", "docker rm condescending_wozniak", "docker tag goals:latest goals:v1", "docker image inspect goals",
      "docker rmi node", "docker image prune", "docker container prune", "docker run --help"];
    frame(el, "Docker command playground", "Type a command (or click one below) and press Enter. It's a simulation: nothing really runs, but it behaves like Docker for the commands in this station.", `
      <div class="term" data-term style="height:300px"></div>
      <form data-f class="row" style="margin:10px 0 6px"><span class="mono" style="font-weight:700">$</span><input data-i autocomplete="off" spellcheck="false" placeholder="docker ps -a" style="flex:1;min-width:200px;min-height:42px;border-radius:10px;border:1.5px solid var(--line);padding:0 12px;font:14px 'JetBrains Mono',monospace;background:var(--bg);color:var(--ink)"><button class="dbtn pri">Run</button><button type="button" class="dbtn" data-reset>Reset</button></form>
      <div class="row" data-chips style="gap:6px">${CHIPS.map((c) => `<button type="button" class="dbtn" style="min-height:34px;font:12.5px 'JetBrains Mono',monospace;padding:0 10px" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>`);
    const term = makeTerm($(el, "[data-term]"));
    const out = (t, c) => term.out(t, c), err = (t) => term.out(t, "bad");
    const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
    const findImg = (ref) => {
      if (!ref) return null;
      const [r, t = "latest"] = ref.split(":");
      const byName = images.find((i) => i.repo === r && i.tag === t);
      if (byName) return byName;
      const byId = images.filter((i) => i.id.startsWith(ref));
      return byId.length === 1 ? byId[0] : byId.length > 1 ? "ambiguous" : null;
    };
    const findCtr = (ref) => {
      const byName = ctrs.find((c) => c.name === ref);
      if (byName) return byName;
      const byId = ctrs.filter((c) => c.id.startsWith(ref));
      return byId.length === 1 ? byId[0] : null;
    };
    const label = (i) => (i.repo === "<none>" ? i.id.slice(0, 7) : `${i.repo}:${i.tag}`);
    const table = (rows) => {
      const w = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
      rows.forEach((r, k) => out(r.map((c, i) => String(c).padEnd(w[i] + 3)).join("").trimEnd(), k ? "" : "ok"));
    };
    const help = {
      run: ["Usage: docker run [OPTIONS] IMAGE", "  -d, --detach        Run in the background and print the container ID", "  -i, --interactive   Keep input open", "  -t, --tty           Give the container a terminal", "  -p, --publish       Publish a port: host:container", "      --name string   Give the container a name", "      --rm            Remove the container automatically when it stops", "  (…and many more: docker run --help lists them all)"],
      default: ["Add --help to any command to see all its options, e.g. docker run --help, docker ps --help, docker image --help"],
    };
    const run = (line) => {
      term.cmd(line);
      const a = line.trim().split(/\s+/);
      if (a[0] !== "docker") return err("This playground only understands docker commands.");
      const cmd = a[1], rest = a.slice(2);
      if (rest.includes("--help") || cmd === "--help") return (help[cmd] || help.default).forEach((t) => out(t, "dim"));
      if (cmd === "images" || (cmd === "image" && rest[0] === "ls")) return table([["REPOSITORY", "TAG", "IMAGE ID", "SIZE"], ...images.map((i) => [i.repo, i.tag, i.id, i.size])]);
      if (cmd === "ps") {
        const all = rest.includes("-a");
        const list = ctrs.filter((c) => all || c.up);
        return table([["CONTAINER ID", "IMAGE", "STATUS", "PORTS", "NAMES"], ...list.map((c) => [c.id, c.image, c.up ? "Up" : "Exited (0)", c.up && c.port ? `0.0.0.0:${c.port}->80/tcp` : "", c.name])]);
      }
      if (cmd === "build") {
        const ti = rest.indexOf("-t");
        if (rest[rest.length - 1] !== ".") return err("Missing build context: end the command with . (this folder).");
        const id = hex(12);
        if (ti >= 0) {
          const [r, t = "latest"] = (rest[ti + 1] || "").split(":");
          if (!r) return err("-t needs a name, e.g. -t goals:latest");
          images.forEach((i) => { if (i.repo === r && i.tag === t) { i.repo = "<none>"; i.tag = "<none>"; } });
          images.unshift({ repo: r, tag: t, id, size: "1.1GB" });
          return out(`Successfully built ${id.slice(0, 7)} and tagged it ${r}:${t}`, "ok");
        }
        images.unshift({ repo: "<none>", tag: "<none>", id, size: "1.1GB" });
        return out(`Successfully built ${id.slice(0, 7)} (no name: use -t name:tag next time)`, "ok");
      }
      if (cmd === "run") {
        let name = null, port = null, d = false, rm = false, img = null;
        for (let i = 0; i < rest.length; i++) {
          const x = rest[i];
          if (x === "--name") name = rest[++i];
          else if (x === "-p") port = (rest[++i] || "").split(":")[0];
          else if (x === "-d") d = true;
          else if (x === "--rm") rm = true;
          else if (x === "-it" || x === "-i" || x === "-t") {}
          else if (!x.startsWith("-")) { img = x; break; }
        }
        if (!img) return err('"docker run" needs an image: docker run [OPTIONS] IMAGE');
        const im = findImg(img);
        if (im === "ambiguous") return err(`"${img}" matches more than one image ID. Type a few more characters.`);
        if (!im) return err(`Unable to find image '${img}' locally (and this playground can't pull new ones).`);
        if (name && ctrs.some((c) => c.name === name)) return err(`Conflict: the container name "${name}" is already in use. Remove that container or pick another name.`);
        if (port && ctrs.some((c) => c.up && c.port === port)) return err(`Port ${port} is already allocated by another running container.`);
        const c = { id: hex(12), name: name || NAMES[ni++ % NAMES.length] + (ni > NAMES.length ? ni : ""), image: label(im), up: true, port, rm };
        ctrs.push(c);
        if (d) out(c.id + hex(20));
        else out(`(attached to ${c.name}: in a real terminal you'd now see its output and the prompt wouldn't come back)`, "dim");
        return port ? out(`App reachable at http://localhost:${port}`, "dim") : null;
      }
      if (cmd === "stop" || cmd === "start") {
        if (!rest.length) return err(`"docker ${cmd}" needs a container name or ID.`);
        rest.filter((x) => !x.startsWith("-")).forEach((r) => {
          const c = findCtr(r);
          if (!c) return err(`No such container: ${r}`);
          if (cmd === "stop") {
            c.up = false; out(c.name);
            if (c.rm) { ctrs = ctrs.filter((x) => x !== c); out(`(started with --rm, so ${c.name} was removed automatically)`, "dim"); }
          } else { c.up = true; out(c.name); out(rest.includes("-a") ? "(attached to its output)" : "(docker start runs detached by default; add -a to attach)", "dim"); }
        });
        return;
      }
      if (cmd === "logs") {
        const c = findCtr(rest.filter((x) => !x.startsWith("-"))[0] || "");
        if (!c) return err("No such container.");
        return out(`(server.js output from ${c.name}: goals typed into the form appear here. Add -f to keep following it)`, "dim");
      }
      if (cmd === "rm") {
        const f = rest.includes("-f");
        rest.filter((x) => !x.startsWith("-")).forEach((r) => {
          const c = findCtr(r);
          if (!c) return err(`No such container: ${r}`);
          if (c.up && !f) return err(`You cannot remove a running container (${c.name}). Stop it first, or use docker rm -f.`);
          ctrs = ctrs.filter((x) => x !== c); out(c.name);
        });
        return;
      }
      if (cmd === "container" && rest[0] === "prune") {
        const gone = ctrs.filter((c) => !c.up);
        ctrs = ctrs.filter((c) => c.up);
        out("Deleted stopped containers:", "ok"); gone.forEach((c) => out(c.id)); return out(gone.length ? "" : "(none were stopped)", "dim");
      }
      if (cmd === "rmi" || (cmd === "image" && rest[0] === "rm")) {
        rest.filter((x) => x !== "rm" && !x.startsWith("-")).forEach((r) => {
          const im = findImg(r);
          if (!im || im === "ambiguous") return err(`No such image: ${r}`);
          const user = ctrs.find((c) => c.image === label(im));
          if (user) return err(`Conflict: unable to remove ${label(im)}: container ${user.name} (${user.up ? "running" : "stopped"}) is using it. Remove the container first.`);
          images = images.filter((x) => x !== im); out(`Untagged/Deleted: ${label(im)} (${im.id})`);
        });
        return;
      }
      if (cmd === "image" && rest[0] === "prune") {
        const all = rest.includes("-a");
        const used = new Set(ctrs.map((c) => c.image));
        const gone = images.filter((i) => !used.has(label(i)) && (all || i.repo === "<none>"));
        images = images.filter((i) => !gone.includes(i));
        out(all ? "Deleted all images not used by any container:" : "Deleted dangling (untagged <none>) images:", "ok");
        return gone.length ? gone.forEach((i) => out(`${label(i)} (${i.id})`)) : out("(nothing to delete)", "dim");
      }
      if (cmd === "image" && rest[0] === "inspect") {
        const im = findImg(rest[1]);
        if (!im || im === "ambiguous") return err(`No such image: ${rest[1] || ""}`);
        [`[{`, `  "Id": "sha256:${im.id}…",`, `  "RepoTags": [${im.repo === "<none>" ? "" : `"${im.repo}:${im.tag}"`}],`, `  "Created": "2026-12-07T11:30:00Z",`, `  "Config": {`, `    "ExposedPorts": { "80/tcp": {} },`, `    "Env": ["PATH=…", "NODE_VERSION=…"],`, `    "Cmd": ["node", "server.js"],`, `    "WorkingDir": "/node-app"`, `  },`, `  "Os": "linux",`, `  "RootFS": { "Layers": ["sha256:…", "sha256:…", "… one per layer"] }`, `}]`].forEach((t) => out(t));
        return;
      }
      if (cmd === "tag") {
        const im = findImg(rest[0]);
        if (!im || im === "ambiguous" || !rest[1]) return err("Usage: docker tag SOURCE_IMAGE[:TAG] TARGET_IMAGE[:TAG]");
        const [r, t = "latest"] = rest[1].split(":");
        images.unshift({ ...im, repo: r, tag: t });
        return out(`(no output: ${r}:${t} is now a second name for image ${im.id.slice(0, 7)}. Check with docker images)`, "dim");
      }
      err(`This playground doesn't know "docker ${cmd || ""}" yet. Try one of the buttons below, or add --help.`);
    };
    $(el, "[data-f]").addEventListener("submit", (e) => { e.preventDefault(); const i = $(el, "[data-i]"); if (i.value.trim()) run(i.value); i.value = ""; });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b?.dataset.c) run(b.dataset.c);
      if (b?.dataset.reset !== undefined && b.dataset.reset !== null && b.hasAttribute("data-reset")) { init(); term.clear(); out("Reset. You have the node image and an untagged image 609987c.", "dim"); }
    });
    out("You have two images: node, and the untagged 609987c from the last station. Try the buttons in order.", "dim");
  },

  /* ---------- attached vs detached, with two terminals ---------- */
  attach(el) {
    let c = null, logs = [], goalN = 0;
    const blocked = { 1: null, 2: null }; // null | "attached" | "follow"
    const GOALS = ["Learn Docker!", "Finish the Compose section", "Build my own image", "Get job-ready", "Ship a project"];
    frame(el, "attached vs detached", "Commands run in the first free terminal. Set a goal in the browser to trigger <code>console.log()</code> in server.js, and watch where the output appears.", `
      <div class="row" style="gap:6px">
        <button class="dbtn" data-a="run">docker run -p 3000:80 --name goalsapp goals</button>
        <button class="dbtn" data-a="rund">docker run -d -p 3000:80 --name goalsapp goals</button>
        <button class="dbtn" data-a="stop">docker stop goalsapp</button>
        <button class="dbtn" data-a="start">docker start goalsapp</button>
        <button class="dbtn" data-a="starta">docker start -a goalsapp</button>
        <button class="dbtn" data-a="attach">docker attach goalsapp</button>
        <button class="dbtn" data-a="logs">docker logs goalsapp</button>
        <button class="dbtn" data-a="logsf">docker logs -f goalsapp</button>
        <button class="dbtn" data-a="rm">docker rm goalsapp</button>
      </div>
      <div class="row"><button class="dbtn pri" data-a="goal">Browser: Set Course Goal</button><span class="meta" data-state></span></div>
      <div class="panes">
        <div><h4 class="meta" style="margin:0 0 4px" data-h="1"></h4><div class="term" data-t="1" style="height:230px"></div><button class="dbtn" data-cc="1" style="min-height:32px;margin-top:6px">Ctrl+C in terminal 1</button></div>
        <div><h4 class="meta" style="margin:0 0 4px" data-h="2"></h4><div class="term" data-t="2" style="height:230px"></div><button class="dbtn" data-cc="2" style="min-height:32px;margin-top:6px">Ctrl+C in terminal 2</button></div>
      </div>`);
    const T = { 1: makeTerm($(el, '[data-t="1"]')), 2: makeTerm($(el, '[data-t="2"]')) };
    const free = () => (!blocked[1] ? 1 : !blocked[2] ? 2 : null);
    const paint = () => {
      [1, 2].forEach((n) => ($(el, `[data-h="${n}"]`).textContent = `Terminal ${n}: ${blocked[n] === "attached" ? "BLOCKED, attached to goalsapp" : blocked[n] === "follow" ? "BLOCKED, following logs" : "free (prompt ready)"}`));
      $(el, "[data-state]").textContent = !c ? "No goalsapp container yet." : `goalsapp is ${c.up ? "running" : "stopped (Exited)"}`;
    };
    const release = () => [1, 2].forEach((n) => { if (blocked[n]) { T[n].out("(container stopped: prompt is back)", "dim"); blocked[n] = null; } });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.cc) {
        const n = b.dataset.cc;
        if (blocked[n] === "follow") { T[n].out("^C  (stopped following; the container keeps running)", "dim"); blocked[n] = null; }
        else if (blocked[n] === "attached") T[n].out("^C  (a Node server running as the container's main process often ignores this. Use docker stop goalsapp from the other terminal.)", "dim");
        else T[n].out("^C", "dim");
        return paint();
      }
      const a = b.dataset.a;
      if (a === "goal") {
        if (!c || !c.up) { T[1].out("(browser: localhost:3000 can't be reached, the container isn't running)", "bad"); return paint(); }
        const g = GOALS[goalN++ % GOALS.length];
        logs.push(g);
        let shown = false;
        [1, 2].forEach((n) => { if (blocked[n]) { T[n].out(g, "ok"); shown = true; } });
        if (!shown) { const n = free(); T[n].out(`(browser: goal set to "${g}". console.log ran, but no terminal is attached, so nothing shows here. It's saved for docker logs.)`, "dim"); }
        return paint();
      }
      const n = free();
      if (!n) { T[2].out("(both terminals are blocked: press Ctrl+C in one, or stop the container)", "bad"); return paint(); }
      const t = T[n], cmd = b.textContent;
      t.cmd(cmd);
      if (a === "run" || a === "rund") {
        if (c) { t.out('Conflict: the container name "goalsapp" is already in use. Start the existing one with docker start, or remove it first with docker rm.', "bad"); return paint(); }
        c = { up: true }; logs = [];
        if (a === "run") { blocked[n] = "attached"; t.out("(attached: console.log output appears here, and the prompt won't come back)", "dim"); }
        else t.out("3f9c2a7d1b6e8f04c5a2…  (detached: prompt is back right away)", "dim");
      }
      if (a === "stop") { if (!c) t.out("No such container: goalsapp", "bad"); else { c.up = false; t.out("goalsapp"); release(); } }
      if (a === "start" || a === "starta") {
        if (!c) t.out("No such container: goalsapp", "bad");
        else {
          c.up = true;
          if (a === "start") t.out("goalsapp");
          if (a === "starta") { blocked[n] = "attached"; t.out("(attached with -a)", "dim"); }
          else t.out("(docker start is detached by default: same container, no rebuild, prompt is back)", "dim");
        }
      }
      if (a === "attach") {
        if (!c || !c.up) t.out("You cannot attach to a stopped container. Start it first.", "bad");
        else { blocked[n] = "attached"; t.out("(attached again: new console.log output appears here from now on)", "dim"); }
      }
      if (a === "logs" || a === "logsf") {
        if (!c) t.out("No such container: goalsapp", "bad");
        else {
          logs.length ? logs.forEach((l) => t.out(l)) : t.out("(nothing logged yet)", "dim");
          if (a === "logsf") { blocked[n] = "follow"; t.out("(following: new output will appear here, Ctrl+C to stop following)", "dim"); }
        }
      }
      if (a === "rm") {
        if (!c) t.out("No such container: goalsapp", "bad");
        else if (c.up) t.out("You cannot remove a running container. Stop it first.", "bad");
        else { c = null; logs = []; t.out("goalsapp"); }
      }
      paint();
    });
    paint();
  },

  /* ---------- interactive mode with the Python random number app ---------- */
  interactive(el) {
    let made = false, step = null, mn = null, mode = null, err = false;
    frame(el, "interactive mode: -i and -t", "My Python app asks for two numbers with <code>input()</code>. Try each way of starting it and see when you can actually type an answer.", `
      <div class="row" style="gap:6px">
        <button class="dbtn" data-a="plain">docker run rng</button>
        <button class="dbtn pri" data-a="it">docker run -it --name rngapp rng</button>
        <button class="dbtn" data-a="start">docker start rngapp</button>
        <button class="dbtn" data-a="starta">docker start -a rngapp</button>
        <button class="dbtn" data-a="startai">docker start -a -i rngapp</button>
      </div>
      <div class="term" data-term style="height:220px"></div>
      <form data-f class="row" style="margin-top:10px"><input data-i inputmode="numeric" autocomplete="off" placeholder="type here and press Enter" style="flex:1;min-width:160px;min-height:42px;border-radius:10px;border:1.5px solid var(--line);padding:0 12px;font:14px 'JetBrains Mono',monospace;background:var(--bg);color:var(--ink)" disabled><button class="dbtn pri" disabled data-send>Enter</button></form>
      <p class="empty" data-hint style="margin:4px 0 0"></p>`);
    const term = makeTerm($(el, "[data-term]"));
    const input = $(el, "[data-i]"), send = $(el, "[data-send]"), hint = $(el, "[data-hint]");
    const typing = (on, why) => { input.disabled = !on; send.disabled = !on; hint.textContent = why; if (on) input.focus(); };
    const ask = () => { step = "min"; term.out("Enter the minimum number: "); };
    el.addEventListener("click", (e) => {
      const a = e.target.closest("button")?.dataset.a;
      if (!a) return;
      term.cmd(e.target.closest("button").textContent);
      step = null; mode = a;
      if (a === "plain") {
        term.out("Enter the minimum number: Traceback (most recent call last):");
        term.out('  File "/app/rng.py", line 3, in <module>');
        term.out("EOFError: EOF when reading a line", "bad");
        term.out("(no -i: the container's input is closed, so input() gets nothing and the app crashes)", "dim");
        return typing(false, "Without -i you never get a chance to type.");
      }
      if (a === "it") { made = true; ask(); return typing(true, "-i keeps input open, -t gives you a proper terminal: type the minimum number."); }
      if (!made) { term.out("Error: No such container: rngapp (run it with docker run -it --name rngapp rng first)", "bad"); return typing(false, ""); }
      if (a === "start") { term.out("rngapp"); term.out("(started detached: the app is waiting for input in the background, but you can't see or answer it)", "dim"); return typing(false, "Detached: you can't type into it."); }
      if (a === "starta") { ask(); return typing(false, "Attached with -a: you see the question, but without -i your typing doesn't reach the container. (Stop it with docker stop rngapp.)"); }
      if (a === "startai") { ask(); return typing(true, "-a shows the output, -i sends your typing in. The container already has its terminal (-t) from when it was created."); }
    });
    $(el, "[data-f]").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = input.value.trim(); input.value = "";
      if (!step || v === "") return;
      term.out(v, "ok");
      const n = parseInt(v, 10);
      if (Number.isNaN(n)) {
        term.out(`ValueError: invalid literal for int() with base 10: '${v}'`, "bad");
        step = null; return typing(false, "int() only accepts whole numbers, so the app crashed. Start it again.");
      }
      if (step === "min") { mn = n; step = "max"; return term.out("Enter the maximum number: "); }
      if (n < mn) term.out("The maximum number must be greater than the minimum number");
      else term.out(`The random number is:  ${mn + Math.floor(Math.random() * (n - mn + 1))}`);
      term.out("(the script ended, so the container stopped: Exited (0). Restart it with docker start -a -i rngapp)", "dim");
      step = null; typing(false, "");
    });
    term.out("Start with docker run rng to see what goes wrong, then try -it.", "dim");
  },
};
}
