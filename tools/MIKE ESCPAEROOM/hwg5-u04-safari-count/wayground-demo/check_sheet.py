"""One check strip per item (hidden | reveal | action) -> images/_chk_<station>_<key>.jpg, for counting the animals."""
import json
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parent
for s in json.loads((root / 'demo.json').read_text(encoding='utf-8'))['stations']:
    for it in s['items']:
        S = Image.new('RGB', (2304, 512), 'white')
        for i, k in enumerate(('hidden', 'reveal', 'action')):
            p = root / 'images' / f"{s['id']}-{it['key']}-{k}.png"
            if p.exists(): S.paste(Image.open(p).convert('RGB').resize((768, 512)), (i * 768, 0))
        S.save(root / 'images' / f"_chk_{s['id']}_{it['key']}.jpg", quality=80)
