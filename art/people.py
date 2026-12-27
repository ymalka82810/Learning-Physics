"""דמויות המדענים לקלפים, ומה שכל אחת מחזיקה בכל קלף."""
import math

import numpy as np
from mathutils import Vector

from shapes import box, cone, lathe, plate, rod, sphere, torus, tube

SKIN, DARK = ("#f0bd93", 0, 0.6), ("#2a1a10", 0, 0.5)
GREY, WHITE_HAIR, BROWN = ("#b9c2cc", 0, 0.7), ("#f3f5f8", 0, 0.7), ("#7a4a26", 0, 0.7)
FOIL, WOOD = ("#eeb53c", 1, 0.22), ("#9a6434", 0, 0.65)
APPLE, GLASS = ("#d5331c", 0, 0.25), ("#7fc9ee", 0.1, 0.08)
WHITE, PAPER, WATER = ("#f7f7f2", 0, 0.6), ("#fbf1d2", 0, 0.8), ("#3aa0e0", 0.1, 0.15)
RED, BLUE, GREEN = ("#c4321a", 0.1, 0.4), ("#0a5cbd", 0.1, 0.4), ("#3f9b3a", 0, 0.6)
DARK_WOOD, STEEL, ROPE = ("#6e4522", 0, 0.7), ("#9aa7b2", 0.8, 0.3), ("#d9b77a", 0, 0.8)
HEAD = Vector((0, 0, 1.72))
# הידיים כשהן לא מחזיקות כלום
REST = ((-0.55, -0.25, 0.85), (0.55, -0.25, 0.85))


def head_at(x, y, z):
    return (HEAD.x + x, HEAD.y + y, HEAD.z + z)


def body(coat, long=False):
    """דמות בובה: רגליים, מעיל, ראש ופנים. פונה אל המצלמה (y שלילי)."""
    for side in (-1, 1):
        rod((side * 0.18, 0, 0.45), (side * 0.2, 0, 0.1), 0.085, DARK)
        sphere((side * 0.22, -0.08, 0.09), 0.14, DARK, (1, 1.35, 0.65))
    cone((0, 0, 0.78), 0.62 if long else 0.52, 0.27, 1.05 if long else 0.9, coat, bevel=0.07)
    sphere((0, 0, 1.2), 0.3, coat, (1.15, 0.9, 0.65))
    sphere(HEAD, 0.5, SKIN, (1, 0.92, 1.02))
    for side in (-1, 1):
        sphere(head_at(side * 0.17, -0.44, 0.03), 0.065, DARK)
        sphere(head_at(side * 0.19, -0.492, 0.055), 0.018, ("#ffffff", 0, 0.3, 1))
        sphere(head_at(side * 0.29, -0.385, -0.1), 0.075, ("#e8867a", 0, 0.7), (1, 0.45, 0.7))
        sphere(head_at(side * 0.5, 0, -0.02), 0.1, SKIN, (0.6, 0.8, 1))
    sphere(head_at(0, -0.47, -0.07), 0.075, ("#e5a57c", 0, 0.6))


def smile():
    tube([head_at(x, -0.455 + 0.5 * x * x, -0.22 + 1.6 * x * x) for x in np.linspace(-0.13, 0.13, 12)], 0.018, DARK)


def arm(side, hand, coat):
    shoulder = (side * 0.27, 0, 1.17)
    rod(shoulder, hand, 0.1, coat)
    sphere(shoulder, 0.11, coat)
    sphere(hand, 0.11, SKIN)


def clumps(look, spots):
    for x, y, z, r in spots:
        sphere(head_at(x, y, z), r, look)


def cap(look, up=0.15, back=0.1):
    """שיער שעוטף את הראש מלמעלה ומאחור, ומשאיר את הפנים גלויות."""
    sphere(head_at(0, back, up), 0.51, look, (1.03, 0.92, 0.92))


def beard(look, length=0.3):
    for x, z, r in ((-0.33, -0.2, 0.13), (0.33, -0.2, 0.13), (-0.2, -0.36, 0.16), (0.2, -0.36, 0.16), (0, -0.4, 0.19)):
        sphere(head_at(x, -0.3, z), r, look)
    cone(head_at(0, -0.3, -0.4 - length / 2), 0.02, 0.22, length, look, bevel=0)
    for side in (-1, 1):
        sphere(head_at(side * 0.09, -0.47, -0.17), 0.085, look, (1.35, 0.8, 0.6))


def apple(center, radius):
    sphere(center, radius, APPLE, (1.05, 1, 0.95))
    x, y, z = center
    rod((x, y, z + radius * 0.7), (x + 0.03, y, z + radius * 1.4), 0.018, WOOD)
    sphere((x + radius * 0.5, y, z + radius * 1.2), radius * 0.35, ("#3f9b3a", 0, 0.5), (1.5, 0.4, 0.7))


def newton_figure(left=REST[0], right=REST[1]):
    coat = ("#2456b8", 0, 0.5)
    body(coat)
    smile()
    cap(GREY, 0.16, 0.14)
    clumps(GREY, [(s * x, y, z, r) for s in (-1, 1) for x, y, z, r in ((0.47, 0, 0.1, 0.19), (0.53, 0.06, -0.14, 0.18), (0.5, 0.1, -0.37, 0.17), (0.32, -0.12, 0.4, 0.17), (0.12, -0.24, 0.48, 0.16))])
    for z in (1.12, 1.0, 0.88):
        sphere((0, -0.37 - (1.12 - z) * 0.3, z), 0.04, FOIL)
    arm(-1, left, coat)
    arm(1, right, coat)


def newton():
    newton_figure((-0.62, -0.25, 0.95), (0.62, -0.25, 0.95))
    apple((-0.62, -0.32, 1.13), 0.15)
    apple((0.28, -0.1, 2.62), 0.17)
    for x in (0.14, 0.42):
        rod((x, -0.1, 2.86), (x, -0.1, 3.02), 0.012, WHITE_HAIR)


def hooke():
    coat = ("#237a52", 0, 0.5)
    body(coat)
    smile()
    cap(GREY)
    clumps(GREY, [(s * 0.46, 0.08, z, 0.17) for s in (-1, 1) for z in (0.05, -0.2)])
    arm(-1, (-0.55, -0.2, 0.75), coat)
    arm(1, (0.68, -0.25, 1.55), coat)
    rod((0.5, -0.25, 2.3), (1.05, -0.25, 2.3), 0.04, WOOD)
    rod((0.95, -0.25, 2.3), (0.95, -0.25, 2.12), 0.02, FOIL)
    tube([(0.82 + 0.14 * math.cos(a), -0.25 + 0.14 * math.sin(a), 2.12 - a / (12 * math.pi) * 0.95) for a in np.linspace(0, 12 * math.pi, 260)], 0.025, FOIL)
    rod((0.82, -0.25, 1.18), (0.82, -0.25, 1.0), 0.02, FOIL)
    box((0.82, -0.25, 0.82), (0.38, 0.3, 0.34), ("#c4321a", 0.2, 0.35), 0.05)
    rod((0.95, -0.25, 1.55), (0.68, -0.25, 1.55), 0.05, coat)


def archimedes_figure(left=REST[0], right=REST[1]):
    coat = ("#f2ecdc", 0, 0.7)
    body(coat, long=True)
    rod((-0.28, -0.28, 1.25), (0.38, -0.42, 0.55), 0.07, ("#b83222", 0, 0.6))
    cap(GREY, 0.13, 0.17)
    clumps(GREY, [(s * 0.45, 0.04, z, 0.17) for s in (-1, 1) for z in (0.12, -0.1)])
    beard(GREY, 0.38)
    arm(-1, left, coat)
    arm(1, right, coat)


def archimedes():
    archimedes_figure((-0.58, -0.3, 0.9), (0.55, -0.3, 0.85))
    plate([(0.55, 0.05), (1.05, 0.05), (0.8, 0.45)], 0.3, FOIL, -0.45)
    rod((0.25, -0.45, 0.72), (1.12, -0.45, 0.3), 0.045, WOOD)
    sphere((1.02, -0.45, 0.55), 0.22, GLASS)
    torus((1.02, -0.45, 0.55), 0.22, 0.012, FOIL)


def pythagoras_figure(left=REST[0], right=REST[1]):
    coat = ("#2f8f63", 0, 0.5)
    body(coat, long=True)
    cap(WHITE_HAIR, 0.15, 0.13)
    torus(head_at(0, 0.02, 0.33), 0.44, 0.045, FOIL, (-0.15, 0, 0))
    beard(WHITE_HAIR, 0.45)
    arm(-1, left, coat)
    arm(1, right, coat)


def pythagoras():
    pythagoras_figure((-0.55, -0.3, 0.85), (0.55, -0.35, 0.9))
    # משולש ישר זווית, 3 על 4
    corners = [(0.5, 0.75), (1.1, 0.75), (0.5, 1.55)]
    for (x1, z1), (x2, z2) in zip(corners, corners[1:] + corners[:1]):
        rod((x1, -0.45, z1), (x2, -0.45, z2), 0.06, ("#ffd23c", 0.5, 0.3))
        sphere((x1, -0.45, z1), 0.065, FOIL)
    tube([(0.5, -0.45, 0.91), (0.66, -0.45, 0.91), (0.66, -0.45, 0.75)], 0.022, FOIL)


def kepler():
    coat = ("#8d5a2b", 0, 0.55)
    body(coat)
    torus((0, 0, 1.27), 0.27, 0.09, ("#f7f7f2", 0, 0.6))
    cap(BROWN, 0.17, 0.11)
    clumps(BROWN, [(s * 0.44, 0.08, -0.02, 0.15) for s in (-1, 1)])
    beard(BROWN, 0.22)
    arm(-1, (-0.55, -0.25, 0.8), coat)
    arm(1, (0.6, -0.3, 1.05), coat)
    center, tilt = Vector((0.72, -0.4, 1.65)), 0.4
    orbit = lambda a: center + Vector((0.55 * math.cos(a) * math.cos(tilt) - 0.3 * math.sin(a) * math.sin(tilt), 0, 0.55 * math.cos(a) * math.sin(tilt) + 0.3 * math.sin(a) * math.cos(tilt)))
    tube([orbit(a) for a in np.linspace(0, 2 * math.pi, 60)], 0.017, FOIL)
    sphere(center + Vector((-0.25, 0, -0.1)), 0.14, ("#ffcf33", 0, 0.4, 1.4))
    sphere(orbit(0.5), 0.09, GLASS)


def galileo_figure(left=REST[0], right=REST[1]):
    coat = ("#63407f", 0, 0.5)
    body(coat, long=True)
    torus((0, 0, 1.27), 0.27, 0.075, ("#f7f7f2", 0, 0.6))
    cap(BROWN, 0.14, 0.15)
    sphere(head_at(0, -0.02, 0.49), 0.26, coat, (1.3, 1.2, 0.5))
    beard(BROWN, 0.35)
    arm(-1, left, coat)
    arm(1, right, coat)


def galileo():
    galileo_figure((-0.55, -0.3, 1.0), (0.68, -0.3, 1.5))
    rod((-0.75, -0.42, 0.85), (-0.28, -0.42, 1.4), 0.075, FOIL)
    rod((-0.38, -0.42, 1.28), (-0.2, -0.42, 1.49), 0.095, DARK)
    sphere((0.75, -0.4, 0.95), 0.19, ("#8c99a6", 0.9, 0.3))
    sphere((1.12, -0.4, 0.95), 0.09, APPLE)
    for x, top in ((0.67, 1.42), (0.83, 1.42), (1.12, 1.35)):
        rod((x, -0.4, 1.2), (x, -0.4, top), 0.012, WHITE_HAIR)


def einstein():
    coat = ("#7a5636", 0, 0.7)
    body(coat)
    sphere(head_at(0, 0.14, 0.12), 0.5, WHITE_HAIR, (1.05, 0.9, 0.95))
    for a in np.linspace(-0.45, math.pi + 0.45, 15):
        x, z = math.cos(a) * 0.55, math.sin(a) * 0.52 + 0.06
        sphere(head_at(x, 0.08, z), 0.13, WHITE_HAIR)
        cone(head_at(x * 1.27, 0.08, z * 1.27), 0.095, 0.0, 0.25, WHITE_HAIR, (0, math.atan2(x, z), 0), bevel=0)
    for side in (-1, 1):
        sphere(head_at(side * 0.11, -0.47, -0.16), 0.09, GREY, (1.5, 0.8, 0.65))
        rod(head_at(side * 0.08, -0.45, 0.18), head_at(side * 0.27, -0.4, 0.2), 0.035, GREY)
    sphere(head_at(0, -0.44, -0.29), 0.085, ("#e4607a", 0, 0.4), (1, 0.55, 1.35))
    arm(-1, (-0.55, -0.25, 0.8), coat)
    arm(1, (0.62, -0.35, 1.0), coat)
    core = (0.72, -0.45, 1.42)
    sphere(core, 0.11, ("#ffcf33", 0, 0.3, 1.5))
    for i in range(3):
        a = math.pi * i / 3
        points = [(core[0] + 0.34 * math.cos(t) * math.cos(a) - 0.12 * math.sin(t) * math.sin(a), core[1], core[2] + 0.34 * math.cos(t) * math.sin(a) + 0.12 * math.sin(t) * math.cos(a)) for t in np.linspace(0, 2 * math.pi, 48)]
        tube(points, 0.014, GLASS)
        sphere(points[8 + i * 13], 0.045, FOIL)


def curie():
    coat = ("#40386b", 0, 0.5)
    body(coat, long=True)
    smile()
    cap(BROWN, 0.17, 0.09)
    sphere(head_at(0, 0.08, 0.62), 0.24, BROWN, (1.15, 1, 0.85))
    clumps(BROWN, [(s * 0.4, 0, 0.24, 0.17) for s in (-1, 1)])
    torus((0, 0, 1.27), 0.25, 0.055, ("#f7f7f2", 0, 0.6))
    arm(-1, (-0.55, -0.25, 0.8), coat)
    arm(1, (0.62, -0.35, 1.0), coat)
    green = ("#3fe08a", 0, 0.2, 1.3)
    sphere((0.68, -0.45, 1.25), 0.23, green)
    cone((0.68, -0.45, 1.53), 0.085, 0.085, 0.3, ("#d9f2ff", 0.2, 0.05))
    torus((0.68, -0.45, 1.69), 0.085, 0.02, FOIL)
    for x, z, r in ((0.55, 1.85, 0.05), (0.78, 1.98, 0.065), (0.62, 2.15, 0.035)):
        sphere((x, -0.45, z), r, green)


def descartes_figure(left=REST[0], right=REST[1]):
    coat, hair = ("#23262e", 0, 0.55), ("#2b1b12", 0, 0.6)
    body(coat)
    # צווארון לבן רחב, שיער ארוך, שפם וזקן קטן
    for side in (-1, 1):
        plate([(0.02 * side, 1.3), (0.36 * side, 1.26), (0.32 * side, 1.02), (0.06 * side, 1.08)][::side], 0.05, WHITE, -0.33)
    cap(hair, 0.15, 0.12)
    clumps(hair, [(s * x, y, z, r) for s in (-1, 1) for x, y, z, r in ((0.45, 0, 0.1, 0.17), (0.5, 0.05, -0.12, 0.17), (0.49, 0.08, -0.34, 0.17), (0.45, 0.08, -0.54, 0.14))])
    for side in (-1, 1):
        tube([head_at(side * x, -0.47 + 0.35 * x * x, z) for x, z in ((0.01, -0.16), (0.09, -0.155), (0.17, -0.19), (0.22, -0.16))], 0.032, hair)
    cone(head_at(0, -0.42, -0.36), 0.01, 0.07, 0.16, hair, bevel=0)
    smile()
    arm(-1, left, coat)
    arm(1, right, coat)


def amontons_figure(left=REST[0], right=REST[1]):
    coat, wig = ("#8e2f3c", 0, 0.5), ("#5b3a22", 0, 0.7)
    body(coat)
    smile()
    # צעיף לבן, כפתורים ופאה מתולתלת
    plate([(-0.13, 1.24), (0.13, 1.24), (0.08, 0.92), (-0.08, 0.92)], 0.06, WHITE, -0.34)
    for z in (0.84, 0.72, 0.6):
        sphere((0, -0.42 - (0.84 - z) * 0.3, z), 0.035, FOIL)
    cap(wig, 0.16, 0.13)
    clumps(wig, [(s * x, y, z, r) for s in (-1, 1) for x, y, z, r in ((0.2, -0.16, 0.44, 0.17), (0.4, -0.06, 0.3, 0.17), (0.5, 0, 0.08, 0.17), (0.53, 0.05, -0.14, 0.16), (0.5, 0.05, -0.34, 0.15))])
    arm(-1, left, coat)
    arm(1, right, coat)


# ---------- עזרים לציורים ----------

BACK = (math.pi / 2, 0, 0)


def clock(center, r, hour, y=-0.45):
    """שעון עגול שמראה שעה שלמה."""
    x, z = center
    cone((x, y, z), r, r, 0.08, WHITE, BACK)
    torus((x, y - 0.03, z), r, r * 0.1, FOIL, BACK)
    for i in range(12):
        a = math.pi * i / 6
        sphere((x + math.sin(a) * r * 0.8, y - 0.05, z + math.cos(a) * r * 0.8), r * 0.05, DARK)
    for a, length, thick in ((math.pi * hour / 6, 0.5, 0.055), (0, 0.72, 0.035)):
        rod((x, y - 0.07, z), (x + math.sin(a) * r * length, y - 0.07, z + math.cos(a) * r * length), r * thick, DARK)
    sphere((x, y - 0.07, z), r * 0.09, RED)


def star(center, r, look, y=-0.4):
    x, z = center
    plate([(x + (r if i % 2 == 0 else r * 0.45) * math.sin(math.pi * i / 5), z + (r if i % 2 == 0 else r * 0.45) * math.cos(math.pi * i / 5)) for i in range(10)], 0.08, look, y, 0.01)


def cloud(center, r, look, y=0.2):
    x, z = center
    for dx, dz, k in ((-0.75, -0.05, 0.6), (0, 0.15, 0.85), (0.75, -0.05, 0.6), (0, -0.2, 0.6)):
        sphere((x + dx * r, y, z + dz * r), k * r, look, (1, 0.6, 1))


def scroll(center, w, h, y=-0.45):
    x, z = center
    box((x, y, z), (w, 0.04, h), PAPER, 0.01)
    for end in (-1, 1):
        rod((x - w * 0.56, y, z + end * h / 2), (x + w * 0.56, y, z + end * h / 2), 0.055, WOOD)
        for side in (-1, 1):
            sphere((x + side * w * 0.58, y, z + end * h / 2), 0.06, FOIL)


def gear(center, r, teeth, look, y=-0.4, turn=0.0):
    x, z = center
    points = []
    for i in range(teeth * 4):
        a = 2 * math.pi * (i + 0.5) / (teeth * 4) + turn
        k = r if i % 4 in (0, 1) else r * 0.78
        points.append((x + k * math.cos(a), z + k * math.sin(a)))
    plate(points, 0.12, look, y, 0.012)
    cone((x, y - 0.05, z), r * 0.3, r * 0.3, 0.1, DARK, BACK)


def arrow(start, end, thick, look, y=-0.5):
    a, b = Vector((start[0], y, start[1])), Vector((end[0], y, end[1]))
    way = (b - a).normalized()
    head = thick * 3.6
    rod(a, b - way * head, thick, look)
    turn = way.to_track_quat("Z", "Y").to_euler()
    cone(tuple(b - way * head / 2), thick * 2.3, 0.0, head, look, turn, bevel=0)


def crate(center, size, look=None):
    x, y, z = center
    w, d, h = size
    box(center, size, look or WOOD, 0.02)
    for side in (-1, 1):
        box((x + side * (w / 2 - 0.04), y - d / 2, z), (0.07, 0.04, h), DARK_WOOD, 0.01)
        box((x, y - d / 2, z + side * (h / 2 - 0.04)), (w, 0.04, 0.07), DARK_WOOD, 0.01)


def house(center, k, wall, roof, y=-0.35):
    x, z = center
    box((x, y, z + 0.3 * k), (0.8 * k, 0.5 * k, 0.6 * k), wall, 0.02)
    plate([(x - 0.52 * k, z + 0.6 * k), (x + 0.52 * k, z + 0.6 * k), (x, z + 1.0 * k)], 0.6 * k, roof, y, 0.02)


# ---------- ציור אחר לכל קלף ----------


def archimedes_screw():
    archimedes_figure(right=(0.6, -0.4, 1.25))
    low, high = Vector((0.45, -0.45, 0.25)), Vector((1.2, -0.45, 1.75))
    way = (high - low).normalized()
    side, front = Vector((way.z, 0, -way.x)), Vector((0, -1, 0))
    rod(low, high, 0.06, WOOD)
    turns = np.linspace(0, 14 * math.pi, 300)
    tube([low + (high - low) * (t / turns[-1]) + (side * math.cos(t) + front * math.sin(t)) * 0.21 for t in turns], 0.035, FOIL)
    sphere((0.45, -0.45, 0.12), 0.42, WATER, (1, 0.7, 0.3))
    for x, z, r in ((1.36, 1.66, 0.08), (1.42, 1.45, 0.06), (1.44, 1.27, 0.045)):
        sphere((x, -0.45, z), r, WATER, (0.85, 0.85, 1.2))
    rod(high, high + way * 0.25, 0.04, FOIL)


def archimedes_pi():
    archimedes_figure(right=(0.5, -0.35, 1.1))
    center = (0.95, 1.25)
    torus((center[0], -0.45, center[1]), 0.5, 0.03, FOIL, BACK)
    for r, look in ((0.5, RED), (0.5 / math.cos(math.pi / 6), BLUE)):
        corners = [(center[0] + r * math.cos(math.pi * i / 3), -0.45, center[1] + r * math.sin(math.pi * i / 3)) for i in range(7)]
        for a, b in zip(corners, corners[1:]):
            rod(a, b, 0.022, look)
            sphere(a, 0.035, look)
    tube([(0.74, -0.5, 1.4), (0.8, -0.5, 1.44), (1.17, -0.5, 1.44)], 0.035, DARK)
    tube([(0.87, -0.5, 1.43), (0.85, -0.5, 1.2), (0.79, -0.5, 1.08)], 0.035, DARK)
    tube([(1.05, -0.5, 1.43), (1.04, -0.5, 1.15), (1.09, -0.5, 1.08), (1.15, -0.5, 1.12)], 0.035, DARK)


def archimedes_ship():
    archimedes_figure(left=(-0.35, -0.45, 1.0), right=(0.35, -0.45, 1.05))
    x = 1.0
    plate([(x - 0.55, 0.7), (x + 0.6, 0.78), (x + 0.42, 0.3), (x - 0.35, 0.3)], 0.4, WOOD, -0.4)
    rod((x, -0.4, 0.7), (x, -0.4, 2.1), 0.035, DARK_WOOD)
    plate([(x + 0.05, 2.0), (x + 0.05, 0.95), (x + 0.58, 1.0)], 0.03, WHITE, -0.4, 0)
    plate([(x - 0.05, 1.9), (x - 0.05, 0.95), (x - 0.45, 1.0)], 0.03, RED, -0.4, 0)
    for i in range(6):
        sphere((x - 0.72 + i * 0.22, -0.5, 0.2), 0.16, WATER, (1.2, 0.8, 0.7))
    torus((0.02, -0.55, 0.5), 0.17, 0.05, FOIL, BACK)
    rod((0.35, -0.55, 1.05), (0.17, -0.55, 0.52), 0.02, ROPE)
    rod((0.02, -0.55, 0.33), (x - 0.42, -0.55, 0.5), 0.02, ROPE)


def archimedes_trap():
    archimedes_figure(left=(-0.65, -0.35, 1.05), right=(0.65, -0.35, 1.05))
    for x, look in ((-0.98, GREEN), (0.98, RED)):
        scroll((x, 1.2), 0.62, 0.9)
        for i in range(3):
            rod((x - 0.2, -0.49, 1.48 - i * 0.12), (x + 0.2 - 0.08 * i, -0.49, 1.48 - i * 0.12), 0.014, DARK)
    tube([(-1.13, -0.52, 1.0), (-1.02, -0.52, 0.88), (-0.8, -0.52, 1.15)], 0.04, GREEN)
    for a, b in (((0.85, 0.88), (1.1, 1.12)), ((1.1, 0.88), (0.85, 1.12))):
        rod((a[0], -0.52, a[1]), (b[0], -0.52, b[1]), 0.04, RED)


def pythagoras_strings():
    pythagoras_figure(right=(0.5, -0.4, 1.15))
    x = 0.98
    for side in (-1, 1):
        tube([(x + side * (0.3 + 0.17 * math.sin(2.6 * t) + 0.1 * t), -0.45, 0.62 + 1.4 * t) for t in np.linspace(0, 1, 24)], 0.06, FOIL)
    rod((x - 0.5, -0.45, 1.95), (x + 0.5, -0.45, 1.95), 0.05, FOIL)
    box((x, -0.45, 0.6), (0.75, 0.2, 0.2), WOOD, 0.05)
    for i, length in enumerate((1.2, 0.9, 0.8, 0.6)):
        at = x - 0.24 + i * 0.16
        rod((at, -0.47, 0.68), (at, -0.47, 0.68 + length), 0.014, WHITE)
        sphere((at, -0.47, 0.68 + length), 0.045, (RED, BLUE, GREEN, FOIL)[i])
    for a, z in ((0.2, 2.25), (0.75, 2.45)):
        sphere((x - 0.35 + a, -0.4, z), 0.075, DARK, (1.2, 0.8, 0.9))
        rod((x - 0.28 + a, -0.4, z), (x - 0.28 + a, -0.4, z + 0.32), 0.018, DARK)
        rod((x - 0.28 + a, -0.4, z + 0.32), (x - 0.14 + a, -0.4, z + 0.22), 0.025, DARK)


def pythagoras_earth():
    pythagoras_figure(right=(0.6, -0.4, 0.95))
    center = Vector((0.95, -0.5, 1.35))
    sphere(center, 0.45, BLUE)
    for x, y, z, r in ((-0.15, -0.34, 0.12, 0.17), (-0.05, -0.35, -0.12, 0.13), (0.22, -0.3, 0.18, 0.13), (0.24, -0.32, -0.1, 0.12), (-0.3, -0.2, -0.2, 0.1), (0, -0.25, 0.32, 0.1)):
        sphere(center + Vector((x, y, z)), r, GREEN, (1, 0.45, 0.9))
    tube([center + Vector((0.55 * math.cos(a), 0, 0.55 * math.sin(a))) for a in np.linspace(-1.9, 1.2, 40)], 0.03, FOIL)
    rod((0.78, -0.5, 0.82), (0.88, -0.5, 0.5), 0.04, FOIL)
    cone((0.9, -0.5, 0.42), 0.32, 0.2, 0.12, WOOD)


def pythagoras_venus():
    pythagoras_figure(left=(-0.7, -0.35, 1.45), right=(0.7, -0.35, 1.45))
    tube([(1.15 * math.cos(a), 0.3, 1.75 + 0.95 * math.sin(a)) for a in np.linspace(0.05, math.pi - 0.05, 60)], 0.02, FOIL)
    for x, sky in ((-1.15, "#f08a3c"), (1.15, "#ffc861")):
        sphere((x, 0.1, 0.35), 0.42, (sky, 0, 0.5, 0.5), (1, 0.4, 1))
        box((x, -0.05, 0.16), (1.0, 0.5, 0.34), GREEN, 0.06)
        star((x, 1.85), 0.27, ("#fff7c9", 0, 0.3, 1.0))
    for x, z in ((-0.8, 2.75), (0.85, 2.7), (-1.35, 2.5), (1.35, 2.45)):
        sphere((x, 0.3, z), 0.03, ("#ffffff", 0, 0.3, 1.2))


def pythagoras_scroll():
    pythagoras_figure(left=(-0.5, -0.45, 0.95), right=(0.5, -0.45, 0.95))
    scroll((0, 0.62), 1.15, 0.85, -0.62)
    ask = [(-0.13, 0.75), (-0.1, 0.86), (0, 0.9), (0.11, 0.85), (0.12, 0.74), (0.03, 0.64), (0, 0.52)]
    tube([(x, -0.66, z) for x, z in ask], 0.035, RED)
    sphere((0, -0.66, 0.4), 0.045, RED)
    for x, z in ((-1.1, 1.3), (1.1, 1.45), (-1.15, 2.2), (1.15, 2.35)):
        tube([(x + 0.8 * a, -0.2, z + 0.8 * b - 0.57) for a, b in ask], 0.03, WHITE)
        sphere((x, -0.2, z - 0.25), 0.036, WHITE)


def descartes_axes():
    descartes_figure(right=(0.4, -0.4, 1.0))
    arrow((0.42, 0.55), (1.52, 0.55), 0.035, WHITE)
    arrow((0.55, 0.42), (0.55, 1.95), 0.035, WHITE)
    curve = [(0.55 + x, -0.52, 0.62 + 1.35 * x * x) for x in np.linspace(0, 0.85, 24)]
    tube(curve, 0.035, FOIL)
    for i, look in ((9, RED), (17, RED)):
        x, _, z = curve[i]
        sphere(curve[i], 0.07, look)
        rod((x, -0.5, 0.55), (x, -0.5, z), 0.012, BLUE)
        rod((0.55, -0.5, z), (x, -0.5, z), 0.012, BLUE)


def descartes_bed():
    descartes_figure()
    box((0, 0.35, 1.25), (2.5, 0.14, 2.1), DARK_WOOD, 0.08)
    sphere((0, 0.2, 1.5), 0.6, WHITE, (1.45, 0.4, 0.8))
    box((0, -0.55, 0.62), (2.2, 0.75, 1.05), BLUE, 0.16)
    box((0, -0.6, 1.12), (2.24, 0.72, 0.18), WHITE, 0.07)
    for x in (-0.7, 0, 0.7):
        star((x, 0.55), 0.17, FOIL, -0.95)
    cone(head_at(0.05, 0.05, 0.55), 0.42, 0.06, 0.6, RED, (0, 0.35, 0))
    sphere(head_at(0.2, 0.05, 0.88), 0.11, WHITE)
    clock((1.15, 2.4), 0.36, 11)


def descartes_dreams():
    descartes_figure()
    look = ("#e9ecff", 0, 0.7)
    for x, z in ((-1.02, 1.75), (0, 2.66), (1.02, 1.75)):
        cloud((x, z), 0.44 if x else 0.37, look)
    star((-1.02, 1.78), 0.23, FOIL, -0.2)
    # ספר פתוח, וירח
    for side in (-1, 1):
        box((side * 0.15, -0.16, 2.72), (0.31, 0.05, 0.36), RED, 0.01, (0, 0, side * 0.35))
        box((side * 0.14, -0.2, 2.73), (0.27, 0.05, 0.3), PAPER, 0.01, (0, 0, side * 0.35))
    moon = [(0.27 * math.cos(a), 0.27 * math.sin(a)) for a in np.linspace(math.pi * 0.35, math.pi * 1.65, 20)]
    moon += [(0.1 + 0.22 * math.cos(a), 0.22 * math.sin(a)) for a in np.linspace(math.pi * 1.55, math.pi * 0.45, 20)]
    plate([(1.06 + x, 1.78 + z) for x, z in moon], 0.08, FOIL, -0.2, 0.01)
    for x, z, r in ((-0.62, 2.12, 0.07), (0.62, 2.12, 0.07)):
        sphere((x, 0.1, z), r, look)


def descartes_book():
    descartes_figure(left=(-0.45, -0.5, 0.85), right=(0.45, -0.5, 0.85))
    box((0, -0.62, 0.72), (0.95, 0.24, 1.05), RED, 0.03)
    box((0.03, -0.62, 0.72), (0.94, 0.17, 0.97), PAPER, 0.01)
    sphere((0, -0.75, 0.95), 0.2, BLUE, (1, 0.35, 1))
    torus((0, -0.77, 0.95), 0.25, 0.022, FOIL, (math.pi / 2, 0.5, 0))
    for a, b in (((-0.5, 1.15), (0.5, 0.3)), ((0.5, 1.15), (-0.5, 0.3))):
        for t in np.linspace(0, 1, 13):
            torus((a[0] + (b[0] - a[0]) * t, -0.8, a[1] + (b[1] - a[1]) * t), 0.045, 0.014, STEEL, BACK)
    box((0, -0.86, 0.55), (0.3, 0.12, 0.26), FOIL, 0.03)
    torus((0, -0.86, 0.69), 0.1, 0.028, STEEL, BACK)
    sphere((0, -0.93, 0.55), 0.035, DARK)


def descartes_dawn():
    descartes_figure(right=(0.6, -0.4, 1.0))
    # חלון עם שלג וזריחה
    box((-1.05, 0.35, 1.9), (0.95, 0.06, 1.25), ("#27406e", 0, 0.6), 0.01)
    sphere((-1.05, 0.33, 1.42), 0.27, ("#ffab4a", 0, 0.4, 0.9), (1, 0.2, 1))
    for x, w, z, h in ((-1.05, 1.05, 1.27, 0.07), (-1.05, 1.05, 2.53, 0.07), (-1.53, 0.07, 1.9, 1.3), (-0.57, 0.07, 1.9, 1.3), (-1.05, 0.05, 1.9, 1.25)):
        box((x, 0.28, z), (w, 0.08, h), WOOD, 0.01)
    for x, z in ((-1.35, 2.3), (-1.2, 1.95), (-0.85, 2.25), (-0.75, 1.85), (-1.4, 1.7), (-0.95, 2.05)):
        sphere((x, 0.25, z), 0.035, WHITE)
    clock((1.05, 2.3), 0.36, 5)
    cone((0.68, -0.45, 1.02), 0.16, 0.2, 0.06, FOIL)
    cone((0.68, -0.45, 1.22), 0.055, 0.055, 0.36, WHITE)
    sphere((0.68, -0.45, 1.5), 0.075, ("#ffb52e", 0, 0.3, 1.6), (0.8, 0.8, 1.6))
    cone(head_at(0, 0, -0.44), 0.42, 0.33, 0.2, RED)


def galileo_medicine():
    galileo_figure(left=(-0.65, -0.35, 1.15), right=(0.6, -0.4, 0.8))
    lathe([(0.0, 0), (0.24, 0.02), (0.27, 0.16), (0.2, 0.33), (0.07, 0.45), (0.07, 0.65), (0.1, 0.67)], GLASS, (-0.82, -0.5, 1.15))
    sphere((-0.82, -0.52, 1.31), 0.24, RED, (1, 1, 0.62))
    lathe([(0.0, 0), (0.24, 0.0), (0.2, 0.08), (0.3, 0.18), (0.4, 0.5), (0.34, 0.5), (0.2, 0.2)], STEEL, (0.92, -0.45, 0.45))
    rod((0.92, -0.45, 0.75), (1.22, -0.45, 1.45), 0.06, WOOD)
    sphere((1.22, -0.45, 1.45), 0.085, WOOD)
    for x, z, a in ((0.8, 1.0, 0.5), (1.0, 1.02, -0.4), (0.68, 1.1, 0.2)):
        sphere((x, -0.45, z), 0.1, GREEN, (0.5, 0.4, 1.3))


def galileo_moons():
    galileo_figure(left=(-0.5, -0.4, 1.45), right=(0.55, -0.3, 1.0))
    rod((-0.35, -0.55, 1.5), (-0.95, -0.55, 2.05), 0.085, FOIL)
    rod((-0.85, -0.55, 1.96), (-1.15, -0.55, 2.235), 0.115, DARK_WOOD)
    center = (1.0, -0.3, 1.75)
    sphere(center, 0.4, ("#e6b98a", 0, 0.6))
    for dz, look in ((0.16, "#b9774a"), (0.02, "#f4e0c4"), (-0.13, "#b9774a")):
        torus((center[0], center[1], center[2] + dz), math.sqrt(0.16 - dz * dz) - 0.015, 0.035, (look, 0, 0.6))
    sphere((1.12, -0.66, 1.63), 0.07, RED, (1.4, 0.4, 0.8))
    for dx, dz in ((-0.62, 0.3), (0.5, 0.42), (-0.42, -0.52), (0.44, -0.5)):
        sphere((center[0] + dx, -0.3, center[2] + dz), 0.075, ("#fffbe8", 0, 0.4, 0.8))
    for r in (0.6, 0.72):
        tube([(center[0] + r * math.cos(a), -0.1, center[2] + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 60)], 0.008, WHITE)


def galileo_house():
    galileo_figure(left=(-0.5, -0.4, 0.95), right=(0.5, -0.4, 0.95))
    house((0.98, 0.1), 1.35, ("#f4dfb8", 0, 0.7), ("#c25a32", 0, 0.6))
    box((0.98, -0.7, 0.42), (0.34, 0.05, 0.62), DARK_WOOD, 0.02)
    box((0.98, -0.78, 0.48), (0.24, 0.1, 0.2), FOIL, 0.03)
    torus((0.98, -0.78, 0.6), 0.08, 0.025, STEEL, BACK)
    for x, h in ((-1.1, 1.9), (-1.4, 1.5)):
        rod((x, 0.1, 0.05), (x, 0.1, 0.4), 0.05, WOOD)
        sphere((x, 0.1, 0.35 + h / 2), h / 2, ("#2f6b3b", 0, 0.8), (0.27, 0.27, 1))
    sphere((-1.0, 0.35, 2.65), 0.2, ("#ffd34d", 0, 0.4, 0.8))


def galileo_clock():
    galileo_figure(right=(0.45, -0.4, 1.05))
    x = 1.02
    for side in (-1, 1):
        box((x + side * 0.42, -0.4, 1.15), (0.08, 0.3, 2.1), WOOD, 0.02)
    box((x, -0.4, 0.12), (1.05, 0.4, 0.14), DARK_WOOD, 0.03)
    plate([(x - 0.55, 2.2), (x + 0.55, 2.2), (x, 2.6)], 0.36, DARK_WOOD, -0.4)
    clock((x, 1.82), 0.32, 10, -0.55)
    gear((x - 0.13, 1.25), 0.2, 10, FOIL)
    gear((x + 0.2, 1.13), 0.15, 8, STEEL, turn=0.2)
    rod((x, -0.52, 1.45), (x + 0.2, -0.52, 0.5), 0.022, STEEL)
    sphere((x + 0.2, -0.52, 0.5), 0.13, FOIL, (1, 0.5, 1))
    tube([(x + 0.97 * math.sin(a), -0.5, 1.45 - 0.97 * math.cos(a) - 0.12) for a in np.linspace(-0.28, 0.28, 14)], 0.01, WHITE)


def newton_telescope():
    newton_figure(right=(0.55, -0.4, 1.25))
    low, high = Vector((0.65, -0.5, 0.95)), Vector((1.2, -0.5, 1.95))
    way = (high - low).normalized()
    rod(low, high, 0.2, ("#e9dcc0", 0, 0.5))
    for t in (0, 0.33, 1):
        at = low + (high - low) * t
        rod(at - way * 0.04, at + way * 0.04, 0.225, FOIL)
    rod(low + way * 0.85 + Vector((-0.12, -0.12, 0.06)), low + way * 0.85 + Vector((-0.36, -0.2, 0.19)), 0.06, DARK)
    sphere((0.6, -0.5, 0.68), 0.22, WOOD)
    box((0.68, -0.5, 0.4), (0.75, 0.5, 0.12), DARK_WOOD, 0.03)
    for x, z, r in ((0.55, 2.6, 0.12), (1.38, 2.55, 0.16), (-0.95, 2.45, 0.13), (-1.2, 1.7, 0.09)):
        star((x, z), r, ("#fff4b8", 0, 0.3, 0.8), 0.1)


def newton_plague():
    newton_figure(left=(-0.45, -0.5, 0.98), right=(0.45, -0.5, 0.98))
    box((0, -0.55, 0.78), (2.5, 0.7, 0.12), WOOD, 0.03)
    for x in (-1.1, 1.1):
        box((x, -0.55, 0.36), (0.12, 0.5, 0.75), DARK_WOOD, 0.02)
    for x, turn in ((-0.2, 0.15), (0.25, -0.12)):
        box((x, -0.7, 0.86), (0.4, 0.4, 0.02), PAPER, 0.0, (0.5, 0, turn))
    tube([(0.45, -0.7, 0.98), (0.6, -0.7, 1.3), (0.72, -0.7, 1.42)], 0.03, WHITE)
    # סימן האינטגרל, נר וחלון סגור
    top = [(1.1 + 0.12 * math.cos(a), -0.4, 2.45 + 0.12 * math.sin(a)) for a in np.linspace(0.1, math.pi, 12)]
    bottom = [(2.04 - x, -0.4, 3.85 - z) for x, _, z in reversed(top)]
    tube(top + bottom, 0.06, FOIL)
    cone((-0.95, -0.5, 1.02), 0.07, 0.07, 0.38, WHITE)
    sphere((-0.95, -0.5, 1.32), 0.08, ("#ffb52e", 0, 0.3, 1.6), (0.8, 0.8, 1.6))
    box((-1.05, 0.35, 2.1), (0.8, 0.1, 1.0), DARK_WOOD, 0.03)
    for x in (-1.24, -0.86):
        box((x, 0.28, 2.1), (0.34, 0.06, 0.88), GREEN, 0.02)
        for i in range(5):
            box((x, 0.23, 1.76 + i * 0.17), (0.28, 0.03, 0.04), DARK_WOOD, 0.0)


def newton_mint():
    newton_figure(left=(-0.6, -0.35, 1.1), right=(0.55, -0.35, 1.0))
    cone((-0.85, -0.5, 1.4), 0.36, 0.36, 0.09, FOIL, BACK)
    torus((-0.85, -0.55, 1.4), 0.32, 0.025, FOIL, BACK)
    apple((-0.85, -0.55, 1.36), 0.14)
    for x, n in ((0.7, 5), (1.05, 9), (1.38, 3)):
        for i in range(n):
            cone((x + 0.012 * ((i * 7) % 3 - 1), -0.5, 0.14 + i * 0.1), 0.18, 0.18, 0.08, FOIL if i % 2 else STEEL, bevel=0.015)
    for x, z in ((-1.2, 0.15), (-0.85, 0.13)):
        cone((x, -0.55, z), 0.18, 0.18, 0.08, FOIL, bevel=0.015)


def newton_apple():
    newton_figure(left=(-0.5, -0.3, 0.8), right=(0.65, -0.35, 1.35))
    rod((-1.15, 0.35, 0), (-1.0, 0.35, 2.0), 0.17, DARK_WOOD)
    rod((-1.02, 0.35, 1.6), (0.1, 0.35, 2.6), 0.09, DARK_WOOD)
    leaves = ("#3f9b3a", 0, 0.75)
    for x, z, r in ((-1.25, 2.35, 0.42), (-0.75, 2.75, 0.42), (-0.15, 2.8, 0.36), (0.4, 2.75, 0.28), (-1.4, 1.95, 0.25)):
        sphere((x, 0.35, z), r, leaves, (1, 0.6, 0.85))
    for x, z in ((-1.25, 2.1), (-0.7, 2.45), (-0.2, 2.6)):
        apple((x, 0.0, z), 0.11)
    apple((0.85, -0.45, 1.75), 0.2)
    for dx, top in ((-0.13, 2.45), (0, 2.6), (0.13, 2.45)):
        rod((0.85 + dx, -0.45, 2.1), (0.85 + dx, -0.45, top), 0.016, WHITE)


def amontons_load():
    amontons_figure(right=(0.45, -0.4, 1.0))
    for z, blocks, end in ((1.45, 1, 0.68), (0.4, 3, 0.42)):
        box((0.98, -0.45, z - 0.06), (1.05, 0.45, 0.08), DARK_WOOD, 0.02)
        for i in range(blocks):
            crate((1.2, -0.45, z + 0.13 + i * 0.27), (0.42, 0.36, 0.25))
        arrow((0.95, z + 0.1), (end, z + 0.1), 0.03 if blocks == 1 else 0.05, RED, -0.62)
    arrow((1.2, 2.35), (1.2, 1.8), 0.035, BLUE)


def amontons_area():
    amontons_figure(left=(-0.6, -0.35, 1.1), right=(0.6, -0.35, 1.1))
    for side in (-1, 1):
        box((side * 1.0, -0.45, 0.22), (1.05, 0.55, 0.12), DARK_WOOD, 0.02)
    crate((-1.05, -0.45, 0.47), (0.8, 0.4, 0.38))
    crate((1.05, -0.45, 0.68), (0.38, 0.4, 0.8))
    for x in (-1.05, 1.05):
        arrow((x - 0.24, 0.42), (x + 0.24, 0.42), 0.04, RED, -0.72)
    # סימן שווה
    for z in (2.62, 2.8):
        rod((-0.25, -0.2, z), (0.25, -0.2, z), 0.045, FOIL)


def amontons_ear():
    amontons_figure(left=(-0.6, -0.35, 1.0), right=(0.72, -0.3, 1.6))
    cone((0.95, -0.35, 1.78), 0.05, 0.3, 0.62, FOIL, (0, 1.15, 0), bevel=0.01)
    gear((-1.0, 1.35), 0.4, 12, FOIL)
    gear((-1.18, 0.62), 0.33, 10, STEEL, turn=0.16)
    gear((-0.72, 2.05), 0.26, 9, ("#b9722f", 0.9, 0.3), turn=0.1)
    gear((1.05, 0.6), 0.38, 12, ("#b9722f", 0.9, 0.3))


def amontons_water_clock():
    amontons_figure(right=(0.45, -0.4, 1.2))
    x = 1.0
    for side in (-1, 1):
        rod((x + side * 0.42, -0.45, 0.45), (x + side * 0.42, -0.45, 2.3), 0.04, WOOD)
    for z in (2.3, 1.42):
        box((x, -0.45, z), (0.95, 0.4, 0.07), WOOD, 0.02)
    for z, full in ((1.5, 0.3), (0.62, 0.55)):
        cone((x, -0.45, z + 0.36), 0.28, 0.28, 0.7, ("#d6f0fb", 0.1, 0.1))
        cone((x, -0.47, z + 0.02 + full / 2), 0.29, 0.29, full, WATER)
        for i in range(4):
            box((x + 0.1, -0.76, z + 0.12 + i * 0.15), (0.14, 0.02, 0.025), DARK, 0)
    sphere((x, -0.75, 1.34), 0.05, WATER, (0.8, 0.8, 1.3))
    plate([(x - 0.6, 0.5), (x + 0.6, 0.5), (x + 0.42, 0.22), (x - 0.42, 0.22)], 0.5, DARK_WOOD, -0.45)
    for i in range(6):
        sphere((x - 0.58 + i * 0.2, -0.7, 0.14), 0.15, WATER, (1.2, 0.7, 0.7))


def amontons_telegraph():
    amontons_figure(left=(-0.6, -0.4, 1.35), right=(0.5, -0.35, 0.95))
    rod((-0.42, -0.55, 1.55), (-0.95, -0.55, 1.75), 0.07, FOIL)
    rod((-0.9, -0.55, 1.73), (-1.2, -0.55, 1.845), 0.1, DARK_WOOD)
    for x, k, y in ((0.98, 1.0, -0.35), (-1.2, 0.5, 0.3)):
        height = 0.62 if k < 1 else 0.3
        lathe([(0.52 * math.cos(a), height * math.sin(a)) for a in np.linspace(0, math.pi / 2, 14)], GREEN, (x, y, 0.06))
        base = height
        cone((x, y, base + 0.45 * k), 0.26 * k, 0.17 * k, 0.9 * k, ("#e4d3b0", 0, 0.7))
        rod((x, y - 0.1, base + 0.8 * k), (x, y - 0.1, base + 1.75 * k), 0.045 * k, DARK_WOOD)
        top = base + 1.6 * k
        rod((x - 0.36 * k, y - 0.12, top - 0.12 * k), (x + 0.36 * k, y - 0.12, top + 0.12 * k), 0.05 * k, RED)
        rod((x - 0.36 * k, y - 0.12, top - 0.12 * k), (x - 0.5 * k, y - 0.12, top + 0.25 * k), 0.045 * k, BLUE)
        rod((x + 0.36 * k, y - 0.12, top + 0.12 * k), (x + 0.5 * k, y - 0.12, top - 0.25 * k), 0.045 * k, BLUE)
    for i in range(7):
        t = (i + 0.5) / 7
        sphere((-1.05 + 1.75 * t, 0.35, 1.95 + 0.85 * math.sin(math.pi * t)), 0.04, ("#fff4b8", 0, 0.3, 1.2))


def huygens_figure(left=REST[0], right=REST[1]):
    coat, hair = ("#1f4f66", 0, 0.5), ("#6b4426", 0, 0.7)
    body(coat, long=True)
    smile()
    # צווארון לבן רחב, שיער ארוך וגלי ושפם דק
    plate([(-0.24, 1.3), (0.24, 1.3), (0.16, 1.02), (-0.16, 1.02)], 0.06, WHITE, -0.34)
    cap(hair, 0.15, 0.13)
    clumps(hair, [(s * x, y, z, r) for s in (-1, 1) for x, y, z, r in ((0.26, -0.12, 0.42, 0.17), (0.47, -0.02, 0.22, 0.17), (0.54, 0.02, -0.02, 0.18), (0.55, 0.06, -0.27, 0.19), (0.5, 0.08, -0.52, 0.18))])
    for side in (-1, 1):
        rod(head_at(0, -0.49, -0.14), head_at(side * 0.14, -0.45, -0.17), 0.022, hair)
    arm(-1, left, coat)
    arm(1, right, coat)


def pendulum_clock(x, z, size=1.0, swing=0.3, y=-0.45):
    """שעון מטוטלת: תיבת עץ, לוח שעה ומטוטלת. z הוא מקום התלייה."""
    box((x, y, z - 0.22 * size), (0.52 * size, 0.26, 0.44 * size), DARK_WOOD, 0.03)
    clock((x, z - 0.2 * size), 0.17 * size, 3, y - 0.16)
    end = (x + 0.75 * size * math.sin(swing), y - 0.1, z - 0.42 * size - 0.75 * size * math.cos(swing))
    rod((x, y - 0.1, z - 0.42 * size), end, 0.02, STEEL)
    sphere(end, 0.11 * size, FOIL, (1, 0.45, 1))


def huygens():
    huygens_figure(right=(0.55, -0.4, 1.35))
    pendulum_clock(0.95, 1.95, 1.1)


def huygens_force():
    huygens_figure(right=(0.45, -0.4, 1.55))
    center = (0.9, -0.45, 1.95)
    torus(center, 0.5, 0.012, FOIL, (math.pi / 2, 0, 0))
    ball = (0.9 + 0.5 * math.cos(0.5), -0.45, 1.95 + 0.5 * math.sin(0.5))
    rod((0.45, -0.4, 1.55), center, 0.02, DARK_WOOD)
    rod(center, ball, 0.015, ROPE)
    sphere(ball, 0.14, RED)
    arrow((ball[0], ball[2]), (ball[0] - 0.3, ball[2] + 0.54), 0.03, BLUE, -0.55)


def huygens_saturn():
    huygens_figure((-0.55, -0.35, 1.0), (0.5, -0.35, 1.0))
    rod((-0.7, -0.45, 0.85), (-0.2, -0.45, 1.3), 0.075, FOIL)
    sphere((0.78, -0.45, 2.3), 0.3, ("#e8c27a", 0, 0.5))
    torus((0.78, -0.45, 2.3), 0.48, 0.045, ("#c9a15c", 0.3, 0.3), (0.35, -0.3, 0))
    sphere((1.22, -0.45, 1.75), 0.08, ("#f6f2e4", 0, 0.4, 0.25))


def huygens_lute():
    huygens_figure((-0.35, -0.55, 0.95), (0.4, -0.55, 0.9))
    sphere((-0.12, -0.55, 0.75), 0.32, ("#c98a4a", 0, 0.4), (1.15, 0.45, 0.95))
    sphere((-0.12, -0.71, 0.75), 0.09, DARK, (1, 0.3, 1))
    rod((0.1, -0.62, 0.86), (0.75, -0.62, 1.3), 0.06, DARK_WOOD)
    for dz in (-0.04, 0.04):
        rod((-0.3, -0.75, 0.68 + dz), (0.72, -0.7, 1.3 + dz), 0.006, WHITE)
    for x, z in ((0.85, 1.85), (1.15, 2.2)):
        sphere((x, -0.45, z), 0.09, WHITE, (1.3, 1, 0.9))
        rod((x + 0.09, -0.45, z), (x + 0.09, -0.45, z + 0.34), 0.018, WHITE)


def huygens_worlds():
    huygens_figure((-0.5, -0.4, 0.95), (0.55, -0.4, 1.1))
    box((-0.55, -0.55, 1.05), (0.45, 0.14, 0.55), BLUE, 0.03)
    for x, z, r, look in ((0.95, 2.35, 0.24, ("#3aa0e0", 0.1, 0.3)), (1.15, 1.6, 0.17, RED), (-1.05, 2.3, 0.2, ("#e8c27a", 0, 0.5))):
        sphere((x, -0.3, z), r, look)
    sphere((0.95, -0.55, 2.4), 0.09, GREEN, (1.2, 0.3, 0.8))
    for x, z in ((-1.2, 1.7), (0.45, 2.85), (1.35, 2.85)):
        sphere((x, -0.3, z), 0.035, ("#fff4b8", 0, 0.3, 1.2))


def huygens_clocks():
    huygens_figure((-0.5, -0.4, 0.95), (0.5, -0.4, 0.95))
    box((0, -0.2, 2.75), (2.7, 0.14, 0.14), WOOD, 0.02)
    pendulum_clock(-0.95, 2.7, 0.85, -0.4, -0.3)
    pendulum_clock(0.95, 2.7, 0.85, 0.4, -0.3)


# שם הקובץ (art ב־content/scientists.ts) בלי ההתחלה card-, ואיתו הציור וצבע הרקע של הקלף
CARDS = {
    "newton": (newton, "#8cc4f2"),
    "hooke": (hooke, "#9fdcae"),
    "huygens": (huygens, "#a9d4e6"),
    "huygens-force": (huygens_force, "#f6dfa0"),
    "huygens-saturn": (huygens_saturn, "#2d3a6b"),
    "huygens-lute": (huygens_lute, "#c9b6e8"),
    "huygens-worlds": (huygens_worlds, "#33407c"),
    "huygens-clocks": (huygens_clocks, "#b9d3a4"),
    "archimedes": (archimedes, "#8fd8d2"),
    "pythagoras": (pythagoras, "#c3e39a"),
    "kepler": (kepler, "#2c3566"),
    "galileo": (galileo, "#f3b9a0"),
    "einstein": (einstein, "#f7d37a"),
    "curie": (curie, "#c6b3ee"),
    "archimedes-screw": (archimedes_screw, "#a9dcef"),
    "archimedes-pi": (archimedes_pi, "#f6dfa0"),
    "archimedes-ship": (archimedes_ship, "#ffc9a3"),
    "archimedes-trap": (archimedes_trap, "#c9b6e8"),
    "pythagoras-strings": (pythagoras_strings, "#f3c3a5"),
    "pythagoras-earth": (pythagoras_earth, "#2d3a6b"),
    "pythagoras-venus": (pythagoras_venus, "#4a3f7d"),
    "pythagoras-scroll": (pythagoras_scroll, "#8a5fb5"),
    "descartes-axes": (descartes_axes, "#4d9a94"),
    "descartes-bed": (descartes_bed, "#f7d9a8"),
    "descartes-dreams": (descartes_dreams, "#33407c"),
    "descartes-book": (descartes_book, "#b9d3a4"),
    "descartes-dawn": (descartes_dawn, "#a7b6dd"),
    "galileo-medicine": (galileo_medicine, "#bfe3c8"),
    "galileo-moons": (galileo_moons, "#28305e"),
    "galileo-house": (galileo_house, "#a8d8f0"),
    "galileo-clock": (galileo_clock, "#cdb4ea"),
    "newton-telescope": (newton_telescope, "#31407a"),
    "newton-plague": (newton_plague, "#e6b98c"),
    "newton-mint": (newton_mint, "#a9d8b0"),
    "newton-apple": (newton_apple, "#bfe6f7"),
    "amontons-load": (amontons_load, "#f3d58a"),
    "amontons-area": (amontons_area, "#a5d6e8"),
    "amontons-ear": (amontons_ear, "#c8dea4"),
    "amontons-water-clock": (amontons_water_clock, "#f0bfa6"),
    "amontons-telegraph": (amontons_telegraph, "#c5b0ea"),
}
# kind: 'rare' ב־content/scientists.ts. מסגרת סגולה במקום כחולה
RARE = {"archimedes-trap", "pythagoras-scroll", "descartes-dawn", "galileo-clock", "newton-apple", "amontons-telegraph", "huygens-clocks"}
