# 第 2–4 批（12/01）：把 C:/tmp/props-glb2 下載到的 36 個 GLB 照面數對回代號，存進 models/，寫帳本
import json, pathlib, shutil, struct, sys
sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(__file__).resolve().parents[1]
F = dict(P05=29204, P06=29668, P07=27724, P08=28356, P09=29062, P10=28448, P11=28598, P12=29156, R15=28556, R16=29396, R17=27860, R18=29532, R19=28924, R20=29408,
         O06=28086, O07=29006, O08=28447, V01=27340, V02=27300, V03=28412, V04=29128, V05=29168, V06=27994, V07=27247, V08=28736, V09=28692, V10=28130,
         N1=29356, N2=28578, N3=28064, B1=29498, B2=28268, B3=27532, B4=29322, B5=29238, ALT=28774)   # Tripo 頁面的 Faces
ZH = dict(P05='跳繩握把', P06='牛奶馬克杯', P07='拍立得', P08='鉛筆盒', P09='平板', P10='手抱紙箱', P11='行李箱', P12='伴手禮竹籃', R15='講桌', R16='地球儀', R17='紙箱堆', R18='矮桌', R19='落地燈', R20='捲地毯',
          O06='校舍', O07='轎車', O08='貨車', V01='木板床', V02='木櫃', V03='立扇', V04='木矮凳', V05='茶壺茶杯', V06='斗笠', V07='水果攤', V08='蔬菜攤', V09='腳踏車', V10='小木船',
          N1='新同學1', N2='新同學2', N3='新同學3', B1='背景同學1', B2='背景同學2', B3='背景同學3', B4='背景同學4', B5='背景同學5', ALT='Angela 長褲版')
ids = dict(l.split() for l in (ROOT / 'models/batch2-ids.txt').read_text().splitlines() if l.strip())
assert len(set(F.values())) == 36 and set(ids) == set(F)
src = {int(p.stem.split('-')[1]): p for p in pathlib.Path('C:/tmp/props-glb2').glob('*.glb')}
assert set(src) == set(F.values()), set(src) ^ set(F.values())
items = []
for k, f in F.items():
    person = k[0] in 'NBA'
    dst = ROOT / 'models' / (f'{k}T.glb' if person else f'props/{k}.glb'); shutil.copy2(src[f], dst)
    b = dst.read_bytes(); j = json.loads(b[20:20 + struct.unpack('<I', b[12:16])[0]]); sk = len(j.get('skins', [])); nj = len(j['skins'][0]['joints']) if sk else 0
    tri = sum(j['accessors'][p['indices']]['count'] // 3 for m in j['meshes'] for p in m['primitives'])
    assert tri == f and ((sk == 1 and nj == 65) if person else sk == 0), (k, tri, sk, nj)
    items.append(dict(name=k + ('T' if person else ''), zh=ZH[k], task=ids[k], points=80 if person else 60, tris=f, file=dst.relative_to(ROOT).as_posix(), joints=nj))
p = ROOT / 'models/tripo-ledger.json'; L = json.loads(p.read_text(encoding='utf-8'))
L['batch_v4_2_20261201'] = {'approved': '老師 12/01「可以，生成」（2,340 點，看過 36 張參考圖）', 'balance_before': 13115, 'balance_after': 10775, 'points': 2340,
                            'detail': '道具 27×60＝1,620；人物 9×(60＋Auto Rig 20)＝720；匯出 0', 'models': items}
p.write_text(json.dumps(L, ensure_ascii=False, indent=1), encoding='utf-8')
print('ok', len(items), sum(i['points'] for i in items))
