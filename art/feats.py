"""המדליות של ההישגים והמסגרות לתמונה. הצילום ב־render_awards.py. רואים אותן מלפנים, והמרכז ב־(0, 0)."""
import math

import numpy as np

from people import GLASS, apple
from shapes import box, cone, lathe, plate, rod, sphere, torus, tube

FACE = (math.pi / 2, 0, 0)
WHITE, DARK, RED = ("#f6f4ec", 0, 0.4), ("#1d2a35", 0.2, 0.5), ("#d5331c", 0.1, 0.25)
FOIL = ("#ffd766", 1, 0.12)

# המתכת של המדליה, השפה שלה, והצבע של הרקע
METALS = {
    "bronze": (("#b9672f", 1, 0.28), ("#e59a5c", 1, 0.15)),
    "silver": (("#c3ccd8", 1, 0.25), ("#f4f7fb", 1, 0.1)),
    "gold": (("#f9b926", 0.45, 0.3), ("#ffd766", 0.85, 0.12)),
    "hidden": (("#6d2aa6", 0.7, 0.25), ("#ffd766", 1, 0.08)),
}


def star(x, z, size, look, y, depth=0.12):
    plate([(x + size * (1 if i % 2 == 0 else 0.45) * math.sin(math.pi * i / 5), z + size * (1 if i % 2 == 0 else 0.45) * math.cos(math.pi * i / 5)) for i in range(10)], depth, look, y, 0.015)


def arrow(start, end, look, y, thick=0.07):
    (x1, z1), (x2, z2) = start, end
    length = math.hypot(x2 - x1, z2 - z1)
    ux, uz = (x2 - x1) / length, (z2 - z1) / length
    neck = (x2 - ux * thick * 3.2, z2 - uz * thick * 3.2)
    rod((x1, y, z1), (neck[0], y, neck[1]), thick, look)
    plate([(neck[0] - uz * thick * 2.4, neck[1] + ux * thick * 2.4), (x2, z2), (neck[0] + uz * thick * 2.4, neck[1] - ux * thick * 2.4)], thick * 1.7, look, y, 0.01)


Y = -0.3  # הסמל עומד מעט לפני המדליה


def days():  # כדור מתגלגל
    sphere((0.2, Y, 0), 0.38, ("#1aa9dc", 0.1, 0.2))
    tube([(0.2 + 0.39 * math.cos(a), Y - 0.02, 0.39 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 40)], 0.03, WHITE)
    for z, x in ((0.24, -0.3), (0, -0.42), (-0.24, -0.3)):
        rod((x, Y, z), (x - 0.28, Y, z), 0.045, WHITE)


def smooth():  # מזחלת על קרח
    box((0, Y, -0.46), (1.25, 0.16, 0.1), ("#bfe9ff", 0.1, 0.1), 0.03)
    tube([(-0.55, Y, -0.32), (0.4, Y, -0.32), (0.56, Y, -0.24), (0.6, Y, -0.08)], 0.045, DARK)
    for x in (-0.3, 0.25):
        rod((x, Y, -0.32), (x, Y, -0.1), 0.04, DARK)
    box((-0.04, Y, -0.05), (0.9, 0.22, 0.1), ("#a8652f", 0, 0.5), 0.02)
    box((-0.08, Y, 0.2), (0.5, 0.26, 0.4), RED, 0.05)
    box((-0.08, Y, 0.2), (0.1, 0.28, 0.42), FOIL, 0.01)


def aim():  # מטרה וחץ
    for r, look, y in ((0.62, RED, 0.02), (0.44, WHITE, -0.03), (0.27, RED, -0.08), (0.11, FOIL, -0.13)):
        cone((0, Y + y, 0), r, r, 0.08, look, FACE, 0.01)
    rod((0.02, Y - 0.2, 0.02), (0.62, Y - 0.3, 0.56), 0.045, DARK)
    for a in (0, 0.12):
        plate([(0.5 + a, 0.52 + a), (0.72 + a, 0.8 + a), (0.8 + a, 0.7 + a), (0.6 + a, 0.46 + a)], 0.05, WHITE, Y - 0.3, 0.01)


def orchard():
    for x, z, r in ((-0.33, -0.2, 0.3), (0.33, -0.2, 0.3), (0, 0.22, 0.34)):
        apple((x, Y, z), r)


def reaction():  # שני חצים הפוכים
    arrow((-0.5, 0.22), (0.62, 0.22), RED, Y, 0.1)
    arrow((0.5, -0.22), (-0.62, -0.22), ("#0b6cb0", 0.1, 0.25), Y, 0.1)


def spy():  # זכוכית מגדלת
    cone((-0.12, Y, 0.12), 0.4, 0.4, 0.05, ("#d8f1ff", 0.1, 0.05), FACE, 0)
    torus((-0.12, Y - 0.03, 0.12), 0.42, 0.075, DARK, FACE)
    rod((0.2, Y, -0.2), (0.6, Y, -0.6), 0.1, ("#a8652f", 0, 0.4))
    for a, b in (((-0.3, 0.3), (0.06, -0.06)), ((-0.3, -0.06), (0.06, 0.3))):
        rod((a[0], Y - 0.05, a[1]), (b[0], Y - 0.05, b[1]), 0.05, RED)


def painter():  # גרף ועיפרון
    arrow((-0.55, -0.5), (-0.55, 0.6), WHITE, Y, 0.045)
    arrow((-0.55, -0.5), (0.65, -0.5), WHITE, Y, 0.045)
    tube([(x, Y - 0.05, -0.42 + 0.75 * ((x + 0.5) / 0.75) ** 2) for x in np.linspace(-0.5, 0.2, 24)], 0.05, RED)
    tip, end = (0.22, 0.24), (0.62, 0.72)
    rod((tip[0] + 0.1, Y - 0.12, tip[1] + 0.12), (end[0], Y - 0.12, end[1]), 0.09, ("#ffc52e", 0, 0.35))
    rod((tip[0], Y - 0.1, tip[1]), (tip[0] + 0.1, Y - 0.12, tip[1] + 0.12), 0.045, DARK)


def seer():  # דגל במקום שניחשו
    tube([(x, Y, -0.38 + 0.75 * (1 - (x / 0.62) ** 2)) for x in np.linspace(-0.62, 0.36, 24)], 0.03, WHITE)
    sphere((-0.06, Y - 0.04, 0.36), 0.13, ("#1aa9dc", 0.1, 0.2))
    box((0, Y, -0.48), (1.3, 0.14, 0.1), ("#23803a", 0, 0.5), 0.02)
    rod((0.36, Y - 0.05, -0.45), (0.36, Y - 0.05, 0.42), 0.04, DARK)
    plate([(0.37, 0.42), (0.78, 0.25), (0.37, 0.06)], 0.06, RED, Y - 0.05, 0.01)


def collector():  # שלושה קלפים
    for i, (a, look) in enumerate(((0.42, ("#23803a", 0.1, 0.4)), (0, ("#0b6cb0", 0.1, 0.4)), (-0.42, RED))):
        x, z, y = -0.42 * a / 0.42 * 0.85, 0.02 - abs(a) * 0.2, Y - 0.02 - 0.07 * (1 if i == 1 else 0) - 0.03 * i
        box((x, y, z), (0.5, 0.05, 0.78), FOIL, 0.03, (0, -a, 0))
        box((x, y - 0.03, z), (0.41, 0.03, 0.69), look, 0.02, (0, -a, 0))
        star(x, z, 0.13, FOIL, y - 0.06, 0.05)


def mars():
    sphere((-0.08, Y, -0.08), 0.42, ("#d8622f", 0, 0.7))
    for x, z, r in ((-0.25, 0.08, 0.09), (0.05, -0.2, 0.12), (0.02, 0.14, 0.06)):
        sphere((x, Y - 0.36, z), r, ("#a8431c", 0, 0.8), (1, 0.35, 1))
    # החלק התחתון של המסלול עובר לפני הכוכב, והעליון מאחוריו
    tube([(0.7 * math.cos(t) - 0.02, -0.15 - 0.75 * max(0, -math.sin(t)), 0.32 * math.cos(t) + 0.17 * math.sin(t) - 0.02) for t in np.linspace(0, 2 * math.pi, 90)], 0.022, WHITE)
    box((0.5, Y - 0.2, 0.42), (0.16, 0.16, 0.16), FOIL, 0.02, (0, 0.4, 0))
    for side in (-1, 1):
        box((0.5 + side * 0.2, Y - 0.2, 0.42 - side * 0.08), (0.2, 0.03, 0.12), ("#1f5fd0", 0.3, 0.2), 0.01, (0, 0.4, 0))


def stubborn():  # דגל על הפסגה
    cone((0, Y + 0.05, -0.12), 0.62, 0.02, 0.86, ("#5d7288", 0.1, 0.5), bevel=0)
    cone((0, Y + 0.05, 0.18), 0.21, 0.01, 0.3, WHITE, bevel=0)
    rod((0, Y, 0.3), (0, Y, 0.72), 0.03, FOIL)
    plate([(0.01, 0.72), (0.36, 0.6), (0.01, 0.48)], 0.05, RED, Y, 0.01)
    tube([(x, Y - 0.62 + abs(z) * 0.3, z) for x, z in ((-0.42, -0.5), (0.3, -0.36), (-0.2, -0.16), (0.12, 0.02))], 0.03, FOIL)


def proud():  # התפוח של ניוטון עם כתר
    apple((0, Y, -0.12), 0.46)
    crown = [(-0.34, 0.3), (-0.42, 0.68), (-0.18, 0.48), (0, 0.78), (0.18, 0.48), (0.42, 0.68), (0.34, 0.3)]
    plate(crown, 0.14, FOIL, Y - 0.12)
    for x, z in ((-0.42, 0.7), (0, 0.8), (0.42, 0.7)):
        sphere((x, Y - 0.12, z), 0.06, RED)


def secret():  # סימן שאלה
    points = [(0.3 * math.cos(a), Y, 0.25 + 0.27 * math.sin(a)) for a in np.linspace(math.pi * 0.95, -math.pi * 0.35, 30)]
    tube(points + [(0.02, Y, -0.06), (0, Y, -0.22)], 0.085, FOIL)
    sphere((0, Y, -0.47), 0.1, FOIL)


# הצבע של הסרט, והסמל
FEATS = {
    "days": (days, "#1aa9dc"), "smooth": (smooth, "#0b6cb0"), "aim": (aim, "#c4321a"),
    "orchard": (orchard, "#23803a"), "reaction": (reaction, "#6a3aa8"), "spy": (spy, "#b84c0a"),
    "painter": (painter, "#d18a00"), "seer": (seer, "#23803a"), "collector": (collector, "#283a5c"),
}
HIDDEN = {"mars": (mars, "#b84c0a"), "stubborn": (stubborn, "#283a5c"), "proud": (proud, "#23803a"), "secret": (secret, "#3a3f4a")}


def medal(build, ribbon, metal):
    main, light = METALS[metal]
    for side in (-1, 1):
        plate([(side * 0.12, 0.6), (side * 0.62, 0.6), (side * 0.95, 1.75), (side * 0.45, 1.75)], 0.08, (ribbon, 0, 0.5), 0.25, 0.01)
        plate([(side * 0.31, 0.6), (side * 0.43, 0.6), (side * 0.76, 1.75), (side * 0.64, 1.75)], 0.1, WHITE, 0.24, 0.01)
    cone((0, 0, 0), 1.0, 1.0, 0.2, main, FACE, 0.05)
    torus((0, -0.09, 0), 0.94, 0.085, light, FACE)
    for i in range(36):
        a = 2 * math.pi * i / 36
        sphere((0.8 * math.cos(a), -0.11, 0.8 * math.sin(a)), 0.028, light)
    if metal == "gold":  # קרניים סביב הזהב
        for i in range(16):
            a = 2 * math.pi * i / 16
            u, v = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
            plate([(u[0] * 0.98 + v[0] * 0.1, u[1] * 0.98 + v[1] * 0.1), (u[0] * 1.2, u[1] * 1.2), (u[0] * 0.98 - v[0] * 0.1, u[1] * 0.98 - v[1] * 0.1)], 0.1, light, 0.03, 0.01)
    build()


# ---------- מסגרות ----------
# התמונה היא עיגול ברדיוס 0.94, והמסגרת מתחילה ב־0.93 (src/me/me.css)


def around(count, turn=0.0):
    for i in range(count):
        a = math.pi / 2 + turn + 2 * math.pi * i / count
        yield i, a, math.cos(a), math.sin(a)


def ring(radius, thick, look, y=0.0):
    torus((0, y, 0), radius, thick, look, FACE)


def frame_archimedes():
    ring(0.99, 0.05, FOIL)
    for turn, look in ((0, ("#0b7fc4", 0.1, 0.12)), (math.pi / 9, ("#7fd4f5", 0.1, 0.1))):
        wave = [((1.13 + 0.055 * math.sin(9 * a + turn * 9)) * math.cos(a), -0.05, (1.13 + 0.055 * math.sin(9 * a + turn * 9)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 220)]
        tube(wave, 0.055, look)
    for i, _, x, z in around(6):
        sphere((1.3 * x, -0.05, 1.3 * z), 0.075 if i % 2 else 0.1, ("#5cc4f0", 0.1, 0.08))


def frame_pythagoras():
    ring(0.99, 0.05, FOIL)
    ring(1.13, 0.085, ("#b84c0a", 0.05, 0.4))
    for i, a, x, z in around(8):
        u, v, c = (x, z), (-z, x), 1.17
        plate([(c * u[0] - 0.14 * v[0] - 0.07 * u[0], c * u[1] - 0.14 * v[1] - 0.07 * u[1]), (c * u[0] + 0.16 * v[0] - 0.07 * u[0], c * u[1] + 0.16 * v[1] - 0.07 * u[1]), (c * u[0] - 0.14 * v[0] + 0.2 * u[0], c * u[1] - 0.14 * v[1] + 0.2 * u[1])], 0.1, FOIL if i % 2 else WHITE, -0.1, 0.015)


def frame_descartes():
    ring(0.99, 0.05, FOIL)
    ring(1.12, 0.075, ("#0f8a80", 0.1, 0.35))
    for i, a, x, z in around(24):
        rod((1.05 * x, -0.07, 1.05 * z), (1.2 * x, -0.07, 1.2 * z), 0.016, WHITE)
    for i, a, x, z in around(4):
        arrow((1.02 * x, 1.02 * z), (1.45 * x, 1.45 * z), RED if i % 2 else ("#1f5fd0", 0.1, 0.25), -0.12, 0.05)


def frame_galileo():
    ring(0.99, 0.05, FOIL)
    ring(1.13, 0.095, ("#1b2f73", 0.3, 0.3))
    for i, a, x, z in around(14, 0.2):
        star(1.13 * x, 1.13 * z, 0.045, WHITE, -0.12, 0.04)
    sphere((0, -0.15, 1.2), 0.22, ("#e0a368", 0, 0.5))
    for z in (1.13, 1.27):
        tube([(0.215 * math.cos(t), -0.15 - 0.2 * math.sin(t), z) for t in np.linspace(0, math.pi, 20)], 0.022, ("#a8431c", 0, 0.6))
    for a, r in ((0.5, 0.09), (0.95, 0.07), (-0.55, 0.08), (-1.05, 0.1)):  # ארבעת הירחים
        sphere((1.25 * math.sin(a), -0.15, 1.25 * math.cos(a)), r, ("#e9e6da", 0, 0.5))


def frame_newton():
    ring(0.99, 0.05, FOIL)
    for turn in (0, math.pi):  # שני ענפים שזורים
        tube([((1.12 + 0.05 * math.sin(6 * a + turn)) * math.cos(a), -0.02 - 0.04 * math.cos(6 * a + turn), (1.12 + 0.05 * math.sin(6 * a + turn)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 200)], 0.04, ("#7a4a22", 0, 0.6))
    for i, a, x, z in around(18, 0.17):
        tilt, r = a + (0.7 if i % 2 else -0.7), 1.14
        u, v = (math.cos(tilt), math.sin(tilt)), (-math.sin(tilt), math.cos(tilt))
        plate([(r * x, r * z), (r * x + 0.12 * u[0] + 0.06 * v[0], r * z + 0.12 * u[1] + 0.06 * v[1]), (r * x + 0.26 * u[0], r * z + 0.26 * u[1]), (r * x + 0.12 * u[0] - 0.06 * v[0], r * z + 0.12 * u[1] - 0.06 * v[1])], 0.04, ("#2f9a45", 0, 0.45), -0.08, 0.01)
    for i, a, x, z in around(5):
        apple((1.17 * x, -0.2, 1.17 * z), 0.15)


def frame_amontons():
    ring(0.99, 0.05, FOIL)
    for i, a, x, z in around(16):
        box((1.14 * x, 0, 1.14 * z), (0.38, 0.16, 0.2), ("#a8652f" if i % 2 else "#d39a5b", 0, 0.55), 0.03, (0, -(a - math.pi / 2), 0))
    for i, a, x, z in around(4, math.pi / 4):
        t = (-z, x)
        c = (1.14 * x, 1.14 * z)
        arrow((c[0] - 0.2 * t[0], c[1] - 0.2 * t[1]), (c[0] + 0.24 * t[0], c[1] + 0.24 * t[1]), RED, -0.18, 0.045)


def frame_world():
    """מסילה סביב התמונה, וקטר למעלה."""
    for i, a, x, z in around(30):
        box((1.13 * x, 0.05, 1.13 * z), (0.09, 0.08, 0.36), ("#7a4a22", 0, 0.6), 0.02, (0, -(a - math.pi / 2), 0))
    for r in (1.03, 1.22):
        ring(r, 0.035, FOIL, -0.04)
    for color, a in (("#23803a", 0.9), ("#6a3aa8", 2.1), ("#0b6cb0", -2.1), ("#b84c0a", -0.9)):
        sphere((1.13 * math.sin(a), -0.12, 1.13 * math.cos(a)), 0.1, (color, 0.2, 0.12, 0.25))
    box((-0.13, -0.2, 1.3), (0.2, 0.18, 0.3), RED, 0.03)
    box((0.1, -0.2, 1.24), (0.34, 0.18, 0.18), RED, 0.05)
    box((-0.13, -0.2, 1.46), (0.26, 0.2, 0.05), DARK, 0.01)
    box((-0.13, -0.3, 1.34), (0.1, 0.02, 0.11), ("#ffe9a0", 0, 0.3, 0.8), 0.01)
    cone((0.19, -0.2, 1.38), 0.035, 0.055, 0.12, DARK)
    for x in (-0.16, 0.02, 0.2):
        cone((x, -0.3, 1.13), 0.07, 0.07, 0.05, FOIL, FACE, 0.01)


def frame_gold():
    """מסגרת של הישג זהב. סימטרית, כי היא מסתובבת באתר."""
    ring(1.0, 0.06, ("#ffd766", 1, 0.08))
    ring(1.13, 0.07, ("#f2ae22", 1, 0.2))
    for i, a, x, z in around(24):
        u, v = (x, z), (-z, x)
        far = 1.42 if i % 3 == 0 else 1.29
        plate([(1.15 * u[0] + 0.09 * v[0], 1.15 * u[1] + 0.09 * v[1]), (far * u[0], far * u[1]), (1.15 * u[0] - 0.09 * v[0], 1.15 * u[1] - 0.09 * v[1])], 0.08, ("#ffd766", 1, 0.1), 0.03, 0.01)
    for i, a, x, z in around(8):
        sphere((1.07 * x, -0.12, 1.07 * z), 0.065, (("#d5331c", "#1aa9dc")[i % 2], 0.2, 0.08, 0.3))


def leaves(count, turn, r, look, y=-0.08):
    for i, a, x, z in around(count, turn):
        tilt = a + (0.8 if i % 2 else -0.8)
        u, v = (math.cos(tilt), math.sin(tilt)), (-math.sin(tilt), math.cos(tilt))
        plate([(r * x, r * z), (r * x + 0.12 * u[0] + 0.07 * v[0], r * z + 0.12 * u[1] + 0.07 * v[1]), (r * x + 0.27 * u[0], r * z + 0.27 * u[1]), (r * x + 0.12 * u[0] - 0.07 * v[0], r * z + 0.12 * u[1] - 0.07 * v[1])], 0.05, look, y, 0.01)


def frame_grove_sprout():
    """יעד ראשון של המטע: שריג צעיר עם עלים ושני תפוחים."""
    ring(0.99, 0.05, FOIL)
    ring(1.11, 0.05, ("#4a9b3c", 0, 0.5))
    leaves(12, 0.1, 1.11, ("#7fca4f", 0, 0.45))
    for i, a, x, z in around(2, math.pi * 0.72):
        apple((1.16 * x, -0.2, 1.16 * z), 0.13)


def frame_grove_tree():
    """אותה מסגרת אחרי שדרוג: עץ פורח."""
    ring(0.99, 0.05, FOIL)
    for turn in (0, math.pi):
        tube([((1.12 + 0.05 * math.sin(7 * a + turn)) * math.cos(a), -0.02 - 0.04 * math.cos(7 * a + turn), (1.12 + 0.05 * math.sin(7 * a + turn)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 220)], 0.05, ("#7a4a22", 0, 0.6))
    leaves(26, 0, 1.15, ("#2f9a45", 0, 0.45))
    leaves(16, 0.19, 1.04, ("#7fca4f", 0, 0.45), -0.12)
    for i, a, x, z in around(10, 0.3):
        for k in range(5):
            b = 2 * math.pi * k / 5
            sphere((1.22 * x + 0.055 * math.cos(b), -0.18, 1.22 * z + 0.055 * math.sin(b)), 0.045, ("#ffd5e5", 0, 0.5, 0.2))
        sphere((1.22 * x, -0.22, 1.22 * z), 0.035, ("#ffcc33", 0, 0.4, 0.3))
    for i, a, x, z in around(5):
        apple((1.15 * x, -0.24, 1.15 * z), 0.14)


def frame_huygens():
    ring(0.99, 0.05, FOIL)
    ring(1.14, 0.09, ("#1f4f66", 0.3, 0.3))
    for i, a, x, z in around(12, 0.26):
        rod((1.06 * x, -0.14, 1.06 * z), (1.22 * x, -0.14, 1.22 * z), 0.022, WHITE)
    sphere((0, -0.15, 1.22), 0.2, ("#e8c27a", 0, 0.5))
    torus((0, -0.15, 1.22), 0.32, 0.03, ("#c9a15c", 0.3, 0.3), (0.5, -0.3, 0))
    for side in (-1, 1):  # שתי מטוטלות בתחתית, בכיוונים הפוכים
        rod((side * 0.25, -0.2, -0.98), (side * 0.55, -0.2, -1.25), 0.025, FOIL)
        sphere((side * 0.57, -0.2, -1.27), 0.13, FOIL, (1, 0.5, 1))


PICTURE_FRAMES = {
    "huygens": frame_huygens,
    "archimedes": frame_archimedes, "pythagoras": frame_pythagoras, "descartes": frame_descartes, "galileo": frame_galileo,
    "newton": frame_newton, "amontons": frame_amontons, "world-motion": frame_world, "gold": frame_gold,
    "grove-sprout": frame_grove_sprout, "grove-tree": frame_grove_tree,
}
