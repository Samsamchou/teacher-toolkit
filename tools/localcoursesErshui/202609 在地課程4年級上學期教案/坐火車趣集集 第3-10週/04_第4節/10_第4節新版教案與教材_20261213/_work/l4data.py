"""l4data.py — 第 4 節新版共用資料（網站 schedule.ts 與臺鐵 2026-12-13 依車次查詢一致）。改任務只改這裡，再跑 python -I l4data.py 檢查。"""
CHECKED = '2026-12-13'
WARN = '依臺鐵真實車次編製的課堂模擬教材｜查詢日期 2026-12-13｜不可作實際乘車依據'
DEFAULT_WINDOW = ('09:00', '14:00')   # 網站預設時段

# 車次, 車種, 二水出發, 集集到, 水里到, 車埕到（網站 schedule.ts 的 09:00–14:00 四班）
TRAINS = [('2707', '區間快', '09:15', '09:49', '10:02', '10:08'),
          ('2711', '區間', '10:40', '11:10', '11:23', '11:29'),
          ('2713', '區間', '11:57', '12:30', '12:43', '12:49'),
          ('2715', '區間', '13:20', '13:50', '14:03', '14:09')]
IDX = {'集集': 3, '水里': 4, '車埕': 5}

# 第 3 節已用過的答案（不可重複）：三輪、出口票、影片例題、男孩示範票
USED_L3 = {('2707', '集集'), ('2713', '車埕'), ('2715', '水里'), ('2711', '水里'),
           ('2707', '車埕'), ('2711', '集集')}
# 影片示範沿用第 3 節影片已公布的例題（不出題）
VIDEO_DEMO = {'say': '我要去車埕，10:15 以前到。', 'to': '車埕', 'window': DEFAULT_WINDOW,
              'answer': ('2707', '09:15', '10:08')}

# 任務卡：window＝在網站第 2 步要選的時段；arrive_by／arrive_after＝抵達條件；retry＝沒有車時改用的時段
TASKS = [
    {'key': 'A', 'who': '媽媽', 'img': '05_母親_介紹', 'round': '第 1 輪',
     'say': '我要去集集，12:00 以後、13:00 以前到集集。', 'to': '集集',
     'window': DEFAULT_WINDOW, 'arrive_after': '12:00', 'arrive_by': '13:00',
     'answer': ('2713', '11:57', '12:30')},
    {'key': 'B', 'who': '男孩', 'img': 'c_boy', 'round': '第 2 輪',
     'say': '我要去車埕，12:30 到 13:00 從二水出發。', 'to': '車埕',
     'window': ('12:30', '13:00'), 'retry': ('13:00', '14:00'),
     'hint': '網站說「這個時段沒有合適的火車」？改成 13:00 到 14:00 再查一次。',
     'answer': ('2715', '13:20', '14:09')},
    {'key': 'C', 'who': '小晨', 'img': 'kids_window_F', 'round': '備用（做完的組）',
     'say': '我要去水里，10:30 以前到。', 'to': '水里',
     'window': DEFAULT_WINDOW, 'arrive_by': '10:30',
     'answer': ('2707', '09:15', '10:02')},
]


def mins(t):
    h, m = t.split(':')
    return int(h) * 60 + int(m)


def in_window(train, window):
    return mins(window[0]) <= mins(train[2]) <= mins(window[1])


def candidates(task):
    """照網站規則算：第 2 步時段篩出發時間，再用任務的抵達條件篩。"""
    win = task['window']
    trains = [t for t in TRAINS if in_window(t, win)]
    if not trains and 'retry' in task:
        trains = [t for t in TRAINS if in_window(t, task['retry'])]
    arr = IDX[task['to']]
    if 'arrive_after' in task:
        trains = [t for t in trains if mins(t[arr]) >= mins(task['arrive_after'])]
    if 'arrive_by' in task:
        trains = [t for t in trains if mins(t[arr]) < mins(task['arrive_by'])]
    return trains


def check():
    for w in (DEFAULT_WINDOW,) + tuple(t['window'] for t in TASKS) + tuple(t['retry'] for t in TASKS if 'retry' in t):
        assert w[0][-2:] in ('00', '30') and w[1][-2:] in ('00', '30'), f'網站時段只有整點和半點：{w}'
    seen = set()
    for t in TASKS:
        c = candidates(t)
        assert len(c) == 1, (t['who'], [x[0] for x in c])
        tr = c[0]
        assert (tr[0], tr[2], tr[IDX[t['to']]]) == t['answer'], (t['who'], tr)
        combo = (tr[0], t['to'])
        assert combo not in USED_L3, f"{t['who']} 和第 3 節重複：{combo}"
        assert combo not in seen, f"{t['who']} 和其他任務重複：{combo}"
        seen.add(combo)
        if 'retry' in t:
            assert not [x for x in TRAINS if in_window(x, t['window'])], f"{t['who']} 的原時段應該沒有車"
    d = VIDEO_DEMO
    c = [x for x in TRAINS if in_window(x, d['window']) and mins(x[IDX[d['to']]]) < mins('10:15')]
    assert [(x[0], x[2], x[IDX[d['to']]]) for x in c] == [d['answer']], c
    print('OK：3 張任務卡答案唯一、不和第 3 節重複；影片例題答案唯一。')
    for t in TASKS:
        print(f"  {t['key']} {t['who']}：{t['say']} → {t['answer'][0]}，{t['answer'][1]} 出發，{t['to']} {t['answer'][2]} 到")


if __name__ == '__main__':
    check()
