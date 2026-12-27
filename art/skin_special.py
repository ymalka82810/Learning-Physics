"""סקינים מיוחדים: אחד לכל סט שלם של מדען, ואחד לגביע העולם. לכל אחד תמונה אחת, בלי רמות."""
import math

import numpy as np

from skin_parts import DARK, GOLD, INK, STEEL, box, cylinder, plate, rod, smooth_line, sphere, star, torus, tube, wheel
from skin_tiers import LAMP, badge, crown, line, pennant

RICH, CREAM = ("#ffc83a", 1, 0.14), ("#fbf1d2", 0, 0.5)
OAK, WALNUT = ("#b9793f", 0, 0.55), ("#6b3f1f", 0, 0.5)
RED_CLOTH = ("#c4321a", 0, 0.6)


def archimedes_ship(_):
    """ספינה יוונית עתיקה, עם מפרש ועם הבורג של ארכימדס ששואב מים."""
    plate(smooth_line([(-2.0, 1.45), (-1.75, 0.55), (-1.1, 0.15), (1.0, 0.15), (1.75, 0.5), (2.15, 0.6), (1.75, 0.95), (1.6, 1.1), (-1.5, 1.05), (-1.75, 1.6)], True), 1.1, OAK, 0, 0.12)
    for z, look in ((0.92, RED_CLOTH), (0.72, RICH)):
        tube(smooth_line([(-1.6, z + 0.08), (0, z), (1.55, z + 0.04)]), 0.05, look, -0.6)
    tube(smooth_line([(-1.8, 1.4), (-2.1, 1.95), (-1.8, 2.25), (-1.55, 2.05), (-1.72, 1.9)]), 0.09, RICH, 0)
    for r, look in ((0.17, CREAM), (0.1, ("#0a5cbd", 0.1, 0.3)), (0.05, (INK, 0, 0.3))):  # העין שעל החרטום
        cylinder((1.35, -0.58 - (0.17 - r) * 0.4, 0.62), r, 0.06, look, "y")
    rod((0.15, 0, 1.0), (0.15, 0, 3.3), 0.07, WALNUT)
    rod((-0.85, 0, 3.05), (1.15, 0, 3.05), 0.06, WALNUT)
    plate(smooth_line([(-0.8, 3.0), (1.1, 3.0), (1.3, 2.2), (1.05, 1.45), (-0.7, 1.45), (-0.55, 2.2)], True), 0.1, CREAM, -0.05, 0.02)
    for x in (-0.3, 0.75):
        tube(smooth_line([(x - 0.05, 2.95), (x + 0.12, 2.2), (x, 1.5)]), 0.06, RED_CLOTH, -0.12)
    star(0.25, 2.25, 0.3, RICH, -0.14)
    low, high = np.array([-1.75, -0.62, 0.35]), np.array([-0.45, -0.62, 1.75])  # הבורג
    rod(low, high, 0.07, STEEL)
    way = (high - low) / np.linalg.norm(high - low)
    side = np.array([-way[2], 0, way[0]])
    spiral = [low + (high - low) * t + side * 0.21 * math.cos(t * 38) + np.array([0, -0.12, 0]) * math.sin(t * 38) for t in np.linspace(0.03, 0.97, 150)]
    tube([tuple(p) for p in spiral], 0.05, RICH)
    for i in range(5):
        x = -0.15 + i * 0.35
        rod((x, -0.55, 0.85), (x - 0.35, -0.85, 0.12), 0.035, WALNUT)


def pythagoras_lyre(_):
    """נבל שהוא גם קשת: שבעה מיתרים באורכים של מספרים שלמים, ומשולש ישר זווית בבסיס."""
    for side in (-1, 1):
        tube(smooth_line([(side * 0.25, 0.75), (side * 1.0, 1.25), (side * 0.95, 2.1), (side * 0.6, 2.7), (side * 0.95, 3.15)]), 0.13, RICH, 0)
        sphere((side * 0.95, 0, 3.17), 0.18, RED_CLOTH)
    rod((-0.95, 0, 2.6), (0.95, 0, 2.6), 0.1, WALNUT)
    plate(smooth_line([(-0.6, 0.95), (0, 1.15), (0.6, 0.95), (0.45, 0.6), (-0.45, 0.6)], True), 0.45, OAK, 0, 0.08)
    for i, x in enumerate(np.linspace(-0.5, 0.5, 7)):
        rod((x * 0.7, -0.12, 0.95), (x, -0.12, 2.6), 0.022, ("#fff6dc", 0.4, 0.2, 0.7))
    rod((-0.9, -0.2, 1.75), (1.75, -0.2, 1.75), 0.065, WALNUT)
    cylinder((1.95, -0.2, 1.75), 0.23, 0.45, STEEL, "x", top=0.0)
    for dz in (-0.16, 0.16):
        box((-0.75, -0.2, 1.75 + dz), (0.5, 0.05, 0.2), ("#0a5cbd", 0, 0.5), 0.02)
    box((0, 0.1, 0.4), (0.55, 0.35, 0.6), WALNUT, 0.04)
    plate([(-0.9, 0.0), (0.95, 0.0), (0.95, 0.72)], 0.6, ("#0f8a80", 0.1, 0.35), 0, 0.03)
    tube([(-0.82, 0.05), (0.89, 0.05), (0.89, 0.65), (-0.82, 0.05)], 0.035, RICH, -0.33)
    plate([(0.72, 0.05), (0.89, 0.05), (0.89, 0.22), (0.72, 0.22)], 0.05, CREAM, -0.33, 0)


def descartes_box(_):
    """ארגז שהחזית שלו היא מערכת צירים. בלי ראשי חץ, כדי שלא ייראו ככוחות בשאלה."""
    f = -0.67
    box((0, 0, 1.05), (2.6, 1.3, 2.1), ("#0f6f68", 0.15, 0.4), 0.06)
    box((0, f, 1.05), (2.2, 0.05, 1.7), CREAM, 0.03)
    for x in np.linspace(-0.88, 0.88, 5):
        rod((x, f - 0.03, 0.25), (x, f - 0.03, 1.85), 0.012, ("#8fc9c2", 0, 0.5))
    for z in np.linspace(0.42, 1.7, 4):
        rod((-1.05, f - 0.03, z), (1.05, f - 0.03, z), 0.012, ("#8fc9c2", 0, 0.5))
    for a, b in (((-0.88, 0.25), (-0.88, 1.7)), ((-1.05, 0.42), (0.85, 0.42))):
        rod((a[0], f - 0.06, a[1]), (b[0], f - 0.06, b[1]), 0.04, DARK)
    tube([(x, 0.42 + 1.1 * ((x + 0.88) / 1.6) ** 2) for x in np.linspace(-0.88, 0.75, 30)], 0.055, RED_CLOTH, f - 0.08)
    sphere((0.28, f - 0.1, 0.42 + 1.1 * (1.16 / 1.6) ** 2), 0.12, ("#0a5cbd", 0.2, 0.2))
    for x in (-1.2, 1.2):
        for z in (0.12, 1.98):
            box((x, f - 0.02, z), (0.24, 0.1, 0.24), RICH, 0.03)


def galileo_planet(_):
    """כוכב הלכת צדק, וארבעת הירחים שגלילאו ראה סביבו."""
    c = 1.2
    sphere((0, 0, c), 1.2, ("#e5b27a", 0, 0.5))
    for z, thick, color in ((-0.72, 0.1, "#b86a3c"), (-0.32, 0.15, "#c98a55"), (0.12, 0.2, "#a8532b"), (0.55, 0.12, "#c98a55"), (0.88, 0.08, "#b86a3c")):
        r = math.sqrt(1.2**2 - z * z) - 0.03
        torus((0, 0, c + z), r, 0.055, (color, 0, 0.5), "z")
        for side in (-0.4, 0.4):
            r2 = math.sqrt(1.2**2 - (z + side * thick) ** 2) - 0.035
            torus((0, 0, c + z + side * thick), r2, 0.05, (color, 0, 0.5), "z")
    sphere((0.42, -0.98, c - 0.38), 0.24, ("#c4321a", 0, 0.45))
    sphere((0.42, -1.12, c - 0.38), 0.13, ("#ef7a4a", 0, 0.45))
    for x, z, r in ((-0.72, 0.52, 0.13), (-0.2, 0.86, 0.1), (0.72, 0.5, 0.15), (-0.62, -0.62, 0.11)):
        sphere((x, -1.05, c + z), r, ("#f6f2e4", 0, 0.4, 0.25))


def newton_apple(_):
    points = [(0.0, 0.12), (0.5, 0.0), (1.0, 0.35), (1.18, 1.0), (1.05, 1.6), (0.65, 1.95), (0.25, 1.9), (0.0, 1.72)]
    steps, profile = 64, smooth_line(points)
    import bpy

    from skin_parts import finish

    verts = [(r * math.cos(2 * math.pi * i / steps), r * math.sin(2 * math.pi * i / steps), z) for r, z in profile for i in range(steps)]
    faces = [(j * steps + i, j * steps + (i + 1) % steps, (j + 1) * steps + (i + 1) % steps, (j + 1) * steps + i) for j in range(len(profile) - 1) for i in range(steps)]
    mesh = bpy.data.meshes.new("apple")
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new("apple", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    finish(("#d5231c", 0.15, 0.12), smooth=True)
    tube(smooth_line([(0, 1.7), (0.04, 2.05), (0.2, 2.35)]), 0.07, WALNUT, 0)
    plate(smooth_line([(0.12, 2.08), (0.5, 2.42), (1.0, 2.35), (0.65, 2.02)], True), 0.08, ("#3f9b3a", 0, 0.35), -0.05, 0.02)
    sphere((-0.5, -0.86, 1.5), 0.13, ("#ffffff", 0, 0.1, 0.7))


def amontons_sled(_):
    for y in (-0.5, 0.5):
        tube(smooth_line([(-1.95, 0.08), (0.9, 0.08), (1.6, 0.18), (1.9, 0.6), (1.6, 0.85)]), 0.08, RICH, y)
        for x in (-1.4, 0, 1.0):
            box((x, y, 0.27), (0.12, 0.12, 0.34), WALNUT, 0.02)
    box((-0.2, 0, 0.48), (3.2, 1.3, 0.14), OAK)
    bricks = ("#c65a34", "#d9774c", "#b34a28")
    for row in range(4):  # אותו ערימה, על צד רחב ועל צד צר
        for i in range(4 - row % 2):
            x = -1.35 + 0.72 * i + (0.36 if row % 2 else 0)
            box((x, -0.05, 0.72 + row * 0.34), (0.68, 0.95, 0.3), (bricks[(row + i) % 3], 0, 0.7), 0.04)
    for x in (-1.0, 0.4):
        tube([(x, 0.55), (x, 2.0)], 0.05, ("#f0d9a0", 0, 0.7), -0.56)
    crown(-0.3, -0.05, 1.89, 0.24)
    sphere((1.5, -0.55, 0.85), 0.12, LAMP)


def observatory_express(color):
    """קטר המצפה: כיפה עם טלסקופ במקום תא הנהג."""
    paint, night = (color, 0.5, 0.15), ("#17285e", 0.6, 0.18)
    box((0, 0, 0.62), (4.2, 1.0, 0.2), night)
    cylinder((0.55, 0, 1.25), 0.58, 2.7, paint, "x")
    for x in (-0.5, 0.35, 1.2):
        cylinder((x, 0, 1.25), 0.61, 0.1, RICH, "x")
    cylinder((1.95, 0, 1.25), 0.5, 0.14, night, "x")
    torus((2.02, 0, 1.25), 0.4, 0.06, RICH, "x")
    sphere((2.12, 0, 1.25), 0.2, LAMP)
    cylinder((1.5, 0, 2.05), 0.17, 0.7, night, top=0.28)
    cylinder((1.5, 0, 2.5), 0.28, 0.32, RICH, top=0.48)
    box((-1.4, 0, 1.4), (1.3, 1.15, 1.45), paint)
    for x in (-1.72, -1.1):
        box((x, -0.59, 1.6), (0.42, 0.06, 0.55), ("#ffe39a", 0, 0.2, 0.9), 0.08)
    cylinder((-1.4, 0, 2.17), 0.76, 0.12, RICH)
    sphere((-1.4, 0, 2.2), 0.7, night)
    for r in (0.25, 0.5):
        tube([(-1.4 + r * math.cos(a) * 1.0, -0.72 * math.sqrt(max(0, 1 - r * r)) * math.sin(max(a, 0.01)) * 0.98, 2.2 + 0.7 * math.sin(a)) for a in np.linspace(0, math.pi, 24)], 0.025, RICH)
    rod((-1.3, -0.25, 2.55), (-0.55, -0.3, 3.2), 0.14, RICH)
    rod((-0.62, -0.3, 3.14), (-0.48, -0.3, 3.26), 0.19, STEEL)
    for x, z in ((-0.2, 1.45), (0.0, 1.1), (0.65, 1.4), (0.85, 1.1)):
        star(x, z, 0.13, RICH, -0.6)
    for x, r in ((-1.45, 0.5), (-0.3, 0.5), (0.8, 0.36), (1.6, 0.36)):
        wheel(x, -0.55, r, paint)
        torus((x, -0.7, r), r * 0.72, 0.045, RICH)
    box((-0.88, -0.78, 0.5), (1.3, 0.06, 0.1), RICH, 0.01)
    for z, x in ((0.18, 2.25), (0.34, 2.17), (0.5, 2.09)):
        box((x, 0, z), (0.3, 1.0, 0.1), RICH, 0.02)
    pennant(-2.0, 0, 2.1, 1.1)


def apple_cart(_):
    """עגלת התפוחים: פרס יעד של הכיתה. ארגז עץ על שני גלגלים, מלא תפוחים."""
    box((0, 0, 0.95), (2.9, 1.2, 0.14), WALNUT)
    for z in (1.18, 1.45):
        box((0, -0.62, z), (2.9, 0.08, 0.2), OAK, 0.03)
        box((0, 0.62, z), (2.9, 0.08, 0.2), OAK, 0.03)
    for x in (-1.45, 1.45):
        box((x, 0, 1.3), (0.1, 1.3, 0.55), OAK, 0.03)
        for y in (-0.62, 0.62):
            box((x, y, 1.35), (0.14, 0.14, 0.75), WALNUT, 0.03)
    for row, (z, count, width) in enumerate(((1.55, 8, 2.5), (1.85, 6, 1.9), (2.12, 4, 1.15), (2.36, 2, 0.45))):
        for i in range(count):
            x = -width / 2 + width * i / (count - 1)
            sphere((x, -0.3 if i % 2 == row % 2 else 0.15, z), 0.23, ("#d5331c" if (i + row) % 5 else "#e8b923", 0.15, 0.22))
    rod((0.1, -0.35, 2.5), (0.14, -0.35, 2.72), 0.03, WALNUT)
    sphere((0.27, -0.35, 2.68), 0.11, ("#3f9b3a", 0, 0.5))
    for y in (-0.78, 0.78):
        wheel(-0.2, y, 0.62, ("#c4321a", 0.2, 0.35))
        torus((-0.2, y - 0.16 if y < 0 else y + 0.16, 0.62), 0.45, 0.04, RICH)
    for y in (-0.45, 0.45):
        rod((1.4, y, 0.95), (2.45, y, 0.75), 0.07, WALNUT)
    rod((-1.2, -0.5, 0.95), (-1.35, -0.5, 0.05), 0.07, WALNUT)


def huygens_clock(_):
    """שעון המטוטלת הראשון, בתיבה שעומדת על הרצפה."""
    box((0, 0, 1.45), (1.7, 0.9, 2.9), WALNUT, 0.08)
    for z, wide in ((0.12, 2.0), (2.92, 2.0)):
        box((0, 0, z), (wide, 1.05, 0.24), OAK, 0.04)
    plate([(-1.0, 3.02), (1.0, 3.02), (0, 3.55)], 0.9, OAK, 0, 0.05)
    cylinder((0, -0.5, 2.25), 0.52, 0.08, RICH, "y")
    cylinder((0, -0.55, 2.25), 0.42, 0.06, CREAM, "y")
    for i in range(12):
        a = math.pi * i / 6
        sphere((0.33 * math.sin(a), -0.6, 2.25 + 0.33 * math.cos(a)), 0.03, (INK, 0, 0.3))
    rod((0, -0.62, 2.25), (0, -0.62, 2.55), 0.028, DARK)
    rod((0, -0.62, 2.25), (0.22, -0.62, 2.14), 0.036, DARK)
    box((0, -0.45, 0.95), (1.15, 0.06, 1.35), ("#17285e", 0.4, 0.2), 0.03)
    rod((0, -0.53, 1.6), (0.3, -0.53, 0.7), 0.035, STEEL)
    sphere((0.33, -0.55, 0.62), 0.2, RICH)
    star(0, 3.2, 0.16, RICH, -0.48)


SPECIAL = {
    "huygens-clock": (huygens_clock, None),
    "apple-cart": (apple_cart, None),
    "archimedes-ship": (archimedes_ship, None), "pythagoras-lyre": (pythagoras_lyre, None), "descartes-box": (descartes_box, None),
    "galileo-planet": (galileo_planet, None), "newton-apple": (newton_apple, None), "amontons-sled": (amontons_sled, None),
    "observatory-express-red": (observatory_express, "#c4321a"), "observatory-express-blue": (observatory_express, "#0a5cbd"),
}
