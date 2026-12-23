// رابط کاربری
(function () {
  const $ = id => document.getElementById(id);
  let cpu = null, timer = null;
  const STAGES = [['IF', 'fetch', 'واکشی'], ['ID', 'decode', 'رمزگشایی'], ['EX', 'execute', 'اجرا'],
    ['MEM', 'memory', 'حافظه'], ['WB', 'write', 'نوشتن نتیجه']];

  function runButton(name, label) {
    $('run').innerHTML = icon(name) + '<span>' + label + '</span>';
  }

  function stop() { clearInterval(timer); timer = null; runButton('play', 'اجرا'); }

  function load() {
    stop();
    $('error').textContent = '';
    try {
      cpu = new Pipeline.CPU(Assembler.assemble($('code').value), { forwarding: $('forwarding').checked });
    } catch (e) {
      cpu = null;
      $('error').textContent = e.message;
    }
    render();
  }

  function advance(count) {
    if (!cpu) return;
    try {
      for (let i = 0; i < count && cpu.cycle < 10000; i++) if (!cpu.step()) break;
      if (cpu.cycle >= 10000 && !cpu.done) { stop(); $('error').textContent = 'بیش از ۱۰۰۰۰ سیکل؛ شاید حلقه بی‌نهایت است.'; }
    } catch (e) { stop(); $('error').textContent = e.message; }
    if (cpu.done) stop();
    render();
  }

  function back() {
    if (!cpu || cpu.cycle === 0) return;
    const target = cpu.cycle - 1;
    load();
    advance(target);
  }

  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function render() {
    const c = cpu || new Pipeline.CPU([]);
    const cpi = c.completed ? (c.cycle / c.completed).toFixed(2) : '-';
    $('stats').replaceChildren(...[
      ['clock', 'سیکل', c.cycle], ['check', 'دستور کامل‌شده', c.completed], ['gauge', 'CPI', cpi],
      ['pause', 'stall', c.stalls], ['trash', 'flush', c.flushes], ['forward', 'forward', c.forwards]
    ].map(([name, label, value]) => {
      const box = element('div', undefined, 'stat');
      box.innerHTML = icon(name);
      box.append(element('b', value), element('span', label));
      return box;
    }));

    // نمای زنده: هر مرحله الان روی کدام دستور کار می‌کند
    $('stages').replaceChildren(...STAGES.map(([stage, name, title]) => {
      const row = c.timeline.find(r => r.cells[c.cycle] === stage);
      const card = element('div', undefined, 'stage ' + (row ? 'busy ' : '') + 'c-' + stage);
      card.innerHTML = icon(name);
      const code = element('code', row ? row.text.replace(/\s+/g, ' ') : '—');
      code.dir = 'ltr';
      card.append(element('b', stage), element('span', title), code);
      return card;
    }));

    const percent = c.done && c.cycle ? 100 : c.program.length ? Math.min(95, 100 * c.pc / c.program.length) : 0;
    $('progress').style.width = percent + '%';
    $('events').textContent = c.events.join(' | ') || (c.done && c.cycle ? 'برنامه تمام شد' : 'آماده اجرا');

    $('regs').replaceChildren(...c.regs.map((v, i) => {
      const box = element('div', undefined, v ? 'cell on' : 'cell');
      box.append(element('span', '$' + Assembler.NAMES[i]), element('b', v));
      return box;
    }));

    const used = c.mem.map((v, i) => [i * 4, v]).filter(([, v]) => v !== 0);
    $('memory').replaceChildren(...(used.length ? used.map(([address, v]) => {
      const box = element('div', undefined, 'cell on');
      box.append(element('span', '[' + address + ']'), element('b', v));
      return box;
    }) : [element('p', 'همه خانه‌ها صفر است')]));

    const first = Math.max(1, c.cycle - 39);
    const rows = c.timeline.filter(r => Object.keys(r.cells).some(k => +k >= first));
    const head = element('tr');
    head.append(element('th', 'دستور'));
    for (let n = first; n <= c.cycle; n++) head.append(element('th', n));
    $('diagram').replaceChildren(head, ...rows.map(row => {
      const tr = element('tr');
      tr.append(element('th', row.text));
      for (let n = first; n <= c.cycle; n++) {
        const stage = row.cells[n] || '';
        tr.append(element('td', stage, stage));
      }
      return tr;
    }));
    const wrap = $('diagram').parentElement;
    wrap.scrollLeft = wrap.scrollWidth;
  }

  Object.keys(EXAMPLES).forEach(name => $('examples').append(element('option', name)));
  $('examples').onchange = e => { $('code').value = EXAMPLES[e.target.value]; load(); };
  $('load').onclick = load;
  $('forwarding').onchange = load;
  $('code').oninput = load;
  $('step').onclick = () => { stop(); advance(1); };
  $('back').onclick = () => { stop(); back(); };
  $('finish').onclick = () => { stop(); advance(10000); };
  $('run').onclick = () => {
    if (timer) return stop();
    if (!cpu || cpu.done) load();
    if (!cpu) return;
    runButton('pause', 'توقف');
    timer = setInterval(() => advance(1), 400);
  };

  $('code').value = Object.values(EXAMPLES)[0];
  load();
})();
