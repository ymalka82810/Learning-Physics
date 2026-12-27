"""המטע הכיתתי כאי במבט איזומטרי: ים ואדמה עם חלקות ריקות, תוספת לכל יעד, וצמחים קטנים
שמופיעים בין היעדים.

הרצה: python3 art/render_grove.py  (עם bpy מ־pip), או blender -b -P art/render_grove.py
חלק בלבד: ... -- base 3 small
כל תמונה נחתכת לגבולות שלה, והמיקומים נכתבים ל־content/grove-map.json (src/game/GrovePicture.tsx).
"""
import hashlib
import json
import math
import random
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from people import apple  # noqa: E402
from shapes import box, cone, lathe, material, plate, rod, sphere, torus, tube  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "grove"
MAP = ROOT / "content" / "grove-map.json"

# התמונה: רוחב וגובה ביחידות עולם כפי שרואים אותן, ופיקסלים ליחידה
VIEW_W, VIEW_H, PPU = 16.5, 23.5, 112  # כולל מים מסביב, כדי שהחוף והרציף לא ייחתכו
WIDTH, HEIGHT = int(VIEW_W * PPU), int(VIEW_H * PPU)
ELEVATION = math.radians(38)
S, C, H = math.sin(ELEVATION), math.cos(ELEVATION), math.sqrt(0.5)

WOOD, DARK = ("#7a4a22", 0, 0.6), ("#4a2c14", 0, 0.6)
LEAF, LIGHT_LEAF = ("#2f8f3a", 0, 0.55), ("#6cbd45", 0, 0.5)
RED, GOLD = ("#d5331c", 0.15, 0.25), ("#ffc83a", 0.9, 0.18)
WHITE, STONE = ("#f4efe2", 0, 0.6), ("#9aa4ad", 0.1, 0.6)
GRASS, SAND, SOIL = ("#8cc63f", 0, 0.95), ("#efd595", 0, 0.95), ("#a8743f", 0, 0.95)
SEA, SHALLOW, FOAM = ("#2f9fd0", 0, 0.35), ("#63c6e0", 0, 0.35), ("#eafaff", 0, 0.6)


def ground(u, v, z=0.0):
    """נקודה על הקרקע לפי המקום שלה בתמונה: u ימינה, v למעלה (ביחידות, מהמרכז)."""
    return (H * (u + v / S), H * (v / S - u), z)


# החלקות, מהראשונה (למטה) עד האחרונה (למעלה), בזיגזג
PLOTS = [((-2.9 if i % 2 == 0 else 2.9), -7.7 + 1.34 * i) for i in range(12)]
COAST = [
    (-1.0, -9.6), (2.6, -9.3), (5.4, -8.6), (6.2, -6.4), (5.6, -4.4), (6.3, -2.0), (6.0, 0.6),
    (6.4, 2.8), (5.5, 5.0), (6.1, 7.4), (4.6, 9.2), (1.6, 9.7), (-1.4, 9.4), (-4.4, 9.6),
    (-6.1, 7.8), (-5.6, 5.4), (-6.4, 3.2), (-5.9, 0.6), (-6.3, -2.2), (-5.5, -4.6), (-6.2, -7.0),
    (-4.4, -9.2),
]
# בריכות ותעלות במקומות שבין החלקות: (u, v, אורך לאורך x, אורך לאורך y)
PONDS = [(-4.5, -3.68, 1.3, 1.1), (4.6, -5.02, 1.1, 1.3), (4.6, 0.34, 1.4, 1.0), (-4.5, 1.68, 1.1, 1.4),
         (4.5, 5.7, 1.2, 1.2), (-3.2, 8.25, 1.8, 1.1)]


def smooth(points, steps=6):
    """קו סגור רך שעובר בנקודות (Catmull-Rom)."""
    out, n = [], len(points)
    for i in range(n):
        p = [Vector(points[(i + k - 1) % n]) for k in range(4)]
        for s in range(steps):
            t = s / steps
            out.append(0.5 * (2 * p[1] + (p[2] - p[0]) * t + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * t * t
                              + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * t ** 3))
    return out


def slab(points, z0, z1, look, bevel=0.0):
    """משטח בגובה z0 עד z1 לפי נקודות (x, y)."""
    n = len(points)
    verts = [(x, y, z0) for x, y in points] + [(x, y, z1) for x, y in points]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    faces += [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    mesh = bpy.data.meshes.new("slab")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("slab", mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material(*look))
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 3
    return obj


def coast(grow, z0, z1, look):
    points = [ground(u * (1 + grow / 6.2), v * (1 + grow / 9.8))[:2] for u, v in (p[:2] for p in smooth(COAST))]
    # הסדר בתמונה נגד כיוון השעון, וגם בעולם
    return slab(points, z0, z1, look)


def square(cx, cy, w, d, z0, z1, look, bevel=0.0, round_=0.3):
    """מלבן מעוגל שצלעותיו על צירי העולם (באלכסון בתמונה)."""
    points = []
    for sx, sy, start in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for k in range(5):
            a = math.radians(start + k * 22.5)
            points.append((cx + sx * (w / 2 - round_) + round_ * math.cos(a), cy + sy * (d / 2 - round_) + round_ * math.sin(a)))
    return slab(points, z0, z1, look, bevel)


def tree(x, y, size, apples=9, blossom=False):
    cone((x, y, 0.55 * size), 0.16 * size, 0.1 * size, 1.1 * size, WOOD)
    crown = ((0, 0, 1.45, 0.62), (-0.45, 0, 1.2, 0.45), (0.45, 0, 1.2, 0.45), (0, -0.3, 1.15, 0.45), (0, 0.2, 1.8, 0.4))
    for i, (dx, dy, z, r) in enumerate(crown):
        sphere((x + dx * size, y + dy * size, z * size), r * size, LEAF if i % 2 else LIGHT_LEAF)
    hang(x, y, size, apples, 0.1 if blossom else 0.155, RED)
    if blossom:
        hang(x, y, size, 24, 0.07, ("#ffd5e5", 0, 0.5, 0.25), 5, flower=True)


# לאן פונה המצלמה: משם התפוחים צריכים להיראות
TOWARD = Vector((-H * C, -H * C, S))


def bloom(center, radius, look, side, up):
    """פרח של חמישה עלי כותרת במישור של side ו־up, עם מרכז צהוב."""
    face = side.cross(up).normalized()
    if face.dot(TOWARD) < 0:
        face = -face
    for k in range(5):
        a = 2 * math.pi * k / 5 + 0.3
        way = side * math.cos(a) + up * math.sin(a)
        petal = sphere(center + way * radius * 0.72, radius * 0.62, look)
        petal.rotation_mode = "QUATERNION"
        petal.rotation_quaternion = face.to_track_quat("Z", "Y")
        petal.scale = (1, 1, 0.4)
    sphere(center + face * radius * 0.25, radius * 0.4, ("#ffc21f", 0, 0.5, 0.3))


def hang(x, y, size, count, radius, look, shift=0, flower=False):
    """פירות (או פרחים) מפוזרים על הצד של הצמרת שפונה למצלמה, בולטים מהעלים."""
    crown = [(Vector((dx, dy, z)) * size + Vector((x, y, 0)), r * size)
             for dx, dy, z, r in ((0, 0, 1.45, 0.62), (-0.45, 0, 1.2, 0.45), (0.45, 0, 1.2, 0.45), (0, -0.3, 1.15, 0.45), (0, 0.2, 1.8, 0.4))]
    middle = Vector((x, y, 1.42 * size))
    side = TOWARD.cross(Vector((0, 0, 1))).normalized()
    up = side.cross(TOWARD).normalized()
    for i in range(count):
        # ספירלה על עיגול שרואים מהמצלמה, וכל פרי נדחף החוצה עד פני הצמרת
        a, rho = (i + shift) * 2.4, 0.78 * size * math.sqrt((i + 0.6) / count)
        start = middle + side * (rho * math.cos(a)) + up * (rho * math.sin(a) * 0.85)
        depth = 0.0
        for center, r in crown:
            off = start - center
            along = off.dot(TOWARD)
            inside = along * along - (off.length_squared - r * r)
            if inside > 0:
                depth = max(depth, -along + math.sqrt(inside))
        if depth:
            at = start + TOWARD * (depth + radius * size * 0.35)
            if flower:
                bloom(at, radius * size * 1.25, look, side, up)
            else:
                sphere(at, radius * size, look)


def pine(x=0.0, y=0.0, size=1.0):
    cone((x, y, 0.15 * size), 0.1 * size, 0.08 * size, 0.3 * size, WOOD)
    for i, (z, r) in enumerate(((0.55, 0.5), (0.95, 0.38), (1.3, 0.26))):
        cone((x, y, z * size), r * size, 0.0, 0.62 * size, ("#2c8446" if i % 2 else "#37964c", 0, 0.7))


def round_tree():
    tree(0, 0, 0.62, 7)


def fruit_tree():
    tree(0, 0, 0.7, 11)


def bush():
    for dx, dy, r in ((0, 0, 0.26), (0.26, 0.05, 0.19), (-0.24, 0.08, 0.18)):
        sphere((dx, dy, r * 0.8), r, LEAF if dx else LIGHT_LEAF)


def flowers(color):
    rnd = random.Random(color)
    sphere((0, 0, 0.02), 0.38, ("#5ea632", 0, 0.9), (1, 1, 0.18))
    look = (color, 0, 0.6, 0.15)
    flat_x, flat_y = Vector((H, -H, 0)), Vector((H, H, 0.35)).normalized()
    for i in range(7):
        a, r = i * 2.4, 0.3 * math.sqrt((i + 0.4) / 7)
        x, y, z = r * math.cos(a), r * math.sin(a), rnd.uniform(0.17, 0.27)
        rod((x, y, 0.02), (x, y, z), 0.016, ("#3f8f2f", 0, 0.7))
        leaf = sphere((x + 0.05, y - 0.03, 0.09), 0.06, LIGHT_LEAF)
        leaf.scale = (1.3, 0.6, 0.35)
        bloom(Vector((x, y, z)), 0.085, look, flat_x, flat_y)


SMALL = {
    "tree": round_tree, "apples": fruit_tree, "young": lambda: tree(0, 0, 0.5, 5), "bush": bush,
    "red": lambda: flowers("#e4463a"), "white": lambda: flowers("#fdf7ff"), "violet": lambda: flowers("#9a6ae0"),
}
# בין שני יעדים מופיעים PER_GOAL צמחים, קודם ליד החלקה הבאה
PER_GOAL = 8


PINES = ((-4.8, -6.36), (-4.9, -1.0), (4.8, -2.34), (4.9, 3.02), (-4.7, 4.36), (1.1, 8.85), (-0.9, 8.95), (3.5, -8.55))
TALL = ("tree", "apples", "young")
GAP, GAP_TREES = 0.62, 1.0


def spots():
    """מקומות לצמחים הקטנים: על הדשא, לא על חלקה, בריכה או שביל, ולא אחד על השני."""
    rnd, taken, out = random.Random(3), [], []

    def free(u, v, kind):
        x, y, _ = ground(u, v)
        if abs(u) > 4.9 or v < -8.9 or v > 8.9:
            return False
        for pu, pv in PLOTS:
            px, py, _z = ground(pu, pv)
            if max(abs(x - px), abs(y - py)) < 1.55:
                return False
            if abs(u - pu) < 1.7 and 0 < pv - v < 1.75:  # לא לפני הבניין, כדי לא להסתיר אותו
                return False
        for pu, pv, w, d in PONDS:
            px, py, _z = ground(pu, pv)
            if abs(x - px) < w / 2 + 0.35 and abs(y - py) < d / 2 + 0.35:
                return False
        stops = [(0.0, -9.5)] + PLOTS
        for (u0, v0), (u1, v1) in zip(stops, stops[1:]):
            for k in range(11):
                t = k / 10
                if math.hypot(u - u0 - (u1 - u0) * t, (v - v0 - (v1 - v0) * t - math.sin(t * math.pi) * 0.45) / S) < 0.45:
                    return False
        for a, b in PINES:
            px, py, _z = ground(a, b)
            if math.hypot(x - px - 0.25, y - py + 0.1) < 0.85:
                return False
        # שני עצים צריכים יותר מקום זה מזה, כדי שהצמרות לא ייכנסו זו בזו
        tall = kind in TALL
        return all(math.hypot(u - a, (v - b) / S) > (GAP_TREES if tall and other in TALL else GAP) for a, b, other in taken)

    for i, (pu, pv) in enumerate(PLOTS):
        for k in range(PER_GOAL):
            kind = ["red", "tree", "white", "bush", "apples", "violet", "young", "tree"][(k + i * 3) % 8]
            for tries in range(6000):
                reach = 3.0 + tries / 500
                u, v = pu + rnd.uniform(-reach, reach), pv + rnd.uniform(-reach, reach) * 0.6
                if free(u, v, kind):
                    taken.append((u, v, kind))
                    out.append((kind, u, v))
                    break
            else:
                raise RuntimeError(f"no room for a plant near plot {i + 1}")
    return out


def inside(x, y, points):
    """האם הנקודה (x, y) בתוך המצולע."""
    hit = False
    for (x0, y0), (x1, y1) in zip(points, points[1:] + points[:1]):
        if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
            hit = not hit
    return hit


def rock(at, radius, look, rnd):
    """סלע עם פאות שטוחות ופינות לא אחידות."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=radius, location=at)
    obj = bpy.context.object
    for vertex in obj.data.vertices:
        vertex.co *= rnd.uniform(0.7, 1.25)
        vertex.co.z *= 0.8
    obj.data.materials.append(material(*look))


def boat(x, y):
    """סירת מפרש שעוגנת לאורך הרציף: גוף עם חרטום מחודד וירכתיים ישרות, ופנים פתוחים."""
    water = -0.7
    # מחצית מהמתאר (רוחב, אורך) מהירכתיים אל החרטום
    half = [(0.3, -0.85), (0.42, -0.35), (0.42, 0.2), (0.28, 0.65), (0.0, 1.05)]
    outline = half + [(-w, l) for w, l in reversed(half[:-1])]
    n = len(outline)

    def ring(width, length, z):
        return [(x + w * width, y + l * length, z) for w, l in outline]

    verts = ring(0.65, 0.82, water - 0.05) + ring(1.0, 1.0, water + 0.36) + ring(0.8, 0.86, water + 0.36) + ring(0.66, 0.76, water + 0.14)
    faces = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(3) for i in range(n)]
    faces.append(tuple(range(3 * n, 4 * n)))
    mesh = bpy.data.meshes.new("boat")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for look in (("#d5331c", 0.05, 0.45), ("#f4efe2", 0, 0.5), ("#a8743f", 0, 0.8)):
        mesh.materials.append(material(*look))
    for i, face in enumerate(mesh.polygons):
        face.material_index = 0 if i < n else 1 if i < 2 * n else 2
    obj = bpy.data.objects.new("boat", mesh)
    bpy.context.collection.objects.link(obj)
    box((x, y - 0.3, water + 0.27), (0.56, 0.16, 0.06), DARK, 0.02)  # ספסל
    rod((x, y + 0.15, water + 0.14), (x, y + 0.15, water + 1.75), 0.04, WOOD)
    # המפרש לאורך הסירה, כדי שיראו את הרוחב שלו
    sail = bpy.data.meshes.new("sail")
    sail.from_pydata([(x, y + 0.1, water + 1.7), (x, y + 0.1, water + 0.55), (x, y - 0.75, water + 0.55)], [], [(0, 1, 2)])
    sail.materials.append(material(*WHITE))
    sheet = bpy.data.objects.new("sail", sail)
    bpy.context.collection.objects.link(sheet)
    solid = sheet.modifiers.new("solid", "SOLIDIFY")
    solid.thickness, solid.offset = 0.04, 0
    plate([(x, water + 1.75), (x + 0.3, water + 1.66), (x, water + 1.57)], 0.02, RED, y + 0.15, 0)  # דגלון


def pond(x, y, w, d, rnd):
    """בריכה עגולה ולא סדירה, עם שפת חול, עלי נופר ופרח."""
    wobble = [rnd.uniform(0.86, 1.14) for _ in range(8)]
    points = [(math.cos(i * math.pi / 4) * w * 0.55 * wobble[i], math.sin(i * math.pi / 4) * d * 0.55 * wobble[i]) for i in range(8)]

    def shape(grow, z, look, dx=0.0, dy=0.0):
        slab([(x + dx + p.x * grow, y + dy + p.y * grow) for p in smooth(points, 5)], -0.2, z, look, 0.008)

    shape(1.3, 0.025, SAND)
    shape(1.0, 0.04, SEA)
    shape(0.55, 0.043, SHALLOW, -0.08, -0.08)
    for k, (px, py) in enumerate(((-0.24, 0.12), (0.2, -0.2), (0.27, 0.18))):
        sphere((x + px * w, y + py * d, 0.048), 0.13 - 0.02 * k, LEAF, (1, 1, 0.1))
    for k in range(6):
        a = k * math.pi / 3
        sphere((x - 0.24 * w + 0.045 * math.cos(a), y + 0.12 * d + 0.045 * math.sin(a), 0.08), 0.035, ("#ff9fc4", 0, 0.5, 0.2))
    sphere((x - 0.24 * w, y + 0.12 * d, 0.1), 0.028, GOLD)


def base():
    slab([(-60, -60), (60, -60), (60, 60), (-60, 60)], -1.2, -0.7, SEA)
    coast(0.85, -1.0, -0.66, SHALLOW)
    coast(0.42, -1.0, -0.6, FOAM)
    coast(0.3, -1.0, -0.57, SHALLOW)
    coast(0.0, -0.9, -0.14, SAND)
    coast(-0.42, -0.5, 0.0, GRASS)
    rnd = random.Random(7)
    for _ in range(900):  # גוונים בדשא
        u, v = rnd.uniform(-5.2, 5.2), rnd.uniform(-8.6, 8.4)
        x, y, _z = ground(u, v)
        cone((x, y, 0.03), 0.05, 0.0, 0.12, ("#79b535", 0, 0.9), bevel=0)
    rnd_pond = random.Random(5)
    for u, v, w, d in PONDS:
        x, y, _ = ground(u, v)
        pond(x, y, w, d, rnd_pond)
    # שביל אבנים מחלקה לחלקה. על הדשא האבן מונחת עליו, על החול היא נמוכה יותר כדי שלא תרחף
    grass = [ground(u * (1 - 0.42 / 6.2), v * (1 - 0.42 / 9.8))[:2] for u, v in (p[:2] for p in smooth(COAST))]
    stops = [(0.0, -9.5)] + PLOTS
    for (u0, v0), (u1, v1) in zip(stops, stops[1:]):
        steps = int(math.hypot(u1 - u0, (v1 - v0) / S) / 0.42)
        for k in range(steps):
            t = (k + 0.5) / steps
            bend = math.sin(t * math.pi) * 0.45
            x, y, _ = ground(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t + bend)
            x, y = x + rnd.uniform(-0.04, 0.04), y + rnd.uniform(-0.04, 0.04)
            sphere((x, y, 0.02 if inside(x, y, grass) else -0.13), rnd.uniform(0.15, 0.21), ("#d9d6c8", 0, 0.8), (1, 1, 0.3))
    # החלקות הריקות: אדמה תחוחה עם אבני שפה
    for u, v in PLOTS:
        x, y, _ = ground(u, v)
        square(x, y, 2.5, 2.5, -0.1, 0.07, ("#e6dfc9", 0, 0.8), 0.03, 0.45)
        square(x, y, 2.14, 2.14, -0.1, 0.1, SOIL, 0.02, 0.35)
        for k in range(4):
            off = -0.72 + 0.48 * k
            rod((x - 0.8, y + off, 0.1), (x + 0.8, y + off, 0.1), 0.07, ("#8f5f30", 0, 0.95))
    # רציף בתחתית, גבוה מהחול כדי שלא ישקע בו, וסירה במים לידו
    x, y, _ = ground(2.0, -9.45)
    for k in range(6):
        box((x, y - 0.34 * k, -0.01), (1.0, 0.3, 0.12), WOOD)
        if k % 2:
            for side in (-0.55, 0.55):
                cone((x + side, y - 0.34 * k, -0.33), 0.09, 0.08, 0.9, DARK)
    boat(x - 1.35, y - 1.5)
    stones = random.Random(11)
    for u, v in ((-6.5, -9.0), (6.4, 8.9), (-6.4, 9.7), (6.5, -3.4), (-6.6, 1.6)):  # סלעים בים
        x, y, _ = ground(u, v)
        for dx, dy, r in ((0, 0, 0.46), (0.52, -0.18, 0.29), (-0.42, -0.25, 0.22)):
            sphere((x + dx, y + dy, -0.71), r * 1.35, FOAM, (1, 1, 0.04))  # קצף סביב הסלע
            rock((x + dx, y + dy, -0.7 + r * 0.35), r, ("#7d7a72" if r > 0.3 else "#94897a", 0, 0.9), stones)
    for u, v in PINES:
        x, y, _ = ground(u, v)
        pine(x, y, 0.75)
        pine(x + 0.5, y - 0.2, 0.55)


def sprout():
    sphere((0, -2.6, 0.02), 0.45, ("#8a5a2e", 0, 0.9), (1, 1, 0.3))
    tube([(0, -2.6, 0.05), (0.03, -2.6, 0.4), (-0.02, -2.6, 0.7)], 0.05, ("#3f9b3a", 0, 0.5))
    for side in (-1, 1):
        sphere((side * 0.22, -2.6, 0.72), 0.24, LIGHT_LEAF, (1.2, 0.5, 0.45))


def fence():
    """גדר לבנה מסביב לחלקה עם שער מקדימה, שביל ושני ערוגות."""
    r = 0.9
    sides = [((-r, -r), (-0.3, -r)), ((0.3, -r), (r, -r)), ((r, -r), (r, r)), ((r, r), (-r, r)), ((-r, r), (-r, -r))]
    for (x0, y0), (x1, y1) in sides:
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / 0.3))
        for i in range(n + 1):
            box((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 0.22), (0.1, 0.1, 0.46), WHITE, 0.03)
        for z in (0.17, 0.34):
            rod((x0, y0, z), (x1, y1, z), 0.035, WHITE)
    for i in range(5):
        sphere((0.05 * math.sin(i * 2), -0.8 + i * 0.36, 0.02), 0.19, STONE, (1.2, 0.85, 0.2))
    for x, color in ((-0.52, "#e4463a"), (0.52, "#9a6ae0")):
        flat_x, flat_y = Vector((H, -H, 0)), Vector((H, H, 0.35)).normalized()
        for k in range(6):
            at = Vector((x - 0.07 + 0.14 * (k % 2), -0.5 + 0.2 * k, 0.19 + 0.04 * (k % 3)))
            rod((at.x, at.y, 0.0), at, 0.018, ("#3f8f2f", 0, 0.7))
            sphere((at.x + 0.05, at.y - 0.03, 0.07), 0.07, LIGHT_LEAF, (1.3, 0.6, 0.35))
            bloom(at, 0.1, (color, 0, 0.6, 0.15), flat_x, flat_y)


def blossom_tree():
    tree(0, 0.1, 1.55, 14, True)


def bench():
    x, y = -2.5, -1.3
    box((x, y, 0.42), (1.6, 0.5, 0.1), WOOD)
    box((x, y + 0.28, 0.78), (1.6, 0.1, 0.34), WOOD)
    for dx in (-0.68, 0.68):
        box((x + dx, y, 0.2), (0.1, 0.45, 0.4), DARK)
    sitting_newton(x - 0.15, y)


def sitting_newton(x, y):
    """ניוטון יושב על הספסל: רגליים מקופלות, ידיים ותפוח."""
    coat, skin, wig = ("#2456b8", 0, 0.5), ("#f2c79a", 0, 0.6), ("#e4e8ee", 0, 0.75)
    pants, shoe = ("#3a3f55", 0, 0.7), ("#2a1a10", 0, 0.45)
    cone((x, y + 0.05, 0.83), 0.3, 0.19, 0.66, coat, bevel=0.08)
    sphere((x, y + 0.05, 1.14), 0.21, coat, (1.2, 0.9, 0.7))
    for side in (-1, 1):
        knee = (x + side * 0.17, y - 0.42, 0.52)
        rod((x + side * 0.14, y, 0.55), knee, 0.095, pants)
        sphere(knee, 0.1, pants)
        rod(knee, (x + side * 0.18, y - 0.46, 0.1), 0.075, wig)
        sphere((x + side * 0.18, y - 0.54, 0.09), 0.11, shoe, (1, 1.4, 0.65))
        shoulder, hand = (x + side * 0.24, y, 1.12), (x + side * 0.12, y - 0.34, 0.8)
        rod(shoulder, hand, 0.075, coat)
        sphere(shoulder, 0.09, coat)
        sphere(hand, 0.08, skin)
    head = Vector((x, y, 1.46))
    sphere(head, 0.29, skin)
    sphere(head + Vector((0, 0.07, 0.08)), 0.3, wig)
    for side in (-1, 1):
        for dy, dz, r in ((-0.02, -0.06, 0.13), (0.02, -0.21, 0.11)):
            sphere(head + Vector((side * 0.27, dy, dz)), r, wig)
        sphere(head + Vector((side * 0.1, -0.268, 0.02)), 0.033, shoe)
        sphere(head + Vector((side * 0.17, -0.232, -0.07)), 0.042, ("#e8867a", 0, 0.7), (1, 0.45, 0.7))
    sphere(head + Vector((0, -0.29, -0.04)), 0.045, ("#e5a57c", 0, 0.6))
    tube([head + Vector((a, -0.265 + 0.5 * a * a, -0.13 + 2.2 * a * a)) for a in np.linspace(-0.08, 0.08, 9)], 0.012, shoe)
    apple((x, y - 0.42, 0.9), 0.14)


def cart():
    x, y = 2.3, -1.5
    box((x, y, 0.55), (1.3, 0.7, 0.4), WOOD)
    for i in range(12):
        sphere((x - 0.5 + 0.2 * (i % 6), y - 0.15 + 0.3 * (i // 6), 0.82 + 0.09 * (i % 2)), 0.15, RED)
    for dx in (-0.4, 0.4):
        torus((x + dx, y - 0.42, 0.3), 0.26, 0.07, DARK, (math.pi / 2, 0, 0))
        sphere((x + dx, y - 0.42, 0.3), 0.07, GOLD)
    rod((x + 0.65, y, 0.5), (x + 1.25, y, 0.35), 0.05, DARK)


def podium():
    x, y = -3.3, 0.4
    cone((x, y, 0.25), 0.6, 0.5, 0.5, WHITE)
    cone((x, y, 0.6), 0.2, 0.3, 0.2, GOLD)
    lathe([(0.1, 0.7), (0.12, 0.95), (0.4, 1.15), (0.55, 1.55), (0.48, 1.55), (0.3, 1.2), (0, 1.1)], GOLD, (x, y, 0))
    for side in (-1, 1):
        tube([(x + side * (0.5 + 0.28 * math.sin(a)), y, 1.3 + 0.22 * math.cos(a)) for a in np.linspace(0.1, math.pi - 0.1, 16)], 0.05, GOLD)
    apple((x, y, 1.78), 0.2)


def windmill():
    x, y = 3.3, 0.7
    cone((x, y, 1.1), 0.65, 0.42, 2.2, WHITE)
    cone((x, y, 2.45), 0.55, 0.0, 0.6, ("#c4321a", 0.1, 0.4))
    box((x, y - 0.6, 0.35), (0.34, 0.08, 0.7), DARK)
    hub = Vector((x, y - 0.68, 2.0))
    sphere(hub, 0.12, DARK)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        way, side = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
        rod(hub, hub + way * 1.35, 0.035, DARK)
        corners = [hub + way * 0.3, hub + way * 1.33, hub + way * 1.33 + side * 0.34, hub + way * 0.3 + side * 0.34]
        plate([(c.x, c.z) for c in corners], 0.03, ("#f7e7b4", 0, 0.7), y - 0.7, 0.005)


def orchard():
    for x, y, size in ((-0.5, 0.45, 0.6), (0.5, 0.5, 0.55), (-0.45, -0.45, 0.55), (0.5, -0.4, 0.62)):
        tree(x, y, size, 9)


def lab():
    x, y = -3.1, 2.1
    box((x, y, 0.6), (1.4, 1.1, 1.2), WHITE, 0.05)
    plate([(x - 0.85, 1.18), (x + 0.85, 1.18), (x, 1.85)], 1.25, ("#0b6cb0", 0.1, 0.4), y)
    box((x - 0.3, y - 0.57, 0.38), (0.34, 0.05, 0.75), DARK)
    box((x + 0.32, y - 0.57, 0.7), (0.38, 0.05, 0.36), ("#ffd86b", 0, 0.3, 1.2))
    rod((x + 0.3, y, 1.6), (x + 0.3, y, 2.1), 0.12, STONE)
    smoke = ("#eef2f7", 0, 0.95, 0.08)
    for cx, cz, r in ((0.34, 2.22, 0.1), (0.47, 2.44, 0.15), (0.7, 2.68, 0.19)):
        for dx, dz, k in ((0, 0, 1), (-0.8, -0.15, 0.62), (0.75, 0.05, 0.68), (0.1, 0.72, 0.6)):
            sphere((x + cx + dx * r, y, cz + dz * r), r * k, smoke)


def airship():
    """צפלין קשור לתורן עגינה, עם סנפירים, תא נוסעים ומדחף."""
    z, middle = 2.15, 0.12
    body, red = ("#e86a2e", 0.25, 0.32), ("#c4321a", 0.2, 0.32)
    length, fat = 1.05, 0.46

    def girth(t):
        """רדיוס הגוף במקום t, מ־1- בזנב עד 1 בחרטום."""
        return fat * math.sqrt(max(0.0, 1 - t * t)) * (1 - 0.12 * max(0.0, -t))

    hull = lathe([(float(girth(t)), float(t) * length) for t in np.linspace(-1, 1, 33)], body, (middle, 0, z))
    hull.rotation_euler = (0, math.pi / 2, 0)
    for t in (-0.45, 0.0, 0.45):
        torus((middle + t * length, 0, z), girth(t), 0.02, GOLD, (0, math.pi / 2, 0))
    tail = middle - length
    for dy, dz in ((0, 1), (0, -1), (-1, 0), (1, 0)):
        verts = [(tail + 0.5, dy * 0.2, z + dz * 0.2), (tail + 0.2, dy * 0.56, z + dz * 0.56),
                 (tail - 0.04, dy * 0.56, z + dz * 0.56), (tail + 0.02, dy * 0.06, z + dz * 0.06)]
        mesh = bpy.data.meshes.new("fin")
        mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
        mesh.materials.append(material(*red))
        fin = bpy.data.objects.new("fin", mesh)
        bpy.context.collection.objects.link(fin)
        solid = fin.modifiers.new("solid", "SOLIDIFY")
        solid.thickness, solid.offset = 0.035, 0
    box((middle + 0.05, 0, z - 0.62), (0.72, 0.32, 0.22), WOOD, 0.09)
    for dx in (-0.16, 0.05, 0.26):
        box((middle + 0.05 + dx, -0.163, z - 0.6), (0.11, 0.015, 0.09), ("#ffe58a", 0, 0.3, 0.9), 0.01)
    for dx in (-0.22, 0.22):
        rod((middle + 0.05 + dx, 0, z - 0.55), (middle + 0.05 + dx, 0, z - 0.3), 0.02, DARK)
    back = middle + 0.05 - 0.45
    rod((back, 0, z - 0.62), (back + 0.1, 0, z - 0.62), 0.03, DARK)
    for dz in (-0.12, 0.12):
        sphere((back - 0.01, 0, z - 0.62 + dz), 0.1, ("#cfd6de", 0.6, 0.3), (0.12, 0.45, 1.2))
    sphere((back - 0.02, 0, z - 0.62), 0.045, GOLD)
    # התורן לפני החרטום, וחבל קצר אליו
    mast = 1.3
    for dx, dy in ((-0.2, -0.2), (-0.2, 0.2), (0.2, 0.0)):
        rod((mast + dx, dy, 0.02), (mast, 0, z - 0.05), 0.035, STONE)
    for h in (0.55, 1.15):
        torus((mast, 0, h), 0.2 * (1 - h / z), 0.02, DARK)
    sphere((mast, 0, z), 0.08, GOLD)
    rod((middle + length - 0.02, 0, z), (mast, 0, z), 0.018, DARK)


def observatory():
    x, y = 0.55, 3.7
    cone((x, y, 0.65), 0.8, 0.75, 1.3, WHITE)
    torus((x, y, 1.3), 0.77, 0.07, GOLD)
    sphere((x, y, 1.3), 0.73, ("#1f3f86", 0.4, 0.25))
    # חריץ בכיפה, ומתוכו הטלסקופ
    way = Vector((0.72, -0.34, 0.6)).normalized()
    flat = Vector((way.x, way.y, 0)).normalized()
    across = Vector((-flat.y, flat.x, 0))
    middle = Vector((x, y, 1.3))

    def arc(off, radius):
        reach = math.sqrt(radius ** 2 - off * off)
        return [middle + across * off + (flat * math.cos(a) + Vector((0, 0, 1)) * math.sin(a)) * reach for a in np.linspace(0.12, 1.75, 20)]

    for off in (-0.13, -0.065, 0.0, 0.065, 0.13):
        tube(arc(off, 0.73), 0.04, ("#0d1430", 0, 0.8))
    for off in (-0.18, 0.18):
        tube(arc(off, 0.745), 0.026, GOLD)

    def aimed(obj):
        obj.rotation_mode = "QUATERNION"
        obj.rotation_quaternion = way.to_track_quat("Z", "Y")
        return obj

    rod(middle + way * 0.55, middle + way * 1.12, 0.14, GOLD)
    rod(middle + way * 1.1, middle + way * 1.36, 0.18, ("#e9edf3", 0.3, 0.35))
    for d, r in ((1.11, 0.165), (1.36, 0.18)):
        aimed(torus(middle + way * d, r, 0.025, DARK))
    aimed(sphere(middle + way * 1.36, 0.15, ("#8fd8ff", 0.2, 0.05, 0.25))).scale = (1, 1, 0.2)
    box((x, y - 0.77, 0.4), (0.36, 0.08, 0.7), DARK)
    sphere((x + 0.1, y - 0.82, 0.38), 0.035, GOLD)


def fireworks():
    """פיצוצים של שובלי אור דקים שמתעבים כלפי חוץ, עם ניצוצות."""
    side, up = Vector((0.9, -0.44, 0)).normalized(), Vector((0, 0, 1))
    rnd = random.Random(9)
    pale = ("#fff3b0", 0, 0.3, 1.6)
    for at, r, color in ((Vector((-0.55, 0, 2.3)), 0.7, "#ff3f7c"), (Vector((0.68, 0, 2.95)), 0.58, "#ffb000"), (Vector((0.55, 0, 1.55)), 0.42, "#1f8fe8")):
        glow = (color, 0, 0.4, 0.9)
        for ring, a0, a1, fat in ((0, 0.42, 1.0, 0.038), (1, 0.18, 0.55, 0.022)):
            for i in range(14):
                a = 2 * math.pi * (i + 0.5 * ring) / 14 + rnd.uniform(-0.06, 0.06)
                way = side * math.cos(a) + up * math.sin(a)
                reach = r * a1 * rnd.uniform(0.9, 1.08)
                tail, head = at + way * r * a0, at + way * reach - up * 0.1 * r * a1 * a1
                direction = head - tail
                streak = cone((tail + head) / 2, 0.004, fat, direction.length, glow, bevel=0)
                streak.rotation_mode = "QUATERNION"
                streak.rotation_quaternion = direction.to_track_quat("Z", "Y")
                sphere(head, fat, glow)
                if ring == 0 and i % 2 == 0:
                    sphere(at + way * r * 1.22 - up * 0.14 * r, 0.028, pale)
        for dx, dz in ((0, 0), (0.08, 0.05), (-0.06, 0.07), (0.02, -0.08)):
            sphere(at + side * dx + up * dz, 0.045, pale)


def camera_setup(samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.85, 0.93, 1, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.72
    for x, z, energy in ((42, -5, 2.6), (60, 80, 0.5)):
        bpy.ops.object.light_add(type="SUN", rotation=(math.radians(x), 0, math.radians(z)))
        bpy.context.object.data.energy = energy
        bpy.context.object.data.angle = 0.2
    direction = Vector((-H * C, -H * C, S))
    bpy.ops.object.camera_add(location=direction * 40)
    camera = bpy.context.object
    camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    camera.data.type, camera.data.ortho_scale = "ORTHO", max(VIEW_W, VIEW_H)
    camera.data.clip_end = 200
    scene.camera = camera
    return scene


def render(scene):
    with tempfile.TemporaryDirectory() as folder:
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.filepath = f"{folder}/shot.png"
        bpy.ops.render.render(write_still=True)
        return Image.open(scene.render.filepath).convert("RGBA")


def shoot_layer(name, build, at, turn=-20, scale=1.0):
    """תוספת אחת במקום שלה, עם הצל שלה, חתוכה. מחזירה את המסגרת באחוזים מהתמונה."""
    scene = camera_setup(96)
    build()
    move = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Scale(scale, 4)
    bpy.context.view_layer.update()
    made = [o for o in scene.collection.all_objects if o.type in ("MESH", "CURVE")]
    for obj in made:
        obj.matrix_world = move @ obj.matrix_world
    bpy.context.view_layer.update()
    # האזור לצילום: מה שנבנה והצל שלו על הקרקע
    seen = [world_to_camera_view(scene, scene.camera, obj.matrix_world @ Vector(corner)) for obj in made for corner in obj.bound_box]
    pad = 2.0
    scene.render.use_border, scene.render.use_crop_to_border = True, False
    scene.render.border_min_x = max(0, min(p.x for p in seen) - pad / VIEW_W)
    scene.render.border_max_x = min(1, max(p.x for p in seen) + pad / VIEW_W)
    scene.render.border_min_y = max(0, min(p.y for p in seen) - pad / VIEW_H)
    scene.render.border_max_y = min(1, max(p.y for p in seen) + pad / VIEW_H)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, at[2] - 0.005))
    bpy.context.object.is_shadow_catcher = True
    image = render(scene)
    alpha = image.getchannel("A").point(lambda a: 0 if a <= 14 else (a - 14) * 255 // 241)  # בלי שאריות צל חלשות
    image.putalpha(alpha)
    left, top, right, bottom = alpha.getbbox()
    # בלי דחיסה מאבדת: בטלפון, webp שקוף בדחיסה כזאת צויר לפעמים על ריבוע לבן
    image.crop((left, top, right, bottom)).save(OUT / f"{name}.webp", lossless=True, method=6)
    foot = world_to_camera_view(scene, scene.camera, Vector(at))
    pct = lambda value: round(value * 100, 3)
    return {
        "x": pct(left / WIDTH), "y": pct(top / HEIGHT), "w": pct((right - left) / WIDTH), "h": pct((bottom - top) / HEIGHT),
        # הנקודה שממנה צומחים: המקום על הקרקע, באחוזים מהתוספת עצמה
        "ox": pct((foot.x * WIDTH - left) / (right - left)), "oy": pct(((1 - foot.y) * HEIGHT - top) / (bottom - top)),
    }


TURN = -25  # הסיבוב של הבניינים, כדי שיפנו למצלמה


def platform():
    """משטח בדיוק בצורה ובכיוון של החלקה הריקה, ומכסה את כל האדמה שלה."""
    made = [square(0, 0, 2.54, 2.54, 0.0, 0.18, ("#efe7d0", 0, 0.8), 0.03, 0.46),
            square(0, 0, 2.18, 2.18, 0.0, 0.2, GRASS, 0.02, 0.36)]
    back = Matrix.Rotation(math.radians(-TURN), 4, "Z")  # מבטל מראש את הסיבוב של הבניין
    for obj in made:
        obj.matrix_world = back @ obj.matrix_world


BUILDINGS = {
    1: (sprout, (0, 2.6), 1.5), 2: (fence, (0, 0), 1.0), 3: (blossom_tree, (0, -0.1), 0.95),
    4: (bench, (2.6, 1.3), 1.05), 5: (cart, (-2.45, 1.5), 1.05), 6: (podium, (3.3, -0.4), 1.15),
    7: (windmill, (-3.3, -0.7), 0.92), 8: (orchard, (0, 0), 1.0), 9: (lab, (3.1, -2.1), 1.05),
    10: (airship, (0, 0), 0.84), 11: (observatory, (-0.55, -3.7), 1.1), 12: (fireworks, (0, 0), 1.0),
}


def building(n):
    """בניין על משטח בחלקה שלו. הציור הקיים נבנה סביב נקודה משלו, ומזיזים אותו למרכז."""
    make, (dx, dy), scale = BUILDINGS[n]

    def build():
        before = set(bpy.context.scene.collection.all_objects)
        make()
        bpy.context.view_layer.update()
        move = Matrix.Translation((0, 0, 0.2)) @ Matrix.Scale(scale, 4) @ Matrix.Translation((dx, dy, 0))
        for obj in set(bpy.context.scene.collection.all_objects) - before:
            obj.matrix_world = move @ obj.matrix_world
        if n == 12:  # משגרי הזיקוקים
            for x, y, color in ((-0.5, 0.2, "#ff6f91"), (0.1, -0.3, "#ffd21f"), (0.55, 0.3, "#5cc4f0")):
                cone((x, y, 0.45), 0.17, 0.17, 0.6, (color, 0, 0.4))
                cone((x, y, 0.92), 0.2, 0.0, 0.34, WHITE)
        platform()

    return build


def main():
    wanted = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else ["base", "small"] + [str(n) for n in range(1, 13)]
    OUT.mkdir(parents=True, exist_ok=True)
    data = json.loads(MAP.read_text()) if MAP.exists() else {}
    data.update({"width": WIDTH, "height": HEIGHT, "perGoal": PER_GOAL, "goals": data.get("goals", {}), "small": data.get("small", {})})

    def place(u, v):
        return {"x": round((u / VIEW_W + 0.5) * 100, 3), "y": round((0.5 - v / VIEW_H) * 100, 3)}

    data["plots"] = [place(u, v) for u, v in PLOTS]
    data["spots"] = [{"kind": kind, **place(u, v)} for kind, u, v in spots()]
    for name in wanted:
        if name == "base":
            scene = camera_setup(64)
            base()
            render(scene).convert("RGB").save(OUT / "base.webp", quality=82, method=6)
        elif name == "small":
            for kind, build in SMALL.items():
                data["small"][kind] = shoot_layer(kind, build, (0, 0, 0), 0)
        else:
            n = int(name)
            data["goals"][name] = shoot_layer(name, building(n), ground(*PLOTS[n - 1]), TURN)
        # חלק מהכתובת של כל תמונה, כדי שדפדפן לא יציג ציור ישן שנשמר אצלו
        data["version"] = hashlib.sha1(b"".join(f.read_bytes() for f in sorted(OUT.glob("*.webp")))).hexdigest()[:8]
        MAP.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
        print("DONE", name, flush=True)


main()
