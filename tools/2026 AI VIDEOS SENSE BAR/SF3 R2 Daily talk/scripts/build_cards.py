"""SF3 R2 sentence cards: 9 blackboard cards (A4 landscape, one per sentence) + 2 pages of
student cut-out cards (A4 landscape, 3x2 grid). Editable text boxes; pictures from cards/drafts.

  python scripts/build_cards.py      -> cards/art/*.jpg + cards/SF3R2_sentence_cards.pptx
"""
from pathlib import Path
from PIL import ImageFont
from pptx import Presentation
from pptx.util import Cm, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.dml import MSO_LINE_DASH_STYLE

from card_art import SENT, card_image, FILM

PICK = {"good_job": "A", "try_again": "A", "welcome": "A", "tea_time": "A", "help_yourself": "A",
        "good_afternoon": "B", "hurry_up": "D", "come_here": "C", "lets_play": "A"}
EN_FONT, ZH_FONT = "Comic Relief", "Microsoft JhengHei"
EN_TTF_B = str(FILM / "fonts" / "ComicRelief-Bold.ttf")
if not Path(EN_TTF_B).exists():
    import os
    EN_TTF_B = os.path.join(os.environ["LOCALAPPDATA"], "Microsoft", "Windows", "Fonts", "ComicRelief-Bold.ttf")
INK, ZHC, FRAME, CREAM = RGBColor(0x28, 0x30, 0x46), RGBColor(0x5A, 0x62, 0x78), RGBColor(0xF0, 0xA0, 0x30), RGBColor(0xFF, 0xFB, 0xF0)
OUT = FILM / "cards"
W, H = 29.7, 21.0  # A4 landscape, cm


def art_files():
    (OUT / "art").mkdir(parents=True, exist_ok=True)
    files = {}
    for i, (key, *_r) in enumerate(SENT, 1):
        p = OUT / "art" / f"{i:02d}_{key}.jpg"
        card_image(key, PICK[key]).save(p, quality=92)
        files[key] = p
    return files


def fit_pt(text, max_cm, start_pt):
    """Largest point size <= start_pt so the bold Comic Relief text fits max_cm wide."""
    pt = start_pt
    while pt > 10:
        f = ImageFont.truetype(EN_TTF_B, pt * 10)  # 10 px per pt, then px -> cm
        w_cm = f.getlength(text) / 10 / 72 * 2.54
        if w_cm <= max_cm:
            return pt
        pt -= 2
    return pt


def textbox(slide, x, y, w, h, text, font, size, color, bold=False):
    tb = slide.shapes.add_textbox(Cm(x), Cm(y), Cm(w), Cm(h))
    tf = tb.text_frame
    tf.word_wrap, tf.vertical_anchor = True, MSO_ANCHOR.MIDDLE
    for m in ("margin_left", "margin_right", "margin_top", "margin_bottom"):
        setattr(tf, m, 0)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = text
    r.font.name, r.font.size, r.font.bold = font, Pt(size), bold
    r.font.color.rgb = color
    if font == ZH_FONT:  # East Asian font slot so PowerPoint does not fall back
        rPr = r._r.get_or_add_rPr()
        ea = rPr.makeelement("{http://schemas.openxmlformats.org/drawingml/2006/main}ea", {"typeface": ZH_FONT})
        rPr.append(ea)
    return tb


def frame(slide, x, y, w, h, color, width_pt, dash=False, fill=None, rounded=True):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE, Cm(x), Cm(y), Cm(w), Cm(h))
    if rounded:
        s.adjustments[0] = 0.04
    if fill is None:
        s.fill.background()
    else:
        s.fill.solid(); s.fill.fore_color.rgb = fill
    s.line.color.rgb, s.line.width = color, Pt(width_pt)
    if dash:
        s.line.dash_style = MSO_LINE_DASH_STYLE.DASH
    s.shadow.inherit = False
    return s


def blackboard(prs, files):
    for i, (key, en, zh, _w) in enumerate(SENT, 1):
        s = prs.slides.add_slide(prs.slide_layouts[6])
        frame(s, 0.5, 0.5, W - 1.0, H - 1.0, FRAME, 4.5, fill=CREAM)
        ih = 13.6; iw = ih * 4 / 3
        s.shapes.add_picture(str(files[key]), Cm((W - iw) / 2), Cm(1.2), Cm(iw), Cm(ih))
        textbox(s, 1.2, 15.0, W - 2.4, 3.6, en, EN_FONT, fit_pt(en, W - 3.4, 80), INK, bold=True)
        textbox(s, 1.2, 18.5, W - 2.4, 1.5, zh, ZH_FONT, 24, ZHC)
        textbox(s, W - 2.3, 0.85, 1.2, 0.9, str(i), EN_FONT, 16, ZHC)


def student(prs, files):
    cols, rows, mx, my = 3, 2, 0.6, 0.6
    cw, ch = (W - 2 * mx) / cols, (H - 2 * my) / rows
    for page in range(2):
        s = prs.slides.add_slide(prs.slide_layouts[6])
        for k in range(6):
            n = page * 6 + k
            if n >= len(SENT):
                break
            key, en, zh, _w = SENT[n]
            x, y = mx + (k % cols) * cw, my + (k // cols) * ch
            frame(s, x, y, cw, ch, RGBColor(0x9A, 0xA0, 0xB0), 1.25, dash=True, rounded=False)  # cut line
            iw = cw - 1.2; ih = iw * 3 / 4
            s.shapes.add_picture(str(files[key]), Cm(x + 0.6), Cm(y + 0.5), Cm(iw), Cm(ih))
            textbox(s, x + 0.3, y + 0.6 + ih + 0.15, cw - 0.6, 1.6, en, EN_FONT, fit_pt(en, cw - 1.0, 28), INK, bold=True)
            textbox(s, x + 0.3, y + 0.6 + ih + 1.75, cw - 0.6, 0.8, zh, ZH_FONT, 12, ZHC)


def main():
    files = art_files()
    prs = Presentation()
    prs.slide_width, prs.slide_height = Cm(W), Cm(H)
    blackboard(prs, files)
    student(prs, files)
    out = OUT / "SF3R2_sentence_cards.pptx"
    prs.save(out)
    print(out, len(prs.slides), "slides")


if __name__ == "__main__":
    main()
