"""בונה בבלנדר את הגביעים של פרקי הסיפור קלפי המדענים והמתנה, ושומר אותם ב־public/awards.

הרצה: blender -b -P art/render_awards.py
או חלק: blender -b -P art/render_awards.py -- trophy-road card-newton
גביע נשמר כרצועה של FRAMES תמונות זו לצד זו, סיבוב שלם אחד. התמונה הראשונה היא מלפנים.
המתנה היא רצועה של GIFT_FRAMES תמונות: סגורה, ואחריה המכסה עף.
קלף נשמר בלי כיתוב, והשם והעובדה נכתבים מעליו באתר (src/me/awards.css).
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

OUT = Path(__file__).resolve().parent.parent / "public" / "awards"
# כמו ב־src/me/awards.css
FRAMES = 24
CUP = 256
CARD = (400, 600)
FRONT = (0, 0, 0)


def linear(color):
    srgb = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


def material(color, metal=0.0, rough=0.45, glow=0.0):
    key = f"{color}-{metal}-{rough}-{glow}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    rgb = (*linear(color), 1)
    shader.inputs["Base Color"].default_value = rgb
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    if glow:
        shader.inputs["Emission Color" if "Emission Color" in shader.inputs else "Emission"].default_value = rgb
        shader.inputs["Emission Strength"].default_value = glow
    return mat


def finish(look, bevel=0.0, smooth=True):
    obj = bpy.context.object
    obj.data.materials.append(material(*look))
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 3
    if smooth and not bevel:
        bpy.ops.object.shade_smooth()
    return obj


def box(center, size, look, bevel=0.04, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center, scale=size)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.context.object.rotation_euler = rotation
    return finish(look, bevel)


def cone(center, radius, top, depth, look, rotation=(0, 0, 0), bevel=0.02):
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=radius, radius2=top, depth=depth, location=center, rotation=rotation)
    return finish(look, bevel)


def sphere(center, radius, look, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=center, segments=32, ring_count=16)
    bpy.context.object.scale = scale
    return finish(look)


def torus(center, major, minor, look, rotation=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, location=center, rotation=rotation, major_segments=64)
    bpy.context.object.scale = scale
    return finish(look)


def rod(start, end, radius, look):
    a, b = Vector(start), Vector(end)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=radius, depth=(b - a).length, location=(a + b) / 2)
    bpy.context.object.rotation_mode = "QUATERNION"
    bpy.context.object.rotation_quaternion = (b - a).to_track_quat("Z", "Y")
    return finish(look, smooth=True)


def tube(points, radius, look):
    """צינור חלק שעובר בנקודות: קפיץ, ידיות וחיוכים."""
    curve = bpy.data.curves.new("tube", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.use_fill_caps = "3D", radius, True
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, at in zip(spline.points, points):
        point.co = (*at, 1)
    obj = bpy.data.objects.new("tube", curve)
    bpy.context.collection.objects.link(obj)
    curve.materials.append(material(*look))
    return obj


def plate(points, depth, look, y=0.0, bevel=0.03):
    """צורה שטוחה בעובי depth, לפי נקודות (x, z) שרואים מלפנים."""
    n = len(points)
    verts = [(x, y - depth / 2, z) for x, z in points] + [(x, y + depth / 2, z) for x, z in points]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    faces += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    mesh = bpy.data.meshes.new("plate")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("plate", mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material(*look))
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 2
    return obj


# ---------- גביעים ----------

SILVER = (("#cfd8e3", 1, 0.2), ("#f4f7fb", 1, 0.08))
GOLD = (("#f2ae22", 1, 0.2), ("#ffd766", 1, 0.08))
# צבע הפרק, כמו ב־src/story/map.css
LANDS = {"road": "#23803a", "storm": "#6a3aa8", "snow": "#0b6cb0", "village": "#b84c0a"}


def lathe(profile, look):
    """גוף סיבוב לפי חתך של (רדיוס, גובה)."""
    steps = 64
    verts = [
        (r * math.cos(2 * math.pi * i / steps), r * math.sin(2 * math.pi * i / steps), z)
        for r, z in profile
        for i in range(steps)
    ]
    faces = [
        (j * steps + i, j * steps + (i + 1) % steps, (j + 1) * steps + (i + 1) % steps, (j + 1) * steps + i)
        for j in range(len(profile) - 1)
        for i in range(steps)
    ]
    mesh = bpy.data.meshes.new("lathe")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    obj = bpy.data.objects.new("lathe", mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material(*look))
    return obj


def emblem(land, main, light):
    """מה שעומד בתוך הגביע, לפי הפרק. מתחיל בגובה 2.5."""
    color = LANDS[land]
    white, dark = ("#f4f6f7", 0, 0.35), ("#1d2a35", 0.2, 0.5)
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


def trophy(land, metals):
    main, light = metals
    color = (LANDS[land], 0.35, 0.3)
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


# ---------- קלפים ----------

SKIN, DARK = ("#f0bd93", 0, 0.6), ("#2a1a10", 0, 0.5)
GREY, WHITE_HAIR, BROWN = ("#b9c2cc", 0, 0.7), ("#f3f5f8", 0, 0.7), ("#7a4a26", 0, 0.7)
FOIL, WOOD = ("#eeb53c", 1, 0.22), ("#9a6434", 0, 0.65)
APPLE, GLASS = ("#d5331c", 0, 0.25), ("#7fc9ee", 0.1, 0.08)
HEAD = Vector((0, 0, 1.72))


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


def newton():
    coat = ("#2456b8", 0, 0.5)
    body(coat)
    smile()
    cap(GREY, 0.16, 0.14)
    clumps(GREY, [(s * x, y, z, r) for s in (-1, 1) for x, y, z, r in ((0.47, 0, 0.1, 0.19), (0.53, 0.06, -0.14, 0.18), (0.5, 0.1, -0.37, 0.17), (0.32, -0.12, 0.4, 0.17), (0.12, -0.24, 0.48, 0.16))])
    for z in (1.12, 1.0, 0.88):
        sphere((0, -0.37 - (1.12 - z) * 0.3, z), 0.04, FOIL)
    arm(-1, (-0.62, -0.25, 0.95), coat)
    arm(1, (0.62, -0.25, 0.95), coat)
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


def archimedes():
    coat = ("#f2ecdc", 0, 0.7)
    body(coat, long=True)
    rod((-0.28, -0.28, 1.25), (0.38, -0.42, 0.55), 0.07, ("#b83222", 0, 0.6))
    cap(GREY, 0.13, 0.17)
    clumps(GREY, [(s * 0.45, 0.04, z, 0.17) for s in (-1, 1) for z in (0.12, -0.1)])
    beard(GREY, 0.38)
    arm(-1, (-0.58, -0.3, 0.9), coat)
    arm(1, (0.55, -0.3, 0.85), coat)
    plate([(0.55, 0.05), (1.05, 0.05), (0.8, 0.45)], 0.3, FOIL, -0.45)
    rod((0.25, -0.45, 0.72), (1.12, -0.45, 0.3), 0.045, WOOD)
    sphere((1.02, -0.45, 0.55), 0.22, GLASS)
    torus((1.02, -0.45, 0.55), 0.22, 0.012, FOIL)


def pythagoras():
    coat = ("#2f8f63", 0, 0.5)
    body(coat, long=True)
    cap(WHITE_HAIR, 0.15, 0.13)
    torus(head_at(0, 0.02, 0.33), 0.44, 0.045, FOIL, (-0.15, 0, 0))
    beard(WHITE_HAIR, 0.45)
    arm(-1, (-0.55, -0.3, 0.85), coat)
    arm(1, (0.55, -0.35, 0.9), coat)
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


def galileo():
    coat = ("#63407f", 0, 0.5)
    body(coat, long=True)
    torus((0, 0, 1.27), 0.27, 0.075, ("#f7f7f2", 0, 0.6))
    cap(BROWN, 0.14, 0.15)
    sphere(head_at(0, -0.02, 0.49), 0.26, coat, (1.3, 1.2, 0.5))
    beard(BROWN, 0.35)
    arm(-1, (-0.55, -0.3, 1.0), coat)
    arm(1, (0.68, -0.3, 1.5), coat)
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


# שם הדמות ב־src/game/awards.ts, ואיתה צבע הרקע של הקלף
PEOPLE = {
    "newton": (newton, "#8cc4f2"),
    "hooke": (hooke, "#9fdcae"),
    "archimedes": (archimedes, "#8fd8d2"),
    "pythagoras": (pythagoras, "#c3e39a"),
    "kepler": (kepler, "#2c3566"),
    "galileo": (galileo, "#f3b9a0"),
    "einstein": (einstein, "#f7d37a"),
    "curie": (curie, "#c6b3ee"),
}

# מידות הקלף ביחידות של הסצנה: רוחב 4, גובה 6, ומרכזו בגובה 3. החלון העליון והלוח התחתון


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


def card(who):
    build, color = PEOPLE[who]
    frame(color)
    before = set(bpy.context.scene.objects)
    build()
    # הדמות עומדת בתוך החלון העליון
    bpy.context.view_layer.update()
    for obj in set(bpy.context.scene.objects) - before:
        obj.location = Vector((obj.location.x * 1.03, obj.location.y * 1.03 - 0.12, obj.location.z * 1.03 + 2.42))
        obj.scale = [obj.scale.x * 1.03, obj.scale.y * 1.03, obj.scale.z * 1.03]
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


def render_trophy(land, metals, name):
    scene = setup(CUP, CUP, 32)
    studio(scene.world, 0.9)
    sun(50, 30, 2.0)
    sun(65, -55, 1.0)
    trophy(land, metals)
    turn = bpy.data.objects.new("turn", None)
    scene.collection.objects.link(turn)
    for obj in list(scene.collection.all_objects):
        if obj.type in ("MESH", "CURVE"):
            obj.parent = turn
    aim(scene.camera, (0, 0, 2.1), (0, -1, 0.24), 4.7)
    with tempfile.TemporaryDirectory() as folder:
        frames = []
        for i in range(FRAMES):
            turn.rotation_euler.z = 2 * math.pi * i / FRAMES
            frames.append(shoot(folder, f"{name}-{i}"))
        save(np.concatenate(frames, axis=1), name, 82)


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


# ---------- מתנה ----------

# כמו ב־src/me/awards.css. התמונה הראשונה סגורה, והאחרות פתיחה
GIFT_FRAMES = 16
GIFT = 384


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
    **{f"trophy-{land}{suffix}": (render_trophy, land, metals) for land in LANDS for suffix, metals in (("", SILVER), ("-gold", GOLD))},
    **{f"card-{who}": (render_card, lambda who=who: card(who)) for who in PEOPLE},
    "card-back": (render_card, card_back),
}

wanted = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else list(JOBS)
OUT.mkdir(parents=True, exist_ok=True)
for name in wanted:
    render, *args = JOBS[name]
    render(*args, name)
    print("DONE", name, flush=True)
