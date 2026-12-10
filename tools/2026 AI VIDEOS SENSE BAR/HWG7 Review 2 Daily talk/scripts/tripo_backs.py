"""Back views for Tripo multi-view (front + back), drawn by Codex from tripo/<name>_front.png (0 points).
  python scripts/tripo_backs.py [jay nina zibo]  -> tripo/<name>_back.png
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from concepts import codex_ref, FILM

BACK = {
 "jay": ("we see the back of his head with short black hair. His blue baseball cap is worn BACKWARDS: from behind, the curved brim/peak "
         "sticks out toward the camera and points slightly down over the back of his neck; the cap's adjustable strap and strap opening are on his "
         "FOREHEAD side, so they are NOT visible from behind at all. No face visible; back of the blue zip track jacket with the white stripes running down both "
         "sleeves, the hem of the light-gray T-shirt not visible; back of the gray jogger pants with the elastic ankle cuffs; heels of the sneakers."),
 "nina": ("we see the back of her head: chin-length black bob hair, the gold star hair clip still visible on the same side of her head (mirrored "
          "for a back view), no face visible; back of the pink hoodie with the hood lying flat on her upper back; back of the purple leggings; "
          "heels of the purple high-top sneakers."),
 "zibo": ("we see the smooth rounded back of the mint-green water-drop body (no face, no eyes, no mouth on the back), the thin antenna rising "
          "from the top with the glowing yellow ball tip, the backs of both short arms with three rounded fingers, the short green legs and the "
          "heels of the silver space boots."),
}


def job(n):
    p = (f"The attached image is the approved FRONT view of our original 3D animated character. Draw the exact BACK view of the SAME character "
         f"in the SAME pose, as if the camera moved directly behind: same size, same position in the frame, same proportions, same colours and "
         f"materials, same render style, same lighting and the same plain flat light-gray background.\n\nBack view details: {BACK[n]} "
         f"Arms in the same A-pose about 40 degrees away from the body, backs of the OPEN hands with the fingers separated. Legs straight and slightly "
         f"apart with a clear gap. Left and right must be mirrored correctly for a back view. No backpack, no text, no letters, no logos, no extra "
         f"objects, no floor line, nothing cropped. Landscape 3:2 image.")
    return codex_ref(f"back_{n}", p, [FILM / "tripo" / f"{n}_front.png"], FILM / "tripo" / f"{n}_back.png")


if __name__ == "__main__":
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(job, sys.argv[1:] or list(BACK)):
            print(r, flush=True)
