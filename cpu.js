// هسته شبیه‌ساز: پردازنده پنج مرحله‌ای IF ID EX MEM WB
(function (global) {
  const MEM_WORDS = 256;

  function alu(ins, a, b) {
    const imm = ins.imm;
    switch (ins.op) {
      case 'add': return (a + b) | 0;
      case 'sub': return (a - b) | 0;
      case 'and': return a & b;
      case 'or':  return a | b;
      case 'xor': return a ^ b;
      case 'slt': return a < b ? 1 : 0;
      case 'mul': return Math.imul(a, b);
      case 'addi': return (a + imm) | 0;
      case 'andi': return a & (imm & 0xffff);
      case 'ori':  return a | (imm & 0xffff);
      case 'slti': return a < imm ? 1 : 0;
      case 'sll':  return a << (imm & 31);
      case 'srl':  return (a >>> (imm & 31)) | 0;
      case 'lw': case 'sw': return (a + imm) | 0;
      default: return 0;
    }
  }

  class CPU {
    constructor(program, options = {}) {
      this.program = program;
      this.forwarding = options.forwarding !== false;
      this.regs = new Array(32).fill(0);
      this.mem = new Array(MEM_WORDS).fill(0);
      this.pc = 0;
      // رجیسترهای بین مراحل
      this.ifid = null; this.idex = null; this.exmem = null; this.memwb = null;
      this.held = null; // دستوری که به خاطر stall در IF مانده
      this.cycle = 0; this.stalls = 0; this.flushes = 0; this.completed = 0; this.forwards = 0;
      this.timeline = []; // برای نمودار pipeline
      this.events = [];
    }

    get done() {
      return this.pc >= this.program.length && !this.ifid && !this.idex && !this.exmem && !this.memwb;
    }

    wordIndex(address) {
      if (address % 4 !== 0 || address < 0 || address >= MEM_WORDS * 4)
        throw new Error('آدرس حافظه نامعتبر: ' + address + ' (باید مضرب ۴ و بین ۰ تا ۱۰۲۰ باشد)');
      return address / 4;
    }

    mark(slot, stage) { if (slot) slot.row.cells[this.cycle] = stage; }

    step() {
      if (this.done) return false;
      this.cycle++;
      this.events = [];
      const { ifid, idex, exmem, memwb } = this;

      // WB: اول نوشته می‌شود تا ID در همین سیکل مقدار جدید را بخواند
      this.mark(memwb, 'WB');
      if (memwb) {
        if (memwb.ins.dest !== null) this.regs[memwb.ins.dest] = memwb.value;
        this.completed++;
      }

      // MEM
      this.mark(exmem, 'MEM');
      let nextMemwb = null;
      if (exmem) {
        let value = exmem.value;
        if (exmem.ins.op === 'lw') value = this.mem[this.wordIndex(exmem.value)];
        if (exmem.ins.op === 'sw') this.mem[this.wordIndex(exmem.value)] = exmem.store;
        nextMemwb = { ...exmem, value };
      }

      // EX
      this.mark(idex, 'EX');
      let nextExmem = null, branchTarget = null;
      if (idex) {
        const operands = idex.ins.src.map((r, i) => {
          if (!this.forwarding || r === 0) return idex.values[i];
          if (exmem && exmem.ins.dest === r && exmem.ins.op !== 'lw') return this.forward('EX/MEM', r, exmem.value);
          if (memwb && memwb.ins.dest === r) return this.forward('MEM/WB', r, memwb.value);
          return idex.values[i];
        });
        const [a = 0, b = 0] = operands;
        const op = idex.ins.op;
        nextExmem = { ...idex, value: alu(idex.ins, a, b), store: b };
        if ((op === 'beq' && a === b) || (op === 'bne' && a !== b)) branchTarget = idex.ins.imm;
      }

      // IF
      let fetched = this.held;
      if (!fetched && this.pc < this.program.length) {
        const ins = this.program[this.pc];
        fetched = { ins, row: { text: ins.text, cells: {} } };
        this.timeline.push(fetched.row);
      }

      // پرش شرطی: دو دستور اشتباه حذف می‌شوند (فرض: پرش انجام نمی‌شود)
      if (branchTarget !== null) {
        for (const slot of [ifid, fetched]) if (slot) { this.mark(slot, 'X'); this.flushes++; }
        this.events.push('پرش انجام شد؛ دستورهای بعدی flush شدند');
        this.pc = branchTarget;
        this.ifid = null; this.idex = null; this.held = null;
      } else if (ifid && this.hazard(ifid.ins)) {
        this.mark(ifid, 'ID');
        this.mark(fetched, 'IF');
        this.stalls++;
        this.events.push('وابستگی داده: یک سیکل stall برای «' + ifid.ins.text + '»');
        this.idex = null;
        this.held = fetched;
      } else {
        this.mark(ifid, 'ID');
        this.idex = ifid ? { ...ifid, values: ifid.ins.src.map(r => this.regs[r]) } : null;
        this.held = null;
        if (ifid && ifid.ins.op === 'j') {
          if (fetched) { this.mark(fetched, 'X'); this.flushes++; }
          this.events.push('دستور j: یک دستور flush شد');
          this.pc = ifid.ins.imm;
          this.ifid = null;
        } else {
          this.mark(fetched, 'IF');
          this.ifid = fetched;
          if (fetched) this.pc++;
        }
      }

      this.exmem = nextExmem;
      this.memwb = nextMemwb;
      return true;
    }

    forward(from, register, value) {
      this.forwards++;
      this.events.push('forwarding از ' + from + ' برای رجیستر ' + register);
      return value;
    }

    // واحد تشخیص hazard
    hazard(ins) {
      const needs = slot => slot && slot.ins.dest !== null && ins.src.includes(slot.ins.dest);
      if (this.forwarding) return needs(this.idex) && this.idex.ins.op === 'lw';
      return needs(this.idex) || needs(this.exmem);
    }

    run(limit = 10000) {
      while (!this.done && this.cycle < limit) this.step();
      return this.done;
    }
  }

  const api = { CPU, alu, MEM_WORDS };
  if (typeof module !== 'undefined') module.exports = api; else global.Pipeline = api;
})(this);
