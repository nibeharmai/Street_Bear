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
const skin = await tex(() => [109 + noise() * 38, 109 + noise() * 38, 255]),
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
  // The upper and sole share a continuous footprint. Use angular samples so the
  // heel and toe get as much detail as the long sides of the shoe.
  const W = (x) =>
    w *
    pow(max(0, 1 - pow(abs(x / 1.6), 4.6)), 0.48) *
    (1 - 0.19 * smooth((x + 0.74) / 1.1) + 0.105 * smooth((x - 0.27) / 0.78));
  const front = (x) => cl((-x - 0.99) / 0.61);
  const heel = (x) => cl((x - 1.1) / 0.5);
  const Y = (x) =>
    (runner ? 0.214 : 0.134) * front(x) ** 2.4 +
    0.064 * heel(x) ** 2 +
    (runner ? 0.066 * Math.exp(-((x - 0.23) ** 2) / 0.033) : 0);
  const floor = (x) =>
    h +
    Y(x) * 0.68 +
    (runner ? 0.177 * smooth((x + 0.42) / 1.3) : 0.033 * smooth(x + 0.45));
  const highPoint = [0.805, 0.694, 0.842, 0.805, 1.34, 0.69][id];
  const top = (x) => {
    let toe = [0.36, 0.322, 0.38, 0.343, 0.285, 0.312][id];
    return (
      h +
      toe +
      (highPoint - toe) *
        smooth((x + (high ? 0.78 : 0.97)) / (high ? 1.27 : 1.43)) -
      0.127 * smooth((x - 0.29) / 0.48) +
      0.122 * smooth((x - 1.0) / 0.4) +
      (runner ? 0.165 * smooth((x + 0.65) / 1.2) : 0) -
      0.112 * front(x) ** 4 -
      (high ? 0.08 : 0.096) * heel(x) ** 4
    );
  };
  const X = (u) => -1.6 * cos(PI * u);
  const hole = (x) => 0.68 * sqrt(max(0, 1 - ((x - 0.912) / 0.538) ** 2));
  const limit = (x) => pow(max(0, 1 - hole(x) ** (1 / 0.4)), 1 / 3.6);
  const zAt = (x, v) =>
    W(x) *
    (0.936 - 0.135 * v + 0.024 * sin(PI * v)) *
    pow(max(0, 1 - v ** 3.6), 0.4);
  const side = (x, v, s, off = 0) => {
    const shift = (0.121 * front(x) ** 2 - 0.056 * heel(x) ** 2) * v * v;
    return [
      x + shift + off * (heel(x) - front(x)),
      mix(floor(x) - 0.02, top(x), v),
      s * (zAt(x, v) + off * min(1, W(x) * 3.6)),
    ];
  };
  const roof = (x, z) => {
    let lo = 0,
      hi = 1;
    for (let j = 0; j < 15; j++) {
      let mid = (lo + hi) * 0.5;
      if (zAt(x, mid) > abs(z)) lo = mid;
      else hi = mid;
    }
    return mix(floor(x) - 0.02, top(x), (lo + hi) * 0.5);
  };
  const contour = (u, v, s, lift = 0) => {
    const x = X(u),
      r = limit(x) * v;
    return side(x, r, s, lift);
  };
  const leather = air ? "eeeef1" : nb ? "98989a" : asics ? "d5d0c1" : "242426";
  const thread = air
    ? "d8d8dc"
    : runner
      ? "bab7ae"
      : samba
        ? "333333"
        : "ecebe6";
  const groove = air ? "a4a4ab" : runner ? "727270" : "0e0e0f";
  const lining = air
    ? "c3c4c9"
    : nb
      ? "96979a"
      : asics
        ? "bbb6a9"
        : high
          ? "d3cabb"
          : "171719";
  const rubber = air
    ? "e1e1e5"
    : samba
      ? "77462a"
      : runner
        ? "d1ccbf"
        : "e7e5df";
  // Use discrete thread segments lying on the underlying surface instead of
  // drawing a dashed pattern on a flat plane.
  function seam(group, path, color = thread, width = 0.004, n = 32) {
    for (let j = 0; j < n; j++) {
      const a = V(...path((j + 0.08) / n)),
        b = V(...path((j + 0.84) / n));
      const axis = b.clone().sub(a),
        len = axis.length();
      if (len < 0.0002) continue;
      const c = a.clone().lerp(b, 0.5);
      const g = new T.CylinderGeometry(width, width, len, 5, 1, false);
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.normalize()),
      ).translate(...c.toArray());
      add(group, color, g);
    }
  }
  function patch(group, c, s, coords, width, lift = 0.014, sewn = true) {
    const line = new T.CatmullRomCurve3(coords.map(([x, v]) => V(x, v, 0)));
    const point = (u, t, extra = 0) => {
      const pt = line.getPoint(u),
        tan = line.getTangent(u);
      const r = (t - 0.5) * (typeof width === "function" ? width(u) : width);
      const x = T.MathUtils.clamp(pt.x - tan.y * r, -1.59, 1.59);
      return side(x, cl(pt.y + tan.x * r) * limit(x), s, lift + extra);
    };
    surface(group, c, point, 70, 7);
    for (let t of [0, 1]) {
      tube(group, c, (u) => point(u, t), 0.007, 64);
      if (sewn)
        seam(
          group,
          (u) => point(u, 0.1 + t * 0.8, 0.003),
          c === white ? "c2c3c6" : thread,
          0.0036,
          34,
        );
    }
  }
  const solePoint = (x, t, s, extra = 0) => {
    let z = W(x) * (0.956 + 0.044 * sin(PI * t));
    if (runner)
      z += min(0.13, W(x) * 0.26) * sin(PI * t) * (0.55 + 0.45 * cos(x * 12));
    return [
      x + (heel(x) - front(x)) * extra,
      mix(Y(x), floor(x), t),
      s * (z + extra * min(1, W(x) * 4)),
    ];
  };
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
  // Map the illustrated mesh/suede panels on the runners. Other models use
  // separate coloured layers for leather, foxing, appliqués and stitching.
  const colorMapUV = (u, v, isSole = false) =>
    atlas((X(u) + 1.6) / 3.2, v, isSole);
  for (const s of [-1, 1]) {
    const group = s === 1 ? "Outside" : "Inside";
    const part = nb ? group : "Upper";
    const panel = (u, v) => contour(u, 1 - (1 - v) ** 1.55, s);
    surface(
      "Upper",
      asics ? "Panel" : upper,
      panel,
      136,
      42,
      asics
        ? (u, v) => colorMapUV(u, 1 - (1 - v) ** 1.55)
        : (u, v) => [u * 6, v * 2],
    );
    if (nb)
      surface(
        part,
        "Panel",
        (u, v) => contour(0.03 + 0.94 * u, v * 0.982, s, 0.008),
        132,
        32,
        (u, v) => colorMapUV(0.03 + 0.94 * u, v * 0.982),
      );
    surface(
      "Sole",
      runner ? "Panel" : rubber,
      (u, v) => solePoint(X(u), v, s),
      140,
      25,
      runner ? (u, v) => colorMapUV(u, v, true) : undefined,
    );
    for (const t of runner
      ? [0.028, 0.989]
      : air
        ? [0.035, 0.18, 0.81, 0.975]
        : [0.047, 0.17, 0.912, 0.985]) {
      tube(
        "Sole",
        t === 0.912 && (vans || high) ? black : t === 0.81 ? "babbbf" : rubber,
        (u) => solePoint(X(u), t, s, 0.003),
        t === 0.912 ? 0.016 : 0.007,
        148,
      );
    }
    if (!runner) {
      if (air || samba)
        seam(
          "Sole",
          (u) => solePoint(X(u), air ? 0.823 : 0.79, s, 0.01),
          air ? "e9e9ee" : "4b2919",
          0.0065,
          88,
        );
      if (air || samba) {
        for (let j = 0; j < 90; j++) {
          const u = (j + 0.5) / 90,
            off = 0.0038;
          surface(
            "Sole",
            rubber,
            (t, v) =>
              solePoint(
                X(u + (t - 0.5) * 0.006),
                samba ? 0.72 + v * 0.188 : v * 0.177,
                s,
                off + 0.006 * sin(PI * t),
              ),
            4,
            3,
          );
        }
      }
    }
    // The toe overlay follows the dome onto the vamp. Twin seams delineate
    // the leather, suede or rubber toe guard.
    const mouth = high
      ? -0.982
      : samba
        ? -0.96
        : vans
          ? -0.87
          : runner
            ? -1.03
            : -0.93;
    function toe(t, v, extra = 0) {
      const yv = v * 0.93 + 0.07;
      const start = -1.6 + (mouth + 1.6) * t;
      const c = high ? 1 : mix(0.43, 0.695, 1 - (1 - t) ** 2);
      const r = high ? 1 - (1 - yv) ** 2 : mix(0.038, c, yv);
      const x = start + 0.12 * (1 - r) ** 2 * t;
      const p = side(x, r, s, 0.012 + extra);
      if (high) {
        p[1] += 0.012 + 0.007 * r;
        p[0] -= 0.013 * r;
        p[2] -= s * (0.012 + extra) * min(1, W(x) * 3.6) * r ** 6;
      }
      return p;
    }
    if (!runner) {
      const color = high ? "f3f1e9" : samba ? "383739" : leather;
      surface("Upper", color, toe, 54, 18);
      if (!high) {
        tube("Upper", groove, (u) => toe(u, 1), 0.008, 58);
        for (const v of [0.88, 0.946])
          seam("Upper", (t) => toe(t, v, 0.004), thread, 0.0038, 23);
      }
      for (const u of [0.93, 0.982])
        seam("Upper", (v) => toe(u, v, 0.003), thread, 0.004, 9);
      if (air || samba || vans) {
        patch(
          "Upper",
          leather,
          s,
          [
            [mouth + 0.17, 0.01],
            [mouth + 0.12, 0.44],
            [mouth, 0.72],
            [mouth + 0.11, 0.898],
          ],
          0.094,
          0.019,
          false,
        );
        seam(
          "Upper",
          (v) => side(mouth + 0.217 - 0.113 * v, v * 0.77, s, 0.026),
          thread,
          0.004,
          12,
        );
      }
    }
    // Quarter and heel counter with a curved edge and double topstitching.
    if (!runner) {
      const edge = (v) =>
        air
          ? 0.81 - 0.31 * v + 0.04 * sin(v * PI)
          : high
            ? 1.26 - 0.26 * v
            : 1.04 - 0.14 * v + 0.08 * cos(v * PI);
      function quarter(u, t, extra = 0) {
        const x = mix(edge(t), 1.6, 1 - (1 - u) ** 1.6);
        return side(x, limit(x) * t * (air ? 0.865 : 0.785), s, 0.012 + extra);
      }
      surface("Upper", leather, quarter, 60, 26);
      tube("Upper", groove, (t) => quarter(0, t), 0.005, 42);
      for (const u of [0.017, 0.043])
        seam("Upper", (t) => quarter(u, t, 0.003), thread, 0.0036, 19);
      tube("Upper", groove, (u) => quarter(u, 1), 0.005, 50);
      seam("Upper", (u) => quarter(u, 0.964, 0.004), thread, 0.0038, 29);
    }
    if (air) {
      // An inset layer casts a narrow occlusion seam under the raised swoosh.
      const swoosh = [
        [-0.105, 0.631],
        [-0.264, 0.407],
        [-0.235, 0.304],
        [-0.127, 0.263],
        [0.128, 0.33],
        [0.769, 0.535],
        [1.36, 0.708],
      ];
      const width = (u) => 0.018 + 0.321 * (1 - u) ** 0.85 * min(1, 5.3 * u);
      patch(group, "bcbcc1", s, swoosh, (u) => width(u) + 0.015, 0.021, false);
      patch(group, "f2f2f3", s, swoosh, width, 0.028, true);
      for (let x of [-0.04, 0.34]) {
        const p = side(x, 0.142, s, 0.004);
        ball(group, "737478", p, 0.015, 0.015, 0.006);
      }
      const ridge = (a, b) =>
        tube(
          "Sole",
          "f2f2f3",
          (u) => solePoint(mix(a, b, u), 0.47, s, 0.011),
          0.012,
          32,
        );
      ridge(0.39, 0.92);
      ridge(1.235, 1.574);
      if (s === 1)
        surface(
          "Sole",
          "airType",
          (u, v) => solePoint(0.924 + u * 0.31, 0.316 + v * 0.362, s, 0.009),
          26,
          5,
          (u, v) => [u, 1 - v],
        );
    }
    if (samba) {
      for (let i = 0; i < 3; i++) {
        const x = -0.505 + i * 0.277;
        const strip = (u, t, off = 0) =>
          side(
            x + 0.328 * t + (u - 0.5) * (0.154 + 0.014 * Math.cos(t * 42 * PI)),
            0.008 + 0.835 * t,
            s,
            0.029 + off,
          );
        surface(group, white, strip, 6, 104);
        for (let u of [0.14, 0.86])
          seam(group, (t) => strip(u, t, 0.003), "c7c7c4", 0.0036, 13);
      }
      if (s === 1)
        surface(
          group,
          "sambaType",
          (u, v) =>
            side(
              0.326 + 0.37 * u + 0.044 * v,
              0.501 + 0.075 * u + 0.163 * v,
              s,
              0.028,
            ),
          30,
          5,
          (u, v) => [u, 1 - v],
        );
    }
    if (vans) {
      patch(
        group,
        white,
        s,
        [
          [-0.66, 0.59],
          [-0.42, 0.455],
          [-0.16, 0.532],
          [0.266, 0.755],
          [0.506, 0.536],
          [0.895, 0.335],
          [1.257, 0.36],
        ],
        0.125,
        0.03,
      );
      seam(
        group,
        (t) => side(-0.8 + 1.42 * t, 0.087 + 0.21 * sin(t * PI) ** 2, s, 0.012),
        thread,
        0.004,
        32,
      );
    }
    if (high) {
      const ankle = (u) =>
        side(0.29 + 1.27 * u, 0.91 * limit(0.29 + 1.27 * u), s, 0.014);
      seam(group, ankle, thread, 0.004, 36);
      if (s === -1) {
        const patchPoint = (u, v) => {
          let x = 0.898 + 0.257 * cos(2 * PI * u) * v;
          return side(x, 0.64 + sin(2 * PI * u) * v * 0.203, s, 0.028);
        };
        surface(group, "chuck", patchPoint, 64, 15, (u, v) => [
          0.5 - 0.499 * cos(2 * PI * u) * v,
          0.5 - 0.499 * sin(2 * PI * u) * v,
        ]);
        tube(group, white, (t) => patchPoint(t, 1), 0.008, 56);
      }
      for (const x of [0.01, 0.273]) {
        const p = side(x, 0.105, s, 0.005);
        ball(group, "111111", p, 0.044, 0.044, 0.008);
        add(
          group,
          silver,
          new T.TorusGeometry(0.04, 0.009, 7, 24).translate(...p),
        );
      }
    }
    if (runner) {
      // A narrow reflective binding and a rigid back panel follow the mesh.
      patch(
        part,
        nb ? "89898e" : "c6c3bc",
        s,
        [
          [0.68, 0.016],
          [0.91, 0.222],
          [1.204, 0.38],
          [1.56, 0.331],
        ],
        0.096,
        0.023,
        true,
      );
      patch(
        part,
        nb ? "b7b6b5" : "c9c6bf",
        s,
        [
          [-1.535, 0.29],
          [-1.365, 0.336],
          [-1.142, 0.3],
          [-0.907, 0.33],
          [-0.73, 0.69],
        ],
        0.092,
        0.022,
        true,
      );
      for (const x of [-1.22, -0.62, 0.65, 1.17]) {
        const width = nb ? 0.24 : 0.205;
        surface(
          "Sole",
          nb ? "d6d3cc" : "8a8268",
          (u, v) => {
            const xx = x + width * (2 * u - 1),
              t = 0.04 + (0.23 + 0.25 * (x > 0)) * v * sin(PI * u) ** 0.7;
            return solePoint(
              xx,
              t,
              s,
              0.004 + 0.051 * sin(PI * u) * sin(PI * v),
            );
          },
          24,
          9,
        );
      }
    }
  }
  // The tread is continuous along the rockered underside, including both ends.
  for (const v of [0, 1])
    surface(
      "Sole",
      v ? sole : high || vans ? gum : runner ? "3a3937" : rubber,
      (u, t) => {
        const x = X(u);
        return [x, v ? floor(x) - 0.006 : Y(x), (0.5 - t) * 1.916 * W(x)];
      },
      128,
      5,
    );
  if (high || vans) {
    for (const s of [-1, 1])
      for (let n = 0; n < 34; n++) {
        const a = (n + 0.5) / 34;
        surface(
          "Sole",
          rubber,
          (u, t) => {
            const x = X((a + (u - 0.5) * 0.022) * 0.287);
            return solePoint(
              x,
              0.09 + t * 0.541,
              s,
              0.002 + 0.006 * sin(PI * u) * sin(t * 3 * PI),
            );
          },
          4,
          7,
        );
      }
  }
  if (air) {
    for (const [x, r] of [
      [-0.731, 0.459],
      [0.905, 0.383],
    ]) {
      for (let i = 1; i <= 9; i++)
        tube(
          "Sole",
          "dbdce0",
          (t) => {
            const a = PI * 2 * t,
              xx = x + (cos(a) * r * i) / 9;
            return [xx, Y(xx) - 0.012, (sin(a) * r * i) / 9];
          },
          0.015,
          54,
        );
    }
  }
  for (let j = 0; j < 30; j++) {
    const x = -1.52 + j * 0.104;
    for (let k = -5; k <= 5; k++) {
      const z = k * 0.094 + (high || vans ? (j % 2) * 0.047 : 0);
      if (abs(z) > W(x) * 0.928 - 0.045) continue;
      if (
        air &&
        (Math.hypot(x + 0.731, z) < 0.495 || Math.hypot(x - 0.905, z) < 0.417)
      )
        continue;
      if (vans || high) {
        const g = new T.TorusGeometry(0.048, 0.009, 5, 4)
          .rotateX(PI / 2)
          .translate(x, Y(x) - 0.009, z);
        add("Sole", "915c37", g);
      } else {
        const g = new T.BoxGeometry(0.083, 0.032, 0.076).rotateY(
          (runner ? 0.26 : 0.067) * Math.sign(z),
        );
        g.rotateZ((Y(x + 0.004) - Y(x - 0.004)) / 0.008).translate(
          x,
          Y(x) - 0.009,
          z,
        );
        add(
          "Sole",
          runner
            ? j % 7 === 0
              ? "938e81"
              : "282826"
            : air
              ? "e7e7ea"
              : "60371f",
          g,
        );
      }
    }
  }

  // Collar piping, rolled padding and lining extend into the footwell.
  function rim(t) {
    const a = 2 * PI * t,
      x = 0.912 + 0.538 * cos(a);
    return side(x, limit(x), sin(a) > 0 ? 1 : -1);
  }
  function cuff(u, v) {
    const [x, y, z] = rim(u),
      ax = x - 0.906;
    const roll = sin(PI * v);
    return [
      x - ax * (0.125 * v - 0.044 * roll),
      y + 0.077 * roll - 0.034 * v,
      z * (1 - 0.216 * v + 0.142 * roll),
    ];
  }
  surface("Upper", high ? black : upper, cuff, 144, 14);
  tube("Upper", upper, (u) => cuff(u, 0.05), high ? 0.012 : 0.02, 136);
  surface(
    "Upper",
    lining,
    (u, t) => {
      const [x, y, z] = cuff(u, 1);
      return [
        mix(x, 0.9, 0.09 * t),
        mix(y, floor(x) - 0.006, t),
        z * (1 - 0.09 * t),
      ];
    },
    112,
    18,
  );
  ball(
    "Upper",
    samba ? "222222" : high ? "d3c7b1" : runner ? "787672" : "aaa9ac",
    [0.91, floor(0.91) + 0.022, 0],
    0.48,
    0.065,
    0.247,
  );
  // Use one wrap across the back rather than mirroring two side textures
  // over the vertical centre line. The patch also follows the rounded heel.
  const wrap = (u, t, off = 0) => {
    const q = 2 * u - 1,
      x = 1.6 - (high ? 0.22 : 0.51) * q * q;
    const low =
      (air ? 0.564 : samba ? 0.55 : nb ? 0.32 : 0.447) + 0.151 * q * q;
    const v = mix(low, 0.989, t) * limit(x);
    return side(x, v, q <= 0 ? 1 : -1, 0.018 + off);
  };
  // Centre-back seam, stabiliser and the independent outsole bumper.
  if (runner || high || air) {
    const guard = (u, t, extra = 0) => {
      const a = 2 * u - 1,
        x = 1.6 - (runner ? 0.147 : high ? 0.038 : 0.026) * a * a;
      return side(
        x,
        t * (high ? 0.93 : air ? 0.64 : 0.432),
        a < 0 ? 1 : -1,
        0.016 + extra,
      );
    };
    const tone = high ? "242427" : air ? "e7e7ea" : nb ? "828288" : "aaa69e";
    surface("Upper", tone, guard, 48, 20);
    for (const u of [0.068, 0.932])
      seam(
        "Upper",
        (v) => guard(u, v, 0.003),
        high ? "a4a4a6" : thread,
        0.0036,
        18,
      );
    if (runner) {
      const bumper = (u, v) => {
        const q = 2 * u - 1;
        return solePoint(
          1.6 - 0.206 * q * q,
          0.038 + v * (0.69 - 0.12 * q * q),
          q < 0 ? 1 : -1,
          0.024,
        );
      };
      surface("Sole", nb ? "d2cec5" : "aba799", bumper, 60, 8);
      tube(
        "Sole",
        runner ? "83817a" : rubber,
        (u) => bumper(u, 0.83),
        0.011,
        65,
      );
      const shield = (u, v) => {
        const q = 2 * u - 1,
          x = 1.6 - 0.453 * q * q;
        return side(
          x,
          0.082 + 0.211 * v + 0.067 * q * q,
          q < 0 ? 1 : -1,
          0.033,
        );
      };
      surface("Upper", nb ? "595a61" : silver, shield, 56, 8);
      tube("Upper", "58575a", (t) => shield(t, 0.031), 0.011, 62);
      tube("Upper", silver, (t) => shield(t, 0.982), 0.007, 62);
    }
  }
  const tab = air
    ? "e9e9ee"
    : samba
      ? "f5f4ed"
      : nb
        ? "797a7f"
        : asics
          ? "b8b6af"
          : black;
  surface("Upper", tab, wrap, 115, 22);
  tube("Upper", groove, (t) => wrap(t, 0), 0.007, 100);
  for (const v of [0.069, 0.9])
    seam(
      "Upper",
      (u) => wrap(u, v, 0.0035),
      samba ? "c9c8bf" : thread,
      0.004,
      42,
    );
  if (!high && !vans)
    surface(
      "Upper",
      "backPrint",
      (u, v) => wrap(0.336 + 0.328 * u, 0.13 + 0.74 * v, 0.007),
      64,
      18,
      (u, v) => [u, 1 - v],
    );
  if (high || vans)
    surface(
      "Sole",
      "rubberPrint",
      (u, v) => {
        const a = u * 2 - 1;
        return solePoint(
          1.6 - 0.102 * a * a,
          0.205 + 0.635 * v,
          a < 0 ? 1 : -1,
          0.012,
        );
      },
      42,
      10,
      (u, v) => [u, 1 - v],
    );
  // Carry the mesh across the runner toe where planar side UVs would stretch.
  if (runner) {
    // Rubber rises around the toe. Keep the wrap continuous across the centre line.
    const tip = (u, v) => {
      const q = 2 * u - 1,
        x = -1.6 + (0.102 + 0.087 * (1 - v)) * q * q,
        sign = q < 0 ? 1 : -1;
      return solePoint(x, 0.016 + v * (0.984 - 0.73 * q * q), sign, 0.018);
    };
    const tipColor = nb ? "555557" : "8d856f";
    surface("Sole", tipColor, tip, 48, 14);
    tube("Sole", tipColor, (u) => tip(u, 1), 0.008, 42);
    const cap = (u, v) => {
      const q = 2 * u - 1;
      return side(
        -1.6 + (0.198 - 0.076 * v) * q * q,
        0.083 + v * (0.87 - 0.61 * q * q),
        q < 0 ? 1 : -1,
        0.024,
      );
    };
    surface("Upper", nb ? "8c8b8b" : "beb9aa", cap, 52, 16);
    tube("Upper", nb ? "aeaba9" : "ddd8cb", (u) => cap(u, 1), 0.009, 54);
    seam("Upper", (u) => cap(u, 0.902), thread, 0.004, 27);
    function meshVamp(u, v) {
      const z = (v - 0.5) * 0.59;
      const x = mix(-1.438 + 0.162 * (2 * v - 1) ** 2, -0.662, u);
      return [x, roof(x, z) + 0.018, z];
    }
    surface("Upper", "weave", meshVamp, 56, 30, (u, v) => [u * 1.1, v]);
    tube("Upper", nb ? "878787" : "c6c0b4", (v) => meshVamp(0, v), 0.017, 32);
    for (let v of [0, 1])
      tube("Upper", nb ? "979695" : "c7c3bb", (u) => meshVamp(u, v), 0.016, 28);
  }
  // The tongue rises above the opening. The eye stays use the same roof
  // function as the laces. Circular cross sections make the holes recessed.
  const xstart = air ? -0.816 : high ? -0.784 : samba ? -0.785 : -0.72;
  const xend = high ? 0.39 : 0.318;
  const throat = (x, z) =>
    roof(x, z) + 0.024 + 0.122 * cl((x - 0.14) / 0.396) ** 2;
  const tongue = (u, v) => {
    const z = (v - 0.5) * (0.418 + 0.067 * u);
    const x =
      mix(xstart - 0.054, xend + 0.185, u) - 0.059 * (2 * v - 1) ** 6 * u ** 5;
    return [x, throat(x, z), z];
  };
  surface(
    "Tongue",
    air ? "d8d9dc" : samba ? "25252a" : runner ? lining : upper,
    tongue,
    72,
    26,
  );
  for (const v of [0, 1]) tube("Tongue", upper, (t) => tongue(t, v), 0.019, 56);
  tube("Tongue", upper, (t) => tongue(1, t), 0.022, 34);
  surface(
    "Tongue",
    "tonguePrint",
    (u, v) => {
      const [x, y, z] = tongue(0.837 + v * 0.152, 0.151 + 0.698 * u);
      return [x, y + 0.009, z];
    },
    18,
    14,
    (u, v) => [u, 1 - v],
  );
  const pairs = high ? 8 : 7;
  const pitch = (x) =>
    Math.atan2(roof(x + 0.005, 0) - roof(x - 0.005, 0), 0.01);
  const tie = (u, s) => [
    mix(xstart, xend, u),
    s * (0.225 + 0.046 * sin(PI * u) - 0.029 * u),
  ];
  for (let s of [-1, 1]) {
    const stay = (t, v) => {
      const [x, o] = tie(-0.067 + 1.12 * t, s),
        z = o + (v - 0.5) * s * (high ? 0.098 : 0.157);
      return [x, roof(x, z) + 0.025, z];
    };
    surface(
      "Upper",
      runner ? (nb ? "939496" : "e4dfcd") : leather,
      stay,
      68,
      8,
    );
    for (let v of [0, 1]) {
      tube("Upper", groove, (t) => stay(t, v), 0.006, 65);
      const line = (t) => {
        let [x, y, z] = stay(t, 0.089 + 0.822 * v);
        return [x, y + 0.004, z];
      };
      seam("Upper", line, thread, 0.004, 31);
    }
    for (let j = 0; j < pairs; j++) {
      const k = j / (pairs - 1),
        [x, z] = tie(k, s),
        y = roof(x, z) + 0.027;
      const axis = V(
        -(roof(x + 0.006, z) - roof(x - 0.006, z)) / 0.012,
        1,
        -(roof(x, z + 0.006) - roof(x, z - 0.006)) / 0.012,
      ).normalize();
      const r = high ? 0.042 : 0.032;
      const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), axis);
      add(
        "Upper",
        high || runner ? silver : leather,
        new T.TorusGeometry(r, 0.008, 7, 18)
          .applyQuaternion(q)
          .translate(x, y, z),
      );
      add(
        "Upper",
        "28272b",
        new T.CircleGeometry(r, 20).applyQuaternion(q).translate(x, y, z),
      );
    }
  }
  // Interlaced, broad, rounded cords. The bands of the two diagonals are
  // offset vertically so they cross over and under each other.
  function laceBand(k, s) {
    const [a, z0] = tie(k / (pairs - 1), s);
    const [b, z1] = tie((k + 1) / (pairs - 1), -s);
    const base = k < 0;
    const f = (t, v) => {
      const x = base ? xstart : mix(a, b, t),
        z = base ? mix(-0.229, 0.229, t) : mix(z0, z1, t);
      const curve = pow(sin(PI * t), 0.55);
      const dir = pitch(x),
        angle = 2 * PI * v;
      const dx = 0.0385 * cos(angle);
      const h =
        (base ? 0.044 : s > 0 ? 0.065 : 0.031) * curve + 0.014 * sin(angle);
      return [
        x + dx * cos(dir) - 0.012 * curve,
        throat(x, z) + 0.012 + dx * sin(dir) + h,
        z,
      ];
    };
    surface("Tongue", lace, f, 32, 12, (u, v) => [u * 3, v * 0.75]);
    for (const v of [0, 0.5]) tube("Tongue", lace, (u) => f(u, v), 0.0042, 30);
  }
  laceBand(-1, 1);
  for (let i = 0; i < pairs - 1; i++) for (let s of [-1, 1]) laceBand(i, s);
  if (air) {
    const level = top(xstart) + 0.12;
    const g = new RoundedBoxGeometry(0.116, 0.038, 0.212, 2, 0.014)
      .rotateZ(pitch(xstart))
      .translate(xstart - 0.016, level, 0);
    add("Tongue", silver, g);
    surface(
      "Tongue",
      "clipPrint",
      (u, v) => [
        xstart - 0.016 + (v - 0.5) * 0.084,
        level + 0.021 + (v - 0.5) * 0.084 * Math.tan(pitch(xstart)),
        (u - 0.5) * 0.175,
      ],
      5,
      5,
      (u, v) => [u, 1 - v],
    );
    for (let j = 0; j < 5; j++)
      for (let k = -3; k <= 3; k++) {
        const x = -1.348 + j * 0.083 + 0.017 * k * k,
          z = k * 0.081;
        if (x > -0.89) continue;
        const y = roof(x, z);
        const axis = V(
          -(roof(x + 0.004, z) - roof(x - 0.004, z)) / 0.008,
          1,
          -(roof(x, z + 0.004) - roof(x, z - 0.004)) / 0.008,
        ).normalize();
        const rot = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), axis);
        add(
          "Upper",
          "bbbcc1",
          new T.TorusGeometry(0.012, 0.0026, 5, 12)
            .applyQuaternion(rot)
            .translate(x, y + 0.002, z),
        );
        add(
          "Upper",
          "53545a",
          new T.CircleGeometry(0.0115, 14)
            .applyQuaternion(rot)
            .translate(x, y + 0.002, z),
        );
      }
  }

  const texture = (bytes) =>
    d.createTexture().setImage(bytes).setMimeType("image/png");
  const a = texture(skin),
    b = texture(knit),
    o = texture(orm),
    mats = {};
  const stamps = {};
  if (runner)
    stamps.weave = texture(
      await tex((x, y) => {
        const a = cos(((x - y) * PI) / 4) * cos(((x + y) * PI) / 4);
        const light =
          (nb ? 169 : 211) +
          31 * a -
          52 * max(0, a) ** 2 +
          15 * sin((y * PI) / 2);
        return [light, light - (nb ? 0 : 4), light + (nb ? 3 : -12)];
      }),
    );
  const word = (
    text,
    y,
    size,
    fill = "#eee",
    weight = "bold",
    style = "normal",
  ) =>
    `<text x="256" y="${y}" text-anchor="middle" fill="${fill}" font-family="Arial" font-weight="${weight}" font-style="${style}" font-size="${size}">${text}</text>`;
  const plate = (color) =>
    `<rect width="512" height="256" rx="8" fill="${color}"/>`;
  const swoosh =
    '<path fill="#aaaab1" d="M66 70Q15 182 128 157L461 73 135 126Q54 140 66 70Z"/>';
  const threeBars =
    '<path fill="#eee" d="M123 109L95 62 146 32 191 109ZM211 109L164 29 212 1 276 109ZM297 109L251 28 298 0 360 109Z"/>';
  const brand = [
    word("NIKE", 107, 116, "#b3b3ba", "bold", "italic") +
      swoosh +
      word("A I R", 224, 69, "#b3b3ba"),
    plate("#234a8a") + threeBars + word("adidas", 212, 117),
    plate("#77787e") +
      word("NB", 128, 142, "#ddd", "bold", "italic") +
      word("9 0 6 0", 226, 90),
    plate("#18191a") +
      word("asics", 127, 132, "#f3f0e2", "bold", "italic") +
      word("GEL-KAYANO 14", 201, 49),
    plate("#e7e6de") +
      word("CONVERSE", 94, 77, "#19191a") +
      word("ALL ★ STAR", 187, 72, "#19191a"),
    plate("#ab2731") + word("VANS", 136, 148) + word("OFF THE WALL", 219, 53),
  ];
  async function stamp(key, body) {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" viewBox="0 0 512 256">' +
      body +
      "</svg>";
    stamps[key] = texture(await sharp(Buffer.from(svg)).png().toBuffer());
  }
  await stamp("tonguePrint", air ? plate("#f6f6f5") + brand[id] : brand[id]);
  if (!high && !vans)
    await stamp(
      "backPrint",
      samba
        ? word("adidas", 178, 137, "#313132")
        : asics
          ? word("GEL", 185, 149, "#252526", "bold", "italic")
          : brand[id],
    );
  else await stamp("rubberPrint", brand[id]);
  if (air) {
    await stamp(
      "airType",
      word("AIR", 210, 221, "#a4a4ab", "bold", "italic") +
        word("AIR", 196, 214, "#ffffff", "bold", "italic"),
    );
    await stamp(
      "clipPrint",
      word("AF1", 196, 186, "#32343b", "bold", "italic"),
    );
  }
  if (samba) await stamp("sambaType", word("SAMBA", 199, 135, "#ffcf75"));
  if (high)
    await stamp(
      "chuck",
      plate("#f3f1e9") +
        '<ellipse cx="256" cy="128" rx="246" ry="122" fill="none" stroke="#1b2132" stroke-width="4" stroke-dasharray="8,4"/>' +
        word("CONVERSE", 57, 41, "#962d32") +
        word("ALL STAR", 223, 36, "#962d32") +
        '<path fill="#222b46" d="M256 58L283 105L391 105L306 136L330 181L256 153L182 181L206 136L121 105L229 105Z"/>',
    );
  if (runner)
    stamps.Panel = texture(
      await sharp("public/images/products/" + name + "/01-side.webp")
        .png()
        .toBuffer(),
    );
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
    const metal = c === silver,
      decal = !!stamps[c] && c !== "Panel" && c !== "weave";
    const materialKey = group + "-" + c;
    const mat = (mats[materialKey] ??= d
      .createMaterial(materialKey)
      .setDoubleSided(true)
      .setBaseColorFactor([
        ...new T.Color(stamps[c] ? "#ffffff" : "#" + c).toArray(),
        1,
      ])
      .setMetallicFactor(metal ? 0.59 : 0)
      .setRoughnessFactor(
        metal ? 0.32 : fabric ? 0.89 : group === "Sole" ? 0.84 : 0.68,
      ));
    if (stamps[c]) mat.setBaseColorTexture(stamps[c]);
    if (decal) mat.setAlphaMode("MASK").setAlphaCutoff(0.42);
    else
      mat
        .setNormalTexture(fabric ? b : a)
        .setMetallicRoughnessTexture(o)
        .setOcclusionTexture(o);
    // Bake cavity shading at the weld to the sole, under the laces and in
    // the footbed. It stays fixed to the geometry when the shoe rotates.
    const attr = g.getAttribute("position"),
      tint = new Float32Array(attr.count * 3);
    for (let j = 0; j < attr.count; j++) {
      const x = attr.getX(j),
        y = attr.getY(j),
        z = abs(attr.getZ(j));
      const base = floor(x);
      let shade = 1;
      if (group === "Upper" || group === "Outside" || group === "Inside") {
        shade -= 0.24 * Math.exp(-abs(y - base) * 35);
        shade -=
          0.3 *
          smooth((x + 0.93) / 0.17) *
          smooth((0.48 - x) / 0.19) *
          smooth((0.37 - z) / 0.16) *
          smooth((y - base) / 0.23);
        if (x > 0.37 && z < 0.313)
          shade *= 0.31 + 0.69 * smooth((y - base) / 0.62);
      } else if (group === "Tongue") {
        shade = 0.92 + 0.08 * smooth((x - 0.14) / 0.18);
      } else if (group === "Sole")
        shade -= 0.22 * Math.exp(-abs(y - Y(x) - 0.02) * 42);
      tint.set([shade, shade, shade], 3 * j);
    }
    p.setAttribute(
      "COLOR_0",
      d.createAccessor().setType("VEC3").setArray(tint).setBuffer(buffer),
    );
    mesh.addPrimitive(p.setMaterial(mat));
  }
  await d.transform(
    weld(),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  await io.write("public/models/" + name + ".glb", d);
  console.log(name);
}
