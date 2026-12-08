(function () {
  const $ = id => document.getElementById(id);
  const src = $('src'), out = $('out'), msg = $('msg');
  const KEY = 'nazzif-opts';
  const num = n => n.toLocaleString('ar-EG');
  function opts() {
    const o = { digits: $('digits').value };
    document.querySelectorAll('[data-k]').forEach(c => (o[c.dataset.k] = c.checked));
    return o;
  }
  function say(t) { msg.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => (msg.textContent = ''), 2500); }
  function render() {
    out.value = Nazzif.clean(src.value, opts());
    const a = Nazzif.stats(src.value), b = Nazzif.stats(out.value);
    $('stats').innerHTML =
      '<div><dt>الكلمات</dt><dd>' + num(b.words) + '</dd></div>' +
      '<div><dt>الأحرف</dt><dd>' + num(b.chars) + '</dd></div>' +
      '<div><dt>بدون مسافات</dt><dd>' + num(b.noSpace) + '</dd></div>' +
      '<div><dt>الأسطر</dt><dd>' + num(b.lines) + '</dd></div>' +
      '<div><dt>تشكيل محذوف</dt><dd>' + num(a.marks - b.marks) + '</dd></div>' +
      '<div><dt>وقت القراءة</dt><dd>' + (b.minutes ? num(b.minutes) + ' د' : '٠') + '</dd></div>';
    try { localStorage.setItem(KEY, JSON.stringify(opts())); } catch (e) {}
  }
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) { document.querySelectorAll('[data-k]').forEach(c => { if (c.dataset.k in s) c.checked = !!s[c.dataset.k]; }); if (s.digits) $('digits').value = s.digits; }
  } catch (e) {}
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    out.focus(); out.select();
    try { return document.execCommand('copy'); } catch (e) { return false; }
  }
  src.addEventListener('input', render);
  document.querySelectorAll('[data-k],#digits').forEach(c => c.addEventListener('change', render));
  $('clear').onclick = () => { src.value = ''; render(); src.focus(); };
  $('paste').onclick = async () => {
    try { src.value = await navigator.clipboard.readText(); render(); say('تم اللصق'); }
    catch (e) { say('المتصفح منع القراءة من الحافظة. الصق بالضغط على Ctrl+V داخل المربع.'); src.focus(); }
  };
  $('copy').onclick = async () => say((await copyText(out.value)) ? 'تم النسخ' : 'تعذر النسخ، حدد النص وانسخه يدويًا');
  $('use').onclick = () => { src.value = out.value; render(); say('أصبحت النتيجة هي النص الأصلي'); };
  $('dl').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([out.value], { type: 'text/plain;charset=utf-8' }));
    a.download = 'nazzif.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  document.querySelectorAll('[data-wa]').forEach(b => b.onclick = () => { out.value = Nazzif.wa(out.value, b.dataset.wa); say('أُضيف تنسيق واتساب إلى النتيجة'); });
  render();
})();
