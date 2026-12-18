import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { innerPrint, outerPrint, wrapper, random } from "./print.js";

const V = (x, y, z) => new T.Vector3(x, y, z);

// 5-tier PBR material library using vertex colors so 80+ solid hex shades merge into
// ~5 draw calls instead of 80+, while giving stone/wood, satin paint, foliage, and
// wrought iron distinct tactile light response.
function createMaterials(trackTex) {
  const mkTex = (canvas, aniso = 6) => {
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = aniso;
    trackTex.push(tex);
    return tex;
  };

  // Subtle brushed/stippled roughness variation map for painted tin surfaces
  const tinRoughCanvas = document.createElement("canvas");
  tinRoughCanvas.width = tinRoughCanvas.height = 128;
  const rg = tinRoughCanvas.getContext("2d");
  const rImg = rg.createImageData(128, 128);
  const rRng = random(881);
  for (let y = 0; y < 128; y++) {
    const streak = (rRng() - 0.5) * 18;
    for (let x = 0; x < 128; x++) {
      const v = Math.max(90, Math.min(220, Math.round(146 + streak + (rRng() - 0.5) * 28)));
      const i = (y * 128 + x) * 4;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = v;
      rImg.data[i + 3] = 255;
    }
  }
  rg.putImageData(rImg, 0, 0);
  const tinRough = new T.CanvasTexture(tinRoughCanvas);
  tinRough.wrapS = tinRough.wrapT = T.RepeatWrapping;
  tinRough.repeat.set(4, 2.5);
  trackTex.push(tinRough);

  const matte = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.87,
    metalness: 0.0,
  });
  const matteDouble = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.0,
    side: T.DoubleSide,
  });
  const painted = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.06,
  });
  const paintedDouble = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.02,
    side: T.DoubleSide,
  });
  const iron = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.58,
  });
  const silver = new T.MeshStandardMaterial({
    color: "#d4d2b6",
    metalness: 0.86,
    roughness: 0.28,
    roughnessMap: tinRough,
  });
  const gold = new T.MeshStandardMaterial({
    color: "#c1a16a",
    metalness: 0.78,
    roughness: 0.33,
    roughnessMap: tinRough,
  });
  const enamel = new T.MeshStandardMaterial({
    color: "#436266",
    metalness: 0.45,
    roughness: 0.44,
  });
  const glow = new T.MeshStandardMaterial({
    color: "#e7cc89",
    emissive: "#ffb54c",
    emissiveIntensity: 0.1,
    roughness: 0.3,
    metalness: 0.1,
  });

  // Animated wind material for bunting flags (vertex sway, zero CPU loop)
  const windTime = { value: 0 };
  const flagMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.0,
    side: T.DoubleSide,
  });
  flagMat.onBeforeCompile = (s) => {
    s.uniforms.uTime = windTime;
    s.vertexShader = "uniform float uTime;\n" + s.vertexShader;
    s.vertexShader = s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float flutter = clamp((1.12 - position.y) * 5.0, 0.0, 1.0);
      transformed.z += sin(uTime * 4.2 + position.x * 16.0) * 0.014 * flutter;
      transformed.x += cos(uTime * 3.1 + position.x * 11.0) * 0.005 * flutter;
      `,
    );
  };

  // Animated gliding/flapping gull wing material (vertex flap proportional to |x|)
  const gullMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.0,
    side: T.DoubleSide,
  });
  const gullFlap = { value: 0 };
  gullMat.onBeforeCompile = (s) => {
    s.uniforms.uTime = windTime;
    s.uniforms.uFlapBoost = gullFlap;
    s.vertexShader = "uniform float uTime; uniform float uFlapBoost;\n" + s.vertexShader;
    s.vertexShader = s.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float wing = smoothstep(0.03, 0.30, abs(position.x));
      float beat = sin(uTime * (2.6 + uFlapBoost * 5.0) + abs(position.x) * 3.5);
      transformed.y += wing * beat * (0.042 + 0.055 * uFlapBoost);
      `,
    );
  };

  return {
    mkTex,
    tinRough,
    matte,
    matteDouble,
    painted,
    paintedDouble,
    iron,
    silver,
    gold,
    enamel,
    glow,
    flagMat,
    gullMat,
    windTime,
    gullFlap,
    all: [matte, matteDouble, painted, paintedDouble, iron, silver, gold, enamel, glow, flagMat, gullMat],
  };
}

const dark = "#284b4d",
  ivory = "#ffedcc",
  coral = "#b43c29",
  wood = "#986a48",
  rope = "#e5c799";

const W = 4.9,
  D = 3.12,
  R = 0.43;

function outline(w, d, r) {
  const a = [],
    x = w / 2,
    z = d / 2;
  a.push([-x + r, z], [x - r, z]);
  for (const [cx, cz, angle] of [
    [x - r, z - r, Math.PI / 2],
    [x - r, -z + r, 0],
    [-x + r, -z + r, -Math.PI / 2],
    [-x + r, z - r, -Math.PI],
  ]) {
    if (a.length > 2)
      a.push([cx + Math.cos(angle) * r, cz + Math.sin(angle) * r]);
    for (let i = 1; i <= 10; i++) {
      const q = angle - (i * Math.PI) / 20;
      a.push([cx + r * Math.cos(q), cz + r * Math.sin(q)]);
    }
  }
  return a;
}

// Bake linear RGB color into a BufferGeometry's vertex color attribute for merged batching
function bakeColor(geometry, hex) {
  const c = new T.Color(hex);
  const count = geometry.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geometry.setAttribute("color", new T.BufferAttribute(arr, 3));
  return geometry;
}

// Batch static children within an assembly by (material, castShadow, receiveShadow).
// Explicitly disposes temporary geometries and respects vertex-color attributes.
function batch(root) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    buckets = new Map(),
    old = [];
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.userData.noBatch) return;
    let geom = o.geometry.index
      ? o.geometry.toNonIndexed()
      : o.geometry.clone();
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const wantsColor = Boolean(o.material.vertexColors);
    const keep = wantsColor
      ? ["position", "normal", "uv", "color"]
      : ["position", "normal", "uv"];
    for (const name of Object.keys(geom.attributes))
      if (!keep.includes(name)) geom.deleteAttribute(name);
    if (!geom.attributes.uv) {
      geom.setAttribute(
        "uv",
        new T.BufferAttribute(
          new Float32Array(geom.attributes.position.count * 2),
          2,
        ),
      );
    }
    if (wantsColor && !geom.attributes.color) {
      bakeColor(geom, o.userData.color || "#ffffff");
    }
    const key = `${o.material.uuid}|${o.castShadow ? 1 : 0}|${o.receiveShadow ? 1 : 0}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        mat: o.material,
        cast: o.castShadow,
        recv: o.receiveShadow,
        gs: [],
      });
    }
    buckets.get(key).gs.push(geom);
    old.push(o);
  });
  for (const o of old) {
    o.geometry.dispose();
    o.removeFromParent();
  }
  for (const { mat, cast, recv, gs } of buckets.values()) {
    const merged = mergeGeometries(gs);
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const m = new T.Mesh(merged, mat);
    m.castShadow = cast;
    m.receiveShadow = recv;
    root.add(m);
    gs.forEach((g) => g.dispose());
  }
}

export function makeModel(scene) {
  const rng = random(661);
  const trackedTextures = [];
  const M = createMaterials(trackedTextures);
  const extraMaterials = [];

  function group(p, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  }

  function piece(
    parent,
    geometry,
    spec,
    x = 0,
    y = 0,
    z = 0,
    { mat = M.matte, cast = true, recv = true } = {},
  ) {
    let material = mat;
    if (typeof spec === "string") {
      bakeColor(geometry, spec);
    } else {
      material = spec;
    }
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  }

  function block(p, x, y, z, w, h, d, spec, bevel = 0, opts) {
    return piece(
      p,
      bevel
        ? new RoundedBoxGeometry(w, h, d, 1, bevel)
        : new T.BoxGeometry(w, h, d),
      spec,
      x,
      y,
      z,
      opts,
    );
  }

  function cyl(p, x, y, z, top, bot, h, spec, n = 16, opts) {
    return piece(p, new T.CylinderGeometry(top, bot, h, n), spec, x, y, z, opts);
  }

  function ellip(p, x, y, z, rx, ry, rz, spec, segW = 10, segH = 8, opts) {
    const m = piece(p, new T.SphereGeometry(1, segW, segH), spec, x, y, z, opts);
    m.scale.set(rx, ry, rz);
    return m;
  }

  function rock(p, x, y, z, rx, ry, rz, spec, opts) {
    const m = piece(p, new T.DodecahedronGeometry(1, 0), spec, x, y, z, opts);
    m.scale.set(rx, ry, rz);
    m.rotation.set(rng() * 0.8, rng() * 6, rng() * 0.6);
    return m;
  }

  function rod(p, a, b, r, spec, n = 7, opts) {
    a = V(...a);
    b = V(...b);
    const m = piece(p, new T.CylinderGeometry(r, r, a.distanceTo(b), n), spec, 0, 0, 0, opts);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize());
    return m;
  }

  function string(p, pts, r, spec, opts) {
    return piece(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((a) => V(...a))),
        Math.max(10, pts.length * 4),
        r,
        5,
        false,
      ),
      spec,
      0,
      0,
      0,
      opts,
    );
  }

  // Thin polygon helper: uses dedicated double-sided material without mutating shared solids.
  function tri(p, points, spec, opts = {}) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    if (opts.index) g.setIndex(opts.index);
    g.computeVertexNormals();
    const mat = opts.mat ?? M.paintedDouble;
    return piece(p, g, spec, 0, 0, 0, {
      mat,
      cast: opts.cast ?? true,
      recv: opts.recv ?? true,
    });
  }

  function perimeter(profile, parent, mat) {
    const pos = [],
      uv = [],
      idx = [];
    const base = outline(W, D, R),
      len = [0];
    for (let i = 1; i < base.length; i++)
      len.push(
        len[i - 1] +
          Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]),
      );
    for (let k = 0; k < profile.length; k++) {
      const [y, inset, v] = profile[k],
        pts = outline(W - 2 * inset, D - 2 * inset, R - inset);
      for (let i = 0; i < pts.length; i++) {
        pos.push(pts[i][0], y, pts[i][1]);
        uv.push(len[i] / len.at(-1), v ?? k / (profile.length - 1));
        if (i && k) {
          const n = k * pts.length + i;
          idx.push(
            n - pts.length - 1,
            n - pts.length,
            n,
            n - pts.length - 1,
            n,
            n - 1,
          );
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return piece(parent, g, mat);
  }

  function panel(p, w, d, r, y, mat, inside = false) {
    const pts = outline(w, d, r);
    const shape = new T.Shape();
    pts.forEach(([x, z], i) => (i ? shape.lineTo(x, z) : shape.moveTo(x, z)));
    shape.closePath();
    const geo = new T.ShapeGeometry(shape);
    const pos = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++)
      uv.setXY(
        i,
        pos.getX(i) / w + 0.5,
        ((inside ? 1 : -1) * pos.getY(i)) / d + 0.5,
      );
    geo.rotateX(Math.PI / 2);
    if (!inside) {
      const idx = geo.index.array;
      for (let i = 0; i < idx.length; i += 3)
        [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
      geo.computeVertexNormals();
    }
    return piece(p, geo, mat, 0, y, 0);
  }

  // Optimized rounded-rect rolled rim: 96 x 7 segments cuts ~11k tris with identical silhouette.
  function rim(p, y, inset, r, mat) {
    const pts = outline(W - 2 * inset, D - 2 * inset, R - inset).slice(0, -1);
    const path = new T.CurvePath();
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length];
      path.add(new T.LineCurve3(V(a[0], y, a[1]), V(b[0], y, b[1])));
    }
    return piece(p, new T.TubeGeometry(path, 96, r, 7, true), mat);
  }

  function labelBand() {
    const straight = [W - 2 * R, D - 2 * R, W - 2 * R, D - 2 * R],
      arc = (Math.PI * R) / 2,
      total = straight.reduce((a, v) => a + v + arc, 0);
    let t = 0;
    const mat = new T.MeshStandardMaterial({
      map: M.mkTex(
        wrapper(
          straight.map((s) => {
            const mid = (t + s / 2) / total;
            t += s + arc;
            return mid;
          }),
          straight.map((s) => s / total),
        ),
      ),
      roughness: 0.48,
      roughnessMap: M.tinRough,
      metalness: 0.16,
    });
    extraMaterials.push(mat);
    return mat;
  }

  // Inner lid lithograph smoothly blends Day -> Sunset warmth -> Starry Crescent Night!
  const lidMood = {
    uSunset: { value: 0 },
    uNight: { value: 0 },
    uTime: { value: 0 },
  };

  function makeInnerLidMaterial() {
    const dayTex = M.mkTex(innerPrint(false));
    const nightTex = M.mkTex(innerPrint(true));
    const mat = new T.MeshStandardMaterial({
      map: dayTex,
      roughness: 0.54,
      roughnessMap: M.tinRough,
      metalness: 0.08,
      side: T.FrontSide,
    });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uNightMap = { value: nightTex };
      s.uniforms.uSunset = lidMood.uSunset;
      s.uniforms.uNight = lidMood.uNight;
      s.uniforms.uTime = lidMood.uTime;
      s.fragmentShader =
        "uniform sampler2D uNightMap; uniform float uSunset; uniform float uNight; uniform float uTime;\n" +
        s.fragmentShader;
      s.fragmentShader = s.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec4 nightTexel = texture2D(uNightMap, vMapUv);
        // Golden hour deepens coral/amber sky warmth without washing out teal sea
        vec3 sunsetShift = diffuseColor.rgb * vec3(1.08, 0.94, 0.84) + vec3(0.045, 0.015, 0.0) * smoothstep(0.32, 0.72, vMapUv.y);
        vec3 dayOrSunset = mix(diffuseColor.rgb, sunsetShift, uSunset);
        // Subtle starlight shimmer in the upper night sky
        float twinkle = 0.92 + 0.14 * sin(uTime * 2.2 + vMapUv.x * 47.0 + vMapUv.y * 31.0);
        float starMask = smoothstep(0.55, 0.92, vMapUv.y) * smoothstep(0.72, 0.96, max(nightTexel.r, nightTexel.g));
        nightTexel.rgb += vec3(0.28, 0.24, 0.16) * starMask * twinkle;
        diffuseColor.rgb = mix(dayOrSunset, nightTexel.rgb, uNight);
        `,
      );
      // Give moonlit night print a whisper of self-luminance so moon, stars & village windows read crisply
      s.fragmentShader = s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 nCol = texture2D(uNightMap, vMapUv).rgb;
        float warmGlow = smoothstep(0.58, 0.9, nCol.r) * smoothstep(0.45, 0.8, nCol.g);
        totalEmissiveRadiance += nCol * (0.09 + 0.22 * warmGlow) * uNight;
        `,
      );
    };
    extraMaterials.push(mat);
    return mat;
  }

  function makeOuterLidMaterial() {
    const mat = new T.MeshStandardMaterial({
      map: M.mkTex(outerPrint()),
      roughness: 0.5,
      roughnessMap: M.tinRough,
      metalness: 0.12,
      side: T.FrontSide,
    });
    extraMaterials.push(mat);
    return mat;
  }

  function buildCan(world) {
    const base = group(world);
    perimeter(
      [
        [0.08, 0.1],
        [0.12, 0.04],
        [0.2, 0],
        [0.72, 0],
        [0.79, -0.015],
        [0.81, 0.045],
      ],
      base,
      M.silver,
    );
    // Linear vertical UV mapping matches wrapper(2048, 256) cleanly
    perimeter(
      [
        [0.163, 0.019, 0.0],
        [0.193, -0.002, 0.06],
        [0.688, -0.002, 0.94],
        [0.715, 0.01, 1.0],
      ],
      base,
      labelBand(),
    );
    rim(base, 0.12, 0.035, 0.045, M.gold);
    rim(base, 0.763, 0.002, 0.045, M.silver);
    rim(base, 0.796, 0.045, 0.018, M.gold);
    perimeter(
      [
        [0.74, 0.085],
        [0.79, 0.06],
        [0.79, 0.021],
      ],
      base,
      M.enamel,
    );
    panel(base, W - 0.12, D - 0.12, R - 0.06, 0.28, M.enamel);

    const pivot = group(world, 0, 0.827, -D / 2 + 0.035),
      lid = group(pivot, 0, 0, D / 2 - 0.035);
    perimeter(
      [
        [-0.049, 0.045],
        [-0.024, -0.006],
        [0.026, -0.006],
        [0.055, 0.046],
      ],
      lid,
      M.gold,
    );
    panel(lid, W - 0.075, D - 0.075, R - 0.035, -0.046, makeInnerLidMaterial(), true);
    panel(lid, W - 0.07, D - 0.07, R - 0.035, 0.052, makeOuterLidMaterial(), false);
    rim(lid, -0.051, 0.047, 0.025, M.silver);
    rim(lid, -0.052, 0.104, 0.009, M.gold);
    rim(lid, 0.052, 0.035, 0.024, M.silver);

    for (const x of [-1.5, 1.5]) {
      rod(base, [x - 0.22, 0.807, -1.51], [x + 0.22, 0.807, -1.51], 0.055, M.gold, 14);
      for (const dx of [-0.15, 0.15])
        block(lid, x + dx, -0.051, -1.37, 0.09, 0.04, 0.2, M.gold, 0.015);
    }
    batch(lid);
    batch(base);
    return { pivot, lid };
  }

  function buildTerrain(p) {
    const edge = [
      [-2.23, -1.0],
      [-2.02, -1.22],
      [-1.57, -1.26],
      [-1.25, -1.21],
      [-0.85, -1.32],
      [-0.59, -1.19],
      [-0.28, -1.15],
      [0.05, -0.98],
      [0.26, -0.77],
      [0.64, -0.67],
      [0.78, -0.44],
      [0.74, -0.22],
      [0.54, -0.07],
      [0.31, 0.04],
      [0.22, 0.18],
      [-0.1, 0.2],
      [-0.31, 0.31],
      [-0.62, 0.32],
      [-0.84, 0.53],
      [-1.12, 0.49],
      [-1.32, 0.63],
      [-1.57, 0.63],
      [-1.8, 0.5],
      [-1.97, 0.46],
      [-2.05, 0.19],
      [-2.21, 0.05],
      [-2.14, -0.24],
      [-2.26, -0.52],
    ];
    const center = [-0.87, -0.4],
      layers = [
        [0, 1.08],
        [0.115, 1.045],
        [0.22, 1.02],
        [0.32, 1.026],
        [0.43, 0.99],
        [0.49, 0.965],
      ],
      shades = [
        ["#8f7150", "#a68560", "#ae906c"],
        ["#c59d76", "#af8862", "#ceaa82"],
        ["#e7c495", "#c7a37a", "#d4b085"],
        ["#be996f", "#ab865c", "#d9b484"],
        ["#989d56", "#a6a863", "#b4af73"],
      ];
    const rings = layers.map(([y, s], k) =>
      edge.map(([x, z], i) => [
        center[0] + (x - center[0]) * s,
        y + (k === 0 ? 0 : 0.025 * Math.sin(i * 2.5 + k)),
        center[1] + (z - center[1]) * s,
      ]),
    );
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < edge.length; i++) {
        const j = (i + 1) % edge.length,
          colors = shades[k];
        const co = colors[Math.floor(rng() * colors.length)];
        tri(
          p,
          [
            rings[k][i],
            rings[k][j],
            rings[k + 1][j],
            rings[k][i],
            rings[k + 1][j],
            rings[k + 1][i],
          ],
          co,
          { mat: M.matteDouble },
        );
      }
    }
    const top = rings.at(-1);
    for (let i = 0; i < top.length; i++)
      tri(
        p,
        [[center[0], 0.5, center[1]], top[(i + 1) % top.length], top[i]],
        ["#b0af75", "#a4aa6a", "#b4b27a"][i % 3],
        { mat: M.matteDouble },
      );
    for (let i = 0; i < edge.length; i++) {
      const [x, z] = edge[i];
      if (i % 2 === 0 && z > -0.88) {
        rock(p, x, 0.13, z, 0.12 + rng() * 0.09, 0.095, 0.12, "#c2ab87");
      }
    }
    string(
      p,
      [
        [-1.02, 0.52, -0.32],
        [-0.91, 0.52, -0.09],
        [-0.52, 0.52, -0.052],
        [-0.27, 0.52, 0.05],
        [0.08, 0.51, 0.05],
      ],
      0.052,
      "#d9bd85",
      { mat: M.matte, cast: false },
    );
  }

  function buildLighthouse(p) {
    const a = group(p, -1.2, 0.51, -0.47);
    cyl(a, 0, 0.035, 0, 0.34, 0.37, 0.07, "#9c886b", 22, { mat: M.matte });
    cyl(a, 0, 0.11, 0, 0.288, 0.32, 0.1, ivory, 26, { mat: M.painted });
    const bands = [ivory, coral, ivory, coral, ivory];
    for (let i = 0; i < 5; i++) {
      cyl(
        a,
        0,
        0.158 + 0.122 + i * 0.244,
        0,
        0.288 - (i + 1) * 0.021,
        0.288 - i * 0.021,
        0.247,
        bands[i],
        28,
        { mat: M.painted },
      );
    }
    cyl(a, 0, 1.4, 0, 0.247, 0.197, 0.1, dark, 24, { mat: M.iron });
    cyl(a, 0, 1.455, 0, 0.311, 0.29, 0.038, ivory, 26, { mat: M.painted });
    cyl(a, 0, 1.505, 0, 0.215, 0.224, 0.068, coral, 20, { mat: M.painted });
    cyl(a, 0, 1.665, 0, 0.164, 0.164, 0.252, M.glow, 12, { cast: false });
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2;
      rod(
        a,
        [0.17 * Math.cos(t), 1.534, 0.17 * Math.sin(t)],
        [0.17 * Math.cos(t), 1.793, 0.17 * Math.sin(t)],
        0.013,
        dark,
        6,
        { mat: M.iron },
      );
    }
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      rod(
        a,
        [0.285 * Math.cos(t), 1.47, 0.285 * Math.sin(t)],
        [0.285 * Math.cos(t), 1.6, 0.285 * Math.sin(t)],
        0.008,
        dark,
        5,
        { mat: M.iron },
      );
    }
    for (const y of [1.54, 1.603]) {
      const m = piece(a, new T.TorusGeometry(0.285, 0.007, 5, 28), dark, 0, y, 0, {
        mat: M.iron,
      });
      m.rotation.x = Math.PI / 2;
    }
    cyl(a, 0, 1.804, 0, 0.22, 0.2, 0.04, dark, 18, { mat: M.iron });
    cyl(a, 0, 1.891, 0, 0.026, 0.244, 0.145, coral, 24, { mat: M.painted });
    ellip(a, 0, 1.979, 0, 0.042, 0.047, 0.042, M.gold, 10, 8);
    rod(a, [0, 1.98, 0], [0, 2.11, 0], 0.009, dark, 6, { mat: M.iron });
    for (const [y, rr] of [
      [0.45, 0.261],
      [0.94, 0.21],
    ]) {
      block(a, 0.05, y, rr, 0.062, 0.115, 0.033, dark, 0.015, { mat: M.iron });
      block(a, 0.05, y - 0.056, rr + 0.012, 0.078, 0.015, 0.035, ivory, 0, {
        mat: M.painted,
      });
    }
    block(a, 0, 0.19, 0.278, 0.13, 0.23, 0.025, "#37646a", 0.025, {
      mat: M.painted,
    });
    block(a, 0, 0.066, 0.328, 0.22, 0.04, 0.13, "#a89175", 0, { mat: M.matte });
    return a;
  }

  function buildHouse(p, x, z, scale, rot, walls = ivory) {
    const a = group(p, x, 0.51, z);
    a.scale.setScalar(scale);
    a.rotation.y = rot;
    const w = 0.53,
      d = 0.39,
      h = 0.35;
    block(a, 0, h / 2, 0, w, h, d, walls, 0.012, { mat: M.matte });
    for (const xx of [-w / 2, w / 2])
      tri(
        a,
        [
          [xx, h, -d / 2],
          [xx, h, d / 2],
          [xx, h + 0.154, 0],
        ],
        walls,
        { mat: M.matteDouble },
      );
    for (const s of [-1, 1]) {
      const r = block(
        a,
        0,
        h + 0.075,
        s * 0.107,
        w + 0.077,
        0.045,
        0.279,
        coral,
        0.008,
        { mat: M.painted },
      );
      r.rotation.x = s * 0.61;
      for (let i = 0; i < 11; i++)
        rod(
          a,
          [-0.274 + i * 0.054, h + 0.156, 0],
          [-0.274 + i * 0.054, h - 0.003, s * 0.225],
          0.009,
          "#dc7952",
          5,
          { mat: M.painted, cast: false },
        );
    }
    rod(a, [-0.316, h + 0.173, 0], [0.316, h + 0.173, 0], 0.023, "#b7583a", 6, {
      mat: M.painted,
    });
    block(a, 0.14, h + 0.15, -0.06, 0.074, 0.23, 0.07, "#cfaa84");
    block(a, 0.14, h + 0.265, -0.06, 0.09, 0.028, 0.09, ivory);
    block(a, 0.045, 0.1, 0.204, 0.092, 0.195, 0.018, "#356666", 0, {
      mat: M.painted,
    });
    for (const xx of [-0.158, 0.174]) {
      block(a, xx, 0.2, 0.205, 0.098, 0.115, 0.016, M.glow, 0, { cast: false });
      block(a, xx, 0.2, 0.218, 0.008, 0.12, 0.01, ivory, 0, { cast: false });
      block(a, xx, 0.2, 0.218, 0.1, 0.008, 0.01, ivory, 0, { cast: false });
      for (const s of [-1, 1])
        block(a, xx + s * 0.065, 0.2, 0.211, 0.026, 0.124, 0.014, "#42766b", 0, {
          mat: M.painted,
        });
    }
    block(a, 0.271, 0.19, -0.025, 0.017, 0.13, 0.105, M.glow, 0, { cast: false });
    for (const xx of [-0.158, 0.174]) {
      block(a, xx, 0.128, 0.228, 0.127, 0.029, 0.047, "#a96d46", 0.006);
      for (let i = 0; i < 4; i++)
        ellip(
          a,
          xx - 0.046 + i * 0.03,
          0.149,
          0.233,
          0.016,
          0.018,
          0.011,
          i % 3 === 0 ? "#ba5343" : "#5d7750",
          6,
          5,
          { cast: false },
        );
    }
    const awning = block(
      a,
      0.045,
      0.229,
      0.239,
      0.136,
      0.017,
      0.085,
      "#467b76",
      0.004,
      { mat: M.painted },
    );
    awning.rotation.x = 0.13;
    block(a, 0.045, 0.014, 0.242, 0.14, 0.024, 0.082, "#b29d7b", 0.006);
    return a;
  }

  function cypress(p, x, z, h) {
    const a = group(p, x, 0.48, z);
    cyl(a, 0, 0.1, 0, 0.022, 0.032, 0.2, wood, 7);
    for (let i = 0; i < 5; i++) {
      const k = i / 5;
      rock(
        a,
        (rng() - 0.5) * 0.035,
        0.18 + h * k,
        0,
        h * (0.16 - 0.068 * k),
        h * (0.27 - 0.07 * k),
        h * (0.15 - 0.067 * k),
        ["#3f6955", "#52765b", "#5f815d", "#648466", "#78916a"][i],
      );
    }
  }

  function buildGarden(p) {
    for (const a of [
      [-1.93, -0.7, 0.63],
      [-1.7, -0.88, 0.85],
      [-1.82, -0.98, 0.55],
      [-0.83, -0.99, 0.56],
      [0.28, -0.46, 0.44],
      [0.48, -0.38, 0.34],
      [-2.04, -0.22, 0.31],
    ])
      cypress(p, ...a);

    for (const [cx, cz] of [
      [-1.76, 0.15],
      [-1.49, 0.27],
      [-0.81, 0.12],
      [0.3, -0.28],
      [-0.65, -0.77],
      [-2, -0.46],
    ]) {
      for (let j = 0; j < 7; j++) {
        const x = cx + (rng() - 0.5) * 0.23,
          z = cz + (rng() - 0.5) * 0.17;
        rock(
          p,
          x,
          0.53,
          z,
          0.047 + rng() * 0.05,
          0.048 + rng() * 0.06,
          0.065,
          ["#6c8958", "#88995c", "#719467"][j % 3],
        );
        if (j % 3 === 0)
          for (let k = 0; k < 3; k++)
            ellip(
              p,
              x + (rng() - 0.5) * 0.1,
              0.6 + rng() * 0.024,
              z + (rng() - 0.5) * 0.06,
              0.016,
              0.016,
              0.017,
              k === 0 ? "#d77150" : "#e9cb73",
              6,
              5,
              { cast: false },
            );
      }
    }
  }

  function buildShoreDetails(p) {
    const umbrella = group(p, -1.76, 0.52, 0.02);
    umbrella.rotation.z = -0.115;
    rod(umbrella, [0, 0, 0], [0, 0.335, 0], 0.009, wood, 6);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        b = ((i + 1) * Math.PI) / 5,
        c = (a + b) / 2;
      const left = [0.169 * Math.cos(a), 0.259, 0.169 * Math.sin(a)],
        right = [0.169 * Math.cos(b), 0.259, 0.169 * Math.sin(b)],
        mid = [0.179 * Math.cos(c), 0.235, 0.179 * Math.sin(c)];
      tri(
        umbrella,
        [[0, 0.335, 0], left, mid, [0, 0.335, 0], mid, right],
        i % 2 ? "#fbf0cd" : "#d48b42",
        { mat: M.paintedDouble },
      );
    }
    ellip(umbrella, 0, 0.34, 0, 0.014, 0.017, 0.014, M.gold, 7, 6);

    const chair = group(p, -1.7, 0.52, 0.27);
    chair.rotation.y = -0.22;
    for (const x of [-0.048, 0.048]) {
      rod(chair, [x, 0.006, -0.05], [x, 0.11, 0.065], 0.005, wood, 5);
      rod(chair, [x, 0.006, 0.073], [x, 0.17, -0.055], 0.005, wood, 5);
    }
    for (let i = 0; i < 5; i++) {
      const x = -0.043 + i * 0.017;
      tri(
        chair,
        [
          [x, 0.07, 0.036],
          [x + 0.017, 0.07, 0.036],
          [x + 0.017, 0.153, -0.041],
          [x, 0.07, 0.036],
          [x + 0.017, 0.153, -0.041],
          [x, 0.153, -0.041],
        ],
        i % 2 ? "#3c7783" : ivory,
        { mat: M.paintedDouble },
      );
    }
    for (let i = 0; i < 8; i++) {
      const x = -1.91 + i * 0.25,
        z = 0.11 + 0.086 * Math.sin(i * 1.6);
      for (let j = 0; j < 3; j++) {
        const X = x + 0.023 * j,
          h = 0.04 + rng() * 0.04;
        tri(
          p,
          [
            [X - 0.01, 0.52, z],
            [X + 0.012, 0.52, z],
            [X + (rng() - 0.5) * 0.05, 0.52 + h, z - 0.004],
          ],
          "#86905a",
          { mat: M.matteDouble, cast: false },
        );
      }
    }
    for (const [x, z, w, h] of [
      [-1.53, 0.65, 0.17, 0.22],
      [-1.15, 0.54, 0.16, 0.28],
      [-0.77, 0.45, 0.11, 0.11],
      [-1.85, 0.47, 0.095, 0.32],
      [-0.28, 0.29, 0.083, 0.28],
    ]) {
      string(
        p,
        [
          [x - w * 0.55, h, z - 0.015],
          [x, h - 0.012, z + 0.009],
          [x + w * 0.45, h + 0.004, z - 0.006],
        ],
        0.0065,
        "#9c815f",
        { cast: false },
      );
    }
    const sign = group(p, -0.84, 0.52, 0.19);
    sign.rotation.y = -0.25;
    rod(sign, [0, 0, 0], [0, 0.17, 0], 0.012, wood, 6);
    block(sign, 0, 0.16, 0, 0.15, 0.057, 0.021, "#426e68", 0.009, {
      mat: M.painted,
    });
    rod(sign, [-0.044, 0.16, 0.014], [0.043, 0.16, 0.014], 0.003, ivory, 5, {
      cast: false,
    });

    for (let i = 0; i < 3; i++) {
      const ring = piece(
        p,
        new T.TorusGeometry(0.032 + i * 0.007, 0.0038, 5, 16),
        "#c3a270",
        -0.075,
        0.218,
        0.745,
        { cast: false },
      );
      ring.rotation.x = Math.PI / 2;
    }
    const ladderZ = 0.971;
    for (const x of [-0.112, -0.028])
      rod(p, [x, 0.02, ladderZ], [x, 0.23, ladderZ], 0.007, "#765d45", 5);
    for (let i = 0; i < 3; i++)
      rod(
        p,
        [-0.112, 0.06 + i * 0.06, ladderZ],
        [-0.028, 0.06 + i * 0.06, ladderZ],
        0.006,
        "#c29261",
        5,
      );
  }

  function buildPier(p) {
    const a = group(p, 0.015, 0, 0.5);
    a.rotation.y = -0.17;
    for (let i = 0; i < 11; i++) {
      block(
        a,
        0,
        0.195,
        -0.23 + i * 0.067,
        0.36,
        0.037,
        0.059,
        ["#be966c", "#d1ad7c", "#b98e67"][i % 3],
        0.004,
      );
    }
    for (const x of [-0.135, 0.135]) {
      block(a, x, 0.158, 0.09, 0.044, 0.052, 0.76, wood);
    }
    for (const z of [-0.22, 0.17, 0.45])
      for (const x of [-0.151, 0.151]) {
        cyl(a, x, 0.135, z, 0.025, 0.031, 0.31, wood, 8);
        cyl(a, x, 0.298, z, 0.028, 0.03, 0.023, rope, 8);
      }
    string(
      a,
      [
        [-0.15, 0.29, -0.22],
        [-0.15, 0.235, -0.03],
        [-0.15, 0.29, 0.17],
        [-0.15, 0.24, 0.31],
        [-0.15, 0.29, 0.45],
      ],
      0.007,
      rope,
      { cast: false },
    );
    for (let i = 0; i < 6; i++)
      block(
        p,
        -0.03,
        0.47 - i * 0.046,
        0.118 + i * 0.05,
        0.253,
        0.058,
        0.092,
        "#d1b589",
        0.008,
      );
    for (let i = 0; i < 3; i++) {
      const x = -0.028 + i * 0.067,
        z = 0.7;
      const crate = block(p, x, 0.254, z, 0.063, 0.07, 0.06, "#b97b46", 0.004);
      crate.rotation.y = 0.16 * i;
    }
    const buoy = piece(
      p,
      new T.TorusGeometry(0.065, 0.019, 8, 20),
      ivory,
      0.195,
      0.288,
      0.7,
      { mat: M.painted },
    );
    buoy.rotation.y = 1.3;
    for (let i = 0; i < 4; i++) {
      const m = piece(
        p,
        new T.TorusGeometry(0.065, 0.02, 7, 7, 0.55),
        coral,
        0.195,
        0.288,
        0.7,
        { mat: M.painted },
      );
      m.quaternion.copy(buoy.quaternion);
      m.rotateZ((i * Math.PI) / 2);
    }
  }

  function buildFlags(p) {
    const x1 = -0.82,
      x2 = -0.11,
      z = 0.013,
      y1 = 1.12,
      y2 = 1.02;
    rod(p, [x1, 0.5, z], [x1, y1, z], 0.011, wood, 6);
    rod(p, [x2, 0.51, z], [x2, y2, z], 0.011, wood, 6);
    const sag = (k) => y1 + (y2 - y1) * k - 0.09 * Math.sin(k * Math.PI);
    string(
      p,
      [
        [x1, y1, z],
        [(x1 + x2) / 2, sag(0.5), z],
        [x2, y2, z],
      ],
      0.0045,
      rope,
      { cast: false },
    );
    for (let i = 0; i < 7; i++) {
      const u = 0.06 + i * 0.132,
        x = x1 + (x2 - x1) * u;
      tri(
        p,
        [
          [x, sag(u), z],
          [x + 0.065, sag(u + 0.08), z],
          [x + 0.034, sag(u) - 0.085, z + 0.015],
        ],
        [coral, "#edc373", "#477e7a", ivory][i % 4],
        { mat: M.flagMat, cast: false },
      );
    }
  }

  function buildSailboat(p) {
    const b = group(p);
    const hull = [
      [-0.355, 0.011],
      [-0.25, 0.104],
      [-0.08, 0.136],
      [0.2, 0.117],
      [0.3, 0.089],
      [0.35, 0],
      [0.28, -0.092],
      [0.1, -0.118],
      [-0.16, -0.103],
    ];
    for (let i = 0; i < hull.length; i++) {
      const j = (i + 1) % hull.length,
        [x, z] = hull[i],
        [xx, zz] = hull[j];
      tri(
        b,
        [
          [x, 0.11, z],
          [xx, 0.11, zz],
          [xx * 0.88, 0.011, zz * 0.58],
          [x, 0.11, z],
          [xx * 0.88, 0.011, zz * 0.58],
          [x * 0.88, 0.011, z * 0.58],
        ],
        "#285563",
        { mat: M.paintedDouble },
      );
      tri(
        b,
        [
          [x, 0.115, z],
          [xx, 0.115, zz],
          [0, 0.115, 0],
        ],
        "#d1a16c",
        { mat: M.matteDouble },
      );
      rod(b, [x, 0.113, z], [xx, 0.113, zz], 0.012, ivory, 6, { mat: M.painted });
    }
    block(b, 0.06, 0.151, 0, 0.14, 0.076, 0.13, ivory, 0.012, { mat: M.painted });
    block(b, 0.07, 0.193, 0, 0.147, 0.018, 0.136, coral, 0.007, { mat: M.painted });
    rod(b, [-0.05, 0.115, 0], [-0.05, 0.84, 0], 0.011, wood, 6);
    rod(b, [-0.06, 0.239, 0], [0.29, 0.232, 0.05], 0.011, wood, 6);
    const lower = V(0.295, 0.245, 0.052),
      upper = V(-0.047, 0.8, 0.008),
      foot = V(-0.047, 0.245, 0);
    function sailPoint(t, s) {
      const a = foot.clone().lerp(upper, t),
        q = lower.clone().lerp(upper, t);
      a.lerp(q, s);
      a.z += 0.053 * Math.sin(s * Math.PI) * (1 - t);
      return a.toArray();
    }
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 3; j++) {
        const a = sailPoint(i / 7, j / 3),
          b1 = sailPoint(i / 7, (j + 1) / 3),
          c = sailPoint((i + 1) / 7, (j + 1) / 3),
          d = sailPoint((i + 1) / 7, j / 3);
        tri(b, [a, b1, c, a, c, d], i % 3 === 1 ? "#d56542" : "#fff0d1", {
          mat: M.paintedDouble,
        });
      }
    }
    tri(
      b,
      [
        [-0.068, 0.714, -0.009],
        [-0.301, 0.173, 0.013],
        [-0.08, 0.236, 0.035],
      ],
      "#edc57c",
      { mat: M.paintedDouble },
    );
    string(
      b,
      [
        [-0.34, 0.114, 0.003],
        [-0.22, 0.45, 0],
        [-0.05, 0.82, 0],
      ],
      0.0035,
      rope,
      { cast: false },
    );
    tri(
      b,
      [
        [-0.05, 0.845, 0],
        [-0.05, 0.79, 0],
        [0.073, 0.818, 0.021],
      ],
      coral,
      { mat: M.paintedDouble, cast: false },
    );
    for (const side of [-1, 1])
      string(
        b,
        [
          [0.31, 0.012, side * 0.055],
          [0.17, 0.012, side * 0.137],
          [-0.02, 0.01, side * 0.157],
          [-0.29, 0.009, side * 0.18],
        ],
        0.005,
        "#d9ead6",
        { mat: M.matte, cast: false, recv: false },
      );
    batch(b);
    return b;
  }

  function buildSkiff(p) {
    const b = group(p);
    ellip(b, 0, 0.008, 0, 0.155, 0.055, 0.073, coral, 10, 7, { mat: M.painted });
    ellip(b, 0, 0.045, 0, 0.135, 0.017, 0.055, ivory, 10, 6, { mat: M.painted });
    for (const x of [-0.057, 0.05]) block(b, x, 0.059, 0, 0.018, 0.01, 0.1, wood);
    rod(b, [-0.08, 0.07, -0.07], [0.11, 0.078, 0.08], 0.007, wood, 5);
    batch(b);
    return b;
  }

  function buildBird(p, size) {
    const b = group(p);
    for (const s of [-1, 1]) {
      // Fixed inner wing indexing: index passed into tri() BEFORE computeVertexNormals()!
      tri(
        b,
        [
          [0, 0, 0],
          [s * 0.13, 0.08, -0.02],
          [s * 0.18, 0.065, 0.05],
          [0, -0.002, 0.06],
        ],
        ivory,
        { index: [0, 1, 2, 0, 2, 3], mat: M.gullMat },
      );
      tri(
        b,
        [
          [s * 0.13, 0.08, -0.02],
          [s * 0.32, 0.011, -0.075],
          [s * 0.18, 0.065, 0.05],
        ],
        "#e5dfc2",
        { mat: M.gullMat },
      );
      tri(
        b,
        [
          [s * 0.26, 0.032, -0.05],
          [s * 0.32, 0.011, -0.075],
          [s * 0.27, 0.027, -0.021],
        ],
        dark,
        { mat: M.gullMat },
      );
    }
    ellip(b, 0, 0.014, 0.02, 0.034, 0.029, 0.092, ivory, 8, 6, { mat: M.gullMat });
    ellip(b, 0, 0.038, 0.09, 0.028, 0.028, 0.035, ivory, 8, 6, { mat: M.gullMat });
    tri(
      b,
      [
        [-0.012, 0.038, 0.112],
        [0.012, 0.038, 0.112],
        [0, 0.031, 0.158],
      ],
      "#c69b48",
      { mat: M.gullMat, cast: false },
    );
    b.scale.setScalar(size);
    batch(b);
    return b;
  }

  // Upgraded sea: analytical wave normals for live specular shimmer, shoreline & pier foam,
  // dynamic lighthouse beam sweep reflection across the water, and interactive click ripples!
  function buildSea(world) {
    const nx = 64,
      nz = 42,
      pos = [],
      idx = [],
      uv = [];
    for (let j = 0; j <= nz; j++) {
      const z = (j / nz - 0.5) * (D - 0.155),
        rr = R - 0.068,
        zw = Math.abs(z) - (D / 2 - 0.0775 - rr),
        hw =
          W / 2 -
          0.0775 -
          (zw > 0 ? rr - Math.sqrt(Math.max(0, rr * rr - zw * zw)) : 0);
      for (let i = 0; i <= nx; i++) {
        const x = (i / nx - 0.5) * 2 * hw;
        pos.push(x, 0, z);
        uv.push(x, z);
        if (j && i) {
          const n = j * (nx + 1) + i;
          idx.push(n - nx - 2, n - 1, n, n - nx - 2, n, n - nx - 1);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();

    const uniforms = {
      uTime: { value: 0 },
      uNight: { value: 0 },
      uSunset: { value: 0 },
      uBeamAngle: { value: 0 },
      uBeamAmount: { value: 0 },
      uBoatPos: { value: new T.Vector2(1.18, 0.37) },
      uRipplePos: { value: new T.Vector2(1.18, 0.37) },
      uRippleAge: { value: 99 },
    };

    const body = new T.MeshStandardMaterial({
      color: "#267b80",
      roughness: 0.22,
      metalness: 0.16,
    });
    extraMaterials.push(body);

    body.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader =
        `uniform float uTime; uniform vec2 uRipplePos; uniform float uRippleAge;
         varying vec2 seaPos;\n` + s.vertexShader;
      s.vertexShader = s.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        float ph1 = position.z * 12.0 + position.x * 2.8 + uTime * 1.25;
        float ph2 = position.x * 5.2 - position.z * 8.4 + uTime * 1.05;
        float dHx = 0.008 * 2.8 * cos(ph1) - 0.005 * 5.2 * sin(ph2);
        float dHz = 0.008 * 12.0 * cos(ph1) + 0.005 * 8.4 * sin(ph2);
        objectNormal = normalize(vec3(-dHx * 1.65, 1.0, -dHz * 1.65));
        `,
      );
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        seaPos = position.xz;
        float h = 0.008 * sin(position.z * 12.0 + position.x * 2.8 + uTime * 1.25)
                + 0.005 * cos(position.x * 5.2 - position.z * 8.4 + uTime * 1.05);
        float rDist = length(position.xz - uRipplePos);
        float rEnv = exp(-uRippleAge * 1.6) * exp(-abs(rDist - uRippleAge * 1.05) * 7.5);
        h += 0.016 * sin((rDist - uRippleAge * 1.05) * 28.0) * rEnv * step(uRippleAge, 4.0);
        transformed.y += h;
        `,
      );
      s.fragmentShader =
        `uniform float uTime; uniform float uNight; uniform float uSunset;
         uniform float uBeamAngle; uniform float uBeamAmount;
         uniform vec2 uBoatPos; uniform vec2 uRipplePos; uniform float uRippleAge;
         varying vec2 seaPos;\n` + s.fragmentShader;
      s.fragmentShader = s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 p = seaPos;
        float curl = sin(p.x * 4.1 + p.y * 6.0 + uTime * 0.55) * 0.7
                   + sin(p.x * 6.0 - p.y * 3.0 - uTime * 0.44) * 0.38;
        float bands = sin(p.y * 44.0 + curl * 3.0 + sin(p.x * 5.1 + uTime * 0.45) * 2.2 + uTime * 0.9);
        float gate = sin(p.x * 12.4 + p.y * 5.3 + curl + uTime * 0.25) * 0.5 + 0.5;
        float lace = smoothstep(0.84, 0.995, bands) * smoothstep(0.46, 0.91, gate);

        // Shallow turquoise shoal + gentle breathing foam hugging the island coast & boat
        vec2 islandD = (p - vec2(-0.88, -0.40)) * vec2(0.68, 1.04);
        float coastR = length(islandD) + 0.06 * sin(atan(islandD.y, islandD.x) * 5.0 + 0.6);
        float shoal = exp(-max(0.0, coastR - 0.72) * 1.55);
        float shoreWave = sin(coastR * 26.0 - uTime * 1.85 + curl * 1.4);
        float shoreFoam = smoothstep(0.20, 0.0, abs(coastR - 0.95)) * smoothstep(0.15, 0.85, shoreWave);

        // Soft ring around sailboat and interactive click ripple foam
        float boatR = length((p - uBoatPos) * vec2(1.0, 1.35));
        float boatFoam = smoothstep(0.11, 0.0, abs(boatR - 0.24 - 0.03 * sin(uTime * 1.9))) * 0.48;
        float rDist = length(p - uRipplePos);
        float rWave = exp(-uRippleAge * 1.5)
                    * smoothstep(0.11, 0.0, abs(rDist - uRippleAge * 1.05))
                    * step(uRippleAge, 3.6);

        // Golden hour sun path shimmer & cool depth contrast
        float sunShimmer = smoothstep(0.5, 1.0, sin(p.x * 24.0 + p.y * 10.0 + uTime * 1.7))
                         * exp(-length((p - vec2(0.7, -0.2)) * vec2(0.6, 1.0)) * 0.75) * uSunset;

        diffuseColor.rgb *= 0.86 + 0.28 * shoal + 0.09 * sin(p.y * 9.0 + curl + uTime * 0.39);
        vec3 foamCol = mix(vec3(0.85, 0.94, 0.84), vec3(0.98, 0.86, 0.72), uSunset * 0.65);
        foamCol = mix(foamCol, vec3(0.54, 0.70, 0.76), uNight * 0.65);
        float totalFoam = clamp(lace * 0.29 + shoreFoam * 0.42 + boatFoam + rWave * 0.75, 0.0, 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, foamCol, totalFoam);
        diffuseColor.rgb += vec3(0.32, 0.16, 0.05) * sunShimmer;
        `,
      );
      // Dynamic rotating lighthouse beam reflection sweeping over the water at dusk/night!
      s.fragmentShader = s.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec2 fromLH = seaPos - vec2(-1.2, -0.47);
        float lhDist = length(fromLH);
        vec2 beamDir = vec2(cos(uBeamAngle), -sin(uBeamAngle));
        float align = dot(normalize(fromLH + vec2(1e-4)), beamDir);
        float cone = smoothstep(0.89, 0.996, align) * smoothstep(0.25, 0.75, lhDist) * exp(-lhDist * 0.52);
        float sparkle = 0.65 + 0.35 * sin(seaPos.x * 28.0 + seaPos.y * 34.0 + uTime * 2.5);
        totalEmissiveRadiance += vec3(1.0, 0.73, 0.34) * cone * sparkle * uBeamAmount * 0.72;
        // Soft warm water reflection directly beneath dock lamp
        float dockRefl = exp(-length((seaPos - vec2(0.13, 0.55)) * vec2(1.4, 1.0)) * 2.8);
        totalEmissiveRadiance += vec3(1.0, 0.66, 0.28) * dockRefl * (0.55 + 0.45 * sin(seaPos.y * 36.0 + uTime * 2.1)) * uNight * 0.28;
        `,
      );
    };

    const surface = piece(world, g, body, 0, 0.748, 0, { cast: false, recv: true });
    return { surface, body, uniforms };
  }

  function waveMark(p, x, z, scale) {
    const a = group(p, x, 0.014, z);
    a.scale.setScalar(scale);
    string(
      a,
      [
        [-0.16, 0, 0],
        [-0.075, 0.002, 0.009],
        [0.025, 0.002, 0.006],
        [0.105, 0, -0.011],
      ],
      0.0045,
      "#cee9d2",
      { mat: M.matte, cast: false, recv: false },
    );
  }

  // Dual-layer Fresnel-feathered lighthouse beam: soft volumetric edge fade, zero hard silhouette.
  function buildBeacon(parent) {
    const beam = new T.Group();
    parent.add(beam);
    beam.position.set(-1.2, 0.51 + 1.67, -0.47);
    const uniforms = { amount: { value: 0 }, boost: { value: 0 } };
    const mkCone = (radius, length, opacityScale) => {
      const g = new T.ConeGeometry(radius, length, 28, 1, true);
      g.translate(0, -length / 2, 0);
      g.rotateZ(Math.PI / 2);
      const m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.FrontSide,
        blending: T.AdditiveBlending,
        uniforms: {
          amount: uniforms.amount,
          boost: uniforms.boost,
          uOpacity: { value: opacityScale },
          uLen: { value: length },
        },
        vertexShader: `
          varying vec3 vLocal;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          void main() {
            vLocal = position;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormalV = normalize(normalMatrix * normal);
            vViewDir = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vLocal;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          uniform float amount;
          uniform float boost;
          uniform float uOpacity;
          uniform float uLen;
          void main() {
            float d = clamp(vLocal.x / uLen, 0.0, 1.0);
            float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.45);
            float longitudinal = pow(1.0 - d, 1.55) * smoothstep(0.0, 0.07, d);
            float a = (amount + boost * 0.65) * longitudinal * edge * uOpacity;
            vec3 col = mix(vec3(1.0, 0.78, 0.38), vec3(1.0, 0.94, 0.76), (1.0 - d) * 0.5 + boost * 0.35);
            gl_FragColor = vec4(col, a);
          }
        `,
      });
      extraMaterials.push(m);
      const mesh = new T.Mesh(g, m);
      mesh.userData.noBatch = true;
      return mesh;
    };
    beam.add(mkCone(0.32, 1.95, 0.24));
    beam.add(mkCone(0.15, 1.45, 0.32));
    return { beam, uniforms };
  }

  // Soft rising chimney smoke puffs (single Points ShaderMaterial draw call, true world sizing & smooth fade!)
  function buildSmoke(parent) {
    const count = 8;
    const positions = new Float32Array(count * 3);
    const ages = new Float32Array(count);
    for (let i = 0; i < count; i++) ages[i] = i / count;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(positions, 3));
    geo.setAttribute("aAge", new T.BufferAttribute(ages, 1));
    const uniforms = {
      uScale: { value: 180 },
      uOpacity: { value: 0.5 },
      uColor: { value: new T.Color("#f7eed8") },
    };
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
        attribute float aAge;
        varying float vAge;
        uniform float uScale;
        void main() {
          vAge = aAge;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(mix(0.065, 0.23, aAge) * uScale, 3.0, 96.0);
        }
      `,
      fragmentShader: `
        varying float vAge;
        uniform float uOpacity;
        uniform vec3 uColor;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
          if (d > 1.0) discard;
          float soft = pow(1.0 - d, 1.9);
          float fade = smoothstep(0.0, 0.16, vAge) * (1.0 - smoothstep(0.45, 1.0, vAge));
          gl_FragColor = vec4(uColor, soft * fade * uOpacity);
        }
      `,
    });
    extraMaterials.push(mat);
    const points = new T.Points(geo, mat);
    points.frustumCulled = false;
    parent.add(points);
    // Main house chimney top in popup space: house at (-0.4, 0.51, -0.53), scale 1.19, rot -0.1
    const base = V(-0.23, 1.43, -0.58);
    return {
      points,
      uniforms,
      update(t, visibility, burst, worldPxScale, phase) {
        points.visible = visibility > 0.05;
        if (!points.visible) return;
        uniforms.uScale.value = worldPxScale || 180;
        uniforms.uOpacity.value = visibility * (0.42 + 0.32 * burst);
        uniforms.uColor.value
          .set("#f7eed8")
          .lerp(new T.Color("#e8c8ae"), Math.min(1, phase) * 0.5)
          .lerp(new T.Color("#9db4c4"), Math.max(0, phase - 1) * 0.65);
        const speed = 0.22 + burst * 0.28;
        for (let i = 0; i < count; i++) {
          const u = (i / count + t * speed) % 1;
          ages[i] = u;
          positions[i * 3] = base.x + u * 0.27 + Math.sin(t * 1.4 + i * 1.7) * 0.032 * u;
          positions[i * 3 + 1] = base.y + u * 0.48;
          positions[i * 3 + 2] = base.z - u * 0.05 + Math.cos(t * 1.1 + i) * 0.024 * u;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.aAge.needsUpdate = true;
      },
    };
  }

  const world = group(scene),
    tin = buildCan(world),
    water = buildSea(world);

  // Staggered 3-layer pop-up hierarchy for satisfying pop-up book opening motion
  const popup = group(world, 0, 0.748, 0),
    layerGround = group(popup),
    layerBuildings = group(popup),
    layerLife = group(popup);

  buildTerrain(layerGround);
  buildPier(layerGround);
  buildShoreDetails(layerGround);

  const lhGroup = buildLighthouse(layerBuildings);
  const cottageGroup = group(layerBuildings);
  buildHouse(cottageGroup, -0.4, -0.53, 1.19, -0.1);
  buildHouse(cottageGroup, 0.134, -0.61, 0.77, 0.2, "#e7c28a");
  buildGarden(layerBuildings);
  buildFlags(layerBuildings);

  for (const [x, z, s] of [
    [-0.56, 0.44, 0.78],
    [-1.05, 0.66, 1],
    [-1.64, 0.79, 0.79],
    [-1.8, 0.92, 0.46],
    [0.38, 0.35, 0.8],
    [0.48, 0.26, 0.7],
    [-0.55, 1.06, 0.69],
    [1.65, 0.91, 0.73],
    [1.38, 0.99, 0.52],
    [2.01, -0.85, 0.74],
  ])
    waveMark(layerGround, x, z, s);

  for (const [x, z] of [
    [1.76, -0.77],
    [1.88, -0.7],
    [-1.99, 0.86],
  ]) {
    rock(layerGround, x, 0.021, z, 0.082, 0.055, 0.071, "#af977f", { cast: false });
  }

  // Dock street lamp
  const postX = 0.13,
    postZ = 0.48;
  rod(layerGround, [postX, 0.2, postZ], [postX, 0.575, postZ], 0.012, dark, 6, {
    mat: M.iron,
  });
  cyl(layerGround, postX, 0.581, postZ, 0.042, 0.031, 0.022, dark, 8, {
    mat: M.iron,
  });
  cyl(layerGround, postX, 0.628, postZ, 0.032, 0.027, 0.076, M.glow, 8, {
    cast: false,
  });
  cyl(layerGround, postX, 0.678, postZ, 0.012, 0.047, 0.034, dark, 8, {
    mat: M.iron,
  });

  // Cozy warm point lights (dock lamp + cottage porch spill + lantern top glow)
  const dockLight = new T.PointLight(0xffb15e, 0, 1.5, 2);
  dockLight.position.set(postX, 0.62, postZ + 0.05);
  layerGround.add(dockLight);

  const cottageLight = new T.PointLight(0xffa952, 0, 1.65, 2);
  cottageLight.position.set(-0.34, 0.8, -0.18);
  layerBuildings.add(cottageLight);

  const lanternLight = new T.PointLight(0xffca6b, 0, 1.25, 2);
  lanternLight.position.set(-1.2, 2.18, -0.47);
  layerBuildings.add(lanternLight);

  // Soft additive light halos aligned precisely at lamp/lantern centers
  const glowMap = document.createElement("canvas");
  glowMap.width = glowMap.height = 96;
  const g = glowMap.getContext("2d"),
    gradient = g.createRadialGradient(48, 48, 1, 48, 48, 48);
  gradient.addColorStop(0, "rgba(255,232,168,0.86)");
  gradient.addColorStop(0.18, "rgba(255,207,129,0.44)");
  gradient.addColorStop(0.48, "rgba(255,186,72,0.13)");
  gradient.addColorStop(1, "rgba(255,169,56,0)");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 96, 96);
  const haloMaterial = new T.SpriteMaterial({
    map: M.mkTex(glowMap, 1),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  extraMaterials.push(haloMaterial);

  const dockHalo = new T.Sprite(haloMaterial);
  dockHalo.position.set(postX, 0.63, postZ);
  dockHalo.scale.set(0.36, 0.36, 1);
  layerGround.add(dockHalo);

  // Positioned at exact lantern center; offset slightly toward active camera each frame so it never drifts off-center on orbit!
  const lhHaloBase = V(-1.2, 2.18, -0.47);
  const lhHalo = new T.Sprite(haloMaterial);
  lhHalo.position.copy(lhHaloBase);
  lhHalo.scale.set(0.76, 0.76, 1);
  layerBuildings.add(lhHalo);

  const buoy = group(layerLife, 0.51, 0, 0.95);
  ellip(buoy, 0, 0.04, 0, 0.062, 0.073, 0.062, coral, 9, 7, { mat: M.painted });
  cyl(buoy, 0, 0.047, 0, 0.055, 0.06, 0.027, ivory, 10, { mat: M.painted });
  rod(buoy, [0, 0.1, 0], [0, 0.21, 0], 0.008, dark, 5, { mat: M.iron });
  batch(buoy);

  // Batch static island layers while keeping lighthouse & cottage subtrees intact for raycasting
  batch(lhGroup);
  lhGroup.traverse((o) => {
    if (o.isMesh) o.userData.noBatch = true;
  });
  batch(cottageGroup);
  cottageGroup.traverse((o) => {
    if (o.isMesh) o.userData.noBatch = true;
  });
  batch(layerGround);
  batch(layerBuildings);

  const boat = buildSailboat(layerLife),
    dinghy = buildSkiff(layerLife),
    gulls = [
      buildBird(layerLife, 0.94),
      buildBird(layerLife, 0.66),
      buildBird(layerLife, 0.49),
    ],
    light = buildBeacon(layerBuildings),
    smoke = buildSmoke(layerLife);

  // Tag interactive assemblies for click raycasting
  lhGroup.userData.hit = "lighthouse";
  cottageGroup.userData.hit = "cottage";
  boat.userData.hit = "boat";
  water.surface.userData.hit = "water";
  tin.lid.userData.hit = "lid";
  gulls.forEach((b) => (b.userData.hit = "gull"));

  const palettes = ["#267b80", "#3e6f7a", "#17374b"].map((s) => new T.Color(s));
  const dayWater = new T.Color(),
    nightWater = new T.Color(),
    camDir = new T.Vector3();

  // Interactive micro-impulse state (decays cleanly over time)
  const fx = {
    lhPulse: 0,
    boatRock: 0,
    boatPhaseBoost: 0,
    smokeBurst: 0,
    gullSwoop: 0,
  };

  function backOut(u) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const c1 = 1.15,
      c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  }

  return {
    world,
    getInteractiveObjects(isOpen) {
      return isOpen
        ? [lhGroup, cottageGroup, boat, ...gulls, water.surface]
        : [tin.lid];
    },
    trigger(kind, point) {
      if (kind === "lighthouse") {
        fx.lhPulse = 1;
        return "灯塔回应了一束暖光";
      }
      if (kind === "boat") {
        fx.boatRock = 1;
        water.uniforms.uRipplePos.value.set(boat.position.x, boat.position.z);
        water.uniforms.uRippleAge.value = 0;
        return "一阵海风推了小帆船一把";
      }
      if (kind === "water" && point) {
        water.uniforms.uRipplePos.value.set(point.x, point.z);
        water.uniforms.uRippleAge.value = 0;
        return null;
      }
      if (kind === "cottage") {
        fx.smokeBurst = 1;
        return "小屋烟囱飘起一缕炊烟";
      }
      if (kind === "gull") {
        fx.gullSwoop = 1;
        return "海鸥迎着海风掠过灯塔";
      }
      return null;
    },
    hasActiveFx() {
      return (
        fx.lhPulse > 0.01 ||
        fx.boatRock > 0.01 ||
        fx.smokeBurst > 0.01 ||
        fx.gullSwoop > 0.01 ||
        water.uniforms.uRippleAge.value < 3.6
      );
    },
    update(t, dt, open, phase, camera, worldPxScale = 180) {
      tin.pivot.rotation.x = -open * 1.785;

      // Hide water & interior completely when tin is shut (saves ~6k tris + shader work)
      water.surface.visible = open > 0.05;

      // Staggered 3-tier pop-up opening
      const kGround = T.MathUtils.smoothstep(open, 0.22, 0.78);
      const kBuildRaw = T.MathUtils.smoothstep(open, 0.34, 0.90);
      const kBuild = open > 0.34 && open < 0.999 ? Math.max(0.001, backOut(kBuildRaw)) : kBuildRaw;
      const kLife = T.MathUtils.smoothstep(open, 0.48, 0.98);

      popup.visible = kGround > 0.004;
      layerGround.scale.set(1, Math.max(0.001, kGround), 1);
      layerGround.position.y = -0.14 * (1 - kGround);

      layerBuildings.visible = kBuildRaw > 0.004;
      layerBuildings.scale.set(1, Math.max(0.001, kBuild), 1);
      layerBuildings.position.y = -0.16 * (1 - kBuildRaw);

      layerLife.visible = kLife > 0.004;
      layerLife.scale.setScalar(Math.max(0.001, kLife));

      // Decay interactive impulses smoothly
      const decay = Math.exp(-dt * 1.85);
      fx.lhPulse *= Math.exp(-dt * 1.45);
      fx.boatRock *= decay;
      fx.smokeBurst *= Math.exp(-dt * 0.9);
      fx.gullSwoop *= Math.exp(-dt * 1.2);
      fx.boatPhaseBoost += fx.boatRock * dt * 0.65;
      if (water.uniforms.uRippleAge.value < 10) {
        water.uniforms.uRippleAge.value += dt;
      }

      const sunsetFactor = Math.max(0, 1 - Math.abs(phase - 1));
      const nightFactor = T.MathUtils.smoothstep(phase, 1.0, 2.0);
      const duskWarmth = T.MathUtils.smoothstep(phase, 0.55, 1.85);

      // Update inner lid print mood & animated wind/gulls
      lidMood.uSunset.value = sunsetFactor;
      lidMood.uNight.value = nightFactor;
      lidMood.uTime.value = t;
      M.windTime.value = t;
      M.gullFlap.value = fx.gullSwoop;

      // Water colors & shader uniforms
      water.uniforms.uTime.value = t;
      water.uniforms.uSunset.value = sunsetFactor;
      water.uniforms.uNight.value = nightFactor;
      dayWater.copy(palettes[0]).lerp(palettes[1], Math.min(1, phase));
      nightWater.copy(dayWater).lerp(palettes[2], Math.max(0, phase - 1));
      water.body.color.copy(nightWater);

      // Lights, glow & halos (cottage + dock + lighthouse warm up nicely from sunset into night)
      M.glow.emissiveIntensity =
        0.05 +
        0.65 * Math.min(phase, 1) +
        1.75 * Math.max(0, phase - 1) +
        fx.lhPulse * 1.8;
      dockLight.intensity = duskWarmth * 1.15 * kGround;
      cottageLight.intensity =
        (duskWarmth * 0.68 + fx.smokeBurst * 0.25) * kBuildRaw;
      lanternLight.intensity = (duskWarmth * 0.95 + fx.lhPulse * 1.4) * kBuildRaw;
      haloMaterial.opacity = Math.min(
        1,
        (duskWarmth * 0.88 + fx.lhPulse * 0.55) * kBuildRaw,
      );

      // Keep lighthouse halo centered on lantern with tiny camera-ward offset so it never drifts on orbit
      if (camera) {
        camDir.copy(camera.position).normalize().multiplyScalar(0.085);
        lhHalo.position.copy(lhHaloBase).add(camDir);
      }

      // Rotating lighthouse beam + live water sweep sync
      const beamAngle = -t * 0.58 - fx.lhPulse * 0.45;
      light.beam.rotation.y = beamAngle;
      const beamAmt = Math.max(0, phase - 0.72) / 1.28;
      light.uniforms.amount.value = beamAmt;
      light.uniforms.boost.value = fx.lhPulse;
      light.beam.visible = (beamAmt > 0.02 || fx.lhPulse > 0.04) && kBuildRaw > 0.86;
      water.uniforms.uBeamAngle.value = beamAngle;
      water.uniforms.uBeamAmount.value =
        (beamAmt + fx.lhPulse * 0.75) * (light.beam.visible ? 1 : 0);

      // Sailboat, skiff, buoy, gulls & chimney smoke
      const bt = t * 0.23 + fx.boatPhaseBoost;
      boat.position.set(
        1.18 + 0.18 * Math.sin(bt),
        0.008 * Math.sin(t * 1.3) + fx.boatRock * 0.022 * Math.sin(t * 7.5),
        0.37 + 0.14 * Math.cos(bt),
      );
      boat.rotation.set(
        (0.035 + fx.boatRock * 0.11) * Math.sin(t * (1.1 + fx.boatRock * 3.5)),
        -0.42 + 0.11 * Math.sin(bt),
        (0.032 + fx.boatRock * 0.12) * Math.cos(t * (0.9 + fx.boatRock * 3.2)),
      );
      water.uniforms.uBoatPos.value.set(boat.position.x, boat.position.z);

      dinghy.position.set(
        -0.4 + 0.018 * Math.sin(t * 0.8),
        0.014 + 0.006 * Math.sin(t * 1.1),
        0.89 + 0.013 * Math.cos(t * 0.83),
      );
      dinghy.rotation.set(0.025 * Math.cos(t * 1.3), -0.52, 0.02 * Math.sin(t));
      buoy.rotation.z = 0.08 * Math.sin(t * 1.8);

      for (let i = 0; i < gulls.length; i++) {
        const gObj = gulls[i];
        const a = t * (0.28 + fx.gullSwoop * 0.35) + i * 1.2;
        gObj.position.set(
          [-0.36, 0.83, -1.7][i] + (0.16 + fx.gullSwoop * 0.12) * Math.sin(a),
          [2.18, 1.64, 1.66][i] +
            0.058 * Math.cos(a * 1.6) +
            fx.gullSwoop * 0.18,
          [-0.46, -0.33, 0.1][i] + 0.105 * Math.cos(a),
        );
        gObj.rotation.set(
          -fx.gullSwoop * 0.12,
          [0.68, -0.62, -0.9][i] + 0.24 * Math.sin(a),
          (0.14 + fx.gullSwoop * 0.16) * Math.sin(a * 1.7),
        );
      }

      smoke.update(t, kLife * (0.65 + 0.35 * duskWarmth), fx.smokeBurst, worldPxScale, phase);
    },
    dispose() {
      world.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
      for (const m of M.all) m.dispose();
      for (const m of extraMaterials) m.dispose();
      for (const tex of trackedTextures) tex.dispose();
    },
  };
}
