"""Headless Blender proof: toon hand pump, 1080x1920, one still plus a timed frame run.

Usage: blender -b -P blender/pump_scene.py -- <engine> <outdir> <frames>
engine: EEVEE or CYCLES
"""
import json
import math
import os
import sys
import time

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ENGINE = (argv[0] if len(argv) > 0 else "EEVEE").upper()
OUT = argv[1] if len(argv) > 1 else "/tmp/blender_out"
FRAMES = int(argv[2]) if len(argv) > 2 else 30
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.resolution_x = 1080
scene.render.resolution_y = 1920
scene.render.resolution_percentage = 100
scene.render.fps = 30
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.join(OUT, "frame_")
scene.render.film_transparent = False

if ENGINE == "CYCLES":
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
else:
    for name in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            scene.render.engine = name
            break
        except Exception:
            continue
    try:
        scene.eevee.taa_render_samples = 16
    except Exception:
        pass


def mat(name, rgb, rough=0.6, metal=0.0):
    """Two-step toon ramp: diffuse -> Shader to RGB -> constant colour ramp -> emission."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
    diff.inputs[0].default_value = (rgb[0], rgb[1], rgb[2], 1)
    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    stops = [(0.0, 0.62), (0.42, 0.84), (0.78, 1.06)]
    els = ramp.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for el, (pos, k) in zip(els, stops):
        el.position = pos
        el.color = (min(1, rgb[0] * k), min(1, rgb[1] * k), min(1, rgb[2] * k), 1)
    emit = nt.nodes.new("ShaderNodeEmission")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(diff.outputs[0], s2rgb.inputs[0])
    nt.links.new(s2rgb.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return m


INK = bpy.data.materials.new("ink")
INK.use_nodes = True
nt = INK.node_tree
nt.nodes.clear()
em = nt.nodes.new("ShaderNodeEmission")
em.inputs[0].default_value = (0.02, 0.02, 0.02, 1)
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(em.outputs[0], out.inputs[0])
INK.use_backface_culling = True


def ink(obj, thickness=-0.022):
    """Inverted hull: a black shell pushed outward, front faces culled so only the rim shows."""
    if INK.name not in [m.name for m in obj.data.materials if m]:
        obj.data.materials.append(INK)
    ink_slot = [m.name for m in obj.data.materials].index(INK.name)
    m = obj.modifiers.new("ink", "SOLIDIFY")
    m.thickness = thickness
    m.offset = 1.0
    m.use_flip_normals = True
    m.use_rim = False
    m.material_offset = ink_slot
    m.material_offset_rim = ink_slot


def put(obj, name, material=None, outline=True):
    obj.name = name
    if material:
        obj.data.materials.append(material)
    if outline:
        ink(obj)
    obj.data.shade_flat()
    return obj


RED = mat("red", (0.85, 0.13, 0.1), 0.45)
DARKRED = mat("darkred", (0.5, 0.06, 0.05), 0.5)
STEEL = mat("steel", (0.62, 0.66, 0.7), 0.3, 0.85)
WOOD = mat("wood", (0.42, 0.25, 0.12), 0.7)
STONE = mat("stone", (0.55, 0.52, 0.47), 0.85)
BLUE = mat("blue", (0.1, 0.5, 0.75), 0.45)
YELLOW = mat("yellow", (0.95, 0.6, 0.05), 0.5)
GROUND = mat("ground", (0.72, 0.55, 0.34), 0.9)

bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
put(bpy.context.object, "ground", GROUND, outline=False)

# wooden platform
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.06))
base = bpy.context.object
base.scale = (1.5, 1.1, 0.12)
put(base, "base", WOOD)

# barrel
bpy.ops.mesh.primitive_cylinder_add(radius=0.3, depth=1.45, location=(0, 0, 0.85), vertices=32)
put(bpy.context.object, "barrel", RED)

bpy.ops.mesh.primitive_cylinder_add(radius=0.35, depth=0.09, location=(0, 0, 1.6), vertices=32)
put(bpy.context.object, "flange", DARKRED)

bpy.ops.mesh.primitive_cylinder_add(radius=0.28, depth=0.1, location=(0, 0, 1.69), vertices=32)
put(bpy.context.object, "cap", DARKRED)

for z in (0.5, 1.0, 1.45):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.02, location=(0, 0, z))
    put(bpy.context.object, "band", STEEL)

# lever
bpy.ops.mesh.primitive_cube_add(size=1, location=(0.6, 0, 1.78))
lev = bpy.context.object
lev.scale = (1.25, 0.09, 0.075)
put(lev, "lever", YELLOW)

bpy.ops.mesh.primitive_cylinder_add(radius=0.075, depth=0.34, location=(1.24, 0, 1.78), rotation=(math.pi / 2, 0, 0), vertices=20)
put(bpy.context.object, "grip", mat("rubber", (0.06, 0.06, 0.06), 0.9))

bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=0.3, location=(0, 0, 1.78), rotation=(0, math.pi / 2, 0), vertices=16)
put(bpy.context.object, "pin", STEEL)

# spout
bpy.ops.mesh.primitive_cylinder_add(radius=0.09, depth=0.45, location=(0.42, 0, 1.05), rotation=(0, -1.0, 0), vertices=20)
put(bpy.context.object, "spout", BLUE)

# well
bpy.ops.mesh.primitive_cylinder_add(radius=0.45, depth=0.6, location=(1.05, -0.75, 0.3), vertices=24)
put(bpy.context.object, "well", STONE)
bpy.ops.mesh.primitive_torus_add(major_radius=0.45, minor_radius=0.05, location=(1.05, -0.75, 0.6))
put(bpy.context.object, "well_rim", WOOD)

# Mr Stick
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.33, location=(-0.95, 0.55, 1.78))
put(bpy.context.object, "head", mat("skin", (1.0, 0.96, 0.9), 0.5))
bpy.ops.mesh.primitive_cylinder_add(radius=0.3, depth=0.78, location=(-0.95, 0.55, 1.06), vertices=24)
put(bpy.context.object, "body", RED)
for dx in (-0.13, 0.13):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.065, depth=0.7, location=(-0.95 + dx, 0.55, 0.35), vertices=16)
    put(bpy.context.object, "leg", mat("dark", (0.07, 0.08, 0.1), 0.7))

# lights
bpy.ops.object.light_add(type="AREA", location=(3.5, -4.0, 5.0))
key = bpy.context.object
key.data.energy = 900
key.data.size = 4
key.rotation_euler = (math.radians(50), 0, math.radians(35))

bpy.ops.object.light_add(type="AREA", location=(-4.0, -3.0, 3.0))
rim = bpy.context.object
rim.data.energy = 400
rim.data.color = (0.55, 0.8, 1.0)
rim.rotation_euler = (math.radians(70), 0, math.radians(-45))

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.18, 0.36, 0.52, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.7

# camera: portrait, framing the machine and the character
bpy.ops.object.camera_add(location=(5.2, 5.6, 2.6))
cam = bpy.context.object
cam.data.lens = 50
target = Vector((0.05, 0, 1.05))
direction = target - cam.location
cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
scene.camera = cam

scene.frame_start = 1
scene.frame_end = FRAMES

t0 = time.time()
bpy.ops.render.render(write_still=True)
still_seconds = time.time() - t0

t0 = time.time()
scene.render.filepath = os.path.join(OUT, "anim_")
bpy.ops.render.render(animation=True)
anim_seconds = time.time() - t0

report = {
    "engine": scene.render.engine,
    "still_seconds": round(still_seconds, 2),
    "frames": FRAMES,
    "anim_seconds": round(anim_seconds, 2),
    "seconds_per_frame": round(anim_seconds / FRAMES, 3),
    "resolution": [1080, 1920],
}
with open(os.path.join(OUT, "timing.json"), "w") as f:
    json.dump(report, f, indent=2)
print("BLENDER_TIMING " + json.dumps(report))
