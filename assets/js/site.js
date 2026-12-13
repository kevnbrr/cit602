{
  const root = document.documentElement;
  root.classList.add('js');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const io = (els, opts, fn) => {
    if (!('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { fn(en.target); o.unobserve(en.target); } }), opts);
    els.forEach((el) => o.observe(el));
  };

  // Reading gauge: how far through the page you are, and which section you are in
  const gauge = document.querySelector('.gauge');
  const readTag = document.createElement('b');
  if (gauge) gauge.appendChild(readTag);
  const heads = [...document.querySelectorAll('main h2')];
  const update = () => {
    const h = root.scrollHeight - innerHeight;
    root.classList.toggle('long', h > innerHeight * 1.2);
    const p = h > 0 ? Math.min(1, scrollY / h) : 0;
    root.style.setProperty('--read', p.toFixed(3));
    let current = 'Top';
    for (const el of heads) if (el.getBoundingClientRect().top < innerHeight * 0.4) current = el.textContent.trim();
    readTag.textContent = Math.round(p * 100) + '% · ' + current;
  };
  let ticking = false;
  let quiet = null;
  addEventListener('scroll', () => {
    root.classList.add('scrolling');
    clearTimeout(quiet);
    quiet = setTimeout(() => root.classList.remove('scrolling'), 900);
    if (!ticking) { ticking = true; requestAnimationFrame(() => { update(); ticking = false; }); }
  }, { passive: true });
  addEventListener('resize', update);
  update();

  // Page title decodes once, left to right (monospaced, so nothing shifts)
  if (!still) {
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>=+*_';
    document.querySelectorAll('h1[data-decode] span[aria-hidden]').forEach((el, line) => {
      const final = el.textContent;
      const start = performance.now() + line * 160;
      let lastTick = -1;
      const frame = (now) => {
        const t = now - start;
        const tickNow = Math.floor(t / 55);
        if (tickNow !== lastTick) {
          lastTick = tickNow;
          let out = '';
          let done = true;
          for (let i = 0; i < final.length; i++) {
            const c = final[i];
            if (c === ' ' || c === '-' || t >= 140 + i * 45) out += c;
            else { done = false; out += glyphs[(Math.random() * glyphs.length) | 0]; }
          }
          el.textContent = out;
          if (done) return;
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  // Hero model: Pause stops every moving part; reduced motion jumps straight to the drained state
  const model = document.getElementById('model');
  const toggle = document.getElementById('model-toggle');
  if (model && still) { try { model.setCurrentTime(10); model.pauseAnimations(); } catch (e) {} }
  if (toggle) {
    toggle.addEventListener('click', () => {
      const paused = root.classList.toggle('still');
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.textContent = paused ? 'Play' : 'Pause';
      try { paused ? model.pauseAnimations() : model.unpauseAnimations(); } catch (e) {}
    });
  }

  // Sluice-gate menu: an orange gate slides under the item you point at or tab to
  const menu = document.querySelector('.menu');
  if (menu) {
    const gate = document.createElement('span');
    gate.className = 'gate';
    gate.setAttribute('aria-hidden', 'true');
    menu.prepend(gate);
    const move = (a) => {
      const hidden = gate.style.opacity !== '1';
      if (hidden) gate.style.transition = 'opacity .2s';
      gate.style.width = a.offsetWidth + 'px';
      gate.style.height = a.offsetHeight + 'px';
      gate.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`;
      if (hidden) { void gate.offsetWidth; gate.style.transition = ''; }
      gate.style.opacity = a.hasAttribute('aria-current') ? '0' : '1';
    };
    const hide = () => { gate.style.opacity = '0'; };
    menu.addEventListener('pointerover', (e) => { const a = e.target.closest('a'); if (a) move(a); });
    menu.addEventListener('focusin', (e) => { const a = e.target.closest('a'); if (a) move(a); });
    menu.addEventListener('pointerleave', hide);
    menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget)) hide(); });
  }

  // Glass catches the light: highlight follows the cursor, one sweep as each panel arrives
  if (fine) {
    let raf = 0;
    let last = null;
    addEventListener('pointermove', (e) => {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const pane = last.target.closest && last.target.closest('.pane');
        if (!pane) return;
        const r = pane.getBoundingClientRect();
        pane.style.setProperty('--mx', (last.clientX - r.left) + 'px');
        pane.style.setProperty('--my', (last.clientY - r.top) + 'px');
      });
    }, { passive: true });
    if (!still) io(document.querySelectorAll('.pane'), { threshold: 0.2 }, (el) => el.classList.add('lit'));
  }

  // Footer staff gauge fills to the last-updated mark
  const level = document.querySelector('.level');
  if (level && !still && 'IntersectionObserver' in window) {
    root.classList.add('arm');
    io([level], { threshold: 0.6 }, (el) => el.classList.add('seen'));
  }

  // Loupe: read dense artifact previews without opening the file
  if (fine) {
    document.querySelectorAll('.case img').forEach((img) => {
      const fig = img.closest('.case');
      const lens = document.createElement('div');
      lens.className = 'loupe';
      lens.setAttribute('aria-hidden', 'true');
      fig.appendChild(lens);
      img.classList.add('zoomable');
      const Z = 2.6, R = 95, C = 92;
      img.addEventListener('pointermove', (e) => {
        const nw = img.naturalWidth, nh = img.naturalHeight;
        if (!nw) return;
        const r = img.getBoundingClientRect(), f = fig.getBoundingClientRect();
        const cover = img.classList.contains('top');
        const s = cover ? Math.max(r.width / nw, r.height / nh) : Math.min(r.width / nw, r.height / nh);
        const ox = (r.width - nw * s) / 2, oy = cover ? 0 : (r.height - nh * s) / 2;
        const cx = (e.clientX - r.left - ox) / s, cy = (e.clientY - r.top - oy) / s;
        if (cx < 0 || cy < 0 || cx > nw || cy > nh) { lens.classList.remove('on'); return; }
        lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
        lens.style.backgroundSize = `${nw * s * Z}px ${nh * s * Z}px`;
        lens.style.backgroundPosition = `${C - cx * s * Z}px ${C - cy * s * Z}px`;
        lens.style.transform = `translate(${e.clientX - f.left - R}px,${e.clientY - f.top - R}px)`;
        lens.classList.add('on');
      });
      img.addEventListener('pointerleave', () => lens.classList.remove('on'));
    });
  }

  // Program runner: step through an outline, print what each line does (Scratch project and quiz logic)
  document.querySelectorAll('.ide').forEach((ide) => {
    const lines = [...ide.querySelectorAll('.prog li')];
    const out = ide.querySelector('.console');
    const run = ide.querySelector('.run');
    let steps = [];
    try { steps = JSON.parse(ide.dataset.steps || '[]'); } catch (e) { steps = []; }
    let timer = null;
    const print = (text, cls) => {
      const p = document.createElement('p');
      p.textContent = text;
      if (cls) p.className = cls;
      out.appendChild(p);
      out.scrollTop = out.scrollHeight;
    };
    const clear = () => lines.forEach((l) => l.classList.remove('pc'));
    const go = () => {
      clearTimeout(timer);
      out.textContent = '';
      clear();
      if (still) { steps.forEach((s) => print(s[1])); print('done', 'dim'); return; }
      run.disabled = true;
      let i = 0;
      const step = () => {
        clear();
        if (i >= steps.length) {
          print('done', 'dim');
          run.disabled = false;
          run.firstChild.textContent = 'Run again ';
          return;
        }
        const [line, text] = steps[i++];
        if (lines[line]) lines[line].classList.add('pc');
        print(text);
        timer = setTimeout(step, 650);
      };
      step();
    };
    run.addEventListener('click', go);
    io([ide], { threshold: 0.6 }, go);
  });

  // Survey chart: bars grow from zero when the chart comes into view
  const charts = document.querySelectorAll('.chart');
  if (charts.length && !still && 'IntersectionObserver' in window) {
    root.classList.add('arm');
    io(charts, { threshold: 0.5 }, (el) => el.classList.add('seen'));
  }

  // Filmstrip: light each scene in order once, like a playhead
  document.querySelectorAll('.film').forEach((film) => {
    const scenes = [...film.querySelectorAll('li')];
    io([film], { threshold: 0.6 }, () => {
      if (still) return;
      scenes.forEach((li, k) => {
        setTimeout(() => { scenes.forEach((x) => x.classList.remove('on')); li.classList.add('on'); }, 300 + k * 700);
      });
      setTimeout(() => scenes.forEach((x) => x.classList.remove('on')), 300 + scenes.length * 700 + 600);
    });
  });

  // Document viewer: open PDFs and images as pages inside the site
  const viewer = document.getElementById('viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    const vTitle = viewer.querySelector('#viewer-title');
    const vCount = viewer.querySelector('.vcount');
    const vBody = viewer.querySelector('.vbody');
    const vZoom = viewer.querySelector('.vzoom');
    const vOrig = viewer.querySelector('.vorig');
    let framed = false;
    try { framed = window.self !== window.top; } catch (e) { framed = true; }
    let opener = null;
    const close = () => { if (viewer.close) viewer.close(); else viewer.removeAttribute('open'); };
    viewer.addEventListener('close', () => { root.classList.remove('viewing'); if (opener) opener.focus(); });
    viewer.querySelector('.vclose').addEventListener('click', close);
    viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
    vZoom.addEventListener('click', () => {
      const on = vBody.classList.toggle('zoom');
      vZoom.setAttribute('aria-pressed', String(on));
      vZoom.textContent = on ? 'Fit to width' : 'Zoom in';
    });
    document.querySelectorAll('[data-viewer]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        opener = link;
        const pages = (link.dataset.pages || '').split(',').filter(Boolean);
        const title = link.dataset.title || link.textContent;
        vTitle.textContent = title;
        vCount.textContent = pages.length + (pages.length === 1 ? ' page' : ' pages');
        vBody.textContent = '';
        vBody.classList.remove('zoom');
        vZoom.setAttribute('aria-pressed', 'false');
        vZoom.textContent = 'Zoom in';
        pages.forEach((src, k) => {
          const img = document.createElement('img');
          img.src = src;
          img.alt = `${title}, page ${k + 1} of ${pages.length}`;
          img.decoding = 'async';
          vBody.appendChild(img);
        });
        vOrig.href = link.getAttribute('href');
        vOrig.hidden = framed;
        root.classList.add('viewing');
        try { viewer.showModal(); } catch (err) { viewer.setAttribute('open', ''); }
        vBody.scrollTop = 0;
        vBody.focus();
      });
    });
  }

  // Design notes: hidden from visitors, shown when the address ends in #design-notes
  const notes = document.getElementById('notes-toggle');
  if (notes) {
    const setNotes = (on) => { root.classList.toggle('notes', on); notes.setAttribute('aria-pressed', String(on)); };
    if (location.hash === '#design-notes') { notes.hidden = false; setNotes(true); }
    addEventListener('hashchange', () => { if (location.hash === '#design-notes') { notes.hidden = false; setNotes(true); } });
    notes.addEventListener('click', () => setNotes(!root.classList.contains('notes')));
  }
}
