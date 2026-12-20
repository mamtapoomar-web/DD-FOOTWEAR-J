import * as THREE from 'three';
import type { FootwearCategory } from '../types';
import type { TextureLibrary } from '../textures';
import { createStaffNPC } from './divyanshu';
import { createAutoRickshaw } from './vehicles';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export interface InteractableSpot {
  id: string;
  x: number;
  z: number;
  radius: number;
  kind: 'footwear' | 'sit' | 'wardrobe' | 'npc';
  label: string;
  sublabel?: string;
  payload?: string;
  sitX?: number;
  sitZ?: number;
  sitYaw?: number;
}

export interface WorldRefs {
  group: THREE.Group;
  colliders: ColliderBox[];
  interactables: InteractableSpot[];
  slidingDoorL: THREE.Mesh;
  slidingDoorR: THREE.Mesh;
  signboardMat: THREE.MeshStandardMaterial;
  wallLogoMat: THREE.MeshStandardMaterial;
  mallSignMat: THREE.MeshStandardMaterial;
  chaiSignMat: THREE.MeshStandardMaterial;
  windowMaterials: THREE.MeshStandardMaterial[];
  streetLampBulbs: THREE.MeshStandardMaterial[];
  streetLights: THREE.PointLight[];
  showroomLights: THREE.PointLight[];
  fountainRings: THREE.Mesh[];
  npcUpdaters: Array<{ id: string; name: string; x: number; z: number; update: (t: number) => void }>;
  skyDomeMat: THREE.MeshBasicMaterial;
  roadMat: THREE.MeshStandardMaterial;
  showroomBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

function buildDisplayShoeMesh(category: FootwearCategory, color: string, soleColor: string): THREE.Group {
  const g = new THREE.Group();
  const upperMat = new THREE.MeshStandardMaterial({
    color,
    roughness: category === 'shoes' ? 0.28 : 0.62,
    metalness: category === 'shoes' ? 0.35 : 0.08,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.8 });

  if (category === 'sneakers') {
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.4), soleMat);
    sole.position.y = 0.038;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.32), upperMat);
    upper.position.set(0, 0.125, -0.02);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), upperMat);
    toe.scale.set(0.95, 0.6, 1.15);
    toe.position.set(0, 0.11, 0.14);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.11), soleMat);
    collar.position.set(0, 0.19, -0.1);
    g.add(sole, upper, toe, collar);
  } else if (category === 'shoes') {
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.38), soleMat);
    sole.position.y = 0.05;
    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.12, 8), soleMat);
    heel.position.set(0, 0.06, -0.13);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.09, 0.28), upperMat);
    body.position.set(0, 0.1, 0.04);
    const toe = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 10), upperMat);
    toe.rotation.x = Math.PI / 2;
    toe.scale.set(1, 1, 0.62);
    toe.position.set(0, 0.09, 0.21);
    g.add(sole, heel, body, toe);
  } else if (category === 'sandals') {
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.045, 0.39), soleMat);
    sole.position.y = 0.023;
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.03, 0.05), upperMat);
    s1.position.set(0, 0.068, 0.11);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.03, 0.05), upperMat);
    s2.position.set(0, 0.088, -0.02);
    const s3 = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.028, 0.04), upperMat);
    s3.position.set(0, 0.082, -0.14);
    g.add(sole, s1, s2, s3);
  } else {
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.4), soleMat);
    sole.position.y = 0.025;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.04, 0.14), upperMat);
    strap.position.set(0, 0.068, 0.04);
    g.add(sole, strap);
  }
  return g;
}

function addParkBench(
  parent: THREE.Group,
  colliders: ColliderBox[],
  interactables: InteractableSpot[],
  id: string,
  label: string,
  x: number,
  z: number,
  rotY: number,
  woodMat: THREE.Material,
  ironMat: THREE.Material
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.65), woodMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  seat.receiveShadow = true;

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.56, 0.1), woodMat);
  back.position.set(0, 0.86, -0.28);
  back.rotation.x = -0.14;
  back.castShadow = true;

  [-0.86, 0.86].forEach((lx) => {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.1), ironMat);
    legF.position.set(lx, 0.24, 0.24);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 0.1), ironMat);
    legB.position.set(lx, 0.46, -0.26);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.58), ironMat);
    arm.position.set(lx, 0.66, 0.0);
    g.add(legF, legB, arm);
  });

  g.add(seat, back);
  parent.add(g);

  const forwardX = Math.sin(rotY);
  const forwardZ = Math.cos(rotY);
  interactables.push({
    id,
    x: x + forwardX * 0.45,
    z: z + forwardZ * 0.45,
    radius: 2.2,
    kind: 'sit',
    label: `Sit on ${label}`,
    sublabel: 'Rest & admire the view',
    sitX: x + forwardX * 0.08,
    sitZ: z + forwardZ * 0.08,
    sitYaw: rotY,
  });

  const hx = Math.abs(Math.cos(rotY)) > 0.5 ? 1.1 : 0.4;
  const hz = Math.abs(Math.cos(rotY)) > 0.5 ? 0.4 : 1.1;
  colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz });
}

export function buildCityWorld(tex: TextureLibrary): WorldRefs {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const interactables: InteractableSpot[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const streetLampBulbs: THREE.MeshStandardMaterial[] = [];
  const streetLights: THREE.PointLight[] = [];
  const showroomLights: THREE.PointLight[] = [];
  const fountainRings: THREE.Mesh[] = [];
  const npcUpdaters: WorldRefs['npcUpdaters'] = [];

  // Shared materials
  const grassMat = new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 0.94, metalness: 0.02 });
  const roadMat = new THREE.MeshStandardMaterial({ map: tex.asphalt, roughness: 0.82, metalness: 0.06 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: tex.sidewalk, roughness: 0.85, metalness: 0.02 });
  const marbleMat = new THREE.MeshStandardMaterial({ map: tex.marble, roughness: 0.22, metalness: 0.14 });
  const plazaMat = new THREE.MeshStandardMaterial({ map: tex.plazaTile, roughness: 0.65, metalness: 0.05 });
  const concreteMat = new THREE.MeshStandardMaterial({ map: tex.warehouseConcrete, roughness: 0.88, metalness: 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.58, metalness: 0.08 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: '#f3ede2', roughness: 0.72, metalness: 0.04 });
  const burgundyMat = new THREE.MeshStandardMaterial({ color: '#451226', roughness: 0.46, metalness: 0.18 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.24, metalness: 0.88 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#272c35', roughness: 0.42, metalness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.36, metalness: 0.8 });
  const glassWallMat = new THREE.MeshPhysicalMaterial({
    color: '#cce7f5',
    metalness: 0.1,
    roughness: 0.08,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });

  // Back-side subtle gradient sky dome (no empty void!)
  const skyDomeMat = new THREE.MeshBasicMaterial({ color: '#8cc6f2', side: THREE.BackSide });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 16), skyDomeMat);
  group.add(skyDome);

  // Extended lush ground plane (320x320) so city blends into distant hills & fog
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Distant rolling green hills ring (natural outdoor perimeter!)
  const hillGeo = new THREE.ConeGeometry(28, 18, 9);
  const hillMat = new THREE.MeshStandardMaterial({ color: '#4a6e3e', roughness: 0.96, metalness: 0.0 });
  const hillMesh = new THREE.InstancedMesh(hillGeo, hillMat, 28);
  const dummy = new THREE.Object3D();
  const hillColor = new THREE.Color();
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.07;
    const dist = 115 + (i % 4) * 18;
    dummy.position.set(Math.cos(ang) * dist, 5.5, Math.sin(ang) * dist);
    const sx = 1.2 + (i % 5) * 0.32;
    const sy = 0.7 + (i % 3) * 0.45;
    dummy.scale.set(sx, sy, sx);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    hillMesh.setMatrixAt(i, dummy.matrix);
    hillColor.setHSL(0.28 + (i % 3) * 0.02, 0.24, 0.28 + (i % 4) * 0.04);
    hillMesh.setColorAt(i, hillColor);
  }
  hillMesh.computeBoundingSphere();
  group.add(hillMesh);

  // === ROAD NETWORK ===
  const addRoad = (w: number, d: number, x: number, z: number) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), roadMat);
    r.position.set(x, 0.025, z);
    r.receiveShadow = true;
    group.add(r);
  };
  // Main avenues
  addRoad(140, 14, 0, 0);     // East-West main avenue
  addRoad(14, 140, 0, 0);     // North-South main avenue
  // Outer ring road
  addRoad(132, 11, 0, -58);   // North ring
  addRoad(132, 11, 0, 58);    // South ring
  addRoad(11, 126, -58, 0);   // West ring
  addRoad(11, 126, 58, 0);    // East ring

  // Road dashed lane markings & zebra crossings
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 });
  const yellowLineMat = new THREE.MeshStandardMaterial({ color: '#f5b942', roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -1 });
  for (let x = -52; x <= 52; x += 6) {
    if (Math.abs(x) < 10) continue;
    const d1 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.26), yellowLineMat);
    d1.rotation.x = -Math.PI / 2;
    d1.position.set(x, 0.058, 0);
    group.add(d1);
  }
  for (let z = -52; z <= 52; z += 6) {
    if (Math.abs(z) < 10) continue;
    const d1 = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 3.2), yellowLineMat);
    d1.rotation.x = -Math.PI / 2;
    d1.position.set(0, 0.058, z);
    group.add(d1);
  }
  // Zebra crosswalks around central intersection
  for (let i = -5; i <= 5; i++) {
    const z1 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), stripeMat);
    z1.rotation.x = -Math.PI / 2;
    z1.position.set(i * 1.1, 0.058, -9.2);
    z1.rotation.z = Math.PI / 2;
    const z2 = z1.clone();
    z2.position.z = 9.2;
    group.add(z1, z2);
  }

  // Wide sandstone sidewalks framing the main avenue
  const addSidewalk = (w: number, d: number, x: number, z: number) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), sidewalkMat);
    sw.position.set(x, 0.045, z);
    sw.receiveShadow = true;
    group.add(sw);
  };
  addSidewalk(44, 3.6, -29, -8.8);
  addSidewalk(44, 3.6, 29, -8.8);
  addSidewalk(44, 3.6, -29, 8.8);
  addSidewalk(44, 3.6, 29, 8.8);

  // =========================================================================
  // 1. DD FOOTWEAR COMPANY — MASSIVE FLAGSHIP HEADQUARTERS (Enterable!)
  // =========================================================================
  const hqGroup = new THREE.Group();
  group.add(hqGroup);

  // Front granite plaza extending to the main avenue
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(44, 0.11, 18), plazaMat);
  plaza.position.set(0, 0.055, -17);
  plaza.receiveShadow = true;
  hqGroup.add(plaza);

  // Decorative Plaza Fountain (offset right of grand doors so driveway stays clear!)
  const fountainBase = new THREE.Group();
  fountainBase.position.set(11.5, 0.11, -16.5);
  const fRim = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.55, 24), creamWallMat);
  fRim.position.y = 0.275;
  fRim.castShadow = true;
  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.28, 2.28, 0.42, 24),
    new THREE.MeshPhysicalMaterial({ color: '#0ea5e9', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85 })
  );
  fWater.position.y = 0.34;
  const fSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.46, 1.85, 16), goldMat);
  fSpire.position.y = 1.0;
  const fBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.45, 0.34, 18), creamWallMat);
  fBowl.position.y = 1.4;
  fountainBase.add(fRim, fWater, fSpire, fBowl);

  // Animated water ripple rings
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.6 + i * 0.65, 0.04, 6, 24),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.58;
    fountainBase.add(ring);
    fountainRings.push(ring);
  }
  hqGroup.add(fountainBase);
  colliders.push({ minX: 8.8, maxX: 14.2, minZ: -19.2, maxZ: -13.8, label: 'Fountain' });

  // Marigold planter pots flanking entrance
  const addPlanter = (px: number, pz: number, flowerCol: string) => {
    const p = new THREE.Group();
    p.position.set(px, 0.11, pz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.52, 0.62, 10), burgundyMat);
    pot.position.y = 0.31;
    pot.castShadow = true;
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#2f6d37', roughness: 0.85 })
    );
    bush.position.y = 0.85;
    p.add(pot, bush);
    for (let f = 0; f < 5; f++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 7, 7),
        new THREE.MeshStandardMaterial({ color: flowerCol, roughness: 0.6 })
      );
      fl.position.set(Math.cos(f * 1.25) * 0.38, 1.15 + (f % 2) * 0.14, Math.sin(f * 1.25) * 0.38);
      p.add(fl);
    }
    hqGroup.add(p);
  };
  addPlanter(-5.2, -22.2, '#f59e0b');
  addPlanter(5.2, -22.2, '#f59e0b');
  addPlanter(-14.5, -22.2, '#ec4899');
  addPlanter(14.5, -22.2, '#ec4899');

  // HQ Main Showroom Floor (36m × 16m, marble) & Warehouse Floor (36m × 8m, concrete)
  const showroomFloor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 16), marbleMat);
  showroomFloor.position.set(0, 0.07, -32);
  showroomFloor.receiveShadow = true;
  hqGroup.add(showroomFloor);

  const warehouseFloor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 8), concreteMat);
  warehouseFloor.position.set(0, 0.07, -44);
  warehouseFloor.receiveShadow = true;
  hqGroup.add(warehouseFloor);

  // Exterior Architecture Shell
  const wallH = 7.8;
  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36.6, wallH, 0.6), creamWallMat);
  backWall.position.set(0, wallH / 2, -48);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  hqGroup.add(backWall);

  // Side walls with glass showroom bays
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, wallH, 24.4), creamWallMat);
  leftWall.position.set(-18, wallH / 2, -36);
  leftWall.castShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, wallH, 24.4), creamWallMat);
  rightWall.position.set(18, wallH / 2, -36);
  rightWall.castShadow = true;
  hqGroup.add(leftWall, rightWall);

  // Front glass facade left & right of 6.4m grand entrance
  const frontPillarL = new THREE.Mesh(new THREE.BoxGeometry(2.2, wallH, 1.2), burgundyMat);
  frontPillarL.position.set(-17, wallH / 2, -24);
  const frontPillarR = new THREE.Mesh(new THREE.BoxGeometry(2.2, wallH, 1.2), burgundyMat);
  frontPillarR.position.set(17, wallH / 2, -24);
  const doorPillarL = new THREE.Mesh(new THREE.BoxGeometry(1.1, wallH, 1.1), goldMat);
  doorPillarL.position.set(-3.8, wallH / 2, -24);
  const doorPillarR = new THREE.Mesh(new THREE.BoxGeometry(1.1, wallH, 1.1), goldMat);
  doorPillarR.position.set(3.8, wallH / 2, -24);
  const frontBaseL = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.85, 0.7), burgundyMat);
  frontBaseL.position.set(-10.2, 0.425, -24);
  const frontBaseR = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.85, 0.7), burgundyMat);
  frontBaseR.position.set(10.2, 0.425, -24);
  const frontGlassL = new THREE.Mesh(new THREE.BoxGeometry(12.4, wallH - 2.2, 0.16), glassWallMat);
  frontGlassL.position.set(-10.2, 4.1, -24);
  const frontGlassR = new THREE.Mesh(new THREE.BoxGeometry(12.4, wallH - 2.2, 0.16), glassWallMat);
  frontGlassR.position.set(10.2, 4.1, -24);
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(36.8, 1.8, 1.35), burgundyMat);
  frontHeader.position.set(0, wallH - 0.5, -24);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.42, 4.2), burgundyMat);
  canopy.position.set(0, 4.5, -21.9);
  canopy.castShadow = true;
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.16, 4.35), goldMat);
  canopyTrim.position.set(0, 4.3, -21.9);
  hqGroup.add(
    frontPillarL, frontPillarR, doorPillarL, doorPillarR,
    frontBaseL, frontBaseR, frontGlassL, frontGlassR,
    frontHeader, canopy, canopyTrim
  );

  // Automatic Sliding Glass Doors
  const doorFrameMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.48,
    roughness: 0.08,
    metalness: 0.1,
  });
  const slidingDoorL = new THREE.Mesh(new THREE.BoxGeometry(3.15, 4.1, 0.14), doorFrameMat);
  slidingDoorL.position.set(-1.6, 2.15, -24);
  const slidingDoorR = new THREE.Mesh(new THREE.BoxGeometry(3.15, 4.1, 0.14), doorFrameMat);
  slidingDoorR.position.set(1.6, 2.15, -24);
  const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.24), goldMat);
  handleL.position.set(1.25, 0, 0.06);
  const handleR = handleL.clone();
  handleR.position.x = -1.25;
  slidingDoorL.add(handleL);
  slidingDoorR.add(handleR);
  hqGroup.add(slidingDoorL, slidingDoorR);

  // Second story decorative upper facade + HUGE DD FOOTWEAR COMPANY signboard
  const upperBand = new THREE.Mesh(new THREE.BoxGeometry(37.4, 3.6, 25.0), creamWallMat);
  upperBand.position.set(0, wallH + 1.8, -36);
  upperBand.castShadow = true;
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(38.0, 0.45, 25.6), goldMat);
  roofTrim.position.set(0, wallH + 3.7, -36);
  hqGroup.add(upperBand, roofTrim);

  // HUGE illuminated signboard front face
  const signboardMat = new THREE.MeshStandardMaterial({
    map: tex.ddSignboard,
    emissiveMap: tex.ddSignboard,
    emissive: '#ffffff',
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(28.5, 5.4, 0.7), burgundyMat);
  signBack.position.set(0, wallH + 4.8, -23.4);
  signBack.castShadow = true;
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(27.8, 5.0), signboardMat);
  signFace.position.set(0, wallH + 4.8, -23.02);
  hqGroup.add(signBack, signFace);

  // Shared luxury interior materials
  const flutedWoodMat = new THREE.MeshStandardMaterial({ map: tex.flutedWood, roughness: 0.52, metalness: 0.1 });
  const rugMat = new THREE.MeshStandardMaterial({ map: tex.luxuryRug, roughness: 0.92, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1 });
  const warmLedMat = new THREE.MeshBasicMaterial({ color: '#fff3cf' });
  const velvetBurgMat = new THREE.MeshStandardMaterial({ color: '#5c122e', roughness: 0.88, metalness: 0.04 });
  const velvetCreamMat = new THREE.MeshStandardMaterial({ color: '#f2e8da', roughness: 0.85, metalness: 0.02 });
  const leatherDarkMat = new THREE.MeshStandardMaterial({ color: '#1c1816', roughness: 0.42, metalness: 0.12 });
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: '#266134', roughness: 0.72, metalness: 0.02 });

  // Helper: Indoor ceramic gold-rimmed potted plant
  const addIndoorPlant = (px: number, pz: number, scale = 1) => {
    const p = new THREE.Group();
    p.position.set(px, 0.14, pz);
    p.scale.setScalar(scale);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.68, 12), creamWallMat);
    pot.position.y = 0.34;
    pot.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 16), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.67;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.3, 8), woodMat);
    stem.position.y = 1.15;
    p.add(pot, rim, stem);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), plantLeafMat);
      leaf.scale.set(1.3, 0.38, 0.72);
      leaf.position.set(Math.cos(ang) * 0.35, 1.45 + (i % 2) * 0.32, Math.sin(ang) * 0.35);
      leaf.rotation.set(0.35, -ang, 0.35);
      p.add(leaf);
    }
    const topLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), plantLeafMat);
    topLeaf.position.y = 2.02;
    p.add(topLeaf);
    hqGroup.add(p);
  };

  // Helper: Designer multi-ring brass chandelier
  const addChandelier = (cx: number, cz: number) => {
    const ch = new THREE.Group();
    ch.position.set(cx, wallH - 0.1, cz);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 8), goldMat);
    rod.position.y = -0.68;
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.055, 8, 28), goldMat);
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.y = -1.35;
    const glowOuter = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.035, 6, 28), warmLedMat);
    glowOuter.rotation.x = Math.PI / 2;
    glowOuter.position.y = -1.4;
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 24), goldMat);
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.y = -1.62;
    const glowInner = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.028, 6, 24), warmLedMat);
    glowInner.rotation.x = Math.PI / 2;
    glowInner.position.y = -1.66;
    ch.add(rod, ringOuter, glowOuter, ringInner, glowInner);
    hqGroup.add(ch);
  };

  // Ornate royal carpet runner straight from grand sliding doors into showroom
  const runnerBorder = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.035, 9.2), goldMat);
  runnerBorder.position.set(0, 0.142, -28.6);
  const runner = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.04, 9.0), velvetBurgMat);
  runner.position.set(0, 0.146, -28.6);
  hqGroup.add(runnerBorder, runner);

  // Designer coffered dark-walnut ceiling beams + warm LED coves + 3 brass chandeliers
  const ceilingSlab = new THREE.Mesh(new THREE.BoxGeometry(36.2, 0.2, 24.2), creamWallMat);
  ceilingSlab.position.set(0, wallH, -36);
  hqGroup.add(ceilingSlab);
  [-12, -4, 4, 12].forEach((bx) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 16.0), woodMat);
    beam.position.set(bx, wallH - 0.18, -32);
    hqGroup.add(beam);
  });
  [-28, -34].forEach((bz) => {
    const cove = new THREE.Mesh(new THREE.BoxGeometry(34.5, 0.12, 0.26), warmLedMat);
    cove.position.set(0, wallH - 0.14, bz);
    hqGroup.add(cove);
  });
  addChandelier(-9.2, -31.0);
  addChandelier(0, -31.0);
  addChandelier(9.2, -31.0);

  // Showroom interior warm lighting (3 PointLights max for perf)
  [-10, 0, 10].forEach((lx) => {
    const pt = new THREE.PointLight(0xfff0cc, 26, 28, 1.35);
    pt.position.set(lx, wallH - 1.6, -32);
    hqGroup.add(pt);
    showroomLights.push(pt);
  });

  // Interior fluted marble & gold columns framing the main grand aisle
  [
    [-4.8, -26.8],
    [4.8, -26.8],
    [-4.8, -37.2],
    [4.8, -37.2],
  ].forEach(([cx, cz]) => {
    const colGroup = new THREE.Group();
    colGroup.position.set(cx, 0.14, cz);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 0.92), burgundyMat);
    base.position.y = 0.19;
    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.98), goldMat);
    baseTrim.position.y = 0.4;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, wallH - 0.9, 16), creamWallMat);
    shaft.position.y = (wallH - 0.2) / 2;
    shaft.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.96), goldMat);
    cap.position.y = wallH - 0.35;
    colGroup.add(base, baseTrim, shaft, cap);
    hqGroup.add(colGroup);
    colliders.push({ minX: cx - 0.48, maxX: cx + 0.48, minZ: cz - 0.48, maxZ: cz + 0.48 });
  });

  // Potted boutique plants at entrance & corners
  addIndoorPlant(-16.2, -25.6, 1.05);
  addIndoorPlant(16.2, -25.6, 1.05);
  addIndoorPlant(-5.9, -25.4, 0.82);
  addIndoorPlant(5.9, -25.4, 0.82);
  addIndoorPlant(-16.2, -38.4, 1.0);

  // HQ outer wall colliders (leaving wide front doorway x: -3.2..3.2 open!)
  colliders.push({ minX: -18.5, maxX: -3.2, minZ: -24.5, maxZ: -23.5 });
  colliders.push({ minX: 3.2, maxX: 18.5, minZ: -24.5, maxZ: -23.5 });
  colliders.push({ minX: -18.5, maxX: 18.5, minZ: -48.5, maxZ: -47.5 });
  colliders.push({ minX: -18.5, maxX: -17.5, minZ: -48.5, maxZ: -23.5 });
  colliders.push({ minX: 17.5, maxX: 18.5, minZ: -48.5, maxZ: -23.5 });

  // Warehouse partition wall at z = -40 (wide brass-framed archway x: -3..3 open!)
  const whWallL = new THREE.Mesh(new THREE.BoxGeometry(14.5, wallH, 0.45), creamWallMat);
  whWallL.position.set(-10.5, wallH / 2, -40);
  const whWallR = new THREE.Mesh(new THREE.BoxGeometry(14.5, wallH, 0.45), creamWallMat);
  whWallR.position.set(10.5, wallH / 2, -40);
  // Fluted walnut interior accent cladding on rear showroom wall
  const rearFeatureWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 6.6, 0.14), flutedWoodMat);
  rearFeatureWall.position.set(-10.5, 3.4, -39.72);
  const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(11.9, 6.85, 0.08), goldMat);
  rearFrame.position.set(-10.5, 3.4, -39.78);
  // Grand archway into warehouse
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.2, 0.65), burgundyMat);
  archTop.position.set(0, wallH - 1.1, -40);
  const archTrim = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.14, 0.72), goldMat);
  archTrim.position.set(0, wallH - 2.2, -40);
  const stockPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.15),
    new THREE.MeshStandardMaterial({ map: tex.stockroomSign, emissiveMap: tex.stockroomSign, emissive: '#ffffff', emissiveIntensity: 0.35 })
  );
  stockPlaque.position.set(0, wallH - 1.25, -39.65);
  hqGroup.add(whWallL, whWallR, rearFeatureWall, rearFrame, archTop, archTrim, stockPlaque);
  colliders.push({ minX: -18, maxX: -3.1, minZ: -40.3, maxZ: -39.7 });
  colliders.push({ minX: 3.1, maxX: 18, minZ: -40.3, maxZ: -39.7 });

  // Interior glowing DD FOOTWEAR centerpiece wall logo behind Reception
  const wallLogoMat = new THREE.MeshStandardMaterial({
    map: tex.ddWallLogo,
    emissiveMap: tex.ddWallLogo,
    emissive: '#ffffff',
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.2,
  });
  const logoBack = new THREE.Mesh(new THREE.BoxGeometry(7.9, 3.45, 0.16), goldMat);
  logoBack.position.set(-10.5, 4.45, -39.62);
  const logoPanel = new THREE.Mesh(new THREE.PlaneGeometry(7.55, 3.1), wallLogoMat);
  logoPanel.position.set(-10.5, 4.45, -39.52);
  hqGroup.add(logoBack, logoPanel);

  // --- LUXURY BACKLIT FOOTWEAR DISPLAY WALLS (Left & Right Boutique Walls!) ---
  const addWallRack = (
    wx: number,
    wz: number,
    rotY: number,
    signTex: THREE.Texture,
    category: FootwearCategory,
    palettes: Array<[string, string]>
  ) => {
    const rack = new THREE.Group();
    rack.position.set(wx, 0.14, wz);
    rack.rotation.y = rotY;

    const backing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 0.22), flutedWoodMat);
    backing.position.y = 2.6;
    const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(7.45, 5.4, 0.12), goldMat);
    goldBorder.position.set(0, 2.6, -0.08);
    // Top glowing category sign
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.05),
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: '#ffffff', emissiveIntensity: 0.45 })
    );
    signBoard.position.set(0, 4.65, 0.14);
    rack.add(goldBorder, backing, signBoard);

    // Base cabinet
    const baseCab = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.72, 0.88), burgundyMat);
    baseCab.position.set(0, 0.36, 0.44);
    const baseTop = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.08, 0.94), marbleMat);
    baseTop.position.set(0, 0.74, 0.44);
    rack.add(baseCab, baseTop);

    // 3 illuminated glass/acrylic shelves loaded with colorful 3D footwear!
    [1.45, 2.45, 3.45].forEach((sy, sIdx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.08, 0.62), marbleMat);
      shelf.position.set(0, sy, 0.36);
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.04, 0.06), warmLedMat);
      ledStrip.position.set(0, sy - 0.06, 0.16);
      rack.add(shelf, ledStrip);

      for (let i = 0; i < 4; i++) {
        const [col, sole] = palettes[(i + sIdx) % palettes.length];
        const shoe = buildDisplayShoeMesh(category, col, sole);
        shoe.position.set(-2.35 + i * 1.56, sy + 0.06, 0.38);
        shoe.rotation.y = Math.PI * 0.32;
        shoe.scale.setScalar(1.08);
        rack.add(shoe);
      }
    });

    hqGroup.add(rack);
  };

  // Left Wall: Sneakers Gallery & Sandals Gallery
  addWallRack(-17.4, -34.2, Math.PI / 2, tex.catSneakers, 'sneakers', [
    ['#f8fafc', '#f59e0b'],
    ['#e11d48', '#f8fafc'],
    ['#0d9488', '#0f172a'],
    ['#1d4ed8', '#e2e8f0'],
  ]);
  // Right Wall: Luxury Shoes & Heels Gallery
  addWallRack(17.4, -28.4, -Math.PI / 2, tex.catShoes, 'shoes', [
    ['#d97706', '#78350f'],
    ['#1e293b', '#334155'],
    ['#7e22ce', '#4c1d95'],
    ['#be185d', '#f5deb3'],
  ]);
  // Right rear showroom wall artwork beside office
  const artFrameL = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 3.2, 0.12),
    goldMat
  );
  artFrameL.position.set(6.2, 3.8, -39.65);
  const artFaceL = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 2.95),
    new THREE.MeshStandardMaterial({ map: tex.framedArt, roughness: 0.4 })
  );
  artFaceL.position.set(6.2, 3.8, -39.58);
  hqGroup.add(artFrameL, artFaceL);

  // --- UPGRADED RECEPTION DESK (Front-Left rear zone) ---
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-10.5, 0.14, -35.8);
  const deskMain = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.15, 1.15), flutedWoodMat);
  deskMain.position.y = 0.575;
  deskMain.castShadow = true;
  const deskKickGlow = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.08, 1.18), warmLedMat);
  deskKickGlow.position.y = 0.06;
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.14, 1.45), marbleMat);
  deskTop.position.y = 1.2;
  const deskRiser = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 0.36), burgundyMat);
  deskRiser.position.set(0, 1.38, 0.45);
  const deskGold = new THREE.Mesh(new THREE.BoxGeometry(6.08, 0.1, 0.08), goldMat);
  deskGold.position.set(0, 0.72, 0.58);
  // Reception monitor, keyboard & floral centerpiece
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.06), ironMat);
  monitor.position.set(-1.15, 1.62, -0.05);
  const screenGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.49),
    new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#f5b942', emissiveIntensity: 0.22 })
  );
  screenGlow.position.set(-1.15, 1.62, -0.01);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.48, 12), goldMat);
  vase.position.set(2.0, 1.5, 0.05);
  const bloom1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.6 }));
  bloom1.position.set(2.0, 1.85, 0.05);
  const bloom2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.6 }));
  bloom2.position.set(1.82, 1.78, 0.14);
  deskGroup.add(deskMain, deskKickGlow, deskTop, deskRiser, deskGold, monitor, screenGlow, vase, bloom1, bloom2);
  hqGroup.add(deskGroup);
  colliders.push({ minX: -13.6, maxX: -7.4, minZ: -36.55, maxZ: -35.05 });

  // Twin brass pendant lights suspended over Reception Desk
  [-12.2, -8.8].forEach((px) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.1, 6), ironMat);
    cord.position.set(px, wallH - 2.05, -35.8);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.34, 14, 1, true), goldMat);
    shade.position.set(px, wallH - 4.15, -35.8);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), warmLedMat);
    bulb.position.set(px, wallH - 4.25, -35.8);
    hqGroup.add(cord, shade, bulb);
  });

  // Receptionist NPC (Priya)
  const priya = createStaffNPC('Priya', 'Receptionist', '#be185d', '#1e293b', '#dfaa82', true, tex.radialShadow);
  priya.group.position.set(-10.5, 0.14, -37.3);
  hqGroup.add(priya.group);
  npcUpdaters.push({ id: 'priya', name: 'Priya Sharma', x: -10.5, z: -37.3, update: priya.update });
  interactables.push({
    id: 'npc-priya',
    x: -10.5,
    z: -34.2,
    radius: 2.8,
    kind: 'npc',
    label: 'Talk to Priya (Reception)',
    sublabel: 'Welcome to DD FOOTWEAR',
    payload: 'priya',
  });

  // --- LUXURY BOUTIQUE VANITY MIRROR & STYLING CORNER ---
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(-17.45, 0.14, -28.6);
  mirrorGroup.rotation.y = Math.PI / 2;
  const mFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 0.2), goldMat);
  mFrame.position.y = 1.8;
  const mGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 3.2),
    new THREE.MeshStandardMaterial({ color: '#eef2f6', metalness: 0.96, roughness: 0.05 })
  );
  mGlass.position.set(0, 1.8, 0.11);
  // Warm vertical LED beauty light bars flanking mirror
  const ledL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.1, 0.08), warmLedMat);
  ledL.position.set(-1.55, 1.8, 0.12);
  const ledR = ledL.clone();
  ledR.position.x = 1.55;
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 0.7), marbleMat);
  mBase.position.set(0, 0.09, 0.25);
  mirrorGroup.add(mFrame, mGlass, ledL, ledR, mBase);
  hqGroup.add(mirrorGroup);
  // Soft rug in front of styling mirror
  const mirrorRug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.8), rugMat);
  mirrorRug.rotation.x = -Math.PI / 2;
  mirrorRug.position.set(-15.5, 0.148, -28.6);
  hqGroup.add(mirrorRug);
  interactables.push({
    id: 'hq-wardrobe',
    x: -15.2,
    z: -28.6,
    radius: 2.6,
    kind: 'wardrobe',
    label: 'Customize Divyanshu',
    sublabel: 'DD FOOTWEAR Styling Mirror',
  });

  // --- 4 UPGRADED FOOTWEAR DISPLAY ISLANDS (Sneakers, Shoes, Sandals, Slippers) ---
  const displays: Array<{
    id: string;
    x: number;
    z: number;
    category: FootwearCategory;
    label: string;
    signTex: THREE.Texture;
    colors: Array<[string, string]>;
  }> = [
    {
      id: 'disp-sneakers',
      x: -7.5,
      z: -28.8,
      category: 'sneakers',
      label: 'Sneakers Collection',
      signTex: tex.catSneakers,
      colors: [['#f8fafc', '#f59e0b'], ['#e11d48', '#f8fafc'], ['#0d9488', '#0f172a']],
    },
    {
      id: 'disp-shoes',
      x: 7.5,
      z: -28.8,
      category: 'shoes',
      label: 'Luxury Shoes & Heels',
      signTex: tex.catShoes,
      colors: [['#d97706', '#78350f'], ['#1e293b', '#334155'], ['#7e22ce', '#4c1d95']],
    },
    {
      id: 'disp-sandals',
      x: -1.8,
      z: -34.2,
      category: 'sandals',
      label: 'Artisan Sandals',
      signTex: tex.catSandals,
      colors: [['#b45309', '#78350f'], ['#db2777', '#f5deb3'], ['#0f766e', '#d4af37']],
    },
    {
      id: 'disp-slippers',
      x: 1.8,
      z: -34.2,
      category: 'slippers',
      label: 'Comfort Slippers',
      signTex: tex.catSlippers,
      colors: [['#f5ebe0', '#a16207'], ['#1d4ed8', '#0f172a'], ['#ea580c', '#fef3c7']],
    },
  ];

  displays.forEach((d) => {
    const island = new THREE.Group();
    island.position.set(d.x, 0.14, d.z);
    // Glowing toe-kick plinth
    const glowBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.15), warmLedMat);
    glowBase.position.y = 0.04;
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.88, 1.4), creamWallMat);
    pedestal.position.y = 0.5;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.86, 0.09, 1.5), goldMat);
    trim.position.y = 0.94;
    const velvetTray = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.18, 0.95), velvetBurgMat);
    velvetTray.position.y = 1.07;
    const upperRiser = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.45), velvetCreamMat);
    upperRiser.position.set(0, 1.24, -0.14);

    // Compact brass placard mounted front center of island
    const placard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.42),
      new THREE.MeshStandardMaterial({ map: d.signTex, emissiveMap: d.signTex, emissive: '#ffffff', emissiveIntensity: 0.3 })
    );
    placard.position.set(0, 0.54, 0.72);
    island.add(glowBase, pedestal, trim, velvetTray, upperRiser, placard);

    d.colors.forEach(([col, sole], idx) => {
      const shoe = buildDisplayShoeMesh(d.category, col, sole);
      shoe.position.set(-1.0 + idx * 1.0, idx === 1 ? 1.35 : 1.17, idx === 1 ? -0.14 : 0.18);
      shoe.rotation.y = Math.PI * 0.2;
      shoe.scale.setScalar(1.3);
      island.add(shoe);
    });

    hqGroup.add(island);
    colliders.push({ minX: d.x - 1.92, maxX: d.x + 1.92, minZ: d.z - 0.78, maxZ: d.z + 0.78 });
    interactables.push({
      id: d.id,
      x: d.x,
      z: d.z + 1.35,
      radius: 2.6,
      kind: 'footwear',
      label: `Browse ${d.label}`,
      sublabel: 'DD FOOTWEAR Collection',
      payload: d.category,
    });
  });

  // --- LUXURY FITTING LOUNGE (Ornate rug, sofa, coffee table, round ottoman, floor lamp) ---
  const loungeRug = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.4), rugMat);
  loungeRug.rotation.x = -Math.PI / 2;
  loungeRug.position.set(-12.2, 0.148, -32.2);
  hqGroup.add(loungeRug);

  // Marble & gold coffee table in lounge
  const coffeeTable = new THREE.Group();
  coffeeTable.position.set(-11.2, 0.14, -32.2);
  const ctTop = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 20), marbleMat);
  ctTop.position.y = 0.46;
  const ctRim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.03, 6, 24), goldMat);
  ctRim.rotation.x = Math.PI / 2;
  ctRim.position.y = 0.46;
  const ctLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.44, 14), goldMat);
  ctLeg.position.y = 0.22;
  const ctVase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.28, 10), burgundyMat);
  ctVase.position.y = 0.64;
  coffeeTable.add(ctTop, ctRim, ctLeg, ctVase);
  hqGroup.add(coffeeTable);

  // Brass standing arc floor lamp beside lounge
  const flGroup = new THREE.Group();
  flGroup.position.set(-14.6, 0.14, -33.8);
  const flBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 14), goldMat);
  flBase.position.y = 0.04;
  const flPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.35, 8), goldMat);
  flPole.position.y = 1.2;
  const flShade = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.36, 14), warmLedMat);
  flShade.position.y = 2.4;
  flGroup.add(flBase, flPole, flShade);
  hqGroup.add(flGroup);

  // Sit-able royal velvet lounge sofa
  addParkBench(
    hqGroup, colliders, interactables,
    'sit-showroom-sofa', 'VIP Lounge Sofa',
    -13.5, -32.2, Math.PI / 2,
    velvetBurgMat,
    goldMat
  );

  // Round velvet try-on pouf ottoman near Shoes display
  const pouf = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.48, 20), velvetBurgMat);
  pouf.position.set(10.5, 0.38, -28.8);
  pouf.castShadow = true;
  const poufTrim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 20), goldMat);
  poufTrim.rotation.x = Math.PI / 2;
  poufTrim.position.set(10.5, 0.18, -28.8);
  hqGroup.add(pouf, poufTrim);
  interactables.push({
    id: 'sit-pouf',
    x: 10.5,
    z: -28.8,
    radius: 2.0,
    kind: 'sit',
    label: 'Sit on Try-On Pouf',
    sublabel: 'Test your footwear',
    sitX: 10.5,
    sitZ: -28.8,
    sitYaw: Math.PI / 2,
  });

  // Floor Stylist NPC (Neha)
  const neha = createStaffNPC('Neha', 'Stylist', '#0f766e', '#f5efe6', '#ecc2a0', true, tex.radialShadow);
  neha.group.position.set(4.6, 0.14, -31.8);
  neha.group.rotation.y = -0.6;
  hqGroup.add(neha.group);
  npcUpdaters.push({ id: 'neha', name: 'Neha Kulkarni', x: 4.6, z: -31.8, update: neha.update });
  interactables.push({
    id: 'npc-neha',
    x: 4.6,
    z: -31.8,
    radius: 2.4,
    kind: 'npc',
    label: 'Talk to Neha (Stylist)',
    sublabel: 'Footwear styling tips',
    payload: 'neha',
  });

  // --- EXECUTIVE OFFICE SUITE (Framed Glass Room, Rug, Desk, Chairs, Bookshelf, Art, Palm) ---
  const officeGlassFront = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.0, 0.14), glassWallMat);
  officeGlassFront.position.set(14.0, 2.1, -32.8);
  const officeGlassSide = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.0, 7.0), glassWallMat);
  officeGlassSide.position.set(8.2, 2.1, -36.3);
  // Matte gold architectural mullions framing the glass office
  [10.4, 14.0, 17.6].forEach((mx) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.1, 0.2), goldMat);
    m.position.set(mx, 2.15, -32.8);
    hqGroup.add(m);
  });
  const officeTopRail = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.18, 0.22), goldMat);
  officeTopRail.position.set(14.0, 4.15, -32.8);
  const officePlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.88),
    new THREE.MeshStandardMaterial({ map: tex.officeSign, emissiveMap: tex.officeSign, emissive: '#ffffff', emissiveIntensity: 0.35 })
  );
  officePlaque.position.set(14.0, 4.68, -32.75);
  hqGroup.add(officeGlassFront, officeGlassSide, officeTopRail, officePlaque);
  colliders.push({ minX: 10.4, maxX: 17.8, minZ: -32.95, maxZ: -32.65 });
  colliders.push({ minX: 8.1, maxX: 8.35, minZ: -39.6, maxZ: -34.8 });

  // Executive woven rug
  const officeRug = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2), rugMat);
  officeRug.rotation.x = -Math.PI / 2;
  officeRug.position.set(13.6, 0.148, -36.4);
  hqGroup.add(officeRug);

  // Executive Desk, Laptop, Lamp & Leather Chairs
  const execDesk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.82, 1.35), flutedWoodMat);
  execDesk.position.set(14.0, 0.55, -36.5);
  execDesk.castShadow = true;
  const execTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 1.5), marbleMat);
  execTop.position.set(14.0, 0.98, -36.5);
  const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.38), ironMat);
  laptop.position.set(14.0, 1.04, -36.4);
  const laptopScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.36, 0.03),
    new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.35 })
  );
  laptopScreen.position.set(14.0, 1.22, -36.58);
  const deskLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.36, 10), goldMat);
  deskLamp.position.set(12.8, 1.2, -36.55);
  // Leather executive chair behind desk
  const execSeat = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.16, 0.72), leatherDarkMat);
  execSeat.position.set(14.0, 0.62, -37.55);
  const execBack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.95, 0.16), leatherDarkMat);
  execBack.position.set(14.0, 1.12, -37.88);
  // Two visitor armchairs in front of desk
  [13.0, 15.0].forEach((cx) => {
    const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.62), velvetBurgMat);
    cSeat.position.set(cx, 0.38, -34.85);
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.12), velvetBurgMat);
    cBack.position.set(cx, 0.78, -34.58);
    hqGroup.add(cSeat, cBack);
  });
  // Executive bookshelf + framed art on back office wall
  const shelfUnit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 0.55), woodMat);
  shelfUnit.position.set(16.8, 1.94, -38.8);
  [1.0, 1.8, 2.6].forEach((sy, idx) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.42, 0.38),
      new THREE.MeshStandardMaterial({ color: idx === 0 ? '#be185d' : idx === 1 ? '#f5b942' : '#0f766e', roughness: 0.6 })
    );
    book.position.set(16.2 + idx * 0.6, sy + 0.18, -38.68);
    hqGroup.add(book);
  });
  hqGroup.add(execDesk, execTop, laptop, laptopScreen, deskLamp, execSeat, execBack, shelfUnit);
  addIndoorPlant(10.2, -38.5, 0.92);
  colliders.push({ minX: 12.2, maxX: 15.8, minZ: -37.25, maxZ: -35.75 });

  const rajesh = createStaffNPC('Rajesh', 'General Manager', '#1e3a8a', '#1e293b', '#cf9368', false, tex.radialShadow);
  rajesh.group.position.set(14.0, 0.14, -38.25);
  hqGroup.add(rajesh.group);
  npcUpdaters.push({ id: 'rajesh', name: 'Rajesh Verma', x: 14.0, z: -38.25, update: rajesh.update });
  interactables.push({
    id: 'npc-rajesh',
    x: 13.8,
    z: -35.0,
    radius: 2.6,
    kind: 'npc',
    label: 'Meet Rajesh (Manager)',
    sublabel: 'Executive Office',
    payload: 'rajesh',
  });

  // --- UPGRADED WAREHOUSE / STOCKROOM (z = -47.5..-40.5) ---
  const boxMat = new THREE.MeshStandardMaterial({ map: tex.shoeBox, roughness: 0.78 });
  // Overhead bright industrial LED strips in warehouse
  [-9, 0, 9].forEach((wlx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.28), warmLedMat);
    bar.position.set(wlx, wallH - 0.3, -44.0);
    hqGroup.add(bar);
  });

  const rackPositions = [-13.5, -8.5, 8.5, 13.5];
  rackPositions.forEach((rx) => {
    const rack = new THREE.Group();
    rack.position.set(rx, 0.14, -44.2);
    [-1.4, 1.4].forEach((px) => {
      [-0.75, 0.75].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.8, 0.12), steelMat);
        post.position.set(px, 2.4, pz);
        rack.add(post);
      });
    });
    [0.8, 2.2, 3.6].forEach((sy) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 1.7), steelMat);
      shelf.position.y = sy;
      rack.add(shelf);
      for (let bx = -0.95; bx <= 0.95; bx += 0.95) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.58, 1.12), boxMat);
        box.position.set(bx, sy + 0.34, 0);
        box.castShadow = true;
        rack.add(box);
      }
    });
    hqGroup.add(rack);
    colliders.push({ minX: rx - 1.55, maxX: rx + 1.55, minZ: -45.1, maxZ: -43.3 });
  });

  // Wooden shipping pallet stacked with DD FOOTWEAR cartons
  const pallet = new THREE.Group();
  pallet.position.set(-2.5, 0.14, -45.2);
  const pBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.8), woodMat);
  pBase.position.y = 0.08;
  pallet.add(pBase);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 0.72), boxMat);
      crate.position.set(-0.5 + i * 1.0, 0.48 + j * 0.62, 0);
      crate.castShadow = true;
      pallet.add(crate);
    }
  }
  hqGroup.add(pallet);
  colliders.push({ minX: -3.7, maxX: -1.3, minZ: -46.2, maxZ: -44.2 });

  // Warehouse Lead NPC (Aman)
  const aman = createStaffNPC('Aman', 'Warehouse Lead', '#b45309', '#334155', '#b47449', false, tex.radialShadow);
  aman.group.position.set(2.4, 0.14, -44.2);
  aman.group.rotation.y = -0.8;
  hqGroup.add(aman.group);
  npcUpdaters.push({ id: 'aman', name: 'Aman Patel', x: 2.4, z: -44.2, update: aman.update });
  interactables.push({
    id: 'npc-aman',
    x: 2.4,
    z: -44.2,
    radius: 2.6,
    kind: 'npc',
    label: 'Talk to Aman (Warehouse)',
    sublabel: 'DD FOOTWEAR Stock & Shipments',
    payload: 'aman',
  });

  // =========================================================================
  // 2. METRO SHOPPING MALL (East of HQ: x = 38, z = -34)
  // =========================================================================
  const mallGroup = new THREE.Group();
  mallGroup.position.set(38, 0, -34);
  group.add(mallGroup);

  const mallPlaza = new THREE.Mesh(new THREE.BoxGeometry(28, 0.1, 14), plazaMat);
  mallPlaza.position.set(0, 0.05, 13);
  mallPlaza.receiveShadow = true;
  mallGroup.add(mallPlaza);

  const mallWinMat = new THREE.MeshStandardMaterial({
    map: tex.windowFacade,
    emissive: '#ffcf87',
    emissiveIntensity: 0.0,
    roughness: 0.4,
  });
  windowMaterials.push(mallWinMat);

  const mallBody = new THREE.Mesh(
    new THREE.BoxGeometry(24, 14, 18),
    new THREE.MeshStandardMaterial({ color: '#c46c51', roughness: 0.65 })
  );
  mallBody.position.y = 7;
  mallBody.castShadow = true;
  mallBody.receiveShadow = true;
  const mallGlass = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 0.4), mallWinMat);
  mallGlass.position.set(0, 5.8, 9.05);
  const mallAwning = new THREE.Mesh(new THREE.BoxGeometry(25, 0.55, 3.2), new THREE.MeshStandardMaterial({ color: '#151c2c', roughness: 0.5 }));
  mallAwning.position.set(0, 4.2, 10.2);

  const mallSignMat = new THREE.MeshStandardMaterial({
    map: tex.mallSignboard,
    emissiveMap: tex.mallSignboard,
    emissive: '#ffffff',
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const mallSign = new THREE.Mesh(new THREE.BoxGeometry(15, 3.4, 0.5), mallSignMat);
  mallSign.position.set(0, 12.2, 9.35);
  mallGroup.add(mallBody, mallGlass, mallAwning, mallSign);
  colliders.push({ minX: 25.8, maxX: 50.2, minZ: -43.2, maxZ: -24.8, label: 'Metro Mall' });

  addParkBench(group, colliders, interactables, 'sit-mall-1', 'Mall Plaza Bench', 31, -18.5, 0, woodMat, ironMat);
  addParkBench(group, colliders, interactables, 'sit-mall-2', 'Mall Plaza Bench', 45, -18.5, 0, woodMat, ironMat);

  // =========================================================================
  // 3. SHANTI CENTRAL PARK (South-West: x = -34, z = 34)
  // =========================================================================
  const parkGroup = new THREE.Group();
  parkGroup.position.set(-34, 0, 34);
  group.add(parkGroup);

  const parkBorder = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 36), sidewalkMat);
  parkBorder.position.y = 0.04;
  parkBorder.receiveShadow = true;
  const parkLawn = new THREE.Mesh(new THREE.BoxGeometry(32, 0.16, 32), grassMat);
  parkLawn.position.y = 0.05;
  parkLawn.receiveShadow = true;
  const pathH = new THREE.Mesh(new THREE.BoxGeometry(32, 0.18, 3.6), plazaMat);
  pathH.position.y = 0.06;
  const pathV = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 32), plazaMat);
  pathV.position.y = 0.06;
  parkGroup.add(parkBorder, parkLawn, pathH, pathV);

  // Central sandstone gazebo / pavilion
  const gazBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.45, 8), creamWallMat);
  gazBase.position.y = 0.25;
  const gazRoof = new THREE.Mesh(new THREE.ConeGeometry(5.0, 2.8, 8), new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.7 }));
  gazRoof.position.y = 4.6;
  gazRoof.castShadow = true;
  parkGroup.add(gazBase, gazRoof);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.2, 8), creamWallMat);
    col.position.set(Math.cos(a) * 3.6, 1.9, Math.sin(a) * 3.6);
    col.castShadow = true;
    parkGroup.add(col);
  }

  addParkBench(group, colliders, interactables, 'sit-park-1', 'Park Bench', -39.5, 31.2, Math.PI / 2, woodMat, ironMat);
  addParkBench(group, colliders, interactables, 'sit-park-2', 'Park Bench', -28.5, 36.8, -Math.PI / 2, woodMat, ironMat);
  addParkBench(group, colliders, interactables, 'sit-park-3', 'Park Bench', -34, 24.5, 0, woodMat, ironMat);

  // =========================================================================
  // 4. RESIDENTIAL COLONY — GULMOHAR VILLAS (South-East: x = 22..46, z = 22..46)
  // =========================================================================
  const villaColors = ['#f6efe4', '#f4d9c6', '#d8e2dc', '#ede0d4', '#e8d6cb', '#d8eaf2'];
  const roofColors = ['#9a3412', '#475569', '#701a3a', '#1e3a8a'];
  const houseSpecs = [
    { x: 24, z: 26, w: 10, d: 9, h: 7.5, ci: 0, ri: 0 },
    { x: 40, z: 26, w: 11, d: 9.5, h: 10.5, ci: 1, ri: 2 },
    { x: 24, z: 42, w: 10.5, d: 9.5, h: 9.0, ci: 2, ri: 1 },
    { x: 40, z: 42, w: 11, d: 9.5, h: 12.2, ci: 3, ri: 3 },
    { x: -34, z: -34, w: 18, d: 14, h: 11.5, ci: 4, ri: 0 }, // West apartment complex
  ];
  houseSpecs.forEach((hs, idx) => {
    const hMat = new THREE.MeshStandardMaterial({ color: villaColors[hs.ci % villaColors.length], roughness: 0.72 });
    const winMat = new THREE.MeshStandardMaterial({
      map: tex.windowFacade,
      emissive: '#ffd28c',
      emissiveIntensity: 0.0,
      roughness: 0.45,
    });
    windowMaterials.push(winMat);

    const hGroup = new THREE.Group();
    hGroup.position.set(hs.x, 0, hs.z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(hs.w, hs.h, hs.d), hMat);
    body.position.y = hs.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const winOverlay = new THREE.Mesh(new THREE.BoxGeometry(hs.w + 0.12, hs.h - 2.0, hs.d + 0.12), winMat);
    winOverlay.position.y = hs.h / 2 + 0.5;
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(hs.w + 0.6, 0.7, hs.d + 0.6),
      new THREE.MeshStandardMaterial({ color: roofColors[hs.ri % roofColors.length], roughness: 0.62 })
    );
    parapet.position.y = hs.h + 0.35;
    // Iconic Indian rooftop water tank
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 1.5, 12),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 })
    );
    tank.position.set(hs.w * 0.25, hs.h + 1.35, -hs.d * 0.2);
    // Gate awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.25, 1.6),
      new THREE.MeshStandardMaterial({ color: roofColors[idx % roofColors.length], roughness: 0.55 })
    );
    awning.position.set(0, 2.8, -hs.d / 2 - 0.8);

    hGroup.add(body, winOverlay, parapet, tank, awning);
    group.add(hGroup);
    colliders.push({
      minX: hs.x - hs.w / 2 - 0.3,
      maxX: hs.x + hs.w / 2 + 0.3,
      minZ: hs.z - hs.d / 2 - 0.3,
      maxZ: hs.z + hs.d / 2 + 0.3,
    });
  });

  // =========================================================================
  // 5. MASALA CHAI CORNER & AUTO-RICKSHAW (x = 13.5, z = 14)
  // =========================================================================
  const chaiGroup = new THREE.Group();
  chaiGroup.position.set(13.5, 0, 14);
  const chaiBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 4.2), plazaMat);
  chaiBase.position.y = 0.06;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 1.2), woodMat);
  counter.position.set(0, 0.62, -0.8);
  counter.castShadow = true;
  const chaiRoof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 3.6), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.6 }));
  chaiRoof.position.set(0, 3.1, -0.3);
  chaiRoof.castShadow = true;
  const chaiSignMat = new THREE.MeshStandardMaterial({
    map: tex.chaiSignboard,
    emissiveMap: tex.chaiSignboard,
    emissive: '#ffffff',
    emissiveIntensity: 0.25,
  });
  const chaiSign = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 0.16), chaiSignMat);
  chaiSign.position.set(0, 3.7, 1.25);
  [-2.0, 2.0].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 8), ironMat);
    p.position.set(px, 1.6, -1.7);
    const p2 = p.clone();
    p2.position.z = 1.1;
    chaiGroup.add(p, p2);
  });
  chaiGroup.add(chaiBase, counter, chaiRoof, chaiSign);
  group.add(chaiGroup);
  colliders.push({ minX: 11.4, maxX: 15.6, minZ: 12.5, maxZ: 14.0 });
  addParkBench(group, colliders, interactables, 'sit-chai', 'Chai Corner Bench', 13.5, 16.5, 0, woodMat, ironMat);

  // Iconic Indian Auto-Rickshaw parked beside Chai Corner
  const auto = createAutoRickshaw(tex.radialShadow);
  auto.position.set(18.5, 0, 12.2);
  auto.rotation.y = -Math.PI * 0.48;
  group.add(auto);
  colliders.push({ minX: 17.2, maxX: 19.8, minZ: 11.2, maxZ: 13.2 });

  // =========================================================================
  // 6. STREET LAMPS & TREES (InstancedMesh with tint variation)
  // =========================================================================
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fde68a',
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  streetLampBulbs.push(lampBulbMat);

  const lampCoords: Array<[number, number, boolean]> = [
    [-20, -8.5, true],
    [-8, -8.5, false],
    [8, -8.5, false],
    [22, -8.5, true],
    [-20, 8.5, false],
    [22, 8.5, false],
    [-8.5, 22, false],
    [8.5, 22, true],
    [-34, 48, false],
    [34, -18, false],
  ];
  lampCoords.forEach(([lx, lz, addPoint]) => {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 5.4, 8), ironMat);
    pole.position.y = 2.7;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), ironMat);
    arm.position.set(0, 5.3, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampBulbMat);
    bulb.position.set(0, 5.1, 0);
    lamp.add(pole, arm, bulb);
    group.add(lamp);
    if (addPoint) {
      const pl = new THREE.PointLight(0xffcf75, 0, 26, 1.5);
      pl.position.set(lx, 5.0, lz);
      group.add(pl);
      streetLights.push(pl);
    }
  });

  // Instanced Indian Neem & Banyan Trees around city blocks, park, and outer ring
  const treePositions: Array<[number, number, number]> = [
    // Park grove
    [-46, 22, 1.15], [-46, 34, 1.0], [-46, 45, 1.25],
    [-24, 22, 0.95], [-23, 45, 1.1], [-34, 47, 1.05],
    [-41, 24, 0.85], [-27, 29, 0.9], [-42, 41, 1.0],
    // Boulevard trees
    [-25, -13, 0.95], [-46, -13, 1.1], [21, -13, 0.9], [50, -13, 1.05],
    [-25, 13, 0.95], [-46, 13, 1.05], [50, 13, 1.0],
    // Residential gardens
    [16, 26, 0.85], [32, 34, 0.9], [48, 34, 1.1], [32, 49, 1.0],
    // Outer ring lush perimeter
    [-68, -42, 1.4], [-68, -14, 1.3], [-68, 18, 1.45], [-68, 46, 1.3],
    [68, -44, 1.35], [68, -12, 1.25], [68, 22, 1.4], [68, 48, 1.35],
    [-42, -68, 1.3], [-10, -68, 1.4], [24, -68, 1.3], [52, -68, 1.45],
    [-44, 68, 1.35], [-12, 68, 1.25], [22, 68, 1.4], [52, 68, 1.3],
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.6, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
  const canopyGeo = new THREE.DodecahedronGeometry(2.4, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86, metalness: 0.0 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
  trunks.castShadow = true;
  canopies.castShadow = true;
  canopies.receiveShadow = true;

  const tColor = new THREE.Color();
  treePositions.forEach(([tx, tz, sc], i) => {
    dummy.position.set(tx, 1.8 * sc, tz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.5 * sc, tz);
    dummy.scale.set(sc * (0.95 + (i % 3) * 0.12), sc * 0.88, sc * (0.95 + ((i + 1) % 3) * 0.12));
    dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);
    tColor.setHSL(0.27 + (i % 4) * 0.025, 0.44, 0.28 + (i % 3) * 0.06);
    canopies.setColorAt(i, tColor);
  });
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  group.add(trunks, canopies);

  return {
    group,
    colliders,
    interactables,
    slidingDoorL,
    slidingDoorR,
    signboardMat,
    wallLogoMat,
    mallSignMat,
    chaiSignMat,
    windowMaterials,
    streetLampBulbs,
    streetLights,
    showroomLights,
    fountainRings,
    npcUpdaters,
    skyDomeMat,
    roadMat,
    showroomBounds: { minX: -18, maxX: 18, minZ: -48, maxZ: -24 },
  };
}
