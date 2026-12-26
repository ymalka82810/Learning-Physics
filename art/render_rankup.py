"""המעבר בין דרגה לדרגה: התגית מתלבנת, משנה צורה בזמן שהיא לוהטת, והקישוטים החדשים צומחים ממנה.

שומר ב־public/ranks/up/{הצורה החדשה}.webp, אנימציה שמתנגנת פעם אחת.
הרצה: python art/render_rankup.py (הכול) או python art/render_rankup.py 1 6 (לפי הצורה החדשה)
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageChops, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from render_tags import (LAST, MATERIALS, SHIELD, crown, face, fonts, grain, linear, material,  # noqa: E402
                         outline, plate, star, studio, tube, wings)

OUT = Path(__file__).resolve().parent.parent / "public" / "ranks" / "up"
# כמו RANK_UP_MS ב־src/game/RankUp.tsx
FRAMES, FPS = 60, 20
HOT = "#ff7a0a"
# קצת רחב מהתמונה הקבועה, כדי שקישוט שקופץ מעבר ליעד לא ייחתך. ה־CSS מגדיל בהתאם (rank-up.css)
RES, VIEW = 480, 6.9


def smooth(a, b, t):
    k = min(1, max(0, (t - a) / (b - a)))
    return k * k * (3 - 2 * k)


def spring(a, b, t):
    """0 עד 1, עם קפיצה קטנה מעבר ליעד"""
    k = min(1, max(0, (t - a) / (b - a))) - 1
    return 1 + 2.9 * k ** 3 + 1.9 * k ** 2


def radius(points, angle):
    """המרחק מהמרכז עד קו המתאר בזווית נתונה"""
    dx, dz = math.cos(angle), math.sin(angle)
    best = 0
    for (ax, az), (bx, bz) in zip(points, points[1:] + points[:1]):
        ex, ez = bx - ax, bz - az
        den = dx * ez - dz * ex
        if abs(den) < 1e-9:
            continue
        r, u = (ax * ez - az * ex) / den, (ax * dz - az * dx) / den
        if r > 0 and -1e-6 <= u <= 1 + 1e-6:
            best = max(best, r)
    return best


def blend(old, new, k):
    angles = sorted({round(math.atan2(z, x) % (2 * math.pi), 4) for x, z in old + new} | {2 * math.pi * i / 90 for i in range(90)})
    points = []
    for a in angles:
        r = radius(old, a) * (1 - k) + radius(new, a) * k
        points.append((r * math.cos(a), r * math.sin(a)))
    return points


def body_points(shape):
    return outline(shape, 0) if shape < 6 else SHIELD


def group(build, anchor, k, spin=0.0):
    """בונה קישוט, ומצמיח אותו מנקודת העוגן. k=0 אין, k=1 מלא"""
    if k <= 0.02:
        return
    before = set(bpy.data.objects)
    build()
    bpy.context.view_layer.update()
    root = bpy.data.objects.new("grow", None)
    bpy.context.collection.objects.link(root)
    root.location = anchor
    bpy.context.view_layer.update()
    for obj in set(bpy.data.objects) - before - {root}:
        obj.parent = root
        obj.matrix_parent_inverse = root.matrix_world.inverted()
    root.scale = (k, k, k)
    root.rotation_euler.y = spin


def ornaments(shape, level, t):
    """הקישוטים של הצורה החדשה. מה שכבר היה בדרגה הקודמת נשאר במקום"""
    pearls = MATERIALS[3][2] if shape == 9 else MATERIALS[level][2]
    grown = lambda first, a, b: 1 if shape > first else spring(a, b, t)  # noqa: E731
    if shape >= 9:
        gold = MATERIALS[3][2]
        def rays():
            for i in range(14):
                a = 2 * math.pi * i / 14 + math.pi / 14
                at = lambda r, da: (r * 1.45 * math.cos(a + da), r * math.sin(a + da))  # noqa: E731
                plate([at(1.0, -0.11), at(1.9 if i % 2 else 1.65, 0), at(1.0, 0.11)], 0.14, gold, y=0.3, bevel=0.02)
        group(rays, (0, 0.3, 0), grown(9, 0.5, 0.78), spin=(1 - smooth(0.5, 0.9, t)) * 0.9)
        group(lambda: wings(level, 0.18, 1.02, 0.32), (0, 0.18, -0.2), grown(9, 0.56, 0.8))
    if shape >= 6:
        group(lambda: wings(level), (0, 0.12, 0.15), grown(6, 0.46, 0.76))
    if shape >= 8:
        group(lambda: crown(level, pearls), (0, 0.1, 0.55), grown(8, 0.6, 0.82))
    if shape == 7:
        group(lambda: star(0, 1.3, 0.48, level, 0.0), (0, 0, 1.3), grown(7, 0.6, 0.85), spin=(1 - smooth(0.6, 0.9, t)) * 5)
    if shape == 8:
        # הכוכב של הפרופסור נבלע בכתר
        group(lambda: star(0, 1.3, 0.48, level, 0.0), (0, 0, 1.3), 1 - smooth(0.4, 0.6, t))
    if shape == 9:
        group(lambda: star(0, 1.2, 0.36, level, -0.1), (0, -0.1, 1.2), spring(0.68, 0.9, t), spin=(1 - smooth(0.68, 0.92, t)) * 5)


def heat(glow):
    for mat in bpy.data.materials:
        shader = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if shader:
            shader.inputs["Emission Color"].default_value = (*linear(HOT), 1)
            shader.inputs["Emission Strength"].default_value = glow


def frame(shape, t, folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = scene.render.resolution_y = RES
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    studio(scene.world)
    new = t >= 0.5
    # הדרגה הישנה ביהלום, והחדשה מתחילה מעץ. אגדה נשארת יהלום
    level = 4 if not new or shape == LAST else 0
    at = shape if new else shape - 1
    grain(level)
    _, main, light, _ = MATERIALS[level]
    k = smooth(0.3, 0.68, t)
    points = blend(body_points(shape - 1), body_points(shape), k)
    body = plate(points, 0.3, main, bevel=0)
    body.data.materials.clear()
    body.data.materials.append(face(at, level, False, 3.5 if at < 3 else 3.7, folder))
    tube([(x, -0.15, z) for x, z in points + points[:1]], 0.085, light)
    if new:
        ornaments(shape, level, t)
    else:
        # הקישוטים הישנים כפי שהם
        outline(shape - 1, level)
    heat(1.7 * smooth(0.12, 0.47, t) * (1 - smooth(0.55, 0.84, t)) ** 2)
    for x, z, energy in ((48, 32, 2.2), (65, -55, 0.9)):
        bpy.ops.object.light_add(type="SUN", rotation=(math.radians(x), 0, math.radians(z)))
        bpy.context.object.data.energy = energy
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type, camera.data.ortho_scale = "ORTHO", VIEW
    way = Vector((0, -1, 0.12)).normalized()
    camera.location = Vector((0, 0, 0.15)) + way * 12
    camera.rotation_euler = (-way).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = f"{folder}/up.png"
    bpy.ops.render.render(write_still=True)
    return Image.open(f"{folder}/up.png").convert("RGBA")


def main():
    fonts()
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        for shape in [int(a) for a in sys.argv[1:]] or range(1, 10):
            frames = [frame(shape, i / (FRAMES - 1), folder) for i in range(FRAMES)]
            boxes = [f.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox() for f in frames]
            # אותו חיתוך לכל הפריימים, סימטרי סביב הגוף, כדי שהתגית לא תזוז
            middle = (boxes[0][1] + boxes[0][3]) / 2
            half = max(max(middle - b[1], b[3] - middle) for b in boxes) + 6
            crop = (0, round(middle - half), frames[0].width, round(middle + half))
            frames = [f.crop(crop) for f in frames]
            frames[0].save(OUT / f"{shape}.webp", save_all=True, append_images=frames[1:], duration=1000 // FPS, loop=1, quality=72, method=4)
            print("DONE", shape, flush=True)


if __name__ == "__main__":
    main()
