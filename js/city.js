import * as THREE from 'three';

export const BLOCK_SIZE = 80;
export const SEA_EDGE_X = -335;

export const DISTRICTS = [
  'KALA GHODA CHOWK',
  'COLABA & GATEWAY',
  'CRAWFORD MARKET',
  'CST HERITAGE',
  'DADAR TT CIRCLE',
  'BANDRA / BKC',
  'JUHU CHOWPATTY',
  'POWAI LAKE',
  'ANDHERI WEST',
  'LOWER PAREL',
  'FLORA FOUNTAIN',
  'SHIVAJI PARK',
];

const LANDMARK_NAMES = [
  'Gateway of India',
  'Kala Ghoda Statue',
  'Cricket Stadium',
  'Juhu Beach',
  'Crawford Market',
  'CST Heritage Station',
  'Dadar TT Circle',
  'BKC Business Tower',
  'Powai Lakefront',
  'Mumbai Airport T2',
  'Colaba Tea House',
  'Flora Fountain',
  'Andheri Link Road',
  'Lower Parel High Street',
  'Shivaji Park',
];

function hash2D(ix, iz) {
  let n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeSignTexture(text, bg = '#d63031', fg = '#ffeaa7') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = fg;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#272a30';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const v = 28 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function makePotholeTexture(waterFilled) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#3a3733';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#141416';
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(ang) * 116, 128 + Math.sin(ang) * 116);
    ctx.stroke();
  }

  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 92);
  if (waterFilled) {
    grad.addColorStop(0, '#4f4430');
    grad.addColorStop(0.65, '#3b3324');
    grad.addColorStop(1, '#1e1c1a');
  } else {
    grad.addColorStop(0, '#0a0a0c');
    grad.addColorStop(0.7, '#1b1a1c');
    grad.addColorStop(1, '#363330');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = 78 + Math.sin(i * 3.7) * 12;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  if (waterFilled) {
    ctx.fillStyle = 'rgba(165, 205, 230, 0.28)';
    ctx.beginPath();
    ctx.ellipse(112, 110, 32, 16, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFacadeTexture(baseHex, trimHex, isGlass = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 1000; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 3, 3);
  }

  const cols = isGlass ? 6 : 4;
  const rows = isGlass ? 12 : 8;
  const padX = isGlass ? 8 : 16;
  const padY = isGlass ? 8 : 18;
  const cellW = 256 / cols;
  const cellH = (512 - 70) / rows;

  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, r * cellH, 256, isGlass ? 3 : 5);
    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + padX * 0.5;
      const wy = r * cellH + padY * 0.6;
      const ww = cellW - padX;
      const wh = cellH - padY;

      if (isGlass) {
        const lit = Math.random() < 0.45;
        ctx.fillStyle = lit ? '#74b9ff' : '#1e3752';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(wx, wy, ww * 0.35, wh);
      } else {
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        const lit = Math.random() < 0.42;
        ctx.fillStyle = lit ? '#ffd875' : '#1f2833';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = '#222';
        ctx.fillRect(wx - 3, wy + wh - 4, ww + 6, 4);
      }
    }
  }

  ctx.fillStyle = isGlass ? '#192a3d' : '#2d3138';
  ctx.fillRect(0, 442, 256, 70);
  for (let c = 0; c < 3; c++) {
    ctx.fillStyle = isGlass ? '#54a0ff' : (c % 2 === 0 ? '#f7c600' : '#e17055');
    ctx.fillRect(c * 84 + 8, 452, 68, 12);
    ctx.fillStyle = '#181a1f';
    ctx.fillRect(c * 84 + 10, 466, 64, 44);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getDistrictName(x, z) {
  const cx = Math.floor(x / 160);
  const cz = Math.floor(z / 160);
  const idx = Math.abs((cx * 7 + cz * 13) % DISTRICTS.length);
  return DISTRICTS[idx];
}

export function randomDestinationNear(x, z) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 160 + Math.random() * 240;
  const dx = Math.round((x + Math.cos(angle) * dist) / 80) * 80;
  const dz = Math.round((z + Math.sin(angle) * dist) / 80) * 80;
  const name = LANDMARK_NAMES[Math.floor(Math.random() * LANDMARK_NAMES.length)];
  return { name, x: dx, z: dz };
}

export class InfiniteMumbaiCity {
  constructor(scene) {
    this.scene = scene;
    this.chunks = new Map(); // "ix,iz" -> { group, colliders, potholes, repairZone }
    this.colliders = [];
    this.potholes = [];
    this.repairZones = [];
    this.traffic = [];

    this._initSharedAssets();
    this._initGroundAndSea();
    this._initTraffic();
    this.update(0, 0);
  }

  _initSharedAssets() {
    this.groundMat = new THREE.MeshStandardMaterial({
      map: makeAsphaltTexture(),
      roughness: 0.88,
      metalness: 0.08,
    });
    this.lineMat = new THREE.MeshBasicMaterial({ color: 0xf2f2ea });
    this.sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x6b707c, roughness: 0.88 });
    this.curbMat = new THREE.MeshStandardMaterial({ color: 0xf7c600, roughness: 0.8 });
    this.roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x3a3d45, roughness: 0.85 });
    this.tankMat = new THREE.MeshStandardMaterial({ color: 0x1e272e, roughness: 0.5 });
    this.poleMat = new THREE.MeshStandardMaterial({ color: 0x2f3542, metalness: 0.6, roughness: 0.4 });
    this.bulbMat = new THREE.MeshStandardMaterial({ color: 0xffeaa7, emissive: 0xffb142, emissiveIntensity: 1.5 });
    this.trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
    this.leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });

    this.facadeMaterials = [
      new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#e6b88a', '#b37a4c'), roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#e8837e', '#b54d47'), roughness: 0.74 }),
      new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#4ea89b', '#2b6e64'), roughness: 0.74 }),
      new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#f2c96d', '#c49633'), roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#d8d3c8', '#8f8778'), roughness: 0.76 }),
      new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#7aa1c7', '#44688c'), roughness: 0.74 }),
    ];
    this.glassTowerMat = new THREE.MeshStandardMaterial({
      map: makeFacadeTexture('#2b4c6f', '#6389b0', true),
      roughness: 0.22,
      metalness: 0.55,
    });

    const shopConfigs = [
      ['BOMBAY GENERAL STORE', '#b71540', '#ffffff'],
      ['SURYA WATCHES', '#c0392b', '#ffffff'],
      ['MUMBAI MEDICAL', '#006266', '#ffeaa7'],
      ['SWEET MART & SNACKS', '#d35400', '#fff3cd'],
      ['CUTTING CHAI ₹10', '#e84118', '#fbc531'],
      ['CHAI & BUN MASKA', '#1e3799', '#f8efba'],
      ['PRINT & MOBILE', '#0984e3', '#ffffff'],
      ['VADA PAV CORNER', '#f7c600', '#111111'],
    ];
    this.shopSignMats = shopConfigs.map(
      ([label, bg, fg]) => new THREE.MeshBasicMaterial({ map: makeSignTexture(label, bg, fg) })
    );
    this.busSignMat = new THREE.MeshBasicMaterial({ map: makeSignTexture('CITY BUS STOP', '#d63031', '#f7c600') });

    // Striped shop awning texture
    const awCanvas = document.createElement('canvas');
    awCanvas.width = 128;
    awCanvas.height = 64;
    const awCtx = awCanvas.getContext('2d');
    for (let i = 0; i < 8; i++) {
      awCtx.fillStyle = i % 2 === 0 ? '#c0392b' : '#f5f6fa';
      awCtx.fillRect(i * 16, 0, 16, 64);
    }
    const awTex = new THREE.CanvasTexture(awCanvas);
    awTex.colorSpace = THREE.SRGBColorSpace;
    this.awningMatRed = new THREE.MeshStandardMaterial({ map: awTex, roughness: 0.7 });

    const awCanvas2 = document.createElement('canvas');
    awCanvas2.width = 128;
    awCanvas2.height = 64;
    const awCtx2 = awCanvas2.getContext('2d');
    for (let i = 0; i < 8; i++) {
      awCtx2.fillStyle = i % 2 === 0 ? '#0984e3' : '#f7c600';
      awCtx2.fillRect(i * 16, 0, 16, 64);
    }
    const awTex2 = new THREE.CanvasTexture(awCanvas2);
    awTex2.colorSpace = THREE.SRGBColorSpace;
    this.awningMatBlue = new THREE.MeshStandardMaterial({ map: awTex2, roughness: 0.7 });

    // Overhead street bunting / pennant garland texture (like Indian bazaar streets!)
    const buntCanvas = document.createElement('canvas');
    buntCanvas.width = 512;
    buntCanvas.height = 32;
    const bCtx = buntCanvas.getContext('2d');
    bCtx.clearRect(0, 0, 512, 32);
    bCtx.strokeStyle = '#333';
    bCtx.lineWidth = 2;
    bCtx.beginPath();
    bCtx.moveTo(0, 4);
    bCtx.lineTo(512, 4);
    bCtx.stroke();
    const flagColors = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#ffffff', '#e67e22'];
    for (let i = 0; i < 32; i++) {
      bCtx.fillStyle = flagColors[i % flagColors.length];
      bCtx.beginPath();
      bCtx.moveTo(i * 16 + 2, 4);
      bCtx.lineTo(i * 16 + 14, 4);
      bCtx.lineTo(i * 16 + 8, 28);
      bCtx.closePath();
      bCtx.fill();
    }
    const buntTex = new THREE.CanvasTexture(buntCanvas);
    buntTex.colorSpace = THREE.SRGBColorSpace;
    this.buntingMat = new THREE.MeshBasicMaterial({
      map: buntTex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide,
    });

    this.dryPotholeMat = new THREE.MeshStandardMaterial({
      map: makePotholeTexture(false),
      transparent: true,
      roughness: 0.92,
    });
    this.waterPotholeMat = new THREE.MeshStandardMaterial({
      map: makePotholeTexture(true),
      transparent: true,
      roughness: 0.18,
      metalness: 0.35,
    });
    this.potholeRimMat = new THREE.MeshStandardMaterial({ color: 0x3b3834, roughness: 0.95 });
    this.coneMat = new THREE.MeshStandardMaterial({ color: 0xff6b00, roughness: 0.45 });
    this.coneWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    this.canopyColors = [0x0984e3, 0xe17055, 0xf7c600, 0x00b894];
    this.coinMat = new THREE.MeshStandardMaterial({ color: 0xffd32a, emissive: 0xf7c600, emissiveIntensity: 0.65, metalness: 0.85, roughness: 0.2 });
    this.nitroOrbMat = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00d2d3, emissiveIntensity: 0.85, roughness: 0.15 });
    this.stoneMat = new THREE.MeshStandardMaterial({ color: 0xd5c4a1, roughness: 0.8 });
    this.bronzeMat = new THREE.MeshStandardMaterial({ color: 0xcd7f32, metalness: 0.78, roughness: 0.28 });
    this.goldMat = new THREE.MeshStandardMaterial({ color: 0xf7c600, metalness: 0.85, roughness: 0.2 });
    this.pickups = [];
  }

  _initGroundAndSea() {
    // Ground follows the taxi in all 4 directions (no Marine Drive sea wall!)
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), this.groundMat);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
  }

  _buildChunk(ix, iz) {
    const group = new THREE.Group();
    const bx = ix * BLOCK_SIZE + 40;
    const bz = iz * BLOCK_SIZE + 40;
    const roadX = ix * BLOCK_SIZE;
    const roadZ = iz * BLOCK_SIZE;

    const chunkColliders = [];
    const chunkPotholes = [];
    const chunkPickups = [];
    let repairZone = null;

    // Road dashes along X and Z for this chunk
    for (let s = -30; s <= 30; s += 15) {
      const dZ = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 5), this.lineMat);
      dZ.rotation.x = -Math.PI / 2;
      dZ.position.set(roadX, 0.03, roadZ + s);
      group.add(dZ);

      const dX = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.35), this.lineMat);
      dX.rotation.x = -Math.PI / 2;
      dX.position.set(roadX + s, 0.03, roadZ);
      group.add(dX);
    }

    // Zebra crossing at intersection (roadX, roadZ)
    for (let s = -6; s <= 6; s += 3) {
      const z1 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.8), this.lineMat);
      z1.rotation.x = -Math.PI / 2;
      z1.position.set(roadX + s, 0.035, roadZ - 10);
      group.add(z1);

      const z2 = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.0), this.lineMat);
      z2.rotation.x = -Math.PI / 2;
      z2.position.set(roadX + 10, 0.035, roadZ + s);
      group.add(z2);
    }

    // Occasional potholes on this chunk's roads (much cleaner streets!)
    const phCount = hash2D(ix + 5, iz + 9) < 0.45 ? 1 : 0;
    for (let p = 0; p < phCount; p++) {
      const onVert = (ix + iz + p) % 2 === 0;
      const along = (hash2D(ix * 3 + p, iz * 5) - 0.5) * 56 + 40;
      const lane = (hash2D(ix, iz * 7 + p) - 0.5) * 10;
      const px = onVert ? roadX + lane : roadX + along;
      const pz = onVert ? roadZ + along : roadZ + lane;
      if (Math.hypot(px, pz) < 18) continue;

      const radius = 1.45 + hash2D(ix + p, iz) * 1.0;
      const waterFilled = hash2D(ix * 2, iz * 3 + p) < 0.55;
      const phGroup = new THREE.Group();
      const crater = new THREE.Mesh(
        new THREE.CircleGeometry(radius + 0.35, 20),
        waterFilled ? this.waterPotholeMat : this.dryPotholeMat
      );
      crater.rotation.x = -Math.PI / 2;
      crater.position.y = 0.04;
      phGroup.add(crater);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.92, 0.14, 6, 16), this.potholeRimMat);
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(1, 1, 0.45);
      rim.position.y = 0.04;
      phGroup.add(rim);

      if (waterFilled && p === 0) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 8), this.coneMat);
        cone.position.set(radius + 0.35, 0.32, 0);
        phGroup.add(cone);
      }

      phGroup.position.set(px, 0, pz);
      group.add(phGroup);
      chunkPotholes.push({ x: px, z: pz, radius, waterFilled, hitCooldown: 0 });
    }

    // Build city blocks in ALL directions (Marine Drive removed!)
    if (true) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(58, 0.32, 58), this.sidewalkMat);
      sw.position.set(bx, 0.16, bz);
      sw.receiveShadow = true;
      group.add(sw);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(58.4, 0.14, 58.4), this.curbMat);
      curb.position.set(bx, 0.07, bz);
      group.add(curb);

      const r1 = hash2D(ix, iz);
      const isStatuePlaza = Math.abs(ix) % 2 === 1 && Math.abs(iz) % 2 === 1 && r1 < 0.45;
      const isLandmark = (ix === -3 && iz === 2) || (ix === -3 && iz === 0) || isStatuePlaza;

      if (isStatuePlaza) {
        // Monumental Mumbai Chowk Statue Plaza (Stone Pedestal + Bronze/Gold Statue + Flower Ring)
        const plazaBase = new THREE.Mesh(
          new THREE.CylinderGeometry(16, 17, 0.5, 20),
          this.stoneMat
        );
        plazaBase.position.set(bx, 0.4, bz);
        group.add(plazaBase);

        const ped1 = new THREE.Mesh(new THREE.BoxGeometry(8, 2.2, 8), this.stoneMat);
        ped1.position.set(bx, 1.5, bz);
        ped1.castShadow = true;
        group.add(ped1);

        const ped2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 5.2), this.stoneMat);
        ped2.position.set(bx, 4.4, bz);
        ped2.castShadow = true;
        group.add(ped2);

        // Bronze & Gold Figure Statue on top (Torso, Shoulders, Head, Raised Arm/Spear)
        const sMat = (ix + iz) % 2 === 0 ? this.bronzeMat : this.goldMat;
        const figLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 2.4, 10), sMat);
        figLegs.position.set(bx, 7.4, bz);
        group.add(figLegs);
        const figTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.68, 2.2, 10), sMat);
        figTorso.position.set(bx, 9.6, bz);
        group.add(figTorso);
        const figHead = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 12), sMat);
        figHead.position.set(bx, 11.2, bz);
        group.add(figHead);
        const figArm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 2.6, 8), sMat);
        figArm.position.set(bx + 1.0, 11.1, bz);
        figArm.rotation.z = -0.55;
        group.add(figArm);

        // 4 corner palms around the statue plaza
        [[-20, -20], [20, -20], [-20, 20], [20, 20]].forEach(([px, pz]) => {
          const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 6, 8), this.trunkMat);
          t.position.set(bx + px, 3, bz + pz);
          group.add(t);
          const c = new THREE.Mesh(new THREE.SphereGeometry(2.0, 8, 6), this.leafMat);
          c.scale.set(1.2, 0.5, 1.2);
          c.position.set(bx + px, 6.2, bz + pz);
          group.add(c);
        });

        chunkColliders.push({ minX: bx - 5.5, maxX: bx + 5.5, minZ: bz - 5.5, maxZ: bz + 5.5 });
      } else if (ix === -3 && iz === 2) {
        // Gateway of India
        const stoneMat = this.facadeMaterials[0];
        const lP = new THREE.Mesh(new THREE.BoxGeometry(8, 18, 10), stoneMat);
        lP.position.set(bx - 10, 9, bz);
        group.add(lP);
        const rP = new THREE.Mesh(new THREE.BoxGeometry(8, 18, 10), stoneMat);
        rP.position.set(bx + 10, 9, bz);
        group.add(rP);
        const top = new THREE.Mesh(new THREE.BoxGeometry(28, 7, 10), stoneMat);
        top.position.set(bx, 18.5, bz);
        group.add(top);
        chunkColliders.push({ minX: bx - 15, maxX: bx + 15, minZ: bz - 6, maxZ: bz + 6 });
      } else if (ix === -3 && iz === 0) {
        // Wankhede Stadium
        const bowl = new THREE.Mesh(
          new THREE.CylinderGeometry(24, 21, 10, 20, 1, true),
          new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.65 })
        );
        bowl.position.set(bx, 5, bz);
        group.add(bowl);
        const pitch = new THREE.Mesh(
          new THREE.CircleGeometry(20, 20),
          new THREE.MeshStandardMaterial({ color: 0x2ecc71, roughness: 0.8 })
        );
        pitch.rotation.x = -Math.PI / 2;
        pitch.position.set(bx, 0.4, bz);
        group.add(pitch);
        chunkColliders.push({ minX: bx - 24, maxX: bx + 24, minZ: bz - 24, maxZ: bz + 24 });
      } else if (!isLandmark) {
        // Dense Indian bazaar row of 4 colorful buildings/shopfronts per block!
        const isBKC = r1 > 0.8;
        const subOffsets = [
          [-15, -15],
          [15, -15],
          [-15, 15],
          [15, 15],
        ];
        for (let k = 0; k < 4; k++) {
          const hSeed = hash2D(ix + k * 7, iz + k * 11);
          const w = 22 + Math.floor(hSeed * 4);
          const d = 22 + Math.floor(hash2D(iz + k, ix) * 4);
          const h = isBKC ? 28 + Math.floor(hSeed * 20) : 11 + Math.floor(hSeed * 14);
          const [ox, oz] = subOffsets[k];

          const mat = isBKC
            ? this.glassTowerMat
            : this.facadeMaterials[Math.abs(ix * 3 + iz * 5 + k) % this.facadeMaterials.length];
          const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          bMesh.position.set(bx + ox, h / 2 + 0.3, bz + oz);
          bMesh.castShadow = true;
          bMesh.receiveShadow = true;
          group.add(bMesh);

          const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.7, d + 0.6), this.roofTrimMat);
          trim.position.set(bx + ox, h + 0.5, bz + oz);
          group.add(trim);

          if (!isBKC) {
            const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.8, 10), this.tankMat);
            tank.position.set(bx + ox + 2, h + 1.6, bz + oz - 2);
            group.add(tank);
          }

          chunkColliders.push({
            minX: bx + ox - w / 2 - 0.5,
            maxX: bx + ox + w / 2 + 0.5,
            minZ: bz + oz - d / 2 - 0.5,
            maxZ: bz + oz + d / 2 + 0.5,
          });

          if (!isBKC) {
            const sign = new THREE.Mesh(
              new THREE.PlaneGeometry(11, 2.4),
              this.shopSignMats[Math.abs(ix * 3 + iz * 2 + k) % this.shopSignMats.length]
            );
            const faceZ = oz > 0 ? d / 2 + 0.18 : -(d / 2 + 0.18);
            sign.position.set(bx + ox, 4.1, bz + oz + faceZ);
            if (oz < 0) sign.rotation.y = Math.PI;
            group.add(sign);

            // Striped Indian shop awning below signboard
            const awning = new THREE.Mesh(
              new THREE.BoxGeometry(11.5, 0.18, 2.3),
              (ix + iz + k) % 2 === 0 ? this.awningMatRed : this.awningMatBlue
            );
            awning.position.set(bx + ox, 2.85, bz + oz + (oz > 0 ? d / 2 + 1.0 : -(d / 2 + 1.0)));
            awning.rotation.x = oz > 0 ? 0.28 : -0.28;
            group.add(awning);

            // Upper floor balcony overhang
            const balcony = new THREE.Mesh(
              new THREE.BoxGeometry(w + 1.2, 0.35, 1.4),
              this.roofTrimMat
            );
            balcony.position.set(bx + ox, 7.2, bz + oz + (oz > 0 ? d / 2 + 0.6 : -(d / 2 + 0.6)));
            group.add(balcony);
          }
        }
      }

      // Overhead Indian Bazaar Bunting / Pennant Garlands strung across BOTH X & Z streets!
      for (let b = 0; b < 3; b++) {
        const buntZ = new THREE.Mesh(new THREE.PlaneGeometry(24, 1.6), this.buntingMat);
        buntZ.position.set(roadX, 7.6 + (b % 2) * 0.4, roadZ + 18 + b * 20);
        buntZ.rotation.y = b % 2 === 0 ? 0.1 : -0.1;
        group.add(buntZ);

        const buntX = new THREE.Mesh(new THREE.PlaneGeometry(24, 1.6), this.buntingMat);
        buntX.position.set(roadX + 18 + b * 20, 7.6 + (b % 2) * 0.4, roadZ);
        buntX.rotation.y = Math.PI / 2 + (b % 2 === 0 ? 0.1 : -0.1);
        group.add(buntX);
      }

      // Roadside Street Carts / Thelas & Parked Scooters along sidewalks
      for (let st = 0; st < 2; st++) {
        const stallColor = this.canopyColors[Math.abs(ix + iz + st) % this.canopyColors.length];
        const sx = bx + (st === 0 ? -20 : 20);
        const sz = bz + (st === 0 ? 27.5 : -27.5);
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(4.4, 0.16, 2.4),
          new THREE.MeshStandardMaterial({ color: stallColor, roughness: 0.65 })
        );
        canopy.position.set(sx, 2.45, sz);
        canopy.rotation.x = st === 0 ? 0.14 : -0.14;
        group.add(canopy);
        const table = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 1.9), this.trunkMat);
        table.position.set(sx, 0.6, sz);
        group.add(table);
      }

      // Parked Two-Wheeler / Scooter at curb
      const scooter = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.9, 1.65),
        new THREE.MeshStandardMaterial({ color: 0x2f3640, roughness: 0.4 })
      );
      scooter.position.set(bx - 6, 0.55, bz + 28.2);
      group.add(scooter);

      // Palm Tree
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 6.5, 8), this.trunkMat);
      trunk.position.set(bx + 23, 3.25, bz - 23);
      group.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(2.1, 8, 6), this.leafMat);
      crown.scale.set(1.2, 0.5, 1.2);
      crown.position.set(bx + 23, 6.5, bz - 23);
      group.add(crown);

      // Streetlamp
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 6), this.poleMat);
      pole.position.set(bx - 27, 3.1, bz - 27);
      group.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), this.bulbMat);
      bulb.position.set(bx - 26.2, 6.0, bz - 27);
      group.add(bulb);

      // Periodic Chai Tapri & Garage Repair Zone
      if (Math.abs(ix) % 3 === 1 && Math.abs(iz) % 3 === 1) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(3.5, 4.4, 24),
          new THREE.MeshBasicMaterial({ color: 0x2ecc71, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(roadX + 8, 0.08, roadZ + 8);
        group.add(ring);
        repairZone = { x: roadX + 8, z: roadZ + 8, name: 'CHAI TAPRI & GARAGE' };
      }
    }

    // Collectible 3D Coins & Nitro Orbs along the road!
    const pickCount = 2;
    for (let c = 0; c < pickCount; c++) {
      const isNitro = (ix + iz + c) % 4 === 0;
      const onVert = (ix + c) % 2 === 0;
      const along = (hash2D(ix * 11 + c, iz * 7) - 0.5) * 52 + 30;
      const lane = (c === 0 ? -3.5 : 3.5);
      const px = onVert ? roadX + lane : roadX + along;
      const pz = onVert ? roadZ + along : roadZ + lane;
      if (Math.hypot(px, pz) < 14) continue;

      const mesh = isNitro
        ? new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), this.nitroOrbMat)
        : new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 14), this.coinMat);
      if (!isNitro) mesh.rotation.z = Math.PI / 2;
      mesh.position.set(px, 1.0, pz);
      group.add(mesh);
      chunkPickups.push({ x: px, z: pz, type: isNitro ? 'nitro' : 'coin', mesh, collected: false });
    }

    this.scene.add(group);
    return { group, colliders: chunkColliders, potholes: chunkPotholes, pickups: chunkPickups, repairZone };
  }

  update(taxiX, taxiZ) {
    // Keep ground centered with the taxi in all 4 directions
    this.ground.position.set(taxiX, 0, taxiZ);
    this.groundMat.map.offset.set(taxiX / 47.5, -taxiZ / 47.5);

    const cx = Math.floor(taxiX / BLOCK_SIZE);
    const cz = Math.floor(taxiZ / BLOCK_SIZE);
    const radius = 2; // 5x5 active chunks (400m x 400m live around taxi)

    let changed = false;
    for (let ix = cx - radius; ix <= cx + radius; ix++) {
      for (let iz = cz - radius; iz <= cz + radius; iz++) {
        const key = `${ix},${iz}`;
        if (!this.chunks.has(key)) {
          this.chunks.set(key, this._buildChunk(ix, iz));
          changed = true;
        }
      }
    }

    // Unload distant chunks
    for (const [key, chunk] of this.chunks.entries()) {
      const [ix, iz] = key.split(',').map(Number);
      if (Math.abs(ix - cx) > radius + 1 || Math.abs(iz - cz) > radius + 1) {
        this.scene.remove(chunk.group);
        this.chunks.delete(key);
        changed = true;
      }
    }

    if (changed) {
      this.colliders = [];
      this.potholes = [];
      this.pickups = [];
      this.repairZones = [];
      for (const ch of this.chunks.values()) {
        this.colliders.push(...ch.colliders);
        this.potholes.push(...ch.potholes);
        this.pickups.push(...ch.pickups);
        if (ch.repairZone) this.repairZones.push(ch.repairZone);
      }
    }
  }

  _initTraffic() {
    const wheelTireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const rimSilverMat = new THREE.MeshStandardMaterial({ color: 0xdfe6e9, metalness: 0.75, roughness: 0.25 });
    const rimYellowMat = new THREE.MeshStandardMaterial({ color: 0xf7c600, roughness: 0.35 });
    const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x1a2a3a, roughness: 0.12, metalness: 0.45 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e6ee, metalness: 0.9, roughness: 0.15 });
    const headLensMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xffe89e, emissiveIntensity: 1.2 });
    const tailLensMat = new THREE.MeshStandardMaterial({ color: 0xff1e1e, emissive: 0xaa0000, emissiveIntensity: 0.8 });
    const busDestMat = new THREE.MeshBasicMaterial({ map: makeSignTexture('401 DADAR TT', '#111111', '#f7c600') });
    const taxiTopMat = new THREE.MeshStandardMaterial({ color: 0xf7c600, emissive: 0xf7c600, emissiveIntensity: 0.5 });

    const addWheels = (group, coords, rimMat = rimSilverMat, r = 0.34) => {
      coords.forEach(([wx, wy, wz]) => {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.24, 16), wheelTireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, wy, wz);
        group.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.58, 0.25, 12), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, wy, wz);
        group.add(rim);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.28, 0.26, 10), chromeMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(wx, wy, wz);
        group.add(hub);
      });
    };

    const createVehicle = (type) => {
      const g = new THREE.Group();
      if (type === 'bus') {
        const redMat = new THREE.MeshStandardMaterial({ color: 0xd63031, roughness: 0.4 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.6, 7.6), redMat);
        body.position.y = 2.2;
        body.castShadow = true;
        g.add(body);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.28, 7.64), rimYellowMat);
        stripe.position.y = 2.12;
        g.add(stripe);

        const upperWin = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.78, 6.8), winGlassMat);
        upperWin.position.y = 3.18;
        g.add(upperWin);
        const lowerWin = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.78, 6.8), winGlassMat);
        lowerWin.position.y = 1.45;
        g.add(lowerWin);

        const fWinUpper = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), winGlassMat);
        fWinUpper.position.set(0, 3.18, -3.82);
        fWinUpper.rotation.y = Math.PI;
        g.add(fWinUpper);
        const fWinLower = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), winGlassMat);
        fWinLower.position.set(0, 1.45, -3.82);
        fWinLower.rotation.y = Math.PI;
        g.add(fWinLower);
        const destSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.32), busDestMat);
        destSign.position.set(0, 2.12, -3.85);
        destSign.rotation.y = Math.PI;
        g.add(destSign);

        [-0.85, 0.85].forEach((x) => {
          const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), headLensMat);
          hl.position.set(x, 0.76, -3.82);
          g.add(hl);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.08), tailLensMat);
          tl.position.set(x, 0.82, 3.82);
          g.add(tl);
        });
        const fBump = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.18, 0.16), chromeMat);
        fBump.position.set(0, 0.45, -3.86);
        g.add(fBump);

        addWheels(g, [[-1.2, 0.42, -2.35], [1.2, 0.42, -2.35], [-1.2, 0.42, 2.35], [1.2, 0.42, 2.35]], rimSilverMat, 0.42);
        return { mesh: g, type, speed: 13 + Math.random() * 4 };
      } else if (type === 'auto') {
        const blackMat = new THREE.MeshStandardMaterial({ color: 0x151518, roughness: 0.35 });
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.6, 2.25), blackMat);
        base.position.set(0, 0.56, 0.1);
        base.castShadow = true;
        g.add(base);

        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.5), blackMat);
        nose.position.set(0, 0.66, -1.02);
        nose.rotation.x = -0.22;
        g.add(nose);
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), headLensMat);
        hl.position.set(0, 0.72, -1.28);
        g.add(hl);

        const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.78, 1.85), rimYellowMat);
        canopy.position.set(0, 1.24, 0.2);
        canopy.castShadow = true;
        g.add(canopy);
        const roofBevel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 1.72), rimYellowMat);
        roofBevel.position.set(0, 1.68, 0.2);
        g.add(roofBevel);
        const ws = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.06), winGlassMat);
        ws.position.set(0, 1.18, -0.74);
        ws.rotation.x = -0.14;
        g.add(ws);
        [-0.48, 0.48].forEach((x) => {
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.06), tailLensMat);
          tl.position.set(x, 0.65, 1.24);
          g.add(tl);
        });

        addWheels(g, [[0, 0.28, -1.02], [-0.68, 0.28, 0.8], [0.68, 0.28, 0.8]], rimYellowMat, 0.28);
        return { mesh: g, type, speed: 16 + Math.random() * 6 };
      } else {
        // Clean, solid Kaali-Peeli Sedan Taxi
        const blackMat = new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.26, metalness: 0.45 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.54, 4.05), blackMat);
        body.position.y = 0.56;
        body.castShadow = true;
        g.add(body);

        const hood = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.15), blackMat);
        hood.position.set(0, 0.86, -1.38);
        hood.rotation.x = 0.06;
        g.add(hood);
        const boot = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.14, 0.9), blackMat);
        boot.position.set(0, 0.85, 1.5);
        boot.rotation.x = -0.05;
        g.add(boot);

        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 1.88), winGlassMat);
        glass.position.set(0, 1.08, 0.08);
        g.add(glass);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 1.94), rimYellowMat);
        roof.position.set(0, 1.38, 0.08);
        roof.castShadow = true;
        g.add(roof);
        const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.07, 1.66), rimYellowMat);
        roofCap.position.set(0, 1.47, 0.08);
        g.add(roofCap);
        const taxiTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.18), taxiTopMat);
        taxiTop.position.set(0, 1.58, -0.2);
        g.add(taxiTop);

        const grille = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.08), chromeMat);
        grille.position.set(0, 0.62, -2.04);
        g.add(grille);
        [-0.68, 0.68].forEach((x) => {
          const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), headLensMat);
          hl.position.set(x, 0.68, -2.04);
          g.add(hl);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.07), tailLensMat);
          tl.position.set(x, 0.66, 2.04);
          g.add(tl);
        });
        const fBump = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 0.14), chromeMat);
        fBump.position.set(0, 0.36, -2.09);
        g.add(fBump);
        const rBump = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 0.14), chromeMat);
        rBump.position.set(0, 0.36, 2.09);
        g.add(rBump);

        addWheels(g, [[-0.84, 0.34, -1.32], [0.84, 0.34, -1.32], [-0.84, 0.34, 1.28], [0.84, 0.34, 1.28]], rimYellowMat, 0.34);
        return { mesh: g, type, speed: 18 + Math.random() * 6 };
      }
    };

    const types = ['bus', 'auto', 'taxi', 'auto', 'taxi'];
    for (let i = 0; i < 10; i++) {
      const type = types[i % types.length];
      const v = createVehicle(type);
      const axis = i % 2 === 0 ? 'z' : 'x';
      const road = (Math.floor(Math.random() * 5) - 2) * BLOCK_SIZE;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const laneOffset = dir === 1 ? -4.2 : 4.2;
      const posAlong = (Math.random() - 0.5) * 320;

      if (axis === 'z') {
        v.mesh.position.set(road + laneOffset, 0, posAlong);
        v.mesh.rotation.y = dir === 1 ? Math.PI : 0;
      } else {
        v.mesh.position.set(posAlong, 0, road - laneOffset);
        v.mesh.rotation.y = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
      }
      this.scene.add(v.mesh);
      this.traffic.push({
        ...v,
        axis,
        dir,
        baseRotY: v.mesh.rotation.y,
        vx: 0,
        vz: 0,
        spinVel: 0,
        hitCooldown: 0,
      });
    }
  }
}
