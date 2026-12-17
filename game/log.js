(function () {
  'use strict';
  const L = window.PLEB_LOG, D = window.PLEB_DATA, $ = id => document.getElementById(id);
  const names = {pass:'Pass', miss:'Miss', bill:'Bill limit', stopped:'Stopped'};
  const signed = n => n == null ? '—' : (n > 0 ? '+' : '') + n.toFixed(1);
  const avg = n => n == null ? '—' : n.toFixed(1);
  const parts = r => r.parts?.map(id => D.PARTS[id]?.name).filter(Boolean).join(' · ') || '—';
  const fields = ['Run','Depth','Test','Outcome','Start','Final','Target','Margin','Boons held','Parts taken','Check loss','Doses','Offload','Working parts at entry','Working parts with boons'];
  const cells = r => [r.run ?? 'Body ' + r.deal, r.depth, D.TESTS[r.id].name, names[r.outcome], r.start,
    r.score, r.target, r.score === null ? null : r.score - r.target, r.boons, r.taken, r.hits, r.doses, r.offload, parts(r), parts({parts:r.active})];
  const escape = x => String(x ?? '—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const table = (headers, body) => '<table><thead><tr>' + headers.map(h => '<th>' + h + '</th>').join('') +
    '</tr></thead><tbody>' + body + '</tbody></table>';
  const params = new URLSearchParams(location.search);
  if (params.get('practice') === '1') $('mode').value = 'practice';
  let selected = [], previous, observed;
  let initialDeal = /^[0-9]{1,9}$/.test(params.get('deal')) ? params.get('deal') : '';
  function draw() {
    const all = L.read(), practice = $('mode').value === 'practice';
    $('blind').hidden = practice;
    const depth = +$('depth').value, boon = $('boon').value, blind = practice ? '' : $('blind').value;
    const deal = $('deal').value || initialDeal;
    initialDeal = '';
    $('deal').hidden = !practice;
    const deals = new Set(all.filter(r => r.mode === 'practice').map(r => String(r.deal)).reverse());
    if (deal) deals.add(deal);
    $('deal').innerHTML = '<option value="">All bodies</option>' + [...deals].filter(d => /^[0-9]{1,9}$/.test(d))
      .map(d => '<option value="' + d + '">Body ' + d + '</option>').join('');
    $('deal').value = deal;
    selected = all.filter(r => !practice || !deal || String(r.deal) === deal).filter(r => r.mode === $('mode').value && (!depth || r.depth === depth) &&
      (!boon || (r.boons != null && (r.boons > 0) === (boon === 'yes'))) &&
      (!blind || (r.offload != null && (r.offload >= D.RULES.billActsAt) === (blind === 'high')))).reverse();
    $('export').disabled = !selected.length;
    const headers = ['Big test', ...(depth ? [] : ['D1','D2','D3']), 'Passed','Margin','Change','Check loss','Doses','Bill limit','Stopped'];
    const rows = Object.entries(D.TESTS).map(([id, spec]) => {
      const group = selected.filter(r => r.id === id), m = L.summary(group);
      const ratio = x => x.scored ? x.passes + '/' + x.scored : '—';
      const split = depth ? [] : [1,2,3].map(d => ratio(L.summary(group.filter(r => r.depth === d))));
      const rate = m.scored ? ratio(m) + ' · ' + Math.round(100*m.passes/m.scored) + '%' : '—';
      const link = (window.PLEB_JOURNEY ? 'journey.html' : './') + '?try=' + id + (practice && deal ? '&amp;deal=' + deal : '');
      return '<tr><th scope="row"><a href="' + link + '" target="_blank" rel="noopener">' + spec.name + ' ↗</a></th>' +
        [...split, rate, signed(m.margin), signed(m.change), avg(m.hits), avg(m.doses), m.bills, m.stopped].map(x => '<td>' + x + '</td>').join('') + '</tr>';
    });
    $('summary').innerHTML = table(headers, rows.join(''));
    const m = L.summary(selected);
    $('scope').textContent = practice ? 'Harvest practice uses Depth 3. The other tests use Depth 1. Select a body to repeat its opening parts with fresh rolls.' : '';
    $('totals').textContent = m.scored + ' scored · ' + m.bills + ' ended by bills · ' + m.stopped + ' stopped';
    $('history').innerHTML = selected.length ? table(practice ? ['Body',...fields.slice(1)] : fields, selected.map(r => '<tr>' + cells(r).map((x,i) =>
      '<td class="' + (i === 3 ? r.outcome : '') + '">' + escape(x) + '</td>').join('') + '</tr>').join('')) :
      '<p class="empty">No finished attempts in this selection yet.</p>';
  }
  function update(value) {
    try {
      const s = JSON.parse(value === undefined ? localStorage.getItem(L.SAVE) : value);
      $('live').textContent = '';
      // Only the current save retains the event lines behind the summary.
      const finished = s?.version === 50 && s.over && Array.isArray(s.log);
      $('finished').hidden = !finished;
      $('run-title').textContent = finished ? 'Run ' + s.run + ' · What happened' : '';
      $('run-events').innerHTML = finished ? s.log.map(l =>
        '<li class="' + escape(l.kind) + '">' + escape(l.text) + '</li>').join('') : '';
      if (s?.version === 50) {
        const key = [s.run, s.seed, s.step].join('-');
        if (key !== previous) { observed = null; previous = key; }
        L.observe(s); // Detached copy only. Never write game progress from here.
        if (s.test?.entry) observed = s.test.entry;
        if (!L.record(s, null, observed)) throw new Error();
        const t = s.test, name = D.TESTS[t?.variant]?.name;
        $('live').textContent = 'Run ' + s.run + ' · Depth ' + (1 + Math.floor(s.step/2)) +
          (name ? ' · ' + name : '') + (s.over ? ' · Ended' : t?.result ? ' · Scored' : t?.turn ? ' · Turn ' + t.turn : '');
      }
      draw();
      $('warning').textContent = '';
    } catch { $('warning').textContent = 'Local log unavailable. Check browser storage.'; }
  }
  $('export').onclick = () => {
    const csv = [['Source',...fields],...selected.map(r => [r.mode,...cells(r)])].map(row => row.map(x =>
      '"' + String(x ?? '').replaceAll('"','""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
    a.download = 'game-prototype-' + $('mode').value + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  for (const id of ['mode','depth','blind','boon','deal']) $(id).onchange = draw;
  addEventListener('storage', e => {
    if (e.key === L.SAVE) update(e.newValue);
    else if (e.key === L.KEY || e.key === null) update();
  });
  update();
})();
