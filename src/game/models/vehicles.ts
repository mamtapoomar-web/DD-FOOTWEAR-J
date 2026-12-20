import * as THREE from 'three';
import type { CarInfo } from '../types';

export interface VehicleInstance {
  info: CarInfo;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  headlightBeamL: THREE.SpotLight;
  headlightBeamR: THREE.SpotLight;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  roll: number;
  pitch: number;
}

export function createVehicle(info: CarInfo, shadowTex: THREE.Texture): VehicleInstance {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const isSports = info.modelType === 'sports';
  const isConv = info.modelType === 'convertible';
  const length = isSports ? 4.5 : isConv ? 4.35 : 4.85;
  const width = isSports ? 2.02 : isConv ? 2.05 : 1.98;
  const bodyHeight = isSports ? 0.56 : isConv ? 0.52 : 0.62;

  // Metallic clearcoat automotive paint
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: info.color,
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: info.accentColor,
    metalness: 0.65,
    roughness: 0.28,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0e1726',
    metalness: 0.2,
    roughness: 0.06,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.95,
    roughness: 0.14,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#17191d',
    roughness: 0.88,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#d4d8df',
    metalness: 0.92,
    roughness: 0.2,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fef3c7',
    emissiveIntensity: 0.35,
    roughness: 0.1,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.45,
    roughness: 0.15,
  });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 1.48, length * 1.24),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Lower chassis skirt
  const lowerChassis = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.22, length * 0.96),
    accentMat
  );
  lowerChassis.position.y = 0.34;
  lowerChassis.castShadow = true;
  bodyGroup.add(lowerChassis);

  // Sculpted main body hull (extruded side profile with bevel!)
  const shape = new THREE.Shape();
  shape.moveTo(-length / 2, 0.22);
  shape.lineTo(length / 2, 0.22);
  shape.lineTo(length / 2, isSports ? 0.56 : 0.64);
  shape.quadraticCurveTo(length / 2 - 0.3, bodyHeight + 0.35, length * 0.22, bodyHeight + 0.38);
  shape.lineTo(-length * 0.32, bodyHeight + 0.36);
  shape.lineTo(-length / 2 + 0.12, 0.62);
  shape.lineTo(-length / 2, 0.36);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.22,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  extrudeGeo.center();
  // Rotate so length aligns with +Z (forward)
  extrudeGeo.rotateY(-Math.PI / 2);

  const mainBody = new THREE.Mesh(extrudeGeo, paintMat);
  mainBody.position.y = 0.58;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  bodyGroup.add(mainBody);

  // Cabin / greenhouse
  if (!isConv) {
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.78, isSports ? 0.46 : 0.56, length * (isSports ? 0.44 : 0.52)),
      glassMat
    );
    cabin.position.set(0, 1.06, isSports ? -0.18 : -0.05);
    cabin.castShadow = true;
    const roofCap = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.74, 0.06, length * (isSports ? 0.32 : 0.42)),
      paintMat
    );
    roofCap.position.set(0, isSports ? 1.3 : 1.36, isSports ? -0.22 : -0.06);
    bodyGroup.add(cabin, roofCap);
  } else {
    // Convertible windshield + interior seats
    const ws = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 0.38, 0.12), glassMat);
    ws.position.set(0, 1.04, 0.48);
    ws.rotation.x = -0.58;
    const seatMat = new THREE.MeshStandardMaterial({ color: '#422006', roughness: 0.7 });
    const seatL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.45), seatMat);
    seatL.position.set(-0.42, 0.88, -0.18);
    const seatR = seatL.clone();
    seatR.position.x = 0.42;
    const rollHoop = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 8, 16, Math.PI), chromeMat);
    rollHoop.position.set(0, 0.92, -0.78);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, length * 0.92), accentMat);
    stripe.position.set(0, 0.935, 0.05);
    bodyGroup.add(ws, seatL, seatR, rollHoop, stripe);
  }

  // Front grille + splitter
  const grille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.6, 0.22, 0.1), chromeMat);
  grille.position.set(0, 0.46, length / 2 + 0.02);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, 0.06, 0.32), accentMat);
  splitter.position.set(0, 0.26, length / 2 - 0.02);
  bodyGroup.add(grille, splitter);

  // Rear spoiler for sports / convertible
  if (isSports || isConv) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.06, 0.34), accentMat);
    wing.position.set(0, 1.04, -length / 2 + 0.26);
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.14), accentMat);
    strutL.position.set(-0.52, 0.9, -length / 2 + 0.26);
    const strutR = strutL.clone();
    strutR.position.x = 0.52;
    bodyGroup.add(wing, strutL, strutR);
  }

  // Dual exhaust pipes
  const exhaustGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.22, 10);
  exhaustGeo.rotateX(Math.PI / 2);
  const exL = new THREE.Mesh(exhaustGeo, chromeMat);
  exL.position.set(-0.56, 0.3, -length / 2 - 0.04);
  const exR = exL.clone();
  exR.position.x = 0.56;
  bodyGroup.add(exL, exR);

  // Side mirrors
  const mirL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.14), paintMat);
  mirL.position.set(-width * 0.52, 0.92, 0.42);
  const mirR = mirL.clone();
  mirR.position.x = width * 0.52;
  bodyGroup.add(mirL, mirR);

  // Headlights & Taillights
  const hlGeo = new THREE.BoxGeometry(0.36, 0.14, 0.08);
  const hlL = new THREE.Mesh(hlGeo, headlightMat);
  hlL.position.set(-width * 0.34, 0.62, length / 2 + 0.03);
  const hlR = hlL.clone();
  hlR.position.x = width * 0.34;

  const tlGeo = new THREE.BoxGeometry(0.46, 0.12, 0.08);
  const tlL = new THREE.Mesh(tlGeo, taillightMat);
  tlL.position.set(-width * 0.32, 0.66, -length / 2 - 0.03);
  const tlR = tlL.clone();
  tlR.position.x = width * 0.32;
  bodyGroup.add(hlL, hlR, tlL, tlR);

  // Night headlight beams (intensity toggled by time of day)
  const beamL = new THREE.SpotLight(0xfff5d6, 0, 26, Math.PI / 6, 0.65, 1.4);
  beamL.position.set(-width * 0.34, 0.65, length / 2 + 0.15);
  beamL.target.position.set(-width * 0.34, 0.0, length / 2 + 12);
  const beamR = new THREE.SpotLight(0xfff5d6, 0, 26, Math.PI / 6, 0.65, 1.4);
  beamR.position.set(width * 0.34, 0.65, length / 2 + 0.15);
  beamR.target.position.set(width * 0.34, 0.0, length / 2 + 12);
  bodyGroup.add(beamL, beamL.target, beamR, beamR.target);

  // Wheels (4 composite tire + alloy rim assemblies)
  const wheels: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const wheelR = 0.36;
  const wheelW = 0.28;
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.64, wheelR * 0.64, wheelW + 0.03, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(wheelW + 0.045, wheelR * 1.15, 0.06);

  const positions: Array<[number, number, boolean]> = [
    [-width * 0.48, length * 0.31, true],
    [width * 0.48, length * 0.31, true],
    [-width * 0.48, -length * 0.31, false],
    [width * 0.48, -length * 0.31, false],
  ];

  positions.forEach(([wx, wz, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelR, wz);
    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    const spoke1 = new THREE.Mesh(spokeGeo, accentMat);
    const spoke2 = new THREE.Mesh(spokeGeo, accentMat);
    spoke2.rotation.x = Math.PI / 2;
    tire.add(rim, spoke1, spoke2);
    pivot.add(tire);
    group.add(pivot);
    wheels.push(tire);
    if (isFront) frontWheelPivots.push(pivot);
  });

  group.position.set(info.spawnX, 0, info.spawnZ);
  group.rotation.y = info.spawnRot;

  return {
    info,
    group,
    bodyGroup,
    wheels,
    frontWheelPivots,
    headlightMat,
    taillightMat,
    headlightBeamL: beamL,
    headlightBeamR: beamR,
    x: info.spawnX,
    z: info.spawnZ,
    yaw: info.spawnRot,
    speed: 0,
    steerAngle: 0,
    roll: 0,
    pitch: 0,
  };
}

// Iconic decorative Indian Auto-Rickshaw parked near the market / chai corner
export function createAutoRickshaw(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.45, metalness: 0.2 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.4, metalness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.78 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#93c5fd', roughness: 0.15, transparent: true, opacity: 0.6 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 3.0),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.55, 2.35), greenMat);
  base.position.y = 0.48;
  base.castShadow = true;

  const upper = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.72, 1.55), yellowMat);
  upper.position.set(0, 1.12, -0.35);
  upper.castShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 2.05), darkMat);
  roof.position.set(0, 1.54, -0.05);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.56, 0.06), glassMat);
  windshield.position.set(0, 1.12, 0.85);
  windshield.rotation.x = -0.18;

  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.4 })
  );
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 0.65, 1.2);

  const wGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12);
  wGeo.rotateZ(Math.PI / 2);
  const wF = new THREE.Mesh(wGeo, darkMat);
  wF.position.set(0, 0.24, 0.96);
  const wL = new THREE.Mesh(wGeo, darkMat);
  wL.position.set(-0.62, 0.24, -0.78);
  const wR = wL.clone();
  wR.position.x = 0.62;

  g.add(base, upper, roof, windshield, lamp, wF, wL, wR);
  return g;
}
