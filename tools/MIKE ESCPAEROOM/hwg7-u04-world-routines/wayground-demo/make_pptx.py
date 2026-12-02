"""Full-bleed image slides for Wayground 'import slides'. python make_pptx.py <out.pptx> <station numbers...> (with 0 = title + map)"""
import sys, glob
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches
root = Path(__file__).resolve().parent
P = Presentation(); P.slide_width, P.slide_height = Inches(13.333), Inches(7.5)
for n in sys.argv[2:]:
    fs = [root/'slides'/'0-title.jpg', root/'slides'/'0-map.jpg'] if n == '0' else sorted((root/'slides').glob(f'{n}-*.jpg'), key=lambda f: int(f.stem.split('-')[2]))
    for f in fs: P.slides.add_slide(P.slide_layouts[6]).shapes.add_picture(str(f), 0, 0, P.slide_width, P.slide_height); print(f.name)
P.save(sys.argv[1])
