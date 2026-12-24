/* LoopRUA project page: clips that play only while visible, the run with its stages and points, the loop track, the
   camera comparison, the clocks of the three layouts, the video player. Everything readable is in the HTML. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const at = (list, k) => { let v = list[0][1]; for (const [i, x] of list) if (k >= i) v = x; return v; };

  /* ---- clips: load when near, play while visible, one pause button each */
  const load = v => {
    let fresh = false;
    if (v.dataset.src) { v.src = v.dataset.src; v.removeAttribute('data-src'); fresh = true; }
    for (const s of $$('source[data-src]', v)) { s.src = s.dataset.src; s.removeAttribute('data-src'); fresh = true; }
    if (fresh) v.load();
  };
  const play = v => { const p = v.play(); if (p) p.catch(() => {}); };
  const clips = $$('video.clip');
  const near = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } }, { rootMargin: '600px 0px' });
  const seen = new IntersectionObserver(es => {
    for (const e of es) {
      const v = e.target;
      v.inView = e.isIntersecting;
      if (v.inView && !v.held) { load(v); play(v); } else v.pause();
    }
  }, { threshold: .15 });
  for (const v of clips) {
    v.muted = true;
    v.held = calm;                                       // reduced motion: nothing moves until asked
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pp';
    const show = () => { b.classList.toggle('off', v.paused); b.setAttribute('aria-label', v.paused ? 'Play the clip' : 'Pause the clip'); };
    b.addEventListener('click', () => { v.held = !v.paused; if (v.held) v.pause(); else { load(v); play(v); } });
    v.addEventListener('play', show);
    v.addEventListener('pause', show);
    show();
    if (v.classList.contains('src')) $('.wipe').append(b); else if (!v.closest('.film9')) v.after(b);
    near.observe(v);
    seen.observe(v.classList.contains('src') ? v.parentElement && v : v);
  }
  const follow = (v, draw) => {                          // call draw on every shown frame while the clip plays
    let on = false;
    const tick = () => { draw(); if (!v.paused && !v.ended) requestAnimationFrame(tick); else on = false; };
    const start = () => { if (!on) { on = true; requestAnimationFrame(tick); } };
    v.addEventListener('play', start);
    v.addEventListener('seeked', draw);
    v.addEventListener('loadeddata', draw);
  };

  /* ---- the run: stage, points and speed at each frame of the clip (30 frames per second) */
  {
    const v = $('#run video');
    const START = [0, 115, 120, 137, 176, 218, 339];
    const POINTS = [[0, 0], [20, 5], [167, 15], [207, 20], [213, 25], [217, 30], [337, 40], [339, 50]];
    const SPEED = [[0, 12], [180, 8]];
    const buttons = $$('#run-stages button');
    const names = buttons.map(b => b.textContent.trim());
    const set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
    const draw = () => {
      const k = Math.floor(v.currentTime * 30 + .01);
      const s = Math.max(0, START.slice(0, 6).filter(x => k >= x).length - 1);
      buttons.forEach((b, i) => {
        b.firstElementChild.style.setProperty('--p', Math.min(1, Math.max(0, (k - START[i] + 1) / (START[i + 1] - START[i]))).toFixed(3));
        if (i === s && k < 339) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      set($('#run-points'), String(at(POINTS, k)));
      set($('#run-now'), k >= 339 ? 'Fully dressed' : names[s]);
      set($('#run-speed'), `${at(SPEED, k)}× speed`);
    };
    buttons.forEach((b, i) => b.addEventListener('click', () => { load(v); v.currentTime = START[i] / 30 + .01; v.held = false; play(v); draw(); }));
    follow(v, draw);
    if (calm) v.poster = 'assets/img/hero-dressed.jpg';
  }

  /* ---- three layouts: the official clock and points */
  {
    const box = $('#layouts'), v = $('video', box), cells = $$('.clocks div', box);
    const RUNS = [
      { end: 71.65, points: [[0, 5], [36, 15], [53, 20], [57, 25], [58, 30], [99, 40], [100, 50]] },
      { end: 67.88, points: [[0, 5], [36, 15], [52, 20], [53, 25], [55, 30], [95, 50]] },
      { end: 171.37, points: [[0, 5], [37, 15], [90, 20], [91, 25], [92, 30], [166, 40], [167, 50]], again: 118 }];
    const clock = k => k <= 108 ? 11.22 + (k - 24) * .8 : 78.42 + (k - 108) * 1.6;      // 24x, then 48x
    const draw = () => {
      const k = Math.floor(v.currentTime * 30 + .01);
      RUNS.forEach((r, i) => {
        const p = at(r.points, k), t = Math.max(0, Math.min(r.end, clock(k)));
        cells[i].classList.toggle('done', p === 50);
        cells[i].children[0].textContent = `${Math.round(p === 50 ? r.end : t)} s`;
        cells[i].children[1].textContent = p === 50 ? 'fully dressed' : r.again && k >= r.again ? 'tries again' : `${p} / 50 points`;
      });
      $('#lay-speed').textContent = `${k < 108 ? 24 : 48}× speed`;
    };
    follow(v, draw);
    cells.forEach(c => c.classList.add('done'));
  }

  /* ---- what it sees: camera image and pixel classes of the same clip, divided at the slider */
  {
    const v = $('#cams video'), slider = $('#wipe'), cv = $$('#cams canvas').map(c => c.getContext('2d'));
    const img = new Image();
    let touched = calm, t0 = 0, visible = false, raf = 0;
    const draw = () => {
      const s = v.readyState >= 2 ? v : img.complete && img.naturalWidth ? img : null;
      if (!s) return;
      const x = Math.round(320 * slider.value / 100);
      cv.forEach((c, i) => {
        c.drawImage(s, 320 * i, 0, 320, 320, 0, 0, 320, 320);
        if (x > 0) c.drawImage(s, 320 * i, 320, x, 320, 0, 0, x, 320);
        if (x > 0 && x < 320) { c.fillStyle = '#fff'; c.fillRect(x - 1, 0, 2, 320); }
      });
    };
    const tick = t => {
      if (!visible) { raf = 0; return; }
      if (!touched) { t0 = t0 || t; slider.value = 50 - 50 * Math.cos((t - t0) / 1900); }
      draw();
      raf = requestAnimationFrame(tick);
    };
    slider.addEventListener('input', () => { touched = true; draw(); });
    slider.addEventListener('pointerdown', () => { touched = true; });
    img.onload = draw;
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if (visible && !img.src) img.src = 'assets/img/cameras.jpg';
      if (visible && !v.held) { load(v); play(v); } else if (!visible) v.pause();
      if (visible && !raf) raf = requestAnimationFrame(tick);
    }).observe($('#cams'));
    seen.unobserve(v);
  }

  /* ---- the loop: a closed track round the four steps; the dot rests at each step and returns */
  {
    const box = $('#track-box'), svg = $('svg', box), line = $('.t-line', svg), dot = $('.t-dot', svg), stops = $('.t-stops', svg);
    const steps = $$('.steps li', box), NS = 'http://www.w3.org/2000/svg';
    const marks = steps.map((_, i) => {
      const g = document.createElementNS(NS, 'g'), c = document.createElementNS(NS, 'circle'), t = document.createElementNS(NS, 'text');
      t.textContent = i + 1;
      g.append(c, t);
      stops.append(g);
      return { g, c, t };
    });
    let total = 0, where = [], plan = [], lap = 1;
    const layout = () => {
      const w = box.clientWidth, h = box.clientHeight, slim = innerWidth <= 760, rows = innerWidth <= 1180;
      const e = slim ? 6 : 10, r = slim ? 26 : 54, x1 = w - e, y1 = h - e, b = box.getBoundingClientRect();
      // along the top first where the steps stand side by side, down the left side first where they are stacked
      line.setAttribute('d', rows
        ? `M${e} ${e + r}V${y1 - r}A${r} ${r} 0 0 0 ${e + r} ${y1}H${x1 - r}A${r} ${r} 0 0 0 ${x1} ${y1 - r}V${e + r}A${r} ${r} 0 0 0 ${x1 - r} ${e}H${e + r}A${r} ${r} 0 0 0 ${e} ${e + r}Z`
        : `M${e + r} ${e}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${e + r}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}H${e + r}A${r} ${r} 0 0 1 ${e} ${y1 - r}V${e + r}A${r} ${r} 0 0 1 ${e + r} ${e}Z`);
      total = line.getTotalLength();
      const R = slim ? 14 : 19;
      const spots = steps.map((s, i) => {
        const q = s.getBoundingClientRect(), y = q.top - b.top, x = q.left - b.left;
        return rows ? [e, y + 14] : [x + R, e];
      });
      marks.forEach((m, i) => {
        m.c.setAttribute('r', R);
        for (const [el, a, c] of [[m.c, 'cx', 'cy'], [m.t, 'x', 'y']]) { el.setAttribute(a, spots[i][0]); el.setAttribute(c, spots[i][1]); }
      });
      where = spots.map(([x, y]) => {                                 // length along the track of each stop
        let best = 0, d = 1e9;
        for (let s = 0; s <= total; s += 4) { const p = line.getPointAtLength(s), q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < d) { d = q; best = s; } }
        return best;
      });
      plan = [];
      let t = 0;
      where.forEach((s, i) => {
        const n = i < 3 ? where[i + 1] : where[0], go = ((n - s) % total + total) % total;
        plan.push({ t, s, i, rest: 1.5, go, dur: .5 + go / 520 });
        t += 1.5 + .5 + go / 520;
      });
      lap = t;
    };
    const put = t => {
      t %= lap;
      const p = plan.filter(q => t >= q.t).pop(), u = Math.min(1, Math.max(0, (t - p.t - p.rest) / p.dur));
      const q = line.getPointAtLength((p.s + p.go * u * u * (3 - 2 * u)) % total);
      dot.setAttribute('cx', q.x);
      dot.setAttribute('cy', q.y);
      dot.style.opacity = u > 0 ? 1 : 0;
      marks.forEach((m, i) => m.g.classList.toggle('on', i === p.i && t < p.t + p.rest + .12));
    };
    let on = false, raf = 0, t0 = 0;
    const tick = t => { if (!on) { raf = 0; return; } t0 = t0 || t; put((t - t0) / 1000); raf = requestAnimationFrame(tick); };
    new ResizeObserver(layout).observe(box);
    layout();
    document.fonts?.ready.then(layout);
    if (calm) dot.style.opacity = 0;
    else new IntersectionObserver(es => { on = es[0].isIntersecting; if (on && !raf) raf = requestAnimationFrame(tick); }).observe(box);
  }

  /* ---- video player */
  {
    const d = $('#film'), v = $('video', d);
    if (d.showModal) {
      for (const a of $$('[data-film]')) a.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (!v.src) v.src = 'assets/video/looprua.mp4';
        d.showModal();
        play(v);
      });
      d.addEventListener('close', () => v.pause());
      d.addEventListener('click', e => { if (e.target === d) d.close(); });
      $('#film-close').addEventListener('click', () => d.close());
    }
  }

  /* ---- copy the BibTeX entry; mark the current section in the bar */
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget, pre = $('#bibtex');
    try { await navigator.clipboard.writeText(pre.textContent); b.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren(pre); b.textContent = 'Selected'; }
    setTimeout(() => { b.textContent = 'Copy'; }, 1800);
  });
  {
    const links = $$('.bar-mid a'), secs = links.map(a => $(a.getAttribute('href')));
    const mark = () => {
      const y = innerHeight * .4;
      let k = -1;
      secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= y) k = i; });
      links.forEach((a, i) => { if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }
})();
