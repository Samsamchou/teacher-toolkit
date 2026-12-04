"""seedance2d.py — 2D 朗讀版的 KIE Seedance 2.0 Mini 片段（規格卡 rdq/RDQ-spec-christmas-2d-readtwice-20261203.md）。
有人物的頁用參考模式（§12.18）：參考圖 1＝本頁扁平首幀（read2d.html …&bare=1）、參考圖 2＝扁平版角色圖；不送聲音（配音用我們自己的）。
mode='first'（首幀模式）：只送本頁扁平首幀當第一格，構圖不會被重排（參考模式會重排構圖，§26.5）；開頭約 6 格偏亮，合成時剪掉前 0.25 秒。
  第 9 句 12/03 起用首幀模式（rdq/RDQ-spec-christmas-2d-subdown-L09retake-20261203.md）。
  python -X utf8 -I seedance2d.py 480p L09        # 先 480p 試拍
  python -X utf8 -I seedance2d.py 720p L09 …      # 老師核准後才拍 720p
輸出 h3/2d/<id>/kie_<res>_<n>.mp4；花費和 3D 版記在同一本 h3/kie_ledger.json（kind='2d'）。
上限：2D 版 1,500 點、3D＋2D 總共 3,700 點（老師 12/03 確認）；超過就不送出。
"""
import json, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parents[0] / '2026 AI VIDEOS SENSE BAR' / 'kie'))
import kie  # noqa: E402

MODEL, CAP_2D, CAP_ALL = 'bytedance/seedance-2-mini', 1500, 3700
LEDGER = ROOT / 'h3' / 'kie_ledger.json'
CAST = ROOT / 'h3' / '2d' / 'cast_flat.png'
STYLE = ('Flat-colour 2D storybook illustration look: flat colour fills with only two or three tones, dark ink outlines around every character and object, '
         'a light paper texture. Blocky voxel characters and objects built from flat-sided cubes with pixel-art textures and flat pixel-art faces.')
REFS = ('Reference image 1 is the opening frame: match its composition, background, colours, flat shading and dark ink outlines exactly. '
        'Reference image 2 shows the same two children from the front: Ken has spiky black hair, an orange-and-grey headband and a navy-and-orange jacket; '
        'Shuiling has light-blue tiered hair with gold bell ornaments, white sleeves and a green dress.')
RULES = ('Camera is LOCKED-OFF: one fixed camera with the framing of reference image 1, no zoom, no pan, no cut, for the whole clip. '
         'Keep the flat colours and dark outlines in every frame; never photorealistic, never smooth or rounded. Nobody talks; all mouths stay closed. '
         'Hands stay at or below shoulder height and never touch or cross anyone\'s head. Nothing else enters the frame. '
         'IMPORTANT: no captions, no subtitles, no readable text, letters or numbers; no extra people, no animals; nothing in the children\'s hands.')
FIRST_RULES = ("Camera is LOCKED-OFF: one fixed camera with exactly the framing of the first frame, no zoom, no pan, no tilt, no cut, for the whole clip. "
               "Keep the flat colours and dark outlines of the first frame in every frame; never photorealistic, never smooth or rounded. Nobody talks; all mouths stay closed. "
               "Hands stay at or below shoulder height and never touch or cross a head. Nothing else enters the frame. "
               "IMPORTANT: no captions, no subtitles, no readable text, letters or numbers; no extra people, no animals; nothing in the hands of the children.")
SHOTS = {
    # 12/03 第 3 句（信裡的北極）：首幀是「空雪橇」（被吹走的禮物、襪子、星星、拐杖糖由播放器用程式疊、讓它們飛走，§12.9 提示詞不寫物品名稱）
    # Santa：先在胸前揮手喊救命 → 風雪從左邊來，身體往風的方向（左）傾、腳不動 → 左手往右前方伸（肩膀高度、張開）→ 風停、垂下肩膀看空雪橇。手不高過肩、不抱頭。
    # 6 秒（配音 6.24 秒；照報價 480p 約 23 點，第一次播放最後約 0.5 秒停在最後一格）
    # 12/03 第 2 次：第 1 次（提示詞存在 h3/2d/L03/kie_480p_1.request.json）風一來 Santa 縮身、兩手舉到下巴前擋風 1.4 秒 →
    #   每個節拍寫清楚兩手位置；風來時改「膝蓋微彎、兩腳站穩、兩手張開往兩側伸在腰的高度保持平衡、臉全程看得到」（站在強風中的平衡姿勢：
    #   微彎膝、手臂往外幫忙平衡、重心在兩腳之間；golfchannel.com 起風打球、health.harvard.edu 平衡、us.humankinetics.com 平衡技巧）；拿掉 hunch
    'L03': dict(dur=6, frame='h3/2d/L03/first.png', mode='first',
                scene='At the North Pole on a snowy day: a flat snowy field, a pale blue sky, tall snowy pine trees at the back on the left and on the right. '
                      'Santa Claus, a blocky voxel figure with a red hat, a white beard, a red suit with a black belt and black boots, stands on the left. '
                      'An empty wooden sled stands still on the snow on the right.',
                action='Starting from the first frame: Santa quickly shakes both open flat block hands at chest height, palms forward, calling for help. '
                       'After about one second a strong wind with thick blowing snow sweeps in from the left edge of the picture toward the right; '
                       'the pine trees bend to the right and white snow streams across the whole picture. '
                       'Santa keeps both boots planted wide apart on the same spot of snow for the whole clip. As the wind arrives he bends his knees a little, '
                       'tilts his upper body slightly to the left into the wind and spreads both arms out to his sides at waist height, '
                       'both hands open and flat with the palms facing down, to keep his balance; his whole face stays clearly visible, eyes squinting. '
                       'Then he stretches his left arm straight forward toward the sled at shoulder height with the hand open and flat, '
                       'while his right hand stays open beside his waist. '
                       'In the last two seconds the wind calms down and the snow falls gently again; Santa lowers both open hands to his sides, drops his shoulders sadly '
                       'and looks down at the empty sled, standing still. '
                       'The wooden sled stays empty and does not move. Santa from his hat to his boots, the whole sled and the pine trees stay fully in frame from the first frame to the last.'),
    # 12/03 首幀模式重拍：孩子站在原地往後仰、雙手張開在胸口高度；門和星星全程在畫面裡
    'L09': dict(dur=6, frame='h3/2d/L09/first.png', mode='first',
                scene='Behind a school building on a snowy day: a cream wall with a red brick base on the left, snowy pine trees behind, a wooden step ladder on the right. '
                      'A tall double door made of blue ice blocks, with icicles and a yellow star on top, stands in the snow in the middle. '
                      'Ken stands on the left of the door and Shuiling on the right, both with their backs to the camera, each wearing a small backpack. '
                      'Ken has spiky black hair, an orange-and-grey headband and a navy-and-orange jacket; Shuiling has light-blue tiered hair with gold bell ornaments, white sleeves and a green dress.',
                action='Starting from the first frame: a gust of wind blows a swirl of tiny white snow sparkles out of the thin gap between the two ice door panels. '
                       'Then the two ice door panels slowly swing open, away from the children into the doorway, and a bright purple light shines out of the doorway, '
                       'glowing purple on the snow and on the children. Both children keep their feet planted on the same spot of snow for the whole clip; '
                       'they only lean their upper bodies back a little in surprise and lift both open flat block hands to chest height, palms toward the door. '
                       'The whole ice door with the yellow star on top, and both children from head to feet, stay fully in frame from the first frame to the last.'),
    # 12/03 第 1 次（參考模式，構圖被重排、不採用）留作紀錄 / first take, reference mode, rejected
    'L09_ref_v1': dict(dur=6, frame='h3/2d/L09/first_v1.png',
                scene='Behind a school building on a snowy day. A tall double door made of blue ice blocks, with icicles and a yellow star on top, stands in the snow '
                      'between pine trees; a wooden step ladder stands on the right. Ken stands on the left of the door and Shuiling on the right, '
                      'both with their backs to the camera, each wearing a small backpack.',
                action='Starting from reference image 1: a gust of wind blows a swirl of tiny white snow sparkles out of the thin gap between the two ice door panels. '
                       'Then the two ice door panels slowly swing open away from the children, and a bright purple light shines out of the doorway, '
                       'glowing purple on the snow and on the children. Both children lean back in surprise and take one small step backward, '
                       'lifting both open flat block hands to chest height with the palms toward the door. '
                       'The whole ice door and the yellow star on top stay fully in frame from the first frame to the last.'),
}


def ledger():
    return json.loads(LEDGER.read_text(encoding='utf-8')) if LEDGER.exists() else []


def spent(kind=None):
    return round(sum(r.get('credits') or 0 for r in ledger() if kind is None or r.get('kind') == kind), 1)


def run(res, sid):
    s = SHOTS[sid]; od = ROOT / 'h3' / '2d' / sid.split('_')[0]; od.mkdir(parents=True, exist_ok=True)
    n = len(list(od.glob(f'kie_{res}_*.mp4'))) + 1
    if s.get('mode') == 'first':   # 首幀模式 / first-frame mode
        ff = kie.upload(ROOT / s['frame'], upload_path='xmas2026', file_name=f'2d_{sid}_first_{n}.png')
        inp = {'prompt': ' '.join([STYLE, 'Scene: ' + s['scene'], 'Action: ' + s['action'], FIRST_RULES]), 'resolution': res, 'aspect_ratio': '16:9',
               'duration': s['dur'], 'web_search': False, 'first_frame_url': ff, 'generate_audio': False}
    else:                           # 參考模式 / reference mode
        refs = [kie.upload(ROOT / s['frame'], upload_path='xmas2026', file_name=f'2d_{sid}_first.png'),
                kie.upload(CAST, upload_path='xmas2026', file_name='2d_cast_flat.png')]
        inp = {'prompt': ' '.join([STYLE, REFS, 'Scene: ' + s['scene'], 'Action: ' + s['action'], RULES]), 'resolution': res, 'aspect_ratio': '16:9',
               'duration': s['dur'], 'web_search': False, 'reference_image_urls': refs, 'generate_audio': False}
    (od / f'kie_{res}_{n}.request.json').write_text(json.dumps(inp, ensure_ascii=False, indent=1), encoding='utf-8')
    c0 = kie.call('GET', '/api/v1/chat/credit')['data']
    t0 = time.time(); tid = kie.create(MODEL, inp); d = kie.wait(tid)
    c1 = kie.call('GET', '/api/v1/chat/credit')['data']
    rec = dict(shot=sid, kind='2d', mode=s.get('mode', 'ref'), res=res, take=n, taskId=tid, state=d['state'], credits=d.get('creditsConsumed'), balance_diff=round(c0 - c1, 1),
               secs=round(time.time() - t0), fail=d.get('failMsg') or '')
    if d['state'] == 'success':
        kie.download(d['result']['resultUrls'][0], od / f'kie_{res}_{n}.mp4'); rec['file'] = f'h3/2d/{od.name}/kie_{res}_{n}.mp4'
    L = ledger(); L.append(rec); LEDGER.write_text(json.dumps(L, ensure_ascii=False, indent=1), encoding='utf-8')
    return rec


if __name__ == '__main__':
    res, ids = sys.argv[1], sys.argv[2:]
    est = sum(SHOTS[i]['dur'] * (3.8 if res == '480p' else 8.2) for i in ids)
    if spent('2d') + est > CAP_2D or spent() + est > CAP_ALL:
        sys.exit(f'2D 已花 {spent("2d")}、全部已花 {spent()}；這批預估 {est:.0f} 點，會超過上限（2D {CAP_2D}／全部 {CAP_ALL}）：先問老師。')
    print(f'開始前：2D 已花 {spent("2d")} 點、全部 {spent()} 點；這批預估 {est:.0f} 點；KIE 餘額 {kie.call("GET", "/api/v1/chat/credit")["data"]}', flush=True)
    for i in ids:
        print(json.dumps(run(res, i), ensure_ascii=False), flush=True)
    print(f'完成：2D 已花 {spent("2d")} 點、全部 {spent()} 點', flush=True)
