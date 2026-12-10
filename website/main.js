/* =====================================================================
   BeyondVision · interactions
   ===================================================================== */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const body = document.body;

  /* ------------------------------------------------------------ text splitting */
  $$(".split").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(" ");
  });

  const manifesto = $(".manifesto-text");
  const HL = new Set(["BeyondVision", "eight", "metres", "remembers", "speaks", "direction"]);
  if (manifesto) {
    const words = manifesto.textContent.trim().split(/\s+/);
    manifesto.setAttribute("aria-label", manifesto.textContent.trim());
    manifesto.innerHTML = words.map((w) => {
      const bare = w.replace(/[^A-Za-z]/g, "");
      return `<span class="mw${HL.has(bare) ? " hl" : ""}" aria-hidden="true">${w}</span>`;
    }).join(" ");
  }

  /* ------------------------------------------------------------ preloader */
  const loader = $(".loader");
  const start = performance.now();
  body.classList.add("loading");
  let loaded = false;
  window.addEventListener("load", () => { loaded = true; });
  const finish = () => {
    if (!loader || loader.classList.contains("done")) return;
    loader.classList.add("done");
    body.classList.remove("loading");
    body.classList.add("ready");
    setTimeout(() => loader.remove(), 1100);
  };
  if (!loader || reduce) {
    finish();
  } else {
    const num = $(".lc-num"), bar = $(".lc-bar");
    let shown = 0;
    const minMs = 1600, maxMs = 3000;
    // never trap the page behind the loader, even if animation frames are throttled
    setTimeout(finish, maxMs + 600);
    const tick = (now) => {
      const el = now - start;
      const target = loaded || el > maxMs ? 1 : Math.min(el / minMs, 0.9);
      const capped = el < minMs ? Math.min(target, el / minMs) : target;
      shown = lerp(shown, capped, 0.12);
      if (capped === 1 && shown > 0.995) shown = 1;
      num.textContent = String(Math.round(shown * 100)).padStart(3, "0");
      bar.style.setProperty("--p", shown.toFixed(3));
      if (shown >= 1) setTimeout(finish, 180);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------ reveal on scroll */
  const auto = [".film-frame", ".radar-card", ".cue-types", ".walk-btn", ".hear-side > .small", ".priority", ".lab",
    ".mcard", ".bstat", ".chart", ".honest", ".dev", ".person", ".cta-big", ".cta-row", ".kicker"];
  auto.forEach((sel) => $$(sel).forEach((el) => el.classList.add("rv")));
  $$(".rv").forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("rv"));
    el.style.setProperty("--rd", `${Math.max(sibs.indexOf(el), 0) * 90}ms`);
  });

  const countUp = (el) => {
    const to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || "0", 10);
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1800;
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = (to * e).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add("in");
      $$("[data-count]", el).forEach(countUp);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  $$(".rv, .sec-head, .split, .chart").forEach((el) => io.observe(el));
  // hero metrics count once the loader is gone
  const heroCounts = () => $$(".hero-metrics [data-count]").forEach(countUp);
  if (body.classList.contains("ready")) heroCounts();
  else new MutationObserver((m, obs) => { if (body.classList.contains("ready")) { setTimeout(heroCounts, 500); obs.disconnect(); } })
    .observe(body, { attributes: true, attributeFilter: ["class"] });

  /* ------------------------------------------------------------ scroll: progress, nav, manifesto */
  const nav = $(".nav"), prog = $(".progress");
  const mwords = $$(".mw");
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    prog.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);
    nav.classList.toggle("solid", y > 30);
    nav.classList.toggle("hide", y > innerHeight * 0.9 && y > lastY + 2);
    if (y < lastY - 2) nav.classList.remove("hide");
    lastY = y;
    if (manifesto && mwords.length) {
      const r = manifesto.getBoundingClientRect();
      const p = clamp((innerHeight * 0.9 - r.top) / (r.height * 0.9 + innerHeight * 0.2), 0, 1);
      const n = Math.round(p * mwords.length);
      mwords.forEach((w, i) => w.classList.toggle("lit", i < n));
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  // active section in the nav, with a sliding ink pill
  const links = $$(".nav-links a"), ink = $(".nav-ink");
  const moveInk = (a) => {
    if (!ink) return;
    if (!a) { ink.style.opacity = 0; return; }
    ink.style.opacity = 1;
    ink.style.width = `${a.offsetWidth}px`;
    ink.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const secObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = en.target.id;
      let hit = null;
      links.forEach((a) => { const on = a.getAttribute("href") === `#${id}`; a.classList.toggle("on", on); if (on) hit = a; });
      moveInk(hit);
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["top", "film", "how", "hear", "memory", "results", "rig", "team"].forEach((id) => { const s = document.getElementById(id); if (s) secObs.observe(s); });

  /* ------------------------------------------------------------ cursor, magnetic, spotlight, tilt */
  if (finePointer && !reduce) {
    body.classList.add("has-cursor");
    const cur = $(".cursor"), dot = $(".cursor-dot"), ring = $(".cursor-ring"), label = $(".cursor-ring em");
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    const loop = () => {
      rx = lerp(rx, mx, 0.18); ry = lerp(ry, my, 0.18);
      dot.style.transform = `translate(${mx}px, ${my}px)`;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("pointerover", (e) => {
      const lab = e.target.closest("[data-cursor]");
      const film = e.target.closest(".film-frame");
      if (lab && !(film && film.classList.contains("playing"))) {
        label.textContent = lab.dataset.cursor; cur.classList.add("label"); cur.classList.remove("hover"); return;
      }
      cur.classList.remove("label");
      cur.classList.toggle("hover", !!e.target.closest("a, button, input, [role='button'], .src"));
    });
    document.addEventListener("pointerleave", () => cur.style.opacity = 0);
    document.addEventListener("pointerenter", () => cur.style.opacity = 1);

    $$(".magnetic").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = `translate(${dx * 0.22}px, ${dy * 0.32}px)`;
      });
      b.addEventListener("pointerleave", () => {
        b.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1)";
        b.style.transform = "";
        setTimeout(() => (b.style.transition = ""), 600);
      });
    });

    const film = $(".film-frame");
    if (film) {
      film.addEventListener("pointermove", (e) => {
        if (film.classList.contains("playing")) return;
        const r = film.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        film.style.setProperty("--ry", `${px * 6}deg`);
        film.style.setProperty("--rx", `${-py * 5}deg`);
      });
      film.addEventListener("pointerleave", () => { film.style.setProperty("--rx", "0deg"); film.style.setProperty("--ry", "0deg"); });
    }
  }
  document.addEventListener("pointermove", (e) => {
    const s = e.target.closest && e.target.closest(".spot");
    if (!s) return;
    const r = s.getBoundingClientRect();
    s.style.setProperty("--mx", `${e.clientX - r.left}px`);
    s.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  /* ------------------------------------------------------------ film */
  const filmFrame = $(".film-frame"), video = $("#film-video"), playBtn = $(".film-play");
  if (filmFrame && video) {
    const startFilm = () => {
      video.controls = true;
      filmFrame.classList.add("playing");
      filmFrame.style.setProperty("--rx", "0deg"); filmFrame.style.setProperty("--ry", "0deg");
      video.play().catch(() => {});
    };
    playBtn.addEventListener("click", startFilm);
    video.addEventListener("click", () => { if (!filmFrame.classList.contains("playing")) startFilm(); });
    video.addEventListener("play", () => filmFrame.classList.add("playing"));
  }

  /* ------------------------------------------------------------ story (sticky visual) */
  const steps = $$(".story-step"), imgs = $$(".sv-img");
  const rail = $(".sv-rail"), capNum = $(".sv-cap-num"), capName = $(".sv-cap-name");
  let activeStep = 0;
  const setStep = (i) => {
    if (i === activeStep) return;
    const prev = imgs[activeStep];
    steps.forEach((s, k) => s.classList.toggle("is-active", k === i));
    imgs.forEach((im) => im.classList.remove("was"));
    if (prev) { prev.classList.remove("is-active"); prev.classList.add("was"); }
    imgs[i].classList.add("is-active");
    activeStep = i;
    rail.style.setProperty("--p", ((i + 1) / steps.length).toFixed(3));
    capNum.textContent = String(i + 1).padStart(2, "0");
    capName.textContent = $("h3", steps[i]).textContent;
  };
  if (rail) rail.style.setProperty("--p", (1 / steps.length).toFixed(3));
  const stepObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setStep(parseInt(en.target.dataset.step, 10)); });
  }, { rootMargin: "-48% 0px -48% 0px" });
  steps.forEach((s) => stepObs.observe(s));

  /* ------------------------------------------------------------ hero: sonar street */
  const cv = $(".street");
  if (cv) heroStreet(cv);

  function heroStreet(canvas) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, dpr = 1, vx = 0, hy = 0, f = 0;
    const CAM_H = 1.5, SPEED = 1.35, RING_SPEED = 7.5, RING_MAX = 13;
    const COL = { cyan: "0,229,255", amber: "255,179,0", red: "255,46,99", green: "61,255,154" };
    const TYPES = [
      { label: "PERSON", kind: "dyn", w: 0.55, h: 1.72, vz: -0.7 },
      { label: "BICYCLE", kind: "dyn", w: 0.6, h: 1.1, vz: -1.6 },
      { label: "DOG", kind: "dyn", w: 0.7, h: 0.6, vz: -0.4 },
      { label: "POLE", kind: "static", w: 0.26, h: 2.8 },
      { label: "TREE", kind: "static", w: 0.9, h: 3.4 },
      { label: "BARRIER", kind: "static", w: 1.5, h: 1.0 },
      { label: "CONE", kind: "static", w: 0.42, h: 0.72 },
      { label: "POTHOLE", kind: "ground", w: 1.0, d: 0.7 },
      { label: "DRAIN", kind: "ground", w: 0.9, d: 0.5 },
    ];
    const rand = (a, b) => a + Math.random() * (b - a);
    const spawn = (o, zMin, zMax) => {
      const t = TYPES[(Math.random() * TYPES.length) | 0];
      Object.assign(o, t, {
        x: rand(-2.8, 2.8), z: rand(zMin, zMax), vx: t.kind === "dyn" ? rand(-0.25, 0.25) : 0,
        mem: t.kind !== "dyn" && Math.random() < 0.45, seen: false, flash: 0,
      });
      return o;
    };
    const objs = Array.from({ length: 8 }, (_, i) => spawn({}, 4 + i * 2.6, 5 + i * 2.6));
    const dust = Array.from({ length: 140 }, () => ({ x: rand(-12, 12), y: rand(0, 4.5), z: rand(1, 44) }));
    const rings = [];
    let yaw = 0, yawT = 0, travel = 0, lane = 0, lastRing = -9999, last = performance.now(), running = true, raf = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      vx = w > 900 ? w * 0.67 : w * 0.5;
      hy = h * (w > 900 ? 0.4 : 0.36);
      f = Math.min(w * (w > 900 ? 0.5 : 0.9), h * 1.05);
    };
    resize();
    window.addEventListener("resize", resize);
    if (finePointer) window.addEventListener("pointermove", (e) => { yawT = (e.clientX / innerWidth - 0.5) * 0.32; }, { passive: true });

    // camera transform: world (x right, z forward) -> camera after yaw
    const cam = (x, z) => {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      return [x * c - z * s, x * s + z * c];
    };
    const proj = (x, y, z) => {
      const [cx, cz] = cam(x, z);
      if (cz < 0.35) return null;
      const k = f / cz;
      return [vx + cx * k, hy + (CAM_H - y) * k, k, cz];
    };
    const line = (a, b) => { if (!a || !b) return; ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); };

    const sevColor = (z) => (z < 3 ? COL.red : z < 6 ? COL.amber : COL.cyan);

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      if (!reduce) {
        travel += SPEED * dt;
        yaw = lerp(yaw, yawT, 0.04);
      }
      ctx.clearRect(0, 0, w, h);

      // horizon glow
      const g = ctx.createRadialGradient(vx, hy, 0, vx, hy, Math.max(w, h) * 0.6);
      g.addColorStop(0, "rgba(0,229,255,0.10)"); g.addColorStop(1, "rgba(0,229,255,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      // ground grid
      ctx.lineWidth = 1;
      for (let x = -9; x <= 9; x += 1.5) {
        ctx.beginPath(); line(proj(x, 0, 1.2), proj(x, 0, 46));
        ctx.strokeStyle = `rgba(${COL.cyan},${x === 0 ? 0.0 : 0.09})`; ctx.stroke();
      }
      const off = travel % 2;
      for (let k = 1; k <= 23; k++) {
        const z = k * 2 - off;
        if (z < 0.9) continue;
        const a = (1 - z / 46) * 0.22;
        ctx.beginPath(); line(proj(-9, 0, z), proj(9, 0, z));
        ctx.strokeStyle = `rgba(${COL.cyan},${a.toFixed(3)})`; ctx.stroke();
      }

      // dust
      dust.forEach((d) => {
        if (!reduce) d.z -= SPEED * dt;
        if (d.z < 1) { d.z += 43; d.x = rand(-12, 12); }
        const p = proj(d.x, d.y, d.z);
        if (!p) return;
        ctx.fillStyle = `rgba(180,240,255,${(0.5 * (1 - d.z / 44)).toFixed(3)})`;
        ctx.fillRect(p[0], p[1], 1.4, 1.4);
      });

      // objects update
      objs.forEach((o) => {
        // the walker moves forward; people, bikes and dogs also move on their own
        if (!reduce) { o.z += ((o.vz || 0) - SPEED) * dt; o.x += o.vx * dt; }
        if (o.z < 8) o.seen = true;
        o.flash = Math.max(0, o.flash - dt * 1.6);
        if (o.z < 1.2 || Math.abs(o.x) > 5) spawn(o, 15, 24);
      });

      // planner: safest of five lanes, current-frame hazards only
      let best = 0, bestScore = -1e9;
      [-2, -1, 0, 1, 2].forEach((lx) => {
        let clear = 2;
        objs.forEach((o) => { if (o.seen && o.z > 0.5 && o.z < 9) clear = Math.min(clear, Math.abs(o.x - lx) - (o.w || 0.5) / 2); });
        const score = Math.min(clear, 1.2) - Math.abs(lx) * 0.12;
        if (score > bestScore) { bestScore = score; best = lx; }
      });
      lane = lerp(lane, best, 0.05);
      const strip = [proj(lane - 0.45, 0, 1.2), proj(lane + 0.45, 0, 1.2), proj(lane + 0.45, 0, 10), proj(lane - 0.45, 0, 10)];
      if (strip.every(Boolean)) {
        const sg = ctx.createLinearGradient(0, strip[0][1], 0, strip[2][1]);
        sg.addColorStop(0, `rgba(${COL.green},0.26)`); sg.addColorStop(1, `rgba(${COL.green},0)`);
        ctx.fillStyle = sg; ctx.beginPath();
        strip.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath(); ctx.fill();
        // chevrons
        for (let c = 0; c < 5; c++) {
          const z = 1.6 + ((c * 1.6 + travel * 1.2) % 8);
          const a = proj(lane - 0.25, 0, z), m = proj(lane, 0, z + 0.35), b = proj(lane + 0.25, 0, z);
          if (!a || !m || !b) continue;
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(m[0], m[1]); ctx.lineTo(b[0], b[1]);
          ctx.strokeStyle = `rgba(${COL.green},${(0.75 * (1 - z / 10)).toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke();
        }
      }

      // sonar rings
      if (!reduce && now - lastRing > 1900) { rings.push(now); lastRing = now; }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = ((now - rings[i]) / 1000) * RING_SPEED;
        if (r > RING_MAX) { rings.splice(i, 1); continue; }
        const a = 1 - r / RING_MAX;
        ctx.beginPath();
        let started = false;
        for (let th = -75; th <= 75; th += 4) {
          const t = (th * Math.PI) / 180;
          // ring is centred on the walker in the camera frame: undo yaw so it stays forward
          const xx = r * Math.sin(t), zz = r * Math.cos(t);
          const c = Math.cos(-yaw), s = Math.sin(-yaw);
          const p = proj(xx * c - zz * s, 0, xx * s + zz * c);
          if (!p) { started = false; continue; }
          if (!started) { ctx.moveTo(p[0], p[1]); started = true; } else ctx.lineTo(p[0], p[1]);
        }
        ctx.strokeStyle = `rgba(${COL.cyan},${(a * 0.75).toFixed(3)})`; ctx.lineWidth = 2; ctx.stroke();
        objs.forEach((o) => { const d = Math.hypot(o.x, o.z); if (Math.abs(d - r) < 0.35) { o.flash = 1; o.seen = true; } });
      }

      // objects draw, far to near
      ctx.font = '600 11px "JetBrains Mono", Consolas, monospace';
      [...objs].sort((a, b) => b.z - a.z).forEach((o) => {
        const base = proj(o.x, 0, o.z);
        if (!base || base[3] > 40 || o.z < 1.9) return;
        // fade out as it passes the walker, so near boxes never flood the screen
        ctx.globalAlpha = clamp((o.z - 1.9) / 1.2, 0, 1);
        const k = base[2];
        const remembered = !o.seen && o.mem;
        const col = o.seen ? sevColor(o.z) : remembered ? COL.amber : "160,180,200";
        const alpha = o.seen ? 0.95 : remembered ? 0.85 : 0.14;
        ctx.save();
        if (remembered) ctx.setLineDash([5, 5]);
        let top, left, right, bottom;
        if (o.kind === "ground") {
          const n = proj(o.x, 0, o.z - o.d / 2), fz = proj(o.x, 0, o.z + o.d / 2);
          if (!n || !fz) { ctx.restore(); return; }
          const rx = (o.w / 2) * k, ry = Math.max(2, (n[1] - fz[1]) / 2);
          ctx.beginPath(); ctx.ellipse(base[0], base[1], rx, ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${col},${(alpha * 0.18).toFixed(3)})`; ctx.fill();
          ctx.strokeStyle = `rgba(${col},${alpha})`; ctx.lineWidth = 1.6; ctx.stroke();
          left = base[0] - rx; right = base[0] + rx; top = base[1] - ry; bottom = base[1] + ry;
        } else {
          const tp = proj(o.x, o.h, o.z);
          const hw = (o.w / 2) * k;
          left = base[0] - hw; right = base[0] + hw; top = tp[1]; bottom = base[1];
          const bw = right - left, bh = bottom - top, c = Math.min(14, bw * 0.35, bh * 0.35);
          ctx.fillStyle = `rgba(${col},${(alpha * 0.08 + o.flash * 0.12).toFixed(3)})`;
          ctx.fillRect(left, top, bw, bh);
          ctx.strokeStyle = `rgba(${col},${alpha})`; ctx.lineWidth = 1.6;
          ctx.beginPath();
          if (remembered) { ctx.rect(left, top, bw, bh); }
          else {
            ctx.moveTo(left, top + c); ctx.lineTo(left, top); ctx.lineTo(left + c, top);
            ctx.moveTo(right - c, top); ctx.lineTo(right, top); ctx.lineTo(right, top + c);
            ctx.moveTo(right, bottom - c); ctx.lineTo(right, bottom); ctx.lineTo(right - c, bottom);
            ctx.moveTo(left + c, bottom); ctx.lineTo(left, bottom); ctx.lineTo(left, bottom - c);
          }
          ctx.stroke();
        }
        ctx.restore();
        if (o.flash > 0) {
          ctx.beginPath(); ctx.arc((left + right) / 2, (top + bottom) / 2, (1 - o.flash) * 40 + 6, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${col},${(o.flash * 0.6).toFixed(3)})`; ctx.lineWidth = 1.2; ctx.stroke();
        }
        if ((o.seen || remembered) && o.z < 22) {
          const txt = remembered ? `MEMORY · ${o.label}` : `${o.label} ${o.z.toFixed(1)} m`;
          const tw = ctx.measureText(txt).width + 12;
          const lx = left, ly = top - 20;
          ctx.fillStyle = remembered ? "rgba(5,7,10,0.85)" : `rgba(${col},0.9)`;
          ctx.fillRect(lx, ly, tw, 16);
          if (remembered) { ctx.strokeStyle = `rgba(${COL.amber},0.9)`; ctx.lineWidth = 1; ctx.strokeRect(lx + 0.5, ly + 0.5, tw - 1, 15); }
          ctx.fillStyle = remembered ? `rgb(${COL.amber})` : "#041015";
          ctx.fillText(txt, lx + 6, ly + 12);
        }
        ctx.globalAlpha = 1;
      });

      ctx.globalAlpha = 1;
      // walker marker
      const wy = h - (w > 900 ? 110 : 150);
      const pulse = (now % 1900) / 1900;
      ctx.beginPath(); ctx.arc(vx, wy, 7, 0, Math.PI * 2); ctx.fillStyle = `rgb(${COL.cyan})`; ctx.fill();
      ctx.beginPath(); ctx.arc(vx, wy, 7 + pulse * 26, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${COL.cyan},${(1 - pulse) * 0.7})`; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "rgba(238,243,247,0.7)"; ctx.font = '600 10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = "center"; ctx.fillText("YOU", vx, wy + 26); ctx.textAlign = "left";

      if (running && !reduce) raf = requestAnimationFrame(frame);
    }
    const heroObs = new IntersectionObserver(([en]) => {
      const vis = en.isIntersecting && !document.hidden;
      if (vis && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!vis) { running = false; cancelAnimationFrame(raf); }
    });
    heroObs.observe(canvas);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (canvas.getBoundingClientRect().bottom > 0) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    raf = requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------ hear it: HRTF radar */
  const svg = $(".radar");
  if (svg) {
    const NS = "http://www.w3.org/2000/svg";
    const R = 220, SR = 184;
    const COLORS = { urgent: "#ff2e63", path: "#3dff9a", memory: "#ffb300" };
    const LABEL = { urgent: "Urgent", path: "Path", memory: "Memory" };
    const AZ = [-90, -60, -30, -15, 0, 15, 30, 60, 90];
    const NAME = { "-90": "left", "-60": "left", "-30": "ahead-left", "-15": "slightly left", 0: "ahead",
      15: "slightly right", 30: "ahead-right", 60: "right", 90: "right" };
    const sgn = (az) => (az > 0 ? `+${az}` : `${az}`);
    const status = $("#hear-status");
    const pos = (az, r) => [r * Math.sin((az * Math.PI) / 180), -r * Math.cos((az * Math.PI) / 180)];
    let kind = "urgent";

    const ticks = $(".ticks", svg);
    for (let a = -180; a < 180; a += 10) {
      const [x1, y1] = pos(a, R), [x2, y2] = pos(a, R - (a % 30 === 0 ? 14 : 6));
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
      ticks.appendChild(l);
    }
    const cache = {};
    const audio = (k, az) => {
      const key = `${k}_${az}`;
      if (!cache[key]) { cache[key] = new Audio(`assets/cues/${key}.mp3`); cache[key].preload = "auto"; }
      return cache[key];
    };
    const sources = $(".sources", svg);
    const srcEls = {};
    AZ.forEach((az) => {
      const [x, y] = pos(az, SR);
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "src"); g.setAttribute("tabindex", "0"); g.setAttribute("role", "button");
      g.setAttribute("aria-label", `Play from ${sgn(az)} degrees, ${NAME[az]}`);
      g.innerHTML = `<circle class="hit" cx="${x}" cy="${y}" r="26"/><circle class="halo" cx="${x}" cy="${y}" r="13"/>` +
        `<circle class="dot" cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + (az === 0 ? -22 : 34)}">${sgn(az)}°</text>`;
      const go = () => play(kind, az);
      g.addEventListener("click", go);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      sources.appendChild(g);
      srcEls[az] = g;
    });
    const paint = () => Object.values(srcEls).forEach((g) => g.style.setProperty("--c", COLORS[kind]));
    paint();

    $$(".cue-type").forEach((b) => b.addEventListener("click", () => {
      $$(".cue-type").forEach((o) => { o.classList.remove("active"); o.setAttribute("aria-checked", "false"); });
      b.classList.add("active"); b.setAttribute("aria-checked", "true");
      kind = b.dataset.kind; paint();
      status.textContent = `${LABEL[kind]} cue selected. Now pick a direction.`;
    }));

    const waves = $(".waves", svg);
    const ears = { left: $(".ear.left", svg), right: $(".ear.right", svg) };
    const animate = (k, az) => {
      const g = srcEls[az];
      g.style.setProperty("--c", COLORS[k]);
      g.classList.remove("fire"); void g.getBBox(); g.classList.add("fire");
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
      const earEls = az < 0 ? [ears.left] : az > 0 ? [ears.right] : [ears.left, ears.right];
      const step = (now) => {
        const t = (now - t0) / 900;
        arcs.forEach((p, i) => {
          const ph = clamp(t - i * 0.14, 0, 1);
          const cx = sx * (1 - ph * 0.82), cy = sy * (1 - ph * 0.82), r = 20 + 18 * ph;
          const a0 = ((ang - 50) * Math.PI) / 180, a1 = ((ang + 50) * Math.PI) / 180;
          p.setAttribute("d", `M ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`);
          p.setAttribute("opacity", ph > 0 && ph < 1 ? (1 - ph).toFixed(2) : 0);
        });
        const lit = t > 0.55 && t < 1.6;
        [ears.left, ears.right].forEach((e) => e.classList.remove("lit"));
        if (lit) earEls.forEach((e) => { e.style.setProperty("--glow", col); e.classList.add("lit"); });
        if (t < 1.8) requestAnimationFrame(step); else arcs.forEach((p) => p.remove());
      };
      requestAnimationFrame(step);
    };
    const play = (k, az, msg) => {
      const a = audio(k, az);
      a.currentTime = 0;
      a.play().catch(() => { status.textContent = "Your browser blocked the audio. Click again to allow it."; });
      animate(k, az);
      status.textContent = msg || `${LABEL[k]} cue from ${sgn(az)}°, ${NAME[az]}.`;
    };
    const walkBtn = $("#play-walk");
    walkBtn.addEventListener("click", () => {
      walkBtn.disabled = true;
      [[0, "memory", -15, "Memory cue: a remembered pothole, slightly left."],
       [2000, "path", -30, "Path cue: walk ahead-left."],
       [4000, "urgent", 60, "Urgent: someone close on your right."]]
        .forEach(([dt, k, az, msg]) => setTimeout(() => play(k, az, msg), dt));
      setTimeout(() => { walkBtn.disabled = false; }, 5800);
    });
  }

  /* ------------------------------------------------------------ memory lab */
  const range = $("#lab-time");
  if (range) {
    const LOGMAX = Math.log10(120 * 86400);
    const out = $("#lab-time-out"), multOut = $("#lab-mult");
    const rows = $$(".lab-row");
    let sessions = 1;
    const human = (t) => {
      const r = (v, u) => `${v} ${u}${v === 1 ? "" : "s"}`;
      if (t < 60) return r(Math.round(t), "second");
      if (t < 3600) return r(Math.round(t / 60), "minute");
      if (t < 86400) { const v = t / 3600; return v < 10 ? `${v.toFixed(1)} hours` : r(Math.round(v), "hour"); }
      if (t < 60 * 86400) return r(Math.round(t / 86400), "day");
      return `${(t / (30 * 86400)).toFixed(1)} months`;
    };
    // place scale labels on the log axis
    const marks = [1, 60, 3600, 86400, 7 * 86400, 120 * 86400];
    const scale = $(".lab-scale");
    scale.style.position = "relative"; scale.style.height = "16px";
    $$("span", scale).forEach((s, i) => {
      const p = (Math.log10(marks[i]) / LOGMAX) * 100;
      Object.assign(s.style, { position: "absolute", left: `${p}%`, transform: `translateX(${i === 0 ? 0 : i === marks.length - 1 ? -100 : -50}%)`, whiteSpace: "nowrap" });
    });
    const update = () => {
      const v = range.value / 1000;
      const t = Math.pow(10, v * LOGMAX);
      const mult = Math.min(1 + 0.5 * (sessions - 1), 3);
      out.textContent = human(t);
      range.setAttribute("aria-valuetext", human(t));
      range.style.setProperty("--fill", `${(v * 100).toFixed(1)}%`);
      multOut.textContent = sessions === 1 ? "Seen on one walk: normal half-life."
        : `Seen on ${sessions === 5 ? "5 or more" : sessions} walks: half-life ×${mult}${mult === 3 ? " (the cap)" : ""}.`;
      rows.forEach((row) => {
        const hl = parseFloat(row.dataset.hl) * mult;
        const wgt = Math.pow(0.5, t / hl);
        const gone = wgt < 0.05;
        $(".lr-bar i", row).style.setProperty("--w", gone ? 0 : wgt.toFixed(4));
        $(".lr-pct", row).textContent = gone ? "deleted" : `${(wgt * 100).toFixed(wgt < 0.1 ? 1 : 0)}% weight`;
        const st = $(".lr-state", row);
        st.className = `lr-state${gone ? " gone" : wgt < 0.5 ? " fading" : ""}`;
        st.textContent = gone ? "Forgotten" : wgt < 0.5 ? "Fading" : "Remembered";
        row.classList.toggle("gone", gone);
      });
    };
    range.addEventListener("input", update);
    $$(".seg button").forEach((b) => b.addEventListener("click", () => {
      $$(".seg button").forEach((o) => { o.classList.remove("on"); o.setAttribute("aria-checked", "false"); });
      b.classList.add("on"); b.setAttribute("aria-checked", "true");
      sessions = parseInt(b.dataset.s, 10); update();
    }));
    update();
  }

  /* ------------------------------------------------------------ results bars */
  $$(".bars").forEach((bars) => {
    const max = parseFloat(bars.dataset.max);
    $$("i[data-v]", bars).forEach((i) => i.style.setProperty("--w", (parseFloat(i.dataset.v) / max).toFixed(4)));
  });

  /* ------------------------------------------------------------ loop-closure path */
  const lp = $(".lp-path"), ld = $(".lp-dot");
  if (lp && ld) {
    const len = lp.getTotalLength();
    let vis = false;
    new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (vis) requestAnimationFrame(run); }).observe(lp);
    const run = (now) => {
      const p = lp.getPointAtLength(((now / 4000) % 1) * len);
      ld.setAttribute("cx", p.x); ld.setAttribute("cy", p.y);
      if (vis && !reduce) requestAnimationFrame(run);
    };
  }
})();
