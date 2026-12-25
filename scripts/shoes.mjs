import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import fs from "node:fs";
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const { sin, cos, PI, sqrt, abs, max, min, pow } = Math,
  V = (...a) => new T.Vector3(...a),
  cl = (x) => max(0, min(1, x)),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (x) => cl(x) ** 2 * (3 - 2 * cl(x));
let seed = 42;
const noise = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const tex = async (f) => {
  let b = Buffer.alloc(256 * 256 * 3);
  for (let i = 0; i < 65536; i++) b.set(f(i % 256, i >> 8), i * 3);
  return sharp(b, { raw: { width: 256, height: 256, channels: 3 } })
    .png()
    .toBuffer();
};
const skin = await tex(() => [120 + noise() * 16, 120 + noise() * 16, 255]),
  knit = await tex((x, y) => [
    128 + 35 * sin((x * PI) / 4),
    128 + 35 * cos((y * PI) / 4),
    246,
  ]),
  orm = await tex(() => [237 + noise() * 18, 200 + noise() * 55, 255]);
fs.mkdirSync("public/models", { recursive: true });
const names = [
  ...fs
    .readFileSync("src/data/products.ts", "utf8")
    .matchAll(/slug:\s*"([^"]+)"/g),
].map((a) => a[1]);
for (const [id, name] of names.entries()) {
  const [air, samba, nb, asics, high, vans] = names.map((n) => n === name),
    runner = nb || asics;
  const d = new Document(),
    scene = d.createScene("Studio"),
    buffer = d.createBuffer();
  const groups = {},
    parts = {};
  function add(group, c, g) {
    const k = group + "|" + c;
    (parts[k] ??= []).push(g.index ? g.toNonIndexed() : g);
  }
  function surface(group, c, point, nu = 64, nv = 16, uvMap) {
    let pos = [],
      uv = [],
      idx = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        let u = i / nu,
          v = j / nv,
          a = pos.length / 3;
        pos.push(...point(u, v));
        uv.push(...(uvMap ? uvMap(u, v) : [u * 5, v * 2]));
        if (i * j) idx.push(a - nu - 2, a - nu - 1, a, a - nu - 2, a, a - 1);
      }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(group, c, g);
  }
  function tube(group, c, path, r, N = 28, flat = 1) {
    let pts = Array.from({ length: N + 1 }, (_, i) => V(...path(i / N)));
    let g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), N, r, 8);
    if (flat !== 1) {
      let a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        let p = pts[Math.floor(i / 9)];
        a.setY(i, mix(p.y, a.getY(i), flat));
      }
      g.computeVertexNormals();
    }
    add(group, c, g);
  }
  function ball(group, c, p, x, y, z) {
    add(
      group,
      c,
      new T.SphereGeometry(1, 16, 10).scale(x, y, z).translate(...p),
    );
  }
  function box(group, c, p, x, y, z, angle = 0) {
    add(
      group,
      c,
      new RoundedBoxGeometry(x, y, z, 1, 0.012).rotateY(angle).translate(...p),
    );
  }
  const white = "f5f4f1",
    black = "19191b",
    silver = "bcbec2",
    gun = "57565b",
    gum = "805333",
    upper = air ? "ececef" : nb ? "adaeb0" : asics ? "e8e2d4" : black,
    sole = samba ? gum : white,
    lace = samba ? black : asics ? "e7dfc8" : white;
  const h = [0.355, 0.23, 0.293, 0.277, 0.28, 0.285][id],
    w = [0.555, 0.47, 0.56, 0.52, 0.45, 0.48][id],
    H = high ? 1.38 : samba ? 0.65 : 0.77;
  const W = (x) =>
    w *
    pow(max(0, 1 - pow(abs(x / 1.6), 5)), 0.455) *
    (1 - 0.18 * smooth(x + 0.73) + 0.08 * smooth(x - 0.3));
  const Y = (x) =>
    0.142 * pow(cl((-x - 0.94) / 0.66), 3) + 0.055 * cl((x - 1.22) / 0.38) ** 2;
  const floor = (x) =>
    Y(x) + h + (runner ? 0.185 * smooth(x + 0.38) : 0.03 * smooth(x + 0.6));
  const top = (x) =>
    floor(x) +
    0.345 +
    (H - 0.345) * smooth((x + 0.91) / 1.32) -
    0.11 * smooth((x - 0.3) / 0.45) +
    0.11 * smooth((x - 1) / 0.4) -
    0.26 * cl((-x - 1.28) / 0.32) ** 2 -
    0.22 * cl((x - 1.38) / 0.22) ** 2;
  const cap = (x) => 0.57 * sqrt(max(0, 1 - ((x - 0.906) / 0.526) ** 2));
  const zAt = (x, v) =>
    W(x) * (0.925 - 0.12 * v) * pow(max(0, 1 - v ** 4), 0.38);
  const side = (x, v, s, off = 0) => [
    x,
    mix(floor(x) - 0.025, top(x), v),
    s * (zAt(x, v) + off),
  ];
  const roof = (x, z) =>
    mix(
      floor(x) - 0.025,
      top(x),
      pow(max(0, 1 - pow(abs(z) / (0.815 * W(x)), 1 / 0.38)), 0.25),
    );
  // Trace the top, welt and contact edge of the side illustration for the UV layout.
  const [x0, x1, offset, ridge, welt, edge] = [
    [
      28,
      482,
      0,
      [280, 268, 256, 247, 232, 216, 197, 173, 149, 181, 206, 194, 184],
      [301, 308, 310, 311, 312, 312, 308, 304, 300, 297, 296, 294, 294],
      [342, 354, 357, 359, 359, 359, 359, 359, 359, 358, 358, 356, 352],
    ],
    [
      29,
      480,
      50,
      [248, 237, 226, 217, 207, 191, 174, 157, 150, 185, 192, 177, 212],
      [262, 271, 275, 277, 277, 275, 274, 272, 270, 268, 267, 265, 261],
      [288, 299, 304, 305, 305, 305, 305, 304, 304, 303, 302, 300, 296],
    ],
    [
      23,
      450,
      -320,
      [638, 603, 596, 589, 581, 568, 541, 515, 506, 533, 546, 518, 552],
      [646, 651, 655, 654, 652, 651, 648, 638, 631, 624, 619, 618, 609],
      [663, 667, 685, 689, 690, 689, 689, 682, 671, 686, 688, 685, 674],
    ],
    [
      35,
      465,
      50,
      [242, 215, 214, 209, 204, 182, 156, 132, 142, 171, 174, 141, 219],
      [258, 269, 274, 277, 280, 280, 279, 272, 262, 254, 248, 247, 249],
      [264, 290, 300, 311, 313, 314, 313, 308, 300, 310, 312, 309, 303],
    ],
    [
      30,
      448,
      -320,
      [647, 631, 630, 631, 619, 610, 599, 577, 536, 480, 476, 477, 480],
      [647, 654, 661, 667, 672, 674, 675, 676, 675, 673, 672, 670, 670],
      [674, 688, 703, 711, 714, 714, 714, 713, 713, 712, 711, 710, 707],
    ],
    [
      31,
      478,
      -690,
      [990, 975, 965, 954, 943, 921, 895, 866, 889, 905, 911, 898, 928],
      [
        997, 1004, 1006, 1007, 1009, 1009, 1008, 1007, 1006, 1004, 1002, 1001,
        997,
      ],
      [
        1034, 1041, 1047, 1050, 1051, 1051, 1050, 1049, 1048, 1048, 1047, 1046,
        1044,
      ],
    ],
  ][id];
  const sample = (row, u) => {
    let a = cl(u) * 12,
      j = Math.min(11, Math.floor(a));
    return mix(row[j], row[j + 1], a - j);
  };
  const atlas = (u, v, base = false) => [
    mix(x0, x1, u) / 506,
    (offset +
      mix(sample(base ? edge : welt, u), sample(base ? welt : ridge, u), v)) /
      504,
  ];
  for (const s of [-1, 1]) {
    const group = s > 0 ? "Outside" : "Inside";
    const panel = (u, v, off = 0) => {
      let x = 3.2 * u - 1.6;
      return side(x, v * pow(1 - cap(x) ** (1 / 0.38), 0.25), s, off);
    };
    surface("Upper", nb ? upper : "Panel", panel, 128, 32, atlas);
    if (nb)
      surface(group, "Panel", (u, v) => panel(u, v, 0.008), 128, 32, atlas);
    surface(
      "Sole",
      "Panel",
      (u, v) => {
        let x = 3.2 * u - 1.6;
        return [
          x,
          mix(Y(x), floor(x), v),
          s *
            W(x) *
            (0.95 +
              0.05 * sin(PI * v) +
              (runner ? 0.08 * sin(PI * v) * cos(32 * u) : 0)),
        ];
      },
      120,
      22,
      (u, v) => atlas(u, v, true),
    );
    for (const v of runner ? [0.99] : [0.04, 0.99])
      tube(
        "Sole",
        (high || vans) && v === 0.91 ? black : sole,
        (t) => {
          let x = 3.2 * t - 1.6;
          return [
            x,
            mix(Y(x), floor(x), v),
            s * W(x) * (0.95 + 0.05 * sin(PI * v)),
          ];
        },
        0.011,
        96,
      );
    if (!runner)
      for (let j = 0; j < 68; j++) {
        let x = -1.58 + (3.16 * j) / 67;
        box(
          "Sole",
          sole,
          [x, Y(x) + 0.025, s * W(x) * 0.94],
          0.028,
          0.075,
          0.039,
        );
      }
    function stripe(c, coords, width, off = 0.025, part = group) {
      let line = new T.CatmullRomCurve3(coords.map(([x, v]) => V(x, v, 0)));
      const f = (t, b) => {
        let { x, y } = line.getPoint(t),
          dir = line.getTangent(t),
          q = (b - 0.5) * (typeof width === "function" ? width(t) : width);
        return side(x - dir.y * q, min(0.996, max(0, y + dir.x * q)), s, off);
      };
      surface(part, c, f, 48, 5);
      for (let b of [0, 1]) tube(part, c, (t) => f(t, b), 0.005, 48);
    }
    stripe(
      runner ? silver : upper,
      [
        [-0.88, 0.83],
        [-0.5, 0.87],
        [0, 0.91],
        [0.32, 0.93],
      ],
      0.117,
      0.02,
      "Upper",
    );
    if (high && s === -1) {
      ball(group, white, [1.02, 1.23, -0.324], 0.244, 0.244, 0.04);
      for (let j = 0; j < 5; j++)
        tube(
          group,
          "23263d",
          (t) => [
            1.02 + 0.14 * mix(sin(j * 2.513), sin((j + 1) * 2.513), t),
            1.23 + 0.14 * mix(cos(j * 2.513), cos((j + 1) * 2.513), t),
            -0.367,
          ],
          0.018,
        );
    }
  }
  for (const v of [0, 1])
    surface(
      "Sole",
      v ? sole : high || vans ? gum : runner ? gun : sole,
      (u, t) => {
        let x = 3.2 * u - 1.6;
        return [x, v ? floor(x) - 0.012 : Y(x), (0.5 - t) * 1.92 * W(x)];
      },
    );
  if (air)
    for (let x of [-0.85, 0.99])
      for (let i = 1; i <= 7; i++)
        add(
          "Sole",
          white,
          new T.TorusGeometry(0.056 * i, 0.017, 6, 42)
            .rotateX(PI / 2)
            .translate(x, -0.012, 0),
        );
  for (let j = 0; j < 23; j++) {
    let x = -1.5 + j * 0.135;
    for (let k = -3; k <= 3; k++) {
      let z = k * 0.135;
      if (abs(z) < W(x) * 0.85 && (!air || abs(x) < 0.43))
        box(
          "Sole",
          high || vans ? gum : runner ? gun : sole,
          [x, Y(x) - 0.009, z],
          0.086,
          0.034,
          0.105,
          vans ? 0.785 : 0.12,
        );
    }
  }
  const rim = (t) => {
    let x = 0.906 + 0.526 * cos(t * PI * 2);
    return side(
      x,
      pow(1 - cap(x) ** (1 / 0.38), 0.25),
      sin(t * PI * 2) > 0 ? 1 : -1,
    );
  };
  tube("Upper", upper, rim, 0.036, 100);
  surface(
    "Upper",
    air ? "bfbfc4" : gun,
    (u, v) => {
      let [x, y, z] = rim(u);
      return [mix(x, 0.9, v * 0.19), mix(y, floor(x), v), z * (1 - 0.18 * v)];
    },
    96,
  );
  const end = high ? 0.38 : 0.31;
  surface("Tongue", upper, (u, v) => {
    let x = mix(-0.83, end + 0.14, u),
      z = (v - 0.5) * 0.443;
    return [x, roof(x, z) + 0.032 + 0.13 * u ** 7, z];
  });
  for (const s of [-1, 1])
    tube(
      "Tongue",
      upper,
      (t) => {
        let x = mix(-0.83, end + 0.14, t);
        return [x, roof(x, 0.218) + 0.032 + 0.13 * t ** 7, s * 0.218];
      },
      0.018,
    );
  for (let k = 0; k < 7; k++)
    for (let s of [-1, 1]) {
      let x = mix(-0.78, end, k / 6),
        z = s * (0.247 - (0.05 * k) / 6);
      let eye = [x, roof(x, z) + 0.024, z];
      ball("Upper", high ? silver : upper, eye, 0.055, 0.021, 0.055);
      ball("Upper", gun, [x, eye[1] + 0.017, z], 0.032, 0.012, 0.032);
      tube(
        "Tongue",
        lace,
        (t) => {
          let a = x + (k === 6 ? 0 : 0.14) * t,
            b = z * (1 - 2 * t);
          return [a, roof(a, b) + 0.04 + (0.063 + s * 0.018) * sin(PI * t), b];
        },
        0.038,
        24,
        0.59,
      );
    }
  if (air) {
    box("Tongue", silver, [-0.79, top(-0.79) + 0.13, 0], 0.109, 0.037, 0.19);
    for (let j = 0; j < 5; j++)
      for (let k = -3; k <= 3; k++) {
        let x = -1.383 + j * 0.093 + 0.048 * abs(k),
          z = k * 0.085;
        ball("Upper", gun, [x, roof(x, z) + 0.004, z], 0.014, 0.005, 0.014);
      }
  }
  if (high)
    surface("Upper", white, (u, v) => {
      let x = -1.599 + 0.6 * u,
        z = W(x) * 0.905 * cos(PI * v);
      return [x, roof(x, z) + 0.018, z];
    });
  const texture = (bytes) =>
    d.createTexture().setImage(bytes).setMimeType("image/png");
  const colorMap = texture(
    await sharp("public/images/products/" + name + "/01-side.webp")
      .png()
      .toBuffer(),
  );
  const a = texture(skin),
    b = texture(knit),
    o = texture(orm),
    mats = {};
  for (const [key, list] of Object.entries(parts)) {
    let [group, c] = key.split("|");
    let mesh = groups[group];
    if (!mesh) {
      mesh = groups[group] = d.createMesh(group);
      scene.addChild(d.createNode(group).setMesh(mesh));
    }
    const g = mergeGeometries(list),
      p = d.createPrimitive();
    for (let [n, att] of [
      ["position", "POSITION"],
      ["normal", "NORMAL"],
      ["uv", "TEXCOORD_0"],
    ]) {
      let v = g.attributes[n];
      p.setAttribute(
        att,
        d
          .createAccessor()
          .setType("VEC" + v.itemSize)
          .setArray(v.array)
          .setBuffer(buffer),
      );
    }
    const fabric =
      group === "Tongue" || (group === "Upper" && (runner || high || vans));
    const mat = (mats[c + fabric] ??= d
      .createMaterial(c)
      .setDoubleSided(true)
      .setBaseColorFactor([
        ...new T.Color(c === "Panel" ? "#ffffff" : "#" + c).toArray(),
        1,
      ])
      .setMetallicFactor(c === silver ? 0.38 : 0)
      .setRoughnessFactor(fabric ? 0.94 : 0.72)
      .setMetallicRoughnessTexture(o)
      .setOcclusionTexture(o)
      .setNormalTexture(fabric ? b : a));
    if (c === "Panel") mat.setBaseColorTexture(colorMap);
    mesh.addPrimitive(p.setMaterial(mat));
  }
  await d.transform(
    weld(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await io.write("public/models/" + name + ".glb", d);
  console.log(name);
}
