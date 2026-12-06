# 檢查「// 註解後面還接著程式」：用腳本把註解插進一行中間時，後面的指令會整段被註解掉（s05、s06 各踩一次）。
# 用法（在 3d/engine/ 下）：python cmtcheck.py   → 有印出行號就要改成 /* */
import re, glob
pat = re.compile(r'(?<![:\'"])//(?!\s*$)[^\n]*?;\s*[A-Za-z_$][\w$.]*\s*(\(|=[^=])')
n = 0
for f in sorted(glob.glob('../scenes/*v4.js')) + glob.glob('../scenes/sets4*.js') + ['acting.js', 'act4.js']:
    for i, l in enumerate(open(f, encoding='utf-8').read().split('\n'), 1):
        m = pat.search(l)
        if m and not l.lstrip().startswith('//'): n += 1; print(f, i, l[max(0, m.start() - 30):m.start() + 110])
print('hits', n)
