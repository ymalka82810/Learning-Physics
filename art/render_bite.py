"""התפוח האדום והמבריק שבדירוג המטע: מספר התפוחים נגוס בתוכו.

כל ספרה היא שורה של נגיסות עגולות, והקליפה שם שקועה ומגלה את הבשר. מצלמים את התפוח השלם, ולכל
אורך מספר (ספרה אחת עד ארבע) את כל הספרות בכל מקום, וחותכים. האתר מרכיב מהחתיכות כל מספר
(src/game/BittenApple.tsx).

הרצה: python3 art/render_bite.py  (עם bpy מ־pip)
כותב את public/grove/bite.webp ואת content/bite-apple.json.
"""
import hashlib
import json
import math
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector, noise
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "grove" / "bite.webp"
MAP = ROOT / "content" / "bite-apple.json"

WIDTH, HEIGHT = 240, 264
PAD = 3  # שוליים סביב כל חתיכה בתמונה, כדי שהקטנה לא תמשוך צבע מהשכנה
VIEW_H = 2.64  # גובה התמונה ביחידות עולם
PPU = HEIGHT / VIEW_H
CENTER_Z = 0.17  # מרכז התמונה, מעל מרכז התפוח, כדי שיהיה מקום לעוקץ
TEXT_Z = -0.1  # מרכז המספר, בגובה שעל המסך
TILT = math.radians(16)  # המצלמה מביטה מעט מלמעלה, ורואים את השקע של העוקץ

# לכל אורך מספר: גובה ספרה, והמרחק בין ספרה לספרה
LAYOUT = {1: (1.05, 0.0), 2: (0.98, 0.76), 3: (0.82, 0.60), 4: (0.66, 0.465)}


def arc(cx, cy, rx, ry, a0, a1, n=24):
    return [(cx + rx * math.cos(math.radians(a)), cy + ry * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n)]


# קווי האמצע של הספרות בתיבה שרוחבה 0.56 וגובהה 1
STROKES = {
    0: [arc(0, 0, 0.27, 0.5, 90, 450, 48)],
    1: [[(-0.2, 0.28), (0.05, 0.5), (0.05, -0.5)]],
    2: [arc(0, 0.24, 0.26, 0.26, 165, -35) + [(-0.27, -0.5), (0.28, -0.5)]],
    3: [arc(-0.01, 0.26, 0.25, 0.24, 155, -90), arc(-0.01, -0.25, 0.27, 0.27, 90, -155)],
    4: [[(0.14, 0.5), (-0.29, -0.18), (0.3, -0.18)], [(0.14, 0.14), (0.14, -0.5)]],
    5: [[(0.24, 0.5), (-0.2, 0.5), (-0.23, 0.05)] + arc(-0.02, -0.19, 0.29, 0.31, 130, -145)],
    6: [[(0.17, 0.5)] + arc(0.3, -0.18, 0.57, 0.66, 118, 180)[1:], arc(0, -0.21, 0.27, 0.29, 180, 540, 40)],
    7: [[(-0.27, 0.5), (0.28, 0.5), (-0.07, -0.5)]],
    8: [arc(0, 0.26, 0.23, 0.24, -90, 270, 36), arc(0, -0.24, 0.28, 0.26, 90, 450, 40)],
    9: [arc(0, 0.21, 0.27, 0.29, 0, 360, 40), [(0.27, 0.21)] + arc(-0.3, 0.18, 0.57, 0.66, 0, -62)[1:]],
}


def bites(digit, height, x):
    """מרכזי הנגיסות של ספרה, והרדיוס שלהן."""
    r = 0.098 * height
    spots = []
    for line in STROKES[digit]:
        pts = [np.array((x + px * height, TEXT_Z + py * height)) for px, py in line]
        for a, b in zip(pts, pts[1:]):
            # דוגמים צפוף, ומשאירים נגיסה רק כשהתרחקנו מספיק מהקודמות
            for t in np.linspace(0, 1, 60):
                p = a + (b - a) * t
                if not spots or min(np.hypot(*(p - q)) for q in spots[-3:]) >= r * 1.16:
                    spots.append(p)
        spots.append(pts[-1])
    return spots, r


def surface(rows=520, cols=1040):
    """קליפת התפוח כרשת צפופה: רחב למעלה, שקע לעוקץ ולתחתית, וחמש בליטות עדינות."""
    t = np.linspace(0.0015, math.pi - 0.0015, rows)
    f = np.linspace(0, 2 * math.pi, cols, endpoint=False)
    T, F = np.meshgrid(t, f, indexing="ij")
    lobes = 1 + 0.022 * np.cos(5 * F) * ((1 - np.cos(T)) / 2) ** 2
    wide = np.sin(T) * (1.03 + 0.11 * np.cos(T)) * lobes
    z = 0.94 * np.cos(T) + 0.13 * np.exp(-(((T - 0.68) / 0.34) ** 2)) - 0.2 * np.exp(-((T / 0.38) ** 2)) + 0.11 * np.exp(-(((math.pi - T) / 0.3) ** 2))
    return np.stack((wide * np.cos(F), wide * np.sin(F), z), axis=-1)


def shader(name, **inputs):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    node = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for key, value in inputs.items():
        node.inputs[key.replace("_", " ")].default_value = value
    return mat, node


def srgb(hexa):
    return (*(((int(hexa[i:i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5)), 1)


def skin():
    """אדום עמוק, עם פסים כהים, כתמים צהבהבים ונקודות זעירות, ולכה מבריקה."""
    mat, node = shader("skin", Roughness=0.17, Specular_IOR_Level=0.3, Coat_Weight=0.35, Coat_Roughness=0.03)
    tree, links = mat.node_tree.nodes, mat.node_tree.links
    where = tree.new("ShaderNodeTexCoord")

    def speckle(scale, stretch, low, high, color, below):
        shape = tree.new("ShaderNodeMapping")
        shape.inputs["Scale"].default_value = (1, 1, stretch)
        links.new(where.outputs["Object"], shape.inputs["Vector"])
        grain = tree.new("ShaderNodeTexNoise")
        grain.inputs["Scale"].default_value = scale
        links.new(shape.outputs["Vector"], grain.inputs["Vector"])
        ramp = tree.new("ShaderNodeMapRange")
        ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = low, high
        links.new(grain.outputs["Fac"], ramp.inputs["Value"])
        mix = tree.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        links.new(ramp.outputs["Result"], mix.inputs[0])
        if below is None:
            mix.inputs[6].default_value = srgb("#d8050c")
        else:
            links.new(below, mix.inputs[6])
        mix.inputs[7].default_value = srgb(color)
        return mix.outputs[2]

    color = speckle(2.6, 0.22, 0.48, 0.75, "#8c0008", None)
    color = speckle(1.3, 0.8, 0.56, 0.82, "#f23c0c", color)
    color = speckle(38, 1, 0.68, 0.76, "#f6a35a", color)
    links.new(color, node.inputs["Base Color"])
    return mat


def body(carve, materials):
    """התפוח. carve: רשימת (מרכזי נגיסות, רדיוס) של הספרות, או ריק לתפוח שלם."""
    grid = surface()
    rows, cols, _ = grid.shape
    points = grid.reshape(-1, 3).copy()
    front = np.flatnonzero(points[:, 1] < 0)
    # המקום של כל נקודה על המסך
    x, z = points[front, 0], points[front, 2] * math.cos(TILT) + points[front, 1] * math.sin(TILT)
    # מרחק מסומן מהנגיסות: שלילי בפנים. רעד קטן בקצה, כמו סימני שיניים
    far = np.full(front.size, 1.0)
    for spots, r in carve:
        for cx, cz in spots:
            angle = np.arctan2(z - cz, x - cx)
            tooth = r * 0.028 * np.cos(11 * angle)
            far = np.minimum(far, np.hypot(x - cx, z - cz) - r - tooth)
    inside = far < 0
    wall = np.clip(-far / 0.035, 0, 1)
    wall = wall * wall * (3 - 2 * wall)
    bumps = np.zeros(front.size)
    for i in np.flatnonzero(inside):
        p = Vector((float(x[i]) * 13, 0.0, float(z[i]) * 13))
        bumps[i] = noise.noise(p) * 0.022 + noise.noise(p * 2.7) * 0.01
    deep = wall * (0.11 + bumps)
    points[front, 1] += deep * math.cos(TILT)
    points[front, 2] -= deep * math.sin(TILT)

    kind = np.zeros(len(points), dtype=np.int8)
    kind[front[inside]] = 1
    index = np.arange(rows * cols).reshape(rows, cols)
    a, b = index[:-1], index[1:]
    faces = np.stack((a, b, np.roll(b, -1, axis=1), np.roll(a, -1, axis=1)), axis=-1).reshape(-1, 4)
    caps = [list(index[0]), list(index[-1][::-1])]

    mesh = bpy.data.meshes.new("apple")
    mesh.from_pydata(points.tolist(), [], faces.tolist() + caps)
    for mat in materials:
        mesh.materials.append(mat)
    used = kind[faces].sum(axis=1)
    looks = np.concatenate((np.where(used >= 3, 1, np.where(used >= 1, 2, 0)), [0, 0]))
    mesh.polygons.foreach_set("material_index", looks.astype(np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
    mesh.update()
    obj = bpy.data.objects.new("apple", mesh)
    bpy.context.scene.collection.objects.link(obj)


def stem_and_leaf():
    wood, _ = shader("wood", Base_Color=srgb("#6b3d18"), Roughness=0.6)
    curve = bpy.data.curves.new("stem", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.use_fill_caps = "3D", 0.05, True
    line = curve.splines.new("BEZIER")
    line.bezier_points.add(2)
    for point, co, fat in zip(line.bezier_points, ((0, 0, 0.7), (0.02, 0, 0.98), (0.14, -0.02, 1.25)), (1.1, 0.85, 1.25)):
        point.co, point.radius = co, fat
        point.handle_left_type = point.handle_right_type = "AUTO"
    stem = bpy.data.objects.new("stem", curve)
    stem.data.materials.append(wood)
    bpy.context.scene.collection.objects.link(stem)

    green, _ = shader("leaf", Base_Color=srgb("#3fa52c"), Roughness=0.32)
    vein, _ = shader("vein", Base_Color=srgb("#b7df7a"), Roughness=0.4)
    n, m = 30, 12
    verts, faces = [], []
    for i in range(n + 1):
        s = i / n
        half = 0.25 * math.sin(math.pi * min(s, 0.999) ** 0.8) * (1 - s * 0.25)
        for j in range(m + 1):
            w = j / m * 2 - 1
            verts.append((-0.05 - 0.72 * s, -0.1 - 0.12 * s - 0.55 * half * w,
                          0.88 + 0.42 * math.sin(s * 2.1) * 0.8 + half * w * 0.8 + 0.07 * w * w))
    for i in range(n):
        for j in range(m):
            k = i * (m + 1) + j
            faces.append((k, k + m + 1, k + m + 2, k + 1))
    mesh = bpy.data.meshes.new("leaf")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(green)
    mesh.materials.append(vein)
    for p in mesh.polygons:
        p.use_smooth = True
        if p.index % m in (m // 2 - 1, m // 2) and p.index // m < n * 0.85:
            p.material_index = 1
    leaf = bpy.data.objects.new("leaf", mesh)
    bpy.context.scene.collection.objects.link(leaf)


def scene_for(carve):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 96
    scene.cycles.seed = 3
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.9, 0.93, 1, 1)
    background.inputs[1].default_value = 0.32

    flesh, _ = shader("flesh", Base_Color=srgb("#fff2c4"), Roughness=0.55, Emission_Color=srgb("#fff0c0"), Emission_Strength=0.12)
    edge, _ = shader("edge", Base_Color=srgb("#f2c45c"), Roughness=0.35)
    body(carve, (skin(), flesh, edge))
    stem_and_leaf()

    # אור ראשי משמאל למעלה, אור רך מימין, ושני חלונות קטנים שנותנים את הברק
    for at, size, energy in (((-4, -3, 3.5), 2.2, 160), ((4, -3, 0.5), 3, 45), ((1.5, 1.5, 3), 1.5, 90),
                             ((-2.6, -2.6, 3.0), 0.7, 34), ((3.6, -1.2, -0.6), 0.5, 10)):
        light = bpy.data.lights.new("light", "AREA")
        light.shape, light.size, light.energy = "DISK", size, energy
        lamp = bpy.data.objects.new("light", light)
        lamp.location = at
        lamp.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lamp)

    camera = bpy.data.cameras.new("camera")
    camera.type, camera.ortho_scale = "ORTHO", VIEW_H
    eye = bpy.data.objects.new("camera", camera)
    aim = Vector((0, math.cos(TILT), -math.sin(TILT)))  # לאן המצלמה מביטה
    eye.location = Vector((0, 0, CENTER_Z / math.cos(TILT))) - aim * 10
    eye.rotation_euler = (math.pi / 2 - TILT, 0, 0)
    scene.collection.objects.link(eye)
    scene.camera = eye
    return scene


def shoot(carve, box=None):
    scene = scene_for(carve)
    if box:
        left, top, right, bottom = box
        scene.render.use_border, scene.render.use_crop_to_border = True, False
        scene.render.border_min_x, scene.render.border_max_x = max(0, left - 4) / WIDTH, min(WIDTH, right + 4) / WIDTH
        scene.render.border_min_y, scene.render.border_max_y = 1 - min(HEIGHT, bottom + 4) / HEIGHT, 1 - max(0, top - 4) / HEIGHT
    with tempfile.TemporaryDirectory() as folder:
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.filepath = f"{folder}/shot.png"
        bpy.ops.render.render(write_still=True)
        return Image.open(scene.render.filepath).convert("RGBA")


def layout(n):
    """לאורך מספר n: מקומות הספרות, והחתיכה (בפיקסלים) של כל אחת."""
    height, step = LAYOUT[n]
    xs = [(i - (n - 1) / 2) * step for i in range(n)]
    half = step / 2 if n > 1 else height * 0.46
    px = lambda x: round(WIDTH / 2 + x * PPU)
    edges = [px(xs[0] - half)] + [px((a + b) / 2) for a, b in zip(xs, xs[1:])] + [px(xs[-1] + half)]
    pz = lambda z: round(HEIGHT / 2 - (z - CENTER_Z) * PPU)
    tall = height * 0.5 + height * 0.098 + 0.08
    return height, xs, edges, pz(TEXT_Z + tall), pz(TEXT_Z - tall)


def main():
    out = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else OUT
    whole = shoot([])
    rows, data, y = [], {}, HEIGHT
    for n in LAYOUT:
        height, xs, edges, top, bottom = layout(n)
        tall = bottom - top
        # איפה כל מקום מתחיל בתוך קבוצת החתיכות של ספרה אחת, כולל השוליים
        starts = [PAD + edges[i] - edges[0] + 2 * PAD * i for i in range(n)]
        span = edges[-1] - edges[0] + 2 * PAD * n
        row = Image.new("RGBA", (span * 10, tall + 2 * PAD))
        for digit in range(10):
            shot = shoot([bites(digit, height, x) for x in xs], (edges[0] - PAD, top - PAD, edges[-1] + PAD, bottom + PAD))
            for i in range(n):
                patch = shot.crop((edges[i] - PAD, top - PAD, edges[i + 1] + PAD, bottom + PAD))
                row.paste(patch, (digit * span + starts[i] - PAD, 0))
            print(f"length {n} digit {digit}", flush=True)
        y += PAD
        rows.append((row, y))
        data[n] = {"atlas": y + PAD, "top": top, "height": tall, "span": span, "starts": starts, "edges": edges}
        y += row.height
    atlas = Image.new("RGBA", (max(row.width for row, _ in rows), y))
    atlas.paste(whole, (0, 0))
    for row, at in rows:
        atlas.paste(row, (0, at))
    out.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(out, quality=92, method=6)
    version = hashlib.sha1(out.read_bytes()).hexdigest()[:8]
    if out == OUT:
        MAP.write_text(json.dumps({"version": version, "width": WIDTH, "height": HEIGHT, "atlasWidth": atlas.width,
                                   "atlasHeight": atlas.height, "lengths": data}, separators=(",", ":")) + "\n")
    print("atlas", atlas.size, out.stat().st_size)


if __name__ == "__main__":
    main()
