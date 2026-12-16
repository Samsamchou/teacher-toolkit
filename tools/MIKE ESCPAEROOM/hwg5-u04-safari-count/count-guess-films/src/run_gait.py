# Count-guess films (12/16): procedural running gaits for the Tripo quadrupeds (zebra, horse, tiger).
# Grown out of tabletop/src/gallop.py (zebra gallop, Kenya film 11/30, accepted). Two gaits:
#   gallop - zebra / horse: hind, hind, fore, fore, then all four feet off the ground (gathered).
#   bound  - tiger: big-cat rotary gallop: the back bends (spine flex / extend) and there are two short flights.
# Pure Python tables (previewed on the PC with gait_preview.py, no Blender), Blender part in apply(). ASCII only.
import math

# ---- gait tables: degrees about the sideways axis, + = the foot / tip moves BACKWARD; u = 0 is foot-down, ST is lift-off
GALLOP = dict(
    ST=0.28,
    FRONT={"top": [(0, -30), (.28, 32), (.5, 8), (.76, -38)], "mid": [(0, 0), (.28, 2), (.5, -34), (.76, -14)],
           "knee": [(0, 0), (.28, 0), (.5, 78), (.74, 38), (.92, 2)], "pas": [(0, -6), (.14, -14), (.28, 12), (.5, 42), (.78, 12)]},
    HIND={"top": [(0, -30), (.28, 28), (.5, 4), (.76, -42)], "mid": [(0, 2), (.28, -4), (.5, 44), (.78, 34)],
          "knee": [(0, -2), (.28, 4), (.5, -58), (.78, -30)], "pas": [(0, -6), (.14, -12), (.28, 10), (.5, 45), (.78, 14)]},
    OFF={"HL": 0.0, "HR": 0.11, "FL": 0.40, "FR": 0.52},            # transverse gallop
    PITCH=(4.0, 0.20), SPINE=None)

# Tiger: rotary gallop (HL, HR, FR, FL). Front leg = scapula, humerus, forearm, paw (digitigrade: the wrist folds back in
# the swing, the elbow bends the forearm forward); hind leg = femur, tibia, metatarsus, toes. The back flexes (rounds up)
# while the hind feet reach forward under the belly and extends (long, flat) while the front feet reach forward.
BOUND = dict(
    ST=0.30,
    FRONT={"scap": [(0, -8), (.30, 10), (.55, 8), (.80, -10)],
           "top": [(0, -10), (.30, 20), (.50, 30), (.72, -4), (.88, -16)],
           "mid": [(0, 0), (.30, 4), (.50, -40), (.72, -46), (.90, -4)],
           "knee": [(0, 0), (.15, -6), (.30, 14), (.48, 90), (.70, 55), (.88, 4)],
           "pas": [(0, 0), (.15, -8), (.30, 18), (.50, 30), (.80, 0)]},
    HIND={"top": [(0, -38), (.30, 36), (.50, 20), (.78, -44)],
          "mid": [(0, 0), (.30, -6), (.50, 46), (.78, 30)],
          "knee": [(0, 0), (.30, 12), (.50, -60), (.78, -30)],
          "pas": [(0, -4), (.15, -12), (.30, 22), (.50, 40), (.80, 8)]},
    OFF={"HL": 0.0, "HR": 0.10, "FR": 0.45, "FL": 0.55},            # rotary gallop
    PITCH=(3.0, 0.30), SPINE=(6.0, 0.95))                           # spine: degrees per bone, phase of full flexion

# Lion / baboon (12/16): the tiger bound, but the hind foot folds up sooner after lift-off (with the tiger table their
# swinging hind toes dipped under the ground for a moment).
BOUND_B = dict(BOUND, HIND={"top": [(0, -38), (.30, 36), (.40, 30), (.52, 12), (.78, -44)],
                            "mid": [(0, 0), (.30, -6), (.38, 30), (.52, 50), (.78, 30)],
                            "knee": [(0, 0), (.30, 12), (.38, -36), (.52, -62), (.78, -30)],
                            "pas": [(0, -4), (.15, -10), (.28, -4), (.40, 40), (.80, 8)]},   # toes stay flat to lift-off
                 FRONT=dict(BOUND["FRONT"], pas=[(0, 0), (.15, -8), (.28, 0), (.50, 30), (.80, 0)]))

# Elephant: elephants never gallop; their fast gait is an amble (lateral sequence HL, FL, HR, FR, always 2+ feet down,
# pillar legs, no flight). The wrist folds back and the hind knee bends a little in the swing.
AMBLE = dict(
    ST=0.55,
    FRONT={"scap": [(0, -4), (.55, 5), (.78, 0)],
           "top": [(0, -18), (.55, 18), (.72, 4), (.88, -14)],
           "mid": [(0, 0), (.55, 2), (.72, -18), (.88, -6)],
           "knee": [(0, 0), (.55, 2), (.70, 40), (.86, 8)],
           "pas": [(0, -4), (.55, 10), (.72, 20), (.90, 0)]},
    HIND={"top": [(0, -16), (.55, 18), (.72, 6), (.88, -12)],
          "mid": [(0, 0), (.55, -2), (.72, 22), (.88, 8)],
          "knee": [(0, 0), (.55, 4), (.72, -16), (.88, -4)]},
    OFF={"HL": 0.0, "FL": 0.20, "HR": 0.50, "FR": 0.70},
    PITCH=(1.2, 0.20), SPINE=None)

# Koala (12/16 film 7): plantigrade bear-like walk, lateral sequence (HL, FL, HR, FR), 3 feet down most of the time,
# no flight. The heel / wrist lifts first (knee, pas) and the foot is carried low.
WALK = dict(
    ST=0.62,
    FRONT={"scap": [(0, -5), (.62, 6), (.80, 0)],
           "top": [(0, -20), (.62, 20), (.78, 4), (.92, -16)],
           "mid": [(0, 0), (.62, 4), (.76, -30), (.92, -6)],
           "knee": [(0, -4), (.45, 0), (.62, 22), (.76, 38), (.92, 0)],
           "pas": [(0, 0), (.55, 0), (.62, 18), (.80, 8), (.95, 0)]},
    HIND={"top": [(0, -20), (.62, 20), (.78, 4), (.92, -16)],
          "mid": [(0, 0), (.62, -4), (.76, 30), (.92, 6)],
          "knee": [(0, 0), (.62, 10), (.76, -24), (.92, -4)],
          "pas": [(0, 0), (.55, 0), (.62, 18), (.80, 8), (.95, 0)]},
    OFF={"HL": 0.0, "FL": 0.25, "HR": 0.50, "FR": 0.75},
    PITCH=(1.0, 0.20), SPINE=None)

# splay (12/16): hind legs out / front legs in (deg) so the hind feet pass BESIDE the fore legs; searched with the
# leg-clash check (0 of 48 cycle steps closer than 0.8 % body length, legs not in the torso, left and right legs apart)
# ---- models: which bones are which leg, and which way the model looks (yaw: degrees CCW from -x, seen from above)
MODELS = {
    "kenya_zebra_walk": dict(gait=GALLOP, yaw=0.0, splay={"H": 10.0},  keys=("top", "mid", "knee", "pas"),
        legs={"FR": ["1_Right_Limb_0", "1_Right_Limb_1", "1_Right_Limb_2", "1_Right_Limb_3", "1_Right_Limb_4"],
              "FL": ["1_Left_Limb_1", "1_Left_Limb_2", "1_Left_Limb_3", "1_Left_Limb_4", "1_Left_Limb_5"],
              "HR": ["0_Right_Limb_0", "0_Right_Limb_1", "0_Right_Limb_2", "0_Right_Limb_3", "0_Right_Limb_4"],
              "HL": ["0_Left_Limb_0", "0_Left_Limb_1", "0_Left_Limb_2", "0_Left_Limb_3", "0_Left_Limb_4"]},
        neck=["bone_10", "bone_11", "bone_12", "bone_13"], spine=[], tail={"Tail_0": (38.0, 8.0), "bone_43": (14.0, 0.0)}),
    # white horse / Przewalski (same gallery rig): the mesh is turned 29 deg; one front leg is an unnamed chain (bone_13..17)
    "japan_whitehorse_walk": dict(gait=GALLOP, yaw=29.0, splay={"H": 6.0},  keys=("top", "mid", "knee", "pas"),
        legs={"FR": ["0_Left_Limb_0", "0_Left_Limb_1", "0_Left_Limb_2", "0_Left_Limb_3", "0_Left_Limb_4"],
              "FL": ["bone_13", "bone_14", "bone_15", "bone_16", "bone_17"],
              "HR": ["0_Right_Limb_0", "0_Right_Limb_1", "0_Right_Limb_2", "0_Right_Limb_3", "0_Right_Limb_4"],
              "HL": ["1_Left_Limb_0", "1_Left_Limb_1", "1_Left_Limb_2", "1_Left_Limb_3", "1_Left_Limb_4"]},
        neck=["Head_0", "Head_1"], spine=[], tail={"Tail_0": (34.0, 6.0), "Tail_1": (10.0, 6.0)},
        amp={("H", "top"): 0.80}),                                  # longer hind legs than the zebra: same stride
    "india_tiger_walk": dict(gait=BOUND, yaw=-1.6, splay={"H": 20.0, "F": -6.0},  keys=("scap", "top", "mid", "knee", "pas"), hkeys=("top", "mid", "knee", "pas"),
        legs={"FR": ["0_Right_Limb_0", "0_Right_Limb_1", "0_Right_Limb_2", "0_Right_Limb_3", "0_Right_Limb_4", "0_Right_Limb_5"],
              "FL": ["0_Left_Limb_0", "0_Left_Limb_1", "0_Left_Limb_2", "0_Left_Limb_3", "0_Left_Limb_4", "0_Left_Limb_5"],
              "HR": ["1_Right_Limb_0", "1_Right_Limb_1", "1_Right_Limb_2", "1_Right_Limb_3", "1_Right_Limb_4"],
              "HL": ["1_Left_Limb_0", "1_Left_Limb_1", "1_Left_Limb_2", "1_Left_Limb_3", "1_Left_Limb_5"]},
        neck=["Head_0"], spine=["Spine_1", "Spine_2", "Spine_3"], tail={"bone_42": (48.0, 6.0), "bone_43": (14.0, 8.0), "bone_44": (-10.0, 10.0)}),
    # 12/16 films 4-6. Lion: the front legs hang from Head_1 (so the neck nod is Head_2 only); one hind leg has 4 bones.
    "japan_lion_walk2": dict(gait=BOUND_B, yaw=0.0, splay={"H": 22.0, "F": -2.0},  keys=("scap", "top", "mid", "knee", "pas"), hkeys=("top", "mid", "knee", "pas"),
        legs={"FL": ["bone_7", "0_Left_Limb_0", "0_Left_Limb_1", "0_Left_Limb_2", "0_Left_Limb_3", "0_Left_Limb_4"],
              "FR": ["bone_13", "0_Right_Limb_0", "0_Right_Limb_1", "0_Right_Limb_2", "0_Right_Limb_3", "0_Right_Limb_4"],
              "HL": ["1_Left_Limb_0", "1_Left_Limb_1", "1_Left_Limb_2", "1_Left_Limb_3", "1_Left_Limb_4"],
              "HR": ["1_Right_Limb_0", "1_Right_Limb_1", "1_Right_Limb_2", "1_Right_Limb_3"]},
        neck=["Head_2"], spine=["Spine_0", "Spine_1", "Head_0"], tail={"bone_19": (30.0, 6.0), "Tail_0": (14.0, 8.0), "Tail_1": (-6.0, 10.0)},
        amp={("FL", "top"): 0.88, ("FL", "mid"): 0.9, ("HR", "top"): 1.10}),
    # Baboon: one front leg is unnamed (bone_7..12); the tail tip bones are misnamed 1_Left_Limb_0/1 (not a leg)
    "kenya_baboon_walk": dict(gait=BOUND_B, yaw=0.0, splay={"H": 18.0, "F": -6.0},  keys=("scap", "top", "mid", "knee", "pas"), hkeys=("top", "mid", "knee", "pas"),
        legs={"FL": ["bone_7", "bone_8", "bone_9", "bone_10", "bone_11", "bone_12"],
              "FR": ["bone_13", "0_Right_Limb_0", "0_Right_Limb_1", "0_Right_Limb_2", "0_Right_Limb_3", "0_Right_Limb_4"],
              "HL": ["0_Left_Limb_0", "0_Left_Limb_1", "0_Left_Limb_2", "0_Left_Limb_3"],
              "HR": ["1_Right_Limb_0", "1_Right_Limb_1", "1_Right_Limb_2", "1_Right_Limb_3"]},
        neck=["Head_1"], spine=["Spine_0", "Spine_1", "Spine_2"], tail={"Tail_0": (0.0, 5.0), "Tail_1": (0.0, 5.0)},
        amp={("F", "knee"): 0.6, ("FL", "top"): 0.85, ("FL", "mid"): 0.88},
        clean=[["Tail_0", "Tail_1", "Tail_2", "Tail_3", "1_Left_Limb_0", "1_Left_Limb_1"]]),   # tail tip held a front hand
    # Elephant: front legs hang from Spine_2 (bone_35 and the misnamed Spine_3 = the two shoulder blades); the left hind
    # chain stops at the ankle, so both hind feet are the ankle bones (per-foot rest heights keep the soles on the ground)
    "singapore_elephant_walk": dict(gait=AMBLE, yaw=0.0, keys=("scap", "top", "mid", "knee", "pas"), hkeys=("top", "mid", "knee"),
        legs={"FL": ["Spine_3", "0_Left_Limb_0", "0_Left_Limb_1", "0_Left_Limb_2", "0_Left_Limb_3"],
              "FR": ["bone_35", "0_Right_Limb_0", "0_Right_Limb_1", "0_Right_Limb_2", "0_Right_Limb_3"],
              "HL": ["1_Left_Limb_0", "1_Left_Limb_1", "1_Left_Limb_2"],
              "HR": ["1_Right_Limb_0", "1_Right_Limb_1", "1_Right_Limb_2"]},
        neck=["Head_0"], spine=[], tail={"bone_7": (4.0, 6.0), "Head_3": (0.0, 4.0), "Head_5": (0.0, 5.0)},
        amp={("H", "top"): 1.40, ("HR", "top"): 1.48}),
    # Koala (Tripo H3.1 from refs/koala_walk_ref.png + retopo 50k + Rig Other): 0_ = front, 1_ = hind, head to -x
    "australia_koala_walk": dict(gait=WALK, yaw=0.0, keys=("scap", "top", "mid", "knee", "pas"), hkeys=("top", "mid", "knee", "pas"),
        legs={"FL": ["0_Left_Limb_0", "0_Left_Limb_1", "0_Left_Limb_2", "0_Left_Limb_3", "0_Left_Limb_4"],
              "FR": ["0_Right_Limb_0", "0_Right_Limb_1", "0_Right_Limb_2", "0_Right_Limb_3", "0_Right_Limb_4"],
              "HL": ["1_Left_Limb_0", "1_Left_Limb_1", "1_Left_Limb_2", "1_Left_Limb_3"],
              "HR": ["1_Right_Limb_0", "1_Right_Limb_1", "1_Right_Limb_2", "1_Right_Limb_3"]},
        neck=["Head_0"], spine=[], tail={},
        # the ref pose is mid-stride (FR reaches far forward): per-leg biases searched so each planted foot stays level
        amp={("F", "top"): 0.7, ("H", "top"): 1.0},
        bias={("FL", "top"): 4.0, ("FL", "mid"): 6.0, ("FR", "top"): 46.0, ("FR", "mid"): -30.0,
              ("HL", "top"): -14.0, ("HL", "mid"): 3.0, ("HR", "top"): 14.0, ("HR", "mid"): 21.0},
        clean=[["0_Left_Limb_3", "bone_39", "bone_40", "bone_41"], ["0_Left_Limb_3", "bone_45", "bone_46", "bone_47"],
               ["0_Left_Limb_3", "bone_48", "bone_49", "bone_50"], ["0_Left_Limb_4", "0_Left_Limb_5", "0_Left_Limb_6"],
               ["0_Right_Limb_3", "bone_55", "bone_56", "bone_57"], ["0_Right_Limb_3", "bone_58", "bone_59", "bone_60"],
               ["0_Right_Limb_3", "bone_61", "bone_62", "bone_63"], ["0_Right_Limb_3", "bone_64", "bone_65", "bone_66"],
               ["0_Right_Limb_4", "0_Right_Limb_5", "0_Right_Limb_6"],
               ["1_Left_Limb_2", "bone_8", "bone_9", "bone_10"], ["1_Left_Limb_2", "bone_11", "bone_12", "bone_13"],
               ["1_Left_Limb_2", "bone_14", "bone_15", "bone_16"], ["1_Left_Limb_3", "1_Left_Limb_4", "1_Left_Limb_5"],
               ["1_Right_Limb_3", "1_Right_Limb_4", "1_Right_Limb_5"], ["bone_25", "bone_26"],
               ["bone_27", "bone_28", "bone_29"], ["bone_31"]]),     # toe branches grabbed other legs' fur
}
MODELS["australia_przewalski_walk"] = MODELS["japan_whitehorse_walk"]
# Tripo auto-rig slips (12/16 tiger: left whiskers 18 % on the left front TOE bone -> they hung down when the leg moved):
# a leg bone may only move vertices near that leg. clean_dist = max distance (model units) from the bone segment.
CLEAN_DIST = 0.16


def leg_segments(model, joint_pos):
    """[(leaf, a, b)] bone segments of every leg chain; joint_pos(leaf) -> rest position (model units)"""
    out = []
    m = MODELS[model]
    for bs in list(m["legs"].values()) + m.get("clean", []):          # + other chains that grabbed far vertices
        for b0, b1 in zip(bs, bs[1:]): out.append((b0, joint_pos(b0), joint_pos(b1)))
        out.append((bs[-1], joint_pos(bs[-1]), joint_pos(bs[-1])))
    return out


def seg_dist(p, a, b):
    ab = [y - x for x, y in zip(a, b)]; ap = [y - x for x, y in zip(a, p)]; L = sum(v * v for v in ab)
    t = 0.0 if L < 1e-12 else max(0.0, min(1.0, sum(u * v for u, v in zip(ab, ap)) / L))
    return sum((x + t * u - y) ** 2 for x, u, y in zip(a, ab, p)) ** 0.5


def clean_weights(a, model):
    """Blender: remove a leg bone's weight from vertices far from that leg (the armature deform renormalises the rest)."""
    from mathutils import Vector
    arm = a.arm; names = {b.name.split(":")[-1]: b.name for b in arm.data.bones}
    jp = lambda leaf: tuple(arm.data.bones[names[leaf]].head_local)
    segs = {names[l]: (A, B) for l, A, B in leg_segments(model, jp)}
    n = 0
    for ob in a.ch.meshes:
        to_arm = arm.matrix_world.inverted() @ ob.matrix_world
        gi = {g.index: g for g in ob.vertex_groups if g.name in segs}
        for v in ob.data.vertices:
            p = None
            for ge in list(v.groups):
                g = gi.get(ge.group)
                if g is None or ge.weight <= 0: continue
                if p is None: p = tuple(to_arm @ v.co)
                A, B = segs[g.name]
                if seg_dist(p, A, B) > CLEAN_DIST: g.remove([v.index]); n += 1
    print("DESK CLEAN %s removed %d far leg weights" % (a.label, n), flush=True)
    if MODELS[model].get("splay"):          # 12/16: one leg per vertex (some fore-paw vertices also held the hind toes:
        legb = {leg: {b.name for b in [arm.data.bones[names[bs[0]]]] + list(arm.data.bones[names[bs[0]]].children_recursive)}
                for leg, bs in MODELS[model]["legs"].items()}            # a splayed hind leg then pulled a spike out of the paw)
        k = 0
        for ob in a.ch.meshes:
            gn = {g.index: g for g in ob.vertex_groups}
            for v in ob.data.vertices:
                w = {leg: sum(ge.weight for ge in v.groups if gn[ge.group].name in bn) for leg, bn in legb.items()}
                top = max(w, key=w.get)
                if w[top] < 0.5: continue
                for ge in list(v.groups):
                    g = gn[ge.group]
                    if any(g.name in bn for leg, bn in legb.items() if leg != top) and ge.weight > 0: g.remove([v.index]); k += 1
        print("DESK CLEAN %s removed %d other-leg weights" % (a.label, k), flush=True); n += k
    return n


# body travel per cycle in model units (a planted foot stays where it is), measured with gait_preview.py
STRIDE = {"kenya_zebra_walk": 1.72, "japan_whitehorse_walk": 1.66, "australia_przewalski_walk": 1.66, "india_tiger_walk": 1.58,
          "japan_lion_walk2": 1.77, "kenya_baboon_walk": 1.98, "singapore_elephant_walk": 0.55, "australia_koala_walk": 0.37}


def at(tab, u, ST):
    """periodic smooth curve through the table (cosine-like between keys; the stance sweep is linear = planted foot)"""
    u %= 1.0; ks = tab + [(tab[0][0] + 1.0, tab[0][1])]
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if a <= u <= b:
            k = (u - a) / (b - a)
            if not (a == 0 and b == ST): k = k * k * (3 - 2 * k)
            return x + (y - x) * k
    return tab[0][1]


def angles(model, c):
    """cycle position c (0..1) -> {bone leaf name: degrees}, body pitch in degrees (+ = forehand up)"""
    m = MODELS[model]; g = m["gait"]; out = {}
    for leg, bones in m["legs"].items():
        front = leg[0] == "F"; T = g["FRONT"] if front else g["HIND"]; u = c - g["OFF"][leg]
        keys = m["keys"] if front else m.get("hkeys", m["keys"])
        amp = m.get("amp", {}); bias = m.get("bias", {})     # bias: degrees added per (leg, key) (rest pose not neutral)
        for b, k in zip(bones, keys): out[b] = at(T[k], u, g["ST"]) * amp.get((leg, k), amp.get((leg[0], k), 1.0)) + bias.get((leg, k), 0.0)
    pa, pp = g["PITCH"]; pitch = pa * math.cos(2 * math.pi * (c - pp))
    flex = 0.0
    if g["SPINE"] and m["spine"]:
        sa, sp = g["SPINE"]; flex = sa * math.cos(2 * math.pi * (c - sp))
        for b in m["spine"]: out[b] = flex
        pitch += 0.5 * flex * len(m["spine"])                       # the body stays level while the back bends
    for b in m["neck"]: out[b] = 3.0 * math.cos(2 * math.pi * (c - 0.30))
    for b, (base, wave) in m["tail"].items(): out[b] = base + wave * math.sin(2 * math.pi * c)
    return out, pitch


def splays(model):
    """{first bone of each leg: degrees the whole leg turns OUTWARD (away from the midline) about the body's forward axis}.
    12/16 teacher: front and hind feet hit each other in the gathered phase. Real runners pass the hind feet BESIDE the
    folded fore legs, so the hind legs are splayed out a little (model key "splay": {"H": deg, "F": deg, "HL": deg ...})."""
    m = MODELS[model]; sp = m.get("splay", {})
    return {bones[0]: sp.get(leg, sp.get(leg[0], 0.0)) for leg, bones in m["legs"].items() if sp.get(leg, sp.get(leg[0], 0.0))}


def airborne(model, c):
    """extra height (0..1) in the flights (no foot in its stance)"""
    g = MODELS[model]["gait"]; ST = g["ST"]; c %= 1.0; best = 0.0
    downs = sorted(g["OFF"].values())
    for a, b in zip(downs, downs[1:] + [downs[0] + 1.0]):
        free0 = max(o + ST for o in downs if o <= a)                 # last lift-off before the next foot-down
        if b - free0 > 0.02:
            for cc in (c, c + 1.0):
                if free0 < cc < b: best = max(best, math.sin(math.pi * (cc - free0) / (b - free0)))
    return best


def foot_downs(model, t0, t1, cycle_s, phase):
    """[(time, leg)] of every foot-down between t0 and t1 (for the footfall sound track)"""
    g = MODELS[model]["gait"]; out = []
    for leg, o in g["OFF"].items():
        k = math.floor(phase - o) - 1
        while True:
            t = t0 + (o + k + 1 - phase) * cycle_s
            if t > t1: break
            if t >= t0: out.append((t, leg))
            k += 1
    return sorted(out)


def apply(a, model, path, t0, t1, cycle_s, start_d=0.0, side=0.0, phase=0.0, hop=0.0035, E=None):
    """a = animals.Animal of <model>. Keys every 2 frames; the lowest foot is put exactly on the ground (except in flights)."""
    import bpy
    from mathutils import Vector, Quaternion, Matrix
    from animal_path import heading_deg
    m = MODELS[model]; arm, root = a.arm, a.root
    ad = arm.animation_data
    for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
    ad.action = None
    for c_ in [c_ for pb in arm.pose.bones for c_ in pb.constraints]: c_.mute = True
    names = {b.name.split(":")[-1]: b.name for b in arm.data.bones}
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
    root.rotation_mode = "XYZ"; root.rotation_euler = (0, 0, 0); bpy.context.view_layer.update()
    Y = Matrix.Rotation(math.radians(m["yaw"]), 3, "Z")
    Mi = arm.matrix_world.to_3x3().inverted() @ root.matrix_world.to_3x3()
    side_a = (Mi @ (Y @ Vector((0, -1, 0)))).normalized()          # + about this axis moves a foot backward
    k = root.matrix_world.to_scale().x; v = STRIDE[model] * k / cycle_s
    feet = [arm.pose.bones[names[b[-1]]] for b in m["legs"].values()]
    fwd_a = (Mi @ (Y @ Vector((-1, 0, 0)))).normalized()            # the way the model looks
    fc = sum((arm.data.bones[names[b[-1]]].head_local for b in m["legs"].values()), Vector()) / len(m["legs"])
    spl = {}                                                         # leaf -> signed degrees about fwd_a (+ moves the foot along side_a)
    for b in m["legs"].values():
        d = splays(model).get(b[0], 0.0)
        if d: spl[b[0]] = d * (1.0 if (arm.data.bones[names[b[-1]]].head_local - fc).dot(side_a) > 0 else -1.0)
    rz0 = root.matrix_world.translation.z
    sole = [(arm.matrix_world @ h.head).z - rz0 for h in feet]                 # rest height of each foot joint above the sole
    floor0 = min(sole); sole = [x - floor0 for x in sole]
    for fr in range(E.f(t0), E.f(t1) + 1, 2):
        t = fr / E.FPS; c = (phase + (t - t0) / cycle_s) % 1.0
        ang, pitch = angles(model, c)
        for leaf, deg in ang.items():
            if leaf not in names: continue
            pb = arm.pose.bones[names[leaf]]
            ax = (arm.data.bones[names[leaf]].matrix_local.to_3x3().inverted() @ side_a).normalized()
            q = Quaternion(ax, math.radians(deg))
            if leaf in spl:
                fa = (arm.data.bones[names[leaf]].matrix_local.to_3x3().inverted() @ fwd_a).normalized()
                q = Quaternion(fa, math.radians(spl[leaf])) @ q
            pb.rotation_quaternion = q; pb.keyframe_insert("rotation_quaternion", frame=fr)
        p, h = path.at(start_d + v * (t - t0)); left = Vector((-h[1], h[0], 0.0))
        x, y = p[0] + left.x * side, p[1] + left.y * side
        z0 = a.ch.base_z + E.ground_z(x, y)
        root.location = (x, y, z0)
        rz = Matrix.Rotation(math.radians(heading_deg(h) - heading_deg((-1.0, 0.0)) - m["yaw"]), 3, "Z")
        rp = Matrix.Rotation(math.radians(pitch), 3, Y @ Vector((0, 1, 0)))
        root.rotation_euler = (rz @ rp).to_euler("XYZ", root.rotation_euler)
        bpy.context.view_layer.update()
        low = min((arm.matrix_world @ q.head).z - o for q, o in zip(feet, sole))
        root.location.z += (z0 + floor0) - low + hop * airborne(model, c)
        root.keyframe_insert("location", frame=fr); root.keyframe_insert("rotation_euler", frame=fr)
    E.constant(root); E.constant(arm)
    return v
