# Count-guess films (spec rdq/RDQ-spec-count-guess-films-20261216.md): one continuous 21 s take of a running herd,
# the camera runs along beside it (side view from a little above so the back row shows above the front row = countable).
#   zebras  7  African savanna        horses 6  African savanna        tigers 5  Asian long grass (India station look)
#   lions   8  African savanna        monkeys 9 (baboons) savanna    elephants 5  Asian long grass (amble, no flight)
# The video is blurred 0-12 s and sharp after that in compose.py; Blender only renders the footage. Blender on RunPod only.
#   blender -b --python cg_scene.py -- <props> <fonts> <film> <engine.run args ...>
# Writes <out>/timing.json (per animal: cycle, phase, lane, screen x every 2 frames) for the footfall sound track. ASCII only.
import sys, os, math, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import engine as E
import animals as A
import run_gait as G
from bpy_extras.object_utils import world_to_camera_view as w2c

ARGS = sys.argv[sys.argv.index("--") + 1:]
PROPS, FONTS, FILM = ARGS[0], ARGS[1], ARGS[2]
T = 21.0
E.init(PROPS, FONTS, T)
E.FSTOP = 30.0
_c = E.sc.cycles                                                  # 12/16 check 2: 19.5 s a 1080p frame at 32 spp -> cheaper light paths
_c.max_bounces, _c.diffuse_bounces, _c.glossy_bounces, _c.transmission_bounces = 4, 2, 1, 2
_c.use_adaptive_sampling = True; _c.adaptive_threshold = 0.02
E.sc.render.use_persistent_data = True
FLOOR = 0.012
ROW_F, ROW_B = -0.040, 0.050                     # front / back row (9 cm apart: the back row shows above the front row)
FILMS = {
    "zebras": dict(models=["kenya_zebra_walk"], h=0.050, v=0.125, land="savanna",
                   herd=[(-0.13, ROW_F), (0.0, ROW_F), (0.13, ROW_F), (-0.195, ROW_B), (-0.065, ROW_B), (0.065, ROW_B), (0.195, ROW_B)]),
    "horses": dict(models=["australia_przewalski_walk", "japan_whitehorse_walk"], h=0.052, v=0.125, land="savanna",
                   herd=[(-0.16, ROW_F), (-0.03, ROW_F), (0.10, ROW_F), (-0.095, ROW_B), (0.035, ROW_B), (0.165, ROW_B)]),
    "tigers": dict(models=["india_tiger_walk"], h=0.042, v=0.140, land="grass",
                   herd=[(-0.075, ROW_F), (0.075, ROW_F), (-0.15, ROW_B), (0.0, ROW_B), (0.15, ROW_B)]),
    # 12/16 films 4-6: 8 lions / 9 baboons ("monkeys") on the savanna, 5 elephants (Asian) in the long grass, ambling
    "lions": dict(models=["japan_lion_walk2"], h=0.044, v=0.140, land="savanna", cam=(0.50, 0.25),
                  herd=[(-0.1925, ROW_F), (-0.0825, ROW_F), (0.0275, ROW_F), (0.1375, ROW_F),
                        (-0.1375, ROW_B), (-0.0275, ROW_B), (0.0825, ROW_B), (0.1925, ROW_B)]),
    "monkeys": dict(models=["kenya_baboon_walk"], h=0.040, v=0.130, land="savanna", cam=(0.50, 0.25),
                    herd=[(-0.20, ROW_F), (-0.10, ROW_F), (0.0, ROW_F), (0.10, ROW_F), (0.20, ROW_F),
                          (-0.15, ROW_B), (-0.05, ROW_B), (0.05, ROW_B), (0.15, ROW_B)]),
    "elephants": dict(models=["singapore_elephant_walk"], h=0.055, v=0.060, land="grass",
                      herd=[(-0.075, ROW_F), (0.075, ROW_F), (-0.15, ROW_B), (0.0, ROW_B), (0.15, ROW_B)]),
    # film 7: 4 koalas walking (plantigrade lateral walk) through eucalyptus woodland
    "koalas": dict(models=["australia_koala_walk"], h=0.045, v=0.035, land="bush",
                   herd=[(-0.07, ROW_F), (0.07, ROW_F), (-0.0, ROW_B), (0.14, ROW_B)]),
}
F = FILMS[FILM]; V = F["v"]; X0 = V * T / 2                      # herd centre runs from +X0 to -X0 (toward -x = screen left)
rnd = random.Random(16)
BW = 2 * X0 + 1.9                                                 # board length: the camera sees ~0.6 m around the herd


def cx(t): return X0 - V * t


# ---------- land ----------
def ground():
    E.box((0, 0.1, -0.02), (BW + 0.6, 1.9, 0.04), E.wood(), "desk")
    L = F["land"]                                                   # 12/16 "bush" = Australian eucalyptus woodland (koalas)
    sky = {"savanna": (0.46, 0.66, 0.90), "bush": (0.50, 0.68, 0.90)}.get(L, (0.55, 0.70, 0.88))
    E.box((0, 0.93, 0.5), (BW + 2.0, 0.02, 1.6), E.mat("sky", sky, 0.9), "sky")
    floor = {"savanna": (0.56, 0.45, 0.20), "bush": (0.60, 0.40, 0.24)}.get(L, (0.52, 0.50, 0.30))
    E.board((0, 0.27), (BW, 1.30), E.felt("land", floor), "yard", thick=FLOOR)      # deep: no desk between the hills and the sky
    hill = {"savanna": (0.42, 0.46, 0.24), "bush": (0.40, 0.46, 0.34)}.get(L, (0.30, 0.42, 0.22))
    n = int(BW / 0.075) // 2 + 2
    for k in range(-n, n + 1):
        E.ball((k * 0.075, 0.43, FLOOR + 0.010), 0.07, E.felt("hill", hill), "hill").scale = (1.0, 0.5, 0.55 + 0.2 * ((k * 7) % 3) / 3)


def acacia(x, y, h):
    E.cyl((x, y, FLOOR + h * 0.4), 0.0025, h * 0.8, E.felt("trunk", (0.38, 0.28, 0.20)), verts=10, name="trunk")
    for dx, dz, r in ((0, 0.85, 1.0), (0.22, 0.74, 0.55), (-0.2, 0.78, 0.5)):
        top = E.cyl((x + dx * h, y, FLOOR + h * dz), 1.0, h * 0.10, E.felt("acacia", (0.30, 0.42, 0.18)), verts=24, name="crown")
        top.scale = (h * 0.5 * r, h * 0.40 * r, 1.0)


def bush(x, y, s, col=(0.42, 0.48, 0.22)):
    E.ball((x, y, FLOOR + s * 0.4), s, E.felt("bush", col), "bush").scale = (1.0, 0.8, 0.6)


def tuft(x, y, col=(0.46, 0.50, 0.18), h=0.008):
    for k in range(5):
        a = k * 1.26
        E.cyl((x + 0.004 * math.cos(a), y + 0.004 * math.sin(a), FLOOR + h / 2), 0.0008, h, E.felt("tuft", col), verts=6, name="tuft")


def tall_grass(x0, x1, y0, y1, h, n):
    """India station grass: thin leaning cones"""
    mats = [E.felt("grass_a", (0.62, 0.58, 0.28)), E.felt("grass_b", (0.48, 0.52, 0.22)), E.felt("grass_c", (0.70, 0.62, 0.34))]
    for i in range(n):
        x = rnd.uniform(x0, x1); y = rnd.uniform(y0, y1); hh = h * rnd.uniform(0.7, 1.15)
        c = E.cone((x, y, FLOOR + hh / 2), 0.0016, 0.0002, hh, mats[i % 3], verts=5, name="grass")
        c.rotation_euler = (rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25), 0)


def tree(x, y, h):
    E.cyl((x, y, FLOOR + h / 2), 0.008, h, E.felt("bark", (0.36, 0.27, 0.20)), verts=12, name="trunk")
    leaf = E.felt("leaves", (0.26, 0.44, 0.20))
    for dx, dz, rr in ((0.0, 0.0, 0.05), (0.04, -0.012, 0.04), (-0.035, -0.006, 0.038)):
        E.ball((x + dx, y + 0.02, FLOOR + h + dz), rr, leaf, "canopy").scale = (1.0, 0.6, 0.7)


def gum(x, y, h):
    """eucalyptus: pale smooth trunk, a fork, grey-green clumps of leaves"""
    E.cyl((x, y, FLOOR + h * 0.35), 0.007, h * 0.7, E.felt("gumbark", (0.82, 0.78, 0.70)), verts=12, name="trunk")
    leaf = E.felt("gumleaf", (0.40, 0.50, 0.36))
    for dx, dz, rr in ((0.0, 0.78, 0.045), (0.035, 0.66, 0.035), (-0.03, 0.70, 0.034), (0.012, 0.92, 0.03)):
        E.ball((x + dx, y + 0.01, FLOOR + h * dz), rr, leaf, "canopy").scale = (1.0, 0.6, 0.6)


LANE = (-0.085, 0.095)                                             # keep the running lanes clear (count every animal)
ground()
xs = [x * 0.29 - BW / 2 + 0.1 for x in range(int(BW / 0.29) + 1)]
if F["land"] == "savanna":
    for i, x in enumerate(xs):
        acacia(x + rnd.uniform(-0.06, 0.06), 0.30 + rnd.uniform(0, 0.06), 0.11 + rnd.uniform(0, 0.04))
        bush(x + 0.14 + rnd.uniform(-0.03, 0.03), 0.21 + rnd.uniform(0, 0.06), 0.010 + rnd.uniform(0, 0.004))
    for i in range(int(BW * 26)):
        x = rnd.uniform(-BW / 2, BW / 2); y = rnd.choice((rnd.uniform(-0.30, LANE[0]), rnd.uniform(LANE[1] + 0.01, 0.26)))
        tuft(x, y)
elif F["land"] == "bush":
    for i, x in enumerate(xs):
        gum(x + rnd.uniform(-0.06, 0.06), 0.30 + rnd.uniform(0, 0.06), 0.095 + rnd.uniform(0, 0.02))   # canopy in the picture
        bush(x + 0.14 + rnd.uniform(-0.03, 0.03), 0.20 + rnd.uniform(0, 0.06), 0.010 + rnd.uniform(0, 0.004), (0.40, 0.46, 0.30))
    for i in range(int(BW * 26)):
        x = rnd.uniform(-BW / 2, BW / 2); y = rnd.choice((rnd.uniform(-0.30, LANE[0]), rnd.uniform(LANE[1] + 0.01, 0.26)))
        tuft(x, y, (0.52, 0.52, 0.30))
else:
    for i, x in enumerate(xs):
        tree(x + rnd.uniform(-0.06, 0.06), 0.33 + rnd.uniform(0, 0.05), 0.11 + rnd.uniform(0, 0.03))
    tall_grass(-BW / 2, BW / 2, LANE[1] + 0.03, 0.27, 0.050, int(BW * 420))       # long grass behind the tigers
    tall_grass(-BW / 2, BW / 2, -0.30, LANE[0] - 0.02, 0.020, int(BW * 120))      # short grass in front (below the tigers)
    for i in range(int(BW * 30)):
        tuft(rnd.uniform(-BW / 2, BW / 2), rnd.uniform(LANE[0], LANE[1]), (0.56, 0.54, 0.26), 0.006)   # ankle-high on the lanes

# ---------- light: sun (same on the whole long board) + soft fill riding with the camera ----------
w = bpy.context.scene.world.node_tree.nodes["Background"]
w.inputs[0].default_value = (0.42, 0.52, 0.66, 1); w.inputs[1].default_value = 0.35
bpy.ops.object.light_add(type="SUN", location=(0, -0.3, 1.0)); sun = bpy.context.object
sun.data.energy = 2.6; sun.data.color = (1.0, 0.93, 0.80); sun.data.angle = math.radians(12)
sun.rotation_euler = (math.radians(38), math.radians(20), math.radians(-15))

# ---------- herd ----------
herd = []; info = []
path = A.Path([(X0 + 1.0, 0.0), (-X0 - 1.0, 0.0)])
for i, (dx, lane) in enumerate(F["herd"]):
    model = F["models"][i % len(F["models"])]
    h = F["h"] * (1.0, 0.95, 0.98, 0.96, 1.0, 0.93, 0.97)[i % 7]
    a = A.Animal(model, h, label="%s%d" % (FILM[:-1] if FILM != "monkeys" else "baboon", i + 1))
    bpy.context.view_layer.update()
    G.clean_weights(a, model)
    k = a.root.matrix_world.to_scale().x
    x = X0 + dx + rnd.uniform(-0.006, 0.006); y = lane + rnd.uniform(-0.006, 0.006)
    phase = (i * 0.618) % 1.0; cyc = G.STRIDE[model] * k / V
    G.apply(a, model, path, 0.0, T, cyc, start_d=(X0 + 1.0) - x, side=-y, phase=phase, E=E)   # side: left of heading -x is -y
    a.feet = [n for n in (b.name for b in a.arm.data.bones) if n.split(":")[-1] in {bs[-1] for bs in G.MODELS[model]["legs"].values()}]
    herd.append(a); info.append(dict(label=a.label, model=model, cycle=cyc, phase=phase, lane=y, x0=x, row="front" if lane == ROW_F else "back"))
    print("DESK HERD %s %s cycle %.3f s phase %.2f lane %.3f" % (a.label, model, cyc, phase, y), flush=True)

# ---------- camera: runs beside the herd ----------
c, aim, fo = E.camera("cam", 35, 8)
bpy.data.objects["cam_faceFill"].data.energy = 0.0
bpy.ops.object.light_add(type="AREA", location=(0, 0, 0)); fill = bpy.context.object
fill.data.energy = 1.2; fill.data.color = (1.0, 0.96, 0.9); fill.data.size = 0.9; fill.parent = c; fill.location = (0.0, 0.25, 0.0)
yc = (ROW_F + ROW_B) / 2


def cam(t):
    al = Vector((cx(t) + 0.012 * math.sin(0.35 * t), yc + 0.01, FLOOR + 0.024))
    back, up = F.get("cam", (0.40, 0.20))                          # 8 lions / 9 baboons: wider herd -> camera further back
    return al + Vector((0.03 * math.sin(0.21 * t + 0.6), -back, up)), al, al     # check 1: -0.52 / 0.30 too high, too far
E.key_cam(c, aim, fo, cam)

A.report(herd[:3], 1.0, 3.0)
E.sc.frame_set(0)
for t in [x * 1.0 for x in range(int(T) + 1)]:
    E.sc.frame_set(E.f(t)); bpy.context.view_layer.update(); n = 0
    for a in herd:
        p = w2c(E.sc, E.sc.camera, a.root.matrix_world.translation + Vector((0, 0, 0.02))); n += int(0.04 < p.x < 0.96 and 0.04 < p.y < 0.96)
    print("DESK VIS %s t %.0f in the picture %d of %d" % (FILM, t, n, len(herd)), flush=True)

# ---------- timing for the sound track ----------
out = ARGS[4] if len(ARGS) > 4 else None
if out:
    os.makedirs(out, exist_ok=True)
    scr = {a.label: [] for a in herd}
    for fr in range(0, E.f(T) + 1, 2):
        E.sc.frame_set(fr); bpy.context.view_layer.update()
        for a in herd:
            p = w2c(E.sc, E.sc.camera, a.root.matrix_world.translation); scr[a.label].append(round(p.x, 4))
    for d in info: d["screen_x_every_2_frames"] = scr[d["label"]]
    json.dump(dict(film=FILM, fps=E.FPS, T=T, v=V, animals=info), open(os.path.join(out, "timing.json"), "w"), indent=1)
E.sc.frame_set(0)
E.run(ARGS[3:])
