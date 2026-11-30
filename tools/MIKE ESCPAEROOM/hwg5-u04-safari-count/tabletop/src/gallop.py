# Procedural gallop for the Tripo quadruped zebra (Kenya film 11/30). The Walk preset only has a walking gait, played faster it is
# still a walk; a running zebra gallops: hind, hind, fore, fore, then all four feet off the ground (gathered).
# Pure Python gait tables (previewed on the PC with gallop_preview.py), Blender part in apply(). ASCII only.
import math
# degrees about the sideways axis, + = the hoof moves BACKWARD; u = 0 is foot-down, ST is lift-off
ST = 0.28
FRONT = {"top": [(0, -30), (.28, 32), (.5, 8), (.76, -38)], "mid": [(0, 0), (.28, 2), (.5, -34), (.76, -14)],
         "knee": [(0, 0), (.28, 0), (.5, 78), (.74, 38), (.92, 2)], "pas": [(0, -6), (.14, -14), (.28, 12), (.5, 42), (.78, 12)]}
HIND = {"top": [(0, -30), (.28, 28), (.5, 4), (.76, -42)], "mid": [(0, 2), (.28, -4), (.5, 44), (.78, 34)],
        "knee": [(0, -2), (.28, 4), (.5, -58), (.78, -30)], "pas": [(0, -6), (.14, -12), (.28, 10), (.5, 45), (.78, 14)]}
OFF = {"HL": 0.0, "HR": 0.11, "FL": 0.40, "FR": 0.52}              # foot-down times in the cycle (transverse gallop)
LEGS = {"FR": ["1_Right_Limb_0", "1_Right_Limb_1", "1_Right_Limb_2", "1_Right_Limb_3", "1_Right_Limb_4"],
        "FL": ["1_Left_Limb_1", "1_Left_Limb_2", "1_Left_Limb_3", "1_Left_Limb_4", "1_Left_Limb_5"],
        "HR": ["0_Right_Limb_0", "0_Right_Limb_1", "0_Right_Limb_2", "0_Right_Limb_3", "0_Right_Limb_4"],
        "HL": ["0_Left_Limb_0", "0_Left_Limb_1", "0_Left_Limb_2", "0_Left_Limb_3", "0_Left_Limb_4"]}
NECK = ["bone_10", "bone_11", "bone_12", "bone_13"]


def at(tab, u):
    """periodic smooth curve through the table (cosine-like between keys)"""
    u %= 1.0; ks = tab + [(tab[0][0] + 1.0, tab[0][1])]
    for (a, x), (b, y) in zip(ks, ks[1:]):
        if a <= u <= b:
            k = (u - a) / (b - a)
            if not (a == 0 and b == ST): k = k * k * (3 - 2 * k)      # stance sweeps at constant speed (planted hoof)
            return x + (y - x) * k
    return tab[0][1]


def angles(c):
    """cycle position c (0..1) -> {bone leaf name: degrees}, body pitch in degrees (+ = forehand up)"""
    out = {}
    for leg, bones in LEGS.items():
        T = FRONT if leg[0] == "F" else HIND; u = c - OFF[leg]
        for b, k in zip(bones, ("top", "mid", "knee", "pas")): out[b] = at(T[k], u)
    pitch = 4.0 * math.cos(2 * math.pi * (c - 0.20))
    for b in NECK: out[b] = 3.0 * math.cos(2 * math.pi * (c - 0.30))
    out["Tail_0"] = 38.0 + 8 * math.sin(2 * math.pi * c); out["bone_43"] = 14.0
    return out, pitch


def airborne(c):
    """extra height (0..1) while no foot is in its stance (after the second front foot has left the ground)"""
    a, b = OFF["FR"] + ST, 1.0
    c %= 1.0
    return math.sin(math.pi * (c - a) / (b - a)) if a < c < b else 0.0


STRIDE = 1.72        # body travel per cycle in model units, measured by gallop_preview.py (a planted hoof stays where it is)


def apply(a, path, t0, t1, cycle_s, start_d=0.0, side=0.0, phase=0.0, hop=0.0035, E=None):
    """a = animals.Animal. Keys every 2 frames; the lowest hoof is put exactly on the ground (except in the airborne part)."""
    import bpy
    from mathutils import Vector, Quaternion
    from animal_path import heading_deg
    arm, root = a.arm, a.root
    ad = arm.animation_data
    for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
    ad.action = None
    names = {b.name.split(":")[-1]: b.name for b in arm.data.bones}
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
    root.rotation_euler = (0, 0, 0); bpy.context.view_layer.update()
    Mi = arm.matrix_world.to_3x3().inverted() @ root.matrix_world.to_3x3()
    side_a = (Mi @ Vector((0, -1, 0))).normalized()                  # model faces -x, up z: + about -y moves a hoof backward (+x)
    k = root.matrix_world.to_scale().x; v = STRIDE * k / cycle_s
    hoofs = [arm.pose.bones[names[b[-1]]] for b in LEGS.values()]
    floor0 = min((arm.matrix_world @ h.head).z for h in hoofs) - root.matrix_world.translation.z   # rest hoof height under the root
    for fr in range(E.f(t0), E.f(t1) + 1, 2):
        t = fr / E.FPS; c = (phase + (t - t0) / cycle_s) % 1.0
        ang, pitch = angles(c)
        for leaf, deg in ang.items():
            pb = arm.pose.bones[names[leaf]]
            ax = (arm.data.bones[names[leaf]].matrix_local.to_3x3().inverted() @ side_a).normalized()
            pb.rotation_quaternion = Quaternion(ax, math.radians(deg)); pb.keyframe_insert("rotation_quaternion", frame=fr)
        p, h = path.at(start_d + v * (t - t0)); left = Vector((-h[1], h[0], 0.0))
        x, y = p[0] + left.x * side, p[1] + left.y * side
        z0 = a.ch.base_z + E.ground_z(x, y)
        root.location = (x, y, z0); root.rotation_euler = (0, math.radians(pitch), math.radians(heading_deg(h) - heading_deg((-1.0, 0.0))))
        bpy.context.view_layer.update()
        low = min((arm.matrix_world @ q.head).z for q in hoofs)
        root.location.z += (z0 + floor0) - low + hop * airborne(c)
        root.keyframe_insert("location", frame=fr); root.keyframe_insert("rotation_euler", frame=fr)
    E.constant(root); E.constant(arm)
    return v
