// Render fixed states in an in-memory page and exercise the real click handlers.
'use strict';
const test = require('node:test');
const fall = require('./fall-fixture.js');
const D = require('../game/data.js');
const E = require('../game/engine.js');
const TRACKS = Object.keys(D.TRACKS);
const NAMES = new RegExp(TRACKS.join('|'), 'i');
const FAMS = E.FAMILY_IDS;
// The System's own names for you are taken out before looking for a family's name: one of them holds one.
const SYSTEM_WORDS = [].concat(...Object.keys(D.FAMILIES).map(f => [D.FAMILIES[f].name, D.FAMILIES[f].trait]));
const FAMILY_WORD = new RegExp('\\b(' + FAMS.join('|') + ')\\b');
const namesFamily = text => { const x = SYSTEM_WORDS.reduce((t, w) => t.split(w).join(' '), text); const m = x.match(FAMILY_WORD); return m ? x.slice(Math.max(0, m.index - 80), m.index + 40) : null; };
const strip = html => html.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');
const stageOf = html => { const m = html.match(/<section class="stage[^"]*">([\s\S]*?)<\/section>/); return m ? m[1] : ''; };

// ---------- the stand-in page
let store, app, listener, hover;
function load(search) {
  app = {innerHTML: '', addEventListener: (type, fn) => { if (type === 'click') listener = fn; if (type === 'mouseover') hover = fn; }};
  global.window = global;
  global.PLEB_DATA = D;
  global.PLEB_ENGINE = E;
  global.PLEB_LOG = require('../game/testlog.js');
  global.document = {getElementById: id => (id === 'app' ? app : null)};
  global.location = {search};
  global.localStorage = {getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }};
  global.confirm = () => true;
  delete require.cache[require.resolve('../game/ui.js')];
  require('../game/ui.js');
}
// A click on the element whose opening tag matched.
function click(attrs) {
  const el = {dataset: attrs, closest: () => null};
  const target = {closest: sel => {
    if (sel === '[data-ui]') return attrs.ui !== undefined ? el : null;
    if (sel === '[data-key]') return attrs.key !== undefined ? el : null;
    if (sel === '[data-pick]') return attrs.pick !== undefined ? el : null;
    return null;
  }};
  listener({target});
}
const unesc = v => v.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const has = re => re.test(app.innerHTML);
const state = () => JSON.parse(store['plebtown-pt050-run']);

let screens = 0, reloads = 0, named = 0, cards = 0, blind = 0;
const looks = {};
const s0 = () => state();
function look(showOn) {
  screens += 1;
  const html = app.innerHTML, text = html.replace(/<[^>]*>/g, ' ');
  if (/undefined|NaN|\[object/.test(text)) throw Error(`the page prints a blank value: ${text.match(/.{0,60}(undefined|NaN|\[object).{0,40}/)[0]}`);
  // A win keeps its receipt and read-only channel. Only a new game is actionable.
  if (s0().over && s0().over.win) {
    if (!has(/class="winscreen"/) || has(/Assessment complete|You may leave|Payout:/) || !has(/data-ui="newgame"/) || has(/data-key=|\$\{/)) throw Error('invalid escape screen');
    return;
  }
  if (showOn) { if (!/class="showline"/.test(html)) throw Error('?show=1 is on and its line is missing'); return; }
  if (/class="showline"/.test(html)) throw Error('the test line shows without ?show=1');
  const m = html.replace(/<section class="channel"[\s\S]*?<\/section>/g,'').match(NAMES);
  if (m) throw Error(`the page names a way: …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
  const fam = namesFamily(html);
  if (fam) throw Error(`the page names a family: …${fam}…`);
  const open = /class="overlay"/.test(html);
  if (/Not now|Parts counter|not on your file|Not on file|Take a part/i.test(html)) throw Error('the page shows something that was removed');
  if (/keybox|dev-piece|keyshape|class="piece/.test(html)) throw Error('key UI reappeared');
  // With Offload at its mark, the roll and the aim are not on the page until you have acted.
  if (!s0().over && s0().phase === 'act' && !open) {
    const sees = E.sees(s0()), shows = /[Mm]arket roll|Check aimed at|Check lands here|Check aimed here|will stop the check|will take the check|The check is aimed/.test((html.match(/<div class="turnbox">[\s\S]*?<\/div><\/div>/) || [''])[0] + (html.match(/class="flags">[\s\S]*?<\/div>/g) || []).join(''));
    if (!sees && shows) throw Error('the roll or the aim is on the page before you have acted, with Offload at its mark');
    if (sees && !/[Mm]arket roll/.test(html)) throw Error('the roll is not on the page');
    if (!sees && /rolltoken/.test(html)) throw Error('the roll token is on the page before you have acted, with Offload at its mark');
    // Where a hold would put the roll is drawn on that card and on Hold, and nowhere once the roll has landed.
    const t0 = s0().test, aimed = t0.aim === null ? null : E.byUid(s0(), t0.aim), rests = (html.match(/rolltoken [a-z]+ rest/g) || []).length;
    const open0 = t0.variant !== 'open' && sees && D.RULES.rollOnUsedPart && D.RULES.holdRollOnAim && t0.landed === null && !t0.played && aimed && aimed.shown && E.working(aimed);
    if (open0 && rests !== 2) throw Error(`where a hold puts the roll is drawn ${rests} times, not on one card and on Hold`);
    if (open0 && !new RegExp(`data-part="${aimed.uid}"[^>]*><span class="rolltoken [a-z]+ rest"`).test(html)) throw Error('the waiting roll is not on the part the check is aimed at');
    if (!open0 && rests) throw Error('a waiting roll is drawn when no hold would place it');
    if (sees && D.RULES.rollOnUsedPart && t0.landed !== null && E.byUid(s0(), t0.landed) && !new RegExp(`data-part="${t0.landed}"[^>]*><span class="rolltoken [a-z]+ set"`).test(html)) throw Error('the roll is not drawn on the part it landed on');
    if (!sees) blind += 1;
  }
  // At a turning: take away every line said and every reply on offer. What is left may hold no number.
  if (!s0().over && s0().phase === 'turning' && !open) {
    let rest = strip(stageOf(html));
    const words = s0().turning.lines.map(l => l.text).concat(E.legalActions(s0()).map(a => a.label)).sort((a, b) => b.length - a.length);
    for (const w of words) rest = rest.split(w).join(' ');
    if (/\d/.test(rest)) throw Error(`a turning shows a number that nobody said: ${rest.replace(/\s+/g, ' ').trim()}`);
    if (s0().turning.stage === 'yes' && s0().way.held[s0().turning.way]) throw Error('a boon that is held is offered again');
  }
  // The sign screen: nothing of the road, the System or the log; no word before the pick; no sign that carries a boon.
  if (!s0().over && s0().phase === 'sign' && !open) {
    if (/class="path"|class="status"|id="log"/.test(html)) throw Error('the sign screen is not a screen of its own');
    if (!/<section class="zone">/.test(html)) throw Error('the body is not in view at the sign screen');
    if (!s0().sign.picked) {
      if (!D.RULES.boonToldAtPick && strip(stageOf(html)).trim()) throw Error(`the sign screen has words before a sign is picked: ${strip(stageOf(html)).trim()}`);
      const keys = (html.match(/data-key="sign:\d+"/g) || []).map(k => Number(k.match(/\d+/)[0]));
      if (!keys.length) throw Error('the sign screen shows no sign');
      for (const k of keys) if (s0().way.boons[FAMS[k]]) throw Error('the sign screen offers a sign that carries a boon');
    }
  }
  const s = state();
  // No challenge, and with RULES.nameAsks off no ask and no pay for one.
  if (s.phase === 'challenge' || /class="[^"]*\b(try|challenge)\b/.test(html)) throw Error('a challenge screen');
  if (!D.RULES.nameAsks && /label-box|It asks|what it asked/.test(html)) throw Error('the page shows an ask or its pay');
  // The name belongs to Messages. Legacy sign and turning screens have no channel.
  const boxes = html.match(/<div class="namebox[^"]*">[\s\S]*?<\/div>/g) || [];
  const withName = has(/class="chat-window"/) || (!s.over && ['sign','turning'].includes(s.phase));
  if (!withName && boxes.length) throw Error('name visible outside Messages');
  if (withName) {
    if (boxes.length !== 1) throw Error(`the name box is on the page ${boxes.length} times`);
    if (!strip(boxes[0]).replace('The System calls you', '').trim()) throw Error('the name box is empty');
    if (!strip(boxes[0]).includes(s.name.standing)) throw Error('the name box does not end on the standing');
    if (s.name.own) {
      if (!strip(boxes[0]).includes(s.name.own.join(' '))) throw Error('a name of your own is dealt and the box does not show it');
      if (/class="(gap|nw)"/.test(boxes[0])) throw Error('a mark shows on a name of your own');
      named += 1;
    } else for (const word of s.name.words) for (const x of word) {
      if (x.gap ? !boxes[0].includes('class="gap"') : !boxes[0].includes(D.PARTS[x.id].word.replace(/&/g, '&amp;'))) throw Error('a word or gap is missing from the name box');
    }
  }
  // A boon's look: on every card of its family, wherever a card shows, and on no other card.
  const lookFor = fam => (s.way.boons[fam] ? TRACKS.indexOf(s.way.boons[fam]) : -1);
  for (const m3 of html.matchAll(/<div class="(card[^"]*)" data-(part|card)="([^"]+)"/g)) {
    const part = m3[2] === 'part' ? s.parts.find(p => String(p.uid) === m3[3]) : {id: m3[3]};
    if (!part || !D.PARTS[part.id]) throw Error(`a card on the page is no part: ${m3[0]}`);
    const want = lookFor(D.PARTS[part.id].family), got = (m3[1].match(/\blook-(\d)\b/g) || []).map(x => Number(x.slice(5)));
    if (want < 0 && got.length) throw Error(`a part without a boon shows a look: ${D.PARTS[part.id].name}`);
    if (want >= 0 && (got.length !== 1 || got[0] !== want)) throw Error(`a part with a boon shows ${got.length ? 'the wrong look' : 'no look'}: ${D.PARTS[part.id].name}`);
    if (want >= 0) looks[want] = (looks[want] || 0) + 1;
    cards += 1;
  }
  if (/class="card[^"]*look-\d[^"]*"(?! data-(part|card)=)/.test(html)) throw Error('a look shows on something that is not a part');
  // The body is in view on every screen of a body that is alive: one card for each part you hold.
  if (!s.over && !open) for (const p of s.parts) if (!html.includes(`data-part="${p.uid}"`)) throw Error(`a part you hold has no card: ${D.PARTS[p.id].name}`);
  // An old body: nothing to press but the way on, no card of a part.
  if (!s.over && s.phase === 'body' && !open) {
    const stage = stageOf(html), b = E.bodyHere(s);
    for (const k of stage.match(/data-key="[^"]*"/g) || []) if (k !== 'data-key="walk"') throw Error(`an old body offers something else: ${k}`);
    if (/data-card=/.test(stage)) throw Error('an old body shows a part');
    if (!stage.includes(`run ${b.run}`)) throw Error('an old body does not say when it ended');
  }
  if (/class="stat label"/.test(html)) throw Error('a borrowed name or a scrambled file is on the page');
  if (D.RULES.onePerBoon && s.phase !== 'sign') for (const f of FAMS) if (s.way.boons[f] && s.parts.filter(q => q.shown && D.PARTS[q.id].family === f).length > 1) throw Error('two parts of a boon’s sign are in view');
  // The Dev count, where the Dev bar is open: one row a part, as the record has it.
  if (/class="counts"/.test(html)) {
    const rows = html.match(/<tr><td>[^<]*<\/td>(<td>\d+<\/td>){5}<\/tr>/g) || [];
    if (rows.length !== Object.keys(D.PARTS).length) throw Error('the Dev count does not have one row for each part');
    Object.keys(D.PARTS).forEach((id, i) => {
      const c = s.way.count[id] || {}, want = ['offered', 'taken', 'shown', 'used', 'broke'].map(k => c[k] || 0).join(',');
      if ((rows[i].match(/<td>(\d+)<\/td>/g) || []).map(x => x.replace(/\D/g, '')).join(',') !== want) throw Error(`the Dev count is wrong for ${id}`);
    });
  }
  // A bond is drawn from both ends.
  for (const p of s.parts) if (p.bind && !s.over && !html.includes(`data-part="${p.uid}" data-bond="${p.bind}"`)) throw Error('a bound part does not say what it is bound to');
  // The System never waits for an answer. A test, its result and the end of a run are its screens.
  const system = s.over || ['setup', 'act', 'result'].includes(s.phase);
  if (system && !/class="overlay"/.test(html)) {
    // The Dev bar is a test tool, not a System screen.
    const m2 = html.replace(/<div class="devbar">[\s\S]*?<\/div>/, '').match(/<button[^>]*>\s*(yes|no)\b[^<]*/i) || html.match(/offer-box|the offer/i);
    if (m2) throw Error(`a System screen asks for an answer: ${m2[0]}`);
  }
  if (!s.practice && !s.turning && !s.sign && !has(/id="channel"/)) throw Error('missing Body channel');
  if (!D.RULES.inbox && /data-ui="inbox"/.test(html)) throw Error('the thread shows with the inbox off');
}
// Loading the page again with what the browser holds must bring back the same run and the same hidden record.
function reload(showOn) {
  const keep = ['run', 'way', 'kept', 'bodies'].map(k => store['plebtown-pt050-' + k]);
  load(showOn ? '?show=1' : '');
  const now = ['run', 'way', 'kept', 'bodies'].map(k => store['plebtown-pt050-' + k]);
  if (JSON.stringify(keep) !== JSON.stringify(now)) throw Error('a reload changed the run, what was spoken, the boons, the bond, the name or the thread');
  reloads += 1;
}
// Press the button for one engine action, the way the page offers it.
function press(a) {
  const key = a.key.replace(/"/g, '&quot;');
  const group = E.legalActions(state()).filter(x => x.key === a.key);
  const n = group.findIndex(x => JSON.stringify(x) === JSON.stringify(a));
  if (!app.innerHTML.includes(`data-key="${key}"`)) throw Error(`no button on the page for ${a.key} (${a.label}) in phase ${state().phase}`);
  if (a.pick) {
    click({key: unesc(key)});
    const target = a.target !== undefined ? a.target : a.uid;
    if (!app.innerHTML.includes(`data-pick="${target}"`)) throw Error(`no part to pick for ${a.key}`);
    click({pick: String(target)});
    if (a.heal && a.heal.length > 1) { if (!app.innerHTML.includes(`data-pick="${a.heal[1]}"`)) throw Error('no second part to pick for the Bud'); click({pick: String(a.heal[1])}); }
    return;
  }
  click({key: unesc(key), n: String(Math.max(0, n))});
}

test('each scheduled test at its Depth, visible and blind', t => {
  const assert = require('node:assert/strict');
  const ids = Object.keys(D.TESTS);
  function show(s) {
    store = {'plebtown-pt050-run': JSON.stringify(s)};
    load(''); look(false);
  }
  for (const [i,id] of ids.entries()) for (const step of (id==='harvest' ? [5] : [1,3])) for (const offload of [0,2]) {
    const s = E.newRun(7+i);
    const d = Math.floor(step / 2);
    if (d<2) {
      s.schedule[d] = id;
      s.schedule[1-d] = ids.find(k=>k!==id);
    }
    s.step = step-1;
    s.seen = s.schedule.slice(0,d+1).map(k=>'big:'+k);
    s.bills.offload = offload; s.doses=['insulation'];
    show(s);
    assert(app.innerHTML.includes(D.TESTS[id].cue));
    for(const k of s.schedule.slice(d+1)) assert(!app.innerHTML.includes(D.TESTS[k].name));
    s.step = step;
    E.apply(s,{type:'leave'});
    show(s);
    click({key:'begin'});look(false);reload(false);
    const t=state().test;
    assert.equal(t.variant,id);
    if(offload) {
      assert(!has(/class="checktoken/) || id==='pressure');
      assert(!has(/class="rolltoken/));
      // Changing the hidden outcome cannot change the rendered page.
      const clone=state(); show(clone); const first=app.innerHTML;
      Object.assign(clone.test,{aim:3,second:2,face:2,field:{1:-2,2:-2,3:1}});
      if(id==='stress')clone.test.strength=3;
      show(clone);assert.equal(app.innerHTML,first);
      show({...clone,test:t});
    }
    click({key:'hold'});look(false);
    assert(E.sees(state()));reload(false);
    press(E.legalActions(state()).find(a=>a.type==='dose'));look(false);
    if(state().test.turn===1)click({key:'end'});
    look(false);
    assert.equal(state().test.turn,2);
    assert.equal(state().test.strength===1||id==='stress',true);
    if(offload && id==='falling')assert(app.innerHTML.includes('Standing'));
  }
  t.diagnostic(screens + ' screens, ' + reloads + ' reloads');
});

function harvestPage(ids, prepare) {
  const s = E.practice(12,'harvest',7);
  s.parts = ids.map((id,i) => ({...s.parts[i], id, uid:i+1, cond:D.PARTS[id].cond, max:D.PARTS[id].cond}));
  s.test.market = [0,0,0,0];
  prepare(s);
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  click({key:'begin'});
}

// Only the hover handler needs a gauge and card selectors on the stand-in page.
function preview(key, pick) {
  const gNext = {}, gPre = {style:{}}, classes = {remove(){},add(){},toggle(){}};
  const gauge = {dataset:{q:E.quote(state()),target:25,max:33},classList:classes,
    querySelector:sel => sel==='.g-next'?gNext:gPre};
  app.classList=classes;
  app.querySelectorAll=()=>[];
  app.querySelector=sel=>sel==='.gauge'?gauge:null;
  hover({target:{closest:sel=>sel==='[data-key]'&&key?{dataset:{key}}:
    sel==='[data-pick]'&&pick?{dataset:{pick}}:null}});
  delete app.querySelector;
  delete app.classList;
  return gNext.textContent;
}

test('buttons show the total after the check, even when a positive roll breaks the part', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7,{layout:24});
  E.apply(s,{type:'leave'});
  E.apply(s,{type:'begin'});
  s.test.face = 1;
  s.test.aim = s.parts[0].uid;
  s.parts[0].cond = 1;
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  const before = state();
  A.equal(E.quote(before),11);
  A.match(app.innerHTML,/data-key="hold"[^>]*>Hold<span[^>]*>\+1<\/span><span class="forecast"[^>]*>→ 7</);
  A.match(app.innerHTML,/data-key="work:1"[^>]*>Work \+3<span class="forecast"[^>]*>→ 7</);
  A.match(app.innerHTML,/data-key="act:2"[^>]*>Guard \+1<span class="forecast ok"[^>]*>→ 13</);
  A.equal(preview('hold'),'→ 7');
  A.deepEqual(state(),before);
  click({key:'hold'});
  A.equal(state().test.quotes[1],7);
});

test('Harvest hover includes collection with or without responses and never commits a choice', () => {
  const A=require('node:assert/strict');
  for(const blind of [false,true]) for(const response of [false,true]) {
    harvestPage(['payroll','eye'],s=>{
      s.parts[1].changes=['certified'];
      s.doses=response?['insulation']:[];
      s.bills.offload=blind?2:0;
    });
    const before=state();
    A.equal(has(/Currently targeting Leveraged Eye/),!blind);
    A.equal(has(/class="forecast/),!blind);
    A.equal(preview('work:1'),blind?'':'→ 6');
    A.deepEqual(state(),before);
    click({key:'work:1'});
    if(response) {
      A.ok(has(/Currently targeting Payroll Spool/));
      reload(false);
      A.match(app.innerHTML,/data-key="end"[^>]*>End turn<span class="forecast"[^>]*>→ 6</);
      A.equal(preview('end'),'→ 6');
      A.equal(preview('dose:0'),'');
      click({key:'end'});
    }
    A.equal(state().test.quotes[1],6);
    A.equal(has(/Check hidden/),blind);
  }
  harvestPage(['testament','eye','bud'],s=>{s.doses=['insulation'];});
  A.equal(preview('act:1'),'');
  click({key:'act:1'});
  A.match(app.innerHTML,/data-pick="2"[^>]*>[\s\S]*?class="name">Leveraged Eye<span class="forecast"[^>]*>→ 3</);
  A.equal(preview(null,'2'),'→ 3');
  A.equal(state().parts.length,3);
  harvestPage(['eye','bud'],s=>{s.bills.debt=3;});
  A.equal(preview('work:1'),'');
  click({key:'work:1'});
  A.equal(E.quote(state()),7);
  A.equal(state().over.why,'Debt reached its limit.');
});

test('only empty forced turns advance automatically, scoring and logging each result once', () => {
  const A=require('node:assert/strict'), L=require('../game/testlog');
  for (const withPart of [false,true]) {
    harvestPage(['eye'],s=>{if(!withPart) s.parts[0].cond=0;});
    if(withPart) click({key:'hold'});
    const s=state();
    A.deepEqual(s.test.quotes,[withPart?4:0,0,0,0,0]);
    A.equal(s.test.result.quote,0);
    A.equal(s.log.filter(l=>/^Turn \d\./.test(l.text)).length,4);
    reload(false);
    A.equal(L.read().length,1);
    const [row]=L.read();
    A.equal(row.outcome,'miss');
    A.equal(row.taken,withPart?1:0);
    A.deepEqual(row.parts,withPart?['eye']:[]);
  }
  harvestPage(['eye','payroll'],s=>{s.parts[0].cond=0;s.parts[1].shown=false;});
  A.ok(has(/Bring out/));
  click({key:'show:2'});
  A.equal(state().test.aim,2);
  harvestPage(['eye'],s=>{s.parts[0].cond=0;s.doses=['recovery'];});
  A.equal(state().test.turn,1);
  click({key:'dose:0'});
  click({pick:'1'});
  A.equal(state().test.aim,1);
  harvestPage(['eye'],s=>{s.parts[0].boon='ghost';s.test.market[0]=2;});
  A.equal(state().test.turn,1);
  A.ok(has(/nowhere to land/));
  A.ok(!has(/rolltoken [a-z]+ rest/));
});

test('the final name and the saved tag render alike across a new body and reload', () => {
  const assert = require('node:assert/strict');
  const s = E.newRun(7);
  s.parts[0].boon = 'ghost';
  s.parts[1].boon = 'glitch';
  s.parts[2].boon = 'occult';
  s.parts[1].bind = s.parts[2].uid;
  s.parts[2].bind = s.parts[1].uid;
  s.bills.debt = 3;
  E.apply(s, {type:'leave'});
  E.apply(s, {type:'begin'});
  E.apply(s, E.legalActions(s).find(a => a.type === 'work'));
  store = {'plebtown-pt050-run': JSON.stringify(s)};
  load('');
  assert.ok(!has(/The System calls you/));
  click({ui:'chat'});
  look(false);
  const finalName = app.innerHTML.match(/<span class="nm">(.*?)<\/span><\/div>/)[1];
  assert.ok(finalName.includes('class="gap"'));
  assert.ok(!finalName.includes(D.PARTS.eye.word));
  assert.ok(finalName.includes(D.PARTS.governor.word + ' ' + D.PARTS.governor.word + D.PARTS.testament.word));
  const next = E.newRun(6, {bodies:s.bodies, runs:1});
  store = {'plebtown-pt050-run': JSON.stringify(next)};
  load('');
  assert.ok(stageOf(app.innerHTML).includes('<b>' + finalName + '</b>'));
  const html = app.innerHTML;
  load('');
  assert.equal(app.innerHTML, html);
  click({key:'walk'});
  load('');
  assert.equal(state().phase, 'stop');
  assert.equal(state().bodies[0].read, true);
  assert.ok(!has(/class="oldbody"/));
});

test('legacy and incomplete tags stay as recorded, and all tag content is escaped', () => {
  const assert = require('node:assert/strict');
  for (const [fields, expected] of [
    [{}, 'It has no tag.'],
    [{name:'<old>&', why:'<cause>', run:'<run>'}, '&lt;old&gt;&amp;'],
    [{tag:'<plain>'}, '&lt;plain&gt;'],
    [{name:'Old', tag:{words:17}}, '<b>Old</b>'],
    [{tag:{title:'<title>',words:[['<word>']],standing:'<risk>'}}, '&lt;word&gt;']
  ]) {
    const s = E.newRun(7, {bodies:[{id:'old',step:0,...fields}]});
    store = {'plebtown-pt050-run': JSON.stringify(s)};
    load('');
    const stage = stageOf(app.innerHTML);
    assert.ok(stage.includes(expected));
    assert.doesNotMatch(stage, /undefined|<old>|<run>|<cause>|<title>|<word>|<risk>/);
    click({key:'walk'});
    assert.deepEqual(state().bodies, s.bodies);
  }
});

test('help reveals reserve, repeat and bill details as encountered', () => {
  const assert = require('node:assert/strict');
  const s = E.newRun(7);
  store = {'plebtown-pt050-run': JSON.stringify(s)};
  load('');
  click({ui:'panel'});
  assert.ok(has(/Hold puts the roll/));
  assert.ok(has(/Any bill at 4/));
  assert.ok(!has(/Escape leaves|four-turn final|first five passes/));
  assert.ok(has(/Carried parts give/));
  assert.ok(!has(/Each extra use|Each turn you start/));
  assert.ok(!JSON.parse(store['plebtown-pt050-known']).seen.carry);
  store['plebtown-pt050-known'] = JSON.stringify({seen:{carry:true,again:true,'bill:offload':true,ask:true,level:true}});
  load('');
  click({ui:'panel'});
  assert.ok(has(/Carried parts give/));
  assert.ok(has(/Each extra use/));
  assert.ok(has(/Each turn you start/));
  assert.ok(!has(/The ask|Parts grow/));
});

test('Valve pays once for Insulation and the protected turn cannot use a second dose', () => {
  const assert = require('node:assert/strict');
  harvestPage(['valve','eye'], s => { s.doses = ['insulation','insulation']; });
  click({key:'free:1'});
  assert.ok(has(/Valve covers 1 Load/));
  assert.equal(E.legalActions(state()).find(a => a.type === 'dose').cost, 'Valve pays 1 Condition');
  click({key:'dose:0'});
  assert.equal(state().bills.load, 0);
  assert.equal(state().parts[0].cond, D.PARTS.valve.cond - 1);
  assert.ok(has(/Already protected this turn/));
  assert.ok(!E.legalActions(state()).some(a => a.type === 'dose'));
  click({key:'hold'});
  assert.equal(state().test.turn, 2);
  assert.equal(E.legalActions(state()).find(a => a.type === 'dose').cost, '+1 Load');
});

test('the optional channel keeps the result, resumes a draft, and leaves a single record', () => {
  const A = require('node:assert/strict');
  const L = require('../game/testlog');
  const s = E.newRun(7,{layout:24});
  s.step = 1;
  E.apply(s,{type:'leave'});
  for(const p of s.parts)p.cond=0;
  store = {[L.SAVE]:JSON.stringify(s)};
  load('');
  click({key:'begin'});
  const frozen = state();
  A.equal(frozen.over.kind,'fall');
  // Welcome, fall and the unopened question.
  A.ok(has(/class="badge unread" aria-hidden="true">3</));
  A.ok(has(/class="chat-button can-reply new-question"[^>]*>[\s\S]*?<\/svg>Reply/));
  A.ok(has(/aria-label="Reply to new message · 2 unread system notices"/));
  A.ok(has(/aria-expanded="false"/));
  A.ok(!has(/Choose a track|Message from an unknown sender|id="thread"/));
  reload(false);
  A.equal(state().way.channel.pending.read,false);
  const choose = (type,id) => press(E.legalActions(state()).find(a=>a.type===type && a.id===id));
  click({ui:'chat'});
  A.ok(has(/<dialog class="chat-window" id="channel"/));
  A.ok(has(/aria-label="Close messages"/));
  A.ok(has(/role="log" aria-label="Messages"/));
  A.ok(!has(/class="badge unread"/));
  A.ok(!has(/Message from an unknown sender/));
  A.ok(has(/Choose a track/));
  A.ok(has(/Only the final reply advances a track/));
  choose('reply',2);
  const draft=state();
  click({ui:'chat'});
  A.deepEqual(state(),draft);
  A.ok(!has(/id="thread"|data-key="reply/));
  reload(false);
  A.ok(has(/class="chat-button can-reply"[^>]*>[\s\S]*?<\/svg>Reply/));
  A.ok(!has(/class="badge unread"/));
  click({ui:'chat'});
  A.ok(has(/Reply 2 of 3/));
  A.ok(has(/Missed: 0 against 13/));
  choose('later','');
  A.ok(has(/aria-label="Reply to pending message"/));
  A.ok(!has(/id="thread"/));
  click({ui:'chat'});
  A.ok(!has(/Ask the assistant|Channel history/));
  A.equal(app.innerHTML.match(/Choose a track/g).length,1);
  choose('reply',0);
  A.ok(has(/Reply 3 of 3 · Final choice/));
  A.ok(!has(/Boon progress/));
  choose('reply',1);
  reload(false);
  A.ok(!has(/class="badge |can-reply/));
  click({ui:'chat'});
  A.ok(has(/Boon progress/));
  A.ok(has(/1 of 2 exchanges/));
  A.ok(has(/Ghost advanced/));
  A.ok(!has(/1 unread|Reply pending/));
  A.equal(app.innerHTML.match(/class="message you/g).length,3);
  A.equal(app.innerHTML.match(/Choose a track/g).length,1);
  A.ok(!has(/Glitch advanced|Mask advanced/));
  A.equal(L.read().length,1);
  A.deepEqual(state().bodies,frozen.bodies);
  A.deepEqual(state().test,frozen.test);
  A.equal(state().rng,frozen.rng);
  click({ui:'new'});
  A.equal(state().run,2);
  A.ok(!has(/Unrecognized communication/));
  click({ui:'chat'});
  A.ok(has(/Unrecognized communication/));
  A.ok(!has(/Message from an unknown sender/));
  A.ok(!has(/A turning/));
  A.ok(!has(/First time/));
  A.ok(!has(/Entity/));
});

test('escape keeps the final receipt and closes an unread channel', () => {
  const A = require('node:assert/strict');
  const s=E.newRun(7);
  s.step=1;
  fall(s);
  const next=E.newRun(7,{runs:1,way:s.way});
  next.step=5;
  E.apply(next,{type:'leave'});
  E.apply(next,{type:'begin'});
  for(const p of next.parts)p.bonus=50;
  next.test.turn=4;
  E.apply(next,{type:'hold'});
  E.apply(next,{type:'end-turn'});
  A.ok(next.over.win);
  store={'plebtown-pt050-run':JSON.stringify(next)};
  load('');
  look(false);
  A.ok(!has(/can-reply|new-question/));
  A.ok(has(/Harvest <strong>\d+ \/ 25/));
  A.ok(!has(/id="thread"/));
  click({ui:'chat'});
  A.ok(has(/unread message from Body 1/));
  A.ok(!has(/Read message/));
  A.deepEqual(state(),E.clone(next));
});

test('a run-only save carries the exact pending question, offered menu and bodies through a wake',()=>{
  const A=require('node:assert/strict');
  const s=E.newRun(7,{layout:24,runs:2});
  s.step=1;
  fall(s);
  E.apply(s,E.legalActions(s).find(a=>a.type==='read'));
  const p=s.way.channel.pending;
  p.prompt.text='Previous question';
  p.menu[1].line.text='Earlier wording';
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  click({ui:'new'});
  A.equal(state().run,4);
  A.deepEqual(state().bodies,s.bodies);
  A.ok(!has(/Previous question/));
  click({ui:'chat'});
  A.ok(has(/Previous question/));
  A.ok(has(/Earlier wording/));
  A.deepEqual(state().way.channel.pending.menu,p.menu);
  reload(false);
  click({ui:'chat'});
  A.ok(has(/Previous question/));
});
test('a stale tab cannot overwrite a newer reply or silently apply an old button',()=>{
  const A=require('node:assert/strict');
  const s=E.newRun(7,{layout:24});
  s.step=1;
  fall(s);
  E.apply(s,E.legalActions(s).find(a=>a.type==='read'));
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  click({ui:'chat'});
  const replies=E.legalActions(s).filter(a=>a.type==='reply');
  E.apply(s,replies[2]);
  const newer=store['plebtown-pt050-run']=JSON.stringify(s);
  click({key:replies[0].key});
  A.equal(store['plebtown-pt050-run'],newer);
  A.ok(has(/Reply 2 of 3/));
  A.ok(has(/class="message you"[\s\S]*?<div class="message-text">Glitch<\/div>/));
});
test('older wins retain the saved result but hide the obsolete reward and permission line',()=>{
  const A=require('node:assert/strict');
  const s=E.newRun(7);
  s.step=5;
  s.over={kind:'win',win:true};
  s.test={variant:"harvest",result:{pass:true,quote:25,target:25,lines:[{text:'Payout: 3 Credit.'}]}};
  const old={id:'escape',text:'You may leave.',position:0};
  s.way.channel.notice=old;
  s.way.channel.assistant.push(old);
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  look(false);
  A.ok(has(/25 \/ 25/));
  A.ok(has(/Review run/));
  load('?show=1');
  A.ok(has(/Conversation trace/));
  A.deepEqual(state(),s);
});

test('the conversation starts quietly, including when resuming a saved wake notice',()=>{
  const A=require('node:assert/strict');
  const s=E.newRun(7);
  const old={id:'wake.3',text:'Three places open.',position:0};
  s.way.channel.notice=old;
  s.way.channel.assistant=[old];
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  A.ok(has(/<header[\s\S]*data-ui="chat"/));
  A.ok(!has(/class="badge |The System calls you|<aside/));
  click({ui:'chat'});
  A.ok(has(/class="message system"><div class="namebox"/));
  A.equal(app.innerHTML.match(/The System calls you/g).length,1);
  A.ok(!has(/Three places open|Ask the assistant|System assistant/));
  click({ui:'chat'});
  click({ui:'panel'});
  A.ok(!has(/Pass tests 2 and 4|A fourth place|A fifth place/));
  A.deepEqual(state(),s);
});
test('message order follows opening and reply bodies with no duplicated question or receipt',()=>{
  const A=require('node:assert/strict');
  const first=E.newRun(7,{layout:24});
  first.step=1;
  fall(first);
  const second=E.newRun(7,{way:first.way,runs:1});
  const pick=(s,type,id)=>E.apply(s,E.legalActions(s).find(a=>a.type===type && a.id===id));
  pick(second,'read','');
  pick(second,'reply',2);
  second.step=1;
  fall(second);
  pick(second,'reply',0);
  store={'plebtown-pt050-run':JSON.stringify(second)};
  load('');
  click({ui:'chat'});
  A.match(strip(app.innerHTML),/Body 2[\s\S]*Sent in Body 1[\s\S]*Choose a track[\s\S]*Glitch[\s\S]*Your body gave out before your work ethic did[\s\S]*Mask/);
  const third=E.newRun(7,{way:second.way,runs:2});
  store={'plebtown-pt050-run':JSON.stringify(third)};
  load('');
  click({ui:'chat'});
  press(E.legalActions(third).find(a=>a.type==='reply' && a.id===1));
  reload(false);
  click({ui:'chat'});
  A.match(strip(app.innerHTML),/Body 2[\s\S]*Glitch[\s\S]*Mask[\s\S]*Body 3[\s\S]*Ghost · Start/);
  A.doesNotMatch(app.innerHTML,/Your body gave out before your work ethic did/);
  A.equal(app.innerHTML.match(/Ghost · Start/g).length,1);
  A.equal(app.innerHTML.match(/Choose a track/g).length,1);
});

test('a system notice keeps a delayed reply visible without counting it twice',()=>{
  const A=require('node:assert/strict');
  const s=E.newRun(7,{layout:24});
  s.step=1;
  fall(s);
  const act=type=>E.apply(s,E.legalActions(s).find(a=>a.type===type));
  act('read');
  act('reply');
  act('later');
  s.noticesSeen=s.way.channel.assistant.length-1;
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  A.ok(has(/class="chat-button can-reply"/));
  A.ok(has(/aria-label="Reply to pending message · 1 unread system notice"/));
  A.ok(has(/class="badge unread" aria-hidden="true">1</));
  click({ui:'chat'});
  A.ok(has(/Reply 2 of 3/));
  click({ui:'chat'});
  A.ok(has(/class="chat-button can-reply"/));
  A.ok(!has(/badge unread|new-question/));
});

test('an assistant notice lights the chat icon once, then stays read across reloads',()=>{
  const A=require('node:assert/strict');
  const s=E.newRun(7);
  s.step=1;
  E.apply(s,{type:'leave'});
  E.apply(s,{type:'begin'});
  s.test.turn=s.test.turns;
  for(const part of s.parts)part.bonus=50;
  E.apply(s,{type:'hold'});
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  click({key:'end'});
  const before=state();
  A.ok(before.test.result.pass);
  A.ok(has(/class="badge unread" aria-hidden="true">2</));
  A.ok(!has(/Congratulations on your promotion/));
  click({ui:'chat'});
  A.ok(has(/Congratulations on your promotion/));
  A.deepEqual(state().test,before.test);
  A.equal(state().rng,before.rng);
  click({ui:'chat'});
  reload(false);
  A.ok(!has(/class="badge unread"|Congratulations on your promotion/));
  A.ok(has(/data-ui="chat"/));
});

test('the System welcomes the player without repeating rules',()=>{
  const A=require('node:assert/strict');
  const s=E.newRun(7);
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  A.ok(has(/aria-haspopup="dialog"/));
  A.ok(has(/class="badge unread" aria-hidden="true">1</));
  A.ok(has(/aria-label="Open messages · 1 unread system notice"/));
  A.ok(has(/class="chat-button system-notice"/));
  A.ok(!has(/can-reply/));
  A.ok(!has(/First time|CEO of your own body|data-ui="dismiss"/));
  click({ui:'chat'});
  A.ok(has(/<dialog class="chat-window"[\s\S]*The System[\s\S]*CEO of your own body/));
  click({ui:'chat'});
  reload(false);
  A.ok(!has(/class="badge unread"|CEO of your own body/));
  click({ui:'chat'});
  A.equal(app.innerHTML.match(/CEO of your own body/g).length,1);
  A.deepEqual(state().way.channel.transcript,[]);
  A.deepEqual(state().way.channel.talk,s.way.channel.talk);
});

test('an active version 50 banner moves to assistant history once with its saved text',()=>{
  const A=require('node:assert/strict');
  const s=E.newRun(7);
  s.step=1;
  const c=s.way.channel;
  c.assistant=[];
  c.tips.big=true;
  c.tip={id:'tip.big',text:'Original big test tip.'};
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  reload(false);
  A.ok(has(/class="badge unread"/));
  A.ok(!has(/Original big test tip|First time|data-ui="dismiss"/));
  click({ui:'chat'});
  A.equal(app.innerHTML.match(/Original big test tip/g).length,1);
  A.deepEqual(state().way.channel.assistant,[{...c.tip,position:0}]);
  A.equal(state().way.channel.tip,undefined);
  A.equal(state().rng,s.rng);
  reload(false);
  A.ok(!has(/class="badge unread"/));
  click({ui:'chat'});
  A.equal(app.innerHTML.match(/Original big test tip/g).length,1);
});

test('a reply marks the map immediately and a reserve cannot inflate the working count', () => {
  const assert = require('node:assert/strict');
  const s = E.newRun(7,{layout:24});
  E.apply(s,E.legalActions(s).find(a => a.type === 'get'));
  s.step = 1;
  fall(s);
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  assert.ok(has(/In view<\/span><span class="n">3 of 3 working/));
  click({ui:'chat'});
  const known = () => JSON.parse(store['plebtown-pt050-known']);
  assert.ok(!known().seen.reply);
  press(E.legalActions(state()).find(a => a.type === 'reply' && a.id === 2));
  assert.ok(known().recent.includes('reply'));
  assert.equal(state().way.channel.talk.history.length,0);
});

test('a fresh game reveals the actual body and heap before the first test, without changing the deal', () => {
  const A = require('node:assert/strict');
  store = {};
  load('');
  const original = state();
  delete original.intro;
  A.ok(has(/You have a body/));
  A.ok(!has(/data-key=|class="path"|Harvest|Credit|Messages/));
  const known = () => JSON.parse(store['plebtown-pt050-known']);
  A.deepEqual(known().seen,{});
  reload(false);
  click({ui:'inspect'});
  reload(false);
  for (const p of original.parts) A.ok(app.innerHTML.includes(E.def(p).name));
  A.ok(app.innerHTML.includes('<em>' + E.quote(original) + '</em>'));
  A.equal(state().intro,'parts');
  click({ui:'heap'});
  reload(false);
  const dealt = state();
  delete dealt.intro;
  A.deepEqual(dealt,original);
  A.deepEqual(known().recent,['stop:heap']);
  A.ok(!has(/class="meters"/));
  A.ok(!has(/class="path"|Show full road|class="outlook"/));
  A.ok(!Object.keys(known().seen).some(key => key.startsWith('bill:')));
  const pins = () => {
    click({ui:'panel'});
    const ids = [...app.innerHTML.matchAll(/data-pin="(\w+)"/g)].map(m=>m[1]);
    click({ui:'close'});
    return ids;
  };
  A.ok(!has(/Skip intro/));
  A.deepEqual(pins(),['you','stops','parts']);
  click({key:'leave'});
  const preview = meterNames().length ? ['bills'] : [];
  A.deepEqual(pins(),['you','stops','parts','tests',...preview,'system','name']);
  A.ok(!Object.keys(known().seen).some(key => key.startsWith('bill:')));
  click({key:'begin'});
  A.ok(pins().includes('market') && pins().includes('checks'));
  A.ok(!known().seen['big:'+original.schedule[0]]);
  const turn = state();
  A.ok(!has(/Skip intro/));
  click({ui:'full'}); // stale click from the waking screen
  A.deepEqual(state(),turn);
  A.ok(!known().seen['big:'+turn.schedule[0]]);
  A.ok(!has(/class="path"|Show full road/));
  A.ok(!pins().includes('road'));
});

test('skipping the introduction keeps the deal and does not replay it on a retry', () => {
  const A = require('node:assert/strict');
  store = {};
  load('');
  const s = state();
  delete s.intro;
  click({ui:'full'});
  A.deepEqual(state(),s);
  click({ui:'new'});
  A.equal(state().run,1);
  A.ok(!has(/class="path"|Show full road/));
  A.ok(!has(/class="meters"/));
  A.equal(state().intro,undefined);
  reload(false);
  A.ok(!has(/Skip intro/));
});

test('an unused meter stays hidden after a pass or fall', () => {
  const A = require('node:assert/strict');
  for (const pass of [false,true]) {
    const s = E.newRun(7);
    E.apply(s,{type:'leave'});
    E.apply(s,{type:'begin'});
    s.intro = 'play';
    s.test.turn = s.test.turns;
    for (const p of s.parts) p.bonus = pass ? 50 : -50;
    store = {'plebtown-pt050-run':JSON.stringify(s)};
    load('');
    click({key:'hold'});
    if (has(/data-key="end-turn"/)) click({key:'end-turn'});
    A.equal(state().test.result.pass,pass);
    A.equal(state().intro,undefined);
    A.equal(Boolean(state().way.channel.pending),!pass);
    reload(false);
    A.ok(!has(/class="path"|Show full road/));
    A.ok(!has(/class="meters"/));
  }
});

test('only a new game replays the introduction, even with Dev remembered', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7);
  fall(s);
  store = {'plebtown-pt050-run':JSON.stringify(s),'plebtown-pt050-dev':'on'};
  load('');
  click({ui:'new'});
  A.equal(state().run,2);
  A.equal(state().intro,undefined);
  A.ok(!has(/class="path"|Show full road/));
  A.deepEqual(meterNames(),['Load']);
  const win = state();
  win.over = {kind:'win',win:true};
  store['plebtown-pt050-run'] = JSON.stringify(win);
  load('');
  A.ok(has(/data-ui="newgame"/));
  click({ui:'newgame'});
  A.equal(state().run,1);
  A.equal(state().intro,'wake');
  A.ok(has(/You have a body/));
  click({ui:'inspect'});
  A.ok(has(/Skip intro/));
  A.ok(!has(/class="devbar"/));
  click({ui:'full'});
  A.ok(has(/class="devbar"/));
});

test('the opening recap focuses on three rules and leaves the other discoveries on the map', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7);
  s.intro = 'play';
  for (const p of s.parts) p.bonus=20;
  store = {'plebtown-pt050-run':JSON.stringify(s),'plebtown-pt050-known':JSON.stringify({
    seen:{'stop:heap':true},recent:['stop:heap'],arrivals:['stop:heap'],fresh:1
  })};
  load('');
  for (const key of ['get:0','leave','begin','work:1']) {
    click({key});
    A.ok(!has(/class="discoveries"/));
  }
  reload(false);
  A.ok(!has(/class="discoveries"/));
  for (let i=0; i<6 && !state().test.result; i++) {
    A.ok(!has(/class="discoveries"/));
    click({key:has(/data-key="end"/) ? 'end' : 'hold'});
  }
  A.ok(state().test.result.pass);
  A.equal((app.innerHTML.match(/class="discoveries"/g) || []).length,1);
  const basics = ['tests','market','checks'];
  A.deepEqual([...app.innerHTML.matchAll(/data-clue="([^"]+)"/g)].map(m=>m[1]),basics);
  const known = JSON.parse(store['plebtown-pt050-known']);
  A.deepEqual(known.arrivals,basics);
  for (const key of ['stop:heap','carry','system','bill:debt','pay']) A.ok(known.recent.includes(key),key);
  A.ok(!known.seen.again);
  A.ok(!has(/class="outlook"|data-clue="big:|four-turn final/));
  reload(false);
  A.ok(has(/class="discoveries"/));
});

test('closing a conversation after a loss never triggers a second recap', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7,{layout:24});
  fall(s);
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  A.ok(!has(/class="discoveries"/));
  click({ui:'chat'});
  A.ok(has(/id="question"/) && !has(/class="discoveries"/));
  click({ui:'chat'});
  A.ok(!has(/class="discoveries"/));
  A.ok(!has(/id="question"/));
});

function meterNames() {
  return [...app.innerHTML.matchAll(/<button class="stat bill[^"]*"[^>]*><span class="k">([^<]+)/g)].map(m=>m[1]);
}

test('the test previews working costs, then keeps only bills the player has incurred', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7);
  s.intro = 'play';
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  A.deepEqual(meterNames(),[]);
  click({key:'get:0'}); // Cortex is carried.
  A.deepEqual(meterNames(),[]);
  click({key:'leave'});
  A.deepEqual(meterNames(),['Debt']);
  click({key:'begin'});
  A.deepEqual(meterNames(),['Debt']);
  const known = () => JSON.parse(store['plebtown-pt050-known']).seen;
  A.ok(!known()['bill:debt'] && !known()['bill:offload']);
  click({key:'work:1'});
  A.ok(known()['bill:debt']);
  click({ui:'new'});
  reload(false);
  A.equal(state().bills.debt,0);
  A.deepEqual(meterNames(),['Debt']);
});

test('an unused cost previews only during a test, including doses and free actions', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7);
  E.apply(s,{type:'leave'});
  const show = () => {
    store = {'plebtown-pt050-run':JSON.stringify(s)};
    load('');
    return meterNames();
  };
  s.parts[0].cond=0;
  s.parts[1].id='cortex';
  A.deepEqual(show(),['Offload']);
  s.doses=['insulation'];
  A.deepEqual(show(),['Offload','Load']);
  s.doses=[];
  s.parts[2].id='lung';
  A.deepEqual(show(),['Offload','Load']);
  s.parts[0].cond=1;
  A.deepEqual(show(),['Debt','Offload','Load']);
  s.parts[1].shown=false;
  A.deepEqual(show(),['Debt','Load']);
  s.bills.offload=2;
  A.deepEqual(show(),['Debt','Offload','Load']);
});

test('only the paid stop actions preview a bill, and paying off a bill keeps its meter', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7);
  s.parts[0].id='transit';
  const visit = id => {
    s.stop.thing={kind:'supply',id};
    store = {'plebtown-pt050-run':JSON.stringify(s)};
    load('');
  };
  visit('clinic');
  A.ok(has(/data-key="route:1"/));
  A.deepEqual(meterNames(),[]);
  visit('desk');
  A.deepEqual(meterNames(),['Offload']);
  visit('lender');
  A.deepEqual(meterNames(),['Debt']);
  click({key:'borrow'});
  click({key:'repay:debt'});
  A.equal(state().bills.debt,0);
  click({key:'leave'});
  reload(false);
  A.deepEqual(meterNames(),['Debt']);
});

test('both route menus describe destinations and Replace stop keeps its price and discovery key', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7);
  s.step = 1;
  s.parts[0].id = 'transit';
  s.stop.thing = {kind:'supply', id:'desk'};
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  const options = [...app.innerHTML.matchAll(/data-key="(route(?::1)?)"[^>]*>([^<]+)<small>([^<]+)<\/small>/g)];
  const paid = ['Clinic','Lender','Dispensary','Certifier'];
  for (const key of ['route','route:1']) {
    const menu = options.filter(m=>m[1]===key);
    A.deepEqual(menu.map(m=>m[2]),key==='route' ? paid : [...paid,'Assistant’s desk']);
    A.ok(menu.every(m=>m[3].trim() && !m[3].includes('undefined')));
  }
  A.match(app.innerHTML,/data-key="look"[^>]*>Replace stop <span class="cost">1 Credit/);
  click({key:'look'});
  A.equal(state().stop.looks,1);
  A.equal(state().credit,s.credit-1);
  A.ok(state().seen.includes('look'));
  A.ok(has(/Replacement 1 \/ 2/));
  click({ui:'panel'});
  A.ok(has(/Replace stop/) && !has(/Look again/));
  s.credit = 0;
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  A.match(app.innerHTML,/disabled>Replace stop <span class="cost">1 Credit/);
});

test('the stop, map and setup agree after a swap with temporary value left on a save', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7);
  s.step = 2;
  s.parts = ['payroll','plate','cortex','furnace'].map((id,i) => ({
    ...s.parts[i%3], id, uid:i+1, shown:i<3, temp:[5,0,-1,0][i]
  }));
  s.nextUid = 5;
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  const checkTotal = () => {
    A.equal(E.quote(state()),12);
    A.ok(has(/>Value<\/span><span class="v">12</));
    click({ui:'panel'});
    A.ok(has(/parts in view are worth 12/));
    click({ui:'close'});
  };
  checkTotal();
  press(E.legalActions(state()).find(a=>a.type==='swap' && a.target===1));
  reload(false);
  checkTotal();
  click({key:'leave'});
  A.ok(has(/data-q="12" data-target="17"/));
  A.ok(state().parts.every(p=>p.temp===0));
  s.parts[1].bonus=3;
  A.equal(E.quote(s),15);
  s.parts[0].cond=0;
  A.equal(E.quote(s),11);
});

test('the first use explains repeat wear even when the part cannot be used twice', () => {
  const A = require('node:assert/strict');
  const s = E.newRun(7);
  s.parts[0].id='furnace';
  s.parts[0].max=4;
  s.parts[0].cond=3;
  s.parts[1].id='plate';
  E.apply(s,{type:'leave'});
  E.apply(s,{type:'begin'});
  s.test.face=0;
  s.test.aim=2;
  store = {'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  A.ok(has(/\+3 value this test/));
  A.ok(!has(/repeat-hint/));
  click({key:'work:1'});
  reload(false);
  A.equal(state().parts[0].cond,2);
  A.ok(!has(/repeat-hint|Leave at least 1/));
  click({ui:'panel'});
  A.ok(has(/Each extra use in the same test costs 1 extra Condition/));
  click({ui:'close'});
  A.ok(has(/Too worn to use again/));
  A.ok(!has(/data-key="work:1"/));
  A.ok(!state().seen.includes('again'));
});

test('stop and dose costs are explained before commitment and the dose leaves Hold available', () => {
  const A = require('node:assert/strict');
  const s=E.newRun(7);
  s.step=2;
  s.stop.thing={kind:'supply',id:'dispensary',offers:['insulation','redline','recovery']};
  store={'plebtown-pt050-run':JSON.stringify(s)};
  load('');
  A.ok(!has(/action-hint|may find nothing/));
  click({ui:'panel'});
  A.ok(has(/You leave the old place and may find nothing/));
  A.ok(has(/Taking a dose costs 1 Load and leaves your action available/));
  click({ui:'close'});
  A.ok(!state().seen.includes('look'));
  click({key:'buy:0'});
  click({key:'leave'});
  A.ok(has(/data-ui="meter" data-b="load" aria-haspopup="dialog"/));
  A.ok(!has(/bill-help|Pay off 1 at the Dispensary/));
  const before = state();
  click({ui:'meter',b:'load'});
  A.ok(has(/data-pin="bills"/) && has(/Pay off 1 at the Dispensary/));
  click({ui:'close'});
  A.deepEqual(state(),before);
  A.ok(!JSON.parse(store['plebtown-pt050-known']).seen['bill:load']);
  click({key:'begin'});
  A.ok(!has(/The roll goes to|The check still happens/));
  click({key:'dose:0'});
  A.ok(!has(/action-hint/));
  A.ok(has(/data-key="hold"/));
  A.equal(state().test.played,false);
});

test('Hold respects Open Market and concealed targets', () => {
  const A = require('node:assert/strict');
  for (const blind of [true,false]) {
    const s=E.newRun(7);
    if (blind) s.bills.offload=2;
    else { s.step=1; s.schedule[0]='open'; }
    E.apply(s,{type:'leave'});
    E.apply(s,{type:'begin'});
    store={'plebtown-pt050-run':JSON.stringify(s)};
    load('');
    A.ok(!has(/action-hint|Hold puts the roll/));
    click({ui:'panel'});
    A.ok(blind ? has(/Hold puts the roll on the first target, if any/) : has(/Each working part in view takes its own roll/));
  }
});

test('an ordinary turn keeps the full account folded and shows only settled outcomes and net pay', () => {
  const A = require('node:assert/strict');
  for (const debt of [0,2]) {
    const s = E.newRun(7);
    s.parts[0].bonus = 2;
    s.bills.debt = debt;
    E.apply(s,{type:'leave'});
    E.apply(s,{type:'begin'});
    Object.assign(s.test,{turn:3,quotes:[13,13,13],face:-2,aim:2});
    store = {'plebtown-pt050-run':JSON.stringify(s)};
    load('');
    click({key:'act:2'});
    if (state().phase === 'act') click({key:'end'});
    reload(false);
    const [visible, history] = stageOf(app.innerHTML).split('<div class="log"');
    A.match(visible,/<details class="logfold"><summary>/);
    A.match(strip(visible),/T3\s+−2\s+→ Continuity Governor · Check stopped/);
    A.match(visible,debt ? /Passed · \+2 Credit \(−1 to Lender\)/ : /Passed · \+3 Credit/);
    A.doesNotMatch(visible,/The market roll was|against 12|Payout:/);
    A.match(history,/The market roll was −2. It landed on Continuity Governor./);
    A.match(history,/Continuity Governor stops the check./);
    A.match(history,/Passed: 12 against 12/);
    // Existing saves can lack the structured fields on ordinary turns.
    const old = state();
    delete old.test.last.prices;
    delete old.test.last.hits;
    delete old.test.last.on;
    delete old.test.result.payout;
    store['plebtown-pt050-run'] = JSON.stringify(old);
    load('');
    A.ok(has(/<summary>What happened<\/summary>/));
    A.ok(has(debt ? /Passed · \+2 Credit/ : /Passed · \+3 Credit/));
  }
});
