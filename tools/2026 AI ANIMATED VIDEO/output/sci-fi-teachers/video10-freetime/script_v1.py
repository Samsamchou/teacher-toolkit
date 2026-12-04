"""script_v1.py — 影片 10〈I ___ in my free time.〉腳本（HWG7 U03 Free Time，六年級上）。
規格卡：rdq/RDQ-spec-video10-free-time-20261204.md（confirmed 2026-12-04）。
每一筆：(段落, 角色, 種類, 內容, 畫面)；角色 nova／cosmo／relay／-；種類 say、zh、sound（phonics-audio/processed/ 檔名）、turn（秒數）。
畫面標記（全形分號分隔）：
  phrase:X＝片語大卡（剪影截圖＋片語）；hi:字母:色＝片語裡標顏色的字母（照課本紅線）；ex:A,B＝兩個例字卡；
  card:＝字卡；sent:X＝句型列 I ___ in my free time.（X＝填入的片語，空白＝底線）；
  clip:X＝播剪影猜句動畫的動作段（free-time-guess Q 片段 0～act 秒，不含原片倒數與答案）；
  mime:X＝播默劇（clues/video/final 1280×720＋video_sfx 音效）；choice:A|B|C|D＝四選一（剪影截圖＋片語）；all＝11 張片語卡總覽。
發音（不用 TTS）：老師錄音＝短 a、短 e、短 i、短 o、短 u、er；Wikimedia Commons＝long a、long i、long o、/ju/、/u/、/i/、/ə/、/ɔ/。
發音查證（Wiktionary，Cambridge／MW 拒絕自動讀取）：listen /ˈlɪsən/、music /ˈmju.zɪk/、baseball /ˈbeɪs.bɔl/、
  basketball /ˈbæs.kɪt.bɔl/、jogging /ˈdʒɑ.ɡɪŋ/、study /ˈstʌd.i/、English /ˈɪŋ.ɡlɪʃ/、surf /sɝf/、Internet /ˈɪn.tɚˌnɛt/、
  watch /wɑtʃ/、bike /baɪk/、the 在母音前 /ði/（美式也可 /ðə/）。
顏色：短母音 橘、長母音 紫、er／ur 藍、輕聲或特別的音 綠。
"""
SOUND_TURN, WORD_TURN, SENT_TURN, CHOICE_TURN, NOW_TURN = 2.0, 2.5, 3.0, 4.0, 5.0

SOUND = {'short a': 'short-a-1', 'short e': 'short-e-1', 'short i': 'short-i-1', 'short o': 'short-o-1', 'short u': 'short-u-1',
         'er': 'ref-er-1', 'long a': 'En-us-A_upper', 'long i': 'En-us-I', 'long o': 'Close-mid_back_rounded_vowel',
         'yu': 'En-us-u', 'oo': 'Close_back_rounded_vowel', 'ee': 'Close_front_unrounded_vowel',
         'schwa': 'Mid-central_vowel', 'aw': 'Open-mid_back_rounded_vowel'}
LEARNED = set()


def drill(sec, who, snd, vis):
    """新的音：示範一次 → Repeat after me → 兩輪（播音＋2 秒）。學過的音：播一次＋留 2 秒。"""
    clip = SOUND[snd]
    if snd in LEARNED:
        return [(sec, who, 'sound', clip, vis + '；學過的音'), (sec, '-', 'turn', SOUND_TURN, vis + '；Your turn! 換你唸！')]
    LEARNED.add(snd)
    return [(sec, who, 'sound', clip, vis + '；示範'),
            (sec, who, 'say', 'Repeat after me.', vis),
            (sec, who, 'sound', clip, vis + '；第 1 輪'), (sec, '-', 'turn', SOUND_TURN, vis + '；Your turn! 換你唸！'),
            (sec, who, 'sound', clip, vis + '；第 2 輪'), (sec, '-', 'turn', SOUND_TURN, vis + '；Your turn! 換你唸！')]


def repeat(sec, who, text, turn, vis, rounds=2):
    out = [(sec, who, 'say', f'Repeat after me. {text}', vis + '；第 1 輪'), (sec, '-', 'turn', turn, vis + '；Your turn! 換你唸！')]
    if rounds == 2: out += [(sec, who, 'say', text, vis + '；第 2 輪'), (sec, '-', 'turn', turn, vis + '；Your turn! 換你唸！')]
    return out


def guess(sec, ask, ans, key, phrase):
    """剪影練習：播動作段 → 問 → 3 秒 → 揭曉完整句。"""
    return [(sec, '-', 'clip', key, f'clip:{key}；sent:'),
            (sec, ask, 'say', 'What do you do in your free time?', f'clip:{key}（停在最後一格）；sent:'),
            (sec, '-', 'turn', SENT_TURN, f'clip:{key}；sent:；Your turn! 3、2、1'),
            (sec, ans, 'say', f'I {phrase} in my free time.', f'clip:{key}；sent:{phrase}；片語金色彈出')]


# 片語（課本順序＋補充 3 個）：(key, 片語, 中文, 剪影片段, 標色)
PHRASES = [('jogging', 'go jogging', '慢跑', 'Q02'), ('music', 'listen to music', '聽音樂', 'Q05'),
           ('baseball', 'play baseball', '打棒球', 'Q01'), ('basketball', 'play basketball', '打籃球', 'Q06'),
           ('bike', 'ride a bike', '騎腳踏車', 'Q04'), ('english', 'study English', '讀英文', 'Q09'),
           ('internet', 'surf the Internet', '上網', 'Q07'), ('tv', 'watch TV', '看電視', 'Q03'),
           ('camping', 'go camping', '去露營', 'Q10'), ('games', 'play online games', '玩線上遊戲', 'Q08'),
           ('recorder', 'play the recorder', '吹直笛', 'Q11')]
ZH = {k: z for k, _, z, _ in PHRASES}

S, G = [], []   # S＝影片 10A（片語與母音）；G＝剪影練習（放進影片 10B）
# 1 開場
S += [('01-open', 'nova', 'say', "Hi, class! I'm Ms. Nova.", 'Nova 揮手 P02，名牌在臉旁'),
      ('01-open', 'cosmo', 'say', "And I'm Mr. Cosmo! What do you do in your free time?", 'Cosmo 揮手 P02'),
      ('01-open', 'nova', 'say', "Today, let's learn free time activities!", 'all（11 張片語卡）'),
      ('01-open', 'nova', 'zh', '今天要學 11 種休閒活動，看課本紅線的字母，一個一個把母音唸清楚。', 'all')]

# 2 句型先教（剪影練習要用整句回答，所以句型放在單字前面）
S += [('02-sent', 'cosmo', 'say', 'What do you do in your free time?', 'card:What do you do in your free time?；Cosmo 問'),
      ('02-sent', 'nova', 'say', 'I go jogging in my free time.', 'sent:go jogging；phrase:jogging'),
      ('02-sent', 'nova', 'zh', '這句的意思是「我空閒的時候去慢跑」。I 是「我」，my 是「我的」。', 'sent:go jogging；I 框起來＋「我」；my 框起來＋「我的」'),
      ('02-sent', 'cosmo', 'zh', 'in my free time 放在句子最後，中間換成你做的活動就可以了。', 'sent:；底線閃一下')]
S += repeat('02-sent', 'cosmo', 'What do you do in your free time?', SENT_TURN, 'card:What do you do in your free time?', rounds=1)
S += repeat('02-sent', 'nova', 'I go jogging in my free time.', SENT_TURN, 'sent:go jogging', rounds=1)
S += [('02-sent', 'nova', 'say', "Now, watch and guess. Then say the whole sentence!", 'clip 示範框；sent:'),
      ('02-sent', 'nova', 'zh', '接下來看剪影動畫，猜猜他在做什麼，用 I ___ in my free time. 說出完整的句子。', 'sent:')]

# 3 片語＋母音＋剪影練習
# go jogging：go 長 o、jog 短 o、ging 短 i
k, v = 'jogging', 'phrase:jogging；hi:go-o:紫；hi:jog-o:橘；hi:ging-i:橘'
S += [('03-jogging', 'nova', 'say', 'Go jogging. Look at the O in go.', v + '；go 的 o 亮')]
S += drill('03-jogging', 'nova', 'long o', v + '；o 發音按鈕')
S += [('03-jogging', 'nova', 'say', 'No. So. Go!', v + '；ex:no,so'),
      ('03-jogging', 'cosmo', 'say', 'Now the O in jog.', v + '；jog 的 o 亮')]
S += drill('03-jogging', 'cosmo', 'short o', v + '；o 發音按鈕')
S += [('03-jogging', 'cosmo', 'say', 'Hot. Dog. Jog!', v + '；ex:hot,dog'),
      ('03-jogging', 'nova', 'say', 'And the I in ging.', v + '；ging 的 i 亮')]
S += drill('03-jogging', 'nova', 'short i', v + '；i 發音按鈕')
S += [('03-jogging', 'nova', 'say', 'Jog... ging. Jogging!', v + '；分開再合起')]
S += repeat('03-jogging', 'nova', 'Go jogging.', WORD_TURN, v)
S += [('03-jogging', 'cosmo', 'zh', 'go jogging 就是「慢跑」。go 的 o 唸長音，jog 的 o 唸短音。', v + '；「慢跑」')]
G += guess('03-jogging', 'cosmo', 'nova', k, 'go jogging')

# listen to music：lis 短 i、ten 輕聲 e、to /u/、mu /ju/、sic 短 i
k, v = 'music', 'phrase:music；hi:lis-i:橘；hi:ten-e:綠；hi:to-o:紫；hi:mu-u:紫；hi:sic-i:橘'
S += [('03-music', 'cosmo', 'say', 'Listen to music. Look at the I in lis.', v + '；lis 的 i 亮')]
S += drill('03-music', 'cosmo', 'short i', v)
S += [('03-music', 'cosmo', 'say', 'The E in ten is soft and short. The T is quiet.', v + '；ten 的 e 亮；t 變淡')]
S += drill('03-music', 'cosmo', 'schwa', v + '；e 發音按鈕')
S += [('03-music', 'cosmo', 'say', 'Lis... ten. Listen!', v + '；分開再合起'),
      ('03-music', 'nova', 'say', 'The O in to.', v + '；to 的 o 亮')]
S += drill('03-music', 'nova', 'oo', v + '；o 發音按鈕')
S += [('03-music', 'nova', 'say', 'Do. Two. To!', v + '；ex:do,two'),
      ('03-music', 'nova', 'say', 'The U in mu says its name.', v + '；mu 的 u 亮')]
S += drill('03-music', 'nova', 'yu', v + '；u 發音按鈕')
S += [('03-music', 'nova', 'say', 'Cute. Use. Mu!', v + '；ex:cute,use'),
      ('03-music', 'cosmo', 'say', 'And the I in sic.', v + '；sic 的 i 亮')]
S += drill('03-music', 'cosmo', 'short i', v)
S += [('03-music', 'cosmo', 'say', 'Mu... sic. Music!', v + '；分開再合起')]
S += repeat('03-music', 'cosmo', 'Listen to music.', WORD_TURN, v)
S += [('03-music', 'nova', 'zh', 'listen to music 就是「聽音樂」。listen 的 t 不發音；music 的 u 唸字母 U 的名字。', v + '；「聽音樂」')]
G += guess('03-music', 'nova', 'cosmo', k, 'listen to music')

# play baseball：ay 長 a、base 的 a_e 長 a、ball 的 a /ɔ/
k, v = 'baseball', 'phrase:baseball；hi:ay:紫；hi:base-a_e:紫；hi:ball-a:綠'
S += [('03-baseball', 'nova', 'say', 'Play baseball. Look at A and Y in play. They say A!', v + '；ay 亮')]
S += drill('03-baseball', 'nova', 'long a', v + '；ay 發音按鈕')
S += [('03-baseball', 'nova', 'say', 'Day. Say. Play!', v + '；ex:day,say'),
      ('03-baseball', 'cosmo', 'say', 'Base has a magic E. The A says A, too!', v + '；a_e 弧線；e 變淡')]
S += drill('03-baseball', 'cosmo', 'long a', v)
S += [('03-baseball', 'cosmo', 'say', 'Cake. Name. Base!', v + '；ex:cake,name'),
      ('03-baseball', 'nova', 'say', 'Now A, L, L in ball.', v + '；ball 的 a 亮')]
S += drill('03-baseball', 'nova', 'aw', v + '；a 發音按鈕')
S += [('03-baseball', 'nova', 'say', 'Tall. Wall. Ball!', v + '；ex:tall,wall'),
      ('03-baseball', 'nova', 'say', 'Base... ball. Baseball!', v + '；分開再合起')]
S += repeat('03-baseball', 'nova', 'Play baseball.', WORD_TURN, v)
S += [('03-baseball', 'cosmo', 'zh', 'play baseball 就是「打棒球」。ay 和 a 加字尾不發音的 e，都唸字母 A 的名字。', v + '；「打棒球」')]
G += guess('03-baseball', 'cosmo', 'nova', k, 'play baseball')

# play basketball：ay（學過）、bas 短 a、ket 的 e 唸短 i、ball（學過）
k, v = 'basketball', 'phrase:basketball；hi:ay:紫；hi:bas-a:橘；hi:ket-e:橘；hi:ball-a:綠'
S += [('03-basketball', 'cosmo', 'say', 'Play basketball. Play. We know this one!', v + '；ay 亮')]
S += drill('03-basketball', 'cosmo', 'long a', v)
S += [('03-basketball', 'cosmo', 'say', 'Look at the A in bas.', v + '；bas 的 a 亮')]
S += drill('03-basketball', 'cosmo', 'short a', v + '；a 發音按鈕')
S += [('03-basketball', 'cosmo', 'say', 'Cat. Hat. Bas!', v + '；ex:cat,hat'),
      ('03-basketball', 'nova', 'say', 'The E in ket sounds like a short I.', v + '；ket 的 e 亮')]
S += drill('03-basketball', 'nova', 'short i', v)
S += [('03-basketball', 'nova', 'say', 'And ball, like baseball.', v + '；ball 亮')]
S += drill('03-basketball', 'nova', 'aw', v)
S += [('03-basketball', 'nova', 'say', 'Bas... ket... ball. Basketball!', v + '；分開再合起')]
S += repeat('03-basketball', 'nova', 'Play basketball.', WORD_TURN, v)
S += [('03-basketball', 'cosmo', 'zh', 'play basketball 就是「打籃球」。basket 是籃子，ket 的 e 唸起來像短 i。', v + '；「打籃球」')]
G += guess('03-basketball', 'nova', 'cosmo', k, 'play basketball')

# ride a bike：i_e 長 i ×2
k, v = 'bike', 'phrase:bike；hi:ride-i_e:紫；hi:bike-i_e:紫'
S += [('03-bike', 'cosmo', 'say', 'Ride a bike. Ride and bike both have a magic E. The I says I!', v + '；i_e 弧線；e 變淡')]
S += drill('03-bike', 'cosmo', 'long i', v + '；i 發音按鈕')
S += [('03-bike', 'cosmo', 'say', 'Five. Nine. Ride. Bike!', v + '；ex:five,nine')]
S += repeat('03-bike', 'cosmo', 'Ride a bike.', WORD_TURN, v)
S += [('03-bike', 'nova', 'zh', 'ride a bike 就是「騎腳踏車」。i 加字尾不發音的 e，i 唸字母 I 的名字。', v + '；「騎腳踏車」')]
G += guess('03-bike', 'cosmo', 'nova', k, 'ride a bike')

# study English：stu 短 u、dy 的 y /i/、En 的 E 唸短 i、lish 短 i
k, v = 'english', 'phrase:english；hi:stu-u:橘；hi:dy-y:紫；hi:En-E:橘；hi:lish-i:橘'
S += [('03-english', 'nova', 'say', 'Study English. Look at the U in stu.', v + '；stu 的 u 亮')]
S += drill('03-english', 'nova', 'short u', v + '；u 發音按鈕')
S += [('03-english', 'nova', 'say', 'Sun. Bus. Stu!', v + '；ex:sun,bus'),
      ('03-english', 'nova', 'say', 'Y at the end says E.', v + '；dy 的 y 亮')]
S += drill('03-english', 'nova', 'ee', v + '；y 發音按鈕')
S += [('03-english', 'nova', 'say', 'Happy. Baby. Study!', v + '；ex:happy,baby'),
      ('03-english', 'cosmo', 'say', 'In English, the big E sounds like a short I!', v + '；En 的 E 亮')]
S += drill('03-english', 'cosmo', 'short i', v)
S += [('03-english', 'cosmo', 'say', 'And the I in lish.', v + '；lish 的 i 亮')]
S += drill('03-english', 'cosmo', 'short i', v)
S += [('03-english', 'cosmo', 'say', 'Eng... lish. English!', v + '；分開再合起')]
S += repeat('03-english', 'cosmo', 'Study English.', WORD_TURN, v)
S += [('03-english', 'nova', 'zh', 'study English 就是「讀英文」。English 的 E 要大寫，唸起來像短 i。', v + '；「讀英文」；E 大寫閃一下')]
G += guess('03-english', 'nova', 'cosmo', k, 'study English')

# surf the Internet：ur、the 的 e（母音前唸 thee）、In 短 i、ter 的 er、net 短 e
k, v = 'internet', 'phrase:internet；hi:ur:藍；hi:the-e:紫；hi:In-I:橘；hi:ter-er:藍；hi:net-e:橘'
S += [('03-internet', 'cosmo', 'say', 'Surf the Internet. Look at U and R in surf.', v + '；ur 亮')]
S += drill('03-internet', 'cosmo', 'er', v + '；ur 發音按鈕')
S += [('03-internet', 'cosmo', 'say', 'Turn. Nurse. Surf!', v + '；ex:turn,nurse'),
      ('03-internet', 'nova', 'say', 'The comes before Internet. Here, the E says E.', v + '；the 的 e 亮')]
S += drill('03-internet', 'nova', 'ee', v)
S += [('03-internet', 'nova', 'say', 'The I in In.', v + '；In 的 I 亮')]
S += drill('03-internet', 'nova', 'short i', v)
S += [('03-internet', 'nova', 'say', 'E and R in ter. Same as U, R!', v + '；ter 的 er 亮')]
S += drill('03-internet', 'nova', 'er', v)
S += [('03-internet', 'cosmo', 'say', 'And the E in net.', v + '；net 的 e 亮')]
S += drill('03-internet', 'cosmo', 'short e', v + '；e 發音按鈕')
S += [('03-internet', 'cosmo', 'say', 'Red. Bed. Net!', v + '；ex:red,bed'),
      ('03-internet', 'cosmo', 'say', 'In... ter... net. Internet!', v + '；分開再合起')]
S += repeat('03-internet', 'cosmo', 'Surf the Internet.', WORD_TURN, v)
S += [('03-internet', 'nova', 'zh', 'surf the Internet 就是「上網」。ur 和 er 唸一樣；the 放在母音前面，常唸成 thee。Internet 的 I 要大寫。', v + '；「上網」')]
G += guess('03-internet', 'cosmo', 'nova', k, 'surf the Internet')

# watch TV：a 唸 /ɑ/（和 jog 的短 o 一樣）
k, v = 'tv', 'phrase:tv；hi:watch-a:綠'
S += [('03-tv', 'nova', 'say', 'Watch TV. In watch, the A sounds like the O in jog!', v + '；a 亮；jog 小卡')]
S += drill('03-tv', 'nova', 'short o', v)
S += [('03-tv', 'nova', 'say', 'Watch. T, V. Watch TV!', v + '；TV 兩個大寫字母分開亮')]
S += repeat('03-tv', 'nova', 'Watch TV.', WORD_TURN, v)
S += [('03-tv', 'cosmo', 'zh', 'watch TV 就是「看電視」。TV 兩個字母都要大寫，一個一個唸。', v + '；「看電視」')]
G += guess('03-tv', 'nova', 'cosmo', k, 'watch TV')

# 補充 3 個：沒有課本紅線，只帶唸片語
S += [('03-more', 'cosmo', 'say', 'Here are three more!', 'phrase:camping；phrase:games；phrase:recorder；補充'),
      ('03-more', 'cosmo', 'zh', '再加三個課本以外的活動，聽一聽、跟著唸。', 'phrase:camping；phrase:games；phrase:recorder')]
for i, (k, p) in enumerate([('camping', 'go camping'), ('games', 'play online games'), ('recorder', 'play the recorder')]):
    t, o = ('cosmo', 'nova') if i % 2 == 0 else ('nova', 'cosmo')
    v = f'phrase:{k}'
    S += [(f'03-{k}', t, 'say', p[0].upper() + p[1:] + '.', v)]
    S += repeat(f'03-{k}', t, p[0].upper() + p[1:] + '.', WORD_TURN, v)
    S += [(f'03-{k}', o, 'zh', f'{p} 就是「{ZH[k]}」。', v + f'；「{ZH[k]}」')]
    G += guess(f'03-{k}', o, t, k, p)

# 4 11 個快速複習
S += [('04-review', 'nova', 'say', "Let's say them all together!", 'all'),
      ('04-review', 'relay', 'say', 'Go jogging, listen to music, play baseball, play basketball, ride a bike, study English, '
                                    'surf the Internet, watch TV, go camping, play online games, play the recorder!', 'all；接力，唸到誰亮誰')]

# 5 默劇 Quiz（7 題；四選一用剪影截圖；同一題不放兩個「坐在螢幕前」的活動）
QUIZ = [('jogging', ['go jogging', 'ride a bike', 'go camping', 'play baseball'], 0),
        ('baseball', ['play basketball', 'play baseball', 'go jogging', 'listen to music'], 1),
        ('basketball', ['play baseball', 'study English', 'play basketball', 'ride a bike'], 2),
        ('bike', ['go jogging', 'surf the Internet', 'go camping', 'ride a bike'], 3),
        ('camping', ['go camping', 'watch TV', 'play the recorder', 'go jogging'], 0),
        ('recorder', ['listen to music', 'play the recorder', 'play online games', 'study English'], 1),
        ('tv', ['study English', 'listen to music', 'watch TV', 'go camping'], 2)]
NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven']
S += [('05-quiz', 'cosmo', 'say', 'Game time! Watch the mime. What does he do in his free time?', 'card:Game time!；默劇示範框'),
      ('05-quiz', 'cosmo', 'zh', '看默劇猜活動：先選 A、B、C、D，再用 I ___ in my free time. 說出完整的句子。', 'card:Game time!')]
for i, (key, opts, ans) in enumerate(QUIZ):
    t, o = ('cosmo', 'nova') if i % 2 == 0 else ('nova', 'cosmo')
    letter, p = 'ABCD'[ans], opts[ans]
    ch = 'choice:' + '|'.join(opts)
    S += [('05-quiz', t, 'say', f'Number {NUM[i]}. Watch!', f'card:Q{i+1}'),
          ('05-quiz', '-', 'mime', key, f'mime:{key}'),
          ('05-quiz', t, 'say', 'A, B, C, or D?', f'{ch}；默劇停在最後一格縮到左上'),
          ('05-quiz', '-', 'turn', CHOICE_TURN, f'{ch}；倒數條'),
          ('05-quiz', o, 'say', f'{letter}! {p[0].upper() + p[1:]}!', f'{ch}；{letter} 亮、其他變暗'),
          ('05-quiz', o, 'say', f'I {p} in my free time.', f'sent:{p}')]
    S += repeat('05-quiz', o, f'I {p} in my free time.', SENT_TURN, f'sent:{p}', rounds=1)

# 6 Now you＋結尾
S += [('06-end', 'nova', 'say', 'Now you! What do you do in your free time?', 'sent:；all；Now you!'),
      ('06-end', '-', 'turn', NOW_TURN, 'sent:；all；Tell your friends! 說說看你自己'),
      ('06-end', 'cosmo', 'say', 'I play basketball in my free time. What about you?', 'sent:play basketball'),
      ('06-end', 'nova', 'zh', '今天學了 11 種休閒活動。別人問 What do you do in your free time?，就回答 I，加上活動，再加 in my free time。', 'all'),
      ('06-end', 'nova', 'say', 'Bye-bye, class!', '兩位老師揮手 P02')]

# ---- 組成兩支影片 ----
OPEN_B = [('01-open', 'nova', 'say', "Hi, class! I'm Ms. Nova.", 'Nova 揮手 P02，名牌在臉旁'),
          ('01-open', 'cosmo', 'say', "And I'm Mr. Cosmo! Do you remember the free time words?", 'all（11 張片語卡）'),
          ('01-open', 'nova', 'say', "Today, let's use them in a sentence!", 'all'),
          ('01-open', 'nova', 'zh', '上次學了 11 種休閒活動，今天把它們放進句子：我空閒的時候會……。', 'all')]
END_A = [('05-end', 'cosmo', 'zh', '今天學了 11 種休閒活動和它們的母音。下一支影片，我們要把它們放進句子裡。', 'all'),
         ('05-end', 'cosmo', 'say', 'Great job! See you next time!', 'all'),
         ('05-end', 'nova', 'say', 'Bye-bye, class!', '兩位老師揮手 P02')]
SCRIPT_A = [r for r in S if r[0] == '01-open' or r[0].startswith('03-') or r[0] == '04-review'] + END_A
SCRIPT_B = OPEN_B + [r for r in S if r[0] == '02-sent'] + [('03-guess',) + r[1:] for r in G] +            [(('04-quiz' if r[0] == '05-quiz' else '05-end'),) + r[1:] for r in S if r[0] in ('05-quiz', '06-end')]
import os as _os
PART = _os.environ.get('V10_PART', 'A').upper()
SCRIPT = SCRIPT_A if PART == 'A' else SCRIPT_B

if __name__ == '__main__':
    import re
    S = SCRIPT
    words = sum(len(re.findall(r"[A-Za-z']+", t)) for _, _, k, t, _ in S if k == 'say')
    zh = sum(len(t) for _, _, k, t, _ in S if k == 'zh'); turns = sum(t for _, _, k, t, _ in S if k == 'turn')
    snd = sum(1 for _, _, k, *_ in S if k == 'sound')
    clips = sum(1 for _, _, k, *_ in S if k == 'clip') * 10.3 + sum(1 for _, _, k, *_ in S if k == 'mime') * 6.0
    est = (words / 2.0 * 1.25 + zh / 4.0 * 1.25 + turns + snd * 1.2 + 0.6 * len(S)) * 0.865 + clips
    print(f'影片 10{PART}：{len(S)} 筆；英文 {words} 字、中文 {zh} 字、發音 {snd} 次、留白 {turns:.0f} 秒、影片 {clips:.0f} 秒；推估 {est/60:.1f} 分鐘')
    secs = {}
    for s, *_ in S: secs[s] = secs.get(s, 0) + 1
    print(secs)
