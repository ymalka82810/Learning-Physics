"""חומרים וצורות לסקינים. הצבעים מתחלפים לפי הרמה שמציירים עכשיו (STATE), ולכן כל דגם נכתב פעם אחת."""
import math

import bmesh
import bpy
from mathutils import Vector

# אותם צבעים כמו החצים והכיתובים בשאלות, ב־src/engine/scene.ts
RED, BLUE = "#c4321a", "#0a5cbd"
INK, GLASS_COLORS = "#1d2a35", ("#eaf7fb", "#bfe3f3")
# עיגול המספר והספרה שעליו נקראים בכל רמה
PAPER = ("#fbf1d2", "#7a1f10")

# tier: הרמה, כמו TIER_NAMES ב־content/items.ts. keep: בכלי עם גרסה אדומה וכחולה צבע הגוף נשאר בכל הרמות
STATE = {"tier": 1, "keep": None}

GOLD, STEEL, DARK = ("#e0a92e", 0.6, 0.3), ("#9aa7b2", 0.6, 0.35), (INK, 0.2, 0.5)
WOOD, DARK_WOOD = ("#a8713a", 0, 0.7), ("#6e4522", 0, 0.7)
WHITE, GLASS = ("#f4f6f7", 0, 0.4), ("#bfe3f3", 0, 0.1)

# העיטורים, המתכת והפרטים הכהים בכל רמה
TRIMS = {
    2: (("#c9824a", 0.9, 0.25), ("#a9642f", 0.8, 0.3), None),
    3: (("#e6ebf2", 1, 0.12), ("#c3ccd8", 1, 0.2), None),
    4: (("#ffc83a", 1, 0.14), ("#ffdc75", 1, 0.1), ("#3a1f12", 0.3, 0.35)),
    5: (("#ffc83a", 1, 0.14), ("#2fd588", 0.6, 0.15), ("#10241b", 0.4, 0.3)),
    6: (("#e8ecf4", 1, 0.08), ("#aebcff", 0.9, 0.12), ("#2b3557", 0.5, 0.25)),
    7: (("#7df3ff", 0.3, 0.1, 1.6), ("#cfeeff", 0.9, 0.05), ("#111a38", 0.7, 0.15)),
}
# צבע הגוף ברמות שבהן הוא מתחלף: אמייל עמוק בזהב, אמרלד, פנינה ולילה
BODIES = {5: ("#07834a", 0.45, 0.16), 6: ("#f3f1fa", 0.35, 0.1), 7: ("#16224d", 0.75, 0.12)}
SECOND = {5: ("#0fbf6c", 0.3, 0.2), 6: ("#c9d2ff", 0.5, 0.12), 7: ("#4a2fa8", 0.7, 0.12)}


def linear_rgb(color):
    srgb = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


def look_at_tier(color, metal, rough, glow):
    tier = STATE["tier"]
    if tier == 1 or glow or color in GLASS_COLORS or color in PAPER:
        return color, metal, rough, glow
    if color == STATE["keep"]:
        return (color, 0.55, 0.16, 0) if tier >= 4 else (color, metal, rough, 0)
    trim, steel, dark = TRIMS[tier]
    if color == GOLD[0]:
        return (*trim, 0)[:4]
    if color == STEEL[0]:
        return (*steel, 0)
    if color == INK:
        return (*(dark or (color, metal, rough)), 0)
    if color == "#f4f6f7":
        return (SECOND[tier][0], SECOND[tier][1], SECOND[tier][2], 0) if tier >= 5 and STATE["keep"] is None else (color, metal, rough, 0)
    if tier >= 5:
        return (*(SECOND if color in (BLUE, DARK_WOOD[0]) else BODIES)[tier], 0)
    if tier == 4:
        return {WOOD[0]: ("#8a3b1c", 0.2, 0.2, 0), DARK_WOOD[0]: ("#5a1f12", 0.2, 0.2, 0)}.get(color, (color, 0.5, 0.16, 0))
    return color, metal, rough, glow


def material(color, metal=0.0, rough=0.4, glow=0.0):
    color, metal, rough, glow = look_at_tier(color, metal, rough, glow)
    key = f"{color}-{metal}-{rough}-{glow}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    rgb = (*linear_rgb(color), 1)
    shader.inputs["Base Color"].default_value = rgb
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    if glow:
        shader.inputs["Emission Color"].default_value = rgb
        shader.inputs["Emission Strength"].default_value = glow
    return mat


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


def rod(start, end, radius, look):
    a, b = Vector(start), Vector(end)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=(b - a).length, location=(a + b) / 2)
    bpy.context.object.rotation_mode = "QUATERNION"
    bpy.context.object.rotation_quaternion = (b - a).to_track_quat("Z", "Y")
    return finish(look, smooth=True)



def torus(center, major, minor, look, axis="y"):
    rotation = {"x": (0, math.pi / 2, 0), "y": (math.pi / 2, 0, 0), "z": (0, 0, 0)}[axis]
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, location=center, rotation=rotation, major_segments=64)
    return finish(look, smooth=True)


def tube(points, radius, look, y=None):
    """צינור חלק. עם y הנקודות הן (x, z)."""
    curve = bpy.data.curves.new("tube", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.use_fill_caps = "3D", radius, True
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, at in zip(spline.points, points):
        point.co = (*(at if y is None else (at[0], y, at[1])), 1)
    obj = bpy.data.objects.new("tube", curve)
    bpy.context.collection.objects.link(obj)
    curve.materials.append(material(*look))
    return obj


def smooth_line(points, closed=False, steps=10):
    """עקומה שעוברת בכל הנקודות (x, z)."""
    n = len(points)
    out = []
    for i in range(n if closed else n - 1):
        p = [points[j % n] if closed else points[min(max(j, 0), n - 1)] for j in (i - 1, i, i + 1, i + 2)]
        for k in range(steps):
            t = k / steps
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3) for a, b, c, d in zip(*p)))
    return out if closed else out + [points[-1]]


def plate(points, depth, look, y=0.0, bevel=0.03):
    """צורה שטוחה בעובי depth, לפי נקודות (x, z)."""
    n = len(points)
    verts = [(x, y - depth / 2, z) for x, z in points] + [(x, y + depth / 2, z) for x, z in points]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    mesh = bpy.data.meshes.new("plate")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    made = bmesh.new()
    made.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(made, faces=made.faces)
    made.to_mesh(mesh)
    made.free()
    obj = bpy.data.objects.new("plate", mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material(*look))
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, 4, "ANGLE"
    return obj


def star(x, z, size, look, y, depth=0.06):
    plate([(x + size * (1 if i % 2 == 0 else 0.45) * math.sin(math.pi * i / 5), z + size * (1 if i % 2 == 0 else 0.45) * math.cos(math.pi * i / 5)) for i in range(10)], depth, look, y, 0.01)


def number(text, x, y, z, size, look=(INK, 0, 0.5)):
    """ספרה על הצד של הכלי."""
    bpy.ops.object.text_add(location=(x, y, z), rotation=(math.pi / 2, 0, 0))
    obj = bpy.context.object
    obj.data.body, obj.data.size, obj.data.extrude = text, size, 0.02
    obj.data.align_x, obj.data.align_y = "CENTER", "CENTER"
    obj.data.materials.append(material(*look))
