"""Read a rigged character GLB and report what is really in it (no Blender, no credits):
bones, faces, finger bones with real skin weight per hand, whether the fingers spread (open hand) and the arm angle at rest.
python kenya-film/rig_check.py <model.glb> [...]"""
import json, struct, sys
from pathlib import Path
import numpy as np
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def load(p):
    b = Path(p).read_bytes(); n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[20 + n + 8:]


def acc(j, buf, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); c = NC[a['type']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or t.itemsize * c
    raw = np.frombuffer(buf, np.uint8, count=st * (a['count'] - 1) + t.itemsize * c, offset=off)
    x = np.lib.stride_tricks.as_strided(raw, (a['count'], t.itemsize * c), (st, 1)).copy().reshape(-1).view(t).reshape(-1, c)
    return x.astype(np.float32) / np.iinfo(t).max if a.get('normalized') else x


for p in sys.argv[1:]:
    j, buf = load(p); print('==', Path(p).name)
    ext = j.get('extensionsRequired', [])
    if ext: print('  extensionsRequired', ext)
    sk = j['skins'][0]; names = [j['nodes'][k].get('name', '?') for k in sk['joints']]
    ibm = acc(j, buf, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    head = np.array([np.linalg.inv(m)[:3, 3] for m in ibm])            # joint positions in bind space
    P, J, W, faces = [], [], [], 0
    for me in j['meshes']:
        for pr in me['primitives']:
            at = pr['attributes']
            if 'JOINTS_0' not in at: continue
            P.append(acc(j, buf, at['POSITION'])); J.append(acc(j, buf, at['JOINTS_0']).astype(int)); W.append(acc(j, buf, at['WEIGHTS_0']).astype(float))
            faces += j['accessors'][pr['indices']]['count'] // 3 if 'indices' in pr else at['POSITION'] // 3
    P, J, W = np.vstack(P), np.vstack(J), np.vstack(W); h = np.ptp(P[:, 1])
    print('  bones', len(names), '| faces', faces, '| verts', len(P), '| size xyz', np.round(np.ptp(P, 0), 3))
    tot = np.zeros((len(P), len(names)), np.float32)
    for c in range(4): np.add.at(tot, (np.arange(len(P)), J[:, c]), W[:, c])
    ix = {n.split(':')[-1]: i for i, n in enumerate(names)}
    for side in ('Left', 'Right'):
        out = []
        for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
            ids = [ix[k] for k in ix if k.startswith(f'{side}Hand{f}')]
            out.append(f"{f} {int((tot[:, ids].sum(1) > 0.4).sum()) if ids else 'no bone'}")
        tips = [head[ix[f'{side}Hand{f}3']] for f in ('Index', 'Middle', 'Ring', 'Pinky') if f'{side}Hand{f}3' in ix]
        line = ' | '.join(out)
        if tips and f'{side}Hand' in ix:
            hd = head[ix[f'{side}Hand']]; reach = np.mean([np.linalg.norm(t - hd) for t in tips])
            spread = np.linalg.norm(tips[0] - tips[-1])
            line += f' || finger reach {reach / h * 100:.1f}% of height, index-pinky spread {spread / h * 100:.1f}%'
        if f'{side}Arm' in ix and f'{side}Hand' in ix:
            d = head[ix[f'{side}Hand']] - head[ix[f'{side}Arm']]; up = np.argmax(np.ptp(P, 0))
            line += f" || arm below horizontal {np.degrees(np.arctan2(-d[1], np.hypot(d[0], d[2]))):.0f} deg"
        print('  ', side, line)
