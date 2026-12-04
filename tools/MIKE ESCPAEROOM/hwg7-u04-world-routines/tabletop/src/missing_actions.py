# What is missing? cells (Shohei deck, teacher 12/04, RDQ shohei-missing-big-actions): ONE boy (the traveller boy without his hat,
# traveler_boy_nohat / traveler_boy_pyjamas) does each daily routine with big, clear movements in a small tabletop set.
# blender -b --factory-startup --python missing_actions.py -- <props> <fonts> <SHOT> <mode> ...
#   SHOT: get_up have_breakfast go_to_school have_lunch go_home do_homework have_dinner take_a_shower go_to_bed
# Every shot is a 3 s loop (pose at 3.0 s == pose at 0 s) with a 0.5 s hold at the biggest moment. 4:3 frame.
# Character axes: -X = his right, -Y = his front, +Z = up. Head twist = (roll, yaw, pitch) degrees, pitch > 0 looks up.
# ASCII only: colab exec reads files with cp950 on Windows.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import engine as E

A = sys.argv[sys.argv.index("--") + 1:]
PROPS, FONTS, SHOT = A[0], A[1], A[2]
T = 3.0
E.init(PROPS, FONTS, T)
sc = E.sc
sc.render.resolution_x, sc.render.resolution_y = 1440, 1080
FLOOR = 0.012
KID = 0.070
BOY = "traveler_boy_pyjamas" if SHOT in ("get_up", "take_a_shower", "go_to_bed") else "traveler_boy_nohat"


def m(n, c): return E.felt(n, c)


def smooth(t, a, b): return E.ease((t - a) / max(1e-6, b - a))


def mix(p0, p1, u):
    """blend two pose dicts (same bones) bone by bone."""
    out = {}
    for k in set(p0) | set(p1):
        a = Vector(p0.get(k, p1.get(k))); b = Vector(p1.get(k, p0.get(k)))
        out[k] = tuple(a.lerp(b, u))
    return out


def hipsz(ch):
    bpy.context.view_layer.update()
    return (ch.arm.matrix_world @ ch.pb["Hips"].head).z - (ch.root.matrix_world.translation.z - ch.base_z)


def wpos(ch, bone, tail=False):
    bpy.context.view_layer.update()
    b = ch.pb[bone]
    return ch.arm.matrix_world @ (b.tail if tail else b.head)


def seated(name, x, y, seat_z, face=0.0):
    ch = E.Char(name, (x, y), face, height=KID)
    ch.at(0, loc=(x, y + 0.002, seat_z + 0.007 - hipsz(ch)))
    return ch


def animate(ch, fn, after=None):
    for fr in E.frames():
        t = fr / E.FPS; arms, head = fn(t)
        ch.pose(t, arms, twist={"Head": head})
        if after: after(t, fr)
    ch.finish(); return ch


def room(wall_c, floor_c, night=False):
    E.box((0, 0.1, -0.02), (2.6, 1.5, 0.04), E.wood(), "desk")
    E.board((0, 0.03), (0.50, 0.36), m("floor", floor_c), "floor", thick=FLOOR)
    E.box((0, 0.21, FLOOR + 0.11), (0.50, 0.012, 0.22), m("wall", wall_c), "wall")
    if night:
        E.box((0.12, 0.2025, FLOOR + 0.13), (0.07, 0.003, 0.06), E.emission("nightSky", (0.05, 0.08, 0.25), 1.2), "window", bevel=0)
        E.ball((0.135, 0.2005, FLOOR + 0.145), 0.008, E.emission("moon", (1, 0.95, 0.7), 4), "moon")


def table(x, y, w, d, h, c="table"):
    tm = m(c, (0.78, 0.52, 0.3))
    E.box((x, y, FLOOR + h - 0.0015), (w, d, 0.003), tm, c + "Top")
    for sx in (-1, 1):
        for sy in (-1, 1):
            E.box((x + sx * (w / 2 - 0.003), y + sy * (d / 2 - 0.003), FLOOR + (h - 0.003) / 2), (0.0035, 0.0035, h - 0.003), tm, c + "Leg", bevel=0.0006)
    return FLOOR + h


def stool(x, y, h, c=(0.85, 0.3, 0.3)):
    sm = m("stool%d" % int(x * 1000), c)
    E.box((x, y, FLOOR + h - 0.002), (0.022, 0.022, 0.004), sm, "stoolTop")
    for sx in (-1, 1):
        for sy in (-1, 1):
            E.box((x + sx * 0.008, y + sy * 0.008, FLOOR + (h - 0.004) / 2), (0.003, 0.003, h - 0.004), sm, "stoolLeg", bevel=0.0005)
    return FLOOR + h


def bed(x, y, length=0.12, depth=0.06, top=0.024, blanket=True):
    E.box((x, y, FLOOR + top / 2 - 0.002), (length, depth, top - 0.004), m("bedFrame", (0.62, 0.42, 0.26)), "bedFrame")
    E.box((x, y, FLOOR + top - 0.002), (length - 0.004, depth - 0.004, 0.006), m("mattress", (0.95, 0.94, 0.9)), "mattress")
    E.box((x - length / 2 - 0.002, y, FLOOR + top + 0.012), (0.006, depth, 0.03), m("bedFrame", (0.62, 0.42, 0.26)), "headboard")
    E.box((x - length / 2 + 0.014, y + 0.004, FLOOR + top + 0.004), (0.022, 0.034, 0.008), m("pillow", (1, 1, 1)), "pillow")
    return FLOOR + top + 0.001


def cam(lens, loc, aim):
    c, a, fo = E.camera("cam", lens, 8)
    E.key_cam(c, a, fo, lambda t: (Vector(loc), Vector(aim), Vector(aim)))


# ---------------- poses ----------------
LEGS = {"RightUpLeg": (-0.12, -1, -0.12), "LeftUpLeg": (0.12, -1, -0.12), "RightLeg": (0, -0.08, -1), "LeftLeg": (0, -0.08, -1)}
DOWN = {"RightArm": (-0.3, 0.05, -1), "RightForeArm": (-0.2, -0.1, -1), "LeftArm": (0.3, 0.05, -1), "LeftForeArm": (0.2, -0.1, -1)}
LAP = {"RightArm": (-0.3, -0.35, -0.9), "RightForeArm": (0.15, -0.9, -0.35), "LeftArm": (0.3, -0.35, -0.9), "LeftForeArm": (-0.15, -0.9, -0.35)}
STRETCH = {"RightArm": (-0.45, -0.05, 1), "RightForeArm": (-0.55, -0.05, 1), "LeftArm": (0.45, -0.05, 1), "LeftForeArm": (0.55, -0.05, 1)}


def wave_k(t, a, b, hz=4):
    """0..1 back-and-forth used for big repeated motions between a and b seconds."""
    if t < a or t > b: return 0.0
    return 0.5 - 0.5 * math.cos((t - a) * hz * math.pi)


cell = SHOT
if cell == "get_up":
    room((0.95, 0.85, 0.7), (0.62, 0.45, 0.27))
    sz = bed(-0.01, 0.06)
    s_top = stool(0.075, 0.06, 0.026, (0.55, 0.38, 0.24))
    # alarm clock that jumps while it rings (0 - 0.9 s)
    clk = E.empty("alarm", (0.075, 0.06, s_top))
    parts = [E.cyl((0, 0, 0.011), 0.009, 0.006, E.mat("alarmRed", (0.85, 0.15, 0.12), 0.4), rot=(math.radians(90), 0, 0), verts=32, name="alarmBody"),
             E.cyl((0, -0.0031, 0.011), 0.0075, 0.001, E.mat("alarmFace", (1, 1, 0.95), 0.5), rot=(math.radians(90), 0, 0), verts=32, name="alarmFace"),
             E.ball((-0.006, 0, 0.0205), 0.0035, E.mat("alarmBell", (0.95, 0.75, 0.2), 0.3), "bell"),
             E.ball((0.006, 0, 0.0205), 0.0035, E.mat("alarmBell", (0.95, 0.75, 0.2), 0.3), "bell")]
    E.parent_all(parts, clk)
    for fr in E.frames():
        t = fr / E.FPS; ring = t < 0.9
        clk.location = (0.075, 0.06, s_top + (0.003 if ring and (fr // 2) % 2 else 0.0))
        clk.rotation_euler = (0, 0, math.radians(10 if ring and (fr // 2) % 2 else (-10 if ring else 0)))
        clk.keyframe_insert("location", frame=fr); clk.keyframe_insert("rotation_euler", frame=fr)
    E.constant(clk)
    boy = seated(BOY, 0.0, 0.043, sz)

    def pose(t):
        u = smooth(t, 0.75, 1.15) if t < 2.2 else 1 - smooth(t, 2.25, 2.75)
        return {**LEGS, **mix(LAP, STRETCH, u)}, (0, 0, -16 + 26 * u)          # sleepy head down, then up with the stretch
    animate(boy, pose)
    cam(46, (0.02, -0.29, 0.085), (0.01, 0.03, 0.045))

elif cell == "have_breakfast":
    room((0.98, 0.9, 0.78), (0.82, 0.8, 0.76))
    tz = table(0.0, 0.0, 0.07, 0.04, 0.03)
    sz = stool(0.0, 0.035, 0.019)
    plate = E.cyl((0.012, -0.004, tz + 0.0008), 0.011, 0.0016, E.mat("plate", (1, 1, 1), 0.3), verts=32, name="plate")
    # dan bing roll (yellow egg pancake) in his right hand, soy milk cup on the table, picked up by the left hand
    roll = E.cyl((0, 0, 0), 0.0045, 0.018, m("danbing", (0.95, 0.8, 0.45)), rot=(0, math.radians(90), 0), verts=16, name="danbing")
    cup = E.cyl((0, 0, 0), 0.0045, 0.012, E.mat("soymilk", (0.98, 0.96, 0.9), 0.3), verts=24, name="cup")
    boy = seated(BOY, 0.0, 0.037, sz)
    EAT_R = lambda u: {"RightArm": (-0.32, -0.6, -0.7 + 0.9 * u), "RightForeArm": (0.25 + 0.2 * u, -0.85 + 0.3 * u, -0.1 + 0.75 * u)}
    DRINK_L = lambda u: {"LeftArm": (0.32, -0.6, -0.7 + 0.9 * u), "LeftForeArm": (-0.25 - 0.2 * u, -0.85 + 0.3 * u, -0.1 + 0.75 * u)}

    def pose(t):
        bite = smooth(t, 0.2, 0.55) if t < 1.25 else 1 - smooth(t, 1.25, 1.55)      # big bite, hold 0.55-1.25
        sip = smooth(t, 1.6, 1.95) if t < 2.5 else 1 - smooth(t, 2.5, 2.85)
        arms = {**EAT_R(bite), **DRINK_L(sip)}
        return {**LEGS, **arms}, (0, 0, -6 + 8 * max(bite, sip))

    def props(t, fr):
        hr = wpos(boy, "RightHand", tail=True); hl = wpos(boy, "LeftHand", tail=True)
        roll.location = hr + Vector((0.004, -0.002, 0)); roll.keyframe_insert("location", frame=fr)
        sip = smooth(t, 1.6, 1.95) if t < 2.5 else 1 - smooth(t, 2.5, 2.85)
        rest = Vector((-0.018, -0.006, tz + 0.006))
        cup.location = rest.lerp(hl + Vector((-0.002, -0.003, 0.002)), min(1, sip * 1.3)); cup.keyframe_insert("location", frame=fr)
    animate(boy, pose, props)
    for o in (roll, cup): E.constant(o)
    cam(48, (0.0, -0.27, 0.07), (0.0, 0.02, 0.038))

elif cell in ("go_to_school", "go_home"):
    home = cell == "go_home"
    room((0.75, 0.88, 0.98) if not home else (0.98, 0.78, 0.6), (0.55, 0.75, 0.45))
    if not home:   # school: building with a clock, open gate
        E.box((0.09, 0.15, FLOOR + 0.06), (0.16, 0.06, 0.12), m("school", (0.96, 0.92, 0.82)), "school")
        E.box((0.09, 0.118, FLOOR + 0.10), (0.03, 0.004, 0.03), m("schoolBand", (0.85, 0.3, 0.25)), "schoolBand")
        E.cyl((0.09, 0.115, FLOOR + 0.10), 0.011, 0.003, E.mat("sClock", (1, 1, 1), 0.5), rot=(math.radians(90), 0, 0), verts=32, name="schoolClock")
        for k in range(3):
            E.box((0.04 + k * 0.05, 0.117, FLOOR + 0.05), (0.022, 0.003, 0.02), E.mat("sWin", (0.55, 0.8, 0.95), 0.2), "schoolWin")
        for gx in (0.035, 0.145):
            E.box((gx, 0.08, FLOOR + 0.03), (0.01, 0.01, 0.06), m("gatePost", (0.85, 0.3, 0.25)), "gatePost")
        E.box((0.09, 0.08, FLOOR + 0.063), (0.12, 0.008, 0.008), m("gatePost", (0.85, 0.3, 0.25)), "gateTop")
        x0, x1, y = -0.17, 0.04, 0.03
        bag = True
    else:          # home: small house with a door that opens at the end
        E.box((0.11, 0.13, FLOOR + 0.045), (0.11, 0.08, 0.09), m("house", (0.98, 0.95, 0.85)), "house")
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.09, depth=0.05, location=(0.11, 0.13, FLOOR + 0.115), rotation=(0, 0, math.radians(45)))
        roof = bpy.context.object; roof.scale = (1, 0.75, 1); roof.data.materials.append(m("roof", (0.8, 0.25, 0.2)))
        E.box((0.15, 0.087, FLOOR + 0.06), (0.02, 0.003, 0.016), E.mat("hWin", (1, 0.85, 0.5), 0.2), "houseWin")
        hinge = E.empty("doorHinge", (0.083, 0.088, FLOOR))
        door = E.box((0.011, 0, 0.025), (0.022, 0.003, 0.05), m("door", (0.45, 0.28, 0.16)), "door")
        E.parent_all([door], hinge)
        for fr in E.frames():
            t = fr / E.FPS; hinge.rotation_euler = (0, 0, math.radians(-75 * (smooth(t, 1.6, 2.0) if t < 2.7 else 1 - smooth(t, 2.7, 2.95))))
            hinge.keyframe_insert("rotation_euler", frame=fr)
        E.constant(hinge)
        x0, x1, y = -0.17, 0.035, 0.02
        bag = True
    boy = E.Char(BOY, (x0, y), -90, height=KID)
    WALK_END = 1.6

    def pose(t):
        if t < WALK_END:
            ph = t * 5.0
            sw = 0.65 * math.sin(ph * math.pi)                                     # big steps
            legs = {"RightUpLeg": (0, -sw, -1), "LeftUpLeg": (0, sw, -1), "RightLeg": (0, -sw * 0.2 + 0.25 * max(0, sw), -1), "LeftLeg": (0, sw * 0.2 + 0.25 * max(0, -sw), -1)}
            arms = {"RightArm": (-0.25, sw * 0.9, -1), "LeftArm": (0.25, -sw * 0.9, -1), "RightForeArm": (-0.15, sw * 0.9 - 0.35, -1), "LeftForeArm": (0.15, -sw * 0.9 - 0.35, -1)}
            return {**legs, **arms}, (0, 0, 4)
        # turns to the camera and waves big (school: 'bye!' at the gate / home: 'I'm home!' at the door)
        k = int((t - WALK_END) * 6) % 2
        return {**E.P_wave(k, right=True)}, (0, 0, 6)

    for fr in E.frames():
        t = fr / E.FPS
        if t < WALK_END: boy.at(t, loc=(x0 + (x1 - x0) * (t / WALK_END), y), face_deg=-90, hop=0.0015 * abs(math.sin(t * 5 * math.pi)))
        else: boy.at(t, loc=(x1, y), face_deg=-90 + 90 * smooth(t, WALK_END, WALK_END + 0.25))
    animate(boy, pose)
    cam(40, (-0.05, -0.36, 0.08), (-0.04, 0.03, 0.04))

elif cell == "have_lunch":
    room((0.93, 0.88, 0.74), (0.62, 0.45, 0.27))
    tz = table(0.0, 0.0, 0.06, 0.042, 0.032, "schoolDesk")
    sz = stool(0.0, 0.034, 0.02, (0.55, 0.38, 0.24))
    E.box((0.0, -0.004, tz + 0.0008), (0.05, 0.03, 0.0016), m("tray", (0.4, 0.7, 0.45)), "tray")
    E.cyl((0.014, -0.006, tz + 0.004), 0.006, 0.006, E.mat("soup", (0.85, 0.35, 0.2), 0.4), verts=24, name="soupBowl")
    bowl = E.cyl((0, 0, 0), 0.0065, 0.007, E.mat("riceBowl", (1, 1, 1), 0.3), verts=24, name="riceBowl")
    rice = E.ball((0, 0, 0), 0.006, E.mat("rice", (1, 1, 0.97), 0.6), "rice")
    sticks = [E.cyl((0, 0, 0), 0.0004, 0.014, E.mat("chopstick", (0.45, 0.25, 0.12), 0.5), verts=8, name="chopstick") for _ in range(2)]
    boy = seated(BOY, 0.0, 0.036, sz)
    HOLD_BOWL = {"LeftArm": (0.32, -0.55, -0.75), "LeftForeArm": (-0.55, -0.75, 0.25)}

    def pose(t):
        u = wave_k(t, 0.2, 2.6, 1.5)
        u = 1.0 if 1.05 <= t <= 1.55 else u                                       # hold with the rice at the mouth
        r = {"RightArm": (-0.36, -0.55, -0.7 + 0.5 * u), "RightForeArm": (0.25 + 0.3 * u, -0.8 + 0.2 * u, 0.0 + 0.7 * u)}
        return {**LEGS, **HOLD_BOWL, **r}, (0, 0, -8 + 6 * u)

    def props(t, fr):
        hl = wpos(boy, "LeftHand", tail=True); hr = wpos(boy, "RightHand", tail=True)
        bowl.location = hl + Vector((-0.003, -0.004, -0.001)); rice.location = bowl.location + Vector((0, 0, 0.003))
        head = wpos(boy, "Head") + Vector((0, -0.012, -0.004))
        u = wave_k(t, 0.2, 2.6, 1.5); u = 1.0 if 1.05 <= t <= 1.55 else u
        tip = bowl.location.lerp(head, u)
        v = (tip - hr).normalized()
        for st, off in zip(sticks, (-0.0008, 0.0008)):
            st.location = hr + v * 0.006 + Vector((off, 0, 0)); st.rotation_euler = Vector((0, 0, 1)).rotation_difference(v).to_euler()
            st.keyframe_insert("location", frame=fr); st.keyframe_insert("rotation_euler", frame=fr)
        for o in (bowl, rice): o.keyframe_insert("location", frame=fr)
    animate(boy, pose, props)
    for o in sticks + [bowl, rice]: E.constant(o)
    cam(48, (0.0, -0.27, 0.07), (0.0, 0.02, 0.04))

elif cell == "do_homework":
    room((0.9, 0.86, 0.95), (0.55, 0.42, 0.3))
    tz = table(0.0, 0.0, 0.066, 0.04, 0.032, "studyDesk")
    sz = stool(0.0, 0.034, 0.02, (0.35, 0.45, 0.7))
    book = E.empty("notebook", (0, -0.006, tz + 0.0006))
    pages = [E.box((0, 0, 0), (0.026, 0.018, 0.0012), E.mat("page", (1, 1, 1), 0.6), "page"),
             E.box((0, 0, -0.0008), (0.027, 0.019, 0.0006), m("cover", (0.2, 0.45, 0.85)), "cover")]
    for k in range(4):
        pages.append(E.box((-0.006 + k * 0.004, 0.003, 0.0007), (0.0025, 0.012, 0.0002), E.mat("ink", (0.2, 0.2, 0.3), 0.6), "line"))
    E.parent_all(pages, book)
    pencil = E.cyl((0, 0, 0), 0.0007, 0.014, E.mat("pencil", (1, 0.8, 0.15), 0.5), verts=8, name="pencil")
    boy = seated(BOY, 0.0, 0.036, sz)

    def lift(t): return smooth(t, 1.7, 2.05) if t < 2.65 else 1 - smooth(t, 2.65, 2.95)

    def pose(t):
        L = lift(t)
        k = wave_k(t, 0.1, 1.6, 6)                                               # big writing strokes left-right
        write = {"RightArm": (-0.3, -0.55, -0.78), "RightForeArm": (0.15 + 0.5 * k, -0.95, -0.3), "LeftArm": (0.3, -0.55, -0.78), "LeftForeArm": (-0.25, -0.95, -0.3)}
        show = {"RightArm": (-0.4, -0.5, 0.35), "RightForeArm": (-0.15, -0.5, 1), "LeftArm": (0.4, -0.5, 0.35), "LeftForeArm": (0.15, -0.5, 1)}
        return {**LEGS, **mix(write, show, L)}, (0, 0, -22 + 30 * L)           # head down while writing, up when he shows it

    def props(t, fr):
        L = lift(t)
        hr = wpos(boy, "RightHand", tail=True); hl = wpos(boy, "LeftHand", tail=True)
        rest = Vector((0, -0.006, tz + 0.0006)); up = (hr + hl) / 2 + Vector((0, -0.006, 0.01))
        book.location = rest.lerp(up, L); book.rotation_euler = (math.radians(-80 * L), 0, 0)
        book.keyframe_insert("location", frame=fr); book.keyframe_insert("rotation_euler", frame=fr)
        pencil.location = hr + Vector((0.002, -0.002, -0.004 * (1 - L))) if L < 0.5 else Vector((0.02, -0.01, tz + 0.001))
        pencil.rotation_euler = (math.radians(25), 0, 0) if L < 0.5 else (0, math.radians(90), 0)
        pencil.keyframe_insert("location", frame=fr); pencil.keyframe_insert("rotation_euler", frame=fr)
    animate(boy, pose, props)
    for o in (book, pencil): E.constant(o)
    cam(48, (0.0, -0.27, 0.07), (0.0, 0.02, 0.04))

elif cell == "have_dinner":
    room((0.95, 0.85, 0.75), (0.75, 0.55, 0.45), night=True)
    tz = table(0.0, 0.0, 0.1, 0.05, 0.03, "dinnerTable")
    sz = stool(-0.025, 0.037, 0.019, (0.7, 0.35, 0.3)); sz2 = stool(0.03, 0.037, 0.022, (0.7, 0.35, 0.3))
    for x in (-0.025, 0.03):
        E.cyl((x, -0.006, tz + 0.0008), 0.011, 0.0016, E.mat("plate", (1, 1, 1), 0.3), verts=32, name="plate")
        E.ball((x, -0.006, tz + 0.002), 0.005, m("food", (0.95, 0.65, 0.25)), "food").scale = (1.4, 1, 0.5)
    E.cyl((0.003, -0.012, tz + 0.006), 0.012, 0.009, E.mat("pot", (0.85, 0.3, 0.2), 0.4), verts=32, name="salad")
    fork = E.cyl((0, 0, 0), 0.0006, 0.013, E.mat("fork", (0.8, 0.8, 0.82), 0.25), verts=8, name="fork")
    bite = E.ball((0, 0, 0), 0.0022, m("food", (0.95, 0.65, 0.25)), "bite")
    boy = seated(BOY, -0.025, 0.039, sz)
    mum = seated("spain_mum", 0.03, 0.039, sz2)

    def u_of(t):
        u = wave_k(t, 0.2, 2.8, 1.25)
        return 1.0 if 0.95 <= t <= 1.45 else u

    def pose(t):
        u = u_of(t)
        r = {"RightArm": (-0.34, -0.55, -0.7 + 0.55 * u), "RightForeArm": (0.25 + 0.3 * u, -0.85 + 0.25 * u, -0.05 + 0.75 * u),
             "LeftArm": (0.3, -0.55, -0.78), "LeftForeArm": (-0.2, -0.95, -0.25)}
        return {**LEGS, **r}, (0, 0, -6 + 8 * u)

    def props(t, fr):
        hr = wpos(boy, "RightHand", tail=True); u = u_of(t)
        head = wpos(boy, "Head") + Vector((0, -0.012, -0.004))
        tip = Vector((-0.025, -0.006, tz + 0.003)).lerp(head, u)
        v = (tip - hr).normalized()
        fork.location = hr + v * 0.006; fork.rotation_euler = Vector((0, 0, 1)).rotation_difference(v).to_euler()
        bite.location = hr + v * 0.013
        for o in (fork, bite): o.keyframe_insert("location", frame=fr)
        fork.keyframe_insert("rotation_euler", frame=fr)
    animate(boy, pose, props)
    animate(mum, lambda t: ({**LEGS, **E.P_eat(int(t * 2) % 2)}, (0, -20, -4)))   # mum eats and smiles at him
    for o in (fork, bite): E.constant(o)
    cam(44, (0.0, -0.29, 0.075), (0.002, 0.02, 0.04))

elif cell == "take_a_shower":
    room((0.82, 0.92, 0.95), (0.85, 0.9, 0.92))
    # shower corner: back tiles, shower head, water drops, frosted glass in front of him (silhouette, like the site)
    E.box((0, 0.198, FLOOR + 0.07), (0.12, 0.003, 0.14), m("tiles", (0.75, 0.88, 0.92)), "tiles")
    E.cyl((0.0, 0.17, FLOOR + 0.115), 0.0012, 0.03, E.mat("pipe", (0.8, 0.8, 0.82), 0.25), verts=12, name="pipe")
    E.cyl((0.0, 0.155, FLOOR + 0.128), 0.007, 0.003, E.mat("pipe", (0.8, 0.8, 0.82), 0.25), rot=(math.radians(60), 0, 0), verts=24, name="showerHead")
    E.falling(26, (-0.012, 0.13, FLOOR + 0.005), (0.012, 0.15, FLOOR + 0.125), 0.25, E.mat("water", (0.6, 0.85, 1), 0.1), r=0.0009, seed=3)
    glass = E.box((0, 0.105, FLOOR + 0.055), (0.11, 0.002, 0.11), E.mat("frost", (0.95, 0.97, 1), 0.15), "glass", bevel=0)
    gm = glass.data.materials[0]; b = gm.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 1.0; b.inputs["Roughness"].default_value = 0.35
    boy = E.Char(BOY, (0.0, 0.14), 0, height=KID)

    def pose(t):
        k = wave_k(t, 0.0, 3.0, 4)                                               # both hands scrub the top of his head
        a = {"RightArm": (-0.55, -0.2, 0.55), "RightForeArm": (0.35 + 0.25 * k, 0.0, 0.85), "LeftArm": (0.55, -0.2, 0.55), "LeftForeArm": (-0.35 - 0.25 * (1 - k), 0.0, 0.85)}
        return a, (0, 0, -4)
    animate(boy, pose)
    cam(44, (0.0, -0.24, 0.07), (0.0, 0.12, 0.05))

elif cell == "go_to_bed":
    room((0.55, 0.6, 0.85), (0.5, 0.42, 0.35), night=True)
    sz = bed(0.0, 0.06, length=0.12)
    E.cyl((0.08, 0.06, FLOOR + 0.03), 0.004, 0.03, E.mat("lampStem", (0.6, 0.45, 0.3), 0.5), verts=12, name="lampStem")
    E.cone((0.08, 0.06, FLOOR + 0.048), 0.012, 0.007, 0.012, E.emission("lampShade", (1, 0.8, 0.5), 2.5), verts=24, name="lampShade")
    quilt = E.box((0, 0, 0), (0.07, 0.056, 0.005), m("quilt", (0.35, 0.5, 0.85)), "quilt")
    boy = E.Char(BOY, (0.0, 0.043), 0, height=KID)
    hz = sz + 0.007 - hipsz(boy)
    LIE0, LIE1 = 0.9, 1.45

    def body(t):
        """sit on the bed edge (yawn + stretch), then lie down on his back, head on the pillow (head towards -x)."""
        u = smooth(t, LIE0, LIE1) if t < 2.6 else 1 - smooth(t, 2.6, 2.95)
        return u

    for fr in E.frames():
        t = fr / E.FPS; u = body(t)
        boy.root.rotation_euler = (math.radians(-90 * u), 0, math.radians(90 * u))
        sit = Vector((0.0, 0.043, hz + boy.base_z)); lie = Vector((0.03, 0.062, sz + 0.004))
        boy.root.location = sit.lerp(lie, u)
        boy.root.keyframe_insert("location", frame=fr); boy.root.keyframe_insert("rotation_euler", frame=fr)
        quilt.location = Vector((0.02, 0.062, sz + 0.016)) if u > 0.85 else Vector((0.03, 0.062, sz + 0.0035))
        quilt.scale = (1, 1, 1); quilt.keyframe_insert("location", frame=fr)
    E.constant(quilt)

    def pose(t):
        u = body(t)
        y = smooth(t, 0.1, 0.45) if t < 0.75 else 1 - smooth(t, 0.75, 0.95)      # big yawn-stretch before lying down
        legs = LEGS if u < 0.5 else {"RightUpLeg": (-0.05, 0, -1), "LeftUpLeg": (0.05, 0, -1), "RightLeg": (0, 0, -1), "LeftLeg": (0, 0, -1)}
        arms = mix(LAP, STRETCH, y) if u < 0.5 else {"RightArm": (-0.5, -0.4, -0.75), "RightForeArm": (0.3, -0.6, -0.4), "LeftArm": (0.5, -0.4, -0.75), "LeftForeArm": (-0.3, -0.6, -0.4)}
        return {**legs, **arms}, (0, 0, 10 * y)
    animate(boy, pose)
    cam(44, (0.02, -0.28, 0.09), (0.01, 0.05, 0.035))

E.run(A[3:])
