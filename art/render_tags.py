"""תגיות הדרגה: צורה לכל שם דרגה, חומר לכל רמה (1 עד 5), והשם חרוט. שומר ב־public/ranks.

הרצה: pip install bpy pillow fonttools brotli, אחרי npm install, ואז
    python art/render_tags.py            (הכול, 100 תמונות)
    python art/render_tags.py 4-3 4-3-mu (חלק: צורה 0..9, רמה 1..5, ו־mu עם מקדמי החיכוך)
"""
import math
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shapes import linear, material, plate, sphere, tube  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "ranks"
# כמו TITLES ב־src/game/awards.ts, ואגדה
NAMES = ["שוליה", "תלמיד מחקר", "עוזר מעבדה", "נסיין", "חוקר", "ממציא", "מדען", "פרופסור", "גאון", "אגדה"]
# לפי רמה: עץ, ברזל, כסף, זהב, יהלום. (גוף, מסגרת, צבע החריטה)
MATERIALS = [
    ("wood", ("#8a5226", 0, 0.6), ("#c98d4e", 0, 0.5), "#2b1704"),
    ("iron", ("#4e5861", 1, 0.42), ("#87929c", 1, 0.3), "#ffffff"),
    ("silver", ("#aab6c2", 1, 0.22), ("#f1f5f9", 1, 0.1), "#2b1704"),
    ("gold", ("#eda516", 1, 0.2), ("#ffdc70", 1, 0.1), "#2b1704"),
    ("diamond", ("#a9e4f5", 0.7, 0.05), ("#ffffff", 0.9, 0.04), "#0f3a57"),
]
# מקדם חיכוך סטטי וקינטי של כל חומר על עצמו, משטחים יבשים, בקירוב. עץ הוא אלון לאורך הסיבים.
# מקור: roymech.co.uk/Useful_Tables/Tribology/co_of_frict.htm. לזהב הקינטי מוויקיפדיה, ושם כתוב שאין לו מקור
MU = [("0.62", "0.48"), ("1.0", "0.15"), ("1.4", "0.55"), ("0.49", "2.5"), ("0.1", "0.05")]
MU_NOTE = {3: "דרוש מקור"}
# ביחידות הסצנה: חצי הרוחב וחצי הגובה של הציור שעל הפנים
W, H, S = 2.5, 1.5, 300
# הצורה האחרונה: אגדה
LAST = 9
# כל התמונות באותו רוחב, כדי שהגודל היחסי של הצורות יישמר
SIZE, WIDTH = 640, 480
FONTS = Path(tempfile.mkdtemp())


def fonts():
    """Rubik שמן, מהחבילה של האתר. Pillow לא קורא את הגרסה המשתנה כמו שהיא."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont

    for part in ("hebrew", "latin"):
        font = TTFont(ROOT / f"node_modules/@fontsource-variable/rubik/files/rubik-{part}-wght-normal.woff2")
        font = instantiateVariableFont(font, {"wght": 800})
        font.flavor = None
        font.save(FONTS / f"{part}.ttf")


def greek(size):
    for path in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(path, size, layout_engine=ImageFont.Layout.BASIC)
        except OSError:
            pass
    raise SystemExit("חסר הפונט DejaVu Sans Bold, בשביל האות μ")


def hebrew(size):
    return ImageFont.truetype(str(FONTS / "hebrew.ttf"), size, layout_engine=ImageFont.Layout.BASIC)


def lettering(shape, level, mu, width):
    """מה שחרוט: השם, ומתחתיו מקדמי החיכוך. לבן על שחור."""
    img = Image.new("L", (int(W * 2 * S), int(H * 2 * S)), 0)
    d = ImageDraw.Draw(img)
    z = -0.02 if shape >= 5 else 0
    text = NAMES[shape][::-1]  # בלי מנוע bidi כותבים משמאל לימין
    note = MU_NOTE.get(level) if mu else None
    size = int((0.78 if note else 0.95) * S)
    while d.textlength(text, font=hebrew(size)) > width * S:
        size -= 6
    raise_by = (0.34 if note else 0.3) if mu else 0
    d.text((W * S, (H - z - raise_by) * S), text, font=hebrew(size), fill=255, anchor="mm")
    if mu:
        big, small = greek(int(0.34 * S)), greek(int(0.25 * S))
        static, kinetic = MU[level]
        parts = [("μ", big, 0), ("s", small, 0.1), (f" = {static}", big, 0), ("   ", big, 0), ("μ", big, 0), ("k", small, 0.1), (f" = {kinetic}", big, 0)]
        total = sum(d.textlength(t, font=f) for t, f, _ in parts)
        shrink = min(1, (3.35 if shape >= 5 else width + 0.2) * S / total)  # המגן נהיה צר למטה
        line = Image.new("L", (int(total) + 4, int(0.7 * S)), 0)
        ld = ImageDraw.Draw(line)
        x = 2
        for t, f, down in parts:
            ld.text((x, (0.35 + down) * S), t, font=f, fill=255, anchor="lm")
            x += ld.textlength(t, font=f)
        line = line.resize((int(line.width * shrink), int(line.height * shrink)))
        at = H - z + (0.16 if note else 0.45)
        img.paste(line, (int(W * S - line.width / 2), int(at * S - line.height / 2)), line)
    if note:
        d.text((W * S, (H - z + 0.52) * S), f"[{note[::-1]}]", font=greek(int(0.24 * S)), fill=255, anchor="mm")
    return img


def face(shape, level, mu, width, folder):
    """פני התגית: צבע החומר, והכתב כהה או בהיר ושקוע (bump)."""
    name, main, _, ink = MATERIALS[level]
    img = lettering(shape, level, mu, width)
    img.save(f"{folder}/m.png")
    img.filter(ImageFilter.GaussianBlur(S * 0.022)).save(f"{folder}/b.png")
    mat = bpy.data.materials.new("face")
    mat.use_nodes = True
    nt = mat.node_tree
    new, link = nt.nodes.new, nt.links.new
    shader = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    coords = new("ShaderNodeTexCoord")
    sep = new("ShaderNodeSeparateXYZ")
    link(coords.outputs["Object"], sep.inputs[0])

    def remap(out, low, high):
        node = new("ShaderNodeMapRange")
        node.inputs[1].default_value, node.inputs[2].default_value = low, high
        link(out, node.inputs[0])
        return node.outputs[0]

    uv = new("ShaderNodeCombineXYZ")
    link(remap(sep.outputs[0], -W, W), uv.inputs[0])
    link(remap(sep.outputs[2], -H, H), uv.inputs[1])

    def picture(path):
        node = new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(path, check_existing=False)
        node.image.colorspace_settings.name = "Non-Color"
        node.extension = "CLIP"
        link(uv.outputs[0], node.inputs["Vector"])
        return node.outputs["Color"]

    base = linear(main[0])

    def shade(k):
        return (*[min(1, v * k + max(0, k - 1) * 0.06) for v in base], 1)

    ramp = new("ShaderNodeValToRGB")
    stops = ramp.color_ramp.elements
    if name == "wood":
        wave = new("ShaderNodeTexWave")
        wave.inputs["Scale"].default_value = 1.1
        wave.inputs["Distortion"].default_value = 6
        wave.inputs["Detail"].default_value = 3
        wave.bands_direction = "Z"
        link(coords.outputs["Object"], wave.inputs["Vector"])
        source = wave.outputs[1]
        stops[0].color, stops[1].color = shade(0.75), shade(1.5)
    elif name in ("iron", "diamond"):
        # כתמים בברזל, פאות ביהלום
        noise = new("ShaderNodeTexNoise" if name == "iron" else "ShaderNodeTexVoronoi")
        noise.inputs["Scale"].default_value = 7 if name == "iron" else 1.7
        link(coords.outputs["Object"], noise.inputs["Vector"])
        source = noise.outputs[0] if name == "iron" else remap(noise.outputs["Color"], 0, 1)
        stops[0].position, stops[1].position = 0.25, 0.75
        stops[0].color, stops[1].color = shade(0.75), shade(1.45)
    else:
        # פסי אור באלכסון
        diagonal = new("ShaderNodeMath")
        diagonal.operation = "ADD"
        link(sep.outputs[0], diagonal.inputs[0])
        link(sep.outputs[2], diagonal.inputs[1])
        source = remap(diagonal.outputs[0], -3, 3)
        stops[0].position, stops[0].color = 0, shade(0.85)
        stops[1].position, stops[1].color = 1, shade(1.1)
        for position, k in ((0.38, 1.0), (0.52, 1.7), (0.66, 0.95)):
            stops.new(position).color = shade(k)
    link(source, ramp.inputs[0])
    mix = new("ShaderNodeMix")
    mix.data_type = "RGBA"
    link(picture(f"{folder}/m.png"), mix.inputs[0])
    link(ramp.outputs[0], mix.inputs[6])
    mix.inputs[7].default_value = (*linear(ink), 1)
    link(mix.outputs[2], shader.inputs["Base Color"])
    shader.inputs["Metallic"].default_value = 0.15 if name == "wood" else 0.55
    shader.inputs["Roughness"].default_value = 0.55 if name == "wood" else 0.3
    bump = new("ShaderNodeBump")
    bump.invert = True
    bump.inputs["Strength"].default_value = 1
    bump.inputs["Distance"].default_value = 0.09
    link(picture(f"{folder}/b.png"), bump.inputs["Height"])
    link(bump.outputs[0], shader.inputs["Normal"])
    return mat


def grain(level):
    """סיבי עץ וגרגרי ברזל גם על המסגרת והקישוטים"""
    name, main, light, _ = MATERIALS[level]
    if name not in ("wood", "iron"):
        return
    for look in (main, light):
        nt = material(*look).node_tree
        shader = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        coords = nt.nodes.new("ShaderNodeTexCoord")
        if name == "wood":
            tex = nt.nodes.new("ShaderNodeTexWave")
            tex.inputs["Scale"].default_value = 1.6
            tex.inputs["Distortion"].default_value = 5
            tex.bands_direction = "Z"
        else:
            tex = nt.nodes.new("ShaderNodeTexNoise")
            tex.inputs["Scale"].default_value = 7
        nt.links.new(coords.outputs["Object"], tex.inputs["Vector"])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        color = linear(look[0])
        ramp.color_ramp.elements[0].color = (*[v * 0.5 for v in color], 1)
        ramp.color_ramp.elements[1].color = (*[min(1, v * 1.25) for v in color], 1)
        out = tex.outputs["Fac"] if "Fac" in tex.outputs else tex.outputs[0]
        nt.links.new(out, ramp.inputs[0])
        nt.links.new(ramp.outputs[0], shader.inputs["Base Color"])


# ---------- צורות. נקודות (x, z), נגד כיוון השעון, וכל דרגה מפוארת מקודמתה ----------


def mirror(half):
    """half: הצד הימני, מלמטה באמצע עד למעלה באמצע"""
    return half + [(-x, z) for x, z in reversed(half) if x > 1e-6]


def rounded(w, h, r, n=8):
    points = []
    for cx, cz, start in ((w - r, h - r, 0), (-w + r, h - r, 90), (-w + r, -h + r, 180), (w - r, -h + r, 270)):
        angles = [math.radians(start + 90 * i / n) for i in range(n + 1)]
        points += [(cx + r * math.cos(a), cz + r * math.sin(a)) for a in angles]
    return points


SHIELD = mirror([(0, -1.25), (1.5, -0.85), (2.1, -0.15), (2.2, 0.75), (0, 0.92)])
CROWN = [(-1.0, 0.7), (1.0, 0.7), (1.15, 1.55), (0.55, 1.15), (0, 1.75), (-0.55, 1.15), (-1.15, 1.55)]
WING = [(1.9, -0.45), (2.85, -0.2), (2.45, 0.05), (2.95, 0.3), (2.55, 0.5), (2.95, 0.85), (1.9, 0.75)]


def ornament(points, level, y=0.12):
    _, main, light, _ = MATERIALS[level]
    plate(points, 0.2, main, y=y, bevel=0.03)
    tube([(x, y - 0.1, z) for x, z in points + points[:1]], 0.05, light)


def wings(level, y=0.12, scale=1.0, drop=0.0):
    points = [(x * scale, z - drop) for x, z in WING]
    ornament(points, level, y)
    ornament([(-x, z) for x, z in reversed(points)], level, y)


def star(x, z, r, level, y):
    points = []
    for i in range(10):
        radius, a = r if i % 2 == 0 else r * 0.45, -math.pi * i / 5
        points.append((x + radius * math.sin(a), z + radius * math.cos(a)))
    plate(points, 0.2, MATERIALS[level][2], y=y, bevel=0.03)


def crown(level, pearls):
    ornament(CROWN, level)
    for x, z in ((-1.15, 1.62), (0, 1.84), (1.15, 1.62)):
        sphere((x, 0.1, z), 0.13, pearls)


def outline(shape, level):
    """קו המתאר של הלוח. מוסיף גם את הקישוטים שמאחוריו ומעליו."""
    if shape == 0:
        return [(-2.15, -0.7), (2.15, -0.7), (2.15, 0.7), (-2.15, 0.7)]
    if shape == 1:
        return rounded(2.2, 0.78, 0.42)
    if shape == 2:
        return mirror([(0, -0.85), (1.8, -0.85), (2.3, -0.4), (2.3, 0.4), (1.8, 0.85), (0, 0.85)])
    if shape == 3:
        return mirror([(0, -0.85), (1.75, -0.85), (2.5, 0), (1.75, 0.85), (0, 0.85)])
    if shape == 4:
        arch = [(2.2 * math.cos(math.pi * i / 24), 0.55 + 0.6 * math.sin(math.pi * i / 24)) for i in range(25)]
        return [(-2.2, -0.85), (2.2, -0.85)] + arch
    if shape == 6:
        wings(level)
    if shape == 7:
        wings(level)
        star(0, 1.3, 0.48, level, 0.0)
    if shape == 8:
        wings(level)
        crown(level, MATERIALS[level][2])
    if shape == 9:
        gold = MATERIALS[3][2]
        for i in range(14):
            a = 2 * math.pi * i / 14 + math.pi / 14
            at = lambda r, da: (r * 1.45 * math.cos(a + da), r * math.sin(a + da))  # noqa: E731
            plate([at(1.0, -0.11), at(1.9 if i % 2 else 1.65, 0), at(1.0, 0.11)], 0.14, gold, y=0.3, bevel=0.02)
        wings(level, 0.18, 1.02, 0.32)
        wings(level)
        crown(level, gold)
        star(0, 1.2, 0.36, level, -0.1)
    return SHIELD


def studio(world):
    tree = world.node_tree
    new, link = tree.nodes.new, tree.links.new
    coords, sep, ramp, height = new("ShaderNodeTexCoord"), new("ShaderNodeSeparateXYZ"), new("ShaderNodeValToRGB"), new("ShaderNodeMapRange")
    height.inputs[1].default_value = -1
    link(coords.outputs["Generated"], sep.inputs[0])
    link(sep.outputs[2], height.inputs[0])
    link(height.outputs[0], ramp.inputs[0])
    background = tree.nodes["Background"]
    link(ramp.outputs[0], background.inputs[0])
    background.inputs[1].default_value = 0.9
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.3, (0.12, 0.13, 0.17, 1)
    stops[1].position, stops[1].color = 0.62, (1, 1, 1, 1)
    stops.new(0.5).color = (0.4, 0.43, 0.5, 1)
    stops.new(0.9).color = (0.65, 0.72, 0.85, 1)


def render(shape, level, mu, folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = scene.render.resolution_y = SIZE
    scene.world = bpy.data.worlds.new("world")
    scene.world.use_nodes = True
    studio(scene.world)
    grain(level)
    _, main, light, _ = MATERIALS[level]
    points = outline(shape, level)
    body = plate(points, 0.3, main, bevel=0)
    body.data.materials.clear()
    body.data.materials.append(face(shape, level, mu, 3.5 if shape < 3 else 3.7, folder))
    tube([(x, -0.15, z) for x, z in points + points[:1]], 0.085, light)
    for x, z, energy in ((48, 32, 2.2), (65, -55, 0.9)):
        bpy.ops.object.light_add(type="SUN", rotation=(math.radians(x), 0, math.radians(z)))
        bpy.context.object.data.energy = energy
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type, camera.data.ortho_scale = "ORTHO", 6.3
    way = Vector((0, -1, 0.12)).normalized()
    camera.location = Vector((0, 0, 0.15)) + way * 12
    camera.rotation_euler = (-way).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = f"{folder}/tag.png"
    bpy.ops.render.render(write_still=True)
    image = Image.open(f"{folder}/tag.png").convert("RGBA")
    top, bottom = image.getchannel("A").point(lambda a: 255 if a > 60 else 0).getbbox()[1::2]
    # רוחב קבוע (כל הצורות נכנסות ב־96% מהתמונה), וגובה לפי הצורה
    side = int(SIZE * 0.02)
    image = image.crop((side, max(0, top - 4), SIZE - side, min(SIZE, bottom + 4)))
    image = image.resize((WIDTH, round(image.height * WIDTH / image.width)), Image.LANCZOS)
    image.save(OUT / f"{shape}-{level + 1}{'-mu' if mu else ''}.webp", quality=86, method=6)


def main():
    everything = [f"{shape}-{level}{mu}" for shape in range(10) for level in range(1, 6) for mu in ("", "-mu")]
    fonts()
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as folder:
        for job in sys.argv[1:] or everything:
            shape, level, *mu = job.split("-")
            render(int(shape), int(level) - 1, bool(mu), folder)
            print("DONE", job, flush=True)


if __name__ == "__main__":
    main()
