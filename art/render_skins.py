"""בונה את הסקינים בבלנדר ושומר אותם ב־public/skins.

הרצה: blender -b -P art/render_skins.py
או סקין אחד: blender -b -P art/render_skins.py -- treasure-sled
לכל סקין נשמרות שבע תמונות, אחת לכל רמה: name.webp ואחריה name-2.webp עד name-7.webp
"""
import math
import sys
import tempfile
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

OUT = Path(__file__).resolve().parent.parent / "public" / "skins"
WIDTH = 480
# אותם צבעים כמו החצים והכיתובים בשאלות, ב־src/engine/scene.ts
RED, BLUE = "#c4321a", "#0a5cbd"


# הרמות מעל הראשונה, כל אחת עשויה מחומר אחר: צבע ראשי, צבע לעיטורים וסוג. הסדר כמו TIER_NAMES ב־content/items.ts
LEVELS = {
    2: ("#b06a35", "#e3a372", "bronze"),
    3: ("#d9dde1", "#f6f8fa", "silver"),
    4: ("#f5b833", "#ffdc75", "gold"),
    5: ("#04934c", "#2fd588", "emerald"),
    6: ("#c2bbae", "#e9e4da", "platinum"),
    7: ("#cfeeff", "#ffffff", "diamond"),
}
# הרמה שמציירים עכשיו
TIER = 1
# בכלי שיש לו גרסה אדומה וגרסה כחולה צבע הגוף נשאר, כדי שעדיין ייבדלו
KEEP = None


def linear_rgb(color):
    srgb = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


def substance(color, kind):
    """מתכת מלוטשת או אבן חן עם פאות."""
    key = f"{color}-{kind}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")

    def node(type, **settings):
        made = tree.nodes.new(type)
        for name, value in settings.items():
            setattr(made, name, value)
        return made

    def math3(operation, a, b=None):
        made = node("ShaderNodeVectorMath", operation=operation)
        for socket, value in zip(made.inputs, (a, b)):
            if value is None:
                continue
            if isinstance(value, tuple):
                socket.default_value = value
            else:
                tree.links.new(value, socket)
        return made.outputs[0]

    geometry = node("ShaderNodeNewGeometry")
    position, normal = geometry.outputs["Position"], geometry.outputs["Normal"]
    # מטים את הנורמל לפי המקום, כדי שגם משטח שטוח ישקף רצועות אור ולא צבע אחיד
    tilt = math3("MULTIPLY", math3("SUBTRACT", position, (0, 0, 1.3)), (0.2, 0, 0.28))
    normal = math3("ADD", normal, tilt)
    base = (*linear_rgb(color), 1)
    shader.inputs["Base Color"].default_value = base
    shader.inputs["Metallic"].default_value = 1
    shader.inputs["Roughness"].default_value = {"bronze": 0.24, "silver": 0.05, "gold": 0.1, "platinum": 0.2}.get(kind, 0.03)

    def noise(scale, stretch=(1, 1, 1)):
        made = node("ShaderNodeTexNoise")
        made.inputs["Scale"].default_value = scale
        made.inputs["Detail"].default_value = 3
        tree.links.new(math3("MULTIPLY", position, stretch), made.inputs["Vector"])
        return made

    def shade(factor, stops):
        ramp = node("ShaderNodeValToRGB")
        elements = ramp.color_ramp.elements
        while len(elements) < len(stops):
            elements.new(0.5)
        for element, (at, value) in zip(elements, stops):
            element.position, element.color = at, value
        tree.links.new(factor, ramp.inputs[0])
        return ramp.outputs[0]

    def times(rgb, k):
        return (*[min(1, c * k) for c in rgb[:3]], 1)

    if kind == "bronze":  # ארד ישן: כתמים כהים וקצת ירוקת
        stops = [(0.34, (0.06, 0.16, 0.11, 1)), (0.46, times(base, 0.55)), (0.62, base)]
        tree.links.new(shade(noise(2.2).outputs["Fac"], stops), shader.inputs["Base Color"])
    if kind == "platinum":  # מוברש: פסים אופקיים דקים
        streaks = noise(1.0, (0.6, 14, 14)).outputs["Fac"]
        tree.links.new(shade(streaks, [(0.35, times(base, 0.6)), (0.65, times(base, 1.15))]), shader.inputs["Base Color"])
    if kind in ("emerald", "diamond"):
        cells = node("ShaderNodeTexVoronoi")
        cells.inputs["Scale"].default_value = 3.6
        tree.links.new(position, cells.inputs["Vector"])
        random = cells.outputs["Color"]
        # לכל פאה כיוון משלה
        normal = math3("ADD", normal, math3("MULTIPLY", math3("SUBTRACT", random, (0.5, 0.5, 0.5)), (1.3, 0.5, 1.3)))
        split = node("ShaderNodeSeparateColor")
        tree.links.new(random, split.inputs[0])
        if kind == "emerald":
            stops = [(0.1, times(base, 0.12)), (0.45, times(base, 0.6)), (0.75, base), (0.95, (0.45, 1, 0.65, 1))]
        else:
            stops = [(0.1, (0.18, 0.32, 0.5, 1)), (0.35, times(base, 0.8)), (0.6, (1, 1, 1, 1)), (0.75, (0.85, 0.65, 1, 1)), (0.9, (0.6, 1, 0.95, 1))]
        tone = shade(split.outputs[0], stops)
        tree.links.new(tone, shader.inputs["Base Color"])
        # אור מתוך האבן
        tree.links.new(tone, shader.inputs["Emission Color"])
        glow = shade(split.outputs[1], [(0.55, (0, 0, 0, 1)), (0.95, (1, 1, 1, 1))])
        strength = node("ShaderNodeMath", operation="MULTIPLY")
        tree.links.new(glow, strength.inputs[0])
        strength.inputs[1].default_value = 0.7 if kind == "diamond" else 0.45
        tree.links.new(strength.outputs[0], shader.inputs["Emission Strength"])
    tree.links.new(math3("NORMALIZE", normal), shader.inputs["Normal"])
    return mat


def material(color, metal=0.0, rough=0.4):
    # צבעים כהים (גלגלים, מסגרות) וזכוכית נשארים, כדי שהצורה תישאר ברורה
    if TIER > 1 and color not in (KEEP, "#1d2a35", "#eaf7fb", "#bfe3f3"):
        main, trim, kind = LEVELS[TIER]
        return substance(trim if color in ("#e0a92e", "#9aa7b2", "#f4f6f7", "#fff3c0") else main, kind)
    if TIER > 1 and color == "#1d2a35" and KEEP:
        return substance(LEVELS[TIER][0], LEVELS[TIER][2])
    key = f"{color}-{metal}-{rough}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    linear = linear_rgb(color)
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*linear, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    return mat


GOLD, STEEL, DARK = ("#e0a92e", 0.6, 0.3), ("#9aa7b2", 0.6, 0.35), ("#1d2a35", 0.2, 0.5)
WOOD, DARK_WOOD = ("#a8713a", 0, 0.7), ("#6e4522", 0, 0.7)


def finish(look, bevel=0.0, smooth=False):
    obj = bpy.context.object
    obj.data.materials.append(material(*look))
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 3
    if smooth:
        bpy.ops.object.shade_smooth()
    return obj


def box(center, size, look, bevel=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center, scale=size)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(look, bevel)


def cylinder(center, radius, depth, look, axis="z", top=None):
    rotation = {"x": (0, math.pi / 2, 0), "y": (math.pi / 2, 0, 0), "z": (0, 0, 0)}[axis]
    bpy.ops.mesh.primitive_cone_add(
        vertices=48, radius1=radius, radius2=radius if top is None else top, depth=depth, location=center, rotation=rotation
    )
    return finish(look, 0.02)


def sphere(center, radius, look):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=center)
    return finish(look, smooth=True)


def wheel(x, y, radius, color):
    cylinder((x, y, radius), radius, 0.12, STEEL, "y")
    cylinder((x, y - 0.04, radius), radius * 0.8, 0.12, color, "y")
    cylinder((x, y - 0.08, radius), radius * 0.25, 0.12, GOLD, "y")


# כל דגם פונה לכיוון x החיובי, ועומד על z = 0. המצלמה מסתכלת מהצד של y השלילי.


def steam_train(color):
    paint = (color, 0.1, 0.35)
    box((0, 0, 0.62), (4.2, 1.0, 0.2), DARK)
    cylinder((0.55, 0, 1.25), 0.58, 2.7, paint, "x")
    for x in (-0.5, 0.35, 1.2):
        cylinder((x, 0, 1.25), 0.6, 0.09, GOLD, "x")
    cylinder((1.95, 0, 1.25), 0.5, 0.14, DARK, "x")
    cylinder((1.5, 0, 2.05), 0.17, 0.7, DARK, top=0.3)
    cylinder((1.5, 0, 2.42), 0.33, 0.1, GOLD)
    sphere((0.4, 0, 1.8), 0.27, GOLD)
    box((-1.45, 0, 1.55), (1.15, 1.15, 1.75), GOLD if TIER > 1 else paint)
    box((-1.45, -0.56, 1.85), (0.66, 0.08, 0.6), ("#eaf7fb", 0, 0.15))
    box((-1.45, 0, 2.5), (1.45, 1.4, 0.14), DARK)
    cylinder((2.1, 0, 1.75), 0.13, 0.25, ("#fff3c0", 0, 0.2), "x")
    for x, r in ((-1.45, 0.5), (-0.3, 0.5), (0.8, 0.36), (1.6, 0.36)):
        wheel(x, -0.55, r, paint)
    box((-0.88, -0.74, 0.5), (1.3, 0.06, 0.09), STEEL, 0.01)
    for z, x in ((0.18, 2.25), (0.34, 2.17), (0.5, 2.09)):
        box((x, 0, z), (0.3, 1.0, 0.1), GOLD, 0.02)


def treasure_sled(_):
    for y in (-0.5, 0.5):
        box((-0.2, y, 0.07), (3.5, 0.12, 0.12), STEEL, 0.03)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.45, minor_radius=0.07, location=(1.5, y, 0.5), rotation=(math.pi / 2, 0, 0)
        )
        ring = finish(STEEL, smooth=True)
        # משאירים רק את הרבע הקדמי של הטבעת, שהוא הקצה המתעקל של המגלש
        keep = {v.index for v in ring.data.vertices if v.co.x > -0.02 and (ring.matrix_world @ v.co).z < 0.6}
        mesh = bmesh.new()
        mesh.from_mesh(ring.data)
        mesh.verts.ensure_lookup_table()
        bmesh.ops.delete(mesh, geom=[v for v in mesh.verts if v.index not in keep], context="VERTS")
        mesh.to_mesh(ring.data)
        mesh.free()
        for x in (-1.4, 0, 1.1):
            box((x, y, 0.27), (0.12, 0.12, 0.34), DARK_WOOD, 0.02)
    box((-0.15, 0, 0.48), (3.1, 1.3, 0.14), WOOD)
    box((-0.15, 0, 0.98), (2.3, 1.05, 0.86), DARK_WOOD)
    cylinder((-0.15, 0, 1.4), 0.535, 2.34, WOOD, "x")
    for x in (-1.05, 0.75):
        box((x, 0, 0.98), (0.17, 1.12, 0.88), GOLD, 0.02)
        cylinder((x, 0, 1.4), 0.56, 0.17, GOLD, "x")
    box((-0.15, -0.55, 1.4), (2.32, 0.06, 0.12), GOLD, 0.02)
    box((-0.15, -0.58, 1.3), (0.36, 0.1, 0.42), GOLD, 0.04)
    cylinder((-0.15, -0.64, 1.28), 0.06, 0.06, DARK, "y")


def race_car(_):
    body, white = (RED, 0.2, 0.25), ("#f4f6f7", 0, 0.3)
    box((0, 0, 0.5), (3.9, 1.3, 0.34), body, 0.12)
    box((-0.35, 0, 0.82), (2.3, 1.1, 0.42), body, 0.18)
    box((1.75, 0, 0.36), (0.9, 1.45, 0.12), DARK, 0.04)
    box((0.35, 0, 1.1), (0.12, 0.9, 0.34), ("#bfe3f3", 0, 0.1), 0.05)
    sphere((-0.15, 0, 1.22), 0.3, white)
    box((-0.02, -0.12, 1.24), (0.42, 0.5, 0.14), DARK, 0.05)
    for y in (-0.5, 0.5):
        box((-1.7, y, 1.02), (0.12, 0.08, 0.6), DARK, 0.02)
    box((-1.75, 0, 1.36), (0.7, 1.5, 0.1), body, 0.03)
    # עיגול לבן בצד, כמו מקום למספר
    cylinder((-0.65, -0.55, 0.84), 0.24, 0.06, white, "y")
    box((0.55, -0.66, 0.5), (1.5, 0.03, 0.1), GOLD, 0.01)
    for x in (-1.2, 1.2):
        cylinder((x, -0.68, 0.44), 0.44, 0.34, DARK, "y")
        cylinder((x, -0.84, 0.44), 0.24, 0.06, STEEL, "y")
        cylinder((x, -0.88, 0.44), 0.08, 0.06, GOLD, "y")


def fire_truck(_):
    body, white = (RED, 0.1, 0.35), ("#f4f6f7", 0, 0.4)
    glass = ("#bfe3f3", 0, 0.1)
    box((0, 0, 0.55), (4.4, 1.3, 0.2), DARK)
    box((-0.7, 0, 1.3), (2.95, 1.35, 1.35), body, 0.06)
    box((1.5, 0, 1.4), (1.35, 1.35, 1.55), body, 0.16)
    box((1.55, -0.68, 1.72), (0.8, 0.06, 0.55), glass, 0.04)
    box((2.17, 0, 1.72), (0.06, 1.1, 0.55), glass, 0.04)
    box((-0.7, -0.69, 0.98), (2.95, 0.03, 0.16), white, 0.01)
    for x in (-1.65, -0.7, 0.25):
        box((x, -0.68, 1.5), (0.8, 0.05, 0.62), STEEL, 0.04)
    box((1.5, 0, 2.24), (0.5, 0.9, 0.16), ("#0a5cbd", 0, 0.2), 0.05)
    # סולם על הגג
    for z in (2.12, 2.42):
        box((-0.75, -0.4, z), (3.1, 0.08, 0.08), white, 0.01)
    for i in range(9):
        box((-2.15 + i * 0.35, -0.4, 2.27), (0.07, 0.07, 0.3), white, 0.01)
    for x in (-1.5, 1.35):
        cylinder((x, -0.6, 0.46), 0.46, 0.3, DARK, "y")
        cylinder((x, -0.75, 0.46), 0.26, 0.06, STEEL, "y")


def double_decker(_):
    body, white = (RED, 0.1, 0.35), ("#f4f6f7", 0, 0.4)
    glass = ("#bfe3f3", 0, 0.1)
    box((0, 0, 1.45), (4.4, 1.3, 2.3), body, 0.22)
    box((0, 0, 2.66), (4.2, 1.34, 0.14), white, 0.05)
    box((0, -0.67, 1.45), (4.3, 0.03, 0.14), white, 0.01)
    for z, xs in ((2.08, (-1.7, -0.9, -0.1, 0.7, 1.55)), (0.98, (-1.7, -0.9, -0.1, 0.7))):
        for x in xs:
            box((x, -0.67, z), (0.62, 0.05, 0.6), glass, 0.05)
    # דלת ושמשה קדמית
    box((1.6, -0.67, 0.92), (0.55, 0.05, 1.05), glass, 0.04)
    box((2.2, 0, 2.08), (0.05, 1.1, 0.6), glass, 0.04)
    box((2.2, 0, 1.05), (0.05, 1.1, 0.7), glass, 0.04)
    cylinder((2.2, -0.45, 0.55), 0.11, 0.08, ("#fff3c0", 0, 0.2), "x")
    for x in (-1.45, 1.15):
        cylinder((x, -0.62, 0.45), 0.45, 0.3, DARK, "y")
        cylinder((x, -0.78, 0.45), 0.26, 0.06, STEEL, "y")
        cylinder((x, -0.82, 0.45), 0.08, 0.06, GOLD, "y")


def biplane(_):
    body, white = (RED, 0.1, 0.35), ("#f4f6f7", 0, 0.4)
    cylinder((-0.1, 0, 1.2), 0.5, 2.6, body, "x")
    cylinder((1.4, 0, 1.2), 0.5, 0.4, STEEL, "x", top=0.42)
    cylinder((-1.9, 0, 1.2), 0.14, 1.0, body, "x", top=0.5)
    sphere((1.65, 0, 1.2), 0.16, GOLD)
    # מדחף
    box((1.72, -0.06, 1.2), (0.08, 0.12, 1.5), DARK_WOOD, 0.03)
    # שתי כנפיים ותומכים ביניהן
    for z in (0.68, 2.15):
        box((0.35, 0, z), (1.15, 2.6, 0.13), white, 0.05)
    for x in (0.0, 0.7):
        rod((x, -0.9, 0.7), (x, -0.9, 2.12), 0.05, DARK)
    # זנב
    box((-2.15, 0, 1.75), (0.55, 0.1, 0.85), body, 0.08)
    box((-2.1, 0, 1.25), (0.6, 1.3, 0.09), white, 0.03)
    # תא הטייס
    sphere((-0.45, 0, 1.75), 0.24, ("#f4f6f7", 0, 0.3))
    box((-0.05, 0, 1.75), (0.08, 0.5, 0.25), ("#bfe3f3", 0, 0.1), 0.02)
    for y in (-0.55, 0.55):
        rod((0.45, y * 0.6, 0.8), (0.55, y, 0.25), 0.05, DARK)
        cylinder((0.55, y, 0.25), 0.25, 0.14, DARK, "y")


def bow(_):
    # קשת עומדת על כן, מתוחה עם חץ שפונה ימינה
    arc = [(-0.2 + 1.15 * math.cos(a), 1.55 + 1.45 * math.sin(a)) for a in np.linspace(-1.25, 1.25, 22)]
    for (x1, z1), (x2, z2) in zip(arc, arc[1:]):
        rod((x1, 0, z1), (x2, 0, z2), 0.11, WOOD)
    for end in (arc[0], arc[-1]):
        sphere((end[0], 0, end[1]), 0.15, GOLD)
        rod((end[0], 0, end[1]), (-1.0, 0, 1.55), 0.025, DARK)
    rod((-1.0, 0, 1.55), (1.75, 0, 1.55), 0.06, DARK_WOOD)
    cylinder((1.95, 0, 1.55), 0.22, 0.45, STEEL, "x", top=0.0)
    for dz in (-0.17, 0.17):
        box((-0.8, 0, 1.55 + dz), (0.55, 0.04, 0.2), (RED, 0, 0.5), 0.02)
    box((0.95, 0, 1.55), (0.22, 0.3, 0.6), (BLUE, 0.1, 0.4), 0.05)
    rod((0.95, 0, 1.3), (0.95, 0, 0.1), 0.1, DARK_WOOD)
    box((0.85, 0, 0.1), (1.5, 0.9, 0.2), DARK_WOOD)


def ball(_):
    sphere((0, 0, 1.2), 1.2, (RED, 0.05, 0.3))
    for rotation in ((0, 0, 0), (math.pi / 2, 0, 0.5)):
        bpy.ops.mesh.primitive_torus_add(major_radius=1.19, minor_radius=0.09, location=(0, 0, 1.2), rotation=rotation)
        finish(("#f4f6f7", 0, 0.3), smooth=True)
    sphere((0.35, -1.15, 1.55), 0.22, GOLD)


def elevator(_):
    # הקיר האחורי והמסגרת. החזית פתוחה, כדי שהגוף שבתוכה ייראה
    box((0, 0.4, 1.7), (3.4, 0.12, 3.2), ("#f3e7cf", 0, 0.7))
    for x in (-1.75, 1.75):
        box((x, 0, 1.7), (0.18, 0.9, 3.4), DARK_WOOD)
    box((0, 0, 3.42), (3.7, 0.9, 0.2), GOLD)
    box((0, 0, 0.1), (3.7, 0.9, 0.2), DARK_WOOD)
    for x in (-1.3, -0.65, 0, 0.65, 1.3):
        box((x, 0.3, 1.7), (0.05, 0.05, 3.1), STEEL, 0.01)
    box((0, 0.28, 1.35), (3.3, 0.1, 0.1), GOLD, 0.02)


def crate(_):
    box((0, 0, 1.05), (2.6, 1.3, 2.1), WOOD)
    for z in (0.14, 1.96):
        box((0, -0.68, z), (2.6, 0.08, 0.28), DARK_WOOD, 0.02)
    for x in (-1.16, 1.16):
        box((x, -0.69, 1.05), (0.28, 0.08, 2.1), DARK_WOOD, 0.02)
    rod((-1.0, -0.69, 0.3), (1.0, -0.69, 1.8), 0.11, DARK_WOOD)
    for x in (-1.16, 1.16):
        for z in (0.14, 1.96):
            sphere((x, -0.75, z), 0.09, STEEL)


def cart(_):
    box((0, 0, 0.85), (3.4, 1.3, 0.18), DARK_WOOD)
    for x, w, h, look in ((-0.95, 1.2, 1.0, (BLUE, 0, 0.6)), (0.3, 1.1, 0.75, WOOD), (1.3, 0.6, 0.55, (RED, 0, 0.6))):
        box((x, 0, 0.95 + h / 2), (w, 1.0, h), look, 0.12)
    rod((-1.65, 0, 0.9), (-2.1, 0, 2.0), 0.07, STEEL)
    for x in (-1.1, 1.1):
        wheel(x, -0.68, 0.42, WOOD)


def city_bike(_):
    frame, bag = (BLUE, 0.1, 0.35), (RED, 0, 0.55)
    for x in (-1.3, 1.3):
        for radius, look in ((0.85, DARK), (0.72, STEEL)):
            bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=0.08 if look == DARK else 0.035, location=(x, 0, 0.93), rotation=(math.pi / 2, 0, 0))
            finish(look, smooth=True)
        for a in range(4):
            rod((x - 0.72 * math.cos(a * 0.785), 0, 0.93 - 0.72 * math.sin(a * 0.785)), (x + 0.72 * math.cos(a * 0.785), 0, 0.93 + 0.72 * math.sin(a * 0.785)), 0.015, STEEL)
    seat, crank, head = (-0.55, 0, 1.95), (-0.1, 0, 0.93), (0.95, 0, 1.9)
    for a, b in ((crank, seat), (crank, head), (seat, head), ((-1.3, 0, 0.93), crank), ((-1.3, 0, 0.93), seat), (head, (1.3, 0, 0.93)), (head, (0.85, 0, 2.35))):
        rod(a, b, 0.07, frame)
    box((-0.6, 0, 2.08), (0.55, 0.3, 0.14), DARK_WOOD, 0.06)
    rod((0.85, -0.3, 2.35), (0.85, 0.3, 2.35), 0.06, DARK)
    cylinder((-0.1, -0.15, 0.93), 0.24, 0.06, GOLD, "y")
    box((-1.35, 0, 2.0), (0.8, 0.55, 0.55), bag, 0.1)
    box((-1.35, -0.29, 2.05), (0.5, 0.04, 0.3), ("#f4f6f7", 0, 0.4), 0.02)


def kick_scooter(_):
    deck = (BLUE, 0.1, 0.35)
    box((0, 0, 0.55), (2.5, 0.65, 0.18), deck, 0.08)
    box((-0.1, 0, 0.67), (1.9, 0.5, 0.06), DARK, 0.02)
    rod((1.25, 0, 0.6), (1.55, 0, 0.45), 0.09, deck)
    rod((1.55, 0, 0.45), (1.15, 0, 2.95), 0.08, STEEL)
    rod((1.15, -0.45, 2.95), (1.15, 0.45, 2.95), 0.07, DARK)
    box((1.34, 0, 1.9), (0.22, 0.3, 0.5), deck, 0.07)
    cylinder((1.42, -0.18, 1.98), 0.08, 0.06, ("#fff3c0", 0, 0.2), "y")
    box((-1.45, 0, 0.86), (0.5, 0.45, 0.1), (RED, 0.1, 0.4), 0.04)
    for x in (-1.45, 1.55):
        wheel(x, -0.1, 0.4, DARK)


def vintage_motorcycle(_):
    body = (RED, 0.2, 0.3)
    for x in (-1.45, 1.45):
        wheel(x, -0.15, 0.68, DARK)
        for a, b in zip(range(20, 161, 20), range(40, 181, 20)):
            rod((x + 0.82 * math.cos(math.radians(a)), 0, 0.68 + 0.82 * math.sin(math.radians(a))), (x + 0.82 * math.cos(math.radians(b)), 0, 0.68 + 0.82 * math.sin(math.radians(b))), 0.07, body)
    box((-0.1, 0, 0.85), (1.2, 0.6, 0.75), STEEL, 0.18)
    for z in (0.65, 0.85, 1.05):
        box((-0.1, -0.33, z), (0.8, 0.08, 0.08), DARK, 0.01)
    sphere((0.35, 0, 1.6), 0.48, body)
    box((-0.75, 0, 1.55), (1.15, 0.45, 0.22), DARK_WOOD, 0.1)
    rod((1.45, -0.25, 0.68), (0.95, -0.25, 2.1), 0.09, STEEL)
    rod((0.95, -0.4, 2.1), (0.75, -0.4, 2.35), 0.07, DARK)
    sphere((1.3, 0, 1.85), 0.25, GOLD)
    rod((0.2, -0.38, 0.55), (-2.0, -0.38, 0.55), 0.11, GOLD)


def tugboat(_):
    hull, white = (RED, 0.1, 0.35), ("#f4f6f7", 0, 0.4)
    glass = ("#bfe3f3", 0, 0.1)
    box((-0.2, 0, 0.55), (3.7, 1.3, 0.85), hull, 0.3)
    cylinder((1.65, 0, 0.55), 0.6, 0.85, hull, "z")
    box((-0.1, 0, 1.0), (4.1, 1.36, 0.14), DARK, 0.04)
    box((0.1, 0, 1.65), (1.7, 1.0, 1.15), white, 0.12)
    for x in (-0.4, 0.15, 0.7):
        box((x, -0.52, 1.85), (0.4, 0.05, 0.45), glass, 0.03)
    box((0.1, 0, 2.3), (1.95, 1.15, 0.16), (BLUE, 0.1, 0.4), 0.05)
    cylinder((-1.15, 0, 1.75), 0.33, 1.4, (BLUE, 0.1, 0.4), "z")
    cylinder((-1.15, 0, 2.5), 0.36, 0.2, DARK, "z")
    for x in (-1.5, -0.3, 0.9):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.09, location=(x, -0.72, 0.62), rotation=(math.pi / 2, 0, 0))
        finish(DARK, smooth=True)
    rod((1.55, 0, 1.0), (1.55, 0, 2.3), 0.05, DARK_WOOD)
    box((1.82, 0, 2.15), (0.5, 0.04, 0.3), GOLD, 0.01)


def space_rocket(_):
    white, trim = ("#f4f6f7", 0.1, 0.35), (RED, 0.1, 0.35)
    cylinder((0, 0, 1.5), 0.5, 1.9, white, "z")
    cylinder((0, 0, 2.78), 0.5, 0.66, trim, "z", top=0.0)
    cylinder((0, 0, 0.45), 0.42, 0.22, STEEL, "z", top=0.3)
    cylinder((0, 0, 2.4), 0.52, 0.1, GOLD, "z")
    sphere((0, -0.45, 1.85), 0.22, ("#bfe3f3", 0, 0.1))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.23, minor_radius=0.055, location=(0, -0.52, 1.85), rotation=(math.pi / 2, 0, 0))
    finish(GOLD, smooth=True)
    for side in (-1, 1):
        box((side * 0.6, 0, 0.75), (0.45, 0.12, 0.8), trim, 0.1)
    box((0, -0.55, 0.75), (0.1, 0.25, 0.75), trim, 0.04)
    cylinder((0, 0, 0.17), 0.04, 0.34, (GOLD), "z", top=0.3)


def rod(start, end, radius, look):
    a, b = Vector(start), Vector(end)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=(b - a).length, location=(a + b) / 2)
    bpy.context.object.rotation_mode = "QUATERNION"
    bpy.context.object.rotation_quaternion = (b - a).to_track_quat("Z", "Y")
    return finish(look, smooth=True)


SKINS = {
    "steam-train-red": (steam_train, RED),
    "steam-train-blue": (steam_train, BLUE),
    "treasure-sled": (treasure_sled, None),
    "race-car": (race_car, None),
    "fire-truck": (fire_truck, None),
    "double-decker": (double_decker, None),
    "biplane": (biplane, None),
    "bow": (bow, None),
    "ball": (ball, None),
    "elevator": (elevator, None),
    "crate": (crate, None),
    "cart": (cart, None),
    "city-bike": (city_bike, None),
    "kick-scooter": (kick_scooter, None),
    "vintage-motorcycle": (vintage_motorcycle, None),
    "tugboat": (tugboat, None),
    "space-rocket": (space_rocket, None),
}


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = scene.render.resolution_y = 560
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.85, 0.93, 1, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    if TIER > 1:
        studio(scene.world)
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(48), 0, math.radians(18)))
    bpy.context.object.data.energy = 2.6
    bpy.context.object.data.angle = 0.2
    # מבט כמעט ישר מהצד, עם הטיה קלה שמראה את הנפח
    target, direction = Vector((0.1, 0, 1.2)), Vector((0.16, -1, 0.14)).normalized()
    bpy.ops.object.camera_add(location=target + direction * 20)
    camera = bpy.context.object
    camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 5.2
    scene.camera = camera


def studio(world):
    tree = world.node_tree
    coords = tree.nodes.new("ShaderNodeTexCoord")
    along = tree.nodes.new("ShaderNodeVectorMath")
    along.operation = "DOT_PRODUCT"
    along.inputs[1].default_value = (0.55, 0, 0.83)
    tree.links.new(coords.outputs["Generated"], along.inputs[0])
    shifted = tree.nodes.new("ShaderNodeMapRange")
    shifted.inputs["From Min"].default_value, shifted.inputs["From Max"].default_value = -1, 1
    tree.links.new(along.outputs["Value"], shifted.inputs["Value"])
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    # מיקום ובהירות של כל רצועה
    stops = [(0, 0.08), (0.24, 0.12), (0.34, 1.6), (0.42, 0.25), (0.52, 0.55), (0.62, 0.9), (0.69, 2.2), (0.76, 0.4), (0.9, 1.0), (1, 0.6)]
    elements = ramp.color_ramp.elements
    while len(elements) < len(stops):
        elements.new(0.5)
    for element, (at, v) in zip(elements, stops):
        element.position, element.color = at, (v, v, v * 1.04, 1)
    tree.links.new(shifted.outputs[0], ramp.inputs[0])
    tree.links.new(ramp.outputs[0], tree.nodes["Background"].inputs[0])
    tree.nodes["Background"].inputs[1].default_value = 1.0


def save_cropped(png, target):
    """חותך את השוליים השקופים, כדי שהקצוות של התמונה יהיו הקצוות של הכלי."""
    image = bpy.data.images.load(png)
    w, h = image.size
    pixels = np.array(image.pixels[:]).reshape(h, w, 4)
    solid = pixels[..., 3] > 0.3
    rows, columns = np.where(solid.any(1))[0], np.where(solid.any(0))[0]
    part = pixels[rows[0] : rows[-1] + 1, columns[0] : columns[-1] + 1]
    out = bpy.data.images.new("out", part.shape[1], part.shape[0], alpha=True)
    out.pixels = part.ravel()
    if part.shape[1] > WIDTH:
        out.scale(WIDTH, round(part.shape[0] * WIDTH / part.shape[1]))
    out.filepath_raw, out.file_format = str(target), "WEBP"
    out.save()


wanted = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else list(SKINS)
OUT.mkdir(parents=True, exist_ok=True)
for name in wanted:
    build, paint_color = SKINS[name]
    KEEP = paint_color
    for TIER in (1, *LEVELS):
        setup()
        build(paint_color)
        file = name if TIER == 1 else f"{name}-{TIER}"
        with tempfile.TemporaryDirectory() as folder:
            bpy.context.scene.render.filepath = f"{folder}/{file}.png"
            bpy.ops.render.render(write_still=True)
            save_cropped(f"{folder}/{file}.png", OUT / f"{file}.webp")
