// Page chrome: theme toggle, scroll reveals, nav state, the neural-network hero, challenge counter and copy buttons.
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");

  // Theme: system by default, toggle saves a choice.
  const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const themeBtn = document.getElementById("theme");
  const label = () => themeBtn.setAttribute("aria-label", isDark() ? "Switch to light mode" : "Switch to dark mode");
  label();
  themeBtn.addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("sja-theme", root.dataset.theme); } catch (e) { /* storage blocked: still works this visit */ }
    label();
  });

  // Nav gets a surface once you scroll.
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 12);
  onScroll(); addEventListener("scroll", onScroll, { passive: true });

  // Reveal on scroll, with a small stagger for siblings.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.children].filter((c) => c.classList.contains("reveal"));
      e.target.style.transitionDelay = `${Math.min(sibs.indexOf(e.target), 6) * 70}ms`;
      e.target.classList.add("in"); io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Challenge counter counts up to 50 when it comes into view.
  const count = document.getElementById("count");
  if (count) new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    if (reduce) { count.textContent = "50"; return; }
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 1600); count.textContent = Math.round(50 * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, { threshold: .5 }).observe(count);

  // Copy buttons.
  document.querySelectorAll(".copy").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(document.querySelector(b.dataset.copy).innerText); b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1600); } catch (e) { /* clipboard blocked: text stays selectable */ }
  }));

  // Hero: a constellation of nodes that wires itself together, then gently drifts.
  const cv = document.getElementById("net");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (reduce) draw(0); };
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const N = 34;
  const nodes = Array.from({ length: N }, (_, i) => {
    const a = rnd() * Math.PI * 2, r = 0.12 + Math.sqrt(rnd()) * 0.36;
    return { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, p: rnd() * 6.28, s: 1.6 + rnd() * 2.6, hub: i < 4, born: 0.15 + (i / N) * 1.6 };
  });
  // the four labelled hubs
  [[0.2, 0.24], [0.74, 0.18], [0.16, 0.8], [0.7, 0.88]].forEach(([x, y], i) => Object.assign(nodes[i], { x, y, s: 6, born: 0.1 }));
  const edges = [];
  nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, a.y - b.y) < 0.24) edges.push([i, j, Math.max(a.born, b.born) + 0.2]); }));
  const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
  let mx = 0, my = 0;
  cv.parentElement.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  const t0 = performance.now();
  function draw(now) {
    const t = reduce ? 10 : (now - t0) / 1000;
    const nodeC = css("--node"), edgeC = css("--edge");
    ctx.clearRect(0, 0, W, H);
    const pos = nodes.map((n) => ({ x: (n.x + Math.sin(t * .6 + n.p) * .012 + mx * .02 * n.s / 4) * W, y: (n.y + Math.cos(t * .5 + n.p) * .012 + my * .02 * n.s / 4) * H }));
    ctx.lineWidth = 1.2;
    edges.forEach(([i, j, born]) => {
      const p = Math.max(0, Math.min(1, (t - born) / .6)); if (!p) return;
      const a = pos[i], b = pos[j];
      ctx.strokeStyle = edgeC; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p); ctx.stroke();
    });
    // signals travelling along edges
    if (t > 2) edges.forEach(([i, j], k) => {
      if (k % 5) return;
      const f = ((t * .35 + k * .137) % 1), a = pos[i], b = pos[j];
      ctx.fillStyle = nodeC; ctx.globalAlpha = Math.sin(f * Math.PI);
      ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 2.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    });
    nodes.forEach((n, i) => {
      const p = Math.max(0, Math.min(1, (t - n.born) / .5)); if (!p) return;
      const e = 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
      ctx.fillStyle = nodeC; ctx.globalAlpha = n.hub ? 1 : .75;
      ctx.beginPath(); ctx.arc(pos[i].x, pos[i].y, n.s * e, 0, 7); ctx.fill();
      if (n.hub) { ctx.globalAlpha = .18 + .12 * Math.sin(t * 2 + i); ctx.beginPath(); ctx.arc(pos[i].x, pos[i].y, n.s * 2.6, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    });
    if (!reduce) requestAnimationFrame(draw);
  }
  new ResizeObserver(resize).observe(cv);
  // With reduced motion the network is drawn once, so redraw it when the theme changes.
  if (reduce) { new MutationObserver(() => draw(0)).observe(root, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => draw(0)); }
  else requestAnimationFrame(draw);
})();
