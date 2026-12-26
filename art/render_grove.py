"""המטע הכיתתי: הקרקע, ועליה תוספת לכל יעד, כל אחת בתמונה שקופה משלה מאותה מצלמה.

הרצה: blender -b -P art/render_grove.py  (או חלק: ... -- base 3)
באתר (src/game/GrovePicture.tsx) מניחים אותן זו על זו, לפי הסדר מאחור לקדימה.
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from people import apple  # noqa: E402
from shapes import box, cone, lathe, plate, rod, sphere, torus, tube  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "public" / "grove"
WIDTH, HEIGHT = 1200, 900

WOOD, DARK = ("#7a4a22", 0, 0.6), ("#4a2c14", 0, 0.6)
LEAF, LIGHT_LEAF = ("#2f8f3a", 0, 0.55), ("#6cbd45", 0, 0.5)
RED, GOLD = ("#d5331c", 0.15, 0.25), ("#ffc83a", 0.9, 0.18)
WHITE, STONE = ("#f4efe2", 0, 0.6), ("#9aa4ad", 0.1, 0.6)


def tree(x, y, size, apples=7, blossom=False):
    cone((x, y, 0.55 * size), 0.16 * size, 0.1 * size, 1.1 * size, WOOD)
    crown = ((0, 0, 1.45, 0.62), (-0.45, 0, 1.2, 0.45), (0.45, 0, 1.2, 0.45), (0, -0.3, 1.15, 0.45), (0, 0.2, 1.8, 0.4))
    for i, (dx, dy, z, r) in enumerate(crown):
        sphere((x + dx * size, y + dy * size, z * size), r * size, LEAF if i % 2 else LIGHT_LEAF)
    for i in range(apples):
        a = i * 2.4
        sphere((x + 0.62 * size * math.cos(a) * 0.9, y - 0.55 * size - 0.03, (1.05 + 0.75 * ((i * 3) % 7) / 7) * size), 0.1 * size, RED)
    if blossom:
        for i in range(22):
            a = i * 2.4
            sphere((x + 0.7 * size * math.cos(a) * ((i % 4 + 2) / 5), y - 0.62 * size, (0.95 + 1.1 * ((i * 5) % 11) / 11) * size), 0.065 * size, ("#ffd5e5", 0, 0.5, 0.25))


def base():
    lathe([(0, -0.5), (4.7, -0.5), (5.05, -0.25), (5.0, -0.02), (0, -0.02)], ("#79b84a", 0, 0.85))
    lathe([(0, -0.95), (4.2, -0.9), (4.72, -0.5), (0, -0.5)], ("#8a5a2e", 0, 0.9))
    for i in range(70):
        a, r = i * 2.4, 4.6 * math.sqrt((i + 0.5) / 70)
        cone((r * math.cos(a), r * math.sin(a), 0.03), 0.06, 0.0, 0.14, ("#5b9a37", 0, 0.8))


def sprout():
    sphere((0, -2.6, 0.02), 0.45, ("#8a5a2e", 0, 0.9), (1, 1, 0.3))
    tube([(0, -2.6, 0.05), (0.03, -2.6, 0.4), (-0.02, -2.6, 0.7)], 0.05, ("#3f9b3a", 0, 0.5))
    for side in (-1, 1):
        sphere((side * 0.22, -2.6, 0.72), 0.24, LIGHT_LEAF, (1.2, 0.5, 0.45))


def fence():
    for i in range(17):
        a = math.radians(207 + i * 126 / 16)
        x, y = 4.55 * math.cos(a), 4.55 * math.sin(a)
        if abs(x) < 0.7:
            continue
        box((x, y, 0.28), (0.13, 0.13, 0.62), WHITE, 0.03)
        if i < 16:
            b = math.radians(207 + (i + 1) * 126 / 16)
            if abs(4.55 * math.cos(b)) >= 0.7:
                for z in (0.24, 0.45):
                    rod((x, y, z), (4.55 * math.cos(b), 4.55 * math.sin(b), z), 0.04, WHITE)
    for i in range(6):  # שביל
        sphere((0.15 * math.sin(i * 2), -4.3 + i * 0.55, 0.0), 0.3, STONE, (1.2, 0.8, 0.18))


def blossom_tree():
    tree(0, 0.1, 1.55, 11, True)


def bench():
    x, y = -2.5, -1.3
    box((x, y, 0.42), (1.6, 0.5, 0.1), WOOD)
    box((x, y + 0.28, 0.78), (1.6, 0.1, 0.34), WOOD)
    for dx in (-0.68, 0.68):
        box((x + dx, y, 0.2), (0.1, 0.45, 0.4), DARK)
    # ניוטון יושב, עם תפוח ביד
    cx = x - 0.2
    cone((cx, y, 0.78), 0.34, 0.2, 0.65, ("#2456b8", 0, 0.5))
    sphere((cx, y - 0.02, 1.35), 0.27, ("#f2c79a", 0, 0.6))
    for dx, z, r in ((-0.25, 1.38, 0.14), (0.25, 1.38, 0.14), (-0.28, 1.2, 0.12), (0.28, 1.2, 0.12), (0, 1.6, 0.2)):
        sphere((cx + dx, y + 0.05, z), r, ("#cfd3d8", 0, 0.7))
    for dx in (-0.09, 0.09):
        sphere((cx + dx, y - 0.27, 1.38), 0.03, ("#1d2a35", 0, 0.4))
    apple((cx + 0.45, y - 0.25, 0.85), 0.15)


def cart():
    x, y = 2.3, -1.5
    box((x, y, 0.55), (1.3, 0.7, 0.4), WOOD)
    for i in range(12):
        sphere((x - 0.5 + 0.2 * (i % 6), y - 0.15 + 0.3 * (i // 6), 0.82 + 0.09 * (i % 2)), 0.15, RED)
    for dx in (-0.4, 0.4):
        torus((x + dx, y - 0.42, 0.3), 0.26, 0.07, DARK, (math.pi / 2, 0, 0))
        sphere((x + dx, y - 0.42, 0.3), 0.07, GOLD)
    rod((x + 0.65, y, 0.5), (x + 1.25, y, 0.35), 0.05, DARK)


def podium():
    x, y = -3.3, 0.4
    cone((x, y, 0.25), 0.6, 0.5, 0.5, WHITE)
    cone((x, y, 0.6), 0.2, 0.3, 0.2, GOLD)
    lathe([(0.1, 0.7), (0.12, 0.95), (0.4, 1.15), (0.55, 1.55), (0.48, 1.55), (0.3, 1.2), (0, 1.1)], GOLD, (x, y, 0))
    for side in (-1, 1):
        tube([(x + side * (0.5 + 0.28 * math.sin(a)), y, 1.3 + 0.22 * math.cos(a)) for a in np.linspace(0.1, math.pi - 0.1, 16)], 0.05, GOLD)
    apple((x, y, 1.78), 0.2)


def windmill():
    x, y = 3.3, 0.7
    cone((x, y, 1.1), 0.65, 0.42, 2.2, WHITE)
    cone((x, y, 2.45), 0.55, 0.0, 0.6, ("#c4321a", 0.1, 0.4))
    box((x, y - 0.6, 0.35), (0.34, 0.08, 0.7), DARK)
    hub = Vector((x, y - 0.68, 2.0))
    sphere(hub, 0.12, DARK)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        way, side = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
        rod(hub, hub + way * 1.35, 0.035, DARK)
        corners = [hub + way * 0.3, hub + way * 1.33, hub + way * 1.33 + side * 0.34, hub + way * 0.3 + side * 0.34]
        plate([(c.x, c.z) for c in corners], 0.03, ("#f7e7b4", 0, 0.7), y - 0.7, 0.005)


def orchard():
    for x, y, s in ((-1.9, 1.9, 0.8), (1.6, 1.7, 0.85), (-0.7, 2.8, 0.7), (2.7, 2.6, 0.7), (4.0, -0.3, 0.6), (-4.1, -0.7, 0.6)):
        tree(x, y, s, 5)


def lab():
    x, y = -3.1, 2.1
    box((x, y, 0.6), (1.4, 1.1, 1.2), WHITE, 0.05)
    plate([(x - 0.85, 1.18), (x + 0.85, 1.18), (x, 1.85)], 1.25, ("#0b6cb0", 0.1, 0.4), y)
    box((x - 0.3, y - 0.57, 0.38), (0.34, 0.05, 0.75), DARK)
    box((x + 0.32, y - 0.57, 0.7), (0.38, 0.05, 0.36), ("#ffd86b", 0, 0.3, 1.2))
    rod((x + 0.3, y, 1.6), (x + 0.3, y, 2.1), 0.12, STONE)
    for i, r in enumerate((0.14, 0.19, 0.24)):
        sphere((x + 0.36 + i * 0.16, y, 2.3 + i * 0.27), r, ("#e8eef5", 0, 0.9))


def airship():
    x, y, z = 2.5, 1.6, 4.3
    sphere((x, y, z), 0.55, ("#e86a2e", 0.3, 0.3), (2.1, 1, 1))
    for dx in (-0.55, 0.0, 0.55):
        torus((x + dx, y, z), 0.55 * math.sqrt(1 - (dx / 1.17) ** 2), 0.025, GOLD, (0, math.pi / 2, 0))
    for dz in (-0.35, 0.35):
        plate([(x - 0.95, z), (x - 1.45, z + dz * 1.4), (x - 1.35, z)], 0.06, ("#c4321a", 0.2, 0.3), y)
    box((x, y, z - 0.72), (0.8, 0.4, 0.26), WOOD, 0.1)
    for dx in (-0.3, 0.3):
        rod((x + dx, y, z - 0.6), (x + dx * 1.4, y, z - 0.45), 0.02, DARK)


def observatory():
    x, y = 0.55, 3.7
    cone((x, y, 0.65), 0.8, 0.75, 1.3, WHITE)
    torus((x, y, 1.3), 0.77, 0.07, GOLD)
    sphere((x, y, 1.3), 0.73, ("#1f3f86", 0.4, 0.25), (1, 1, 1.0))
    rod((x + 0.15, y - 0.3, 1.8), (x + 0.95, y - 0.6, 2.5), 0.13, GOLD)
    box((x, y - 0.77, 0.4), (0.36, 0.08, 0.7), DARK)


def fireworks():
    for x, z, r, color in ((-3.2, 4.3, 0.75, "#ff6f91"), (-0.7, 5.0, 0.6, "#ffd21f"), (4.0, 3.5, 0.55, "#5cc4f0")):
        for i in range(14):
            a = 2 * math.pi * i / 14
            way = Vector((math.cos(a), 0, math.sin(a)))
            start, end = Vector((x, 1.5, z)) + way * r * 0.35, Vector((x, 1.5, z)) + way * r
            rod(start, end, 0.022, (color, 0, 0.4, 2.0))
            sphere(end, 0.065, (color, 0, 0.3, 2.5))


PARTS = {
    "base": base, "1": sprout, "2": fence, "3": blossom_tree, "4": bench, "5": cart, "6": podium,
    "7": windmill, "8": orchard, "9": lab, "10": airship, "11": observatory, "12": fireworks,
}


def shoot(name, build):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.85, 0.93, 1, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    for x, z, energy in ((48, 28, 2.4), (65, -50, 0.6)):
        bpy.ops.object.light_add(type="SUN", rotation=(math.radians(x), 0, math.radians(z)))
        bpy.context.object.data.energy = energy
        bpy.context.object.data.angle = 0.25
    build()
    # מבט מלפנים ומלמעלה, בלי פרספקטיבה, כדי שכל החלקים יתיישבו זה על זה
    target, direction = Vector((0, 0, 1.55)), Vector((0, -1, 0.55)).normalized()
    bpy.ops.object.camera_add(location=target + direction * 30)
    camera = bpy.context.object
    camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    camera.data.type, camera.data.ortho_scale = "ORTHO", 10.8
    scene.camera = camera
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 82
    scene.render.filepath = str(OUT / f"{name}.webp")
    bpy.ops.render.render(write_still=True)
    print("DONE", name, flush=True)


OUT.mkdir(parents=True, exist_ok=True)
for wanted in sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else list(PARTS):
    shoot(wanted, PARTS[wanted])
