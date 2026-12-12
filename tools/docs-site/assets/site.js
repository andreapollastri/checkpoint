// Checkpoint docs — small, dependency-free behaviour. Everything reads without it.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  const sleepFor = (ms, alive) => new Promise((res, rej) => setTimeout(() => (alive() ? res() : rej('stop')), ms));
  const onScreen = (el, cb, threshold = 0.35) => {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(([en]) => cb(en.isIntersecting), { threshold }).observe(el);
  };

  // ---- theme
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    store.set('checkpoint-docs-theme', next);
  }));

  // ---- header border once the page scrolls
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---- copy buttons
  const copyText = (text, b) => {
    const done = () => { b.classList.add('done'); const l = b.getAttribute('aria-label'); b.setAttribute('aria-label', 'Copied'); setTimeout(() => { b.classList.remove('done'); b.setAttribute('aria-label', l); }, 1600); };
    if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(text).then(done, done);
    else {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove(); done();
    }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const src = b.dataset.copy ? document.getElementById(b.dataset.copy) : b.closest('.code, .install')?.querySelector('code');
    copyText((src?.innerText || '').replace(/\n$/, ''), b);
  });

  // ---- reveal and the marker
  const targets = document.querySelectorAll('.reveal, .mark.draw');
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      io.unobserve(en.target);
    }), { rootMargin: '0px 0px -12% 0px' });
    targets.forEach(t => io.observe(t));
  } else {
    targets.forEach(t => t.classList.add('in'));
  }

  // ---- videos: paused for reduced motion, a pause button for everyone, playing only while on screen
  document.querySelectorAll('[data-video]').forEach(wrap => {
    const v = wrap.querySelector('video'), btn = wrap.querySelector('.video-toggle');
    if (!v || !btn) return;
    const sync = () => { btn.classList.toggle('paused', v.paused); btn.setAttribute('aria-label', v.paused ? 'Play the video' : 'Pause the video'); btn.querySelector('.label').textContent = v.paused ? 'Play' : 'Pause'; };
    let userPaused = reduced;
    if (reduced) { v.removeAttribute('autoplay'); v.pause(); }
    btn.addEventListener('click', () => { userPaused = !v.paused; v.paused ? v.play() : v.pause(); });
    v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
    onScreen(v, on => { if (on && !userPaused) v.play().catch(() => {}); else if (!on && !v.paused) v.pause(); }, 0.25);
  });

  // ---- the clips: the real screens, a camera, a cursor and a caption
  document.querySelectorAll('[data-clips]').forEach(el => {
    let data;
    try { data = JSON.parse(el.querySelector('.clips-data').textContent); } catch { return; }
    const { clips, order, imgs } = data;
    const single = order.length === 1;
    const player = el.querySelector('.clips-player');
    const stage = el.querySelector('.clips-stage');
    const layers = [...el.querySelectorAll('.clips-img')];
    const cursor = el.querySelector('.clips-cursor');
    const cap = el.querySelector('[data-clips-cap]'), title = el.querySelector('[data-clips-title]'), url = el.querySelector('[data-clips-url]');
    const stepsEl = el.querySelector('[data-clips-steps]');
    const tabs = [...el.querySelectorAll('[data-clip]')];
    let front = 0, name = order[0], idx = 0, timer = null, clickTimer = null, visible = false, userPaused = reduced, current = null;
    el.classList.add('ready');
    layers.forEach(l => l.classList.remove('on'));

    const loaded = new Set();
    const preload = n => clips[n].shots.forEach(s => { if (!loaded.has(s.img)) { loaded.add(s.img); const i = new Image(); i.decoding = 'async'; i.src = imgs[s.img].src; } });

    const geom = shot => {
      const W = stage.clientWidth, H = stage.clientHeight;
      const [s, fx, fy] = shot.cam;
      const iw = W * s, ih = iw * imgs[shot.img].ar;
      let tx = W / 2 - fx * iw, ty = H / 2 - fy * ih;
      tx = Math.min(0, Math.max(W - iw, tx));
      ty = Math.min(0, Math.max(Math.min(0, H - ih), ty));
      return { s, tx, ty, iw, ih };
    };
    const place = (node, transform, instant) => {
      if (instant) node.style.transition = 'none';
      node.style.transform = transform;
      if (instant) { void node.offsetWidth; node.style.transition = ''; }
    };
    const render = (shot, instant) => {
      const g = geom(shot);
      const src = imgs[shot.img].src;
      const t = `translate(${g.tx}px,${g.ty}px) scale(${g.s})`;
      let img = layers[front];
      if (img.getAttribute('src') !== src || !img.classList.contains('on')) {
        const back = img.classList.contains('on') ? layers[1 - front] : img;
        place(back, t, true);
        back.src = src;
        back.classList.add('on');
        if (back !== img) img.classList.remove('on');
        front = layers.indexOf(back);
      } else place(img, t, instant);
      if (shot.cur) {
        cursor.style.opacity = '1';
        place(cursor, `translate(${g.tx + shot.cur[0] * g.iw}px,${g.ty + shot.cur[1] * g.ih}px)`, instant);
      } else cursor.style.opacity = '0';
      cap.textContent = shot.cap;
      if (url) url.textContent = imgs[shot.img].url;
      current = shot;
    };
    const buildSteps = () => {
      stepsEl.innerHTML = clips[name].shots.map((s, i) => `<button type="button" aria-label="Screen ${i + 1} of ${clips[name].shots.length}"><i></i></button>`).join('');
      [...stepsEl.children].forEach((b, i) => b.addEventListener('click', e => { e.stopPropagation(); go(name, i, true); }));
    };
    const markSteps = (running) => {
      const bars = [...stepsEl.children];
      bars.forEach((b, i) => {
        const bar = b.querySelector('i');
        b.classList.toggle('done', i < idx);
        bar.style.transition = 'none'; bar.style.width = '0';
        if (i === idx && running) { void bar.offsetWidth; bar.style.transition = `width ${clips[name].shots[i].ms}ms linear`; bar.style.width = '100%'; }
        else if (i === idx && !running) bar.style.width = '0';
      });
      tabs.forEach(t => {
        const on = t.dataset.clip === name;
        t.setAttribute('aria-selected', String(on));
        const p = t.querySelector('.clips-prog');
        p.style.transition = 'none';
        const n = clips[t.dataset.clip].shots.length;
        p.style.width = on ? `${(idx / n) * 100}%` : '0';
        if (on && running) { void p.offsetWidth; p.style.transition = `width ${clips[name].shots[idx].ms}ms linear`; p.style.width = `${((idx + 1) / n) * 100}%`; }
      });
    };
    const stop = () => { clearTimeout(timer); clearTimeout(clickTimer); timer = clickTimer = null; };
    const playing = () => visible && !userPaused;
    const go = (n, i, instant) => {
      stop();
      if (n !== name || !stepsEl.children.length) { name = n; buildSteps(); preload(n); title.textContent = clips[n].title; }
      idx = i;
      const shot = clips[name].shots[idx];
      render(shot, instant);
      markSteps(playing());
      if (!playing()) return;
      if (shot.click) clickTimer = setTimeout(() => { cursor.classList.remove('click'); void cursor.offsetWidth; cursor.classList.add('click'); }, 950);
      timer = setTimeout(() => {
        if (idx + 1 < clips[name].shots.length) go(name, idx + 1);
        else {
          const next = single ? name : order[(order.indexOf(name) + 1) % order.length];
          timer = setTimeout(() => go(next, 0, next !== name), single ? 1400 : 500);
        }
      }, shot.ms);
    };
    const setPaused = p => {
      userPaused = p;
      el.classList.toggle('paused', p);
      el.querySelectorAll('[data-clips-pp]').forEach(b => b.setAttribute('aria-label', p ? 'Play' : 'Pause'));
      if (p) { stop(); markSteps(false); } else go(name, idx, false);
    };
    el.querySelectorAll('[data-clips-pp]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); setPaused(!userPaused); }));
    stage.addEventListener('click', () => setPaused(!userPaused));
    el.querySelector('[data-clips-prev]').addEventListener('click', () => {
      if (idx > 0) go(name, idx - 1, true);
      else { const p = order[(order.indexOf(name) - 1 + order.length) % order.length]; go(p, clips[p].shots.length - 1, true); }
    });
    el.querySelector('[data-clips-next]').addEventListener('click', () => {
      if (idx + 1 < clips[name].shots.length) go(name, idx + 1, true);
      else { const n = order[(order.indexOf(name) + 1) % order.length]; go(n, 0, true); }
    });
    el.querySelector('[data-clips-full]').addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else (player.requestFullscreen || player.webkitRequestFullscreen)?.call(player);
    });
    document.addEventListener('fullscreenchange', () => setTimeout(() => current && render(current, true), 60));
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { if (userPaused) { userPaused = false; el.classList.remove('paused'); } go(t.dataset.clip, 0, true); });
      t.addEventListener('keydown', e => {
        const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click();
      });
    });
    player.addEventListener('keydown', e => {
      if (e.key === ' ' && e.target === player) { e.preventDefault(); setPaused(!userPaused); }
    });
    addEventListener('resize', () => current && render(current, true));
    if (userPaused) el.classList.add('paused');
    buildSteps(); preload(name);
    render(clips[name].shots[0], true);
    markSteps(false);
    document.querySelectorAll(`[data-play-clips="${el.id}"]`).forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      setPaused(false);
    }));
    onScreen(el, on => {
      visible = on;
      if (on && !userPaused && !timer) go(name, idx, false);
      else if (!on) { stop(); markSteps(false); }
    });
  });

  // ---- the terminal player
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const out = o => typeof o === 'string' ? esc(o) : o.map(seg => typeof seg === 'string' ? esc(seg) : (seg[1] ? `<span class="${seg[1].split(' ').map(c => 't-' + c).join(' ')}">${esc(seg[0])}</span>` : esc(seg[0]))).join('');
  const Term = el => {
    const body = el.querySelector('.term-body');
    const titleEl = el.querySelector('[data-term-title]');
    let script = []; try { script = JSON.parse(el.querySelector('.term-script').textContent); } catch {}
    const prompt = () => el.dataset.prompt || '~$';
    let token = 0, running = false;
    const promptHTML = p => `<span class="term-prompt">${esc(p)}</span> `;
    const line = html => { const s = document.createElement('span'); s.className = 'term-line'; s.innerHTML = html; body.appendChild(s); body.scrollTop = body.scrollHeight; return s; };
    const renderAll = () => {
      body.innerHTML = '';
      script.forEach(s => {
        if (s.clear) { body.innerHTML = ''; return; }
        if (s.c) line(promptHTML(s.p || prompt()) + `<span class="term-cmd">${esc(s.c)}</span>`);
        if (s.ask) line(`${out(s.ask)} <span class="term-cmd">${esc(s.a || '')}</span>`);
        if (s.o !== undefined) line(out(s.o));
        if (s.bar) line(`<span class="t-dim">${esc(s.bar)}</span><span class="term-progress" style="--p:1"></span> <span class="t-ok">done</span>`);
      });
      if (!script.some(s => s.noprompt)) line(promptHTML(prompt()) + '<span class="term-caret"></span>');
      body.scrollTop = body.scrollHeight;
      running = false; el.dataset.state = 'done';
    };
    const type = async (node, text, tk, fast) => {
      const alive = () => tk === token;
      for (const ch of text) { node.textContent += ch; await sleepFor(fast ? 12 : 30 + Math.random() * 45, alive); }
    };
    const play = async () => {
      const tk = ++token, alive = () => tk === token;
      running = true; el.dataset.state = 'playing'; body.innerHTML = '';
      try {
        await sleepFor(350, alive);
        for (const s of script) {
          if (s.clear) { body.innerHTML = ''; continue; }
          if (s.wait) await sleepFor(s.wait, alive);
          if (s.c) {
            const ln = line(promptHTML(s.p || prompt()) + '<span class="term-cmd"></span><span class="term-caret"></span>');
            await sleepFor(380, alive);
            await type(ln.querySelector('.term-cmd'), s.c, tk, s.c.length > 60);
            await sleepFor(320, alive);
            ln.querySelector('.term-caret')?.remove();
          }
          if (s.ask) {
            await sleepFor(s.d ?? 260, alive);
            const ln = line(`${out(s.ask)} <span class="term-cmd"></span><span class="term-caret"></span>`);
            await sleepFor(700, alive);
            await type(ln.querySelector('.term-cmd'), s.a || '', tk, false);
            await sleepFor(300, alive);
            ln.querySelector('.term-caret')?.remove();
          }
          if (s.o !== undefined) { await sleepFor(s.d ?? 70, alive); line(out(s.o)); }
          if (s.bar) {
            const bl = line(`<span class="t-dim">${esc(s.bar)}</span><span class="term-progress"></span> <span class="t-dim pct">0%</span>`);
            const bar = bl.querySelector('.term-progress'), pct = bl.querySelector('.pct');
            const total = s.ms || 1400, n = 24;
            for (let j = 1; j <= n; j++) { await sleepFor(total / n, alive); bar.style.setProperty('--p', (j / n).toFixed(3)); pct.textContent = Math.round(j / n * 100) + '%'; }
            pct.className = 't-ok'; pct.textContent = 'done';
          }
        }
        if (!script.some(s => s.noprompt)) line(promptHTML(prompt()) + '<span class="term-caret"></span>');
        running = false; el.dataset.state = 'done';
        el.dispatchEvent(new CustomEvent('term:done'));
      } catch { /* superseded */ }
    };
    const api = {
      play: () => (reduced ? renderAll() : play()),
      finish: () => { token++; renderAll(); },
      load: (next, title) => { token++; script = next; if (title && titleEl) titleEl.textContent = title; },
      get running() { return running; },
    };
    body.addEventListener('click', () => { if (running) api.finish(); });
    el.querySelector('[data-term-replay]')?.addEventListener('click', () => api.play());
    el.querySelector('[data-term-copy]')?.addEventListener('click', e => {
      const b = e.currentTarget;
      copyText(b.dataset.text || script.filter(s => s.c && !s.nocopy).map(s => s.c).join('\n'), b);
    });
    el._term = api;
    return api;
  };
  document.querySelectorAll('[data-term]').forEach(el => {
    const t = Term(el);
    if (el.closest('[data-qs]')) return;
    if (reduced) { t.finish(); return; }
    let started = false;
    onScreen(el, on => { if (on && !started) { started = true; t.play(); } });
  });

  // ---- the quickstart: pick a step, watch it run; the steps follow one another until someone picks one
  document.querySelectorAll('[data-qs]').forEach(qs => {
    let steps = []; try { steps = JSON.parse(qs.querySelector('.qs-data').textContent); } catch { return; }
    const termEl = qs.querySelector('[data-term]'), t = termEl._term;
    const buttons = [...qs.querySelectorAll('[data-step]')];
    let at = 0, manual = false, started = false, timer = null;
    const select = (i, byUser) => {
      clearTimeout(timer);
      at = i; manual = manual || byUser;
      buttons.forEach((b, j) => { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; });
      t.load(steps[i].script, steps[i].title);
      t.play();
    };
    termEl.addEventListener('term:done', () => {
      if (manual || at + 1 >= steps.length) return;
      timer = setTimeout(() => select(at + 1, false), 2600);
    });
    buttons.forEach((b, i) => {
      b.addEventListener('click', () => select(i, true));
      b.addEventListener('keydown', e => {
        const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return;
        e.preventDefault(); const n = (i + d + buttons.length) % buttons.length; buttons[n].focus(); select(n, true);
      });
    });
    if (reduced) { t.load(steps[0].script, steps[0].title); t.finish(); return; }
    onScreen(qs, on => { if (on && !started) { started = true; select(0, false); } }, 0.3);
  });

  // ---- a conversation that plays itself when it scrolls in
  document.querySelectorAll('.chat-replay[data-replay]').forEach(chat => {
    const msgs = [...chat.querySelectorAll('.msg')];
    const typing = Object.assign(document.createElement('div'), { className: 'typing', innerHTML: '<i></i><i></i><i></i>' });
    typing.setAttribute('aria-hidden', 'true');
    const again = Object.assign(document.createElement('button'), { type: 'button', className: 'replay', innerHTML: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>Play it again' });
    again.hidden = true;
    chat.append(typing, again);
    let token = 0;
    const run = async () => {
      const tk = ++token, alive = () => tk === token;
      msgs.forEach(m => m.classList.remove('in')); again.hidden = true;
      try {
        for (const m of msgs) {
          const agent = m.classList.contains('agent');
          if (agent) { chat.insertBefore(typing, m); typing.classList.add('on'); await sleepFor(1100 + Math.min(1600, m.textContent.length * 9), alive); typing.classList.remove('on'); }
          else await sleepFor(700, alive);
          m.classList.add('in');
          await sleepFor(500, alive);
        }
        again.hidden = false;
      } catch {}
    };
    again.addEventListener('click', run);
    if (reduced) { msgs.forEach(m => m.classList.add('in')); return; }
    let started = false;
    onScreen(chat, on => { if (on && !started) { started = true; run(); } }, 0.3);
  });

  // ---- tabs
  document.querySelectorAll('[data-tabs]').forEach(tabs => {
    const buttons = [...tabs.querySelectorAll('[role="tab"]')];
    const select = b => {
      buttons.forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
    };
    buttons.forEach((b, i) => {
      b.addEventListener('click', () => select(b));
      b.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        const n = buttons[(i + d + buttons.length) % buttons.length]; select(n); n.focus();
      });
    });
  });

  // ---- lightbox
  const box = document.createElement('div');
  box.className = 'lightbox'; box.hidden = true; box.innerHTML = '<img alt="">';
  document.body.appendChild(box);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-zoom]');
    if (!a) return;
    e.preventDefault();
    const img = box.querySelector('img');
    img.src = a.href; img.alt = a.querySelector('img')?.alt || '';
    box.hidden = false;
  });
  box.addEventListener('click', () => { box.hidden = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });

  // ---- docs: mobile menu, the active heading
  const nav = document.querySelector('.docs-nav');
  document.querySelectorAll('[data-menu]').forEach(b => b.addEventListener('click', () => {
    if (!nav) { location.href = '/docs/'; return; }
    const open = nav.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
  }));
  const tocLinks = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (tocLinks.length) {
    const heads = tocLinks.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
    const spy = () => {
      let current = heads[0];
      for (const h of heads) if (h.getBoundingClientRect().top < 140) current = h;
      tocLinks.forEach(a => a.classList.toggle('active', a.hash === '#' + current.id));
    };
    addEventListener('scroll', spy, { passive: true }); spy();
  }

  // ---- search: ⌘K or / anywhere, over every section of the docs
  const dialog = document.querySelector('.search-dialog');
  if (dialog) {
    const input = dialog.querySelector('input'), list = dialog.querySelector('.search-results');
    let index = null, items = [], active = 0;
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const hl = (s, words) => { let o = esc(s); words.forEach(w => { if (w.length > 1) o = o.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>'); }); return o; };
    const open = () => {
      dialog.hidden = false; input.value = ''; input.focus(); render();
      if (!index) fetch('/search.json').then(r => r.json()).then(d => { index = d.map(x => ({ ...x, n: norm(`${x.t} ${x.h} ${x.x}`), nh: norm(`${x.t} ${x.h}`) })); render(); });
    };
    const close = () => { dialog.hidden = true; };
    const render = () => {
      const q = norm(input.value.trim()), words = q.split(/\s+/).filter(Boolean);
      if (!index) { list.innerHTML = '<div class="search-empty">Loading…</div>'; return; }
      if (!words.length) { items = index.filter(x => x.top).slice(0, 8); }
      else {
        items = index.filter(x => words.every(w => x.n.includes(w)))
          .map(x => ({ x, s: words.reduce((a, w) => a + (x.nh.includes(w) ? 10 : 1), 0) + (x.h ? 0 : 2) }))
          .sort((a, b) => b.s - a.s).slice(0, 12).map(r => r.x);
      }
      active = 0;
      list.innerHTML = items.length ? items.map((x, i) => `<a href="${x.u}" role="option" aria-selected="${i === 0}"><b>${hl(x.h || x.t, words)}</b><small>${esc(x.t)}</small><span>${hl(x.x.slice(0, 220), words)}</span></a>`).join('')
        : `<div class="search-empty">Nothing in the docs matches “${esc(input.value)}”.</div>`;
    };
    const move = d => {
      const links = [...list.querySelectorAll('a')];
      if (!links.length) return;
      active = (active + d + links.length) % links.length;
      links.forEach((a, i) => a.setAttribute('aria-selected', i === active));
      links[active].scrollIntoView({ block: 'nearest' });
    };
    input.addEventListener('input', render);
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      if (e.key === 'Enter') { const a = list.querySelectorAll('a')[active]; if (a) { location.href = a.href; close(); } }
    });
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
    document.querySelectorAll('[data-search]').forEach(b => b.addEventListener('click', open));
    addEventListener('keydown', e => {
      const typing = /input|textarea|select/i.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable;
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); dialog.hidden ? open() : close(); }
      if (e.key === 'Escape' && !dialog.hidden) close();
    });
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    document.querySelectorAll('[data-kbd]').forEach(k => { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });
  }

  // ---- the anchors of the old one-page site lead to their new page (legacy.js does it on load; this, on a later #)
  addEventListener('hashchange', () => {
    const to = location.pathname === '/' && (window.CHECKPOINT_LEGACY || {})[decodeURIComponent(location.hash.slice(1))];
    if (to) location.replace(to);
  });
})();

// ---------------------------------------------------------------- the family (footer)
// One product at a time on the stage. It moves on when the bar under the selected tab is full (a CSS animation, so
// hovering, keyboard focus, the pause button and a band out of view simply hold it); with reduced motion it waits.
// The arrows, the tabs (and their arrow keys, Home and End) and a swipe on the stage choose.
(function () {
  var band = document.querySelector('[data-family]');
  if (!band) return;

  var tabs = Array.prototype.slice.call(band.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (tab) { return document.getElementById(tab.getAttribute('aria-controls')); });
  var stage = band.querySelector('[data-family-stage]');
  var tablist = band.querySelector('[role="tablist"]');
  var play = band.querySelector('[data-family-play]');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var index = Math.max(0, tabs.findIndex(function (tab) { return tab.getAttribute('aria-selected') === 'true'; }));

  function select(next, options) {
    options = options || {};
    next = (next + tabs.length) % tabs.length;
    if (next === index && !options.force) return;
    var forward = options.dir ? options.dir > 0 : next > index;
    band.style.setProperty('--family-dir', forward ? '1' : '-1');

    var leaving = panels[index];
    if (next !== index && leaving) {
      leaving.classList.add('is-leaving');
      setTimeout(function () { leaving.classList.remove('is-leaving'); }, 650);
    }
    index = next;

    tabs.forEach(function (tab, n) {
      var on = n === index;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
      panels[n].classList.toggle('is-active', on);
      if (on) panels[n].removeAttribute('aria-hidden'); else panels[n].setAttribute('aria-hidden', 'true');
      var link = panels[n].querySelector('a');
      if (link) link.tabIndex = on ? 0 : -1;
    });

    band.style.setProperty('--fam-stage', tabs[index].getAttribute('data-color'));

    // Start the bar of the new tab from empty.
    var bar = tabs[index].querySelector('.family-progress');
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = '';

    if (options.focus) tabs[index].focus();
    if (tablist.scrollWidth > tablist.clientWidth) {
      var tab = tabs[index];
      tablist.scrollTo({ left: tab.offsetLeft - (tablist.clientWidth - tab.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function setPlaying(on) {
    band.classList.toggle('is-playing', on);
    play.setAttribute('aria-pressed', on ? 'false' : 'true');
    play.setAttribute('aria-label', on ? 'Pause' : 'Play');
    stage.setAttribute('aria-live', on ? 'off' : 'polite');
  }

  tabs.forEach(function (tab, n) {
    tab.addEventListener('click', function () { select(n); });
    tab.querySelector('.family-progress').addEventListener('animationend', function () {
      if (n === index && band.classList.contains('is-playing')) select(index + 1, { dir: 1 });
    });
  });

  tablist.addEventListener('keydown', function (event) {
    var moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    select(moves[event.key], { focus: true, dir: event.key === 'ArrowLeft' || event.key === 'Home' ? -1 : 1 });
  });

  band.querySelector('[data-family-prev]').addEventListener('click', function () { select(index - 1, { dir: -1 }); });
  band.querySelector('[data-family-next]').addEventListener('click', function () { select(index + 1, { dir: 1 }); });
  play.addEventListener('click', function () { setPlaying(!band.classList.contains('is-playing')); });

  // A swipe on the stage goes to the next or the previous product, and is not a click on its link.
  var startX = null, swiped = false;
  stage.addEventListener('pointerdown', function (event) { startX = event.clientX; swiped = false; });
  stage.addEventListener('pointerup', function (event) {
    if (startX === null) return;
    var dx = event.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 48) { swiped = true; select(index + (dx < 0 ? 1 : -1), { dir: dx < 0 ? 1 : -1 }); }
  });
  stage.addEventListener('click', function (event) { if (swiped) { event.preventDefault(); swiped = false; } }, true);

  // The bar only fills while the band is on screen.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      band.classList.toggle('is-offscreen', !entries[0].isIntersecting);
    }, { threshold: 0.25 }).observe(band);
  }

  setPlaying(!reduced);
  select(index, { force: true });
})();

// ---- videos (helpers.php video_*): play with sound on request, one at a time; cards play in a dialog; the playlist swaps its stage
(() => {
  const stopOthers = (keep) => document.querySelectorAll('video').forEach(v => { if (v !== keep && !v.paused) v.pause(); });
  const start = (el, v) => { el.classList.add('playing'); v.controls = true; v.muted = false; const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  document.querySelectorAll('[data-xv]').forEach(el => {
    const v = el.querySelector('video'), b = el.querySelector('.xv-play');
    if (!v || !b) return;
    b.addEventListener('click', () => start(el, v));
    v.addEventListener('play', () => { el.classList.add('playing'); v.controls = true; stopOthers(v); });
  });

  document.querySelectorAll('[data-xv-playlist]').forEach(pl => {
    const stage = pl.querySelector('.xv-stage'), v = stage.querySelector('video'), src = v.querySelector('source');
    pl.querySelectorAll('[data-xv-pick]').forEach(btn => btn.addEventListener('click', () => {
      pl.querySelectorAll('[data-xv-pick]').forEach(o => o.removeAttribute('aria-current'));
      btn.setAttribute('aria-current', 'true');
      v.pause(); v.poster = btn.dataset.poster; src.src = btn.dataset.src; v.load();
      v.setAttribute('aria-label', btn.dataset.title + ': ' + btn.dataset.summary);
      stage.querySelector('[data-xv-title]').textContent = btn.dataset.title;
      stage.querySelector('[data-xv-summary]').textContent = btn.dataset.summary;
      const m = stage.querySelector('.xv-meta'); if (m) m.textContent = btn.dataset.meta;
      start(stage, v);
      if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  });

  let dlg = null;
  const open = (btn) => {
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'xv-modal';
      dlg.innerHTML = '<video playsinline controls></video><div class="xv-modal-bar"><b></b><span></span><button type="button">Close</button></div>';
      document.body.appendChild(dlg);
      dlg.querySelector('button').addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => { const dv = dlg.querySelector('video'); dv.pause(); dv.removeAttribute('src'); dv.load(); });
    }
    const dv = dlg.querySelector('video');
    dv.poster = btn.dataset.poster; dv.src = btn.dataset.src;
    dv.setAttribute('aria-label', btn.dataset.title);
    dlg.querySelector('b').textContent = btn.dataset.title;
    dlg.querySelector('span').textContent = btn.dataset.meta;
    stopOthers(dv);
    dlg.showModal();
    const p = dv.play(); if (p && p.catch) p.catch(() => {});
  };
  document.querySelectorAll('[data-xv-open]').forEach(btn => btn.addEventListener('click', () => open(btn)));
})();
