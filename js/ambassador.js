import * as THREE from 'three';

function makePlateTexture(text = 'MH-01-CR-1947') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f7c600';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = '#111';
  ctx.font = 'bold 26px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRickshawSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f7c600';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#111';
  ctx.font = '900 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RICKSHAW', 128, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAmbassadorTaxi() {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.35, metalness: 0.7 });
  const yellowPaint = new THREE.MeshStandardMaterial({ color: 0xf7c600, roughness: 0.32, metalness: 0.2 });
  const redPaint = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.45 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x16161b, roughness: 0.75, side: THREE.DoubleSide });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6eaf2, roughness: 0.15, metalness: 0.92 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.88 });

  // 1. Authentic Bicycle Frame Backbone (Head Tube, Top Tube, Down Tube, Seat Tube, Rear Stays, Chainring)
  const headTube = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), frameMat);
  headTube.position.set(0, 0.96, -1.16);
  headTube.rotation.x = -0.22;
  chassis.add(headTube);

  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.84, 8), frameMat);
  topTube.position.set(0, 1.0, -0.76);
  topTube.rotation.x = Math.PI / 2 + 0.05;
  chassis.add(topTube);

  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.92, 8), frameMat);
  downTube.position.set(0, 0.72, -0.82);
  downTube.rotation.x = 0.82;
  chassis.add(downTube);

  const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.68, 8), frameMat);
  seatTube.position.set(0, 0.78, -0.38);
  seatTube.rotation.x = -0.18;
  chassis.add(seatTube);

  // Rear axle + chainstay bars connecting bicycle to passenger carriage
  [-0.36, 0.36].forEach((x) => {
    const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 6), frameMat);
    stay.position.set(x * 0.6, 0.46, 0.15);
    stay.rotation.x = Math.PI / 2;
    stay.rotation.z = x > 0 ? -0.3 : 0.3;
    chassis.add(stay);
  });

  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.54, 8), chromeMat);
  rearAxle.rotation.z = Math.PI / 2;
  rearAxle.position.set(0, 0.44, 0.78);
  chassis.add(rearAxle);

  // Chainring + chain guard
  const chainRing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 14), chromeMat);
  chainRing.rotation.z = Math.PI / 2;
  chainRing.position.set(0.09, 0.44, -0.45);
  chassis.add(chainRing);

  // 2. Indian Cycle Rickshaw Passenger Carriage (Footrest, Side Panels, Red Cushion, Ribbed Folding Hood)
  // Step-in Footrest Board
  const footRest = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.07, 0.56), frameMat);
  footRest.position.set(0, 0.36, 0.25);
  chassis.add(footRest);

  const carriageFloor = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.09, 0.85), frameMat);
  carriageFloor.position.set(0, 0.52, 0.84);
  carriageFloor.castShadow = true;
  chassis.add(carriageFloor);

  // Yellow & Black Side Panels + Armrests + Curved Rear Mudguards over both rear wheels
  [-0.62, 0.62].forEach((x) => {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 0.92), yellowPaint);
    sidePanel.position.set(x, 0.84, 0.82);
    sidePanel.castShadow = true;
    chassis.add(sidePanel);

    const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.86), redPaint);
    armRest.position.set(x, 1.15, 0.78);
    chassis.add(armRest);

    // Curved mudguard arch over each rear wheel
    const mudguard = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.055, 6, 14, Math.PI),
      yellowPaint
    );
    mudguard.rotation.y = Math.PI / 2;
    mudguard.position.set(x > 0 ? 0.78 : -0.78, 0.45, 0.78);
    chassis.add(mudguard);
  });

  // Back Panel + Decorative Red & Yellow Trim
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.08), yellowPaint);
  backPanel.position.set(0, 0.9, 1.26);
  backPanel.castShadow = true;
  chassis.add(backPanel);

  // Red Padded Passenger Seat & Backrest
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.18, 0.64), redPaint);
  seatBase.position.set(0, 0.68, 0.82);
  chassis.add(seatBase);

  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.64, 0.15), redPaint);
  seatBack.position.set(0, 1.02, 1.14);
  seatBack.rotation.x = -0.14;
  chassis.add(seatBack);

  // Iconic Ribbed Accordion Folding Canopy Hood (3 curved ribs + yellow top + tassel fringe!)
  const hoodArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 1.32, 14, 1, false, 0, Math.PI),
    canopyMat
  );
  hoodArch.rotation.z = Math.PI / 2;
  hoodArch.position.set(0, 1.38, 0.75);
  hoodArch.castShadow = true;
  chassis.add(hoodArch);

  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.07, 0.82), yellowPaint);
  hoodTop.position.set(0, 2.02, 0.68);
  chassis.add(hoodTop);

  // 3 Chrome Accordion Ribs + Red Decorative Tassel Trim on Hood Front
  [-0.25, 0.1, 0.45].forEach((ang) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.022, 6, 14, Math.PI), chromeMat);
    rib.position.set(0, 1.38, 0.75 + Math.sin(ang) * 0.35);
    rib.rotation.x = ang;
    chassis.add(rib);
  });

  const fringe = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.04), redPaint);
  fringe.position.set(0, 1.92, 0.25);
  chassis.add(fringe);

  // RICKSHAW Roof Sign
  const taxiSignMat = new THREE.MeshStandardMaterial({
    map: makeRickshawSignTexture(),
    emissive: 0xf7c600,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.18), taxiSignMat);
  taxiSign.position.set(0, 2.16, 0.48);
  chassis.add(taxiSign);

  // Rear Number Plate & Tail Lights
  const plateMat = new THREE.MeshBasicMaterial({ map: makePlateTexture() });
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), plateMat);
  rearPlate.position.set(0, 0.76, 1.32);
  chassis.add(rearPlate);

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff1e1e,
    emissive: 0xaa0000,
    emissiveIntensity: 0.7,
  });
  [-0.48, 0.48].forEach((x) => {
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), tailMat);
    tail.position.set(x, 0.75, 1.31);
    chassis.add(tail);
  });

  // 3. Rickshaw Wallah (Driver) on Bicycle Saddle + Circular Pedaling Legs
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.32), frameMat);
  saddle.position.set(0, 1.12, -0.36);
  chassis.add(saddle);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf5f6fa, roughness: 0.8 });
  const gamchaMat = new THREE.MeshStandardMaterial({ color: 0xe84118, roughness: 0.75 });

  const riderTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.56, 8), shirtMat);
  riderTorso.position.set(0, 1.4, -0.44);
  riderTorso.rotation.x = 0.28;
  riderTorso.castShadow = true;
  chassis.add(riderTorso);

  const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.28), gamchaMat);
  gamcha.position.set(0, 1.65, -0.48);
  chassis.add(gamcha);

  const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), skinMat);
  riderHead.position.set(0, 1.84, -0.54);
  riderHead.castShadow = true;
  chassis.add(riderHead);

  // Arms reaching forward to curved handlebars
  [-0.24, 0.24].forEach((x) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.58, 6), skinMat);
    arm.position.set(x, 1.4, -0.78);
    arm.rotation.x = 1.18;
    chassis.add(arm);
  });

  // Pedaling Legs Pivot (rotates with wheel speed)
  const pedalPivot = new THREE.Group();
  pedalPivot.position.set(0, 0.44, -0.45);
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2f3640, roughness: 0.85 });
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.48, 6), pantsMat);
  leftLeg.position.set(-0.14, 0.2, 0.08);
  pedalPivot.add(leftLeg);
  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.48, 6), pantsMat);
  rightLeg.position.set(0.14, -0.2, -0.08);
  pedalPivot.add(rightLeg);
  chassis.add(pedalPivot);

  // 4. Steerable Front Bicycle Fork, Curved Mudguard, Swept Handlebars & Headlight
  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, 0.38, -1.28);
  root.add(frontPivot);

  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.88, 8), chromeMat);
  fork.position.set(0, 0.44, 0.06);
  fork.rotation.x = -0.18;
  frontPivot.add(fork);

  const frontMudguard = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.04, 6, 12, Math.PI * 0.8),
    yellowPaint
  );
  frontMudguard.rotation.y = Math.PI / 2;
  frontMudguard.rotation.z = 0.35;
  frontPivot.add(frontMudguard);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.9, 0.14);
  frontPivot.add(handlebar);

  [-0.34, 0.34].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 8), frameMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0.9, 0.16);
    frontPivot.add(grip);
  });

  const headlightLensMat = new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: 0xffe89e,
    emissiveIntensity: 1.4,
  });
  const headLamp = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), headlightLensMat);
  headLamp.position.set(0, 0.78, -0.04);
  frontPivot.add(headLamp);

  const headSpot = new THREE.SpotLight(0xfff1c4, 18, 48, Math.PI / 5.2, 0.45, 1.2);
  headSpot.position.set(0, 0.9, -1.35);
  const headTarget = new THREE.Object3D();
  headTarget.position.set(0, 0.1, -18);
  chassis.add(headSpot);
  chassis.add(headTarget);
  headSpot.target = headTarget;

  // 5. Spoked Bicycle Wheels (1 Front + 2 Rear)
  const wheels = [];
  const frontPivots = [frontPivot];

  function makeSpokedWheel(radius = 0.42) {
    const wGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.052, 8, 24), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.042, 0.022, 6, 24), chromeMat);
    rim.rotation.y = Math.PI / 2;
    wGroup.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 8), chromeMat);
    hub.rotation.z = Math.PI / 2;
    wGroup.add(hub);

    for (let s = 0; s < 8; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, radius * 1.85, 4), chromeMat);
      spoke.rotation.x = (s * Math.PI) / 8;
      wGroup.add(spoke);
    }
    return wGroup;
  }

  const frontWheel = makeSpokedWheel(0.38);
  frontPivot.add(frontWheel);
  wheels.push(frontWheel);

  [-0.78, 0.78].forEach((rx) => {
    const rw = makeSpokedWheel(0.44);
    rw.position.set(rx, 0.44, 0.78);
    root.add(rw);
    wheels.push(rw);
  });

  wheels.push(pedalPivot);

  return {
    root,
    chassis,
    wheels,
    frontPivots,
    taxiSignMat,
    tailMat,
    headSpot,
    headlightLensMat,
  };
}
