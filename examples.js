const EXAMPLES = {
  'وابستگی داده (forwarding)': `addi $t0, $zero, 5
addi $t1, $zero, 7
add  $t2, $t0, $t1
sub  $t3, $t2, $t0
and  $t4, $t3, $t2`,
  'خطر load-use': `addi $t0, $zero, 42
sw   $t0, 0($zero)
lw   $t1, 0($zero)
add  $t2, $t1, $t1   # یک stall اجباری`,
  'حلقه: جمع ۱ تا ۱۰': `      addi $t0, $zero, 0    # sum
      addi $t1, $zero, 1    # i
      addi $t2, $zero, 11
loop: add  $t0, $t0, $t1
      addi $t1, $t1, 1
      bne  $t1, $t2, loop
      sw   $t0, 0($zero)    # 55`,
  'دنباله فیبوناچی در حافظه': `      addi $t0, $zero, 0
      addi $t1, $zero, 1
      addi $t2, $zero, 0    # آدرس
      addi $t3, $zero, 40   # ده خانه
loop: sw   $t0, 0($t2)
      add  $t4, $t0, $t1
      add  $t0, $t1, $zero
      add  $t1, $t4, $zero
      addi $t2, $t2, 4
      bne  $t2, $t3, loop`
};
