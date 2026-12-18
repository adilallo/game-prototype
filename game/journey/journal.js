// Only the journey records these observations. The game supplies the real
// settlements, including protection, bound pairs and the last Harvest hit.
(() => {
  const E = window.PLEB_ENGINE,
    D = window.PLEB_DATA;
  const part = (id) => D.PARTS[id]?.name;
  function record(s, a, known) {
    const t = s.test;
    const turn = t?.turn,
      step = s.step,
      start = E.quote(s);
    const places = E.slotsOf(s),
      bills = {...s.bills};
    const actor = E.byUid(s, a.uid),
      victim = E.byUid(s, a.target);
    const dose = a.type === 'dose' && s.doses[a.i];
    const stopped = a.type === 'end-turn' && E.turnStop(s);
    const before =
      a.type === 'end-turn' ? s.parts.map((p) => ({uid: p.uid, id: p.id, counts: E.counts(s, p)})) : [];
    const where =
      'Body ' + s.run + (t ? ' · Test ' : ' · Step ') + (step + 1) + (turn ? ' · Turn ' + turn : '');
    const note = (key, text) => {
      if (known && text) (known.examples ??= {})[key] = {where, text};
    };
    E.apply(s, a);
    if (a.type === 'continue') {
      s.crossing = {final: t.result.quote, value: E.quote(s), places, now: E.slotsOf(s)};
      note('road', 'Test ' + t.result.quote + ' → next stop ' + E.quote(s) + ' value.');
      return s;
    }
    if (s.crossing && a.type !== 'walk') delete s.crossing;
    for (const [key, n] of Object.entries(s.bills)) {
      if (n === bills[key]) continue;
      note(
        'bill:' + key,
        E.BILL_NAMES[key] + ' ' + bills[key] + ' → ' + n + (n >= E.billLimit(s) ? ' · Run ended' : '')
      );
    }
    if (a.type === 'get') {
      const p = s.parts.at(-1);
      if (!p.shown) note('carry', part(p.id) + ' went into reserve. Value stayed at ' + E.quote(s) + '.');
    }
    if (a.type === 'swap')
      note(
        'carry',
        part(actor.id) + ' replaced ' + part(victim.id) + '. Value ' + start + ' → ' + E.quote(s) + '.'
      );
    if (!turn) return s;
    if (dose) {
      const text =
        D.DOSES[dose].name +
        (victim ? ' on ' + part(victim.id) : '') +
        ' · Load ' +
        bills.load +
        ' → ' +
        s.bills.load;
      note('doses', text);
      note('dose:' + dose, text);
    }
    if (actor && a.at === 'part' && !s.over) {
      const text =
        part(actor.id) + (victim && a.kind === 'inherit' ? ' used ' + part(victim.id) : ' · ' + a.label);
      note('part:' + actor.id, text + ' · Value ' + start + ' → ' + E.quote(s));
      if (a.again) note('again', text + ' · ' + actor.cond + ' Condition left.');
      if (a.kind === 'inherit' && !victim.shown) note('carry', text + ' from reserve.');
    }
    if (['work', 'act', 'hold'].includes(a.type)) {
      (t.moves ??= []).push({id: actor?.id, type: a.type, spent: a.kind === 'inherit' ? victim.id : null});
    }
    if (a.type !== 'end-turn') return s;
    const last = t.last;
    const hits = s.fx
      .filter((e) => e.kind === 'check')
      .map((e) => ({
        id: before.find((p) => p.uid === e.uid)?.id,
        blocker: e.stopped ? stopped : part(before.find((p) => p.uid === e.blocker)?.id),
        lost: e.lost || 0,
        broke: e.broke,
        removed: !!e.removed
      }));
    const lost = before
      .filter((p) => {
        const current = E.byUid(s, p.uid);
        return p.counts && (!current || !E.counts(s, current));
      })
      .map((p) => p.id);
    const end = t.quotes[turn];
    const moves = t.moves || [];
    (t.review ??= {})[turn] = {moves, prices: last.prices, on: last.on, before: start, hits, lost};
    delete t.moves;
    note('market', last.market.join(' '));
    if (moves.some((m) => m.type === 'hold')) note('hold', last.market.join(' '));
    if (last.on && !moves.some((m) => m.id === last.on)) note('part:' + last.on, last.market.join(' '));
    const check = last.check.join(' ') + (end !== start ? ' Value ' + start + ' → ' + end + '.' : '');
    note(t.variant === 'harvest' ? 'collection' : 'checks', check);
    if (hits.some((h) => h.broke)) note('break', check);
    for (const h of hits) if (h.id && (h.lost || h.removed)) note('part:' + h.id, check);
    const score = t.quotes[turn - 1] + ' → ' + end + ' value · Target ' + t.target;
    if (t.result) {
      note('tests', score + (t.result.pass ? ' · Passed' : ' · Missed'));
      if (t.result.payout != null) note('pay', '+' + t.result.payout + ' Credit');
    }
    if (t.variant) note('big:' + t.variant, score);
    return s;
  }

  function annotate(nodes, s, k, focus) {
    const parts = nodes.get('parts');
    if (parts) {
      if (k.examples?.doses && !parts.some((item) => item.key === 'doses')) {
        parts.push({
          key: 'doses',
          name: 'Doses',
          text: 'Taking a dose costs 1 Load and leaves your action available.',
          icon: 'stop:dispensary'
        });
      }
      const ids = new Set([...s.parts.map((p) => 'part:' + p.id), ...s.doses.map((id) => 'dose:' + id)]);
      for (const key of ids) {
        const [type, id] = key.split(':');
        const d = type === 'part' ? D.PARTS[id] : D.DOSES[id];
        if (!d) continue;
        const cost = d.work?.cost || d.act?.cost || d.free?.cost;
        const price = cost && E.costText(cost);
        const text =
          type === 'part'
            ? d.text +
              ' Base value ' +
              d.value +
              ' · Condition ' +
              d.cond +
              '.' +
              (price ? ' Cost on use · ' + price + '.' : '')
            : d.text + ' Costs 1 Load.';
        parts.push({key, name: d.name, text, icon: type === 'part' ? id : 'stop:dispensary'});
      }
    }
    for (const items of nodes.values()) {
      for (const item of items) {
        item.example = k.examples?.[item.key];
        if (focus && item.key === focus) item.focused = true;
      }
    }
  }
  window.PLEB_JOURNAL = {record, annotate};
})();
