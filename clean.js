// Nazzif core: pure Arabic text cleaning functions (no DOM), unit-tested in Node.
(function (root) {
  // الحركات الأساسية — تُحذف مع خيار التشكيل (064B-065F و 0670)
  const TASHKEEL = new RegExp('[\\u064B-\\u065F\\u0670]', 'g');
  // علامات قرآنية (0610-061A و 06D6-06ED) — لا تُحذف إلا بخيار صريح
  const QURAN = new RegExp('[\\u0610-\\u061A\\u06D6-\\u06ED]', 'g');
  const TATWEEL = /\u0640/g;
  // مفتاح-كاب: رقم أو # أو * ثم FE0F اختياري ثم 20E3
  const KEYCAP = /[#*0-9]\uFE0F?\u20E3/gu;
  // إيموجي: أعلام 1F1E6-1F1FF، النطاقات الأساسية، متفرقات 2B00-2BFF (النجوم)، 20E3، FE0F، ZWJ 200D
  const EMOJI = /[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u20E3\uFE0F\u200D]/gu;
  const URLS = /\bhttps?:\/\/[^\s]+|\bwww\.[^\s]+/gi;
  const URL_TAIL = /[.,;:!؟?،؛)\]}"'»]+$/u;
  // رموز خفية — مع الإبقاء على ZWNJ (200C) وZWJ (200D) لأنهما حرفان وظيفيان
  const INVISIBLE = new RegExp('[\\u200B\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069\\uFEFF]', 'g');
  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩', FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

  function digits(s, to) {
    s = s.replace(/[٠-٩۰-۹0-9]/g, ch => {
      let n = AR_DIGITS.indexOf(ch); if (n < 0) n = FA_DIGITS.indexOf(ch); if (n < 0) n = +ch;
      return to === 'ar' ? AR_DIGITS[n] : String(n);
    });
    // فواصل الأرقام تتحول مع الاتجاه (٫ U+066B و ٬ U+066C)
    if (to === 'en') s = s.replace(/٫/g, '.').replace(/٬/g, ',');
    else s = s.replace(/(\p{N})\.(\p{N})/gu, '$1٫$2').replace(/(\p{N}),(\p{N})/gu, '$1٬$2');
    return s;
  }
  function normalizeLetters(s) {
    return s.replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ک/g, 'ك').replace(/ی/g, 'ي');
  }
  function fixPunct(s) {
    const latinOrDigit = c => /[A-Za-z0-9٠-٩۰-۹]/.test(c);
    return s.replace(/\s*([،؛؟!.,;:])\s*/g, (m, p, off, str) => {
      const before = str[off - 1] || '', after = str[off + m.length] || '';
      // لا تلمس . أو : أو ، وهي داخل رقم أو رابط أو بريد (جانباها لاتيني/رقم وبلا مسافات)
      if (!/\s/.test(m) && /[.,:]/.test(p) && latinOrDigit(before) && latinOrDigit(after)) return m;
      // لا تلمس "://" ولا النقطتين داخل رابط أو بريد
      if (p === ':' && after === '/') return m;
      const map = { ',': '،', ';': '؛', '?': '؟' };
      return (map[p] || p) + ' ';
    }).replace(/ +$/gm, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
  }
  function clean(text, o) {
    o = Object.assign({ tashkeel: true, tatweel: true, invisible: true, letters: false, taMarbuta: false,
      digits: 'keep', emoji: false, urls: false, spaces: true, blankLines: true, punct: false, trim: true, quranic: false }, o);
    let s = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
    if (o.invisible) s = s.replace(INVISIBLE, '');
    if (o.urls) s = s.replace(URLS, m => { const kept = m.replace(URL_TAIL, ''); return m.slice(kept.length); });
    if (o.emoji) s = s.replace(KEYCAP, '').replace(EMOJI, '');
    if (o.tashkeel) s = s.replace(TASHKEEL, '');
    if (o.quranic) s = s.replace(QURAN, '');
    if (o.tatweel) s = s.replace(TATWEEL, '');
    if (o.letters) s = normalizeLetters(s);
    if (o.taMarbuta) s = s.replace(/ة/g, 'ه');
    if (o.digits === 'ar' || o.digits === 'en') s = digits(s, o.digits);
    if (o.punct) s = fixPunct(s);
    if (o.spaces) s = s.replace(/[ \t\u00A0]+/g, ' ').replace(/ *\n */g, '\n');
    if (o.blankLines) s = s.replace(/\n{3,}/g, '\n\n');
    if (o.trim) s = s.trim();
    return s;
  }
  function stats(text) {
    const t = String(text || '');
    const words = (t.trim().match(/\S+/g) || []).length;
    const chars = [...t].length;
    const noSpace = [...t.replace(/\s/g, '')].length;
    const marks = (t.match(TASHKEEL) || []).length;
    const lines = t ? t.split('\n').length : 0;
    return { words, chars, noSpace, marks, lines, minutes: Math.max(words ? 1 : 0, Math.round(words / 180)) };
  }
  // WhatsApp-style formatting helpers (wrap each non-empty line)
  function wa(text, kind) {
    const w = { bold: '*', italic: '_', strike: '~', mono: '```' }[kind];
    if (!w) return text;
    return String(text).split('\n').map(l => l.trim() ? w + l.trim() + w : l).join('\n');
  }
  const api = { clean, stats, wa, digits, normalizeLetters, fixPunct };
  if (typeof module !== 'undefined') module.exports = api; else root.Nazzif = api;
})(typeof self !== 'undefined' ? self : this);
