// Random Password Generator: every character is drawn independently and uniformly from the
// chosen character pool with the Web Crypto API's secure random numbers
// (crypto.getRandomValues), using rejection sampling so no character is more likely than
// another. Also gives the entropy of the result and how far it is below the maximum.
// The logic also loads in Node for tests: const P = require('./password-generator.js');
(function (root) {
  'use strict';

  const isNode = typeof module !== 'undefined' && module.exports;
  const A = isNode ? null : root.Apps;
  const cryptoObj = (typeof globalThis !== 'undefined' && globalThis.crypto) || (isNode ? require('crypto').webcrypto : null);

  // ------------------------------------------------------------------ character pool

  const SETS = {
    lower: 'abcdefghijklmnopqrstuvwxyz',
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789',
    symbols: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~', // the 32 printable ASCII symbols
  };
  // all four sets together: the 94 printable ASCII characters other than space
  const FULL = SETS.lower + SETS.upper + SETS.digits + SETS.symbols;
  const SIMILAR = 'il1Lo0OI|'; // characters easily mistaken for one another
  const AMBIGUOUS = '{}[]()/\\\'"`~,;:.<>'; // symbols that are hard to read or to type in some places

  // opts: {lower, upper, digits, symbols, noSimilar, noAmbiguous} → the pool, as an array
  function pool(opts) {
    let chars = '';
    for (const k of ['lower', 'upper', 'digits', 'symbols']) if (opts[k]) chars += SETS[k];
    return [...chars].filter(c => !(opts.noSimilar && SIMILAR.includes(c)) && !(opts.noAmbiguous && AMBIGUOUS.includes(c)));
  }

  // ------------------------------------------------------------------ random choice

  // A uniform integer in [0, n), by rejection sampling: values of the 32-bit draw at or above
  // the largest multiple of n are thrown away, so `x % n` has no modulo bias.
  function randomBelow(n) {
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    for (;;) {
      cryptoObj.getRandomValues(buf);
      if (buf[0] < limit) return buf[0] % n;
    }
  }

  function generate(length, chars) {
    let s = '';
    for (let i = 0; i < length; i++) s += chars[randomBelow(chars.length)];
    return s;
  }

  // ------------------------------------------------------------------ entropy

  // Entropy of the generator: L characters each chosen uniformly from N gives N^L equally
  // likely passwords, so L·log2(N) bits. This is what an attacker who knows the settings faces.
  const genBits = (length, n) => length * Math.log2(n);

  // Character (Shannon) entropy of one password, from how often each character occurs in it:
  // L · (−Σ p_c log2 p_c) bits. Repeated characters lower it.
  function charBits(pw) {
    const chars = [...pw], counts = new Map();
    for (const c of chars) counts.set(c, (counts.get(c) || 0) + 1);
    let h = 0;
    for (const k of counts.values()) { const p = k / chars.length; h -= p * Math.log2(p); }
    return chars.length * h;
  }

  // The most character entropy a password of length L from N characters can have: counts as
  // even as possible (all different when L ≤ N).
  function charBitsMax(length, n) {
    if (length === 0 || n === 0) return 0;
    const q = Math.floor(length / n), r = length % n;
    let h = 0;
    if (r) h -= r * ((q + 1) / length) * Math.log2((q + 1) / length);
    if (q) h -= (n - r) * (q / length) * Math.log2(q / length);
    return length * h;
  }

  // Generate `count` passwords and return them all, with the one of highest character
  // entropy first among ties broken by the order they were made.
  function bestOf(count, length, chars) {
    const all = [];
    for (let i = 0; i < count; i++) { const pw = generate(length, chars); all.push({ pw, bits: charBits(pw), i }); }
    const ranked = all.slice().sort((a, b) => b.bits - a.bits || a.i - b.i);
    return { best: ranked[0], ranked };
  }

  const core = { SETS, FULL, SIMILAR, AMBIGUOUS, pool, randomBelow, generate, genBits, charBits, charBitsMax, bestOf };
  if (isNode) { module.exports = core; return; }

  // ------------------------------------------------------------------ page

  const $ = (sel, el = document) => el.querySelector(sel);
  const app = $('[data-app="password-generator"]');
  if (!app) return;
  const esc = A.escapeHtml;
  const KEY = 'apps.password-generator';
  const form = $('[data-form]', app), out = $('[data-out]', app), many = $('[data-many]', app);
  const BOXES = ['lower', 'upper', 'digits', 'symbols', 'noSimilar', 'noAmbiguous'];
  const MIN_LEN = 4, MAX_LEN = 128;

  // only the settings are kept between visits, never a password
  const saved = A.load(KEY, null) || {};
  if (saved.length) form.len.value = saved.length;
  for (const n of BOXES) if (typeof saved[n] === 'boolean') form[n].checked = saved[n];

  const f2 = x => x.toFixed(1);
  const pct = (a, b) => (b > 0 ? (100 * a / b) : 0).toFixed(1);

  function settings() {
    const o = { length: Math.round(Number(form.len.value)) };
    for (const n of BOXES) o[n] = form[n].checked;
    return o;
  }

  function check(o) {
    if (!(o.length >= MIN_LEN && o.length <= MAX_LEN)) return `The length must be a whole number from ${MIN_LEN} to ${MAX_LEN}.`;
    if (!o.lower && !o.upper && !o.digits && !o.symbols) return 'Tick at least one kind of character.';
    if (pool(o).length < 2) return 'These settings leave fewer than two characters to choose from.';
    return '';
  }

  // the entropy panel for one password
  function report(pw, o, chars, extra = '') {
    const L = o.length, N = chars.length;
    const g = genBits(L, N), gMax = genBits(L, FULL.length);
    const c = charBits(pw), cMax = charBitsMax(L, N);
    const level = g >= 100 ? ['very strong', 'good'] : g >= 72 ? ['strong', 'good'] : g >= 50 ? ['fair', 'ok'] : ['weak', 'bad'];
    return `<div class="pw-box">
        <code class="pw-text" data-pw>${esc(pw)}</code>
        <button type="button" class="btn" data-copy>Copy</button>
      </div>
      ${extra}
      <div class="pw-score">
        <div class="pw-max">
          <span class="label">Maximum possible entropy</span>
          <span class="pw-max-num"><b>${f2(gMax)}</b> bits</span>
          <span class="hint">length ${L} × log<sub>2</sub>(${FULL.length}) — all ${FULL.length} printable characters, nothing excluded</span>
        </div>
        ${scoreRow('Entropy of this password', g, gMax,
          `${L} × log<sub>2</sub>(${N}) with your ${N} characters. ${gMax - g < 1e-9 ? 'Equal to the maximum.'
            : `${f2(gMax - g)} bits (${pct(gMax - g, gMax)}%) below the maximum, because your settings leave out ${FULL.length - N} characters.`}`)}
        ${scoreRow('Character entropy of this password', c, cMax,
          `How varied this password is; at most ${f2(cMax)} bits for ${L} characters from ${N}. ${cMax - c < 1e-9 ? 'No character repeats more than it has to.'
            : `${f2(cMax - c)} bits (${pct(cMax - c, cMax)}%) below its most, because some characters repeat.`}`)}
        <p class="hint pw-key">Bits = entropy, log<sub>2</sub> of the number of equally likely passwords; each extra bit doubles the guesses needed.</p>
      </div>
      <p class="dp-plain ${level[1]}"><b>In plain words:</b> ${f2(g)} bits is <b>${level[0]}</b>.
        Someone who knows exactly how this password was made, and tries ten billion guesses a second, would need about
        ${esc(crackTime(g))} on average to find it.</p>`;
  }

  // one row of the entropy panel: bits out of `max`, with a bar for the share
  function scoreRow(label, bits, max, hint) {
    const s = max > 0 ? Math.min(100, Math.floor(100 * bits / max + 1e-9)) : 0;
    const cls = s >= 95 ? 'good' : s >= 75 ? 'ok' : 'bad';
    return `<div class="pw-row">
        <div class="pw-row-head"><span class="label">${label}</span>
          <span class="pw-bits"><b>${f2(bits)}</b> of ${f2(max)} bits</span></div>
        <div class="pw-bar" role="img" aria-label="${f2(bits)} of ${f2(max)} bits"><span class="${cls}" style="width:${s}%"></span></div>
        <p class="hint">${hint}</p>
      </div>`;
  }

  // the average time to find a password with `bits` of entropy at 1e10 guesses a second
  function crackTime(bits) {
    const sec = Math.pow(2, bits - 1) / 1e10;
    const units = [['years', 31557600], ['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]];
    for (const [u, s] of units) {
      if (sec >= s || u === 'seconds') {
        const v = sec / s;
        if (v < 1) return 'less than a second';
        if (v >= 1e6) { const [m, e] = v.toExponential(1).split('e+'); return `${m} × 10^${e} ${u}`; }
        return `${Math.round(v).toLocaleString('en')} ${u}`;
      }
    }
    return '';
  }

  function store() { A.save(KEY, settings()); }

  function one() {
    const o = settings(), err = check(o);
    many.innerHTML = '';
    if (err) { out.innerHTML = `<p class="notice">${esc(err)}</p>`; return; }
    const chars = pool(o);
    out.innerHTML = report(generate(o.length, chars), o, chars);
  }

  function hundred() {
    const o = settings(), err = check(o);
    if (err) { out.innerHTML = `<p class="notice">${esc(err)}</p>`; many.innerHTML = ''; return; }
    const chars = pool(o), { best, ranked } = bestOf(100, o.length, chars);
    const cMax = charBitsMax(o.length, chars.length);
    const atMax = ranked.filter(r => cMax - r.bits < 1e-9).length;
    out.innerHTML = report(best.pw, o, chars, `<p class="small">Picked from 100 new passwords: this one (number ${best.i + 1})
      has the highest character entropy. ${atMax} of the 100 reach the most possible (${f2(cMax)} bits); among equals the first one made is kept.</p>`);
    many.innerHTML = `<details class="settings"><summary>Show all 100, highest character entropy first</summary>
      <ol class="pw-list">${ranked.map(r => `<li><code>${esc(r.pw)}</code> <span class="hint">${f2(r.bits)} bits</span></li>`).join('')}</ol>
      </details>
      <p class="hint">Every one of the 100 has the same password entropy, ${f2(genBits(o.length, chars.length))} bits, because they come from the same settings.
        Choosing among them only avoids repeated characters; it does not make the password harder to guess.
        Strictly, picking one of 100 by a rule can cost up to log<sub>2</sub>(100) ≈ 6.6 bits against an attacker who knows the rule.</p>`;
  }

  out.addEventListener('click', e => {
    if (e.target.closest('[data-copy]')) A.copy($('[data-pw]', out).textContent, e.target.closest('[data-copy]'));
  });
  form.addEventListener('input', () => { store(); one(); });
  form.addEventListener('submit', e => { e.preventDefault(); one(); });
  $('[data-hundred]', app).addEventListener('click', hundred);

  one();
})(this);
