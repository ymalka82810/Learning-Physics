"""אייקון האתר: ניוטון מלהטט בתפוחים. ארבע הצעות לבחירה.

הרצה: python art/render_icon.py <תיקיית יעד> [שם הצעה]   (עם החבילות bpy, numpy, pillow)
לכל הצעה: name.png בגודל 1024, ו־name-maskable.png עם שוליים לאנדרואיד.
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from people import apple, newton_figure  # noqa: E402
from shapes import sphere  # noqa: E402

SIZE = 1024
# כל הצעה: מקום הידיים, התפוחים (x, z, רדיוס), מרכז התמונה, גובה החלון, ורקע
ARC = dict(
    hands=((-0.78, -0.35, 1.18), (0.78, -0.35, 1.18)),
    apples=((-0.79, 1.44, 0.2), (-0.62, 2.45, 0.2), (0.0, 2.8, 0.22), (0.62, 2.45, 0.2), (0.79, 1.44, 0.2)),
    middle=1.95, view=2.45, trail=True,
)
BIG = dict(
    hands=((-0.66, -0.45, 1.22), (0.66, -0.45, 1.22)),
    apples=((-0.68, 2.3, 0.27), (0.0, 2.72, 0.27), (0.68, 2.3, 0.27)),
    middle=2.06, view=2.26, trail=False,
)
VARIANTS = {
    "sky": dict(ARC, back=("#bfe8ff", "#4aa8e8"), dots="#ffffff"),
    "night": dict(ARC, back=("#2c4a8f", "#0d1a3d"), dots="#ffd766"),
    "paper": dict(BIG, back=("#fff6bd", "#fbe57a"), lines=True, dots="#0d2438"),
    "green": dict(BIG, back=("#7fce5f", "#1f7a3a"), dots="#ffffff"),
}


def trail(apples, hands, color):
    """נקודות במסלול שהתפוחים עושים, מיד ליד."""
    points = [Vector((x, 0.05, z)) for x, z in [(hands[0][0], 1.4), *((x, z) for x, z, _ in apples[1:-1]), (hands[1][0], 1.4)]]
    xs, zs = [p.x for p in points], [p.z for p in points]
    curve = np.polyfit(xs, zs, 4)
    for x in np.linspace(min(xs), max(xs), 34):
        z = float(np.polyval(curve, x))
        if all(math.hypot(x - a, z - b) > r * 1.45 for a, b, r in apples):
            sphere((float(x), 0.05, z), 0.026, (color, 0, 0.6, 0.6))


def render(spec, view, folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = scene.render.resolution_y = SIZE
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes["Background"]
    background.inputs[0].default_value = (0.85, 0.9, 1, 1)
    background.inputs[1].default_value = 0.65
    for tilt, turn, strength in ((52, 28, 2.2), (70, -45, 0.8)):
        light = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
        light.data.energy = strength
        light.rotation_euler = (math.radians(tilt), 0, math.radians(turn))
        scene.collection.objects.link(light)
    newton_figure(*spec["hands"])
    for x, z, r in spec["apples"]:
        apple((x, -0.45 if z < 2 else -0.1, z), r)
    if spec["trail"]:
        trail(spec["apples"], spec["hands"], spec["dots"])
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = view
    camera.location = (0, -20, spec["middle"])
    camera.rotation_euler = (math.pi / 2, 0, 0)
    scene.render.filepath = f"{folder}/shot.png"
    bpy.ops.render.render(write_still=True)
    return Image.open(scene.render.filepath).convert("RGBA")


def backdrop(spec):
    """הילה: בהיר מאחורי הראש, כהה בשוליים."""
    inner, outer = (np.array([int(c[i : i + 2], 16) for i in (1, 3, 5)], np.float32) for c in spec["back"])
    y, x = np.mgrid[0:SIZE, 0:SIZE]
    t = np.clip(np.hypot(x - SIZE / 2, y - SIZE * 0.45) / (SIZE * 0.68), 0, 1)[..., None]
    image = Image.fromarray((inner + (outer - inner) * t).astype(np.uint8)).convert("RGBA")
    if spec.get("lines"):
        draw = ImageDraw.Draw(image)
        for row in range(120, SIZE, 100):
            draw.line((0, row, SIZE, row), fill="#8fbfd9", width=5)
        draw.line((900, 0, 900, SIZE), fill="#e57a6a", width=7)
    return image


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or VARIANTS:
        spec = VARIANTS[name]
        # באנדרואיד נשאר רק העיגול האמצעי, ולכן שם המצלמה רחוקה יותר
        for suffix, far in (("", 1.0), ("-maskable", 1.2)):
            with tempfile.TemporaryDirectory() as folder:
                figure = render(spec, spec["view"] * far, folder)
            image = backdrop(spec)
            image.alpha_composite(figure)
            image.convert("RGB").save(out / f"{name}{suffix}.png")


main()
