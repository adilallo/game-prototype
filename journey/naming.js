// A body's record is independent of unlocks, dialogue and the random stream.
// The editor calls the same compose function with a hypothetical record.
(() => {
  const parts = window.PLEB_DATA.PARTS, defaults = window.PLEB_NAMING_WORDS;
  const fill = (pattern, values) => pattern.replace(/\{(\w+)\}/g, (_, key) => values[key]).trim();
  function validate(book) {
    const check = (text, keys = [], required = []) => {
      if (typeof text !== 'string' || !text.trim() || text.length > 80 ||
          /[{}]/.test(text.replace(/\{(\w+)\}/g, (match,key) => keys.includes(key) ? '' : match)) ||
          required.some(key => !text.includes('{'+key+'}')))
        throw Error('Check the wording or placeholders in “'+text+'”.');
    };
    const rules = book.rules;
    if (!Number.isInteger(rules.limit) || rules.limit < 1 || rules.limit > 6 ||
        !['used','shown','all'].includes(rules.include) || !['uses','arrival'].includes(rules.order))
      throw Error('Check the number, order and inclusion of contributions.');
    for (const [id, part] of Object.entries(parts)) {
      const family = book.families[part.family];
      check(family.term);
      check(family.mask);
      check(book.parts[id].term,['family']);
      check(book.parts[id].work);
    }
    for (const kind of ['plain','mask','ghost','glitch'])
      check(book.patterns[kind],['term','work','family','mask']);
    for (const kind of ['occult','two','more','last']) {
      const pattern = book.patterns[kind];
      check(pattern,['first','second'],['first','second']);
      if (pattern.match(/{/g).length !== 2) throw Error('Use each side of a join once.');
    }
    return book;
  }

  function compose(rows, book = defaults) {
    const {rules,patterns} = book;
    // Collapse repeated copies of the same organ, keeping the first arrival.
    const groups = new Map();
    for (const row of rows) {
      const {id} = row;
      const item = groups.get(id) || {id, uses:0, shown:false};
      item.shown ||= row.shown;
      item.uses += row.uses;
      if (row.boon) item.boon = row.boon;
      groups.set(id,item);
    }
    const ranked = [...groups.values()].sort((a,b) =>
      b.uses-a.uses || Number(b.shown)-Number(a.shown));
    // Even a body that only held leaves a record of what it had in view.
    const eligible = ranked.filter(r => r.uses || rules.include==='all' || (rules.include==='shown' && r.shown));
    if (!eligible.length && ranked.length) eligible.push(ranked[0]);
    const describe = r => {
      const {term,work} = book.parts[r.id];
      const family = book.families[parts[r.id].family];
      return fill(patterns[r.boon==='occult' ? 'plain' : r.boon || 'plain'],
        {work, term:fill(term,{family:family.term}), family:family.term, mask:family.mask});
    };
    const join = (key,first,second) => fill(patterns[key],{first,second});
    const used = new Set(), phrases = [];
    for (const r of eligible) {
      if (used.has(r.id) || phrases.length >= rules.limit) continue;
      let text = describe(r);
      const ids = [r.id];
      const pair = rows.findLast(p => p.bound && (p.id===r.id || p.bound===r.id) &&
        !used.has(p.id) && !used.has(p.bound) && p.id!==p.bound &&
        [p.id,p.bound].some(id => groups.get(id)?.boon==='occult'));
      if (pair) {
        const other = groups.get(pair.id===r.id ? pair.bound : pair.id);
        if (other) {
          ids.push(other.id);
          text = join('occult',text,describe(other));
        }
      }
      ids.forEach(id => used.add(id));
      phrases.push({ids,text});
    }
    if (rules.order==='arrival') phrases.sort((a,b) =>
      rows.findIndex(r=>a.ids.includes(r.id))-rows.findIndex(r=>b.ids.includes(r.id)));
    const title = phrases.reduce((name,p,i) => i===0 ? p.text :
      join(i===1 ? 'two' : i===phrases.length-1 ? 'last' : 'more',name,p.text),'');
    return {title,phrases};
  }

  function observe(s) {
    if (s.practice || s.bodyTitle) return;
    const rows = s.bodyHistory ??= [];
    // An active boon belongs to its family, including earlier contributions.
    for (const row of rows) {
      const boon = s.way.boons[parts[row.id].family];
      if (boon) row.boon=boon;
    }
    for (const part of s.parts) {
      let row = rows.find(r => r.uid===part.uid);
      if (!row) {
        row = {uid:part.uid,id:part.id,uses:0,shown:false};
        rows.push(row);
      }
      row.shown ||= part.shown;
      if (part.boon) row.boon = part.boon;
      if (part.bind && part.boon==='occult') {
        const mate = s.parts.find(p=>p.uid===part.bind);
        if (mate) row.bound = mate.id;
      }
    }
  }
  // Older saves may still have settled reviews and an unfinished turn. Only
  // these identify actual work on this body. Missing copies get local IDs.
  function resume(s) {
    if (s.over || s.practice || s.bodyTitle) return;
    if (!s.bodyHistory) {
      observe(s);
      for (const t of [...(s.pastTests || []),s.test]) {
        const turns = [...Object.values(t?.review || {}), t];
        for (const turn of turns) for (const move of turn?.moves || []) {
          if (!['work','act'].includes(move.type) || !Object.hasOwn(parts,move.id)) continue;
          let row = s.bodyHistory.find(r=>r.id===move.id);
          if (!row) {
            row = {uid:-1-s.bodyHistory.length,id:move.id,uses:0,removed:true};
            s.bodyHistory.push(row);
          }
          row.shown=true;
          row.uses++;
        }
      }
    }
    if (s.test?.variant==='harvest' && s.test.turn) freeze(s);
  }
  function removed(s,p) {
    if (s.practice || s.bodyTitle) return;
    observe(s);
    s.bodyHistory.find(r=>r.uid===p.uid).removed=true;
  }
  function used(s,p) {
    if (s.practice || s.bodyTitle) return;
    observe(s);
    s.bodyHistory.find(r => r.uid===p.uid).uses++;
  }
  function freeze(s) {
    if (s.practice || s.bodyTitle) return;
    observe(s);
    s.bodyTitle = s.test?.collectionName || compose(s.bodyHistory).title;
    if (s.test?.variant==='harvest') s.test.collectionName = s.bodyTitle;
  }
  window.PLEB_NAMING = {observe,used,removed,resume,freeze,compose,validate};
})();
