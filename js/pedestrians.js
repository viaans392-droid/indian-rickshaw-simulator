import * as THREE from 'three';
import { BLOCK_SIZE, SEA_EDGE_X, randomDestinationNear } from './city.js';

const ANGRY_SHOUTS = [
  'ANDHA HAI KYA?!',
  'AE HERO ROK GAADI!',
  'BAAP KA ROAD HAI?!',
  'CHAPPAL SE MARUNGA!',
  'MARNA HAI KYA RE?!',
  'ARRE O RICKSHAWWALE!',
  'RASH DRIVING BAND KAR!',
  'MUMBAI POLICE KO BULAO!',
  'BINA LICENSE KE CHALATA HAI?!',
  'ABEY O ROCKET KE HERO!',
  'MERA CHAI GIRA DIYA!',
  'FOOTPATH PE CHADHA DEGA KYA?!',
  'UTAR NEECHE, ABHI BATATA HOON!',
  'KYA RE STUNT HERO?!',
];

const FLYING_SHOUTS = [
  'MUMMY REEE!!',
  'ARRE UDD GAYA!!',
  'BACHAO!!',
  'HADDDI TOOT GAYI!!',
  'AAAI GAAA!!',
];

const SHIRT_COLORS = [0x3498db, 0xe67e22, 0x9b59b6, 0x1abc9c, 0xf1c40f, 0xe74c3c, 0xecf0f1, 0x2ecc71];
const SKIN_TONES = ['#8d5524', '#c68642', '#a5694f', '#704214'];
const PANTS_COLORS = [0x2c3e50, 0x1e272e, 0x3d3d3d, 0x4b4b4b];

function makeFaceTexture(skinHex, hasMustache = false, angry = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Skin base
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 128, 128);

  // Face center at u = 0.5 (x=64), v = 0.5 (y=64)
  // Eyes
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(50, 56, 7, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(78, 56, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(50, 56, 3.6, 0, Math.PI * 2);
  ctx.arc(78, 56, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  if (angry) {
    ctx.moveTo(41, 43); ctx.lineTo(57, 49);
    ctx.moveTo(87, 43); ctx.lineTo(71, 49);
  } else {
    ctx.moveTo(42, 46); ctx.lineTo(57, 45);
    ctx.moveTo(71, 45); ctx.lineTo(86, 46);
  }
  ctx.stroke();

  // Nose
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(64, 57);
  ctx.lineTo(62, 70);
  ctx.lineTo(67, 71);
  ctx.stroke();

  // Mustache
  if (hasMustache) {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(57, 77, 8, 3, -0.15, 0, Math.PI * 2);
    ctx.ellipse(71, 77, 8, 3, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth
  ctx.strokeStyle = angry ? '#7a0910' : '#4a1c1c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (angry) {
    ctx.fillStyle = '#5a080c';
    ctx.ellipse(64, 86, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.arc(64, 81, 8, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const FACE_CACHE = {};
function getFaceMaterial(skinHex, hasMustache, angry) {
  const key = `${skinHex}_${hasMustache ? 1 : 0}_${angry ? 1 : 0}`;
  if (!FACE_CACHE[key]) {
    FACE_CACHE[key] = new THREE.MeshStandardMaterial({
      map: makeFaceTexture(skinHex, hasMustache, angry),
      roughness: 0.65,
    });
  }
  return FACE_CACHE[key];
}

// Shared geometries for smooth performance across 150+ articulated humans
const GEO = {
  leg: new THREE.CylinderGeometry(0.075, 0.06, 0.68, 7),
  shoe: new THREE.BoxGeometry(0.13, 0.09, 0.22),
  torso: new THREE.CylinderGeometry(0.21, 0.18, 0.58, 8),
  neck: new THREE.CylinderGeometry(0.065, 0.075, 0.12, 6),
  head: new THREE.SphereGeometry(0.16, 10, 10),
  hair: new THREE.SphereGeometry(0.168, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
  arm: new THREE.CylinderGeometry(0.055, 0.045, 0.5, 6),
  hand: new THREE.SphereGeometry(0.055, 6, 6),
};

function createPersonMesh(shirtColor, skinHex, pantsColor, isPassenger = false, hasMustache = false) {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.7 });
  const calmFaceMat = getFaceMaterial(skinHex, hasMustache, false);
  const angryFaceMat = getFaceMaterial(skinHex, hasMustache, true);
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.8 });

  // Left & Right Legs (pivoted at hip y = 0.72)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.1, 0.72, 0);
  const leftLeg = new THREE.Mesh(GEO.leg, pantsMat);
  leftLeg.position.y = -0.34;
  leftLegPivot.add(leftLeg);
  const leftShoe = new THREE.Mesh(GEO.shoe, shoeMat);
  leftShoe.position.set(0, -0.68, 0.04);
  leftLegPivot.add(leftShoe);
  g.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.1, 0.72, 0);
  const rightLeg = new THREE.Mesh(GEO.leg, pantsMat);
  rightLeg.position.y = -0.34;
  rightLegPivot.add(rightLeg);
  const rightShoe = new THREE.Mesh(GEO.shoe, shoeMat);
  rightShoe.position.set(0, -0.68, 0.04);
  rightLegPivot.add(rightShoe);
  g.add(rightLegPivot);

  // Torso & Neck
  const torso = new THREE.Mesh(GEO.torso, shirtMat);
  torso.position.y = 1.03;
  torso.scale.set(1.08, 1, 0.72);
  g.add(torso);

  const neck = new THREE.Mesh(GEO.neck, skinMat);
  neck.position.y = 1.35;
  g.add(neck);

  // Head with Face Texture facing +Z + Hair
  const head = new THREE.Mesh(GEO.head, calmFaceMat);
  head.position.y = 1.52;
  head.rotation.y = -Math.PI / 2;
  g.add(head);

  const hair = new THREE.Mesh(GEO.hair, hairMat);
  hair.position.y = 1.54;
  hair.rotation.x = -0.15;
  g.add(hair);

  // Left & Right Arms (pivoted at shoulder y = 1.26)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.26, 1.26, 0);
  const leftArm = new THREE.Mesh(GEO.arm, shirtMat);
  leftArm.position.y = -0.22;
  leftArmPivot.add(leftArm);
  const leftHand = new THREE.Mesh(GEO.hand, skinMat);
  leftHand.position.y = -0.49;
  leftArmPivot.add(leftHand);
  g.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.26, 1.26, 0);
  const rightArm = new THREE.Mesh(GEO.arm, shirtMat);
  rightArm.position.y = -0.22;
  rightArmPivot.add(rightArm);
  const rightHand = new THREE.Mesh(GEO.hand, skinMat);
  rightHand.position.y = -0.49;
  rightArmPivot.add(rightHand);
  g.add(rightArmPivot);

  let ring = null;
  if (isPassenger) {
    ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.85, 20),
      new THREE.MeshBasicMaterial({ color: 0xf7c600, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    // Tall translucent yellow pickup beam so hailing passengers are unmistakable!
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.9, 10, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf7c600, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    beam.position.y = 5;
    g.add(beam);
  }

  return {
    mesh: g,
    head,
    calmFaceMat,
    angryFaceMat,
    torsoMat: shirtMat,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    ring,
    originalColor: shirtColor,
  };
}

export class PedestrianManager {
  constructor(scene, onShout, onHitPlayer) {
    this.scene = scene;
    this.onShout = onShout;
    this.onHitPlayer = onHitPlayer;
    this.peds = [];
    this.passengers = [];
    this.projectiles = [];

    this._spawnAmbientPeds();
    this._spawnHailingPassengers();
  }

  _randomSidewalkNear(tx, tz) {
    const roadX = Math.round((tx + (Math.random() - 0.5) * 140) / BLOCK_SIZE) * BLOCK_SIZE;
    const roadZ = Math.round((tz + (Math.random() - 0.5) * 140) / BLOCK_SIZE) * BLOCK_SIZE;
    const onVert = Math.random() < 0.5;
    const side = Math.random() < 0.5 ? 10.2 : -10.2;
    const blockOffset = Math.random() < 0.5 ? 40 : -40;
    const along = (Math.random() - 0.5) * 44;
    const x = onVert ? roadX + side : roadX + blockOffset + along;
    const z = onVert ? roadZ + blockOffset + along : roadZ + side;
    const minAlong = (onVert ? roadZ : roadX) + blockOffset - 24;
    const maxAlong = (onVert ? roadZ : roadX) + blockOffset + 24;
    return { x, z, onVert, minAlong, maxAlong };
  }

  _spawnAmbientPeds() {
    for (let i = 0; i < 150; i++) {
      const { x, z, onVert, minAlong, maxAlong } = this._randomSidewalkNear(0, 0);
      const color = SHIRT_COLORS[i % SHIRT_COLORS.length];
      const skin = SKIN_TONES[i % SKIN_TONES.length];
      const pants = PANTS_COLORS[i % PANTS_COLORS.length];
      const p = createPersonMesh(color, skin, pants, false, i % 3 === 0);
      p.mesh.position.set(x, 0, z);
      this.scene.add(p.mesh);

      this.peds.push({
        ...p,
        x,
        y: 0,
        z,
        onVert,
        minAlong,
        maxAlong,
        vx: onVert ? 0 : (Math.random() < 0.5 ? 1 : -1) * (1.5 + Math.random() * 0.8),
        vz: onVert ? (Math.random() < 0.5 ? 1 : -1) * (1.5 + Math.random() * 0.8) : 0,
        flying: false,
        flyVx: 0,
        flyVy: 0,
        flyVz: 0,
        spinX: 0,
        spinZ: 0,
        angry: false,
        angryTimer: 0,
        flankAngle: (i % 4) * (Math.PI / 2) + (Math.random() - 0.5) * 0.4,
        throwCooldown: 1 + Math.random(),
        meleeCooldown: 0,
        hitCooldown: 0,
      });
    }
  }

  _spawnHailingPassengers() {
    for (let i = 0; i < 10; i++) {
      // Place the very first passenger right ahead on the sidewalk so new players spot them immediately!
      const spot = i === 0 ? { x: 9.8, z: -12 } : this._randomSidewalkNear(0, 0);
      const p = createPersonMesh(0xf7c600, SKIN_TONES[i % SKIN_TONES.length], 0x1e272e, true);
      p.mesh.position.set(spot.x, 0, spot.z);
      this.scene.add(p.mesh);
      this.passengers.push({
        ...p,
        x: spot.x,
        z: spot.z,
        dest: randomDestinationNear(spot.x, spot.z),
        active: true,
        respawnTimer: 0,
      });
    }
  }

  respawnPassenger(p, taxiX = 0, taxiZ = 0, walkAway = false) {
    if (walkAway) {
      p.active = false;
      p.walkingAway = true;
      p.walkAwayTimer = 4.5;
      const dx = p.x - taxiX;
      const dz = p.z - taxiZ;
      const d = Math.max(0.2, Math.hypot(dx, dz));
      p.awayVx = (dx / d) * 2.8;
      p.awayVz = (dz / d) * 2.8;
      if (p.ring) p.ring.visible = false;
      p.rightArmPivot.rotation.z = 0;
      return;
    }
    p.active = false;
    p.walkingAway = false;
    p.mesh.visible = false;
    p.respawnTimer = 6;
    p._refX = taxiX;
    p._refZ = taxiZ;
  }

  getNearestPassenger(tx, tz, maxDist = 8.5) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.passengers) {
      if (!p.active) continue;
      const d = Math.hypot(p.x - tx, p.z - tz);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  _countAngry() {
    let n = 0;
    for (const p of this.peds) {
      if (p.angry) n++;
    }
    return n;
  }

  triggerAreaAggro(tx, tz, radius = 16, maxNew = 2) {
    let angryNow = this._countAngry();
    if (angryNow >= 4) return;
    let count = 0;
    for (const p of this.peds) {
      if (p.angry || p.flying) continue;
      const d = Math.hypot(p.x - tx, p.z - tz);
      if (d < radius) {
        this._makeAngry(p);
        count++;
        angryNow++;
        if (count >= maxNew || angryNow >= 4) break;
      }
    }
  }

  _makeAngry(p) {
    if (!p.angry && this._countAngry() >= 4) return;
    p.angry = true;
    p.angryTimer = 7.5;
    p.throwCooldown = 1.4 + Math.random() * 1.4;
    p.torsoMat.color.setHex(0xff2e2e);
    p.head.material = p.angryFaceMat;
    const quote = ANGRY_SHOUTS[Math.floor(Math.random() * ANGRY_SHOUTS.length)];
    this.onShout(p.x, p.z, quote, true);
  }

  _launchPed(p, taxiX, taxiZ, speedKmh) {
    p.flying = true;
    const dx = p.x - taxiX;
    const dz = p.z - taxiZ;
    const d = Math.max(0.2, Math.hypot(dx, dz));
    const power = Math.min(28, Math.max(11, speedKmh * 0.34));
    p.flyVx = (dx / d) * power + (Math.random() - 0.5) * 4;
    p.flyVy = 7.5 + Math.min(10, speedKmh * 0.11);
    p.flyVz = (dz / d) * power + (Math.random() - 0.5) * 4;
    p.spinX = (Math.random() < 0.5 ? 1 : -1) * (7 + Math.random() * 5);
    p.spinZ = (Math.random() - 0.5) * 9;
    const q = FLYING_SHOUTS[Math.floor(Math.random() * FLYING_SHOUTS.length)];
    this.onShout(p.x, p.z, q, true);
  }

  _throwStone(fromX, fromZ, targetX, targetZ) {
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: 0x7f8c8d, roughness: 0.9 })
    );
    stone.position.set(fromX, 1.5, fromZ);
    this.scene.add(stone);

    const dx = targetX - fromX;
    const dz = targetZ - fromZ;
    const dist = Math.max(1, Math.hypot(dx, dz));
    const speed = 22;

    this.projectiles.push({
      mesh: stone,
      vx: (dx / dist) * speed,
      vy: 4.5 + dist * 0.14,
      vz: (dz / dist) * speed,
      life: 2.2,
    });
  }

  update(dt, time, taxiX, taxiZ, speedKmh, rashness) {
    // 1. Update & stream hailing passengers
    for (const p of this.passengers) {
      if (p.walkingAway) {
        p.walkAwayTimer -= dt;
        p.x += p.awayVx * dt;
        p.z += p.awayVz * dt;
        p.mesh.position.set(p.x, 0, p.z);
        p.mesh.rotation.y = Math.atan2(p.awayVx, p.awayVz);
        const walkSwing = Math.sin(time * 9 + p.x) * 0.55;
        p.leftLegPivot.rotation.x = walkSwing;
        p.rightLegPivot.rotation.x = -walkSwing;
        p.leftArmPivot.rotation.x = -walkSwing * 0.7;
        p.rightArmPivot.rotation.x = walkSwing * 0.7;
        if (p.walkAwayTimer <= 0) {
          p.walkingAway = false;
          p.mesh.visible = false;
          p.respawnTimer = 3;
        }
        continue;
      }

      if (!p.active) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          const spot = this._randomSidewalkNear(taxiX, taxiZ);
          p.x = spot.x;
          p.z = spot.z;
          p.mesh.position.set(p.x, 0, p.z);
          p.dest = randomDestinationNear(taxiX, taxiZ);
          p.active = true;
          p.mesh.visible = true;
          if (p.ring) p.ring.visible = true;
          p.leftLegPivot.rotation.x = 0;
          p.rightLegPivot.rotation.x = 0;
          p.leftArmPivot.rotation.x = 0;
          p.rightArmPivot.rotation.x = 0;
        }
        continue;
      }

      if (Math.hypot(p.x - taxiX, p.z - taxiZ) > 220) {
        const spot = this._randomSidewalkNear(taxiX, taxiZ);
        p.x = spot.x;
        p.z = spot.z;
        p.mesh.position.set(p.x, 0, p.z);
        p.dest = randomDestinationNear(taxiX, taxiZ);
      }

      p.mesh.rotation.y = Math.atan2(taxiX - p.x, taxiZ - p.z);
      p.rightArmPivot.rotation.z = Math.PI * 0.78 + Math.sin(time * 9) * 0.35;
      if (p.ring) {
        const s = 1 + Math.sin(time * 4) * 0.1;
        p.ring.scale.set(s, s, 1);
      }
    }

    // 2. Update & stream ambient pedestrians + flying ragdolls + angry chasers
    for (const p of this.peds) {
      p.hitCooldown = Math.max(0, p.hitCooldown - dt);

      // Handle launched / flying NPCs!
      if (p.flying) {
        p.flyVy -= 22 * dt;
        p.x += p.flyVx * dt;
        p.y += p.flyVy * dt;
        p.z += p.flyVz * dt;
        p.mesh.rotation.x += p.spinX * dt;
        p.mesh.rotation.z += p.spinZ * dt;

        if (p.y <= 0) {
          p.y = 0;
          if (Math.abs(p.flyVy) > 5) {
            p.flyVy = -p.flyVy * 0.35;
            p.flyVx *= 0.55;
            p.flyVz *= 0.55;
          } else {
            // Landed! Stand back up & get angry
            p.flying = false;
            p.mesh.rotation.set(0, 0, 0);
            this._makeAngry(p);
          }
        }
        p.mesh.position.set(p.x, p.y, p.z);
        continue;
      }

      const dx = taxiX - p.x;
      const dz = taxiZ - p.z;
      const dist = Math.hypot(dx, dz);

      if (!p.angry && dist > 135) {
        const spot = this._randomSidewalkNear(taxiX, taxiZ);
        p.x = spot.x;
        p.z = spot.z;
        p.onVert = spot.onVert;
        p.minAlong = spot.minAlong;
        p.maxAlong = spot.maxAlong;
        p.vx = spot.onVert ? 0 : (Math.random() < 0.5 ? 1 : -1) * (1.5 + Math.random() * 0.8);
        p.vz = spot.onVert ? (Math.random() < 0.5 ? 1 : -1) * (1.5 + Math.random() * 0.8) : 0;
        p.mesh.position.set(p.x, 0, p.z);
        continue;
      }

      // Hit NPC -> Launch them flying into the air!
      if (dist < 2.1 && speedKmh > 10 && p.hitCooldown <= 0) {
        p.hitCooldown = 2.0;
        this._launchPed(p, taxiX, taxiZ, speedKmh);
        this.onHitPlayer('bump', p);
        continue;
      }

      // Only enrage on extreme rashness right next to them, and cap total chasers at 4
      if (!p.angry && dist < 6.5 && speedKmh > 68 && this._countAngry() < 4 && Math.random() < dt * 0.8) {
        this._makeAngry(p);
      }

      if (p.angry) {
        p.angryTimer -= dt;
        if (dist > 38 || p.angryTimer <= 0) {
          p.angry = false;
          p.torsoMat.color.setHex(p.originalColor);
          p.head.material = p.calmFaceMat;
          // Return smoothly to a proper sidewalk instead of walking in the middle of the road
          const spot = this._randomSidewalkNear(taxiX, taxiZ);
          p.x = spot.x;
          p.z = spot.z;
          p.onVert = spot.onVert;
          p.minAlong = spot.minAlong;
          p.maxAlong = spot.maxAlong;
          p.mesh.position.set(p.x, 0, p.z);
          continue;
        }

        // Flank around the rickshaw instead of bunching into one point
        const targetX = taxiX + Math.cos(p.flankAngle) * 2.3;
        const targetZ = taxiZ + Math.sin(p.flankAngle) * 2.3;
        const fdx = targetX - p.x;
        const fdz = targetZ - p.z;
        const fdist = Math.hypot(fdx, fdz);
        const chaseSpeed = 6.2;
        if (fdist > 0.6 && dist > 2.1) {
          p.x += (fdx / fdist) * chaseSpeed * dt;
          p.z += (fdz / fdist) * chaseSpeed * dt;
        }
        p.mesh.rotation.y = Math.atan2(dx, dz);

        // Running stride + telegraphed throw wind-up!
        const runSwing = Math.sin(time * 13 + p.x) * 0.75;
        p.leftLegPivot.rotation.x = runSwing;
        p.rightLegPivot.rotation.x = -runSwing;
        p.leftArmPivot.rotation.x = -runSwing * 0.9;

        p.throwCooldown -= dt;
        if (dist > 5 && dist < 24 && p.throwCooldown < 0.35 && p.throwCooldown > 0) {
          // Wind-up arm raised high so player can see & dodge!
          p.rightArmPivot.rotation.x = -2.3;
        } else if (speedKmh > 65) {
          // Shake fist in frustration when outrun by Nitro!
          p.rightArmPivot.rotation.x = -1.7 + Math.sin(time * 18) * 0.45;
        } else {
          p.rightArmPivot.rotation.x = runSwing * 0.9;
        }

        if (dist > 5 && dist < 24 && p.throwCooldown <= 0) {
          p.throwCooldown = 1.8 + Math.random() * 1.4;
          this._throwStone(p.x, p.z, taxiX, taxiZ);
        }

        p.meleeCooldown -= dt;
        if (dist <= 3.1 && speedKmh < 24 && p.meleeCooldown <= 0) {
          p.meleeCooldown = 1.1;
          this.onHitPlayer('melee', p);
          this.onShout(p.x, p.z, 'LO! PAKDO USKO!', true);
        }
      } else {
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        if (p.onVert) {
          if (p.z > p.maxAlong) { p.z = p.maxAlong; p.vz = -Math.abs(p.vz); }
          if (p.z < p.minAlong) { p.z = p.minAlong; p.vz = Math.abs(p.vz); }
        } else {
          if (p.x > p.maxAlong) { p.x = p.maxAlong; p.vx = -Math.abs(p.vx); }
          if (p.x < p.minAlong) { p.x = p.minAlong; p.vx = Math.abs(p.vx); }
        }
        p.mesh.rotation.y = Math.atan2(p.vx, p.vz);

        // Natural human walking stride
        const walkSwing = Math.sin(time * 6.5 + p.x + p.z) * 0.48;
        p.leftLegPivot.rotation.x = walkSwing;
        p.rightLegPivot.rotation.x = -walkSwing;
        p.leftArmPivot.rotation.x = -walkSwing * 0.7;
        p.rightArmPivot.rotation.x = walkSwing * 0.7;
      }

      p.mesh.position.set(p.x, 0, p.z);
    }

    // 3. Update thrown projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.vy -= 14 * dt;
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.y += pr.vy * dt;
      pr.mesh.position.z += pr.vz * dt;
      pr.mesh.rotation.x += 10 * dt;

      const hitDist = Math.hypot(pr.mesh.position.x - taxiX, pr.mesh.position.z - taxiZ);
      if (hitDist < 1.85 && pr.mesh.position.y < 1.9 && pr.mesh.position.y > 0.1) {
        this.onHitPlayer('stone', null);
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.life <= 0 || pr.mesh.position.y <= 0) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }
}
