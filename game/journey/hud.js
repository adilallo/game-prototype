(() => {
  const instruments = document.getElementById('instruments');
  const icons = {
    sound: 'M3 10v4h3l5 4V6l-5 4H3Zm12-1q3 3 0 6m3-9q6 6 0 12',
    mute: 'M3 10v4h3l5 4V6l-5 4H3Zm12 0 6 6m0-6-6 6',
    full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    eye: 'M2 12Q12-1 22 12 12 25 2 12Zm13.5 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
    exit: 'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5'
  };
  const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
  const control = (id, label, k) =>
    `<button id="${id}" aria-label="${label}" title="${label}">${icon(k)}</button>`;
  const logo = `<svg viewBox="0 0 56 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4">
    <path d="M28 2v44M2 24h52M8 24Q28-10 48 24 28 58 8 24ZM8 24Q28 4 48 24 28 44 8 24Z"/>
    <circle cx="28" cy="24" r="12"/><path d="M28 9Q29 23 39 24 29 25 28 39 27 25 17 24 27 23 28 9" fill="currentColor"/>
    <path d="m12 6 5 6m27-6-5 6M12 42l5-6m27 6-5-6"/></svg>`;
  instruments.innerHTML = `<div id="title">${logo}Harvest</div>
    <div id="console">${control('sound', 'Enable sound', 'mute')}${control('observe', 'Hide HUD (H)', 'eye')}${document.fullscreenEnabled ? control('screen', 'Full screen', 'full') : ''}</div>
    <div id="route"><span></span><i></i><i></i><i></i></div>`;
  const route = document.getElementById('route');
  const sound = document.getElementById('sound');
  const eye = document.getElementById('observe');
  const full = document.getElementById('screen');
  const label = (btn, value) => {
    btn.title = value;
    btn.setAttribute('aria-label', value);
  };
  function observe() {
    if (document.querySelector('dialog[open]') || (!view.look && document.body.classList.contains('offline'))) return;
    const off = document.body.classList.toggle('observing');
    document.getElementById('app').inert = off;
    label(eye, off ? 'Show HUD (H)' : 'Hide HUD (H)');
    view.look = off;
    window.dispatchEvent(new Event('look'));
  }
  eye.onclick = observe;
  document.getElementById('world').addEventListener('webglcontextlost', () => {
    if (view.look) observe();
  });
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea')) return;
    if (e.key.toLowerCase() === 'h' || (view.look && e.key === 'Escape')) observe();
  });
  if (full) {
    full.onclick = () =>
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    document.addEventListener('fullscreenchange', () => {
      full.innerHTML = icon(document.fullscreenElement ? 'exit' : 'full');
      label(full, document.fullscreenElement ? 'Exit full screen' : 'Full screen');
    });
  }
  sound.hidden = !window.AudioContext;
  sound.onclick = async () => {
    const {score} = await import('./sound.js');
    const enabled = await score.toggle(view.current);
    sound.innerHTML = icon(enabled ? 'sound' : 'mute');
    label(sound, enabled ? 'Mute sound' : 'Enable sound');
  };
  function measureRoad() {
    const road = document.querySelector('#app .road');
    if (road && innerWidth < 940) {
      const gap = parseFloat(getComputedStyle(road).paddingTop);
      const mid = road.offsetTop + gap * 0.5;
      view.mobileLift = Math.max(-1.38, Math.min(2.1, (0.5 - mid / innerHeight) * 7.46));
    } else view.mobileLift = null;
  }
  addEventListener('resize', measureRoad);
  const view = (window.PLEB_VIEW = {
    look: false,
    show(app, state) {
      const intro = app.querySelector('main.waking');
      document.body.dataset.mode = intro ? state.intro : app.querySelector('.winscreen') ? 'escape' : 'road';
      document.body.dataset.depth = Math.floor(state.step / 2) + 1;
      (app.querySelector('.top>div') || instruments).prepend(route);
      route.querySelector('span').textContent = 'Depth 0' + document.body.dataset.depth;
      route.querySelectorAll('i').forEach((el, i) => el.classList.toggle('lit', i <= Math.floor(state.step / 2)));
      if (intro) {
        if (state.intro === 'wake') intro.querySelector('h1').innerHTML = 'You have a <em>body.</em>';
        const top = intro.querySelector('.wake-top');
        top.querySelector('span').textContent = 'Body ' + String(state.run).padStart(2, '0');
        intro.querySelector('#wake-next span:last-child').innerHTML =
          '<svg viewBox="0 0 32 14" aria-hidden="true"><path d="M0 7h30m-7-6 7 6-7 6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
      }
      for (const a of app.querySelectorAll('a[href]')) {
        if (a.getAttribute('href') === './') a.href = 'journey.html';
        if (a.pathname.endsWith('/log.html')) {
          const url = new URL(a.href);
          url.searchParams.set('view', 'journey');
          a.href = url;
        }
      }
      view.current = state;
      measureRoad();
      window.dispatchEvent(new Event('journey'));
    }
  });
})();
