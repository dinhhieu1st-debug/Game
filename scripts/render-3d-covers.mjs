// Offline Three.js 0.180.0 PBR 3D Studio Renderer for remaining 17 game covers.
// Renders real 3D WebGL scenes at 960x600 via Playwright Chromium, then Python Pillow converts to 960x600 & 480x300 WebP.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const OUT_RAW = path.join(ROOT, 'artifacts', 'v2.1.2', 'artwork', 'raw-3d');
fs.mkdirSync(OUT_RAW, { recursive: true });

const GAMES_3D = [
  'xiangqi', 'caro', 'domino', 'sam',
  'loantrieu', 'daochinh', 'giandiep',
  'bia', 'fleet',
  'noitu', 'hoathanh', 'oantuti', 'nhayday', 'lathinh', 'taixiu'
];

const HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:960px;height:600px;overflow:hidden;background:#0B1017}
canvas{display:block;width:960px;height:600px}
</style></head><body>
<script type="module">
import * as THREE from '/node_modules/three/build/three.module.js';

const W = 960, H = 600;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

function makeTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function woodTex(base = '#5b3921', grain = '#3d2414') {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      ctx.strokeStyle = grain;
      ctx.globalAlpha = 0.08 + Math.random() * 0.16;
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath();
      const y = Math.random() * h;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + (Math.random() - 0.5) * 14, w * 0.7, y + (Math.random() - 0.5) * 14, w, y);
      ctx.stroke();
    }
  });
}

function feltTex(base = '#134e3a', dark = '#0b3225') {
  return makeTex(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w/2, h/2, 40, w/2, h/2, w*0.7);
    g.addColorStop(0, base); g.addColorStop(1, dark);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random()*w, Math.random()*h, 2, 2);
    }
  });
}

function loadImgTex(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 360;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 256, 360);
      ctx.drawImage(img, 0, 0, 256, 360);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      resolve(t);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function setupStudio(bgHex, fogHex, rimHex, keyHex = 0xfff4e0) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.FogExp2(fogHex, 0.055);
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 100);
  camera.position.set(0, 4.6, 6.8);
  camera.lookAt(0, 0.25, 0);

  const amb = new THREE.AmbientLight(0x8aa4c8, 0.48);
  scene.add(amb);

  const key = new THREE.DirectionalLight(keyHex, 2.3);
  key.position.set(4.5, 8.5, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1; key.shadow.camera.far = 24;
  key.shadow.camera.left = -7; key.shadow.camera.right = 7;
  key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new THREE.SpotLight(rimHex, 18, 22, Math.PI / 4, 0.6);
  rim.position.set(-5.5, 4.5, -4.5);
  scene.add(rim);

  const fill = new THREE.PointLight(0x60a5fa, 2.2, 16);
  fill.position.set(5, 2.2, -3);
  scene.add(fill);

  return { scene, camera };
}

function addTable(scene, mat) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), mat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  return floor;
}

function roundedBox(w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

async function buildScene(id) {
  if (id === 'xiangqi') {
    const { scene, camera } = setupStudio(0x140d09, 0x140d09, 0xf59e0b, 0xffeed2);
    camera.position.set(0.4, 3.8, 5.6); camera.lookAt(0, 0.2, 0);
    const boardTex = makeTex(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#a97442'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 140; i++) {
        ctx.strokeStyle = 'rgba(65,36,16,0.14)'; ctx.lineWidth = 2;
        ctx.beginPath(); const y = Math.random()*h; ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke();
      }
      ctx.strokeStyle = '#3d2211'; ctx.lineWidth = 4;
      const pad = 70, step = (w - pad*2) / 8;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath(); ctx.moveTo(pad + i*step, pad); ctx.lineTo(pad + i*step, h - pad); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pad, pad + i*step); ctx.lineTo(w - pad, pad + i*step); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(pad + 3*step, pad); ctx.lineTo(pad + 5*step, pad + 2*step); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad + 5*step, pad); ctx.lineTo(pad + 3*step, pad + 2*step); ctx.stroke();
    });
    const board = roundedBox(7.2, 0.32, 7.2, new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 }));
    board.position.y = 0.16; scene.add(board);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.85 }));

    const piece = (ch, color, x, z, scale = 1, rotY = 0) => {
      const topTex = makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#e7c593'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = color; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(128, 128, 108, 0, Math.PI*2); ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(128, 128, 94, 0, Math.PI*2); ctx.stroke();
        ctx.fillStyle = color; ctx.font = 'bold 132px serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ch, 128, 136);
      });
      const sideMat = new THREE.MeshStandardMaterial({ map: woodTex('#b7834e', '#7e5229'), roughness: 0.42 });
      const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.35 });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.56*scale, 0.6*scale, 0.28*scale, 48), [sideMat, topMat, sideMat]);
      m.position.set(x, 0.32 + 0.14*scale, z); m.rotation.y = rotY;
      m.castShadow = true; m.receiveShadow = true;
      scene.add(m);
    };
    piece('帥', '#b91c1c', -0.65, 0.75, 1.18, 0.15);
    piece('將', '#111827', 0.85, -0.35, 1.12, -0.2);
    piece('車', '#b91c1c', -1.85, -0.5, 0.95);
    piece('馬', '#b91c1c', 0.2, 1.75, 0.95);
    piece('炮', '#111827', 1.95, 0.85, 0.95);
    piece('卒', '#111827', -1.2, -1.6, 0.9);
    return { scene, camera };
  }

  if (id === 'caro') {
    const { scene, camera } = setupStudio(0x0c131d, 0x0c131d, 0x38bdf8, 0xf8fafc);
    camera.position.set(0.2, 4.4, 5.2); camera.lookAt(0, 0.1, 0);
    const gridTex = makeTex(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#182434'; ctx.fillRect(0, 0, w, h);
      const step = w / 10;
      for (let i = 0; i <= 10; i++) {
        ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(i*step, 0); ctx.lineTo(i*step, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i*step); ctx.lineTo(w, i*step); ctx.stroke();
      }
    });
    const board = roundedBox(7.2, 0.25, 7.2, new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.35, metalness: 0.15 }));
    board.position.y = 0.125; scene.add(board);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x090f17, roughness: 0.9 }));

    const xMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.1, clearcoat: 0.9 });
    const oMat = new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.18, metalness: 0.1, clearcoat: 0.9 });
    const putX = (gx, gz) => {
      const g = new THREE.Group();
      const b1 = roundedBox(0.62, 0.18, 0.16, xMat); b1.rotation.y = Math.PI/4;
      const b2 = roundedBox(0.62, 0.18, 0.16, xMat); b2.rotation.y = -Math.PI/4;
      g.add(b1, b2);
      g.position.set(gx*0.72, 0.34, gz*0.72);
      scene.add(g);
    };
    const putO = (gx, gz) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 24, 48), oMat);
      t.rotation.x = Math.PI/2;
      t.position.set(gx*0.72, 0.34, gz*0.72);
      t.castShadow = true; scene.add(t);
    };
    putX(-2, -1); putX(-1, 0); putX(0, 1); putX(1, 2); putX(-1, -1);
    putO(0, -1); putO(1, 0); putO(-2, 1); putO(2, -1); putO(0, 0); putO(-1, 2);
    return { scene, camera };
  }

  if (id === 'domino') {
    const { scene, camera } = setupStudio(0x091a1c, 0x091a1c, 0x34d399, 0xfff7e6);
    camera.position.set(0.3, 3.6, 5.4); camera.lookAt(0, 0.2, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ map: feltTex('#114740', '#072220'), roughness: 0.85 }));

    const pipPos = {
      1: [[0,0]], 2: [[-1,-1],[1,1]], 3: [[-1,-1],[0,0],[1,1]],
      4: [[-1,-1],[1,-1],[-1,1],[1,1]], 5: [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
      6: [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]
    };
    const domino = (a, b, x, z, rotY = 0, stand = false) => {
      const tex = makeTex(256, 512, (ctx, w, h) => {
        ctx.fillStyle = '#f5f0e1'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#d6ccb2'; ctx.lineWidth = 10; ctx.strokeRect(6, 6, w-12, h-12);
        ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(28, h/2); ctx.lineTo(w-28, h/2); ctx.stroke();
        ctx.fillStyle = '#d4af37'; ctx.beginPath(); ctx.arc(w/2, h/2, 13, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#18181b';
        for (const [half, n] of [[0, a], [1, b]]) {
          for (const [px, py] of (pipPos[n] || [])) {
            ctx.beginPath();
            ctx.arc(w/2 + px*54, (half ? h*0.75 : h*0.25) + py*54, 17, 0, Math.PI*2);
            ctx.fill();
          }
        }
      });
      const ivory = new THREE.MeshPhysicalMaterial({ color: 0xf4efe0, roughness: 0.18, clearcoat: 0.8 });
      const top = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.2, clearcoat: 0.8 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 1.9), [ivory, ivory, top, ivory, ivory, ivory]);
      m.castShadow = true; m.receiveShadow = true;
      if (stand) {
        m.rotation.x = Math.PI / 2 - 0.18;
        m.rotation.z = rotY;
        m.position.set(x, 0.92, z);
      } else {
        m.rotation.y = rotY;
        m.position.set(x, 0.12, z);
      }
      scene.add(m);
    };
    domino(6, 6, -0.3, 0.2, 0.25, false);
    domino(6, 4, 1.15, 0.65, 1.35, false);
    domino(5, 3, -1.75, 0.45, -0.95, false);
    domino(4, 2, 0.15, -1.15, 0.2, true);
    domino(6, 5, -1.1, -1.35, -0.35, true);
    return { scene, camera };
  }

  if (id === 'sam') {
    const { scene, camera } = setupStudio(0x0a1c17, 0x0a1c17, 0x34d399, 0xfff8eb);
    camera.position.set(0, 4.4, 4.8); camera.lookAt(0, 0.1, 0.15);
    addTable(scene, new THREE.MeshStandardMaterial({ map: feltTex('#14533c', '#08271c'), roughness: 0.88 }));
    const cards = ['sA', 'hK', 'cQ', 'dJ', 's10'];
    for (let i = 0; i < cards.length; i++) {
      const tex = await loadImgTex('/assets/cards/' + cards[i] + '.svg');
      const white = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
      const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28 });
      const card = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.035, 2.02), [white, white, face, white, white, white]);
      const t = i - 2;
      card.position.set(t * 0.72, 0.05 + i * 0.045, Math.abs(t) * 0.14);
      card.rotation.y = -t * 0.16;
      card.rotation.x = -0.06;
      card.castShadow = true; card.receiveShadow = true;
      scene.add(card);
    }
    return { scene, camera };
  }

  if (id === 'bia') {
    const { scene, camera } = setupStudio(0x091a16, 0x091a16, 0x34d399, 0xffffff);
    camera.position.set(0.2, 2.5, 5.4); camera.lookAt(0, 0.35, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ map: feltTex('#126247', '#083225'), roughness: 0.82 }));
    const ball = (color, num, x, z, stripe = false) => {
      const tex = makeTex(512, 256, (ctx, w, h) => {
        ctx.fillStyle = stripe ? '#f8fafc' : color; ctx.fillRect(0, 0, w, h);
        if (stripe) { ctx.fillStyle = color; ctx.fillRect(0, h*0.24, w, h*0.52); }
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w*0.5, h*0.5, 34, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 40px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(num), w*0.5, h*0.52);
      });
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 48, 48),
        new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05 })
      );
      m.position.set(x, 0.46, z); m.rotation.y = -Math.PI/2;
      m.castShadow = true; m.receiveShadow = true;
      scene.add(m);
    };
    ball('#111827', 8, 0.0, 0.55, false);
    ball('#dc2626', 3, -1.05, -0.35, false);
    ball('#eab308', 1, 1.1, -0.45, false);
    ball('#2563eb', 10, -0.55, -1.3, true);
    ball('#16a34a', 6, 0.7, -1.45, false);
    ball('#f97316', 13, 1.85, 0.35, true);
    // Cue ball & maple cue stick
    const cueBall = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 48), new THREE.MeshPhysicalMaterial({ color: 0xfaf7ef, roughness: 0.08, clearcoat: 1 }));
    cueBall.position.set(-1.7, 0.46, 1.2); cueBall.castShadow = true; scene.add(cueBall);
    const cue = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 6.2, 24), new THREE.MeshStandardMaterial({ map: woodTex('#d9a76a', '#9c6c39'), roughness: 0.25 }));
    cue.rotation.z = Math.PI/2 - 0.1; cue.rotation.y = -0.35;
    cue.position.set(-4.1, 0.65, 2.3); cue.castShadow = true; scene.add(cue);
    return { scene, camera };
  }

  if (id === 'bowling') {
    const { scene, camera } = setupStudio(0x0d0c1a, 0x0d0c1a, 0xa855f7, 0xfff5e4);
    camera.position.set(0.15, 2.2, 6.4); camera.lookAt(0, 0.5, -1.5);
    const lane = roundedBox(4.8, 0.2, 16, new THREE.MeshStandardMaterial({ map: woodTex('#c69254', '#9c6832'), roughness: 0.18, metalness: 0.08 }));
    lane.position.set(0, -0.1, -2); scene.add(lane);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x0a0d16, roughness: 0.9 }));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.68, 48, 48), new THREE.MeshPhysicalMaterial({ color: 0x6d28d9, roughness: 0.09, metalness: 0.2, clearcoat: 1 }));
    ball.position.set(-0.55, 0.68, 2.1); ball.castShadow = true; scene.add(ball);
    // Bowling pins via LatheGeometry
    const pts = [[0,0],[0.15,0],[0.21,0.35],[0.22,0.68],[0.13,1.02],[0.09,1.22],[0.13,1.42],[0.09,1.56],[0,1.6]].map(([x,y])=>new THREE.Vector2(x,y));
    const pinGeo = new THREE.LatheGeometry(pts, 32);
    const pinTex = makeTex(128, 256, (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(0, h*0.26, w, 14); ctx.fillRect(0, h*0.34, w, 14);
    });
    const pinMat = new THREE.MeshPhysicalMaterial({ map: pinTex, roughness: 0.15, clearcoat: 0.8 });
    const pinCoords = [[0,-1.8],[-0.48,-2.5],[0.48,-2.5],[-0.95,-3.2],[0,-3.2],[0.95,-3.2],[-1.4,-3.9],[-0.46,-3.9],[0.46,-3.9],[1.4,-3.9]];
    for (const [px, pz] of pinCoords) {
      const p = new THREE.Mesh(pinGeo, pinMat);
      p.position.set(px, 0, pz); p.castShadow = true; scene.add(p);
    }
    return { scene, camera };
  }

  if (id === 'fleet') {
    const { scene, camera } = setupStudio(0x071625, 0x071625, 0x38bdf8, 0xe0f2fe);
    camera.position.set(0.6, 4.2, 5.8); camera.lookAt(0, 0.2, 0);
    const seaTex = makeTex(1024, 1024, (ctx, w, h) => {
      ctx.fillStyle = '#0c3556'; ctx.fillRect(0, 0, w, h);
      const step = w/8;
      ctx.strokeStyle = 'rgba(56,189,248,0.28)'; ctx.lineWidth = 3;
      for (let i=0;i<=8;i++){ctx.beginPath();ctx.moveTo(i*step,0);ctx.lineTo(i*step,h);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*step);ctx.lineTo(w,i*step);ctx.stroke();}
    });
    addTable(scene, new THREE.MeshPhysicalMaterial({ map: seaTex, roughness: 0.22, metalness: 0.2, clearcoat: 0.6 }));
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.55 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.45 });
    const makeShip = (len, x, z, ry) => {
      const g = new THREE.Group();
      g.add(roundedBox(len, 0.38, 0.65, hullMat));
      const bridge = roundedBox(len*0.32, 0.45, 0.42, deckMat); bridge.position.set(-len*0.1, 0.38, 0); g.add(bridge);
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.18, 16), hullMat); turret.position.set(len*0.26, 0.26, 0); g.add(turret);
      g.position.set(x, 0.2, z); g.rotation.y = ry; scene.add(g);
    };
    makeShip(3.2, -0.3, 0.4, 0.25);
    makeShip(2.1, 1.4, -1.2, -0.5);
    // Target pegs
    const hitMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x7f1d1d, roughness: 0.25 });
    for (const [hx, hz] of [[-0.8, 0.5], [0.2, 0.25], [1.6, 1.2]]) {
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 16), hitMat);
      peg.position.set(hx, 0.45, hz); scene.add(peg);
    }
    return { scene, camera };
  }

  if (id === 'loantrieu') {
    const { scene, camera } = setupStudio(0x1b0b0d, 0x1b0b0d, 0xf59e0b, 0xffedd5);
    camera.position.set(0, 3.6, 5.5); camera.lookAt(0, 0.45, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ map: woodTex('#3b1616', '#210a0a'), roughness: 0.42 }));
    const gold = new THREE.MeshStandardMaterial({ color: 0xf5be42, roughness: 0.22, metalness: 0.85 });
    const crimson = new THREE.MeshPhysicalMaterial({ color: 0x991b1b, roughness: 0.25, clearcoat: 0.7 });
    const jade = new THREE.MeshPhysicalMaterial({ color: 0x10b981, roughness: 0.18, clearcoat: 0.9 });
    // Imperial Seal + Jade Pendant + Lacquered tokens
    const base = roundedBox(1.5, 0.55, 1.5, gold); base.position.set(0, 0.28, 0); scene.add(base);
    const knob = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 1), gold); knob.position.set(0, 0.88, 0); knob.castShadow = true; scene.add(knob);
    const disc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 24, 48), jade); disc.rotation.x = Math.PI/2; disc.position.set(-1.6, 0.16, 0.9); disc.castShadow = true; scene.add(disc);
    for (let i = 0; i < 3; i++) {
      const tok = roundedBox(0.7, 0.1, 1.4, crimson);
      tok.position.set(1.55 + i*0.25, 0.12 + i*0.08, 0.55 - i*0.35);
      tok.rotation.y = -0.35 + i*0.25; scene.add(tok);
    }
    return { scene, camera };
  }

  if (id === 'daochinh') {
    const { scene, camera } = setupStudio(0x110e1a, 0x110e1a, 0xf5be42, 0xf5f3ff);
    camera.position.set(0, 3.5, 5.4); camera.lookAt(0, 0.4, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x151822, roughness: 0.32, metalness: 0.25 }));
    const gold = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.22, metalness: 0.88 });
    const maskMat = new THREE.MeshPhysicalMaterial({ color: 0x1e1b2e, roughness: 0.2, metalness: 0.5, clearcoat: 0.9 });
    // Sculpted Crown & Masquerade emblem + role cards
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.14, 24, 48), gold); ring.rotation.x = Math.PI/2; ring.position.set(0, 0.2, 0.1); scene.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 6), gold);
      spire.position.set(Math.cos(a)*0.82, 0.65, Math.sin(a)*0.82 + 0.1); spire.castShadow = true; scene.add(spire);
    }
    const cardMat = new THREE.MeshPhysicalMaterial({ color: 0x3b1d5e, roughness: 0.28, clearcoat: 0.6 });
    for (const [cx, cz, ry] of [[-1.6, 0.7, 0.35], [1.65, 0.6, -0.3]]) {
      const c = roundedBox(1.15, 0.06, 1.65, cardMat); c.position.set(cx, 0.08, cz); c.rotation.y = ry; scene.add(c);
    }
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), maskMat); orb.position.set(0, 0.42, 0.1); scene.add(orb);
    return { scene, camera };
  }

  if (id === 'giandiep') {
    const { scene, camera } = setupStudio(0x09131e, 0x09131e, 0x38bdf8, 0xe0f2fe);
    camera.position.set(0.2, 4.1, 5.1); camera.lookAt(0, 0.2, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x101824, roughness: 0.7 }));
    const folder = roundedBox(3.4, 0.14, 2.5, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }));
    folder.position.set(-0.2, 0.07, 0.1); folder.rotation.y = 0.14; scene.add(folder);
    const paper = roundedBox(2.9, 0.05, 2.1, new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.85 }));
    paper.position.set(-0.1, 0.16, 0.05); paper.rotation.y = 0.05; scene.add(paper);
    // Brass magnifying glass
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a74a, roughness: 0.25, metalness: 0.85 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.1, 24, 48), brass);
    rim.rotation.x = Math.PI/2; rim.position.set(0.3, 0.36, 0.15); rim.castShadow = true; scene.add(rim);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 48), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.05, transparent: true, opacity: 0.42, clearcoat: 1 }));
    lens.position.set(0.3, 0.36, 0.15); scene.add(lens);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.5, 24), new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.4 }));
    handle.rotation.z = Math.PI/2; handle.rotation.y = -0.65; handle.position.set(1.45, 0.32, 0.95); handle.castShadow = true; scene.add(handle);
    return { scene, camera };
  }

  if (id === 'hosomat') {
    const { scene, camera } = setupStudio(0x16100b, 0x16100b, 0xf59e0b, 0xfff1d6);
    camera.position.set(0, 4.3, 4.8); camera.lookAt(0, 0.15, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ map: woodTex('#3d2517', '#26150c'), roughness: 0.6 }));
    const manila = new THREE.MeshStandardMaterial({ color: 0xd6b788, roughness: 0.72 });
    const redCard = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const blueCard = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 });
    const darkCard = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 });
    const f = roundedBox(3.6, 0.12, 2.7, manila); f.position.set(-0.3, 0.06, 0.1); f.rotation.y = -0.12; scene.add(f);
    const tiles = [[redCard,-0.9,-0.4],[blueCard,0.2,-0.5],[redCard,1.25,-0.3],[blueCard,-0.8,0.65],[darkCard,0.3,0.65],[redCard,1.35,0.7]];
    for (const [m, x, z] of tiles) {
      const t = roundedBox(0.9, 0.07, 0.62, m); t.position.set(x, 0.18, z); t.rotation.y = (Math.random()-0.5)*0.12; scene.add(t);
    }
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 32), redCard);
    seal.position.set(-1.75, 0.17, 1.0); scene.add(seal);
    return { scene, camera };
  }

  if (id === 'noitu') {
    const { scene, camera } = setupStudio(0x0c1722, 0x0c1722, 0x34d399, 0xf8fafc);
    camera.position.set(0.1, 3.6, 5.4); camera.lookAt(0, 0.45, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x0f1a28, roughness: 0.8 }));
    const letters = ['N', 'Ố', 'I', 'T', 'Ừ'];
    const colors = ['#10b981', '#0ea5e9', '#34d399', '#f59e0b', '#10b981'];
    letters.forEach((ch, i) => {
      const tex = makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f8f2e4'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = colors[i]; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w-20, h-20);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 148px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ch, 128, 138);
      });
      const side = new THREE.MeshStandardMaterial({ map: woodTex('#d7b686', '#b8925e'), roughness: 0.38 });
      const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32 });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), [side, side, face, side, face, side]);
      const x = (i - 2) * 1.12;
      cube.position.set(x, 0.48 + (i % 2 ? 0.12 : 0), i % 2 ? -0.25 : 0.25);
      cube.rotation.y = (i - 2) * 0.08;
      cube.castShadow = true; cube.receiveShadow = true;
      scene.add(cube);
    });
    return { scene, camera };
  }

  if (id === 'hoathanh') {
    const { scene, camera } = setupStudio(0x131122, 0x131122, 0xf472b6, 0xfffbeb);
    camera.position.set(0.2, 3.8, 5.4); camera.lookAt(0, 0.35, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x161726, roughness: 0.78 }));
    // Wooden artist palette with vibrant paint dabs + brush
    const pal = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.14, 48), new THREE.MeshStandardMaterial({ map: woodTex('#c99762', '#9e6c3d'), roughness: 0.38 }));
    pal.scale.set(1.15, 1, 0.85); pal.position.set(-0.2, 0.12, 0.2); pal.castShadow = true; scene.add(pal);
    const dabs = [[0xef4444,-1.0,-0.4],[0xf59e0b,-0.3,-0.85],[0x10b981,0.55,-0.75],[0x3b82f6,1.15,-0.15],[0xa855f7,0.95,0.65],[0xf472b6,0.1,0.85]];
    for (const [col, x, z] of dabs) {
      const blob = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.15, clearcoat: 0.9 }));
      blob.scale.set(1.2, 0.45, 1.1); blob.position.set(x - 0.2, 0.22, z + 0.2); scene.add(blob);
    }
    const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 20), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
    brush.rotation.z = Math.PI/2 - 0.2; brush.rotation.y = 0.45; brush.position.set(1.0, 0.48, 0.6); brush.castShadow = true; scene.add(brush);
    return { scene, camera };
  }

  if (id === 'oantuti') {
    const { scene, camera } = setupStudio(0x0f1726, 0x0f1726, 0x34d399, 0xfff8eb);
    camera.position.set(0, 3.4, 5.4); camera.lookAt(0, 0.65, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x111a2a, roughness: 0.8 }));
    const medals = [
      { col: 0x38bdf8, sym: '✊', x: -1.75 },
      { col: 0x34d399, sym: '✋', x: 0 },
      { col: 0xf43f5e, sym: '✌', x: 1.75 }
    ];
    for (const m of medals) {
      const tex = makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#182436'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#' + m.col.toString(16).padStart(6, '0'); ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(128, 128, 108, 0, Math.PI*2); ctx.stroke();
        ctx.font = '112px "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(m.sym, 128, 134);
      });
      const side = new THREE.MeshStandardMaterial({ color: m.col, roughness: 0.25, metalness: 0.4 });
      const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28 });
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.22, 48), [side, face, side]);
      coin.rotation.set(Math.PI/2 - 0.35, 0, 0);
      coin.rotateY(0);
      const texRot = face.map; texRot.center.set(0.5, 0.5); texRot.rotation = -Math.PI/2;
      coin.position.set(m.x, 0.82, m.x === 0 ? 0.35 : -0.15);
      coin.castShadow = true; scene.add(coin);
    }
    return { scene, camera };
  }

  if (id === 'nhayday') {
    const { scene, camera } = setupStudio(0x1b141a, 0x1b141a, 0xf59e0b, 0xffedd5);
    camera.position.set(0, 2.8, 5.6); camera.lookAt(0, 0.6, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x26212a, roughness: 0.85 }));
    // Glowing arched jump rope + 2 wooden handles
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.9, 0.25, 0.6),
      new THREE.Vector3(-1.2, 1.55, 0.1),
      new THREE.Vector3(0, 2.05, -0.2),
      new THREE.Vector3(1.2, 1.55, 0.1),
      new THREE.Vector3(1.9, 0.25, 0.6)
    ]);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.075, 16, false), new THREE.MeshPhysicalMaterial({ color: 0x34d399, roughness: 0.25, clearcoat: 0.8 }));
    rope.castShadow = true; scene.add(rope);
    const hMat = new THREE.MeshStandardMaterial({ map: woodTex('#d49a6a', '#9c6239'), roughness: 0.35 });
    for (const sx of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.95, 24), hMat);
      h.rotation.z = sx * 0.65; h.position.set(sx * 2.15, 0.28, 0.72); h.castShadow = true; scene.add(h);
    }
    return { scene, camera };
  }

  if (id === 'lathinh') {
    const { scene, camera } = setupStudio(0x0c1522, 0x0c1522, 0x60a5fa, 0xf8fafc);
    camera.position.set(0, 4.3, 4.9); camera.lookAt(0, 0.15, 0);
    addTable(scene, new THREE.MeshStandardMaterial({ color: 0x0d1726, roughness: 0.85 }));
    const icons = ['★','♦','♣','♥','★','♦'];
    const cols = ['#f5be42','#38bdf8','#34d399','#f43f5e','#f5be42','#38bdf8'];
    for (let i = 0; i < 6; i++) {
      const r = Math.floor(i / 3), c = i % 3;
      const flipped = i === 0 || i === 4;
      const tex = makeTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = flipped ? '#f8fafc' : '#1e2f47'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = flipped ? cols[i] : '#34d399'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w-20, h-20);
        ctx.fillStyle = flipped ? cols[i] : '#34d399';
        ctx.font = 'bold 124px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(flipped ? icons[i] : '❖', 128, 134);
      });
      const side = new THREE.MeshStandardMaterial({ color: 0x263850, roughness: 0.35 });
      const top = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.22, clearcoat: 0.7 });
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.3), [side, side, top, side, side, side]);
      tile.position.set((c - 1) * 1.55, flipped ? 0.32 : 0.08, (r - 0.5) * 1.55);
      if (flipped) tile.rotation.z = i === 0 ? -0.18 : 0.16;
      tile.castShadow = true; tile.receiveShadow = true;
      scene.add(tile);
    }
    return { scene, camera };
  }

  // taixiu — neutral ivory 3D dice on dark slate (no casino/money/betting promo)
  const { scene, camera } = setupStudio(0x0d121a, 0x0d121a, 0x94a3b8, 0xf8fafc);
  camera.position.set(0.3, 3.3, 5.2); camera.lookAt(0, 0.35, 0);
  addTable(scene, new THREE.MeshStandardMaterial({ color: 0x151c27, roughness: 0.65 }));
  const dieFace = (n) => makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f5f2ea'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d6d0c0'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w-16, h-16);
    ctx.fillStyle = (n === 1 || n === 4) ? '#b91c1c' : '#18181b';
    const map = { 1:[[0,0]], 2:[[-1,-1],[1,1]], 3:[[-1,-1],[0,0],[1,1]], 4:[[-1,-1],[1,-1],[-1,1],[1,1]], 5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]], 6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]] };
    for (const [px, py] of map[n]) {
      ctx.beginPath(); ctx.arc(128 + px*60, 128 + py*60, n===1 ? 26 : 19, 0, Math.PI*2); ctx.fill();
    }
  });
  const mats = [1,2,3,4,5,6].map(n => new THREE.MeshPhysicalMaterial({ map: dieFace(n), roughness: 0.16, clearcoat: 0.85 }));
  for (const [x, z, ry] of [[-1.2, 0.4, 0.4], [0.15, -0.35, -0.55], [1.25, 0.55, 0.9]]) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), mats);
    d.position.set(x, 0.51, z); d.rotation.y = ry; d.castShadow = true; d.receiveShadow = true;
    scene.add(d);
  }
  return { scene, camera };
}

window.renderGameCover = async (id) => {
  const { scene, camera } = await buildScene(id);
  renderer.render(scene, camera);
  return true;
};
</script></body></html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(HTML);
  }
  let filePath;
  if (req.url.startsWith('/node_modules/')) {
    filePath = path.join(ROOT, req.url);
  } else {
    filePath = path.join(ROOT, 'public', req.url);
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const ct = ext === '.js' ? 'application/javascript' : ext === '.svg' ? 'image/svg+xml' : 'application/octet-stream';
    res.writeHead(200, { 'content-type': ct });
    return fs.createReadStream(filePath).pipe(res);
  }
  res.writeHead(404); res.end('Not found');
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl']
});
const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });

for (const id of GAMES_3D) {
  await page.evaluate(gid => window.renderGameCover(gid), id);
  const outPng = path.join(OUT_RAW, `${id}.png`);
  await page.screenshot({ path: outPng });
  console.log(`3D_RENDERED ${id}`);
}

await browser.close();
server.close();
