"""חומרים וצורות משותפים לציורים בבלנדר. x ימינה, z למעלה, והמצלמה בצד של y השלילי."""
import math

import bpy
from mathutils import Vector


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


def lathe(profile, look, at=(0, 0, 0)):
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
    obj.location = at
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material(*look))
    return obj
