// One point per chosen line, across conversations and bodies. The saved
// route normalizes alternate endings. A link has two ends and earns no mark.
(() => {
  const E = window.PLEB_ENGINE;
  const colors = ['#ff9985', '#95e7e2', '#ffd082', '#d4afff'];
  function render(path, marks, topic, esc, ink) {
    if (!path.length) return;
    const tracks = [...marks.keys()].sort((a,b) => a-b);
    const x = t => (tracks.indexOf(t) + .5) * 400 / tracks.length;
    // Only statements called into question earn a place in this view.
    // Position them by the number of replies already made when heard.
    const claims = [];
    path.forEach(({note}, index) => {
      if (note.challenge) claims.push({index, ...note.challenge.earlier});
    });
    claims.sort((a,b) => a.order - b.order);
    const title = claims.length || path.some(p => p.final || p.note.answer) ? 'My path' : 'Tracks';
    let y = 0;
    const rows = path.map(({note, h, i, t, link, final, id}, index) => {
      let previous = path[index - 1]?.note.where;
      const origins = claims.filter(item => item.after === index);
      for (const claim of origins) {
        claim.label = previous !== claim.body;
        y += y ? 48 : 25;
        claim.y = y;
        previous = claim.body;
      }
      const body = note.where !== previous;
      y += !y ? 25 : body ? 48 : !i ? 44 : 40;
      const step = h.steps[i];
      const chosen = step.choices?.find(c => c.id === step.choice);
      const reference = !i && h.reference;
      const callback = final && h.callback != null ? h.callback : null;
      const from = link?.from ?? reference?.exchange ?? chosen?.callback ?? chosen?.from;
      const track = reference?.track ?? t;
      // Follow the same earlier occurrence as the question or link.
      const matches = p => p.h.run === from && p.t === track;
      const source = callback != null ? path.findIndex(p => p.final && p.h.offer === callback) :
        from == null ? -1 : reference ? path.findIndex(matches) : path.findLastIndex(matches);
      const boon = final && h.offer != null;
      const kind = link ? 'Joined' : boon ? 'Boon earned' : final ? 'Advanced' : 'Explored';
      return {note, id, t, link, final, index, y, body, source, callback, kind, boon, origins, start: !i};
    });
    const height = y + 25;
    const shell = ink('system');
    const headers = tracks.map(t =>
      `<div style="--thread:${colors[t]}" aria-label="${esc(marks.get(t))}">
        ${ink(E.TRACK_IDS[t])}<strong>${esc(topic(t))}</strong><small>${esc(marks.get(t).split(' · ')[1])}</small>
      </div>`).join('');
    const guides = tracks.map(t =>
      `<path stroke="${colors[t]}" opacity=".32" d="M${x(t)} 0V${height}"/>`).join('');
    let lines = '', points = '', entries = '';
    for (const row of rows) {
      const {index, t, note, body, start, kind, boon, final, link, source, callback, y} = row;
      const prev = rows[index-1], current = x(t), first = link ? x(link.pair[0]) : current;
      const past = rows[source];
      const challenge = note.challenge;
      const earlier = challenge?.earlier;
      const claim = claims.find(item => item.index === index);
      if (prev) {
        const mid = (prev.y+y)/2;
        if (body) lines += `<path class="divide" d="M0 ${mid}H400"/>`;
        lines += `<path class="${start ? 'between' : 'within'}" stroke="${colors[link ? link.pair[0] : t]}"
          d="M${x(prev.t)} ${prev.y} C${x(prev.t)} ${mid},${first} ${mid},${first} ${y}"/>`;
      }
      if (past) {
        const edge = x(past.t) < 200 ? 6 : 394;
        lines += `<path class="echo-line" data-echo="${index}" d="M${x(past.t)} ${past.y} C${edge} ${past.y},${edge} ${y},${current} ${y}"/>`;
      }
      if (claim) {
        lines += `<path class="question-line" data-question="${index}" d="M0 ${claim.y} C0 ${y},${current} ${claim.y},${current} ${y}"/>`;
      }
      if (link) {
        const middle = (first+current)/2, span = (current-first)/2;
        lines += `<path class="tie" d="M${first} ${y}c0 -25 ${span} -6 ${span} 0s${span} 25 ${span} 0
          M${first} ${y}C${first} ${y+25},${middle} ${y+6},${middle} ${y}S${current} ${y-25},${current} ${y}"/>`;
      }
      const label = note.where + ' · ' + note.label;
      const marker = link ? 'joined' : boon ? 'earned' : final ? 'marked' : 'touch';
      const pos = link ? (first+current)/2 : current;
      const tail = (past ? ' · From ' + past.note.where : '') + (claim ? ' · Assistant questioned' : '');
      for (const origin of row.origins) {
        points += `<button class="path-point path-origin" style="top:${origin.y}px" data-origin="${origin.index}"
            aria-label="Assistant · ${esc(origin.body)} · Step ${origin.step} · Compare with the voice" aria-pressed="false">
            ${origin.label ? '<span class="path-body">' + esc(origin.body) + '</span>' : ''}
            <span class="path-gem">${shell}</span>
          </button>`;
      }
      points += `<button class="path-point ${marker}" data-point="${index}" style="top:${y}px;--thread:${colors[t]};--pos:${pos/4}%"
          aria-label="${esc(label + ' · ' + kind + tail)}" aria-pressed="false">
          ${body ? '<span class="path-body">' + esc(note.where) + '</span>' : ''}
          <span class="path-gem${claim ? ' questioned' : ''}">${link ? '∞' : boon ? '✦' : ''}</span>
          ${past && !link ? '<span class="echo-sign">↶</span>' : ''}
        </button>`;
      const sourceText = past ? 'From ' + past.note.where + ' · ' + past.note.label : '';
      const relation = note.connection || (callback != null ? 'I brought ' + topic(callback) + ' into ' + topic(t) + '.' : '');
      const account = earlier ? `<section class="path-comparison">
          <div class="path-speaker">${shell} Assistant · ${esc(earlier.body)} · Step ${earlier.step}</div>
          <p>“${esc(earlier.text)}”</p>
          <div class="path-speaker">${ink('signal')} The voice · ${esc(note.where)}</div>
          <p>“${esc(note.text)}”</p>
          <p class="path-relation">${esc(challenge.thought)}</p>
        </section>` : `<p>${esc(note.thought)}</p>`;
      entries += `<div class="path-entry" data-source-visit="${esc(note.visit)}" hidden>
        <div class="path-when">${esc(note.where)} · ${esc(kind)}</div>
        <h4>${esc(note.label)}</h4>
        ${account}
        ${relation && relation !== note.thought ? '<p class="path-relation">' + esc(relation) + '</p>' : ''}
        ${past ? '<button data-jump="' + source + '">↶ ' + esc(sourceText) + '<span>“' + esc(past.note.reply) + '”</span></button>' : ''}
        <button data-thought="${row.id}">View question →</button>
      </div>`;
    }
    const button = `<button class="open-path" data-thought="path">${ink("signal")}${title}</button>`;
    const page = `<article class="my-path" data-page="path" hidden>
      <div class="path-chart">
        <div class="path-title"><h3 tabindex="-1">${title}</h3>
          ${claims.length ? '<button class="questioned-link" data-questioned>' + shell + ' Assistant questioned ↗</button>' : ''}
        </div>
        <div class="path-head">${headers}</div>
        <div class="path-scroll">
          <div class="path-field" style="height:${height}px">
            <svg aria-hidden="true" viewBox="0 0 400 ${height}" preserveAspectRatio="none">${guides}${lines}</svg>
            ${points}
          </div>
        </div>
        <div class="path-key"><span>○ Reply</span><span>● Advance</span>
          ${rows.some(r => r.boon) ? '<span>✦ Boon</span>' : ''}
          ${rows.some(r => r.link) ? '<span>∞ Joined</span>' : ''}
          ${rows.some(r => !r.link && r.source >= 0) ? '<span>↶ Recall</span>' : ''}</div>
      </div>
      <div class="path-paper">
        <div class="path-controls"><button data-shift="-1" aria-label="Previous reply">←</button>
          <span></span><button data-shift="1" aria-label="Next reply">→</button></div>
        <div aria-live="polite">${entries}</div>
      </div>
    </article>`;
    return {button, page};
  }

  function mount(page) {
    const field = page.querySelector('.path-scroll');
    const points = page.querySelectorAll('[data-point]');
    const entries = page.querySelectorAll('.path-entry');
    const [back, forward] = page.querySelectorAll('[data-shift]');
    const origins = [...page.querySelectorAll('[data-origin]')].sort((a,b) => a.dataset.origin - b.dataset.origin);
    let current = points.length - 1;
    function select(index, focus = false) {
      current = index;
      const point = points[index];
      const source = entries[index].querySelector('[data-jump]')?.dataset.jump;
      points.forEach((el, i) => {
        el.setAttribute('aria-pressed', String(index === i));
        el.classList.toggle('remembered', String(i) === source);
        entries[i].hidden = i !== index;
      });
      for (const origin of origins)
        origin.setAttribute('aria-pressed', String(Number(origin.dataset.origin) === index));
      for (const line of page.querySelectorAll('[data-question]'))
        line.classList.toggle('lit', Number(line.dataset.question) === index);
      for (const line of page.querySelectorAll('[data-echo]'))
        line.classList.toggle('lit', Number(line.dataset.echo) === index);
      page.querySelector('.path-controls span').textContent = (index+1) + ' / ' + points.length;
      back.disabled = index === 0;
      forward.disabled = index === points.length - 1;
      reveal();
      if (focus) point.focus({preventScroll:true});
    }
    function reveal() {
      const top = points[current].offsetTop;
      const origin = origins.find(el => Number(el.dataset.origin) === current);
      if (origin && top - origin.offsetTop + 48 <= field.clientHeight) {
        field.scrollTop = Math.max(top + 24 - field.clientHeight, Math.min(field.scrollTop, origin.offsetTop - 24));
        return;
      }
      if (top - 24 < field.scrollTop || top + 24 > field.scrollTop + field.clientHeight)
        field.scrollTop = top - field.clientHeight / 2;
    }
    const observer = new ResizeObserver(() => {
      if (!field.isConnected) observer.disconnect();
      else if (field.clientHeight) reveal();
    });
    observer.observe(field);
    page.addEventListener('click', event => {
      const target = event.target.closest('button')?.dataset;
      if (target?.origin != null) select(Number(target.origin), true);
      if (target?.questioned != null) {
        const prior = origins.findLast(el => Number(el.dataset.origin) < current) || origins.at(-1);
        select(Number(prior.dataset.origin), true);
      }
      if (target?.point != null) select(Number(target.point));
      if (target?.jump != null) select(Number(target.jump), true);
      if (target?.shift) select(current + Number(target.shift));
    });
    page.addEventListener('keydown', event => {
      if (!event.target.matches('[data-point]')) return;
      const move = {ArrowUp: -1, ArrowDown: 1}[event.key];
      if (move) {
        event.preventDefault();
        select(Math.min(points.length - 1, Math.max(0, current + move)), true);
      }
    });
    return visit => {
      const target = visit && page.querySelector('[data-source-visit="' + visit + '"]');
      select(target ? [...entries].indexOf(target.closest('.path-entry')) : current);
    };
  }
  window.PLEB_PATH = {render, mount};
})();
