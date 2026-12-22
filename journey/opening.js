// Plain Journey starts outside the engine. Inspect raw records without running
// migrations, rolling a body, observing a test or consuming a crossing.
(() => {
  'use strict';
  const {SAVE, PREFIX} = window.PLEB_LOG;
  const keys = [SAVE, ...['known','bodies','kept','way'].map(id => PREFIX + id)];
  const backup = PREFIX + 'replacement';
  const raw = () => keys.map(key => localStorage.getItem(key));
  const same = (a,b) => !!a && !!b && keys.every((_,i) => a[i] === b[i]);
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  const array = Array.isArray;
  const phases = ['setup','stop','act','result','body','turning','sign'];
  function validRun(s) {
    return s.version === 50 && Number.isInteger(s.run) && s.run > 0 &&
      Number.isInteger(s.step) && s.step >= 0 && s.step < window.PLEB_DATA.RULES.targets.length &&
      phases.includes(s.phase) && array(s.schedule) && object(s.name) &&
      [s.parts,s.doses,s.log,s.seen,s.bodies,s.labels].every(array) && object(s.bills) &&
      s.parts.every(p => Object.hasOwn(window.PLEB_DATA.PARTS,p.id)) &&
      s.doses.every(id => Object.hasOwn(window.PLEB_DATA.DOSES,id)) &&
      (!s.opening || object(s.opening) && Number.isInteger(s.opening.results)) &&
      (!s.test?.variant || Object.hasOwn(window.PLEB_DATA.TESTS,s.test.variant)) &&
      (!s.stop?.thing?.id || Object.hasOwn(window.PLEB_DATA.STOPS,s.stop.thing.id)) &&
      (!s.way || object(s.way)) && (s.over || (
        s.phase === 'stop' ? object(s.stop?.thing) :
        ['setup','act','result'].includes(s.phase) ? object(s.test) && array(s.test.quotes) : true));
  }
  function inspect() {
    let records;
    try {
      if (localStorage.getItem(backup) !== null) return {status:'interrupted'};
      records = raw();
    } catch { return {status:'blocked'}; }
    try {
      const [run,known,bodies,kept,way] = records.map((value,i) => {
        if (value === null) return null;
        const item = JSON.parse(value);
        if (!(i === 2 ? array(item) : object(item))) throw Error('Invalid history');
        return item;
      });
      if ((run && !validRun(run)) || (known?.learning && !object(known.learning)) ||
          (known?.learning?.topics && !object(known.learning.topics)) ||
          (known?.learning?.labels && !object(known.learning.labels)) ||
          (known?.seen && !object(known.seen)) || bodies?.some(b => !object(b)))
        return {status:'invalid'};
      const status = run ? 'saved' : records.some(v => v !== null) ? 'history' : 'empty';
      return {status,records,run,known,bodies,kept,way};
    } catch { return {status:'invalid'}; }
  }
  function put(key,value) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key,value);
    if (localStorage.getItem(key) !== value) throw Error('Write not verified');
  }
  // The marker is also the rollback record. A crash before its removal
  // leaves a reversible transaction. Never roll back an unrelated tab's edit.
  function recover() {
    const marker = localStorage.getItem(backup);
    if (marker === null) return;
    const {before,after} = JSON.parse(marker);
    const valid = values => array(values) && values.length === keys.length &&
      values.every(v => v === null || typeof v === 'string');
    if (!valid(before) || !valid(after)) throw Error('Invalid snapshot');
    const current = raw();
    if (!current.every((v,i) => v === before[i] || v === after[i])) throw Error('History changed');
    keys.forEach((key,i) => {
      if (current[i] !== before[i]) put(key,before[i]);
    });
    if (!same(raw(),before) || localStorage.getItem(backup) !== marker) throw Error('Recovery incomplete');
    put(backup,null);
  }
  function replace(before,run,known) {
    const after = [run,known,run.bodies,run.kept,run.way].map(x => JSON.stringify(x));
    const marker = JSON.stringify({before,after});
    try {
      if (!same(before,inspect().records)) return 'changed';
      put(backup,marker);
      if (!same(before,raw())) {
        if (localStorage.getItem(backup) === marker) put(backup,null);
        return 'changed';
      }
      keys.forEach((key,i) => {
        if (localStorage.getItem(backup) !== marker || localStorage.getItem(key) !== before[i])
          throw Error('History changed');
        put(key,after[i]);
      });
      if (!same(after,raw()) || localStorage.getItem(backup) !== marker) throw Error('Incomplete save');
      put(backup,null);
    } catch {
      try { if (localStorage.getItem(backup) === marker) recover(); } catch { /* Retry from title. */ }
      return 'failed';
    }
    try { sessionStorage.removeItem(PREFIX + 'crossing'); } catch { /* Tab storage unavailable. */ }
    return 'saved';
  }
  function title(data,warning) {
    const {status,run} = data;
    const progress = run ? 'Body ' + run.run + ' · ' +
      (run.over ? run.over.win ? 'Escaped' : run.over.kind === 'left' ? 'Departed' : 'Fallen' : 'Test ' + (run.step+1)) :
      'Resume from saved history';
    const button = (id,text,primary) =>
      `<button class="btn ${primary?'primary':'quiet'}" data-ui="${id}">${text}</button>`;
    const blocked = status === 'blocked' || warning === 'failed';
    const unavailable = status === 'invalid' || status === 'interrupted';
    const saved = status === 'saved' || status === 'history';
    return `<main class="title-screen">
      <h1>${window.PLEB_VIEW.logo || ''}Harvest <span>The Descent</span></h1>
      <nav aria-label="Game">
      ${warning === 'changed' ? '<p role="alert">Saved progress changed. Check it before continuing.</p>' : ''}
      ${unavailable || blocked ?
        '<p role="alert">Saved game unavailable. Your data hasn’t been changed.</p>' +
        button('retry-storage','Try again',true) + (blocked && !unavailable ? button('unsaved','Play without saving') : '') :
        (saved ? button('resume','Continue',true)+'<small>'+progress+'</small>' : '') +
        button('new-game','New game',!saved)}
      ${button('settings','Settings')}</nav></main>`;
  }
  function settings(options,skip,sound) {
    const toggle = (id,name,on) => `<button class="btn quiet" data-ui="${id}" aria-pressed="${!!on}">${name}<span>${on?'On':'Off'}</span></button>`;
    return `<dialog class="preferences" aria-labelledby="pref-heading">
      <h2 id="pref-heading">Settings</h2>
      ${window.AudioContext ? toggle('toggle-sound','Sound',sound) : '<p>Sound unavailable</p>'}
      ${toggle('toggle-hints','Hints',options.enabled)}
      ${toggle('toggle-names','Show symbol names',options.names)}
      <details><summary>Controls</summary>
        <p>Select a part or press 1–5. E confirms a single action. Escape closes details. Select a symbol to inspect it.</p>
        <p>Drag or use WASD to steer. Space starts or pauses cruise.</p>
      </details>
      <details><summary>Getting started</summary>
        <button class="btn quiet" data-ui="replay-guide">Practice one turn</button>
        ${skip ? '<button class="btn quiet" data-ui="full-opening">Skip staged opening</button>' : ''}
      </details>
      <button class="btn primary" data-ui="back">Back</button></dialog>`;
  }
  const confirmReplace = `<dialog class="preferences" aria-labelledby="replace-heading" aria-describedby="replace-copy">
    <h2 id="replace-heading">Start over?</h2>
    <p id="replace-copy">This replaces your body, discoveries, boons and conversations. Test logs stay.</p>
    <button class="btn primary" data-ui="back" autofocus>Cancel</button>
    <button class="btn quiet" data-ui="replace">Replace saved game</button></dialog>`;
  window.PLEB_OPENING = {inspect, same, replace, recover, title, settings, confirmReplace};
})();
