"""בונה בבלנדר את הגביעים של פרקי הסיפור קלפי המדענים והמתנה, ושומר אותם ב־public/awards.

הרצה: blender -b -P art/render_awards.py
או חלק: blender -b -P art/render_awards.py -- trophy-road card-newton
מגביע נשמרת תמונה עומדת מלפנים, ועם BIG=1 גם סיבוב שלם אחד כתמונה מונפשת (צריך ffmpeg).
המתנה היא רצועה של GIFT_FRAMES תמונות: סגורה, ואחריה המכסה עף.
קלף נשמר בלי כיתוב, והשם והעובדה נכתבים מעליו באתר (src/me/awards.css).
קלף נדיר (RARE ב־people.py) מקבל צורה, מסגרת וגב משלו, ולכן לא כתוב עליו שהוא נדיר.
"""
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from feats import FEATS, HIDDEN, PICTURE_FRAMES, medal  # noqa: E402
from people import CARDS, FOIL, GLASS, RARE, apple  # noqa: E402
from shapes import box, cone, lathe, material, plate, rod, sphere, torus, tube  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "public" / "awards"
# כמו ב־src/me/awards.css
CUP = 256
# BIG=1: אותם ציורים בגדול, ל־public/awards/big, לפתיחת מתנה ולכרטיס הצף. מגביע נשמרים גם סיבוב, ל־public/awards/spin
BIG = bool(os.environ.get("BIG"))
if BIG:
    OUT = OUT / "big"
CARD = (720, 1080) if BIG else (400, 600)
FRONT = (0, 0, 0)


# ---------- גביעים ----------

SILVER = (("#cfd8e3", 1, 0.2), ("#f4f7fb", 1, 0.08))
GOLD = (("#f2ae22", 1, 0.2), ("#ffd766", 1, 0.08))
# צבע הפרק, כמו ב־src/story/map.css
LANDS = {"road": "#23803a", "storm": "#6a3aa8", "snow": "#0b6cb0", "village": "#b84c0a", "fair": "#b01e68"}
# grove הוא גביע הכיתה (המטע), שלא שייך לפרק
COLORS = {**LANDS, "grove": "#2f8f3a"}


def emblem(land, main, light):
    """מה שעומד בתוך הגביע, לפי הפרק. מתחיל בגובה 2.5."""
    color = COLORS[land]
    white, dark = ("#f4f6f7", 0, 0.35), ("#1d2a35", 0.2, 0.5)
    if land == "grove":  # עץ תפוחים קטן
        cone((0, 0, 2.75), 0.13, 0.09, 0.55, ("#7a4a22", 0, 0.6))
        for x, z, r in ((-0.33, 3.15, 0.36), (0.33, 3.15, 0.36), (0, 3.45, 0.46)):
            sphere((x, 0, z), r, ("#2f8f3a", 0.1, 0.45))
        for x, z in ((-0.42, 3.05), (0.05, 3.62), (0.44, 3.22), (-0.05, 3.2)):
            sphere((x, -0.42, z), 0.11, ("#d5331c", 0.2, 0.25))
    if land == "road":  # משאית הציוד
        box((-0.2, 0, 2.9), (0.8, 0.55, 0.55), (color, 0.2, 0.3), 0.06)
        box((0.42, 0, 2.83), (0.4, 0.55, 0.42), light, 0.1)
        box((0.5, 0, 2.93), (0.27, 0.57, 0.18), dark, 0.02)
        box((0.04, 0, 2.6), (1.25, 0.45, 0.08), dark, 0.02)
        for x in (-0.42, 0.42):
            for y in (-0.29, 0.29):
                cone((x, y, 2.54), 0.17, 0.17, 0.1, dark, (math.pi / 2, 0, 0))
                cone((x, y * 1.2, 2.54), 0.07, 0.07, 0.04, light, (math.pi / 2, 0, 0))
    if land == "storm":  # ענן וברק
        bolt = [(0.12, 3.05), (-0.3, 2.45), (-0.02, 2.45), (-0.16, 1.98), (0.36, 2.66), (0.06, 2.66), (0.3, 3.05)]
        plate([(x, z + 0.42) for x, z in bolt], 0.2, ("#ffd21f", 0.7, 0.2, 0.35))
        for x, z, r in ((-0.34, 3.55, 0.3), (0.02, 3.66, 0.42), (0.4, 3.53, 0.29)):
            sphere((x, 0, z), r, (color, 0.4, 0.25))
    if land == "snow":  # הר מושלג ופתית
        cone((-0.18, 0, 2.95), 0.62, 0.02, 0.95, (color, 0.3, 0.35), bevel=0)
        cone((-0.18, 0, 3.29), 0.21, 0.01, 0.33, white, bevel=0)
        cone((0.4, 0, 2.78), 0.38, 0.02, 0.6, light, bevel=0)
        center, flake = Vector((0.36, 0, 3.55)), ("#7fccff", 0.3, 0.3)
        for i in range(6):
            a = math.pi * i / 3
            arm = Vector((math.cos(a), 0, math.sin(a))) * 0.3
            rod(center, center + arm, 0.04, flake)
            sphere(center + arm, 0.06, flake)
    if land == "village":  # בית עם אור בחלון
        box((0, 0, 2.82), (0.82, 0.6, 0.58), white, 0.03)
        plate([(-0.56, 3.08), (0.56, 3.08), (0, 3.62)], 0.72, (color, 0.2, 0.35))
        box((0.27, 0, 3.45), (0.15, 0.15, 0.36), main, 0.02)
        for y in (-0.31, 0.31):
            box((-0.18, y, 2.76), (0.2, 0.03, 0.4), dark, 0.01)
            box((0.19, y, 2.87), (0.22, 0.03, 0.22), ("#ffd86b", 0, 0.3, 1.2), 0.01)


    if land == "fair":  # גלגל ענק
        hub = Vector((0, 0, 3.15))
        rim = ("#ffd23c", 0.6, 0.25)
        torus(tuple(hub), 0.62, 0.05, rim, (math.pi / 2, 0, 0))
        torus(tuple(hub), 0.3, 0.025, light, (math.pi / 2, 0, 0))
        for i in range(8):
            a = math.pi * i / 4 + math.pi / 8
            end = hub + Vector((math.cos(a), 0, math.sin(a))) * 0.62
            rod(hub, end, 0.025, white)
            sphere(end + Vector((0, -0.08, 0)), 0.12, (("#d5331c", "#0a5cbd", "#3f9b3a", "#f0a020")[i % 4], 0.3, 0.25))
        sphere(tuple(hub), 0.11, rim)
        for side in (-1, 1):
            rod(hub, (side * 0.42, 0, 2.4), 0.05, (color, 0.4, 0.3))


def trophy(land, metals):
    main, light = metals
    color = (COLORS[land], 0.35, 0.3)
    # בסיס בצבע הפרק ושתי טבעות
    cone((0, 0, 0.18), 0.92, 0.85, 0.36, color, bevel=0.05)
    cone((0, 0, 0.46), 0.7, 0.62, 0.22, color, bevel=0.04)
    for z, r in ((0.36, 0.83), (0.58, 0.6)):
        torus((0, 0, z), r, 0.045, light)
    lathe([(0.45, 0.56), (0.2, 0.75), (0.13, 1.0), (0.14, 1.12), (0.3, 1.2), (0.6, 1.34), (0.86, 1.7), (0.98, 2.15), (1.05, 2.55), (0.97, 2.55), (0.88, 2.2), (0.6, 1.8), (0.0, 1.66)], main)
    sphere((0, 0, 1.03), 0.22, light)
    torus((0, 0, 2.55), 1.02, 0.07, light)
    torus((0, 0, 2.02), 0.965, 0.035, color)
    for side in (-1, 1):
        points = [(side * (0.9 + 0.55 * math.sin(a)), 0, 1.98 + 0.44 * math.cos(a)) for a in np.linspace(0.15, math.pi - 0.1, 24)]
        tube(points, 0.085, light)
    # כוכב על הבטן, מלפנים ומאחור
    star = [((0.27 if i % 2 == 0 else 0.12) * math.sin(math.pi * i / 5), 1.83 + (0.27 if i % 2 == 0 else 0.12) * math.cos(math.pi * i / 5)) for i in range(10)]
    for y in (-0.9, 0.9):
        plate(star, 0.12, light, y)
    # הדמות של הפרק מוגדלת ועולה מתוך הגביע
    before = set(bpy.context.scene.objects)
    emblem(land, main, light)
    bpy.context.view_layer.update()
    for obj in set(bpy.context.scene.objects) - before:
        obj.location = Vector((obj.location.x * 1.15, obj.location.y * 1.15, (obj.location.z - 2.5) * 1.15 + 2.55))
        obj.scale = [s * 1.15 for s in obj.scale]


# מידות הקלף ביחידות של הסצנה: רוחב 4, גובה 6, ומרכזו בגובה 3. החלון העליון והלוח התחתון


def world_motion():
    """גביע העולם הראשון: המצפה שמוצאים בסוף הדרך, המפתח שלו, ואבן בצבע של כל פרק."""
    main, light = GOLD
    night, wall, dark = ("#1f3f86", 0.35, 0.25), ("#f6efe0", 0, 0.45), ("#1d2a35", 0.2, 0.5)
    cone((0, 0, 0.2), 1.5, 1.4, 0.4, ("#283a5c", 0.4, 0.3), bevel=0.06)
    torus((0, 0, 0.4), 1.38, 0.06, light)
    cone((0, 0, 0.6), 1.2, 1.05, 0.4, main, bevel=0.05)
    for i, color in enumerate(LANDS.values()):
        step = math.pi / len(LANDS)
        for a in (step * i + step / 2, step * i + step / 2 + math.pi):
            sphere((1.13 * math.cos(a), 1.13 * math.sin(a), 0.6), 0.17, (color, 0.2, 0.12, 0.25))
    cone((0, 0, 1.4), 0.82, 0.78, 1.2, wall, bevel=0.03)
    for z in (0.86, 1.95):
        torus((0, 0, z), 0.83, 0.07, light)
    for i in range(6):
        a = math.pi * i / 3 + math.pi / 6
        box((0.8 * math.cos(a), 0.8 * math.sin(a), 1.45), (0.06, 0.24, 0.45), ("#ffd86b", 0, 0.3, 1.0), 0.02, (0, 0, a))
    dome = 0.86
    lathe([(dome * math.cos(a), dome * math.sin(a)) for a in np.linspace(0, math.pi / 2, 20)], night, (0, 0, 1.97))
    for i in range(4):
        a = math.pi * i / 4
        tube([(dome * 1.01 * math.cos(t) * math.cos(a), dome * 1.01 * math.cos(t) * math.sin(a), 1.97 + dome * 1.01 * math.sin(t)) for t in np.linspace(0, math.pi, 40)], 0.025, light)
    # הטלסקופ יוצא מהכיפה, ומעליה כוכב
    low, high = Vector((0.2, -0.2, 2.45)), Vector((0.95, -0.55, 3.2))
    way = (high - low).normalized()
    rod(low, high, 0.17, main)
    rod(high - way * 0.12, high + way * 0.06, 0.22, light)
    rod(high + way * 0.05, high + way * 0.08, 0.17, GLASS)
    rod((0, 0, 2.8), (0, 0, 3.15), 0.035, light)
    points = [((0.34 if i % 2 == 0 else 0.15) * math.sin(math.pi * i / 5), 3.4 + (0.34 if i % 2 == 0 else 0.15) * math.cos(math.pi * i / 5)) for i in range(10)]
    plate(points, 0.14, ("#ffd766", 0.9, 0.12, 0.25))
    # מסלול עם כוכב לכת
    tilt = 0.3
    orbit = [(1.42 * math.cos(t), 1.42 * math.sin(t), 2.25 + tilt * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 90)]
    tube(orbit, 0.028, light)
    sphere(orbit[52], 0.16, ("#d5331c", 0.2, 0.2))
    sphere(orbit[14], 0.11, ("#7fc9ee", 0.2, 0.1))
    # המפתח מלפנים
    y = -1.02
    torus((0, y, 1.72), 0.2, 0.06, light, (math.pi / 2, 0, 0))
    rod((0, y, 1.52), (0, y, 0.88), 0.055, light)
    for z, w in ((0.93, 0.26), (1.07, 0.18)):
        box((w / 2, y, z), (w, 0.09, 0.08), light, 0.01)
    box((0, 0.8, 1.2), (0.42, 0.1, 0.72), dark, 0.04)


def rounded(x1, z1, x2, z2, r):
    points = []
    for cx, cz, start in ((x2 - r, z2 - r, 0), (x1 + r, z2 - r, 90), (x1 + r, z1 + r, 180), (x2 - r, z1 + r, 270)):
        points += [(cx + r * math.cos(math.radians(start + a)), cz + r * math.sin(math.radians(start + a))) for a in range(0, 91, 10)]
    return points


def rim(x1, z1, x2, z2, r, thick, look, y):
    points = [(x, y, z) for x, z in rounded(x1, z1, x2, z2, r)]
    tube(points + points[:1], thick, look)


def frame(color):
    plate(rounded(-1.99, 0.01, 1.99, 5.99, 0.3), 0.3, ("#283a5c", 0.5, 0.35), 0.75, 0.05)
    rim(-1.91, 0.09, 1.91, 5.91, 0.24, 0.075, FOIL, 0.58)
    for x in (-1.66, 1.66):
        for z in (0.34, 5.66):
            sphere((x, 0.55, z), 0.085, FOIL)
    # החלון שמאחורי הדמות
    plate(rounded(-1.68, 2.42, 1.68, 5.55, 0.22), 0.1, (color, 0, 0.8), 0.6, 0)
    for i in range(12):
        a = math.pi * (i + 0.5) / 12
        x, z = math.cos(a), math.sin(a)
        rod((x * 0.9, 0.53, 3.45 + z * 0.9), (x * 1.55, 0.53, 3.45 + z * 1.95), 0.022, ("#fff6dc", 0, 0.6))
    rim(-1.68, 2.42, 1.68, 5.55, 0.22, 0.055, FOIL, 0.52)
    # לוח הנייר לשם ולעובדה
    plate(rounded(-1.68, 0.34, 1.68, 2.2, 0.2), 0.12, ("#fbf1d2", 0, 0.85), 0.55, 0.02)
    rim(-1.68, 0.34, 1.68, 2.2, 0.2, 0.04, FOIL, 0.47)


def gem(x, z, r, color, y=0.2):
    """אבן חן מלוטשת בתוך טבעת זהב. הפאות נשארות חדות, ולכן היא מנצנצת."""
    torus((x, y + 0.12, z), r * 1.12, r * 0.26, FOIL, (math.pi / 2, 0, 0))
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y + 0.1, z))
    bpy.context.object.scale = (1, 0.7, 1)
    bpy.context.object.data.materials.append(material(color, 0.55, 0.08, 0.12))


def star(x, z, r, look, y, points=4, waist=0.28):
    plate([(x + (r if i % 2 == 0 else r * waist) * math.sin(math.pi * i / points), z + (r if i % 2 == 0 else r * waist) * math.cos(math.pi * i / points)) for i in range(points * 2)], 0.05, look, y, 0.008)


def arched(x1, z1, x2, z2, rise):
    """מלבן עם קשת למעלה."""
    mid, half = (x1 + x2) / 2, (x2 - x1) / 2
    top = [(mid + half * math.cos(a), z2 - rise + rise * math.sin(a)) for a in np.linspace(0, math.pi, 40)]
    return top + [(x1, z1), (x2, z1)]


def rare_body(top):
    """קלף נדיר: צורה אחרת (כתר שיוצא מהקצה העליון), מסגרת זהב מלאה ואבני חן. בלי שום כיתוב."""
    gold, deep = ("#f2ae22", 1, 0.24), ("#3a1466", 0.35, 0.35)
    plate(rounded(-1.99, 0.01, 1.99, top, 0.5), 0.3, gold, 0.75, 0.09)
    rim(-1.91, 0.09, 1.91, top - 0.08, 0.43, 0.07, FOIL, 0.58)
    # פס פנימי כהה, עם שורת נקודות זהב
    plate(rounded(-1.78, 0.22, 1.78, top - 0.21, 0.34), 0.1, deep, 0.6, 0.02)
    rim(-1.78, 0.22, 1.78, top - 0.21, 0.34, 0.045, FOIL, 0.53)
    for z in np.linspace(0.75, top - 0.75, 17):
        for x in (-1.85, 1.85):
            sphere((x, 0.56, z), 0.038, ("#fff3c4", 0.6, 0.15, 0.25))


def crown(z):
    """כתר קטן עם אבן חן במרכז, שבולט מעל הקלף."""
    plate([(-0.95, z - 0.2), (-1.02, z + 0.22), (-0.55, z + 0.03), (-0.34, z + 0.34), (0, z + 0.12), (0.34, z + 0.34), (0.55, z + 0.03), (1.02, z + 0.22), (0.95, z - 0.2)], 0.2, FOIL, 0.3, 0.035)
    for x, up in ((-1.02, 0.25), (-0.34, 0.37), (0.34, 0.37), (1.02, 0.25)):
        sphere((x, 0.28, z + up), 0.085, ("#fff3c4", 0.8, 0.12, 0.2))
    gem(0, z - 0.02, 0.2, "#e0245e", -0.02)


def rare_frame():
    rare_body(5.62)
    # החלון: שמי לילה בקשת, ומאחורי הדמות זריחה של זהב
    window = arched(-1.68, 2.42, 1.68, 5.3, 0.55)
    plate(window, 0.1, ("#2a0f55", 0, 0.7), 0.56, 0)
    hub = (0, 3.55)
    for i in range(11):
        a, w = math.pi * (i + 0.5) / 11, math.pi / 40
        ends = []
        for t in (a - w, a + w):
            c, s = math.cos(t), math.sin(t)
            far = min(1.6 / max(abs(c), 1e-6), 1.5 / max(s, 1e-6))
            ends.append((hub[0] + c * far, hub[1] + s * far))
        plate([hub, ends[0], ends[1]], 0.02, ("#c98a1c", 0.7, 0.35, 0.18), 0.5, 0)
    for r, color in ((1.0, "#ffd766"), (0.84, "#ffe9a8")):
        plate([(r * math.cos(a), hub[1] + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 60)[:-1]], 0.02, (color, 0.2, 0.5, 0.35), 0.46 - (1.0 - r) * 0.1, 0)
    for x, z, r in ((-1.38, 4.55, 0.16), (1.36, 4.7, 0.13), (-1.28, 3.35, 0.09), (1.4, 3.5, 0.15), (-0.85, 5.0, 0.09), (0.9, 5.02, 0.1), (1.2, 2.82, 0.08), (-1.42, 2.8, 0.11)):
        star(x, z, r, ("#ffffff", 0, 0.4, 0.9), 0.4)
    points = window + window[:1]
    tube([(x, 0.48, z) for x, z in points], 0.07, FOIL)
    # לוח כהה לשם ולעובדה, שהכיתוב עליו זהוב
    plate(rounded(-1.66, 0.36, 1.66, 2.2, 0.2), 0.12, ("#2a0f55", 0.1, 0.6), 0.52, 0.02)
    rim(-1.66, 0.36, 1.66, 2.2, 0.2, 0.06, FOIL, 0.45)
    rim(-1.56, 0.46, 1.56, 2.1, 0.14, 0.018, FOIL, 0.45)
    crown(5.55)
    for x, color in ((-1.66, "#1fc8e8"), (1.66, "#1fc8e8")):
        gem(x, 5.3, 0.19, color)
        gem(x, 0.36, 0.19, color)


def card(who):
    build, color = CARDS[who]
    rare = who in RARE
    rare_frame() if rare else frame(color)
    before = set(bpy.context.scene.objects)
    build()
    # הדמות עומדת בתוך החלון העליון. בקלף נדיר החלון נמוך מעט, בגלל הכתר
    size = 0.97 if rare else 1.03
    bpy.context.view_layer.update()
    for obj in set(bpy.context.scene.objects) - before:
        obj.location = Vector((obj.location.x * size, obj.location.y * size - 0.12, obj.location.z * size + 2.42))
        obj.scale = [s * size for s in obj.scale]
    # מדף שהדמות עומדת עליו
    box((0, 0.2, 2.42), (3.3, 0.75, 0.14), FOIL, 0.04)


def card_back():
    plate(rounded(-1.99, 0.01, 1.99, 5.99, 0.3), 0.3, ("#283a5c", 0.5, 0.35), 0.75, 0.05)
    rim(-1.91, 0.09, 1.91, 5.91, 0.24, 0.075, FOIL, 0.58)
    rim(-1.6, 0.4, 1.6, 5.6, 0.2, 0.035, FOIL, 0.58)
    for i in range(3):
        a = math.pi * i / 3
        points = [(1.3 * math.cos(t) * math.cos(a) - 0.45 * math.sin(t) * math.sin(a), 0.4, 3 + 1.3 * math.cos(t) * math.sin(a) + 0.45 * math.sin(t) * math.cos(a)) for t in np.linspace(0, 2 * math.pi, 90)]
        tube(points, 0.035, FOIL)
        sphere(points[11 + i * 29], 0.13, GLASS)
    apple((0, 0.35, 3), 0.42)
    for x in (-1.2, 1.2):
        for z in (0.9, 5.1):
            plate([(x + (0.24 if i % 2 == 0 else 0.09) * math.sin(math.pi * i / 4), z + (0.24 if i % 2 == 0 else 0.09) * math.cos(math.pi * i / 4)) for i in range(8)], 0.08, FOIL, 0.55)


def card_back_rare():
    """הגב של קלף נדיר: אותה צורה עם כתר, ואטום זהב סביב אבן חן במקום התפוח."""
    rare_body(5.62)
    plate(rounded(-1.62, 0.38, 1.62, 5.26, 0.24), 0.1, ("#2a0f55", 0.2, 0.55), 0.54, 0.02)
    rim(-1.62, 0.38, 1.62, 5.26, 0.24, 0.05, FOIL, 0.47)
    middle = 2.82
    for i in range(16):
        a = 2 * math.pi * i / 16
        c, z = math.cos(a), math.sin(a)
        rod((c * 0.55, 0.46, middle + z * 0.55), (c * 1.45, 0.46, middle + z * (2.2 if i % 2 == 0 else 1.55)), 0.022, FOIL)
    for i in range(3):
        a = math.pi * i / 3
        points = [(1.3 * math.cos(t) * math.cos(a) - 0.45 * math.sin(t) * math.sin(a), 0.4, middle + 1.3 * math.cos(t) * math.sin(a) + 0.45 * math.sin(t) * math.cos(a)) for t in np.linspace(0, 2 * math.pi, 90)]
        tube(points, 0.045, FOIL)
        gem(points[11 + i * 29][0], points[11 + i * 29][2], 0.12, "#1fc8e8", 0.2)
    gem(0, middle, 0.46, "#e0245e", 0.0)
    for x in (-1.1, 1.1):
        for z in (0.95, 4.7):
            star(x, z, 0.27, FOIL, 0.45)
    crown(5.55)
    for x in (-1.66, 1.66):
        gem(x, 5.3, 0.19, "#1fc8e8")
        gem(x, 0.36, 0.19, "#1fc8e8")


# ---------- צילום ----------


def studio(world, strength):
    """רצועות אור בסביבה, כדי שהמתכת תנצנץ כשהיא מסתובבת."""
    tree = world.node_tree
    coords = tree.nodes.new("ShaderNodeTexCoord")
    noise = tree.nodes.new("ShaderNodeTexWave")
    noise.inputs["Scale"].default_value = 0.55
    noise.inputs["Distortion"].default_value = 2.0
    tree.links.new(coords.outputs["Generated"], noise.inputs["Vector"])
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    stops = [(0, 0.25), (0.35, 0.45), (0.55, 0.9), (0.8, 0.6), (1, 2.2)]
    elements = ramp.color_ramp.elements
    while len(elements) < len(stops):
        elements.new(0.5)
    for element, (at, v) in zip(elements, stops):
        element.position, element.color = at, (v, v, v * 1.04, 1)
    tree.links.new(noise.outputs["Fac"], ramp.inputs[0])
    background = tree.nodes["Background"]
    tree.links.new(ramp.outputs[0], background.inputs[0])
    background.inputs[1].default_value = strength


def setup(width, height, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    bpy.ops.object.camera_add()
    scene.camera = bpy.context.object
    scene.camera.data.type = "ORTHO"
    return scene


def aim(camera, target, direction, scale):
    direction = Vector(direction).normalized()
    camera.location = Vector(target) + direction * 20
    camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    camera.data.ortho_scale = scale


def sun(x, z, energy):
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(x), 0, math.radians(z)))
    bpy.context.object.data.energy = energy
    bpy.context.object.data.angle = 0.3


def shoot(folder, name):
    png = f"{folder}/{name}.png"
    bpy.context.scene.render.filepath = png
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(png)
    w, h = image.size
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return pixels.reshape(h, w, 4)


def save(pixels, name, quality):
    h, w = pixels.shape[:2]
    out = bpy.data.images.new("out", w, h, alpha=True)
    out.pixels.foreach_set(pixels.ravel())
    out.filepath_raw, out.file_format = str(OUT / f"{name}.webp"), "WEBP"
    out.save(quality=quality)


def render_trophy(build, name, size=CUP, middle=2.1, view=4.7):
    scene = setup(*((size * 3,) * 2 if BIG else (size, size)), 32)
    studio(scene.world, 0.9)
    sun(50, 30, 2.0)
    sun(65, -55, 1.0)
    build()
    turn = bpy.data.objects.new("turn", None)
    scene.collection.objects.link(turn)
    for obj in list(scene.collection.all_objects):
        if obj.type in ("MESH", "CURVE"):
            obj.parent = turn
    aim(scene.camera, (0, 0, middle), (0, -1, 0.24), view)
    with tempfile.TemporaryDirectory() as folder:
        if BIG:
            save(shoot(folder, name), name, 86)
            spin(scene, turn, folder, name)
            return
        # התמונה העומדת לאוסף: קטנה ונטענת מהר. הסיבוב נבנה רק עם BIG=1
        (OUT / "still").mkdir(exist_ok=True)
        save(shoot(folder, name), f"still/{name}", 86)


def spin(scene, turn, folder, name):
    """סיבוב אחד שלם, חלק וחד, ל־public/awards/spin. מתנגן פעם אחת ונעצר כשהגביע פונה קדימה."""
    scene.render.resolution_x = scene.render.resolution_y = SPIN
    scene.cycles.samples = 24
    for i in range(SPIN_FRAMES + 1):  # התמונה האחרונה היא שוב הקדמית
        turn.rotation_euler.z = 2 * math.pi * i / SPIN_FRAMES
        scene.render.filepath = f"{folder}/spin-{i:03}.png"
        bpy.ops.render.render(write_still=True)
    target = OUT.parent / "spin"
    target.mkdir(exist_ok=True)
    frames = ["-framerate", str(SPIN_FPS), "-i", f"{folder}/spin-%03d.png"]
    webp = ["-c:v", "libwebp_anim", "-pix_fmt", "yuva420p", "-quality", "80", "-loop", "1"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", *frames, *webp, str(target / f"{name}.webp")], check=True)


def render_card(build, name):
    scene = setup(*CARD, 40)
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.85, 0.9, 1, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    sun(52, 28, 2.2)
    sun(70, -45, 0.7)
    build()
    aim(scene.camera, (0, 0, 3), (0, -1, 0), 6.02)
    with tempfile.TemporaryDirectory() as folder:
        save(shoot(folder, name), name, 88)


def render_flat(build, name, size, middle, view):
    """תמונה אחת מלפנים, במתכת שמנצנצת כמו הגביעים."""
    size = size * 2 if BIG else size
    scene = setup(size, size, 64)
    studio(scene.world, 0.9)
    sun(50, 30, 2.0)
    sun(65, -55, 1.0)
    build()
    aim(scene.camera, (0, 0, middle), (0, -1, 0.0), view)
    with tempfile.TemporaryDirectory() as folder:
        save(shoot(folder, name), name, 86)


# ---------- מתנה ----------

# כמו ב־src/me/awards.css. התמונה הראשונה סגורה, והאחרות פתיחה
GIFT_FRAMES = 16
GIFT = 512
SPIN, SPIN_FRAMES, SPIN_FPS = 640, 60, 24


def gift():
    """קופסה עם סרט ופפיון. מחזיר את חלקי המכסה ואת מה שמתפרץ מבפנים."""
    red, lid_red, ribbon = ("#c4321a", 0.15, 0.3), ("#dd4a2e", 0.15, 0.28), ("#f5b833", 0.85, 0.22)
    box((0, 0, 0.7), (1.9, 1.9, 1.4), red, 0.08)
    for size in ((0.4, 1.94, 1.42), (1.94, 0.4, 1.42)):
        box((0, 0, 0.71), size, ribbon, 0.02)
    # מה שרואים כשהמכסה עף: שפה אדומה ופנים זוהר. כשהקופסה סגורה הוא בתוך המכסה
    box((0, 0, 1.41), (1.66, 1.66, 0.025), ("#ffd86b", 0, 0.4, 1.3), 0.0)
    before = set(bpy.context.scene.objects)
    box((0, 0, 1.56), (2.14, 2.14, 0.4), lid_red, 0.08)
    for size in ((0.42, 2.18, 0.42), (2.18, 0.42, 0.42)):
        box((0, 0, 1.57), size, ribbon, 0.02)
    for side in (-1, 1):  # שתי לולאות ושני זנבות
        loop = [(side * 0.72 * math.sin(a / 2) ** 2, side * 0.12 * math.sin(a), 1.8 + 0.34 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 48)]
        tube(loop, 0.1, ribbon)
        tube([(0, 0, 1.82), (side * 0.45, -0.55, 1.83), (side * 0.6, -1.05, 1.8), (side * 0.66, -1.12, 1.5)], 0.08, ribbon)
    sphere((0, 0, 1.84), 0.2, ribbon, (1.1, 1.1, 0.8))
    lid = [o for o in set(bpy.context.scene.objects) - before]
    colors = ("#ffd766", "#7fc9ee", "#8fe08a", "#ff8fb0", "#ffffff")
    sparks = []
    for i in range(26):
        a, spread, height = i * 2.4, 0.35 + (i * 7 % 10) / 10, 1.2 + (i * 3 % 11) / 6
        star = sphere((0, 0, 1.0), 0.07 + (i % 3) * 0.03, (colors[i % len(colors)], 0.2, 0.3, 0.9))
        sparks.append((star, Vector((math.cos(a) * spread, math.sin(a) * spread, height))))
    return lid, sparks


def render_gift(name):
    scene = setup(GIFT, GIFT, 72)
    studio(scene.world, 0.8)
    sun(48, 32, 2.0)
    sun(65, -55, 0.9)
    lid, sparks = gift()
    hinge = bpy.data.objects.new("hinge", None)
    scene.collection.objects.link(hinge)
    hinge.location = (0, 0, 1.6)
    bpy.context.view_layer.update()
    for obj in lid:
        obj.parent = hinge
        obj.matrix_parent_inverse = hinge.matrix_world.inverted()
    aim(scene.camera, (0, 0, 1.75), (0.5, -1, 0.55), 4.9)
    with tempfile.TemporaryDirectory() as folder:
        frames = []
        for i in range(GIFT_FRAMES):
            t = i / (GIFT_FRAMES - 1)
            up = 1 - (1 - t) ** 2
            hinge.location = (-0.45 * up, 0.3 * up, 1.6 + 1.75 * up)
            hinge.rotation_euler = (-0.5 * up, -0.65 * up, 0.5 * up)
            for spark, target in sparks:
                spark.hide_render = i == 0
                spark.location = Vector((0, 0, 1.1)).lerp(target + Vector((0, 0, 1.3)), up)
                spark.scale = [0.3 + up] * 3
            frames.append(shoot(folder, f"{name}-{i}"))
        save(np.concatenate(frames, axis=1), name, 80)


JOBS = {
    "gift": (render_gift,),
    **{f"trophy-{land}{suffix}": (render_trophy, lambda land=land, metals=metals: trophy(land, metals)) for land in LANDS for suffix, metals in (("", SILVER), ("-gold", GOLD))},
    **{f"card-{who}": (render_card, lambda who=who: card(who)) for who in CARDS},
    **{f"medal-{who}-{metal}": (lambda build, name: render_flat(build, name, 256, 0.27, 3.0), lambda who=who, metal=metal: medal(*FEATS[who], metal)) for who in FEATS for metal in ("bronze", "silver", "gold")},
    **{f"medal-{who}": (lambda build, name: render_flat(build, name, 256, 0.27, 3.0), lambda who=who: medal(*HIDDEN[who], "hidden")) for who in HIDDEN},
    **{f"frame-{who}": (lambda build, name: render_flat(build, name, 320, 0, 3.0), build) for who, build in PICTURE_FRAMES.items()},
    "world-motion": (lambda build, name: render_trophy(build, name, 320, 1.8, 4.3), world_motion),
    "card-back": (render_card, card_back),
    "card-back-rare": (render_card, card_back_rare),
    "class-cup": (render_trophy, lambda: trophy("grove", GOLD)),
}

wanted = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else list(JOBS)
OUT.mkdir(parents=True, exist_ok=True)
for name in wanted:
    render, *args = JOBS[name]
    render(*args, name)
    print("DONE", name, flush=True)
