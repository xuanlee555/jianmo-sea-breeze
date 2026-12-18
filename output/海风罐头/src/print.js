const navy = "#143e46",
  cream = "#fff0c5",
  red = "#d44c32",
  teal = "#43868a";

export function random(seed = 17) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function sheet(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function polygon(g, pts, color) {
  g.fillStyle = color;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

function line(g, x, y, X, Y, color, width = 1) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(X, Y);
  g.stroke();
}

function oval(g, x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

function label(g, s, x, y, font, color, align = "center") {
  g.fillStyle = color;
  g.font = font;
  g.textAlign = align;
  g.fillText(s, x, y);
}

function tracked(g, s, x, y, spacing, font, color) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = "left";
  const total = g.measureText(s).width + (s.length - 1) * spacing;
  let xx = x - total / 2;
  for (const ch of s) {
    g.fillText(ch, xx, y);
    xx += g.measureText(ch).width + spacing;
  }
}

// Pre-bake a single tileable paper & lithograph speckle tile via ImageData (<2 ms)
// instead of issuing 116,000 individual Canvas 2D fillRect calls on startup.
let wearTileCache = null;
function getWearTile() {
  if (wearTileCache) return wearTileCache;
  const size = 256;
  const [c, g] = sheet(size, size);
  const img = g.createImageData(size, size);
  const d = img.data;
  const rng = random(4519);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = rng();
      const idx = (y * size + x) * 4;
      if (r < 0.085) {
        // Warm paper-fleck highlight
        d[idx] = 255;
        d[idx + 1] = 247;
        d[idx + 2] = 221;
        d[idx + 3] = Math.round(18 + rng() * 34);
      } else if (r < 0.145) {
        // Subtle ink speck
        d[idx] = 52;
        d[idx + 1] = 72;
        d[idx + 2] = 68;
        d[idx + 3] = Math.round(14 + rng() * 28);
      }
    }
  }
  g.putImageData(img, 0, 0);
  // Add a few soft horizontal litho fibers
  for (let i = 0; i < 90; i++) {
    const x = rng() * size,
      y = rng() * size;
    g.fillStyle = rng() > 0.45 ? "rgba(255,247,221,0.14)" : "rgba(55,74,69,0.1)";
    g.fillRect(x, y, 2 + rng() * 5, 0.9);
  }
  wearTileCache = c;
  return c;
}

function applyWear(g, w, h, alpha = 0.85, vignette = 0.12) {
  g.save();
  g.globalAlpha = alpha;
  const pat = g.createPattern(getWearTile(), "repeat");
  g.fillStyle = pat;
  g.fillRect(0, 0, w, h);
  if (vignette > 0) {
    const rad = Math.hypot(w, h) * 0.56;
    const vg = g.createRadialGradient(w / 2, h / 2, rad * 0.48, w / 2, h / 2, rad);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, `rgba(28,36,34,${vignette})`);
    g.globalAlpha = 1;
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
}

function gull(g, x, y, s, color) {
  g.strokeStyle = color;
  g.lineWidth = s * 0.085;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x - s, y + s * 0.15);
  g.quadraticCurveTo(x - s * 0.4, y - s * 0.32, x, y + s * 0.15);
  g.quadraticCurveTo(x + s * 0.34, y - s * 0.47, x + s * 0.86, y - s * 0.27);
  g.stroke();
}

export function fish(g, x, y, scale, ink, light, angle = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(-73, 0);
  g.bezierCurveTo(-47, -22, 8, -27, 46, -3);
  g.quadraticCurveTo(54, 0, 43, 5);
  g.bezierCurveTo(4, 28, -45, 19, -73, 4);
  g.lineTo(-100, 17);
  g.lineTo(-92, 0);
  g.lineTo(-101, -16);
  g.closePath();
  g.fill();
  polygon(
    g,
    [
      [-43, -13],
      [-22, -30],
      [-5, -17],
    ],
    ink,
  );
  g.strokeStyle = light;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(13, -13);
  g.quadraticCurveTo(3, 1, 13, 14);
  g.stroke();
  for (let i = 0; i < 7; i++) {
    const xx = -62 + i * 9;
    line(g, xx, -6, xx + 5, 5, light, 1.7);
  }
  oval(g, 29, -4, 3.4, 3.4, light);
  line(g, -61, 7, -16, 10, light, 1.4);
  g.restore();
}

export function innerPrint(night = false) {
  const [c, g] = sheet(1280, 768);
  g.scale(1.6, 1.6);
  const w = 800,
    h = 480,
    rng = random(721);

  const pal = night
    ? {
        borderBg: "#dfd2b4",
        sky: "#1d3847",
        ray: "#264657",
        cloud: "#2e4e60",
        mtnL: "#234250",
        mtnR1: "#2a4a59",
        mtnR2: "#183342",
        sea: "#1d4252",
        seaHi: "#4c7988",
        seaLo: "#132e3c",
        shimmer: "#f0d49b",
        cliff: "#60514a",
        cliffGrass: "#264245",
        cliffShade: "#42393a",
        hatch1: "#584b44",
        hatch2: "#352f33",
        houseWall1: "#8d8a7e",
        houseWall2: "#6f726f",
        houseRoof: "#683c38",
        houseWin: "#ffcf73",
        pine: "#173238",
        fgSea: "#143140",
        fgLine: "#3b6b78",
        sail1: "#d5ccb6",
        sail2: "#8f5143",
        hull: "#0d222e",
        gullColor: "#9eb6ba",
        titleShadow: "#0e222e",
        title: "#f1e3c4",
        sub: "#c9d4ca",
        border: "#264552",
      }
    : {
        borderBg: cream,
        sky: "#eacb91",
        ray: "#f5dcad",
        cloud: "#fae9bd",
        mtnL: "#729c98",
        mtnR1: "#93a699",
        mtnR2: "#426e75",
        sea: "#73aaa4",
        seaHi: "#c6cdc0",
        seaLo: "#4a9291",
        shimmer: "#f4d698",
        cliff: "#d39265",
        cliffGrass: "#446e64",
        cliffShade: "#ae694c",
        hatch1: "#c68559",
        hatch2: "#96694d",
        houseWall1: "#f6e4ba",
        houseWall2: "#d8c39d",
        houseRoof: "#ba513a",
        houseWin: navy,
        pine: "#2e5951",
        fgSea: "#367b7c",
        fgLine: "#72a49a",
        sail1: "#fff1d0",
        sail2: "#cb6546",
        hull: navy,
        gullColor: navy,
        titleShadow: "#d89169",
        title: navy,
        sub: navy,
        border: navy,
      };

  g.fillStyle = pal.borderBg;
  g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath();
  g.roundRect(13, 13, 774, 454, 37);
  g.clip();
  g.fillStyle = pal.sky;
  g.fillRect(0, 0, w, h);

  const sx = 574,
    sy = 224;
  if (!night) {
    // Daytime sun rays & coral sun disc
    for (let i = 0; i < 34; i++) {
      const a = (i * Math.PI) / 17,
        b = a + 0.043;
      polygon(
        g,
        [
          [sx, sy],
          [sx + Math.cos(a) * 920, sy + Math.sin(a) * 920],
          [sx + Math.cos(b) * 920, sy + Math.sin(b) * 920],
        ],
        pal.ray,
      );
    }
    oval(g, sx, sy, 58, 58, "#dd6540");
    oval(g, sx - 2, sy - 3, 55, 55, "#e67145");
  } else {
    // Subtle moonlit sky gradient, soft lunar halo, crescent moon & constellations
    const skyGrad = g.createLinearGradient(0, 0, 0, 290);
    skyGrad.addColorStop(0, "#132937");
    skyGrad.addColorStop(1, "#244757");
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, w, 290);

    const halo = g.createRadialGradient(sx, sy - 16, 10, sx, sy - 16, 175);
    halo.addColorStop(0, "rgba(246,225,172,0.34)");
    halo.addColorStop(0.45, "rgba(155,198,208,0.10)");
    halo.addColorStop(1, "rgba(29,56,71,0)");
    g.fillStyle = halo;
    g.fillRect(sx - 180, sy - 195, 360, 360);

    // Crisp lithograph stars
    const starRng = random(903);
    for (let i = 0; i < 62; i++) {
      const x = 30 + starRng() * 740,
        y = 26 + starRng() * 210;
      const distMoon = Math.hypot(x - sx, y - (sy - 16));
      if (distMoon < 68) continue;
      const r = 0.7 + starRng() * 1.45;
      g.fillStyle = starRng() > 0.3 ? "rgba(255,241,203,0.82)" : "rgba(182,216,224,0.65)";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      if (r > 1.75) {
        line(g, x - 4, y, x + 4, y, "rgba(255,241,203,0.45)", 0.7);
        line(g, x, y - 4, x, y + 4, "rgba(255,241,203,0.45)", 0.7);
      }
    }

    // Clean crescent moon cutout via offscreen destination-out so lunar halo shows seamlessly inside the curve
    const [mc, mg] = sheet(120, 120);
    oval(mg, 60, 60, 40, 40, "#f5dfa8");
    mg.globalCompositeOperation = "destination-out";
    oval(mg, 76, 52, 34, 34, "#000");
    g.drawImage(mc, sx - 60, sy - 76);
  }

  g.fillStyle = pal.cloud;
  for (const [x, y, z] of [
    [77, 167, 1],
    [354, 175, 0.63],
    [708, 119, 0.54],
    [455, 232, 0.46],
  ]) {
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    g.beginPath();
    g.moveTo(-37, 3);
    g.quadraticCurveTo(-16, -1, -9, -9);
    g.quadraticCurveTo(6, -32, 20, -14);
    g.quadraticCurveTo(35, -18, 46, -6);
    g.lineTo(77, 3);
    g.closePath();
    g.fill();
    g.restore();
  }

  polygon(
    g,
    [
      [0, 253],
      [64, 228],
      [99, 230],
      [165, 204],
      [211, 215],
      [254, 246],
      [333, 261],
      [384, 277],
      [420, 281],
      [0, 313],
    ],
    pal.mtnL,
  );
  polygon(
    g,
    [
      [800, 193],
      [751, 207],
      [718, 223],
      [666, 226],
      [641, 242],
      [611, 248],
      [593, 263],
      [536, 278],
      [800, 289],
    ],
    pal.mtnR1,
  );
  polygon(
    g,
    [
      [800, 227],
      [759, 230],
      [704, 249],
      [679, 248],
      [635, 262],
      [601, 279],
      [514, 286],
      [800, 292],
    ],
    pal.mtnR2,
  );

  g.fillStyle = pal.sea;
  g.fillRect(0, 282, 800, 200);
  for (let i = 0; i < 420; i++) {
    const x = rng() * 800,
      y = 282 + rng() * 200;
    line(
      g,
      x,
      y,
      x + 2 + rng() * 23,
      y,
      rng() > 0.5 ? pal.seaHi : pal.seaLo,
      0.55 + rng() * 0.8,
    );
  }
  for (let i = 0; i < 65; i++) {
    const y = 284 + i * 1.65,
      rad = (y - 275) * (night ? 0.36 : 0.45);
    const x = sx + (rng() - 0.5) * (48 + rad);
    line(
      g,
      x,
      y,
      x + 6 + rng() * 18,
      y,
      pal.shimmer,
      (night ? 0.7 : 0.85) + rng() * (night ? 1.5 : 2),
    );
  }

  // Foreground cliffs, terraced village and pines
  polygon(
    g,
    [
      [0, 189],
      [55, 202],
      [91, 197],
      [132, 234],
      [164, 227],
      [213, 258],
      [219, 276],
      [263, 281],
      [286, 305],
      [331, 311],
      [345, 319],
      [232, 324],
      [179, 354],
      [113, 365],
      [62, 401],
      [0, 397],
    ],
    pal.cliff,
  );
  polygon(
    g,
    [
      [0, 180],
      [51, 194],
      [88, 186],
      [127, 223],
      [163, 216],
      [204, 244],
      [215, 258],
      [166, 244],
      [131, 248],
      [89, 226],
      [42, 222],
      [0, 235],
    ],
    pal.cliffGrass,
  );
  polygon(
    g,
    [
      [0, 248],
      [47, 236],
      [100, 247],
      [129, 278],
      [157, 282],
      [186, 298],
      [229, 319],
      [184, 350],
      [110, 362],
      [55, 405],
      [0, 404],
    ],
    pal.cliffShade,
  );
  for (let i = 0; i < 140; i++) {
    const x = rng() * 174,
      y = 269 + rng() * 64;
    line(g, x, y, x - 6, y + 11, rng() > 0.5 ? pal.hatch1 : pal.hatch2, 1);
  }
  for (let i = 0; i < 20; i++) {
    const x = 16 + i * 8 + rng() * 5,
      y = 210 + x * 0.24 + rng() * 15,
      s = 4 + rng() * 4;
    g.fillStyle = rng() > 0.35 ? pal.houseWall1 : pal.houseWall2;
    g.fillRect(x, y, s * 1.65, s * 1.4);
    polygon(
      g,
      [
        [x - 1, y],
        [x + s * 0.75, y - s * 0.7],
        [x + s * 1.8, y],
      ],
      pal.houseRoof,
    );
    // Distant hillside village windows light up warmly at night!
    g.fillStyle = pal.houseWin;
    g.fillRect(x + s * 0.7, y + s * 0.65, night ? 2.1 : 1.4, night ? 2.8 : 2.5);
  }
  for (const [x, y, s] of [
    [32, 206, 1],
    [45, 205, 0.8],
    [70, 216, 0.57],
    [132, 242, 0.72],
  ]) {
    polygon(
      g,
      [
        [x - 4 * s, y],
        [x - 6 * s, y - 12 * s],
        [x, y - 40 * s],
        [x + 5 * s, y - 9 * s],
        [x + 3 * s, y],
      ],
      pal.pine,
    );
  }
  polygon(
    g,
    [
      [0, 396],
      [74, 370],
      [94, 375],
      [132, 362],
      [164, 366],
      [206, 351],
      [250, 357],
      [318, 345],
      [375, 351],
      [441, 343],
      [510, 351],
      [570, 343],
      [632, 349],
      [694, 337],
      [743, 341],
      [800, 331],
      [800, 480],
      [0, 480],
    ],
    pal.fgSea,
  );
  for (let i = 0; i < 120; i++) {
    const x = rng() * 800,
      y = 381 + rng() * 93;
    line(g, x, y, x + 7 + rng() * 42, y - 1, pal.fgLine, 1.1);
  }
  for (const [x, y, s] of [
    [641, 326, 0.88],
    [448, 308, 0.42],
    [530, 339, 0.46],
  ]) {
    line(g, x, y, x, y - 42 * s, pal.hull, 1.2 * s);
    polygon(
      g,
      [
        [x - 2 * s, y - 40 * s],
        [x - 2 * s, y - 4 * s],
        [x - 24 * s, y - 3 * s],
      ],
      pal.sail1,
    );
    polygon(
      g,
      [
        [x + 2 * s, y - 33 * s],
        [x + 17 * s, y - 6 * s],
        [x + 2 * s, y - 4 * s],
      ],
      pal.sail2,
    );
    polygon(
      g,
      [
        [x - 24 * s, y],
        [x + 22 * s, y],
        [x + 15 * s, y + 5 * s],
        [x - 18 * s, y + 5 * s],
      ],
      pal.hull,
    );
  }
  gull(g, 221, 134, 9, pal.gullColor);
  gull(g, 246, 143, 6, pal.gullColor);
  gull(g, 672, 184, 10, pal.gullColor);

  // Move subtitle cleanly beneath MARE MIO so it is never awkwardly half-covered by the 3D house.
  tracked(
    g,
    "C O N S E R V E    D I    M A R E",
    400,
    41,
    0.5,
    "bold 9px Georgia",
    pal.sub,
  );
  g.font = "bold 83px Georgia";
  g.textAlign = "center";
  g.fillStyle = pal.titleShadow;
  g.fillText("MARE MIO", 402, 123);
  g.fillStyle = pal.title;
  g.fillText("MARE MIO", 400, 120);
  tracked(
    g,
    "C O S T A    I N    M I N I A T U R A",
    400,
    144,
    0.9,
    "bold 8.5px Georgia",
    pal.sub,
  );
  g.restore();

  g.strokeStyle = pal.border;
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(10, 10, 780, 460, 40);
  g.stroke();
  applyWear(g, w, h, night ? 0.65 : 0.9, night ? 0.16 : 0.1);
  return c;
}

export function outerPrint() {
  const [c, g] = sheet(1280, 768);
  g.scale(1.6, 1.6);
  g.fillStyle = red;
  g.fillRect(0, 0, 800, 480);
  g.fillStyle = cream;
  g.beginPath();
  g.roundRect(16, 14, 768, 452, 42);
  g.fill();
  for (let i = 0; i < 3; i++) {
    g.strokeStyle = i === 1 ? cream : navy;
    g.lineWidth = i === 1 ? 3 : 2;
    g.beginPath();
    g.roundRect(24 + i * 4, 22 + i * 4, 752 - i * 8, 436 - i * 8, 34);
    g.stroke();
  }
  tracked(
    g,
    "S E A S I D E     P R O V I S I O N S",
    400,
    67,
    2,
    "bold 12px Georgia",
    navy,
  );
  label(g, "MARE MIO", 400, 148, "bold 87px Georgia", navy);
  oval(g, 400, 255, 153, 87, red);
  fish(g, 421, 233, 1.45, cream, red, -0.13);
  fish(g, 415, 278, 1.17, navy, cream, -0.13);
  for (const x of [168, 632]) {
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = teal;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x - 43, 229 + i * 9);
      g.bezierCurveTo(
        x - 22,
        218 + i * 9,
        x + 16,
        239 + i * 9,
        x + 44,
        229 + i * 9,
      );
      g.stroke();
    }
  }
  label(g, "Costa in miniatura", 400, 398, "italic 43px Georgia", navy);
  tracked(
    g,
    "C O N S E R V E    D I    M A R E",
    400,
    431,
    1,
    "bold 11px Georgia",
    navy,
  );
  applyWear(g, 800, 480, 0.92, 0.1);
  return c;
}

// Shared outer tin card frame for uniform series identity across the 风物商店 cabinet
function drawTinCardFrame(g, outerBg, innerBg, strokeColor) {
  g.fillStyle = outerBg;
  g.fillRect(0, 0, 800, 480);
  g.fillStyle = innerBg;
  g.beginPath();
  g.roundRect(16, 14, 768, 452, 42);
  g.fill();
  for (let i = 0; i < 3; i++) {
    g.strokeStyle = i === 1 ? innerBg : strokeColor;
    g.lineWidth = i === 1 ? 3 : 2;
    g.beginPath();
    g.roundRect(24 + i * 4, 22 + i * 4, 752 - i * 8, 436 - i * 8, 34);
    g.stroke();
  }
}

function snowflake(g, x, y, r, color, width = 1.6) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const ca = Math.cos(a),
      sa = Math.sin(a);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(ca * r, sa * r);
    const bx = ca * r * 0.62,
      by = sa * r * 0.62;
    for (const s of [-0.55, 0.55]) {
      g.moveTo(bx, by);
      g.lineTo(bx + Math.cos(a + s) * r * 0.34, by + Math.sin(a + s) * r * 0.34);
    }
    g.stroke();
  }
  g.restore();
}

// No.02 初雪罐头 · Neve Bianca (Hokkaido winter tram & alpine pines lithograph tin)
export function snowCover() {
  const [c, g] = sheet(960, 576);
  g.scale(1.2, 1.2);
  const slate = "#335e78",
    spruce = "#1d424b",
    snow = "#f7f0de",
    tramRed = "#c34b35",
    goldWarm = "#f0c874";

  drawTinCardFrame(g, slate, snow, spruce);
  tracked(
    g,
    "W I N T E R     P R O V I S I O N S",
    400,
    67,
    2,
    "bold 12px Georgia",
    spruce,
  );
  label(g, "NEVE BIANCA", 400, 146, "bold 80px Georgia", spruce);

  // Central winter medallion
  g.save();
  g.beginPath();
  g.ellipse(400, 255, 162, 88, 0, 0, Math.PI * 2);
  g.fillStyle = slate;
  g.fill();
  g.clip();

  // Distant snowy peaks
  polygon(
    g,
    [
      [220, 295],
      [295, 206],
      [352, 248],
      [428, 192],
      [505, 246],
      [560, 214],
      [600, 295],
    ],
    "#538198",
  );
  polygon(
    g,
    [
      [295, 206],
      [318, 224],
      [304, 229],
      [292, 220],
      [278, 228],
    ],
    snow,
  );
  polygon(
    g,
    [
      [428, 192],
      [455, 214],
      [438, 221],
      [424, 212],
      [404, 221],
    ],
    snow,
  );

  // Snow slope & rail
  polygon(
    g,
    [
      [220, 292],
      [340, 276],
      [475, 282],
      [590, 294],
      [590, 360],
      [220, 360],
    ],
    "#e7dfc9",
  );
  line(g, 245, 299, 555, 299, spruce, 2.2);

  // Pines flanking tram
  for (const [px, py, sc] of [
    [282, 289, 1.05],
    [306, 287, 0.78],
    [504, 290, 0.92],
    [526, 292, 0.68],
  ]) {
    polygon(
      g,
      [
        [px - 15 * sc, py],
        [px, py - 46 * sc],
        [px + 15 * sc, py],
      ],
      spruce,
    );
    polygon(
      g,
      [
        [px - 7 * sc, py - 24 * sc],
        [px, py - 46 * sc],
        [px + 7 * sc, py - 24 * sc],
      ],
      snow,
    );
  }

  // Vintage crimson snow tram with warm glowing windows
  g.fillStyle = tramRed;
  g.beginPath();
  g.roundRect(334, 242, 132, 49, 8);
  g.fill();
  g.fillStyle = snow;
  g.fillRect(338, 244, 124, 7);
  g.fillStyle = spruce;
  g.fillRect(344, 291, 112, 7);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = goldWarm;
    g.beginPath();
    g.roundRect(347 + i * 28, 256, 20, 19, 3);
    g.fill();
  }
  // Overhead pantograph
  line(g, 400, 242, 388, 228, snow, 1.6);
  line(g, 400, 242, 412, 228, snow, 1.6);
  line(g, 381, 228, 419, 228, snow, 1.8);

  // Crisp snowfall inside medallion
  for (const [sx, sy, sr] of [
    [275, 215, 7],
    [352, 204, 5],
    [478, 202, 8],
    [525, 232, 5],
  ])
    snowflake(g, sx, sy, sr, snow, 1.2);
  g.restore();

  // Left & right ornamental snowflakes
  for (const x of [162, 638]) {
    snowflake(g, x, 255, 26, slate, 2);
    snowflake(g, x - 36, 234, 9, "#6a95ad", 1.3);
    snowflake(g, x + 36, 276, 9, "#6a95ad", 1.3);
  }

  label(g, "Tram nella neve", 400, 398, "italic 43px Georgia", spruce);
  tracked(
    g,
    "C O N S E R V E    D ' I N V E R N O",
    400,
    431,
    1,
    "bold 11px Georgia",
    spruce,
  );
  applyWear(g, 800, 480, 0.88, 0.09);
  return c;
}

// No.03 夏夜罐头 · Notte d'Estate (Festival lantern, fireworks & fireflies lithograph tin)
export function summerNightCover() {
  const [c, g] = sheet(960, 576);
  g.scale(1.2, 1.2);
  const indigo = "#1c3849",
    creamPaper = "#f7eed7",
    lanternRed = "#ca4d34",
    gold = "#f1c469",
    tealWater = "#3c747a";

  drawTinCardFrame(g, indigo, creamPaper, indigo);
  tracked(
    g,
    "S U M M E R     N I G H T     F E S T I V A L",
    400,
    67,
    1.8,
    "bold 11.5px Georgia",
    indigo,
  );
  label(g, "NOTTE D'ESTATE", 400, 145, "bold 71px Georgia", indigo);

  // Central indigo festival medallion
  g.save();
  g.beginPath();
  g.ellipse(400, 255, 162, 88, 0, 0, Math.PI * 2);
  g.fillStyle = indigo;
  g.fill();
  g.clip();

  // Blooming golden firework burst
  for (const [fx, fy, fr, col] of [
    [326, 226, 44, gold],
    [474, 218, 36, "#f29c76"],
  ]) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      line(
        g,
        fx + Math.cos(a) * (fr * 0.25),
        fy + Math.sin(a) * (fr * 0.25),
        fx + Math.cos(a) * fr,
        fy + Math.sin(a) * fr,
        col,
        1.5,
      );
      oval(g, fx + Math.cos(a) * (fr + 5), fy + Math.sin(a) * (fr + 5), 1.8, 1.8, creamPaper);
    }
  }

  // River horizon & shimmer
  g.fillStyle = "#142a38";
  g.fillRect(230, 292, 340, 60);
  for (let i = 0; i < 6; i++) {
    line(
      g,
      348 + i * 7,
      303 + i * 6,
      452 - i * 7,
      303 + i * 6,
      gold,
      1.6,
    );
  }

  // Glowing crimson festival lantern suspended at center
  line(g, 400, 162, 400, 198, gold, 2);
  oval(g, 400, 240, 31, 40, lanternRed);
  // Subtle ribbed lantern stripes
  g.strokeStyle = "#8f2c1f";
  g.lineWidth = 1.4;
  for (const dy of [-18, 0, 18]) {
    g.beginPath();
    g.moveTo(372, 240 + dy);
    g.quadraticCurveTo(400, 247 + dy, 428, 240 + dy);
    g.stroke();
  }
  oval(g, 400, 240, 13, 18, "rgba(255,222,145,0.42)");
  g.fillStyle = "#112430";
  g.fillRect(384, 197, 32, 7);
  g.fillRect(384, 276, 32, 7);
  line(g, 400, 283, 400, 300, gold, 2.2);

  // Drifting fireflies
  for (const [bx, by] of [
    [282, 274],
    [345, 282],
    [456, 278],
    [512, 266],
    [438, 245],
  ])
    oval(g, bx, by, 2.4, 2.4, gold);
  g.restore();

  // Side minimalist starburst ornaments
  for (const x of [162, 638]) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      line(
        g,
        x + Math.cos(a) * 10,
        255 + Math.sin(a) * 10,
        x + Math.cos(a) * 26,
        255 + Math.sin(a) * 26,
        tealWater,
        1.8,
      );
    }
    oval(g, x, 255, 5, 5, lanternRed);
  }

  label(g, "Fuochi sul fiume", 400, 398, "italic 43px Georgia", indigo);
  tracked(
    g,
    "C O N S E R V E    D ' E S T A T E",
    400,
    431,
    1,
    "bold 11px Georgia",
    indigo,
  );
  applyWear(g, 800, 480, 0.88, 0.1);
  return c;
}

// No.04 书店雨天罐头 · Pioggia (Rainy corner bookshop, warm window & umbrella lithograph tin)
export function rainBookshopCover() {
  const [c, g] = sheet(960, 576);
  g.scale(1.2, 1.2);
  const sage = "#355d53",
    ink = "#1a3936",
    creamPaper = "#f5ecd7",
    ochre = "#ebb464",
    terra = "#be573c";

  drawTinCardFrame(g, sage, creamPaper, ink);
  tracked(
    g,
    "R A I N Y     A F T E R N O O N",
    400,
    67,
    2,
    "bold 12px Georgia",
    ink,
  );
  label(g, "PIOGGIA", 400, 148, "bold 86px Georgia", ink);

  // Central sage-green rainy medallion
  g.save();
  g.beginPath();
  g.ellipse(400, 255, 162, 88, 0, 0, Math.PI * 2);
  g.fillStyle = sage;
  g.fill();
  g.clip();

  // Warm bookshop facade & arched window
  g.fillStyle = "#25453f";
  g.fillRect(306, 184, 188, 134);
  // Warm awning stripes
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? creamPaper : terra;
    g.fillRect(318 + i * 27, 206, 27, 16);
  }
  // Glowing bookshop bay window
  g.fillStyle = ochre;
  g.beginPath();
  g.roundRect(334, 228, 132, 66, [12, 12, 0, 0]);
  g.fill();
  // Window mullions & stacked book silhouettes
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.strokeRect(334, 228, 132, 66);
  line(g, 378, 228, 378, 294, ink, 2.5);
  line(g, 422, 228, 422, 294, ink, 2.5);
  line(g, 334, 264, 466, 264, ink, 2.5);
  for (const [bx, bw, bh, bc] of [
    [343, 8, 22, terra],
    [352, 7, 18, ink],
    [360, 9, 25, "#4c7d6e"],
    [388, 8, 20, "#6c4838"],
    [397, 9, 24, terra],
    [432, 8, 19, ink],
    [442, 10, 23, "#4c7d6e"],
  ]) {
    g.fillStyle = bc;
    g.fillRect(bx, 292 - bh, bw, bh);
  }
  // Wet cobblestone reflection
  g.fillStyle = "#1d3834";
  g.fillRect(230, 294, 340, 55);
  for (let i = 0; i < 5; i++) {
    line(g, 342 + i * 8, 304 + i * 6, 456 - i * 8, 304 + i * 6, "rgba(235,180,100,0.6)", 2);
  }
  // Classic tilted terracotta umbrella in foreground left
  g.save();
  g.translate(302, 278);
  g.rotate(-0.22);
  g.fillStyle = terra;
  g.beginPath();
  g.arc(0, 0, 32, Math.PI, 0);
  g.closePath();
  g.fill();
  line(g, 0, -34, 0, 24, creamPaper, 2.2);
  g.restore();

  // Slanted silver-cream rain streaks
  const rainRng = random(311);
  for (let i = 0; i < 36; i++) {
    const rx = 240 + rainRng() * 320,
      ry = 170 + rainRng() * 140;
    line(g, rx, ry, rx - 7, ry + 18, "rgba(245,236,215,0.42)", 1.1);
  }
  g.restore();

  // Flanking slanted raindrop motifs
  for (const x of [164, 636]) {
    for (let i = 0; i < 4; i++) {
      const rx = x - 24 + i * 16;
      line(g, rx + 6, 234 + (i % 2) * 10, rx - 6, 266 + (i % 2) * 10, sage, 2);
    }
  }

  label(g, "Libreria d'angolo", 400, 398, "italic 43px Georgia", ink);
  tracked(
    g,
    "C O N S E R V E    D I    P I O G G I A",
    400,
    431,
    1,
    "bold 11px Georgia",
    ink,
  );
  applyWear(g, 800, 480, 0.9, 0.09);
  return c;
}

// Power-of-two 2048x256 wrapper band: half the VRAM of 4096x210, linear UV aspect, crisp print.
export function wrapper(centers, spans) {
  const [c, g] = sheet(2048, 256);
  const w = c.width,
    h = c.height;
  g.fillStyle = red;
  g.fillRect(0, 0, w, h);
  for (const y of [16, 26, 226, 236]) {
    g.fillStyle = cream;
    g.fillRect(0, y, w, 3.5);
  }
  // Linear vertical mapping on the tin perimeter has ~3.41x horizontal-to-vertical world stretch
  // per texture pixel; scaling X by 0.293 restores true 1:1 world proportions.
  const pxAspect = 0.293;
  for (let i = 0; i < 4; i++) {
    const cx = centers[i] * w,
      sw = (spans[i] * w) / pxAspect;
    g.save();
    g.translate(cx, 0);
    g.scale(pxAspect, 1);
    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * sw * 0.365, 130);
        g.scale(side === 1 ? -1 : 1, 1);
        fish(g, 0, 0, 1.55, cream, red, -0.09);
        g.restore();
      }
      tracked(
        g,
        "C O N S E R V E    D I    M A R E",
        0,
        52,
        3.2,
        "bold 20px Georgia",
        cream,
      );
      g.save();
      g.scale(0.84, 1);
      label(g, "MARE MIO", 0, 171, "bold 138px Georgia", cream);
      g.restore();
      tracked(
        g,
        "C O S T A    I N    M I N I A T U R A",
        0,
        214,
        2.6,
        "bold 16px Georgia",
        cream,
      );
    } else {
      g.fillStyle = cream;
      g.fillRect(-sw * 0.37, 34, sw * 0.74, 184);
      g.strokeStyle = navy;
      g.lineWidth = 4;
      g.strokeRect(-sw * 0.345, 45, sw * 0.69, 162);
      g.save();
      g.scale(0.82, 1);
      label(g, "Piccolo Porto", 0, 132, "italic bold 82px Georgia", navy);
      g.restore();
      tracked(g, "M A R E   M I O", 0, 180, 3.2, "bold 22px Georgia", red);
    }
    g.restore();
  }
  applyWear(g, w, h, 0.82, 0.08);
  return c;
}

// Theme-aware brand mark: preserves gill, scale lines, and coral wave strokes in dark mode.
export function mark(canvas, mode = 0) {
  const g = canvas.getContext("2d");
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.scale(canvas.width / 160, canvas.height / 80);
  g.translate(12, 0);
  const ink = mode === 2 ? "#f0e4c9" : mode === 1 ? "#523d39" : navy;
  const light = mode === 2 ? "#1e3742" : "#faf3dd";
  const accent = mode === 2 ? "#f2ac88" : mode === 1 ? "#aa4635" : red;
  fish(g, 86, 39, 0.82, ink, light, -0.16);
  line(g, 3, 62, 40, 57, accent, 3);
  line(g, 14, 69, 47, 63, accent, 2);
  g.restore();
}

export function skyBadge(canvas, mode) {
  const g = canvas.getContext("2d");
  const w = canvas.width,
    h = canvas.height;
  g.save();
  g.scale(w / 80, h / 80);
  g.beginPath();
  g.arc(40, 40, 38, 0, 2 * Math.PI);
  g.clip();
  const palette = [
    ["#f2d9a0", "#db7746", "#3d827c"],
    ["#e7a583", "#b94b3b", "#986956"],
    ["#26444f", "#edd6a1", "#42757b"],
  ][mode];
  g.fillStyle = palette[0];
  g.fillRect(0, 0, 80, 80);
  oval(g, 50, mode === 1 ? 44 : 28, 12, 12, palette[1]);
  if (mode === 2) oval(g, 55, 24, 10, 10, palette[0]);
  polygon(
    g,
    [
      [0, 51],
      [14, 43],
      [24, 46],
      [31, 51],
      [40, 53],
      [80, 50],
      [80, 80],
      [0, 80],
    ],
    palette[2],
  );
  for (let i = 0; i < 5; i++)
    line(g, 9 + i * 7, 56 + i * 3, 35 + i * 6, 56 + i * 3, "#f2dfb6", 1.6);
  if (mode === 2) {
    for (const [x, y] of [
      [16, 26],
      [34, 18],
      [66, 39],
    ])
      oval(g, x, y, 1, 1, "#fff0c5");
  } else gull(g, 22, 31, 6, navy);
  g.restore();
}
