/* ================= Prep 3 revision site — app ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[.,!?;:"“”()]/g, ' ').replace(/\s+/g, ' ').trim();
/* مقارنة عادلة: علامات الترقيم والمسافات وحالة الحروف مش بتأثر على الدرجة */
function sqz(s){return String(s==null?"":s).toLowerCase().replace(/[\u2019\u2018\u201c\u201d`\u00b4]/g,"").replace(/[^0-9a-z\u0600-\u06FF]+/g,"")}
function sqzEq(a,b){var x=sqz(a);return !!x&&x===sqz(b)}

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/* Underline the word or phrase a question calls "the underlined word/pronoun",
   so the student can actually see which word is meant. */
function markPassage(text, items) {
  const targets = [];
  (items || []).forEach((it) => {
    const q = (it && it.q) || '';
    const m = /underlined\s+(?:word|phrase|pronoun)\s+"([^"]+)"/i.exec(q);
    if (m && !targets.some((t) => t.toLowerCase() === m[1].toLowerCase())) targets.push(m[1]);
  });
  let html = esc(text);
  targets.forEach((w) => {
    const ew = esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('(^|[^A-Za-z])(' + ew + ')(?![A-Za-z])', 'i');
    html = html.replace(re, (s0, p1, p2) => p1 + '<u>' + p2 + '</u>');
  });
  return html;
}

const STORE = 'p3rev_v1';
let S = { name: '', ans: {}, tests: {}, last: '' };
try { const raw = localStorage.getItem(STORE); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} };

let DATA = null;
const app = () => $('#app');


/* ---------- inline icon set (no emoji, so it looks the same on every phone) ---------- */
const ICONS = {
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
  book:'<path d="M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1z"/><path d="M12 6v13"/>',
  pen:'<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  play:'<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  doc:'<path d="M6 3h7l5 5v13H6z"/><path d="M13 3v5h5"/>',
  type:'<path d="M4 6h16"/><path d="M12 6v13"/><path d="M8 19h8"/>',
  leaf:'<path d="M4 20c8 2 16-4 16-14-8 0-14 4-16 14z"/><path d="M4 20C8 14 12 11 17 9"/>',
  code:'<path d="M9 6 3 12l6 6"/><path d="M15 6l6 6-6 6"/>',
  chat:'<path d="M20 15a3 3 0 0 1-3 3H9l-5 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/>',
  check:'<path d="M4 12.5 9 18 20 6"/>',
  x:'<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  print:'<path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 16h10v5H7z"/>',
  star:'<path d="M12 3l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 18l-5.9 3 1.2-6.5L2.5 9.9 9.1 9z" fill="currentColor" stroke="none"/>',
  refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  arrow:'<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>'
};
function ico(n, size) {
  const s = size || 20;
  return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';
}

/* ---------- helpers ---------- */
function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1900);
}
function ring(pct, size = 52, sw = 5) {
  const r = (size - sw) / 2, c = 2 * Math.PI * r, off = c * (1 - clamp(pct, 0, 1));
  const col = pct >= 0.8 ? '#10b981' : pct >= 0.4 ? '#a855f7' : '#d8c8ff';
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#efe8ff" stroke-width="${sw}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg>
    <div class="ring-txt">${Math.round(pct * 100)}%</div></div>`;
}
function stars(n) { return '<span class="star on">' + ico('star', 13) + '</span>'.repeat(n) + '<span class="star">' + ico('star', 13) + '</span>'.repeat(Math.max(0, 5 - n)); }

/* ---------- progress model ---------- */
function unitById(n) { return DATA.units.find((u) => u.u === n); }
function tabTotal(u, tab) {
  if (tab === 'words') return u.words.length;
  if (tab === 'reading') return u.readings.reduce((a, r) => a + r.m.length + r.q.length, 0);
  if (tab === 'story') return u.story.m.length + u.story.q.length;
  if (tab === 'grammar') return u.grammar.rewrite.length + u.grammar.forms.length;
  if (tab === 'dialogue') return u.dialogues.reduce((a, d) => a + d.gaps.length, 0);
  return 0;
}
function tabDone(u, tab) {
  const pre = 'u' + u.u + ':' + tab + ':';
  return Object.keys(S.ans).filter((k) => k.startsWith(pre)).length;
}
function unitPct(u) {
  const tabs = ['words', 'reading', 'story', 'grammar', 'dialogue'];
  let t = 0, d = 0;
  tabs.forEach((tab) => { t += tabTotal(u, tab); d += Math.min(tabDone(u, tab), tabTotal(u, tab)); });
  return t ? d / t : 0;
}
function totalStars() {
  let n = 0;
  DATA.units.forEach((u) => { ['words', 'reading', 'story', 'grammar', 'dialogue'].forEach((t) => { if (tabTotal(u, t) && tabDone(u, t) >= tabTotal(u, t)) n++; }); });
  Object.values(S.tests).forEach((r) => { if (r && r.best >= 24) n += 1; });
  return n;
}
function bestPct() {
  const v = Object.values(S.tests).map((r) => (r && r.pct) || 0);
  return v.length ? Math.max.apply(null, v) : 0;
}
function testDone() { return Object.keys(S.tests).length; }
function lastLabel() {
  const l = S.last || '';
  let m = l.match(/^#\/unit\/(\d+)/); if (m) { const u = unitById(+m[1]); return u ? 'الوحدة ' + u.u + ' — ' + u.theme_ar : ''; }
  m = l.match(/^#\/test\/(\d+)/); if (m) return 'امتحان رقم ' + m[1];
  if (l === '#/video') return 'فيديو الجرامر';
  if (l === '#/paper') return 'شكل ورقة الامتحان';
  return '';
}

/* ---------- shell ---------- */
function navHTML(active) {
  const items = [
    ['#/', 'home', 'الرئيسية', 'home'],
    ['#/units', 'book', 'الوحدات', 'units'],
    ['#/exams', 'pen', 'الامتحانات', 'exams'],
    ['#/video', 'play', 'الفيديو', 'video'],
  ];
  return `<nav class="nav"><div class="inner">${items.map(([h, i, l, k]) =>
    `<a href="${h}" class="${active === k ? 'on' : ''}"><span class="ni">${ico(i, 22)}</span><span>${l}</span></a>`).join('')}</div></nav>`;
}
function render(html, nav) {
  app().innerHTML = html + (nav ? navHTML(nav) : '');
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

/* ---------- home ---------- */
function viewHome() {
  const starsN = totalStars(), bp = bestPct(), done = testDone();
  const last = lastLabel();
  const tiles = [
    ['#/units', 'v1', 'book', 'الوحدات الستة', 'كلمات وقراءة وقصة وجرامر وحوار لكل وحدة'],
    ['#/exams', 'v2', 'pen', 'الامتحانات', '١٣ امتحان كامل على شكل ورقة الامتحان'],
    ['#/video', 'v3', 'play', 'فيديو الجرامر', 'شرح الجرامر كله في فيديو واحد من القناة'],
    ['#/paper', 'v4', 'doc', 'شكل ورقة الامتحان', '٧ أسئلة ودرجاتها ونصايح لكل سؤال'],
  ];
  render(`
  <div class="wrap">
    <div class="hero">
      <div class="eyebrow">الصف الثالث الإعدادي</div>
      <h1>Mr. Mohammed Gamal</h1>
      <p>مراجعة اللغة الإنجليزية كاملة: ست وحدات، ثلاثة عشر امتحانًا، وشرح الجرامر على الفيديو. ابدأ من أي مكان، والموقع بيحفظ تقدمك.</p>
      <div class="hero-chips"><span>٦ وحدات</span><span>١٣ امتحان</span><span>٣٠ درجة</span></div>
    </div>
    <div class="stats">
      <div class="stat"><b>${starsN}</b><span>نجومك</span></div>
      <div class="stat"><b>${bp}%</b><span>أفضل نتيجة</span></div>
      <div class="stat"><b>${done}/13</b><span>امتحانات خلصتها</span></div>
    </div>
    ${last ? `<a class="continue" href="${S.last}"><div class="c-ico">${ico('refresh', 20)}</div><div class="c-txt"><b>كمّل من حيث وقفت</b><small>${esc(last)}</small></div><div class="chip">افتح</div></a>` : ''}
    <div class="tiles">
      ${tiles.map(([h, c, i, t, s]) => `<a class="tile ${c}" href="${h}"><span class="arrow">${ico('arrow', 15)}</span><span class="t-ico">${ico(i, 21)}</span><b>${t}</b><small>${s}</small></a>`).join('')}
    </div>
    <div class="sec-head"><h2>الجرامر في فيديو واحد</h2><a href="#/video">اتفرج ›</a></div>
    <a class="card" href="#/video" style="display:flex;gap:12px;align-items:center;padding:12px">
      <img src="https://i.ytimg.com/vi/${DATA.meta.video.id}/mqdefault.jpg" alt="" style="width:104px;border-radius:12px;flex:0 0 auto">
      <div style="min-width:0">
        <b style="font-size:13.5px;display:block;line-height:1.4">شرح جرامر تالتة إعدادي — الوحدات الستة</b>
        <small style="font-size:11.5px;color:#7a6b9c;font-weight:600">${DATA.meta.video.dur} · قناة Seba Ens English</small>
      </div>
    </a>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'home');
}

/* ---------- units list ---------- */
function viewUnits() {
  render(`
  <div class="wrap">
    <a class="back" href="#/">‹ الرئيسية</a>
    <div class="sec-head"><h2>الوحدات الستة</h2><span>${DATA.units.length} وحدات</span></div>
    ${DATA.units.map((u) => `
      <a class="unit-card" href="#/unit/${u.u}">
        <div class="u-num">${u.u}</div>
        <div class="u-body">
          <h3 class="en">${esc(u.theme_en)}</h3>
          <div class="u-ar">${esc(u.theme_ar)}</div>
          <span class="chip">${esc(u.grammar_en)}</span>
        </div>
        ${ring(unitPct(u))}
      </a>`).join('')}
    <div class="card" style="margin-top:6px">
      <h3>إزاي تذاكر من هنا؟</h3>
      <p>كل وحدة فيها ٥ أقسام: <b>كلمات</b> (اختيار من متعدد بتصحيح فوري)، <b>قراءة</b>، <b>القصة</b>، <b>جرامر</b>، و<b>حوار</b>. الأسئلة المقالية بتظهرلك الإجابة النموذجية بعد ما تكتب، وأنت اللي بتقيّم نفسك بأمانة.</p>
    </div>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'units');
}

/* ---------- unit page ---------- */
const TABS = [
  ['words', 'كلمات', 'type'],
  ['reading', 'قراءة', 'book'],
  ['story', 'القصة', 'leaf'],
  ['grammar', 'جرامر', 'code'],
  ['dialogue', 'حوار', 'chat'],
];
function viewUnit(n, tab) {
  const u = unitById(n);
  if (!u) { location.hash = '#/units'; return; }
  tab = tab || 'words';
  S.last = '#/unit/' + n; save();
  const tabsHTML = TABS.map(([k, l, i]) => {
    const tot = tabTotal(u, k), dn = Math.min(tabDone(u, k), tot);
    const done = tot && dn >= tot;
    return `<a class="tab ${tab === k ? 'on' : ''} ${done ? 'done' : ''}" href="#/unit/${n}/${k}" data-tabk="${k}"><span class="dot"></span>${ico(i, 15)} ${l}</a>`;
  }).join('');
  let body = '';
  if (tab === 'words') body = wordsHTML(u);
  else if (tab === 'reading') body = readingHTML(u);
  else if (tab === 'story') body = storyHTML(u);
  else if (tab === 'grammar') body = grammarHTML(u);
  else body = dialogueHTML(u);
  render(`
  <div class="wrap">
    <a class="back" href="#/units">‹ كل الوحدات</a>
    <div class="card" style="background:linear-gradient(140deg,#2b0f57,#4c1d95);color:#fff;border:0">
      <div style="display:flex;align-items:center;gap:12px">
        <div class="u-num" style="background:rgba(255,255,255,.16);box-shadow:none">${u.u}</div>
        <div style="flex:1;min-width:0">
          <h3 class="en" style="color:#fff;margin:0 0 2px;font-size:16px">${esc(u.theme_en)}</h3>
          <div style="font-size:12px;color:#e9dcff;font-weight:600">${esc(u.theme_ar)}</div>
        </div>
        <div id="uRing">${ring(unitPct(u))}</div>
      </div>
      <div style="margin-top:10px;font-size:12px;color:#d8c8ff;font-weight:700">الجرامر: <span class="en">${esc(u.grammar_en)}</span></div><div class="en" style="margin-top:4px;font-size:11.5px;color:#c9b8f5">${esc(u.grammar_note)}</div>
    </div>
    <div class="tabs" id="tabs">${tabsHTML}</div>
    <div id="unitBody">${body}</div>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'units');
}

function wordsHTML(u) {
  return u.words.map((w, i) => {
    const id = `u${u.u}:words:w${i}`;
    const st = S.ans[id];
    return `<div class="q" data-qid="${id}" data-why="${esc(w.why)}">
      <div class="q-txt"><b>${i + 1}.</b> ${esc(w.q)}</div>
      <div class="opts">${w.o.map((o, j) => `<button class="opt ${st ? (j === w.a ? 'right' : '') : ''}" data-act="pick" data-id="${id}" data-i="${j}" data-a="${w.a}" ${st ? 'disabled' : ''}><span class="k">${'abcd'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      ${st ? `<div class="why ${st === 'c' ? 'ok' : 'no'}">${st === 'c' ? '<b>صح!</b>' : '<b>الإجابة الصح:</b> ' + esc(w.o[w.a])}<div class="why-en">${esc(w.why)}</div></div>` : ''}
    </div>`;
  }).join('');
}

function mcqBlock(u, baseId, m, idx) {
  const id = `${baseId}m${idx}`, st = S.ans[id];
  return `<div class="q" data-qid="${id}" data-why="${esc(m.why || '')}">
    <div class="q-txt"><b>${idx + 1}.</b> ${esc(m.q)}</div>
    <div class="opts">${m.o.map((o, j) => `<button class="opt ${st ? (j === m.a ? 'right' : '') : ''}" data-act="pick" data-id="${id}" data-i="${j}" data-a="${m.a}" ${st ? 'disabled' : ''}><span class="k">${'abcd'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div>
    ${st ? `<div class="why ${st === 'c' ? 'ok' : 'no'}">${st === 'c' ? '<b>صح!</b>' : '<b>الإجابة الصح:</b> ' + esc(m.o[m.a])}<div class="why-en">${esc(m.why || '')}</div></div>` : ''}
  </div>`;
}

function openBlock(id, q, ans, num) {
  const st = S.ans[id];
  return `<div class="open-item" data-qid="${id}">
    <div class="oq"><b>${num}.</b> ${esc(q)}</div>
    <textarea class="ansbox" dir="auto" rows="2" placeholder="اكتب إجابتك هنا…" data-act="draft" data-id="${id}"></textarea>
    <div class="row" style="margin-top:8px">
      <button class="btn ghost small" data-act="reveal" data-id="${id}" style="width:100%">شوف الإجابة النموذجية</button>
    </div>
    <div class="model ${st ? '' : 'hidden'}" data-model="${id}"><span class="lbl">الإجابة النموذجية</span><span class="en">${esc(ans)}</span></div>
    <div class="selfmark ${st ? '' : 'hidden'}" data-self="${id}">
      <button class="sm-ok ${st === 'c' ? 'on' : ''}" data-act="self" data-id="${id}" data-v="1">${ico('check', 15)} عرفت أجيبها</button>
      <button class="sm-no ${st === 'w' ? 'on' : ''}" data-act="self" data-id="${id}" data-v="0">${ico('x', 15)} محتاج أراجعها</button>
    </div>
  </div>`;
}

function readingHTML(u) {
  return u.readings.map((r, i) => {
    const base = `u${u.u}:reading:r${i}`;
    return `<details class="passage" ${i === 0 ? 'open' : ''}>
      <summary><span class="en">${esc(r.t)}</span><span class="pm">قطعة ${i + 1}</span></summary>
      <div class="p-body">
        <div class="p-text en">${markPassage(r.text, r.m.concat(r.q))}</div>
        ${r.m.map((m, j) => mcqBlock(u, base, m, j)).join('')}
        ${r.q.map((q, j) => openBlock(`${base}q${j}`, q.q, q.ans, j + 3)).join('')}
      </div>
    </details>`;
  }).join('') + `<div class="card"><p style="margin:0">في القراءة: سؤالين اختيار من متعدد بيتصححوا لوحدهم، وأربع أسئلة مقالية بتقارن إجابتك بالإجابة النموذجية.</p></div>`;
}

function storyHTML(u) {
  const base = `u${u.u}:story:`;
  return `<div class="card" style="background:linear-gradient(140deg,#eefbf4,#f5f0ff);border:1px solid #d8f3e4">
      <h3 style="display:flex;align-items:center;gap:8px">${ico('leaf', 18)} The School Garden Project</h3>
      <p style="margin:0">${esc(u.story.name)} — القصة المقررة على تالتة إعدادي. الأسئلة دي على الفصل ده تحديدًا.</p>
    </div>
    ${u.story.m.map((m, j) => mcqBlock(u, base, m, j)).join('')}
    ${u.story.q.map((q, j) => openBlock(base + 'q' + j, q.q, q.ans, j + 3)).join('')}`;
}

function grammarHTML(u) {
  const g = u.grammar;
  return `<div class="card" style="background:linear-gradient(140deg,#f5f0ff,#fff);border:1px solid #e3d5ff">
      <h3 class="en" style="margin-bottom:4px">${esc(u.grammar_en)}</h3>
      <p style="margin:0 0 10px">${esc(u.grammar_note)}</p>
      <a class="btn ghost small" href="#/video" style="width:100%">${ico('play', 16)} اتفرج على شرح الجرامر في الفيديو</a>
    </div>
    <div class="qsec"><h3>أ) أعد كتابة الجملة بالكلمة بين الأقواس</h3><span class="mk">${g.rewrite.length} أسئلة</span></div>
    ${g.rewrite.map((it, i) => grammarItem(`u${u.u}:grammar:rw${i}`, it, i + 1)).join('')}
    <div class="qsec"><h3>ب) اكتب الكلمة بالصيغة الصحيحة</h3><span class="mk">${g.forms.length} أسئلة</span></div>
    ${g.forms.map((it, i) => grammarItem(`u${u.u}:grammar:fm${i}`, it, i + 1)).join('')}`;
}

function grammarItem(id, it, num) {
  const st = S.ans[id];
  const ansList = it.ans ? (Array.isArray(it.ans) ? it.ans : [it.ans]) : [it.ans];
  return `<div class="q" data-qid="${id}">
    <div class="q-txt"><b>${num}.</b> ${esc(it.s)} ${it.hint ? `<span class="chip">${esc(it.hint)}</span>` : ''}</div>
    <input class="ansbox en" dir="auto" placeholder="اكتب الإجابة…" data-act="draft" data-id="${id}">
    <div class="row" style="margin-top:8px"><button class="btn small" data-act="check" data-id="${id}" data-ans="${esc(JSON.stringify(ansList))}" style="min-width:130px">صحّح</button></div>
    <div class="model ${st ? '' : 'hidden'}" data-model="${id}"><span class="lbl">الإجابة النموذجية</span><span class="en">${esc(ansList[0])}</span></div>
    <div class="selfmark ${st ? '' : 'hidden'}" data-self="${id}">
      <button class="sm-ok ${st === 'c' ? 'on' : ''}" data-act="self" data-id="${id}" data-v="1">${ico('check', 15)} إجابتي صح</button>
      <button class="sm-no ${st === 'w' ? 'on' : ''}" data-act="self" data-id="${id}" data-v="0">${ico('x', 15)} هحتاج أراجعها</button>
    </div>
  </div>`;
}

function dialogueHTML(u) {
  return u.dialogues.map((d, i) => {
    const stDone = d.gaps.filter((g) => S.ans[`u${u.u}:dialogue:d${i}g${g.n}`]).length;
    return `<div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
        <h3 style="margin:0;font-size:14px">حوار ${i + 1}</h3>
        <span class="chip ${stDone === d.gaps.length ? 'mint' : ''}">${stDone}/${d.gaps.length}</span>
      </div>
      <p style="font-size:12.5px;color:#7a6b9c">${esc(d.t)}</p>
      <div class="dlg">
        ${d.lines.map((l) => l.g
          ? `<div class="ln"><span class="who">${esc(l.w)} :</span><span class="gap">${l.x ? `<span class="say" style="flex:none">${esc(l.x)}</span>` : ''}<input class="ansbox" dir="auto" placeholder="(${l.g}) اكتب الرد…" data-act="draft" data-id="u${u.u}:dialogue:d${i}g${l.g}"><button class="btn ghost small" data-act="reveal" data-id="u${u.u}:dialogue:d${i}g${l.g}" style="width:100%">شوف الرد النموذجي</button></span></div>`
          : `<div class="ln"><span class="who">${esc(l.w)} :</span><span class="say">${esc(l.x)}</span></div>`).join('')}
      </div>
      ${d.gaps.map((g) => `<div class="model hidden" data-model="u${u.u}:dialogue:d${i}g${g.n}"><span class="lbl">الرد النموذجي (${g.n})</span><span class="en">${esc(g.ans)}</span></div>
        <div class="selfmark hidden" data-self="u${u.u}:dialogue:d${i}g${g.n}">
          <button class="sm-ok" data-act="self" data-id="u${u.u}:dialogue:d${i}g${g.n}" data-v="1">${ico('check', 15)} عرفت</button>
          <button class="sm-no" data-act="self" data-id="u${u.u}:dialogue:d${i}g${g.n}" data-v="0">${ico('x', 15)} أراجعها</button>
        </div>`).join('')}
    </div>`;
  }).join('');
}

/* ---------- exams list ---------- */
function viewExams() {
  const rows = [];
  DATA.units.forEach((u) => u.tests.forEach((t) => rows.push({ t, u })));
  render(`
  <div class="wrap">
    <a class="back" href="#/">‹ الرئيسية</a>
    <div class="sec-head"><h2>١٣ امتحان على شكل الورقة</h2><span>٣٠ درجة · ٣٠ دقيقة</span></div>
    <div class="card" style="padding:12px">
      <p style="margin:0;font-size:12.5px">كل امتحان زي ورقة الامتحان بالظبط: ٧ أسئلة، ٣٠ درجة، ومؤقت بيبدأ لوحده. الاختيار من متعدد بيتصحح أوتوماتيك، والأسئلة المقالية بتقارن إجابتك بالنموذج وتقيّم نفسك.</p>
    </div>
    ${rows.map(({ t, u }) => {
      const r = S.tests[t.n];
      const pct = r ? r.pct / 100 : 0;
      const st = r && r.best >= 24 ? 5 : r ? Math.max(1, Math.round((r.pct / 100) * 4)) : 0;
      return `<a class="exam-card" href="#/test/${t.n}">
        <div class="e-num">${t.n}</div>
        <div class="e-body">
          <h4>${t.full ? 'نموذج ١٣ — امتحان شامل' : 'امتحان ' + t.n + ' — الوحدة ' + u.u}</h4>
          <small class="en">${esc(t.full ? 'Guidance Model (13) · The Thirteenth Model' : u.theme_en)}</small>
          <div style="margin-top:4px">${r ? stars(st) + ` <span style="font-size:11px;font-weight:800;color:#6d28d9">${r.best}/30</span>` : '<span class="chip">لسه مجربتوش</span>'}</div>
        </div>
        ${r ? ring(pct) : '<div class="chip gold">ابدأ</div>'}
      </a>`;
    }).join('')}
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'exams');
}

/* ---------- test engine ---------- */
let T = null, TM = null;
function testSections(t, u) {
  return [
    { key: 'words', title: '١) اختر الإجابة الصحيحة', short: 'كلمات', note: 'خمس درجات', items: t.words.map((w, i) => ({ kind: 'mcq', id: 'w' + i, q: w.q, o: w.o, a: w.a, why: w.why, marks: 1 })) },
    { key: 'reading', title: '٢) اقرأ النص ثم أجب', short: 'قراءة', note: 'ست درجات', text: t.reading.text, items: [
      ...t.reading.m.map((m, i) => ({ kind: 'mcq', id: 'rm' + i, q: m.q, o: m.o, a: m.a, why: m.why, marks: 1 })),
      ...t.reading.q.map((q, i) => ({ kind: 'open', id: 'rq' + i, q: q.q, ans: q.ans, marks: 1 })),
    ] },
    { key: 'story', title: '٣) القصة — The School Garden Project', short: 'القصة', note: 'أربع درجات', items: [
      ...t.story.m.map((m, i) => ({ kind: 'mcq', id: 'sm' + i, q: m.q, o: m.o, a: m.a, why: m.why, marks: 1 })),
      ...t.story.q.map((q, i) => ({ kind: 'open', id: 'sq' + i, q: q.q, ans: q.ans, marks: 1 })),
    ] },
    { key: 'rewrite', title: '٤) أعد كتابة الجملة بنفس المعنى', short: 'إعادة كتابة', note: 'تلات درجات', items: t.rewrite.map((it, i) => ({ kind: 'open', id: 'rw' + i, q: it.s, hint: it.hint, ans: Array.isArray(it.ans) ? it.ans[0] : it.ans, marks: 1 })) },
    { key: 'forms', title: '٥) اكتب الكلمة بالصيغة الصحيحة', short: 'صيغة الكلمة', note: 'تلات درجات', items: t.forms.map((it, i) => ({ kind: 'open', id: 'fm' + i, q: it.s, ans: Array.isArray(it.ans) ? it.ans[0] : it.ans, marks: 1 })) },
    { key: 'dialogue', title: '٦) أكمل الحوار', short: 'حوار', note: 'أربع درجات', dialogue: t.dialogue, items: t.dialogue.gaps.map((g) => ({ kind: 'open', id: 'dg' + g.n, q: 'الفراغ (' + g.n + ')', ans: g.ans, marks: 1 })) },
    { key: 'writing', title: '٧) اكتب ' + (t.writing.kind === 'email' ? 'إيميل' : t.writing.kind === 'blog' ? 'بوست' : 'موضوع') + ' في حدود ١١٠ كلمة', note: 'خمس درجات', short: 'كتابة', writing: t.writing, items: [{ kind: 'open', id: 'wr', q: t.writing.topic, ans: t.writing.model, marks: 5, big: true }] },
  ];
}
function viewTest(n) {
  const found = DATA.units.map((u) => ({ u, t: u.tests.find((x) => x.n === n) })).find((x) => x.t);
  if (!found) { location.hash = '#/exams'; return; }
  const { u, t } = found;
  S.last = '#/test/' + n; save();
  const best = S.tests[n];
  render(`
  <div class="wrap">
    <a class="back" href="#/exams">‹ كل الامتحانات</a>
    <div class="hero" style="padding:20px">
      <div class="eyebrow">${t.full ? 'نموذج ١٣ · امتحان شامل' : 'امتحان ' + n + ' · الوحدة ' + u.u}</div>
      <h1 style="font-size:26px">${esc(t.full ? 'Guidance Model (13)' : u.theme_en)}</h1>
      <p>${esc(t.src)} — ٧ أسئلة، ٣٠ درجة، ٣٠ دقيقة. المؤقت بيبدأ أول ما تضغط "ابدأ".</p>
      <div class="hero-chips"><span>٩ درجات أوتوماتيك</span><span>٢١ درجة تقييم ذاتي</span></div>
    </div>
    ${best ? `<div class="card" style="display:flex;align-items:center;gap:12px"><div style="flex:1"><b>أفضل نتيجة ليك: ${best.best}/30</b><br><small style="color:#7a6b9c">${best.pct}%</small></div>${ring(best.pct / 100)}</div>` : ''}
    <div class="card">
      <h3>اسم الطالب</h3>
      <input class="ansbox" id="stName" placeholder="اكتب اسمك (بيظهر في الشهادة)" value="${esc(S.name)}">
      <div class="row" style="margin-top:12px">
        <button class="btn" data-act="starttest" data-n="${n}" data-mode="exam">ابدأ الامتحان</button>
      </div>
      <div class="row" style="margin-top:8px">
        <button class="btn ghost" data-act="starttest" data-n="${n}" data-mode="practice">تدريب (تصحيح فوري)</button>
      </div>
    </div>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'exams');
}

function startTest(n, mode) {
  const nm = ($('#stName') && $('#stName').value || '').trim();
  if (nm) { S.name = nm; save(); }
  const found = DATA.units.map((u) => ({ u, t: u.tests.find((x) => x.n === n) })).find((x) => x.t);
  const { u, t } = found;
  T = { n, mode, u, t, answers: {}, self: {}, start: Date.now(), secs: testSections(t, u), submitted: false };
  renderTest();
  startTimer();
}
function startTimer() {
  clearInterval(TM);
  const total = 30 * 60 * 1000;
  TM = setInterval(() => {
    if (!T || T.submitted) return;
    const left = total - (Date.now() - T.start);
    const el = $('#tm');
    if (el) {
      const s = Math.max(0, Math.floor(left / 1000));
      el.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      if (s <= 300) el.classList.add('low');
    }
    if (left <= 0) { clearInterval(TM); submitTest(true); }
  }, 1000);
}
function renderTest() {
  const { t, u, secs, mode } = T;
  const body = secs.map((sec) => `
    <div class="qsec"><h3>${esc(sec.title)}</h3><span class="mk">${sec.note}</span></div>
    ${sec.text ? `<details class="passage" open><summary><span>النص</span><span class="pm">اقرأه كويس</span></summary><div class="p-body"><div class="p-text en">${markPassage(sec.text, sec.items)}</div></div></details>` : ''}
    ${sec.dialogue ? `<div class="card"><p style="font-size:12.5px;color:#7a6b9c;margin-bottom:8px">${esc(sec.dialogue.t)}</p><div class="dlg">${sec.dialogue.lines.map((l) => l.g ? `<div class="ln"><span class="who">${esc(l.w)} :</span><span class="say" style="flex:1">${l.x ? `${esc(l.x)} ` : ''}<input class="ansbox" dir="auto" data-act="tdraft" data-k="${sec.key}:${l.g}" placeholder="(${l.g})" style="margin-top:4px"></span></div>` : `<div class="ln"><span class="who">${esc(l.w)} :</span><span class="say">${esc(l.x)}</span></div>`).join('')}</div></div>` : ''}
    ${sec.writing ? `<div class="card"><div class="en" style="font-weight:600;font-size:14px;margin-bottom:8px">${esc(sec.writing.topic)}</div>
      ${sec.writing.kind === 'email' ? `<div class="en" style="font-size:12.5px;color:#7a6b9c;margin-bottom:8px">From: ${esc(sec.writing.from)} · To: ${esc(sec.writing.to)} · Subject: ${esc(sec.writing.subject)}</div>` : ''}
      <textarea class="ansbox en" dir="auto" rows="9" data-act="tdraft" data-k="${sec.key}:wr" placeholder="اكتب هنا… (${sec.writing.kind === 'email' ? 'To / From / Subject + الرسالة' : 'موضوع من ١١٠ كلمة'})"></textarea>
      <div style="font-size:11.5px;color:#7a6b9c;font-weight:700;margin-top:6px">عدد الكلمات: <span id="wc">0</span> / 110</div></div>` : ''}
    ${sec.items.filter((it) => it.kind === 'mcq').map((it, i) => `
      <div class="q" data-tq="${it.id}">
        <div class="q-txt"><b>${i + 1}.</b> ${esc(it.q)}</div>
        <div class="opts">${it.o.map((o, j) => `<button class="opt" data-act="tpick" data-k="${sec.key}:${it.id}" data-i="${j}" data-a="${it.a}"><span class="k">${'abcd'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      </div>`).join('')}
    ${sec.items.filter((it) => it.kind === 'open' && !it.big && sec.key !== 'dialogue').map((it, i) => `
      <div class="q">
        <div class="q-txt"><b>${i + 1}.</b> ${esc(it.q)} ${it.hint ? `<span class="chip">${esc(it.hint)}</span>` : ''}</div>
        <textarea class="ansbox en" dir="auto" rows="2" data-act="tdraft" data-k="${sec.key}:${it.id}" placeholder="اكتب إجابتك…"></textarea>
        ${mode === 'practice' ? `<div class="model" style="margin-top:8px"><span class="lbl">الإجابة النموذجية</span><span class="en">${esc(it.ans)}</span></div>` : ''}
      </div>`).join('')}
  `).join('');
  render(`
  <div class="wrap">
    <div class="testbar"><span class="tm" id="tm">30:00</span><div class="bar"><i id="tbar"></i></div><button class="btn small" data-act="submit" style="background:#fff;color:#4c1d95;box-shadow:none">تسليم</button></div>
    <div class="sec-head" style="margin-top:0"><h2>${T.t.full ? 'نموذج ١٣' : 'امتحان ' + T.n}</h2><span>${esc(T.t.full ? 'Guidance Model (13)' : u.theme_en)}</span></div>
    ${body}
    <button class="btn" data-act="submit" style="margin:8px 0 20px">تسليم الامتحان</button>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'exams');
  const wc = $('#wc');
  if (wc) {
    const ta = $('[data-k="writing:wr"]');
    if (ta) ta.addEventListener('input', () => { wc.textContent = (ta.value.trim().match(/\S+/g) || []).length; });
  }
}

function submitTest(autoSubmit) {
  if (!T || T.submitted) return;
  T.submitted = true; clearInterval(TM);
  const { secs } = T;
  let auto = 0, autoMax = 0;
  secs.forEach((sec) => sec.items.forEach((it) => {
    if (it.kind === 'mcq') { autoMax += it.marks; if (T.answers[sec.key + ':' + it.id] === it.a) auto += it.marks; }
  }));
  const selfItems = [];
  secs.forEach((sec) => sec.items.forEach((it) => { if (it.kind === 'open') selfItems.push({ sec, it }); }));
  let self = 0, selfMax = 0;
  selfItems.forEach(({ it }) => { selfMax += it.marks; if (T.self[it.id]) self += it.marks; });
  const total = auto + self, max = autoMax + selfMax;
  const pct = Math.round((total / max) * 100);
  const rows = secs.map((sec) => {
    const mx = sec.items.reduce((a, i) => a + i.marks, 0);
    let got = 0;
    sec.items.forEach((it) => {
      if (it.kind === 'mcq') { if (T.answers[sec.key + ':' + it.id] === it.a) got += it.marks; }
      else if (T.self[it.id]) got += it.marks;
    });
    return { title: sec.title, short: sec.short, got, mx, key: sec.key };
  });
  const weak = rows.filter((r) => r.got < r.mx).sort((a, b) => (a.got / a.mx) - (b.got / b.mx)).slice(0, 3);
  const tier = pct >= 90 ? 'ممتاز! أداء رائع' : pct >= 75 ? 'جيد جدًا' : pct >= 60 ? 'جيد، ولسه قدامك تقدم' : pct >= 40 ? 'محاولة كويسة — ذاكر ورجع تاني' : 'لسه بدري، ذاكر الدرس وحاول تاني';
  T.selfMarks = {};
  selfItems.forEach(({ it }) => { T.selfMarks[it.id] = it.marks; });
  T.auto = auto; T.max = max; T.rows = rows; T.circ = 2 * Math.PI * 62;
  const prev = S.tests[T.n];
  const bestNow = prev ? Math.max(prev.best, total) : total;
  const bestPctNow = prev ? Math.max(prev.pct, pct) : pct;
  S.tests[T.n] = { best: bestNow, pct: bestPctNow, last: total, date: new Date().toISOString().slice(0, 10) };
  save();
  const circumference = 2 * Math.PI * 62;
  render(`
  <div class="wrap">
    <div class="result-hero">
      <div class="score-ring">
        <svg width="150" height="150"><circle cx="75" cy="75" r="62" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="11"/>
        <circle id="scoreArc" cx="75" cy="75" r="62" fill="none" stroke="#fbbf24" stroke-width="11" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${circumference * (1 - pct / 100)}"/></svg>
        <div class="val"><span id="scoreNum">${total}</span><small>من ${max}</small></div>
      </div>
      <h2 id="tierTxt">${tier}</h2>
      <p>${auto} أوتوماتيك + <span id="selfNum">${self}</span> تقييم ذاتي</p>
    </div>
    ${autoMax === 0 ? '' : `<div class="card"><h3>نتيجتك في كل سؤال</h3><div class="bars">${rows.map((r) => `<div class="brow"><span>${esc(r.short || r.title)}</span><div class="bb"><i id="rowb-${r.key}" style="width:${(r.got / r.mx) * 100}%"></i></div><span class="bv" id="rowv-${r.key}">${r.got}/${r.mx}</span></div>`).join('')}</div></div>`}
    ${weak.length ? `<div class="card"><h3>راجع إيه؟</h3>${weak.map((w) => `<p style="margin:0 0 6px">• ${esc(w.title)} — خدت ${w.got} من ${w.mx}</p>`).join('')}<a class="btn ghost small" href="#/video" style="width:100%;margin-top:8px">${ico('play', 16)} راجع الجرامر في الفيديو</a></div>` : `<div class="card"><p style="margin:0">كل حاجة تمام</p></div>`}
    <div class="card">
      <h3>قيّم إجاباتك المكتوبة بأمانة</h3>
      <p style="font-size:12.5px">قارن إجابتك بالإجابة النموذجية، واضغط صح أو غلط. الدرجة بتتحدث لوحدها.</p>
      <div id="selfList">${selfItems.map(({ sec, it }) => `
        <div class="open-item">
          <div class="oq"><b>${esc(sec.short || '')}</b> ${esc(it.q)}</div>
          <div style="font-size:13px;color:#4a3a70;background:#faf7ff;border-radius:10px;padding:8px;margin:6px 0" class="en">${esc((T.answers[sec.key + ':' + it.id] || '—').toString().slice(0, 400))}</div>
          <div class="model"><span class="lbl">الإجابة النموذجية (${it.marks} ${it.marks === 1 ? 'درجة' : 'درجات'})</span><span class="en">${esc(it.ans)}</span></div>
          <div class="selfmark">
            <button class="sm-ok ${T.self[it.id] ? 'on' : ''}" data-act="rself" data-id="${it.id}" data-m="${it.marks}" data-v="1">${ico('check', 15)} صح</button>
            <button class="sm-no ${!T.self[it.id] && T.self[it.id] === 0 ? 'on' : ''}" data-act="rself" data-id="${it.id}" data-m="${it.marks}" data-v="0">${ico('x', 15)} غلط</button>
          </div>
        </div>`).join('')}</div>
    </div>
    <div class="row" style="margin:6px 0 10px"><a class="btn" href="#/cert/${T.n}">${ico("star", 17)} الشهادة</a></div>
    <div class="row" style="margin-bottom:20px"><button class="btn ghost" data-act="starttest" data-n="${T.n}" data-mode="exam">جرّب تاني</button><a class="btn ghost" href="#/exams">الامتحانات</a></div>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'exams');
  if (pct >= 60) confetti();
}
function confetti() {
  const c = document.createElement('canvas');
  c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight;
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const cols = ['#7c3aed', '#d946ef', '#fbbf24', '#10b981', '#f43f5e'];
  const ps = Array.from({ length: 90 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * 200, r: 3 + Math.random() * 5, v: 2 + Math.random() * 4, col: cols[(Math.random() * cols.length) | 0], sp: Math.random() * 2 - 1 }));
  let f = 0;
  (function loop() {
    ctx.clearRect(0, 0, c.width, c.height);
    ps.forEach((p) => { p.y += p.v; p.x += p.sp; ctx.fillStyle = p.col; ctx.globalAlpha = 1 - f / 150; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
    f++;
    if (f < 150) requestAnimationFrame(loop); else c.remove();
  })();
}

/* ---------- certificate ---------- */
function viewCert(n) {
  const r = S.tests[n];
  if (!r) { location.hash = '#/test/' + n; return; }
  const pct = r.last != null ? Math.round((r.last / 30) * 100) : r.pct;
  const tier = pct >= 90 ? 'ممتاز! أداء رائع — استمر على نفس المستوى.' : pct >= 75 ? 'جيد جدًا! مجهود يستحق التقدير.' : pct >= 60 ? 'جيد، ولسه قدامك تقدم كبير.' : pct >= 40 ? 'محاولة كويسة. ذاكر ورجع تاني — إنت أقدر.' : 'لسه بدري، لكن البداية أهم خطوة. ذاكر وحاول تاني.';
  render(`
  <div class="wrap">
    <a class="back no-print" href="#/test/${n}">‹ رجوع للامتحان</a>
    <div class="cert">
      <div class="c-top">Certificate of Achievement</div>
      <h2>شهادة تقدير</h2>
      <div class="c-sub">تُمنح هذه الشهادة إلى</div>
      <div class="c-name">${esc(S.name || 'الطالب')}</div>
      <div class="c-sub">لأدائه في امتحان رقم ${n} — الصف الثالث الإعدادي</div>
      <div class="c-score">${r.last != null ? r.last : r.best} / 30</div>
      <div class="c-msg">${tier}</div>
      <div class="c-sign"><div><b>Mr. Mohammed Gamal</b><br><small>English Teacher</small></div><small>${new Date().toLocaleDateString('en-GB')}</small></div>
    </div>
    <div class="row no-print" style="margin-top:12px"><button class="btn" onclick="window.print()">${ico('print', 17)} اطبع أو احفظ PDF</button></div>
    <div class="row no-print" style="margin-top:8px"><a class="btn ghost" href="#/exams">الامتحانات</a></div>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'exams');
}

/* ---------- video ---------- */
let P3PLAYER = null;
let PENDING = null;
function fmtT(t) { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
function playerReady() {
  const p = window.P3PLAYER || P3PLAYER;
  return !!(p && typeof p.seekTo === 'function' && typeof p.getPlayerState === 'function');
}
function applySeek(t) {
  const p = window.P3PLAYER || P3PLAYER;
  if (!playerReady()) return false;
  let n = 0;
  let landed = false;
  const tick = () => {
    try {
      const cur = p.getCurrentTime();
      const st = p.getPlayerState();
      if (!landed && Math.abs(cur - t) <= 2) landed = true;
      if (!landed) p.seekTo(t, true);
      if (st !== 1 && st !== 3) p.playVideo();
      if (landed && (st === 1 || st === 3)) return;
    } catch (e) { /* keep trying */ }
    if (++n < 16) setTimeout(tick, 450);
  };
  tick();
  return true;
}
function createYT(id) {
  const box = document.getElementById('ytplayer');
  if (!box || !window.YT || !window.YT.Player) return;
  try {
    P3PLAYER = new YT.Player('ytplayer', {
      videoId: id,
      playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
      events: {
        onReady: function () {
          window.P3PLAYER = P3PLAYER;
          if (PENDING != null) { const t = PENDING; PENDING = null; applySeek(t); }
        }
      }
    });
  } catch (e) { /* the YouTube fallback link stays available */ }
}
function mountYT(id) {
  window.__ytId = id;
  if (window.YT && window.YT.Player) { createYT(id); return; }
  if (!window.__ytLoading) {
    window.__ytLoading = true;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onload = function () { if (window.YT && window.YT.Player) createYT(window.__ytId); };
    document.head.appendChild(s);
    window.onYouTubeIframeAPIReady = function () { createYT(window.__ytId); };
  }
}
function jumpToUnit(t, un, row) {
  const st = $('#seekState');
  $$('.vrow').forEach((r) => r.classList.toggle('on', r === row));
  if (applySeek(t)) {
    if (st) st.textContent = 'شغال من ' + fmtT(t) + ' — جرامر وحدة ' + un;
    toast('الفيديو راح لجرامر وحدة ' + un);
    return;
  }
  PENDING = t;
  if (st) st.textContent = 'بنجهّز الفيديو… (' + fmtT(t) + ' — وحدة ' + un + ')';
  let waited = 0;
  const iv = setInterval(() => {
    waited += 500;
    if (PENDING === t && applySeek(t)) {
      PENDING = null;
      clearInterval(iv);
      if (st) st.textContent = 'شغال من ' + fmtT(t) + ' — جرامر وحدة ' + un;
      toast('الفيديو راح لجرامر وحدة ' + un);
    } else if (waited >= 12000) {
      clearInterval(iv);
      if (st) st.textContent = 'الفيديو لسه بيحمّل — دوس تاني على الوحدة، أو افتحه على يوتيوب.';
    }
  }, 500);
}
function viewVideo() {
  const v = DATA.meta.video;
  const rows = DATA.units.map((u) => `
    <button class="vrow" data-act="seek" data-t="${u.video_t || 0}" data-u="${u.u}">
      <span class="vn">${u.u}</span>
      <span class="vt"><span class="en">${esc(u.grammar_en)}</span><small>${esc(u.grammar_ar)}</small></span>
      <span class="vtime">${fmtT(u.video_t || 0)}</span>
      <span class="vgo">${ico('play', 14)}</span>
    </button>`).join('');
  render(`
  <div class="wrap">
    <a class="back" href="#/">‹ الرئيسية</a>
    <div class="sec-head"><h2>فيديو شرح الجرامر</h2><span>${esc(v.dur)}</span></div>
    <div class="video-frame"><div id="ytplayer"></div></div>
    <div class="vid-meta">
      <div class="vm-ico">${ico('play', 20)}</div>
      <div style="min-width:0">
        <b class="en" style="font-size:13.5px;display:block;line-height:1.4;text-align:left">${esc(v.title)}</b>
        <small style="font-size:11.5px;color:#7a6b9c;font-weight:600">قناة Seba Ens English · ${esc(v.dur)}</small>
      </div>
    </div>
    <div class="card">
      <h3>دوس على الوحدة والفيديو يروح لجرامرها</h3>
      <p style="margin:0 0 10px;font-size:12.5px">كل وحدة ليها وقتها في الفيديو. دوس على الوحدة، والفيديو هيتقدّم لنفس اللحظة ويكمّل من هناك.</p>
      ${rows}
      <div id="seekState" style="margin-top:8px;font-size:12px;font-weight:700;color:#6d28d9"></div>
      <p style="margin:10px 0 0;font-size:12px;color:#7a6b9c">الشرح بالمصري والأمثلة بالإنجليزي على الشاشة، وفي آخر الفيديو كويز ست أسئلة بالإجابات.</p>
    </div>
    <div class="card">
      <h3>لو الفيديو مش بيفتح جوه الصفحة</h3>
      <p style="margin:0 0 10px;font-size:12.5px">بعض المتصفحات بتمنع التشغيل المدمج. في الحالة دي اتفرج عليه مباشرة على يوتيوب.</p>
      <a class="btn ghost small" href="${esc(v.url)}" target="_blank" rel="noopener" style="width:100%">افتح على يوتيوب</a>
    </div>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'video');
  mountYT(v.id);
}

/* ---------- paper shape ---------- */
function viewPaper() {
  const p = DATA.meta.paper;
  render(`
  <div class="wrap">
    <a class="back" href="#/">‹ الرئيسية</a>
    <div class="sec-head"><h2>شكل ورقة الامتحان</h2><span>٣٠ درجة</span></div>
    <div class="card" style="padding:12px"><p style="margin:0;font-size:12.5px">الورقة الامتحانية للصف الثالث الإعدادي ٢٠٢٦ / ٢٠٢٧: ٧ أسئلة، ٣٠ درجة. اعرف كل سؤال بيقيس إيه ودرجته كام، وده اللي بيخليك تذاكر صح.</p></div>
    ${p.map((it) => `<div class="paper-item">
      <div class="pn">${it.n}</div>
      <div style="flex:1;min-width:0">
        <h4 class="en">${esc(it.en)}</h4>
        <div class="pm2">${esc(it.marks)} درجات</div>
        <p>${esc(it.ar)}</p>
      </div>
    </div>`).join('')}
    <div class="card" style="background:linear-gradient(140deg,#f5f0ff,#fff)">
      <h3>نصيحة سريعة</h3>
      <p style="margin:0">ذاكر بالترتيب: كلمات الوحدة، بعدين الجرامر، بعدين القصة. سؤال القصة والقراءة عليهم ١٠ درجات من ٣٠ — يعني ثلث الدرجة تقريبًا من غير ما تفتح كتاب جرامر.</p>
    </div>
    <div class="foot">Mr. Mohammed Gamal · English Teacher</div>
  </div>`, 'video');
}

/* ---------- interactions ---------- */
function markUnit(id, ok) { S.ans[id] = ok ? 'c' : 'w'; save(); }
function refreshUnit(u) {
  const r = $('#uRing'); if (r) r.innerHTML = ring(unitPct(u));
  TABS.forEach(([k]) => {
    const el = document.querySelector(`.tab[data-tabk="${k}"]`);
    if (!el) return;
    const tot = tabTotal(u, k);
    if (tot && Math.min(tabDone(u, k), tot) >= tot) el.classList.add('done');
  });
}
function updateResultNumbers() {
  if (!T || !T.selfMarks) return;
  let self = 0;
  Object.keys(T.selfMarks).forEach((id) => { if (T.self[id]) self += T.selfMarks[id]; });
  const total = T.auto + self;
  T.selfTotal = self;
  const sn = $('#scoreNum'); if (sn) sn.textContent = total;
  const sl = $('#selfNum'); if (sl) sl.textContent = self;
  const pct2 = Math.round((total / T.max) * 100);
  const arc = $('#scoreArc');
  if (arc && T.circ) arc.setAttribute('stroke-dashoffset', String(T.circ * (1 - pct2 / 100)));
  const tierEl = $('#tierTxt');
  if (tierEl) tierEl.textContent = pct2 >= 90 ? 'ممتاز! أداء رائع' : pct2 >= 75 ? 'جيد جدًا' : pct2 >= 60 ? 'جيد، ولسه قدامك تقدم' : pct2 >= 40 ? 'محاولة كويسة — ذاكر ورجع تاني' : 'لسه بدري، ذاكر الدرس وحاول تاني';
  (T.rows || []).forEach((r) => {
    const sec = T.secs.find((s) => s.key === r.key);
    let got = 0;
    sec.items.forEach((it) => { if (it.kind === 'mcq') { if (T.answers[sec.key + ':' + it.id] === it.a) got += it.marks; } else if (T.self[it.id]) got += it.marks; });
    const b = $('#rowb-' + r.key), v = $('#rowv-' + r.key);
    if (b) b.style.width = (got / r.mx) * 100 + '%';
    if (v) v.textContent = got + '/' + r.mx;
  });
  if (S.tests[T.n]) {
    S.tests[T.n].last = total;
    const pct = Math.round((total / T.max) * 100);
    if (pct > S.tests[T.n].pct) S.tests[T.n].pct = pct;
    if (total > S.tests[T.n].best) S.tests[T.n].best = total;
    save();
  }
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;
  const unitMatch = (location.hash.match(/^#\/unit\/(\d+)/) || [])[1];
  const u = unitMatch ? unitById(+unitMatch) : null;

  if (act === 'pick') {
    if (S.ans[id]) return;
    const ok = +el.dataset.i === +el.dataset.a;
    const box = el.closest('.q');
    const opts = $$('.opt', box);
    opts.forEach((b) => { b.disabled = true; if (+b.dataset.i === +el.dataset.a) b.classList.add('right'); });
    if (!ok) el.classList.add('wrong');
    const why = box.querySelector('.why') || document.createElement('div');
    why.className = 'why ' + (ok ? 'ok' : 'no');
    why.innerHTML = (ok ? '<b>صح!</b>' : '<b>الإجابة الصح:</b> ' + esc(box.querySelector('.opt[data-i="' + el.dataset.a + '"] span:last-child').textContent)) + '<div class="why-en">' + esc(box.dataset.why || '') + '</div>';
    if (!box.querySelector('.why')) box.appendChild(why);
    markUnit(id, ok);
    if (u) refreshUnit(u);
  }
  if (act === 'reveal') {
    const m = document.querySelector('[data-model="' + id + '"]');
    const s = document.querySelector('[data-self="' + id + '"]');
    if (m) m.classList.remove('hidden');
    if (s) s.classList.remove('hidden');
  }
  if (act === 'self') {
    const v = el.dataset.v === '1';
    markUnit(id, v);
    const wrap = document.querySelector('[data-self="' + id + '"]');
    if (wrap) {
      wrap.classList.remove('hidden');
      wrap.querySelector('.sm-ok').classList.toggle('on', v);
      wrap.querySelector('.sm-no').classList.toggle('on', !v);
    }
    const m = document.querySelector('[data-model="' + id + '"]'); if (m) m.classList.remove('hidden');
    if (u) refreshUnit(u);
    if (v) toast('تمام 👌 اتسجلت');
  }
  if (act === 'check') {
    let list = [];
    try { list = JSON.parse(el.dataset.ans || '[]'); } catch (err) {}
    const inp = el.closest('.q').querySelector('input.ansbox');
    const val = norm(inp ? inp.value : '');
    const ok = val && list.some((a) => norm(a) === val || norm(a).replace(/\.$/, '') === val || sqzEq(a, inp ? inp.value : ''));
    const m = document.querySelector('[data-model="' + id + '"]');
    const s = document.querySelector('[data-self="' + id + '"]');
    if (m) m.classList.remove('hidden');
    if (s) s.classList.remove('hidden');
    if (ok) { markUnit(id, true); toast('صح! تمام'); }
    else { toast('قارن إجابتك بالنموذج وقيّم نفسك'); }
    if (u) refreshUnit(u);
  }
  if (act === 'seek') { jumpToUnit(+el.dataset.t, el.dataset.u, el); }
  if (act === 'starttest') { startTest(+el.dataset.n, el.dataset.mode); }
  if (act === 'submit') { submitTest(); }
  if (act === 'tpick') {
    const k = el.dataset.k;
    T.answers[k] = +el.dataset.i;
    const box = el.closest('.q');
    $$('.opt', box).forEach((b) => b.classList.remove('sel'));
    el.classList.add('sel');
    if (T.mode === 'practice') {
      const ok = +el.dataset.i === +el.dataset.a;
      $$('.opt', box).forEach((b) => { if (+b.dataset.i === +el.dataset.a) b.classList.add('right'); });
      if (!ok) el.classList.add('wrong');
    }
    const total = T.secs.reduce((a, s) => a + s.items.filter((i) => i.kind === 'mcq').length, 0);
    const done = Object.keys(T.answers).length;
    const bar = $('#tbar'); if (bar) bar.style.width = Math.min(100, (done / total) * 100) + '%';
  }
  if (act === 'rself') {
    const v = el.dataset.v === '1';
    T.self[id] = v ? +el.dataset.m : 0;
    const wrap = el.closest('.selfmark');
    wrap.querySelector('.sm-ok').classList.toggle('on', v);
    wrap.querySelector('.sm-no').classList.toggle('on', !v);
    updateResultNumbers();
  }
});
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-act="tdraft"]');
  if (el && T) T.answers[el.dataset.k] = el.value;
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'stName') { S.name = e.target.value.trim(); save(); }
});

/* ---------- router ---------- */
function route() {
  const h = location.hash || '#/';
  const parts = h.replace(/^#\/?/, '').split('/');
  if (!DATA) return;
  if (!h || h === '#/' || parts[0] === '') return viewHome();
  if (parts[0] === 'units') return viewUnits();
  if (parts[0] === 'unit') return viewUnit(+parts[1], parts[2]);
  if (parts[0] === 'exams') return viewExams();
  if (parts[0] === 'test') return viewTest(+parts[1]);
  if (parts[0] === 'cert') return viewCert(+parts[1]);
  if (parts[0] === 'video') return viewVideo();
  if (parts[0] === 'paper') return viewPaper();
  return viewHome();
}
window.addEventListener('hashchange', route);
document.addEventListener('DOMContentLoaded', async () => {
  try {
    DATA = await fetch('content.json?v=10').then((r) => r.json());
  } catch (e) {
    document.getElementById('app').innerHTML = '<div class="wrap"><div class="card"><h3>مشكلة في التحميل</h3><p>افتح الصفحة من خلال السيرفر (مش من الملف مباشرة).</p></div></div>';
    return;
  }
  route();
});
