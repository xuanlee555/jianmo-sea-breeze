import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { makeModel } from "./model.js";
import {
  mark,
  skyBadge,
  fish,
  random,
  outerPrint,
  snowCover,
  summerNightCover,
  rainBookshopCover,
} from "./print.js";

const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));

const CN_FONT =
  '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';

const paths = {
  back: '<path d="M15 6l-6 6 6 6"/>',
  heart:
    '<path d="M12 20.2S4.2 15 4.2 9.4A4.4 4.4 0 0 1 12 6.6a4.4 4.4 0 0 1 7.8 2.8c0 5.6-7.8 10.8-7.8 10.8z"/>',
  post: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M14 8v8m2-8h3v3h-3zM5.5 14l2-2 3 2m-5 2h5"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5"/>',
  sound:
    '<path d="M3 9h4l5-4v14l-5-4H3zm13-1c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
  lid: '<path d="M3 13.5l9-3 9 3-9 3zM3 14v3l9 3 9-3v-3M4 9l7-6 9 2-6 6z"/>',
  orbit:
    '<path d="M3 12c0-3 4-5 9-5 4.8 0 9 2 9 5s-4.2 5-9 5c-2 0-3.5-.2-4.9-.7m-3.8-6-.6 3.2 3.3.7"/><circle cx="12" cy="12" r="1"/>',
  waves:
    '<path d="M1 8q4 4 8 0t8 0t8 0t8 0t8 0t8 0M1 14q4 4 8 0t8 0t8 0t8 0t8 0t8 0"/>',
  zoom: '<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5M7 10h6m-3-3v6"/>',
  play: '<polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.8" fill="currentColor" stroke="none"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
};

function icon(el, name) {
  if (!el) return;
  el.innerHTML =
    '<svg viewBox="' +
    (name === "waves" ? "0 0 52 22" : "0 0 24 24") +
    '" aria-hidden="true">' +
    paths[name] +
    "</svg>";
}

$$("[data-icon]").forEach((el) => icon(el, el.dataset.icon));
const brandCanvas = $("#brand-mark");
mark(brandCanvas, 0);
const modeButtons = $$("[data-mode]");
modeButtons.forEach((b, i) => skyBadge(b.querySelector("canvas"), i));

const grain = document.createElement("canvas");
grain.width = grain.height = 128;
const gg = grain.getContext("2d"),
  px = gg.createImageData(128, 128),
  rng = random(455);
for (let i = 0; i < px.data.length; i += 4) {
  const a = rng() > 0.53 ? 232 : 25;
  px.data.set([a, a, a, 255], i);
}
gg.putImageData(px, 0, 0);
document.documentElement.style.setProperty(
  "--grain",
  "url(" + grain.toDataURL() + ")",
);

// ==================== COLLECTION CATALOG ====================
const CATALOG = [
  {
    id: "mare-mio",
    no: "NO. 01",
    title: "海风罐头",
    latin: "Mare Mio",
    status: "playable",
    desc: "红白灯塔、木栈桥与摇晃的小帆船",
    renderCover: outerPrint,
  },
  {
    id: "neve-bianca",
    no: "NO. 02",
    title: "初雪罐头",
    latin: "Neve Bianca",
    status: "upcoming",
    desc: "雪夜红色小电车、松林木屋与温泉白雾",
    note: "把冬夜第一场轻雪封进蓝白马口铁盒。掀开盒盖，听见踩雪声与远处电车叮当。",
    contents: "覆雪松林 · 红漆雪地电车 · 亮灯木屋与温泉水汽 · 飘雪粒子与风铃声",
    renderCover: snowCover,
  },
  {
    id: "notte-estate",
    no: "NO. 03",
    title: "夏夜罐头",
    latin: "Notte d'Estate",
    status: "upcoming",
    desc: "河畔红灯笼、夏夜花火与漫天萤火",
    note: "收存一个不急着结束的盛夏夜晚。点亮纸灯笼，看微缩烟花在盒盖夜空里轻轻绽开。",
    contents: "河岸木桥与红灯笼 · 点触绽放的微缩花火 · 漂浮萤火虫 · 夏夜虫鸣与溪水声",
    renderCover: summerNightCover,
  },
  {
    id: "pioggia",
    no: "NO. 04",
    title: "书店雨天罐头",
    latin: "Pioggia",
    status: "upcoming",
    desc: "拐角暖灯书店、湿润石板街与盒盖雨声",
    note: "专门留给下雨天的安静铁盒。里面有一扇亮着暖光的旧书店橱窗，和一把刚收拢的红伞。",
    contents: "拱形暖灯旧书店 · 反光湿润石板路 · 落雨涟漪 · 轻敲铁盒的雨滴声",
    renderCover: rainBookshopCover,
  },
];

// Local collector state (opened tins & wished upcoming tins)
const STORE_KEY = "fengwu_shop_state_v1";
function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    return {
      opened: new Set(Array.isArray(raw.opened) ? raw.opened : []),
      wished: new Set(Array.isArray(raw.wished) ? raw.wished : []),
    };
  } catch {
    return { opened: new Set(), wished: new Set() };
  }
}
const store = loadStore();
function saveStore() {
  try {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({
        opened: [...store.opened],
        wished: [...store.wished],
      }),
    );
  } catch {}
}

const coverCache = new Map();
function getCoverCanvas(item) {
  if (!coverCache.has(item.id)) {
    coverCache.set(item.id, item.renderCover());
  }
  return coverCache.get(item.id);
}

const scenes = [
  {
    name: "晴昼",
    time: "14:20",
    en: "High Sun",
    paper: "#f0e9d7",
    ink: "#163e44",
    accent: "#b64732",
    sky: "#fff6e5",
    ground: "#b9c8be",
    sun: "#fff1d4",
    rim: "#ffdfae",
    sunPower: 2.1,
    hemi: 1.0,
    rimPower: 0.62,
    env: 0.4,
    verse: "海风吹过红白灯塔，\n一艘小帆船在铁盒里等潮来。",
  },
  {
    name: "落日",
    time: "18:40",
    en: "Golden Hour",
    paper: "#edd3be",
    ink: "#543632",
    accent: "#b2422e",
    sky: "#ffd4a8",
    ground: "#6d6488",
    sun: "#ff9b58",
    rim: "#ff8c59",
    sunPower: 2.65,
    hemi: 0.68,
    rimPower: 1.08,
    env: 0.3,
    verse: "最后一束橘色的光，\n落在还没收起的帆上。",
  },
  {
    name: "入夜",
    time: "21:10",
    en: "After Dusk",
    paper: "#213943",
    ink: "#f0e4c9",
    accent: "#f2ac88",
    sky: "#7ea8d6",
    ground: "#2d3c52",
    sun: "#a8c7f5",
    rim: "#6e9bc4",
    sunPower: 0.56,
    hemi: 0.38,
    rimPower: 0.32,
    env: 0.14,
    verse: "码头的小窗亮了，\n灯塔把光送向更远的海面。",
  },
];

const colors = scenes.map((s) => ({
  sky: new T.Color(s.sky),
  ground: new T.Color(s.ground),
  sun: new T.Color(s.sun),
  rim: new T.Color(s.rim),
}));

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let currentView = "shelf",
  mode = 0,
  isOpen = true,
  noticeTimer,
  studioCtrl = null,
  wakeRenderer = () => {},
  stopReel = () => {};

function notify(msg) {
  $("#notice").textContent = msg;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 2600);
}

function setMode(i, fromUser = true) {
  if (fromUser) stopReel();
  mode = i;
  document.body.dataset.phase = i;
  $("#verse").textContent = scenes[i].verse;
  if (currentView === "detail") mark(brandCanvas, i);
  modeButtons.forEach((b, n) =>
    b.setAttribute("aria-pressed", String(i === n)),
  );
  wakeRenderer();
}
modeButtons.forEach((b, i) => (b.onclick = () => setMode(i, true)));

// Synthesizes a warm Mediterranean coastal music-box & felt-piano soundscape blended
// with stereo ocean surf. Both pass through a tin-lid lowpass filter so closing the box
// muffles the music & waves inside the metal tin, and opening releases them crisply.
function makeSoundscape() {
  const ctx = new AudioContext(),
    len = ctx.sampleRate * 8,
    buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < len; i++) {
      const v = rng() * 2 - 1;
      low = (low + 0.032 * v) / 1.032;
      data[i] = 3.5 * low + 0.12 * v;
    }
    const tail = Math.floor(ctx.sampleRate * 0.18);
    for (let i = 0; i < tail; i++) {
      const t = i / tail;
      data[len - tail + i] = data[len - tail + i] * (1 - t) + data[i] * t;
    }
  }

  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);

  // Shared tin-lid acoustic filter (muffled when shut, luminous when opened)
  const lidFilter = ctx.createBiquadFilter();
  lidFilter.type = "lowpass";
  lidFilter.frequency.value = 460;
  lidFilter.Q.value = 0.65;
  lidFilter.connect(out);

  // Layer 1: Gentle stereo ocean surf
  const surfSource = ctx.createBufferSource(),
    surfTone = ctx.createBiquadFilter(),
    swell = ctx.createOscillator(),
    swellDepth = ctx.createGain(),
    surfGain = ctx.createGain();
  surfSource.buffer = buf;
  surfSource.loop = true;
  surfSource.loopStart = 0.18;
  surfTone.type = "lowpass";
  surfTone.frequency.value = 1280;
  swell.frequency.value = 0.12;
  swellDepth.gain.value = 0.08;
  surfGain.gain.value = 0.19;
  surfSource.connect(surfTone).connect(surfGain).connect(lidFilter);
  swell.connect(swellDepth).connect(surfGain.gain);
  surfSource.start();
  swell.start();

  // Layer 2: Soft stereo air-delay bus for coastal music-box & felt-piano
  const musicBus = ctx.createGain();
  musicBus.gain.value = 0.92;
  musicBus.connect(lidFilter);

  const delayL = ctx.createDelay(1.0),
    delayR = ctx.createDelay(1.0),
    fbL = ctx.createGain(),
    fbR = ctx.createGain(),
    echoLP = ctx.createBiquadFilter(),
    wet = ctx.createGain();
  delayL.delayTime.value = 0.34;
  delayR.delayTime.value = 0.49;
  fbL.gain.value = 0.28;
  fbR.gain.value = 0.25;
  echoLP.type = "lowpass";
  echoLP.frequency.value = 2100;
  wet.gain.value = 0.34;

  const merger = ctx.createChannelMerger(2);
  musicBus.connect(echoLP);
  echoLP.connect(delayL);
  echoLP.connect(delayR);
  delayL.connect(fbL).connect(delayR);
  delayR.connect(fbR).connect(delayL);
  delayL.connect(merger, 0, 0);
  delayR.connect(merger, 0, 1);
  merger.connect(wet).connect(lidFilter);

  const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function playPadChord(notes, at, dur, vol) {
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator(),
        lp = ctx.createBiquadFilter(),
        g = ctx.createGain();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(midiToHz(notes[i]), at);
      osc.detune.setValueAtTime((i - 1.5) * 3.5, at);
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(920, at);
      const peak = vol * (i === 0 ? 1.15 : 0.72);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(peak, at + 0.55);
      g.gain.exponentialRampToValueAtTime(peak * 0.55, at + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.9);
      osc.connect(lp).connect(g).connect(musicBus);
      osc.start(at);
      osc.stop(at + dur + 1.0);
    }
  }

  function playMusicBoxNote(midi, at, vol = 0.085, dur = 1.9) {
    const f = midiToHz(midi);
    const osc = ctx.createOscillator(),
      overtone = ctx.createOscillator(),
      g = ctx.createGain(),
      og = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, at);
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(f * 2, at);

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.014);
    g.gain.exponentialRampToValueAtTime(vol * 0.28, at + 0.38);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    og.gain.setValueAtTime(0.0001, at);
    og.gain.linearRampToValueAtTime(vol * 0.16, at + 0.008);
    og.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);

    osc.connect(g).connect(musicBus);
    overtone.connect(og).connect(musicBus);
    osc.start(at);
    overtone.start(at);
    osc.stop(at + dur + 0.06);
    overtone.stop(at + 0.36);
  }

  // Lush 4-bar Mediterranean coastal waltz progression (Fmaj7 -> Em7 -> Dm9 -> Cmaj9)
  const chords = [
    [53, 60, 64, 69],
    [52, 59, 62, 67],
    [50, 57, 60, 64],
    [48, 55, 59, 62],
  ];
  const melodyA = [
    76, 0, 72, 74, 76, 0, 79, 0,
    74, 0, 71, 0, 74, 76, 71, 0,
    72, 0, 69, 71, 72, 0, 76, 0,
    74, 0, 72, 0, 67, 0, 0, 0,
  ];
  const melodyB = [
    76, 0, 79, 81, 79, 0, 76, 0,
    74, 0, 76, 74, 71, 0, 67, 0,
    69, 0, 72, 74, 76, 0, 74, 0,
    72, 0, 71, 0, 72, 0, 0, 0,
  ];

  let stepIdx = 0,
    phraseIdx = 0,
    nextNoteTime = 0,
    schedTimer = null;

  function scheduleTick() {
    if (!on || ctx.state !== "running") return;
    const stepDur = mode === 2 ? 0.47 : 0.43;
    while (nextNoteTime < ctx.currentTime + 0.25) {
      const bar = Math.floor(stepIdx / 8);
      const inBar = stepIdx % 8;
      const soft = mode === 2 ? 0.8 : 1.0;

      if (inBar === 0) {
        playPadChord(chords[bar], nextNoteTime, stepDur * 8, 0.038 * soft);
      }
      const line = phraseIdx % 2 === 0 ? melodyA : melodyB;
      const note = line[stepIdx];
      if (note) {
        // Gentle velocity contour & subtle rubato feel
        const accent = inBar === 0 ? 1.08 : inBar === 4 ? 0.96 : 0.86;
        playMusicBoxNote(note, nextNoteTime, 0.072 * accent * soft, 2.05);
      }

      nextNoteTime += stepDur;
      stepIdx++;
      if (stepIdx >= 32) {
        stepIdx = 0;
        phraseIdx++;
      }
    }
  }

  function startMusic() {
    if (schedTimer) return;
    nextNoteTime = ctx.currentTime + 0.08;
    scheduleTick();
    schedTimer = setInterval(scheduleTick, 140);
  }

  function stopMusic() {
    if (schedTimer) {
      clearInterval(schedTimer);
      schedTimer = null;
    }
  }

  function setLidResponse(openVal, phaseVal = 0) {
    const maxHz = phaseVal > 1.3 ? 3100 : 5200;
    const cutoff = 420 + openVal * (maxHz - 420);
    lidFilter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.09);
  }

  function chime(freq, dur = 0.55, vol = 0.065) {
    if (!on) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(),
      g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  return { ctx, out, startMusic, stopMusic, setLidResponse, chime };
}

let audio,
  on = false;

function syncSoundButton() {
  const b = $("#sound");
  b.setAttribute("aria-pressed", String(on));
  b.setAttribute("aria-label", on ? "关闭海风音乐" : "开启海风音乐");
  icon(b.querySelector("i"), on ? "sound" : "mute");
}

function setAudioOn(nextOn, fadeSec = 0.22) {
  if (!audio) {
    on = false;
    syncSoundButton();
    return;
  }
  on = nextOn;
  audio.out.gain.setTargetAtTime(on ? 0.52 : 0, audio.ctx.currentTime, fadeSec);
  if (on) audio.startMusic();
  else audio.stopMusic();
  syncSoundButton();
}

// Synchronously unlock & smoothly fade in coastal music + surf when entering detail preview
function unlockAudioContext() {
  try {
    audio ??= makeSoundscape();
    return audio.ctx.resume();
  } catch {
    return null;
  }
}

function startAudioForPreview(startMuffled = false) {
  try {
    const p = unlockAudioContext();
    if (!audio) return;
    if (startMuffled) audio.setLidResponse(0, mode);
    if (audio.ctx.state === "running") {
      setAudioOn(true, 0.35);
    } else if (p && typeof p.then === "function") {
      p.then(() => {
        if (
          (currentView === "detail" || isViewTransitioning) &&
          audio.ctx.state === "running"
        ) {
          setAudioOn(true, 0.35);
        }
      }).catch(() => {});
    }
  } catch {}
}

$("#sound").onclick = async () => {
  try {
    audio ??= makeSoundscape();
    await audio.ctx.resume();
    setAudioOn(!on, 0.18);
  } catch {
    notify("当前浏览器未能播放海风音乐");
  }
};

// ==================== LAZY 3D STUDIO ====================
function studio() {
  const stage = $("#stage"),
    renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  stage.append(renderer.domElement);

  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 55);

  const room = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer),
    env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  room.dispose();
  pmrem.dispose();

  const hemi = new T.HemisphereLight(0xffffff, 0xc3c6b3, 1.0),
    sun = new T.DirectionalLight(0xffe6ba, 2.1),
    rim = new T.DirectionalLight(0xffddaa, 0.62);
  scene.add(hemi, sun, rim);

  sun.castShadow = true;
  const isCompact = window.innerWidth < 640;
  sun.shadow.mapSize.set(isCompact ? 1024 : 1536, isCompact ? 1024 : 1536);
  Object.assign(sun.shadow.camera, {
    left: -3.65,
    right: 3.65,
    top: 3.65,
    bottom: -3.65,
    near: 0.8,
    far: 19,
  });
  sun.shadow.normalBias = 0.011;
  sun.shadow.bias = -0.0003;
  rim.position.set(2.4, 3.8, -4.8);

  const floorMaterial = new T.ShadowMaterial({
    opacity: 0.09,
    depthWrite: false,
  });
  floorMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader = "varying vec2 floorXZ;\n" + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\n floorXZ=(modelMatrix*vec4(position,1.)).xz;",
    );
    shader.fragmentShader = "varying vec2 floorXZ;\n" + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <tonemapping_fragment>",
      "float edgeD = length((floorXZ - vec2(0.18, 0.08)) / vec2(3.45, 2.35));\n" +
        "gl_FragColor.a *= 1.0 - smoothstep(0.62, 1.05, edgeD);\n" +
        "#include <tonemapping_fragment>",
    );
  };
  const catcher = new T.Mesh(new T.PlaneGeometry(36, 36), floorMaterial);
  catcher.receiveShadow = true;
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = 0.009;
  scene.add(catcher);

  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 256;
  const sg = shadow.getContext("2d");
  sg.save();
  if ("filter" in sg) {
    sg.filter = "blur(18px)";
    sg.fillStyle = "rgba(18,30,28,0.44)";
    sg.beginPath();
    sg.roundRect(40, 52, 176, 152, 26);
    sg.fill();
    sg.filter = "blur(7px)";
    sg.fillStyle = "rgba(18,30,28,0.28)";
    sg.beginPath();
    sg.roundRect(46, 58, 164, 140, 22);
    sg.fill();
  } else {
    for (let i = 0; i < 16; i++) {
      const pad = 28 + i * 2.1;
      sg.fillStyle = "rgba(18,30,28,0.036)";
      sg.beginPath();
      sg.roundRect(pad, pad + 8, 256 - pad * 2, 240 - pad * 2, 24);
      sg.fill();
    }
  }
  sg.restore();
  const contactMap = new T.CanvasTexture(shadow);
  contactMap.colorSpace = T.SRGBColorSpace;
  const ambientShadow = new T.Mesh(
    new T.PlaneGeometry(6.4, 4.35),
    new T.MeshBasicMaterial({
      map: contactMap,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  ambientShadow.rotation.x = -Math.PI / 2;
  ambientShadow.position.set(0.12, 0.014, 0.06);
  scene.add(ambientShadow);

  const model = makeModel(scene);
  const startYaw = 0.39,
    startPitch = 0.405;
  let closeup = false,
    zoom = 0,
    paused = false;
  let yaw = startYaw,
    pitch = startPitch,
    targetYaw = yaw,
    targetPitch = pitch,
    phase = mode,
    openness = 1,
    simTime = 0.7,
    last = 0,
    w = 1,
    h = 1,
    frameCount = 0;

  let prevCamKey = "";
  let prevAudioOpen = -1;

  const keyPositions = [
    [-4.3, 8.1, 5.1],
    [-6.9, 3.0, 2.3],
    [-2.4, 6.4, 2.9],
  ].map((v) => new T.Vector3(...v));

  function lightScene() {
    const i = Math.min(1, Math.floor(phase)),
      j = i + 1,
      k = phase - i;
    const mix = (key) => T.MathUtils.lerp(scenes[i][key], scenes[j][key], k);
    sun.color.copy(colors[i].sun).lerp(colors[j].sun, k);
    hemi.color.copy(colors[i].sky).lerp(colors[j].sky, k);
    hemi.groundColor.copy(colors[i].ground).lerp(colors[j].ground, k);
    rim.color.copy(colors[i].rim).lerp(colors[j].rim, k);
    sun.intensity = mix("sunPower");
    hemi.intensity = mix("hemi");
    rim.intensity = mix("rimPower");
    scene.environmentIntensity = mix("env");
    sun.position.copy(keyPositions[i]).lerp(keyPositions[j], k);
    ambientShadow.position.x = -sun.position.x * 0.032;
    ambientShadow.position.z = -sun.position.z * 0.025 + 0.04;
    ambientShadow.material.opacity = 0.92 - 0.34 * Math.max(0, phase - 1);
  }

  const target = new T.Vector3(),
    offset = new T.Vector3();

  function projectBounds(points, cy, sy, cp, sp) {
    let xmin = Infinity,
      xmax = -Infinity,
      ymin = Infinity,
      ymax = -Infinity;
    for (const [x, y, z] of points) {
      const u = cy * x - sy * z,
        v = cp * y - sp * (sy * x + cy * z);
      if (u < xmin) xmin = u;
      if (u > xmax) xmax = u;
      if (v < ymin) ymin = v;
      if (v > ymax) ymax = v;
    }
    return { xmin, xmax, ymin, ymax };
  }

  function frameCamera(aw, ah, exporting = false) {
    const aspect = aw / ah,
      cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);

    const angle = openness * 1.785,
      farY = 0.827 + 3.085 * Math.sin(angle),
      farZ = -1.525 + 3.085 * Math.cos(angle);

    const widePts = [];
    for (const x of [-2.55, 2.55]) {
      for (const [y, z] of [
        [0, 1.62],
        [0, -1.58],
        [0.83, 1.58],
        [0.83, -1.58],
        [farY, farZ],
      ]) {
        widePts.push([x, y, z]);
      }
    }
    const wb = projectBounds(widePts, cy, sy, cp, sp);
    const closedPad = (1 - openness) * 0.14;
    const wideSpan = Math.max(
      ((wb.xmax - wb.xmin) * ((exporting ? 1.11 : 1.13) + closedPad)) / aspect,
      (wb.ymax - wb.ymin) * (exporting ? 1.12 : 1.17),
      4.38,
    );

    const focusPts = [
      [-1.98, 0.88, 0.95],
      [1.62, 0.88, 0.98],
      [-1.2, 3.45, -0.47],
      [-1.55, 3.25, -0.47],
      [0.45, 2.05, -0.65],
      [-0.25, 0.72, 1.18],
    ];
    const fb = projectBounds(focusPts, cy, sy, cp, sp);
    const closeSpan = Math.max(
      ((fb.xmax - fb.xmin) * 1.12) / aspect,
      (fb.ymax - fb.ymin) * 1.16,
      3.15,
    );

    const focus = exporting ? Number(closeup) : zoom;
    const span = T.MathUtils.lerp(wideSpan, closeSpan, focus);
    camera.left = (-span * aspect) / 2;
    camera.right = (span * aspect) / 2;
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.updateProjectionMatrix();

    const u = T.MathUtils.lerp(
      (wb.xmin + wb.xmax) / 2,
      (fb.xmin + fb.xmax) / 2,
      focus,
    );
    const v = T.MathUtils.lerp(
      (wb.ymin + wb.ymax) / 2,
      (fb.ymin + fb.ymax) / 2 - 0.05,
      focus,
    );
    target.set(cy * u - sy * sp * v, cp * v, -sy * u - cy * sp * v);
    offset.set(sy * cp, sp, cy * cp).multiplyScalar(12);
    camera.position.copy(target).add(offset);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function worldPxScale(bufH) {
    return bufH / Math.max(0.01, camera.top - camera.bottom);
  }

  let dirty = true;
  wakeRenderer = () => {
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
  };

  function resize() {
    if (paused) return;
    const box = stage.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) return;
    w = box.width;
    h = box.height;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio || 1, w < 640 ? 1.85 : 2),
    );
    renderer.setSize(w, h, false);
    prevCamKey = "";
    frameCamera(w, h);
    dirty = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  function setDetail(value, fromUser = true) {
    if (fromUser) stopReel();
    closeup = value;
    $("#detail").setAttribute("aria-pressed", String(value));
    $("#detail span").textContent = value ? "看全景" : "近看港口";
    wakeRenderer();
  }
  $("#detail").onclick = () => setDetail(!closeup, true);

  function setLidState(openValue, fromUser = true) {
    if (fromUser) stopReel();
    isOpen = openValue;
    if (!isOpen) setDetail(false, false);
    $("#detail").disabled = !isOpen;
    $("#lid").setAttribute("aria-pressed", String(isOpen));
    $("#lid span").textContent = isOpen ? "合上铁盒" : "开罐看海";
    wakeRenderer();
  }
  $("#lid").onclick = () => setLidState(!isOpen, true);

  function reset() {
    stopReel();
    targetYaw = startYaw;
    targetPitch = startPitch;
    setDetail(false, false);
    wakeRenderer();
  }
  $("#home-view").onclick = reset;
  stage.ondblclick = reset;

  // Choreographed 16.5s Xiaohongshu showcase reel
  const reelBtn = $("#reel");
  const reelState = {
    active: false,
    t: 0,
    fired: new Set(),
  };

  const reelCamKeys = [
    [0.0, 0.44, 0.43],
    [1.1, 0.41, 0.42],
    [3.8, 0.12, 0.37],
    [6.6, 0.56, 0.34],
    [9.4, 0.44, 0.36],
    [12.4, 0.28, 0.39],
    [14.6, 0.46, 0.37],
    [16.5, startYaw, startPitch],
  ];

  function sampleReelCam(t) {
    for (let i = 0; i < reelCamKeys.length - 1; i++) {
      const a = reelCamKeys[i],
        b = reelCamKeys[i + 1];
      if (t <= b[0]) {
        const u = T.MathUtils.smoothstep(t, a[0], b[0]);
        return [
          T.MathUtils.lerp(a[1], b[1], u),
          T.MathUtils.lerp(a[2], b[2], u),
        ];
      }
    }
    return [startYaw, startPitch];
  }

  function updateReelButton() {
    reelBtn.setAttribute("aria-pressed", String(reelState.active));
    reelBtn.querySelector("span").textContent = reelState.active
      ? "停止演示"
      : "录屏演示";
    icon(reelBtn.querySelector("i"), reelState.active ? "stop" : "play");
  }

  stopReel = () => {
    if (!reelState.active) return;
    reelState.active = false;
    updateReelButton();
  };

  function startReel() {
    if (reelState.active) {
      stopReel();
      return;
    }
    reelState.active = true;
    reelState.t = 0;
    reelState.fired.clear();
    setMode(0, false);
    phase = 0;
    setLidState(false, false);
    openness = 0;
    zoom = 0;
    yaw = targetYaw = reelCamKeys[0][1];
    pitch = targetPitch = reelCamKeys[0][2];
    updateReelButton();
    wakeRenderer();
  }
  reelBtn.onclick = startReel;

  function stepReel(dt) {
    if (!reelState.active) return;
    reelState.t += dt;
    const rt = reelState.t;
    const once = (key, at, fn) => {
      if (rt >= at && !reelState.fired.has(key)) {
        reelState.fired.add(key);
        fn();
      }
    };
    once("open", 0.95, () => setLidState(true, false));
    once("boat", 3.9, () => {
      model.trigger("boat");
      if (audio) audio.chime(392.0, 0.35, 0.045);
    });
    once("cottage", 5.2, () => model.trigger("cottage"));
    once("sunset", 5.8, () => setMode(1, false));
    once("night", 8.9, () => setMode(2, false));
    once("closeup", 10.3, () => setDetail(true, false));
    once("beacon", 11.4, () => {
      model.trigger("lighthouse");
      if (audio) audio.chime(523.25, 0.55, 0.055);
    });
    once("wide", 14.3, () => setDetail(false, false));

    const [ry, rp] = sampleReelCam(rt);
    targetYaw = ry;
    targetPitch = rp;
    wakeRenderer();

    if (rt >= 16.6) {
      stopReel();
    }
  }

  const raycaster = new T.Raycaster(),
    ndc = new T.Vector2();

  function findHit(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(
      model.getInteractiveObjects(isOpen),
      true,
    );
    for (const h of hits) {
      let obj = h.object;
      while (obj) {
        if (obj.userData?.hit) return { kind: obj.userData.hit, point: h.point };
        obj = obj.parent;
      }
    }
    return null;
  }

  let drag = null;
  stage.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    stopReel();
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      moved: 0,
      yaw: targetYaw,
      pitch: targetPitch,
    };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("dragging");
  });

  stage.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    targetYaw = T.MathUtils.clamp(drag.yaw - dx * 0.006, -1.2, 1.2);
    targetPitch = T.MathUtils.clamp(drag.pitch + dy * 0.003, 0.23, 0.86);
    wakeRenderer();
  });

  stage.addEventListener("pointerup", (e) => {
    if (drag?.id === e.pointerId) {
      const isTap = drag.moved < 6 && performance.now() - drag.t < 320;
      if (isTap) {
        const hit = findHit(e.clientX, e.clientY);
        if (hit) {
          if (hit.kind === "lid" && !isOpen) {
            setLidState(true, true);
          } else {
            const msg = model.trigger(hit.kind, hit.point);
            if (msg) notify(msg);
            if (audio) {
              if (hit.kind === "lighthouse") audio.chime(523.25, 0.55, 0.07);
              else if (hit.kind === "boat") audio.chime(392.0, 0.35, 0.05);
              else if (hit.kind === "cottage") audio.chime(440.0, 0.38, 0.045);
              else if (hit.kind === "gull") audio.chime(784.0, 0.28, 0.04);
            }
            wakeRenderer();
          }
        }
      }
    }
    drag = null;
    stage.classList.remove("dragging");
  });

  stage.addEventListener("pointercancel", () => {
    drag = null;
    stage.classList.remove("dragging");
  });

  stage.addEventListener(
    "wheel",
    (e) => {
      if (!isOpen || Math.abs(e.deltaY) < 8) return;
      e.preventDefault();
      if (e.deltaY < 0 && !closeup) setDetail(true, true);
      else if (e.deltaY > 0 && closeup) setDetail(false, true);
    },
    { passive: false },
  );

  stage.onkeydown = (e) => {
    const map = {
      ArrowLeft: [0.14, 0],
      ArrowRight: [-0.14, 0],
      ArrowUp: [0, 0.07],
      ArrowDown: [0, -0.07],
    };
    if (e.key === "Home") {
      reset();
      e.preventDefault();
    } else if (map[e.key]) {
      stopReel();
      e.preventDefault();
      targetYaw = T.MathUtils.clamp(targetYaw + map[e.key][0], -1.2, 1.2);
      targetPitch = T.MathUtils.clamp(targetPitch + map[e.key][1], 0.23, 0.86);
      wakeRenderer();
    }
  };

  function animate(now) {
    if (paused) return;
    const dt = Math.min(0.08, (now - (last || now)) / 1000);
    last = now;
    if (document.hidden) return;

    stepReel(dt);

    const targetOpen = isOpen ? 1 : 0;
    const targetZoom = Number(closeup);
    const transitioning =
      reelState.active ||
      Math.abs(zoom - targetZoom) > 0.0008 ||
      Math.abs(phase - mode) > 0.0008 ||
      Math.abs(openness - targetOpen) > 0.0008 ||
      Math.abs(yaw - targetYaw) > 0.0006 ||
      Math.abs(pitch - targetPitch) > 0.0006;

    const completelyClosedIdle = !isOpen && openness < 0.001 && !transitioning;
    const reducedIdle = reduced.matches && !transitioning && !model.hasActiveFx();
    if (!dirty && (completelyClosedIdle || reducedIdle)) return;

    if (!reduced.matches && !completelyClosedIdle) simTime += dt;
    const ease = reduced.matches
      ? 1
      : 1 - Math.exp(-dt * (reelState.active ? 5.2 : 7.3));
    const snap = (v, t, eps = 0.001) => (Math.abs(v - t) < eps ? t : v);
    zoom = snap(T.MathUtils.lerp(zoom, targetZoom, ease), targetZoom);
    phase = snap(
      T.MathUtils.lerp(
        phase,
        mode,
        reduced.matches ? 1 : 1 - Math.exp(-dt * (reelState.active ? 2.6 : 7.3)),
      ),
      mode,
    );
    openness = snap(
      T.MathUtils.lerp(
        openness,
        targetOpen,
        reduced.matches ? 1 : 1 - Math.exp(-dt * (reelState.active ? 3.5 : 5.2)),
      ),
      targetOpen,
    );
    yaw = snap(T.MathUtils.lerp(yaw, targetYaw, ease), targetYaw, 0.0005);
    pitch = snap(T.MathUtils.lerp(pitch, targetPitch, ease), targetPitch, 0.0005);

    if (audio && (Math.abs(openness - prevAudioOpen) > 0.004 || Math.abs(phase - mode) > 0.01)) {
      prevAudioOpen = openness;
      audio.setLidResponse(openness, phase);
    }

    const camKey = `${w}|${h}|${yaw.toFixed(4)}|${pitch.toFixed(4)}|${zoom.toFixed(4)}|${openness.toFixed(4)}`;
    if (camKey !== prevCamKey) {
      prevCamKey = camKey;
      frameCamera(w, h);
    }

    lightScene();
    const pxScale = worldPxScale(renderer.domElement.height);
    model.update(simTime, dt, openness, phase, camera, pxScale);

    frameCount++;
    if (
      dirty ||
      Math.abs(openness - targetOpen) > 0.002 ||
      Math.abs(phase - mode) > 0.002 ||
      (openness > 0.1 && frameCount % 4 === 0)
    ) {
      renderer.shadowMap.needsUpdate = true;
    }

    renderer.render(scene, camera);
    dirty = false;
  }

  model.update(simTime, 0, 1, phase, camera, worldPxScale(renderer.domElement.height));
  lightScene();
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  renderer.setAnimationLoop(animate);

  window.addEventListener("pagehide", () => {
    ro.disconnect();
    renderer.setAnimationLoop(null);
    model.dispose();
    catcher.geometry.dispose();
    floorMaterial.dispose();
    ambientShadow.geometry.dispose();
    ambientShadow.material.dispose();
    contactMap.dispose();
    env.dispose();
    renderer.dispose();
  });

  function snapshot() {
    const tmp = document.createElement("canvas");
    tmp.width = 1080;
    tmp.height = 940;
    const ratio = renderer.getPixelRatio();
    const previousPhase = phase,
      previousOpen = openness;
    try {
      phase = mode;
      openness = Number(isOpen);
      renderer.setPixelRatio(2);
      renderer.setSize(tmp.width, tmp.height, false);
      frameCamera(tmp.width, tmp.height, true);
      lightScene();
      model.update(
        simTime,
        0,
        openness,
        phase,
        camera,
        worldPxScale(renderer.domElement.height),
      );
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      const tg = tmp.getContext("2d");
      tg.imageSmoothingEnabled = true;
      tg.imageSmoothingQuality = "high";
      tg.drawImage(renderer.domElement, 0, 0, tmp.width, tmp.height);
    } finally {
      phase = previousPhase;
      openness = previousOpen;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      prevCamKey = "";
      frameCamera(w, h);
      lightScene();
      model.update(
        simTime,
        0,
        openness,
        phase,
        camera,
        worldPxScale(renderer.domElement.height),
      );
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    }
    return tmp;
  }

  return {
    snapshot,
    resize,
    startReel,
    stopReel,
    prepareClosed() {
      stopReel();
      setLidState(false, false);
      openness = 0;
      zoom = 0;
      yaw = targetYaw = startYaw;
      pitch = targetPitch = startPitch;
      prevCamKey = "";
      frameCamera(w, h);
      lightScene();
      model.update(
        simTime,
        0,
        0,
        phase,
        camera,
        worldPxScale(renderer.domElement.height),
      );
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    },
    popOpen() {
      setLidState(true, false);
    },
    setPaused(nextPaused) {
      if (paused === nextPaused) return;
      paused = nextPaused;
      if (paused) {
        stopReel();
        renderer.setAnimationLoop(null);
      } else {
        last = 0;
        resize();
        wakeRenderer();
        renderer.setAnimationLoop(animate);
      }
    },
  };
}

// ==================== SHELF RENDERING & NAVIGATION ====================
const shelfView = $("#shelf-view");
const detailView = $("#detail-view");
const cabinet = $("#cabinet");
const filterButtons = $$("[data-filter]");
const upDialog = $("#upcoming-dialog");
let activeFilter = "all",
  activeUpcoming = null;

function renderCabinet() {
  cabinet.innerHTML = "";
  const playableTotal = CATALOG.filter((i) => i.status === "playable").length;
  $("#shelf-count").textContent = `已收录 ${playableTotal} / ${CATALOG.length}`;

  let cardIdx = 0;
  for (const item of CATALOG) {
    if (activeFilter !== "all" && item.status !== activeFilter) continue;
    const isPlayable = item.status === "playable";
    const isOpened = store.opened.has(item.id);
    const isWished = store.wished.has(item.id);

    const card = document.createElement("button");
    card.type = "button";
    card.className = "tin-card";
    card.style.setProperty("--i", String(cardIdx++));
    card.dataset.id = item.id;
    card.dataset.status = item.status;
    card.setAttribute("role", "listitem");

    const badgeMarkup = isPlayable
      ? `${isOpened ? '<span class="tin-badge seal">已开封</span>' : ""}<span class="tin-badge live">可开罐</span>`
      : `${isWished ? '<span class="tin-badge seal">已想看</span>' : ""}<span class="tin-badge">筹备中</span>`;

    card.innerHTML = `
      <div class="tin-head">
        <span class="tin-no">${item.no}</span>
        <div class="tin-badges">${badgeMarkup}</div>
      </div>
      <div class="tin-stage">
        <div class="tin-shell">
          <canvas width="960" height="576" aria-hidden="true"></canvas>
        </div>
      </div>
      <div class="tin-foot">
        <div>
          <div class="tin-title-row">
            <h3>${item.title}</h3>
            <span class="tin-latin" lang="it">${item.latin}</span>
          </div>
          <p class="tin-desc">${item.desc}</p>
        </div>
        <span class="tin-action">${isPlayable ? '开罐把玩<b aria-hidden="true">↗</b>' : "查看预告"}</span>
      </div>
    `;

    const canvas = card.querySelector("canvas");
    const src = getCoverCanvas(item);
    canvas.getContext("2d").drawImage(src, 0, 0, canvas.width, canvas.height);

    card.onclick = () => {
      const shellEl = card.querySelector(".tin-shell");
      if (isPlayable) openDetail(item.id, true, false, shellEl);
      else openUpcomingModal(item, shellEl);
    };
    cabinet.append(card);
  }
}

filterButtons.forEach((btn) => {
  btn.onclick = () => {
    stopShelfTour();
    activeFilter = btn.dataset.filter;
    filterButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b === btn)),
    );
    renderCabinet();
  };
});

function updateWishButton() {
  if (!activeUpcoming) return;
  const wished = store.wished.has(activeUpcoming.id);
  const btn = $("#up-wish");
  btn.setAttribute("aria-pressed", String(wished));
  btn.querySelector("span").textContent = wished ? "已记入心愿单" : "想看这罐";
}

function closeDialogSmooth(dlg, onDone) {
  if (!dlg.open) {
    onDone?.();
    return;
  }
  if (reduced.matches) {
    dlg.close();
    onDone?.();
    return;
  }
  dlg.classList.add("closing");
  setTimeout(() => {
    dlg.classList.remove("closing");
    if (dlg.open) dlg.close();
    onDone?.();
  }, 190);
}

// Create a floating shared-element tin clone positioned at srcRect for smooth FLIP flight
function createTinFlight(item, srcRect) {
  const wrap = document.createElement("div");
  wrap.className = "tin-flight";
  wrap.style.left = srcRect.left + "px";
  wrap.style.top = srcRect.top + "px";
  wrap.style.width = srcRect.width + "px";
  wrap.style.height = srcRect.height + "px";
  wrap.innerHTML =
    '<div class="tin-shell"><canvas width="960" height="576"></canvas></div>';
  const c = wrap.querySelector("canvas");
  const src = getCoverCanvas(item);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  document.body.append(wrap);
  return wrap;
}

function openUpcomingModal(item, sourceShell = null) {
  stopShelfTour();
  activeUpcoming = item;
  $("#up-heading").textContent = `${item.no} · 藏品预告`;
  $("#up-kicker").textContent = `${item.no} · 封存制作中`;
  $("#up-title").textContent = item.title;
  $("#up-latin").textContent = item.latin;
  $("#up-note").textContent = item.note;
  $("#up-contents").textContent = item.contents;
  const c = $("#up-canvas");
  const src = getCoverCanvas(item);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  updateWishButton();

  const srcRect =
    !reduced.matches && sourceShell
      ? sourceShell.getBoundingClientRect()
      : null;

  upDialog.showModal();

  // Subtle FLIP glide of the tin shell from shelf card right into the preview modal
  if (srcRect && srcRect.width > 20) {
    const targetShell = upDialog.querySelector(".tin-shell-lg");
    const dstRect = targetShell.getBoundingClientRect();
    const dx = srcRect.left + srcRect.width / 2 - (dstRect.left + dstRect.width / 2);
    const dy = srcRect.top + srcRect.height / 2 - (dstRect.top + dstRect.height / 2);
    const sx = srcRect.width / Math.max(1, dstRect.width);
    const sy = srcRect.height / Math.max(1, dstRect.height);
    targetShell.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy}) rotate(-2deg)`,
        },
        { transform: "translate(0, 0) scale(1, 1) rotate(0deg)" },
      ],
      { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }
}

$("#up-wish").onclick = () => {
  if (!activeUpcoming) return;
  if (store.wished.has(activeUpcoming.id)) {
    store.wished.delete(activeUpcoming.id);
    notify(`已取消「${activeUpcoming.title}」心愿标记`);
  } else {
    store.wished.add(activeUpcoming.id);
    notify(`已将「${activeUpcoming.title}」记入心愿单`);
  }
  saveStore();
  updateWishButton();
  renderCabinet();
};

$("#up-jump").onclick = () => {
  unlockAudioContext();
  closeDialogSmooth(upDialog, () => {
    const featuredShell = cabinet.querySelector(
      '.tin-card[data-id="mare-mio"] .tin-shell',
    );
    openDetail("mare-mio", true, false, featuredShell);
  });
};

$("#up-close").onclick = () => closeDialogSmooth(upDialog);
upDialog.onclick = (e) => {
  if (e.target === upDialog) {
    const r = upDialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeDialogSmooth(upDialog);
  }
};

const shelfReelBtn = $("#shelf-reel");
const shelfTourTimers = [];
let shelfTourActive = false;
let isViewTransitioning = false;

function stopShelfTour() {
  if (!shelfTourActive && shelfTourTimers.length === 0) return;
  shelfTourActive = false;
  while (shelfTourTimers.length) clearTimeout(shelfTourTimers.pop());
  $$(".tin-card.tour-focus").forEach((el) => el.classList.remove("tour-focus"));
  if (shelfReelBtn) {
    shelfReelBtn.setAttribute("aria-pressed", "false");
    shelfReelBtn.querySelector("span").textContent = "录屏演示";
    icon(shelfReelBtn.querySelector("i"), "play");
  }
}

function startShelfTour() {
  if (shelfTourActive) {
    stopShelfTour();
    return;
  }
  if (isViewTransitioning) return;
  // Pre-unlock AudioContext synchronously inside user click so music starts automatically upon entering No.01!
  unlockAudioContext();
  if (activeFilter !== "all") {
    activeFilter = "all";
    filterButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.filter === "all")),
    );
    renderCabinet();
  }
  if (upDialog.open) upDialog.close();
  shelfTourActive = true;
  shelfReelBtn.setAttribute("aria-pressed", "true");
  shelfReelBtn.querySelector("span").textContent = "停止演示";
  icon(shelfReelBtn.querySelector("i"), "stop");

  const focusCard = (id) => {
    $$(".tin-card.tour-focus").forEach((el) => el.classList.remove("tour-focus"));
    const el = cabinet.querySelector(`.tin-card[data-id="${id}"]`);
    if (el) el.classList.add("tour-focus");
  };

  focusCard("neve-bianca");
  shelfTourTimers.push(
    setTimeout(() => focusCard("notte-estate"), 520),
    setTimeout(() => focusCard("pioggia"), 1020),
    setTimeout(() => focusCard("mare-mio"), 1520),
    setTimeout(() => {
      const shellEl = cabinet.querySelector(
        '.tin-card[data-id="mare-mio"] .tin-shell',
      );
      stopShelfTour();
      openDetail("mare-mio", true, true, shellEl);
    }, 2350),
  );
}

shelfReelBtn.onclick = startShelfTour;

function initOrResumeStudio(prepareClosed) {
  if (!studioCtrl) {
    try {
      studioCtrl = studio();
    } catch (err) {
      console.error(err);
      $("#stage").innerHTML =
        '<p class="stage-error">当前浏览器无法显示三维铁盒。请开启硬件加速，或用支持 WebGL 2 的浏览器打开。</p>';
      $("#save").disabled = true;
      $("#lid").disabled = true;
      $("#reel").disabled = true;
      return false;
    }
  } else {
    studioCtrl.setPaused(false);
    studioCtrl.resize();
  }
  if (prepareClosed) studioCtrl.prepareClosed();
  return true;
}

function openDetail(
  id = "mare-mio",
  pushHash = true,
  autoReel = false,
  sourceShell = null,
) {
  if (id !== "mare-mio" || isViewTransitioning) return;
  stopShelfTour();

  const item = CATALOG.find((c) => c.id === id);
  const srcEl =
    sourceShell ||
    (currentView === "shelf"
      ? cabinet.querySelector(`.tin-card[data-id="${id}"] .tin-shell`)
      : null);
  const srcRect =
    !reduced.matches && currentView === "shelf" && srcEl
      ? srcEl.getBoundingClientRect()
      : null;

  const willFlight = Boolean(srcRect && srcRect.width >= 20);
  const willAnimateClosed = willFlight || autoReel;
  isViewTransitioning = willFlight;
  startAudioForPreview(willAnimateClosed);

  const commitDetail = (withFlight) => {
    currentView = "detail";
    document.body.dataset.view = "detail";
    document.body.dataset.phase = autoReel ? 0 : mode;
    shelfView.classList.remove("view-leaving", "shelf-stagger");
    shelfView.hidden = true;
    detailView.hidden = false;
    document.title = "海风罐头 · 风物商店";
    mark(brandCanvas, autoReel ? 0 : mode);
    if (pushHash && location.hash !== "#mare-mio") {
      history.pushState(null, "", "#mare-mio");
    }
    if (!store.opened.has(id)) {
      store.opened.add(id);
      saveStore();
    }
    window.scrollTo({ top: 0, behavior: "instant" });

    if (withFlight) {
      detailView.classList.add("detail-stagger", "detail-stage-fade");
      detailView.classList.remove("detail-stage-ready");
    }
    return initOrResumeStudio(withFlight || autoReel);
  };

  // Instant path (direct #mare-mio hash boot or prefers-reduced-motion)
  if (!srcRect || srcRect.width < 20) {
    const ok = commitDetail(false);
    if (ok && autoReel && studioCtrl) studioCtrl.startReel();
    return;
  }

  // Smooth shared-element FLIP flight: shelf fades away while the vintage tin glides
  // to the exact 3D stage center BEFORE crossfading cleanly into the closed WebGL tin
  // (zero double-tin ghosting), then springs the lid open!
  isViewTransitioning = true;
  const flight = createTinFlight(item, srcRect);
  srcEl.style.visibility = "hidden";
  shelfView.classList.add("view-leaving");

  const liftAnim = flight.animate(
    [
      {
        transform:
          "perspective(1100px) translate3d(0,0,0) scale(1) rotateX(0deg) rotateY(0deg)",
      },
      {
        transform:
          "perspective(1100px) translate3d(0,-8px,0) scale(1.04) rotateX(5deg) rotateY(-3deg)",
      },
    ],
    { duration: 170, easing: "ease-out", fill: "forwards" },
  );

  setTimeout(() => {
    srcEl.style.visibility = "";
    const ok = commitDetail(true);

    // Measure exact 3D closed-tin center footprint inside #stage
    const stRect = $("#stage").getBoundingClientRect();
    const isNarrow = window.innerWidth <= 750;
    const dstW = Math.min(stRect.width * (isNarrow ? 0.84 : 0.63), 640);
    const dstCX = stRect.left + stRect.width * (isNarrow ? 0.5 : 0.515);
    const dstCY = stRect.top + stRect.height * (isNarrow ? 0.5 : 0.495);
    const srcCX = srcRect.left + srcRect.width / 2;
    const srcCY = srcRect.top + srcRect.height / 2;
    const tx = dstCX - srcCX;
    const ty = dstCY - srcCY;
    const sc = dstW / srcRect.width;

    liftAnim.cancel();
    const glide = flight.animate(
      [
        {
          transform:
            "perspective(1100px) translate3d(0,-8px,0) scale(1.04) rotateX(5deg) rotateY(-3deg)",
          opacity: 1,
          filter: "blur(0px)",
        },
        {
          transform: `perspective(1100px) translate3d(${tx}px, ${ty}px, 0) scale(${sc}) rotateX(18deg) rotateY(-10deg) rotateZ(-2deg)`,
          opacity: 1,
          filter: "blur(0px)",
          offset: 0.62,
        },
        {
          transform: `perspective(1100px) translate3d(${tx}px, ${ty}px, 0) scale(${sc * 1.03}) rotateX(22deg) rotateY(-12deg) rotateZ(-2deg)`,
          opacity: 0,
          filter: "blur(3px)",
        },
      ],
      { duration: 540, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
    );

    // Reveal the real 3D closed tin ONLY after the flying tin has arrived centered over #stage!
    setTimeout(() => {
      detailView.classList.remove("detail-stage-fade");
      detailView.classList.add("detail-stage-ready");
    }, 330);

    glide.onfinish = () => {
      flight.remove();
      detailView.classList.remove("detail-stagger", "detail-stage-ready");
      isViewTransitioning = false;
      if (ok && studioCtrl) {
        if (autoReel) studioCtrl.startReel();
        else studioCtrl.popOpen();
      }
    };
  }, 170);
}

function showShelf(pushHash = true) {
  if (isViewTransitioning) return;
  stopShelfTour();

  const finishToShelf = () => {
    currentView = "shelf";
    document.body.classList.remove("clean-capture");
    document.body.dataset.view = "shelf";
    detailView.classList.remove("view-leaving", "detail-stagger", "detail-stage-fade", "detail-stage-ready");
    detailView.hidden = true;
    shelfView.hidden = false;
    document.title = "风物商店 · 罐头藏品陈列柜";
    mark(brandCanvas, 0);
    if (studioCtrl) studioCtrl.setPaused(true);
    if (audio && on) setAudioOn(false);
    if (pushHash && location.hash && location.hash !== "#shelf") {
      history.pushState(null, "", "#shelf");
    }
    renderCabinet();
    window.scrollTo({ top: 0, behavior: "instant" });
    if (!reduced.matches) {
      shelfView.classList.add("shelf-stagger");
      setTimeout(() => shelfView.classList.remove("shelf-stagger"), 600);
    }
    isViewTransitioning = false;
  };

  if (reduced.matches || currentView === "shelf") {
    finishToShelf();
    return;
  }

  isViewTransitioning = true;
  if (studioCtrl) studioCtrl.stopReel();
  detailView.classList.add("view-leaving");
  setTimeout(finishToShelf, 230);
}

$("#back-shelf").onclick = () => showShelf(true);
$("#brand-home").onclick = () => {
  if (currentView !== "shelf") showShelf(true);
};
$("#enter-featured").onclick = () => {
  const shellEl = cabinet.querySelector(
    '.tin-card[data-id="mare-mio"] .tin-shell',
  );
  openDetail("mare-mio", true, false, shellEl);
};

window.addEventListener("hashchange", () => {
  if (location.hash === "#mare-mio") openDetail("mare-mio", false);
  else if (currentView !== "shelf") showShelf(false);
});

// Global creator shortcuts: P = showcase reel on both shelf & detail, H = clean full-bleed capture
window.addEventListener("keydown", (e) => {
  if (
    dialog.open ||
    upDialog.open ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    /INPUT|TEXTAREA/.test(document.activeElement?.tagName || "")
  )
    return;
  const k = e.key.toLowerCase();
  if (k === "p") {
    e.preventDefault();
    if (currentView === "shelf") startShelfTour();
    else if (studioCtrl) studioCtrl.startReel();
  } else if (k === "h" && currentView === "detail" && studioCtrl) {
    e.preventDefault();
    const clean = document.body.classList.toggle("clean-capture");
    if (!clean) notify("已恢复界面按钮");
    requestAnimationFrame(() => studioCtrl.resize());
  } else if (e.key === "Escape") {
    if (currentView === "shelf") {
      stopShelfTour();
    } else if (document.body.classList.contains("clean-capture")) {
      document.body.classList.remove("clean-capture");
      requestAnimationFrame(() => studioCtrl?.resize());
    } else {
      stopReel();
    }
  }
});

// ==================== POSTCARD COMPOSER ====================
function wrapPostcardLines(g, text, maxWidth) {
  const cleaned = text.replace(/\r/g, "").trim();
  if (!cleaned) return [];
  const rawLines = cleaned.split("\n").map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const para of rawLines) {
    let cur = "";
    for (const ch of para) {
      if (g.measureText(cur + ch).width > maxWidth && cur) {
        out.push(cur);
        cur = ch;
        if (out.length === 2) return out;
      } else {
        cur += ch;
      }
    }
    if (cur && out.length < 2) out.push(cur);
    if (out.length === 2) break;
  }
  return out;
}

function drawPostmark(g, x, y, dateText, color) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.22);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.globalAlpha = 0.56;

  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 44, 0, Math.PI * 2);
  g.stroke();

  g.lineWidth = 1;
  g.beginPath();
  g.arc(0, 0, 38, 0, Math.PI * 2);
  g.stroke();

  g.beginPath();
  g.moveTo(-34, -12);
  g.lineTo(34, -12);
  g.moveTo(-34, 12);
  g.lineTo(34, 12);
  g.stroke();

  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = 'bold 8.5px "Courier New",monospace';
  g.fillText("SEASIDE POST", 0, -23);
  g.font = 'bold 8px "Courier New",monospace';
  g.fillText("MARE MIO", 0, 24);
  g.font = 'bold 11.5px "Courier New",monospace';
  g.fillText((dateText || "").slice(0, 12), 0, 0.5);

  g.lineWidth = 1.2;
  for (const dy of [-9, 0, 9]) {
    g.beginPath();
    g.moveTo(-50, dy);
    g.quadraticCurveTo(-60, dy - 4, -70, dy);
    g.quadraticCurveTo(-80, dy + 4, -90, dy);
    g.stroke();
  }
  g.restore();
}

function todayStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

function postcard(snapshot, opts = {}) {
  const item = scenes[mode],
    c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1440;
  const g = c.getContext("2d");
  g.fillStyle = item.paper;
  g.fillRect(0, 0, c.width, c.height);
  const grad = g.createRadialGradient(530, 650, 0, 530, 650, 750);
  grad.addColorStop(
    0,
    mode === 2 ? "#35515e" : mode === 1 ? "#fae5ce" : "#fff6e3",
  );
  grad.addColorStop(1, item.paper);
  g.fillStyle = grad;
  g.fillRect(0, 0, 1080, 1440);
  g.save();
  g.globalAlpha = 0.041;
  g.fillStyle = g.createPattern(grain, "repeat");
  g.fillRect(0, 0, 1080, 1440);
  g.restore();
  g.strokeStyle = item.ink;
  g.lineWidth = 1.3;
  g.strokeRect(28, 28, 1024, 1384);
  g.beginPath();
  g.moveTo(62, 135);
  g.lineTo(1018, 135);
  g.moveTo(62, 1226);
  g.lineTo(1018, 1226);
  g.stroke();
  fish(g, 143, 83, 0.76, item.ink, item.paper, -0.12);
  g.fillStyle = item.ink;
  g.textAlign = "left";
  g.font = `bold 26px ${CN_FONT}`;
  g.fillText("风物商店", 208, 87);
  g.font = '16px "Courier New",monospace';
  g.textAlign = "right";
  g.fillText("SEASIDE SUPPLY  /  POSTCARD", 1016, 90);
  g.textAlign = "left";
  g.font = `900 101px ${CN_FONT}`;
  g.fillText("海风罐头", 62, 278);
  g.fillStyle = item.accent;
  g.font = "italic 57px Baskerville,Georgia,serif";
  g.textAlign = "right";
  g.fillText("Mare Mio", 1014, 271);
  g.drawImage(snapshot, 0, 293);

  const rawMsg =
    opts.verse !== undefined ? opts.verse : item.verse.replace("\n", "");
  const sign = (opts.sign || "").trim();
  const stampDate = (opts.date || "").trim();

  g.textAlign = "left";
  g.fillStyle = item.accent;
  g.font = 'bold 21px "Courier New",monospace';
  g.fillText(item.time + "   /   " + item.en.toUpperCase(), 67, 1272);

  g.fillStyle = item.ink;
  const maxTextW = stampDate ? 670 : 790;
  g.font = `30px ${CN_FONT}`;
  const lines = wrapPostcardLines(g, rawMsg, maxTextW);
  if (lines.length === 1 && !sign) {
    g.fillText(lines[0], 67, 1344);
  } else if (lines.length === 1) {
    g.fillText(lines[0], 67, 1324);
  } else if (lines.length >= 2) {
    g.font = `27px ${CN_FONT}`;
    const wrapped2 = wrapPostcardLines(g, rawMsg, maxTextW);
    g.fillText(wrapped2[0] || "", 67, 1316);
    g.fillText(wrapped2[1] || "", 67, 1354);
  }

  if (sign) {
    g.save();
    g.globalAlpha = 0.78;
    g.fillStyle = item.accent;
    g.font = `italic 20px ${CN_FONT}`;
    g.fillText("— " + sign, 67, lines.length >= 2 ? 1392 : 1368);
    g.restore();
  }

  const badge = document.createElement("canvas");
  badge.width = badge.height = 100;
  skyBadge(badge, mode);
  g.drawImage(badge, 916, 1266, 92, 92);

  if (stampDate) {
    drawPostmark(g, 856, 1318, stampDate, item.accent);
  }

  return c;
}

const dialog = $("#postcard");
const verseInput = $("#card-verse");
const signInput = $("#card-sign");
const dateInput = $("#card-date");
dateInput.value = todayStamp();

let currentURL,
  cachedSnapshot = null,
  customVerseDirty = false,
  recomposeTimer;

function renderPostcardPreview() {
  if (!cachedSnapshot) return;
  const exportName = scenes[mode].name;
  const c = postcard(cachedSnapshot, {
    verse: verseInput.value,
    sign: signInput.value,
    date: dateInput.value,
  });
  c.toBlob((blob) => {
    if (!blob) return;
    if (currentURL) URL.revokeObjectURL(currentURL);
    currentURL = URL.createObjectURL(blob);
    $("#print").src = currentURL;
    $("#download").href = currentURL;
    $("#download").download = "海风罐头_" + exportName + ".png";
  }, "image/png");
}

function scheduleRecompose() {
  clearTimeout(recomposeTimer);
  recomposeTimer = setTimeout(renderPostcardPreview, 130);
}

verseInput.addEventListener("input", () => {
  customVerseDirty = true;
  scheduleRecompose();
});
signInput.addEventListener("input", scheduleRecompose);
dateInput.addEventListener("input", scheduleRecompose);

const cardPresets = {
  default: () => {
    customVerseDirty = false;
    verseInput.value = scenes[mode].verse;
  },
  gift: () => {
    customVerseDirty = true;
    verseInput.value = "把这罐不会过期的海风，\n连同今晚的星光一起寄给你。";
  },
  summer: () => {
    customVerseDirty = true;
    verseInput.value = "愿你的每个盛夏，\n都能听见海浪拍岸的声音。";
  },
};

$$("[data-preset]").forEach((btn) => {
  btn.onclick = () => {
    cardPresets[btn.dataset.preset]?.();
    renderPostcardPreview();
  };
});

$("#close").onclick = () => closeDialogSmooth(dialog);
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeDialogSmooth(dialog);
  }
};

$("#save").onclick = async () => {
  if (!studioCtrl) return;
  const b = $("#save");
  stopReel();
  b.disabled = true;
  try {
    cachedSnapshot = studioCtrl.snapshot();
    if (!customVerseDirty) verseInput.value = scenes[mode].verse;
    const exportName = scenes[mode].name;
    const c = postcard(cachedSnapshot, {
      verse: verseInput.value,
      sign: signInput.value,
      date: dateInput.value,
    });
    const blob = await new Promise((resolve, reject) =>
      c.toBlob((v) => (v ? resolve(v) : reject(Error("PNG"))), "image/png"),
    );
    if (currentURL) URL.revokeObjectURL(currentURL);
    currentURL = URL.createObjectURL(blob);
    $("#print").src = currentURL;
    $("#download").href = currentURL;
    $("#download").download = "海风罐头_" + exportName + ".png";
    dialog.showModal();
  } catch {
    notify("明信片生成失败，请再试一次");
  } finally {
    b.disabled = false;
  }
};

// Boot: honor direct #mare-mio hash, otherwise start on the Collection Shelf with zero WebGL overhead
renderCabinet();
if (location.hash === "#mare-mio") {
  openDetail("mare-mio", false);
}
