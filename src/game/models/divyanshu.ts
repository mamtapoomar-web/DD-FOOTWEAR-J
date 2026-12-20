import * as THREE from 'three';
import type { CharacterCustomization, FootwearCategory } from '../types';

export interface ArticulatedCharacter {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hairGroup: THREE.Group;
  ponytailPivot: THREE.Group;
  applyCustomization: (c: CharacterCustomization) => void;
  updateAnimation: (
    dt: number,
    mode: 'idle' | 'walk' | 'run' | 'jump' | 'sit',
    elapsed: number
  ) => void;
  setShadowTexture: (tex: THREE.Texture) => void;
}

function buildShoeGeometry(category: FootwearCategory, color: string, soleColor: string): THREE.Group {
  const g = new THREE.Group();
  const upperMat = new THREE.MeshStandardMaterial({
    color,
    roughness: category === 'shoes' ? 0.28 : 0.65,
    metalness: category === 'shoes' ? 0.25 : 0.05,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.85, metalness: 0.05 });

  if (category === 'sneakers') {
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.24), soleMat);
    sole.position.set(0, 0.022, 0.03);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.065, 0.19), upperMat);
    upper.position.set(0, 0.072, 0.015);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), upperMat);
    toe.scale.set(0.95, 0.6, 1.15);
    toe.position.set(0, 0.062, 0.11);
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.04), soleMat);
    tongue.position.set(0, 0.11, 0.02);
    tongue.rotation.x = 0.25;
    g.add(sole, upper, toe, tongue);
  } else if (category === 'shoes') {
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.025, 0.23), soleMat);
    sole.position.set(0, 0.02, 0.035);
    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.065, 8), soleMat);
    heel.position.set(0, 0.032, -0.05);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.052, 0.16), upperMat);
    upper.position.set(0, 0.058, 0.05);
    const toe = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.09, 10), upperMat);
    toe.rotation.x = Math.PI / 2;
    toe.scale.set(0.98, 1, 0.65);
    toe.position.set(0, 0.05, 0.14);
    g.add(sole, heel, upper, toe);
  } else if (category === 'sandals') {
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.026, 0.235), soleMat);
    sole.position.set(0, 0.013, 0.03);
    const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.018, 0.03), upperMat);
    strap1.position.set(0, 0.042, 0.085);
    const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.02, 0.03), upperMat);
    strap2.position.set(0, 0.06, -0.01);
    const heelStrap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.02), upperMat);
    heelStrap.position.set(0, 0.055, -0.07);
    g.add(sole, strap1, strap2, heelStrap);
  } else {
    // slippers / chappals
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.24), soleMat);
    sole.position.set(0, 0.014, 0.03);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.026, 0.085), upperMat);
    band.position.set(0, 0.042, 0.045);
    g.add(sole, band);
  }
  return g;
}

export function createDivyanshuCharacter(initial: CharacterCustomization): ArticulatedCharacter {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Soft contact shadow disc
  const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  root.add(shadowDisc);

  // Materials (mutated dynamically on customization change)
  const skinMat = new THREE.MeshStandardMaterial({ color: initial.skinTone, roughness: 0.62, metalness: 0.02 });
  const primaryMat = new THREE.MeshStandardMaterial({ color: initial.primaryColor, roughness: 0.58, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: initial.accentColor, roughness: 0.34, metalness: 0.55 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.72, metalness: 0.04 });
  const hairMat = new THREE.MeshStandardMaterial({ color: initial.hairColor, roughness: 0.42, metalness: 0.14 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1a1210', roughness: 0.15, metalness: 0.2 });
  const lipMat = new THREE.MeshStandardMaterial({ color: '#c4455e', roughness: 0.35, metalness: 0.05 });

  // Torso sculpted silhouette using LatheGeometry
  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.135, 0.18),
    new THREE.Vector2(0.145, 0.32),
    new THREE.Vector2(0.175, 0.44),
    new THREE.Vector2(0.095, 0.52),
    new THREE.Vector2(0.045, 0.55),
    new THREE.Vector2(0.0, 0.55),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 16), primaryMat);
  torso.position.y = 0.88;
  torso.scale.set(1.05, 1.0, 0.76);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Decorative outfit skirt/kurti lower panel & border
  const skirtGroup = new THREE.Group();
  bodyPivot.add(skirtGroup);

  const kurtiSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.24, 0.44, 16, 1, false), primaryMat);
  kurtiSkirt.scale.set(1.04, 1, 0.8);
  kurtiSkirt.position.y = 0.76;
  kurtiSkirt.castShadow = true;

  const kurtiBorder = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.244, 0.05, 16), accentMat);
  kurtiBorder.scale.set(1.04, 1, 0.8);
  kurtiBorder.position.y = 0.55;

  const anarkaliFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.38, 0.72, 20), primaryMat);
  anarkaliFlare.position.y = 0.62;
  anarkaliFlare.castShadow = true;

  const anarkaliBorder = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.385, 0.065, 20), accentMat);
  anarkaliBorder.position.y = 0.285;

  // Dupatta scarf draped gracefully across shoulder
  const dupatta = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.68, 0.04), accentMat);
  dupatta.position.set(0.13, 1.06, 0.11);
  dupatta.rotation.set(0.14, 0.1, 0.28);
  const dupattaBack = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.04), accentMat);
  dupattaBack.position.set(-0.12, 1.08, -0.11);
  dupattaBack.rotation.set(-0.12, -0.1, -0.22);

  // Blazer lapels for Indo-Western outfit
  const blazerLapelL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.04), accentMat);
  blazerLapelL.position.set(-0.07, 1.24, 0.115);
  blazerLapelL.rotation.z = -0.18;
  const blazerLapelR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.04), accentMat);
  blazerLapelR.position.set(0.07, 1.24, 0.115);
  blazerLapelR.rotation.z = 0.18;

  // Gold waist belt accent
  const waistBelt = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.018, 8, 20), accentMat);
  waistBelt.rotation.x = Math.PI / 2;
  waistBelt.scale.set(1.06, 0.78, 1);
  waistBelt.position.y = 1.01;
  bodyPivot.add(waistBelt);

  skirtGroup.add(kurtiSkirt, kurtiBorder, anarkaliFlare, anarkaliBorder, dupatta, dupattaBack, blazerLapelL, blazerLapelR);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.12, 10), skinMat);
  neck.position.y = 1.44;
  bodyPivot.add(neck);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.56;
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), skinMat);
  head.scale.set(0.95, 1.06, 0.96);
  head.castShadow = true;
  headPivot.add(head);

  // Eyes, brows, bindi, smile, earrings
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), eyeMat);
  eyeL.position.set(-0.048, 0.02, 0.126);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.048;

  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.01), hairMat);
  browL.position.set(-0.048, 0.054, 0.125);
  browL.rotation.z = 0.08;
  const browR = browL.clone();
  browR.position.x = 0.048;
  browR.rotation.z = -0.08;

  const bindi = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), accentMat);
  bindi.position.set(0, 0.058, 0.136);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 12, Math.PI), lipMat);
  smile.position.set(0, -0.036, 0.124);
  smile.rotation.z = Math.PI;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.04, 6), skinMat);
  nose.position.set(0, -0.002, 0.142);
  nose.rotation.x = Math.PI * 0.42;

  const earGeo = new THREE.TorusGeometry(0.02, 0.005, 6, 10);
  const earringL = new THREE.Mesh(earGeo, accentMat);
  earringL.position.set(-0.14, -0.03, 0.01);
  earringL.rotation.y = Math.PI / 2;
  const earringR = earringL.clone();
  earringR.position.x = 0.14;

  headPivot.add(eyeL, eyeR, browL, browR, bindi, smile, nose, earringL, earringR);

  // Hair styles group
  const hairGroup = new THREE.Group();
  headPivot.add(hairGroup);
  const ponytailPivot = new THREE.Group();
  ponytailPivot.position.set(0, 0.06, -0.13);
  hairGroup.add(ponytailPivot);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.155, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.y = 0.02;
  hairGroup.add(hairCap);

  // Side framing bangs
  const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), hairMat);
  bangL.scale.set(0.75, 1.35, 0.65);
  bangL.position.set(-0.115, 0.01, 0.06);
  const bangR = bangL.clone();
  bangR.position.x = 0.115;
  hairGroup.add(bangL, bangR);

  const ponytailMesh = new THREE.Group();
  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 8, 14), accentMat);
  const ponyTailStrand = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.016, 0.34, 10), hairMat);
  ponyTailStrand.position.set(0, -0.16, -0.05);
  ponyTailStrand.rotation.x = 0.35;
  ponytailMesh.add(hairTie, ponyTailStrand);
  ponytailPivot.add(ponytailMesh);

  const flowingMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.42, 12), hairMat);
  flowingMesh.position.set(0, -0.16, -0.06);
  flowingMesh.scale.set(1.05, 1, 0.62);
  hairGroup.add(flowingMesh);

  const braidMesh = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.044 - i * 0.005, 8, 8), hairMat);
    seg.position.set(0, -0.06 - i * 0.07, -0.04 - i * 0.01);
    braidMesh.add(seg);
  }
  const braidBead = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), accentMat);
  braidBead.position.set(0, -0.39, -0.08);
  braidMesh.add(braidBead);
  ponytailPivot.add(braidMesh);

  const bobMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.165, 0.22, 14), hairMat);
  bobMesh.position.set(0, -0.04, -0.02);
  bobMesh.scale.set(1.02, 1, 0.92);
  hairGroup.add(bobMesh);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.21, 1.35, 0);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.21, 1.35, 0);
  bodyPivot.add(leftArm, rightArm);

  const buildArm = (group: THREE.Group) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.18, 10), primaryMat);
    sleeve.position.y = -0.07;
    sleeve.castShadow = true;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.36, 10), skinMat);
    arm.position.y = -0.31;
    arm.castShadow = true;
    const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.009, 6, 12), accentMat);
    bangle.rotation.x = Math.PI / 2;
    bangle.position.y = -0.44;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), skinMat);
    hand.position.y = -0.5;
    group.add(sleeve, arm, bangle, hand);
  };
  buildArm(leftArm);
  buildArm(rightArm);

  // Legs + swappable DD Footwear
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.095, 0.86, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.095, 0.86, 0);
  bodyPivot.add(leftLeg, rightLeg);

  const legUpperGeo = new THREE.CylinderGeometry(0.068, 0.058, 0.42, 10);
  const legLowerGeo = new THREE.CylinderGeometry(0.056, 0.044, 0.36, 10);
  const leftShoeHolder = new THREE.Group();
  leftShoeHolder.position.set(0, -0.86, 0);
  const rightShoeHolder = new THREE.Group();
  rightShoeHolder.position.set(0, -0.86, 0);

  const buildLeg = (group: THREE.Group, shoeHolder: THREE.Group) => {
    const upper = new THREE.Mesh(legUpperGeo, bottomMat);
    upper.position.y = -0.21;
    upper.castShadow = true;
    const lower = new THREE.Mesh(legLowerGeo, bottomMat);
    lower.position.y = -0.58;
    lower.castShadow = true;
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.036, 0.1, 8), skinMat);
    ankle.position.y = -0.78;
    group.add(upper, lower, ankle, shoeHolder);
  };
  buildLeg(leftLeg, leftShoeHolder);
  buildLeg(rightLeg, rightShoeHolder);

  const applyCustomization = (c: CharacterCustomization) => {
    skinMat.color.set(c.skinTone);
    primaryMat.color.set(c.primaryColor);
    accentMat.color.set(c.accentColor);
    hairMat.color.set(c.hairColor);

    // Outfit visibility & bottoms color
    kurtiSkirt.visible = c.outfit === 'kurti';
    kurtiBorder.visible = c.outfit === 'kurti';
    anarkaliFlare.visible = c.outfit === 'anarkali';
    anarkaliBorder.visible = c.outfit === 'anarkali';
    dupatta.visible = c.outfit === 'kurti' || c.outfit === 'anarkali';
    dupattaBack.visible = c.outfit === 'kurti' || c.outfit === 'anarkali';
    blazerLapelL.visible = c.outfit === 'blazer';
    blazerLapelR.visible = c.outfit === 'blazer';

    if (c.outfit === 'casual') {
      bottomMat.color.set('#1e3a8a'); // Indigo denim
    } else if (c.outfit === 'blazer') {
      bottomMat.color.set('#1f2937'); // Tailored charcoal trousers
    } else {
      bottomMat.color.set('#f5efe6'); // Ivory palazzo
    }

    // Hair style
    ponytailMesh.visible = c.hairStyle === 'ponytail';
    flowingMesh.visible = c.hairStyle === 'flowing';
    braidMesh.visible = c.hairStyle === 'braid';
    bobMesh.visible = c.hairStyle === 'bob';

    // Update footwear
    while (leftShoeHolder.children.length > 0) leftShoeHolder.remove(leftShoeHolder.children[0]);
    while (rightShoeHolder.children.length > 0) rightShoeHolder.remove(rightShoeHolder.children[0]);
    const soleCol = c.footwearColor === '#f8fafc' ? '#f59e0b' : '#1f2937';
    leftShoeHolder.add(buildShoeGeometry(c.footwearCategory, c.footwearColor, soleCol));
    rightShoeHolder.add(buildShoeGeometry(c.footwearCategory, c.footwearColor, soleCol));
  };

  applyCustomization(initial);

  let animPhase = 0;
  let currentBob = 0;
  let currentSit = 0;

  const updateAnimation = (
    dt: number,
    mode: 'idle' | 'walk' | 'run' | 'jump' | 'sit',
    elapsed: number
  ) => {
    const targetSit = mode === 'sit' ? 1 : 0;
    currentSit = THREE.MathUtils.damp(currentSit, targetSit, 10, dt);

    if (mode === 'walk') {
      animPhase += dt * 8.5;
    } else if (mode === 'run') {
      animPhase += dt * 13.5;
    }

    const stride = mode === 'run' ? 0.85 : mode === 'walk' ? 0.48 : 0;
    const armSwing = mode === 'run' ? 0.9 : mode === 'walk' ? 0.42 : 0;
    const targetLean = mode === 'run' ? 0.14 : mode === 'walk' ? 0.04 : 0;

    if (mode === 'jump') {
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, -0.45, 12, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, 0.35, 12, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, -0.75, 12, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, -0.65, 12, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.08, 10, dt);
      ponytailPivot.rotation.x = THREE.MathUtils.damp(ponytailPivot.rotation.x, 0.65, 10, dt);
    } else if (mode === 'sit') {
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, -1.45, 10, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, -1.45, 10, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, -0.35, 10, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, -0.35, 10, dt);
      leftArm.rotation.z = THREE.MathUtils.damp(leftArm.rotation.z, 0.14, 10, dt);
      rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, -0.14, 10, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, -0.05, 10, dt);
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, -0.36, 10, dt);
      ponytailPivot.rotation.x = THREE.MathUtils.damp(ponytailPivot.rotation.x, 0.05 + Math.sin(elapsed * 2) * 0.04, 8, dt);
    } else {
      const targetLLeg = Math.sin(animPhase) * stride;
      const targetRLeg = -Math.sin(animPhase) * stride;
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, targetLLeg, 14, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, targetRLeg, 14, dt);

      const idleBreath = Math.sin(elapsed * 2.4) * 0.03;
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, -Math.sin(animPhase) * armSwing, 14, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, Math.sin(animPhase) * armSwing, 14, dt);
      leftArm.rotation.z = THREE.MathUtils.damp(leftArm.rotation.z, 0.08 + idleBreath, 10, dt);
      rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, -0.08 - idleBreath, 10, dt);

      const targetBob = mode === 'idle' ? Math.sin(elapsed * 2.4) * 0.012 : Math.abs(Math.sin(animPhase)) * (mode === 'run' ? 0.065 : 0.035);
      currentBob = THREE.MathUtils.damp(currentBob, targetBob, 14, dt);
      bodyPivot.position.y = currentBob;
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, targetLean, 10, dt);
      headPivot.rotation.y = Math.sin(elapsed * 0.9) * (mode === 'idle' ? 0.08 : 0.02);

      const hairSway = mode === 'run' ? 0.55 + Math.sin(animPhase * 2) * 0.14 : mode === 'walk' ? 0.2 + Math.sin(animPhase * 2) * 0.08 : 0.05;
      ponytailPivot.rotation.x = THREE.MathUtils.damp(ponytailPivot.rotation.x, hairSway, 10, dt);
      ponytailPivot.rotation.z = Math.sin(animPhase) * (mode === 'run' ? 0.16 : 0.06);
    }

    shadowDisc.scale.setScalar(1 - currentSit * 0.15);
  };

  return {
    root,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hairGroup,
    ponytailPivot,
    applyCustomization,
    updateAnimation,
    setShadowTexture: (tex: THREE.Texture) => {
      shadowMat.map = tex;
      shadowMat.needsUpdate = true;
    },
  };
}

// Simpler stylized staff NPC for DD Footwear Company
export function createStaffNPC(
  name: string,
  role: string,
  shirtColor: string,
  pantsColor: string,
  skinColor: string,
  isFemale: boolean,
  shadowTex: THREE.Texture
): { group: THREE.Group; update: (t: number) => void; name: string; role: string } {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1b1411', roughness: 0.45 });
  const badgeMat = new THREE.MeshStandardMaterial({ color: '#f5b942', roughness: 0.3, metalness: 0.6 });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.85),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.4 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.8, 10), pantsMat);
  legL.position.set(-0.09, 0.42, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.09;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.56, 12), shirtMat);
  torso.scale.set(1.05, 1, 0.75);
  torso.position.y = 1.08;
  torso.castShadow = true;

  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.02), badgeMat);
  badge.position.set(0.07, 1.22, 0.13);

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.48, 8), shirtMat);
  armL.position.set(-0.22, 1.08, 0);
  armL.rotation.z = 0.12;
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.48, 8), shirtMat);
  armR.position.set(0.22, 1.08, 0);
  armR.rotation.z = -0.12;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 14, 12, 0, Math.PI * 2, 0, Math.PI * (isFemale ? 0.68 : 0.52)),
    hairMat
  );
  hair.position.y = 1.56;

  group.add(legL, legR, torso, badge, armL, armR, head, hair);
  if (isFemale) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), hairMat);
    bun.position.set(0, 1.55, -0.14);
    group.add(bun);
  }

  const offset = Math.random() * 10;
  return {
    group,
    name,
    role,
    update: (t: number) => {
      head.rotation.y = Math.sin(t * 0.9 + offset) * 0.25;
      armR.rotation.x = Math.sin(t * 1.4 + offset) * 0.14;
      torso.position.y = 1.08 + Math.sin(t * 2.1 + offset) * 0.012;
    },
  };
}
