(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------ nav background on scroll */
  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------ reveal + counters */
  document.querySelectorAll(".pipeline li").forEach((li, i) => li.style.setProperty("--i", i));
  const countUp = (el) => {
    const to = parseFloat(el.dataset.to);
    const dec = parseInt(el.dataset.dec || "0", 10);
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1600;
    const tick = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const e = 1 - Math.pow(2, -10 * p);
      el.textContent = (to * (p >= 1 ? 1 : e)).toFixed(dec);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
      const delay = Math.max(siblings.indexOf(el), 0) * 90;
      setTimeout(() => {
        el.classList.add("in");
        el.querySelectorAll(".count").forEach(countUp);
      }, reduce ? 0 : delay);
      io.unobserve(el);
    });
  }, { threshold: 0.18 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ------------------------------------------------ hero headline decode */
  const h1 = document.querySelector(".scramble");
  if (h1 && !reduce) {
    const final = h1.dataset.text;
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&/<>";
    h1.setAttribute("aria-label", final);
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / 1400, 1);
      const n = Math.floor(final.length * p);
      let s = final.slice(0, n);
      for (let i = n; i < final.length; i++) s += final[i] === " " ? " " : chars[(Math.random() * chars.length) | 0];
      h1.textContent = s;
      if (p < 1) requestAnimationFrame(step);
      else h1.textContent = final;
    };
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------ sonar canvas */
  const cv = document.querySelector(".sonar");
  if (cv && !reduce) {
    const ctx = cv.getContext("2d");
    let w, h, dpr;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const pings = [];
    let last = 0;
    const draw = (now) => {
      ctx.clearRect(0, 0, w, h);
      if (now - last > 1400) {
        last = now;
        const side = Math.random();
        pings.push({ x: w * (side < 0.33 ? 0.18 : side < 0.66 ? 0.5 : 0.82), y: h * (0.3 + Math.random() * 0.45), t: now,
          c: side < 0.33 ? "0,229,255" : side < 0.66 ? "255,179,0" : "0,229,255" });
      }
      for (let i = pings.length - 1; i >= 0; i--) {
        const p = pings[i];
        const age = (now - p.t) / 2600;
        if (age > 1) { pings.splice(i, 1); continue; }
        for (let k = 0; k < 3; k++) {
          const a = Math.max(age - k * 0.12, 0);
          if (a <= 0) continue;
          ctx.beginPath();
          ctx.arc(p.x, p.y, a * 260, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${p.c},${(1 - a) * 0.35})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3 + (1 - age) * 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.c},${1 - age})`;
        ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  /* ------------------------------------------------ hear it: HRTF radar */
  const svg = document.querySelector(".radar");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const R = 220, SR = 186;
  const COLORS = { urgent: "#ff2e63", path: "#3dff9a", memory: "#ffb300" };
  const AZ = [-90, -60, -30, -15, 0, 15, 30, 60, 90];
  const NAME = { "-90": "left", "-60": "left", "-30": "ahead-left", "-15": "slightly left", "0": "ahead",
    "15": "slightly right", "30": "ahead-right", "60": "right", "90": "right" };
  let kind = "urgent";
  const status = document.getElementById("hear-status");
  const pos = (az, r) => [r * Math.sin((az * Math.PI) / 180), -r * Math.cos((az * Math.PI) / 180)];

  const ticks = svg.querySelector(".ticks");
  for (let a = -180; a < 180; a += 15) {
    const [x1, y1] = pos(a, R), [x2, y2] = pos(a, R - (a % 45 === 0 ? 14 : 7));
    const l = document.createElementNS(NS, "line");
    l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
    ticks.appendChild(l);
  }

  const audio = {};
  const get = (k, az) => {
    const key = `${k}_${az}`;
    if (!audio[key]) { audio[key] = new Audio(`assets/cues/${key}.mp3`); audio[key].preload = "auto"; }
    return audio[key];
  };

  const sources = svg.querySelector(".sources");
  const setColor = () => sources.querySelectorAll(".src").forEach((g) => g.style.setProperty("--c", COLORS[kind]));
  AZ.forEach((az) => {
    const [x, y] = pos(az, SR);
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "src");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", `Play from ${az > 0 ? "+" : ""}${az} degrees, ${NAME[az]}`);
    g.innerHTML = `<circle class="hit" cx="${x}" cy="${y}" r="26"/><circle class="dot" cx="${x}" cy="${y}" r="12"/>` +
      `<text x="${x}" y="${y + (az === 0 ? -22 : 34)}">${az > 0 ? "+" : ""}${az}°</text>`;
    const go = () => play(kind, az);
    g.addEventListener("click", go);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    sources.appendChild(g);
  });
  setColor();

  document.querySelectorAll(".cue-type").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".cue-type").forEach((o) => { o.classList.remove("active"); o.setAttribute("aria-checked", "false"); });
    b.classList.add("active"); b.setAttribute("aria-checked", "true");
    kind = b.dataset.kind; setColor();
    status.textContent = `${kind[0].toUpperCase() + kind.slice(1)} cue selected. Pick a direction.`;
  }));

  const waves = svg.querySelector(".waves");
  const ears = { left: svg.querySelector(".ear.left"), right: svg.querySelector(".ear.right") };
  function animate(k, az) {
    if (reduce) return;
    const col = COLORS[k];
    const [sx, sy] = pos(az, SR);
    const ang = (Math.atan2(-sy, -sx) * 180) / Math.PI;
    const t0 = performance.now();
    const arcs = [0, 1, 2, 3].map(() => {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("class", "wave"); p.setAttribute("stroke", col);
      waves.appendChild(p); return p;
    });
    const earEl = az < 0 ? ears.left : az > 0 ? ears.right : null;
    const frame = (now) => {
      const t = (now - t0) / 900;
      arcs.forEach((p, i) => {
        const ph = Math.min(Math.max(t - i * 0.14, 0), 1);
        const cx = sx * (1 - ph), cy = sy * (1 - ph), r = 22 + 16 * ph;
        const a0 = ((ang - 50) * Math.PI) / 180, a1 = ((ang + 50) * Math.PI) / 180;
        p.setAttribute("d", `M ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`);
        p.setAttribute("opacity", ph > 0 && ph < 1 ? (1 - ph).toFixed(2) : 0);
      });
      const lit = t > 0.5 && t < 1.5;
      [ears.left, ears.right].forEach((e) => e.classList.remove("lit"));
      if (lit) {
        (earEl ? [earEl] : [ears.left, ears.right]).forEach((e) => { e.style.setProperty("--glow", col); e.classList.add("lit"); });
      }
      if (t < 1.7) requestAnimationFrame(frame);
      else arcs.forEach((p) => p.remove());
    };
    requestAnimationFrame(frame);
  }

  function play(k, az) {
    const a = get(k, az);
    a.currentTime = 0;
    a.play().catch(() => { status.textContent = "Your browser blocked audio. Click again to allow it."; });
    animate(k, az);
    const label = { urgent: "Urgent", path: "Path", memory: "Memory" }[k];
    status.textContent = `${label} cue from ${az > 0 ? "+" : ""}${az}°, ${NAME[az]}.`;
  }

  const walk = document.getElementById("play-walk");
  walk.addEventListener("click", () => {
    walk.disabled = true;
    const seq = [[0, "memory", -15, "Memory cue: a remembered pothole, slightly left."],
      [2000, "path", -30, "Path cue: walk ahead-left."],
      [4000, "urgent", 60, "Urgent: someone close on your right."]];
    seq.forEach(([dt, k, az, msg]) => setTimeout(() => { play(k, az); status.textContent = msg; }, dt));
    setTimeout(() => { walk.disabled = false; }, 5600);
  });
})();
