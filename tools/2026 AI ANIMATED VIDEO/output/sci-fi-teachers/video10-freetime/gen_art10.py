"""gen_art10.py — 影片 10A 例字卡 22 張（cat、dog、hat、hot 沿用影片 9）。
Codex CLI 內建生圖（0 元）。圖裡不能有任何文字（招牌空白）。畫風參考影片 9 的 ex-cat 卡。
用法：python -I gen_art9.py [id ...]（不給就全部；已存在的略過）
"""
import sys, re, shutil, subprocess, pathlib, time, concurrent.futures as cf

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / 'art'; OUT.mkdir(exist_ok=True)
STYLE_REF = [HERE.parent / 'video9-goingto' / 'art' / 'ex-cat.png']
NOTEXT = 'No text, no letters, no numbers, no signs with writing, no logos, no flags anywhere in the image (a $ sign is allowed only where the description asks for it).'
CARD = ("A picture card for a children's English lesson, square 1:1, same stylized 3D animated-film rendering style as the attached image "
        '(soft lighting, rounded shapes, cheerful colours), simple uncluttered background. ')
EX = {
 'ex-no': 'One child shaking head and holding up one hand palm-out to say no to a plate of broccoli.',
 'ex-so': 'One child with wide amazed eyes and open arms in front of a huge pile of colourful toys (so many toys).',
 'ex-do': 'One child sitting at a desk doing homework with a pencil and an open notebook (pages blank).',
 'ex-two': 'Exactly two shiny red apples side by side on a table.',
 'ex-cute': 'One very cute fluffy white bunny with big eyes.',
 'ex-use': 'One child using a pair of safety scissors to cut a sheet of coloured paper.',
 'ex-day': 'A bright sunny daytime sky with a big sun over a green field and a tree.',
 'ex-say': 'One child talking happily with one hand beside the mouth, small curved sound lines near the mouth.',
 'ex-cake': 'One round strawberry birthday cake with candles.',
 'ex-name': 'One child pointing proudly to a blank white name tag sticker on their T-shirt (the name tag is completely blank).',
 'ex-tall': 'One very tall giraffe standing next to a tiny rabbit, showing how tall the giraffe is.',
 'ex-wall': 'One red brick wall with a little ivy, front view.',
 'ex-five': 'One child hand held up showing five open fingers, palm facing the viewer.',
 'ex-nine': 'Exactly nine colourful balls arranged in three rows of three.',
 'ex-sun': 'One big smiling yellow sun with rays in a blue sky.',
 'ex-bus': 'One yellow school bus, three-quarter view (no writing on it).',
 'ex-happy': 'One child laughing with a big happy smile, arms up.',
 'ex-baby': 'One cute baby sitting and smiling, holding a rattle.',
 'ex-turn': 'One colourful spinning top turning fast on a table, with curved motion lines around it.',
 'ex-nurse': 'One friendly nurse in light blue scrubs smiling, holding a clipboard (no writing).',
 'ex-red': 'A group of red things: a red apple, a red balloon and a red ball.',
 'ex-bed': 'One cosy bed with a pillow and a blue blanket, in a bedroom.',
}
ART = {k: (STYLE_REF, CARD + v + ' ' + NOTEXT) for k, v in EX.items()}


def gen(k):
    out = OUT / f'{k}.png'
    if out.exists(): return k, 'skip'
    refs, body = ART[k]
    text = (f'Use your built-in image generation tool to create this image: {body} '
            f'Save the PNG as {k}.png in the current directory. Reply with the saved file path only.')
    cmd = [shutil.which('codex'), 'exec', '--skip-git-repo-check', '-s', 'workspace-write']
    for r in refs: cmd += ['-i', str(r)]
    log = OUT / 'logs'; log.mkdir(exist_ok=True); lf, pf = log / f'{k}.log', log / f'{k}.prompt.txt'
    pf.write_text(text, encoding='utf-8')
    with open(pf, 'rb') as fi, open(lf, 'wb') as fo:
        p = subprocess.Popen(cmd + ['-'], cwd=OUT, stdin=fi, stdout=fo, stderr=subprocess.STDOUT)
        for _ in range(84):   # 最多等 7 分鐘
            if p.poll() is not None: break
            time.sleep(5)
        else: p.kill(); return k, 'FAIL timeout'
    txt = lf.read_text(encoding='utf-8', errors='replace')
    if not out.exists():
        m = re.findall(r'[A-Za-z]:\\[^\s\]\)\(\'"]*generated_images[^\s\]\)\(\'"]*\.png', txt)
        if m: shutil.copy(m[-1], out)
    if out.exists(): return k, 'ok'
    return k, 'LIMIT' if 'usage limit' in txt else 'FAIL ' + txt[-200:].replace('\n', ' ')

if __name__ == '__main__':
    keys = sys.argv[1:] or list(ART)
    with cf.ThreadPoolExecutor(3) as ex:
        for k, st in ex.map(gen, keys): print(k, st, flush=True)
