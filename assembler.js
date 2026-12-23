// اسمبلر: متن اسمبلی را به لیستی از دستورها تبدیل می‌کند (دو مرحله‌ای).
(function (global) {
  const NAMES = ['zero','at','v0','v1','a0','a1','a2','a3','t0','t1','t2','t3','t4','t5','t6','t7',
    's0','s1','s2','s3','s4','s5','s6','s7','t8','t9','k0','k1','gp','sp','fp','ra'];
  const FORMATS = {
    add: 'R', sub: 'R', and: 'R', or: 'R', xor: 'R', slt: 'R', mul: 'R',
    addi: 'I', andi: 'I', ori: 'I', slti: 'I', sll: 'I', srl: 'I',
    lw: 'M', sw: 'M', beq: 'B', bne: 'B', j: 'J', nop: 'N'
  };
  const COUNT = { R: 3, I: 3, M: 2, B: 3, J: 1, N: 0 };

  function fail(line, msg) { throw new Error('خط ' + line + ': ' + msg); }

  function register(token, line) {
    const m = /^\$(\w+)$/.exec(token);
    if (m) {
      if (/^\d+$/.test(m[1]) && +m[1] < 32) return +m[1];
      const i = NAMES.indexOf(m[1].toLowerCase());
      if (i >= 0) return i;
    }
    fail(line, 'رجیستر نامعتبر: ' + token);
  }

  function number(token, line) {
    if (!/^-?(0x[0-9a-f]+|\d+)$/i.test(token)) fail(line, 'عدد نامعتبر: ' + token);
    const v = token[0] === '-' ? -Number(token.slice(1)) : Number(token);
    if (v < -32768 || v > 65535) fail(line, 'عدد خارج از محدوده ۱۶ بیتی: ' + token);
    return v;
  }

  function assemble(source) {
    const labels = new Map();
    const lines = [];
    // مرحله اول: پیدا کردن برچسب‌ها
    source.split('\n').forEach((raw, i) => {
      let text = raw.replace(/#.*/, '').trim();
      let m;
      while ((m = /^([A-Za-z_]\w*)\s*:\s*/.exec(text))) {
        if (labels.has(m[1])) fail(i + 1, 'برچسب تکراری: ' + m[1]);
        labels.set(m[1], lines.length);
        text = text.slice(m[0].length);
      }
      if (text) lines.push({ text, line: i + 1 });
    });

    function target(token, line) {
      if (!labels.has(token)) fail(line, 'برچسب پیدا نشد: ' + token);
      return labels.get(token);
    }

    // مرحله دوم: ترجمه دستورها
    return lines.map(({ text, line }, index) => {
      const m = /^(\S+)\s*(.*)$/.exec(text);
      const op = m[1].toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(FORMATS, op)) fail(line, 'دستور ناشناخته: ' + m[1]);
      const format = FORMATS[op];
      const args = m[2] ? m[2].split(',').map(s => s.trim()) : [];
      if (args.length !== COUNT[format]) fail(line, 'دستور ' + op + ' باید ' + COUNT[format] + ' عملوند داشته باشد');

      // dest: رجیستر مقصد ، src: رجیسترهایی که دستور می‌خواند
      const ins = { op, format, text, index, dest: null, src: [], imm: 0 };
      if (format === 'R') {
        ins.dest = register(args[0], line);
        ins.src = [register(args[1], line), register(args[2], line)];
      } else if (format === 'I') {
        ins.dest = register(args[0], line);
        ins.src = [register(args[1], line)];
        ins.imm = number(args[2], line);
      } else if (format === 'M') {
        const mem = /^(-?\w*)\s*\(\s*(\$\w+)\s*\)$/.exec(args[1]);
        if (!mem) fail(line, 'آدرس باید شبیه 8($t0) باشد');
        ins.imm = mem[1] ? number(mem[1], line) : 0;
        const base = register(mem[2], line);
        if (op === 'lw') { ins.dest = register(args[0], line); ins.src = [base]; }
        else ins.src = [base, register(args[0], line)];
      } else if (format === 'B') {
        ins.src = [register(args[0], line), register(args[1], line)];
        ins.imm = target(args[2], line);
      } else if (format === 'J') {
        ins.imm = target(args[0], line);
      }
      if (ins.dest === 0) ins.dest = null; // رجیستر صفر همیشه صفر است
      return ins;
    });
  }

  const api = { assemble, NAMES };
  if (typeof module !== 'undefined') module.exports = api; else global.Assembler = api;
})(this);
