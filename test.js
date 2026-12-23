// اجرا:  node test.js
const assert = require('assert');
const { assemble } = require('./assembler.js');
const { CPU, alu } = require('./cpu.js');

function run(source, forwarding = true) {
  const cpu = new CPU(assemble(source), { forwarding });
  assert(cpu.run(), 'برنامه تمام نشد');
  return cpu;
}

// مدل مرجع: اجرای ساده بدون pipeline
function reference(program) {
  const regs = new Array(32).fill(0), mem = new Array(256).fill(0);
  let pc = 0;
  while (pc < program.length) {
    const ins = program[pc++];
    const [a = 0, b = 0] = ins.src.map(r => regs[r]);
    if (ins.op === 'lw') { if (ins.dest !== null) regs[ins.dest] = mem[(a + ins.imm) / 4]; }
    else if (ins.op === 'sw') mem[(a + ins.imm) / 4] = b;
    else if (ins.op === 'beq') { if (a === b) pc = ins.imm; }
    else if (ins.op === 'bne') { if (a !== b) pc = ins.imm; }
    else if (ins.op === 'j') pc = ins.imm;
    else if (ins.dest !== null) regs[ins.dest] = alu(ins, a, b);
  }
  return { regs, mem };
}

// زمان‌بندی
const chain = 'addi $t0,$zero,1\nadd $t1,$t0,$t0\nadd $t2,$t1,$t1';
assert.strictEqual(run(chain).cycle, 7);
assert.strictEqual(run(chain).stalls, 0);
assert.strictEqual(run(chain, false).stalls, 4);
assert.strictEqual(run('lw $t0,0($zero)\nadd $t1,$t0,$t0').stalls, 1);
assert.strictEqual(run('beq $zero,$zero,end\nnop\nnop\nend: nop').flushes, 2);
assert.strictEqual(run('j end\nnop\nend: nop').flushes, 1);

// خطاها
assert.throws(() => assemble('foo $t0'), /ناشناخته/);
assert.throws(() => assemble('add $t0,$t1'), /عملوند/);
assert.throws(() => assemble('j nowhere'), /برچسب/);
assert.throws(() => run('lw $t0,2($zero)'), /آدرس/);

// مقایسه با مدل مرجع روی برنامه‌های تصادفی
let seed = 7;
const rand = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
const reg = () => '$t' + rand(4);
const TOTAL = 3000;
for (let t = 0; t < TOTAL; t++) {
  const lines = [];
  const length = 5 + rand(20);
  for (let i = 0; i < length; i++) {
    const label = 'L' + (i + 1 + rand(length - i)); // فقط پرش رو به جلو
    const choices = [
      () => `add ${reg()},${reg()},${reg()}`, () => `sub ${reg()},${reg()},${reg()}`,
      () => `addi ${reg()},${reg()},${rand(9) - 4}`, () => `slt ${reg()},${reg()},${reg()}`,
      () => `lw ${reg()},${4 * rand(4)}($zero)`, () => `sw ${reg()},${4 * rand(4)}($zero)`,
      () => `beq ${reg()},${reg()},${label}`, () => `bne ${reg()},${reg()},${label}`,
      () => `j ${label}`
    ];
    lines.push(`L${i}: ${choices[rand(choices.length)]()}`);
  }
  lines.push(`L${length}: nop`);
  const source = lines.join('\n');
  const expected = reference(assemble(source));
  for (const forwarding of [true, false]) {
    const cpu = run(source, forwarding);
    assert.deepStrictEqual(cpu.regs, expected.regs, source);
    assert.deepStrictEqual(cpu.mem, expected.mem, source);
  }
}
console.log('همه تست‌ها موفق بود (' + TOTAL + ' برنامه تصادفی)');
