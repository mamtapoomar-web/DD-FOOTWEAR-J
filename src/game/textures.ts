import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface TextureLibrary {
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  plazaTile: THREE.CanvasTexture;
  warehouseConcrete: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  flutedWood: THREE.CanvasTexture;
  luxuryRug: THREE.CanvasTexture;
  framedArt: THREE.CanvasTexture;
  ddSignboard: THREE.CanvasTexture;
  ddWallLogo: THREE.CanvasTexture;
  officeSign: THREE.CanvasTexture;
  stockroomSign: THREE.CanvasTexture;
  catSneakers: THREE.CanvasTexture;
  catShoes: THREE.CanvasTexture;
  catSandals: THREE.CanvasTexture;
  catSlippers: THREE.CanvasTexture;
  mallSignboard: THREE.CanvasTexture;
  chaiSignboard: THREE.CanvasTexture;
  shoeBox: THREE.CanvasTexture;
  windowFacade: THREE.CanvasTexture;
  radialShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createTextureLibrary(maxAnisotropy: number): TextureLibrary {
  const all: THREE.Texture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // Asphalt road texture with fine aggregate & subtle wear
  const [asphC, asphCtx] = makeCanvas(512, 512);
  asphCtx.fillStyle = '#2d3138';
  asphCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 35 + Math.floor(Math.random() * 34);
    asphCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    asphCtx.fillRect(x, y, 2, 2);
  }
  asphCtx.strokeStyle = 'rgba(255,255,255,0.04)';
  asphCtx.lineWidth = 24;
  asphCtx.beginPath();
  asphCtx.moveTo(140, 0);
  asphCtx.lineTo(140, 512);
  asphCtx.moveTo(372, 0);
  asphCtx.lineTo(372, 512);
  asphCtx.stroke();
  const asphalt = reg(finalizeTexture(asphC, maxAnisotropy, 1, 1));

  // Sidewalk paver texture (Indian sandstone-concrete blocks)
  const [swC, swCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#cfc5b6';
  swCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 64) {
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      const tone = 192 + Math.floor(Math.random() * 24);
      swCtx.fillStyle = `rgb(${tone},${tone - 10},${tone - 24})`;
      swCtx.fillRect((x + offset) % 256, y, 62, 30);
    }
  }
  swCtx.strokeStyle = '#9c907f';
  swCtx.lineWidth = 2;
  for (let y = 0; y <= 256; y += 32) {
    swCtx.beginPath();
    swCtx.moveTo(0, y);
    swCtx.lineTo(256, y);
    swCtx.stroke();
  }
  const sidewalk = reg(finalizeTexture(swC, maxAnisotropy, 1, 1));

  // Lush Indian park grass texture
  const [grC, grCtx] = makeCanvas(512, 512);
  grCtx.fillStyle = '#4e7d3b';
  grCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const g = 108 + Math.floor(Math.random() * 44);
    grCtx.fillStyle = `rgb(${64 + Math.floor(Math.random() * 28)},${g},${42 + Math.floor(Math.random() * 22)})`;
    grCtx.fillRect(x, y, 3, 5);
  }
  const grass = reg(finalizeTexture(grC, maxAnisotropy, 18, 18));

  // Showroom polished ivory marble
  const [mbC, mbCtx] = makeCanvas(512, 512);
  mbCtx.fillStyle = '#f4efe6';
  mbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 28; i++) {
    mbCtx.strokeStyle = `rgba(180,162,135,${0.08 + Math.random() * 0.14})`;
    mbCtx.lineWidth = 1 + Math.random() * 2.5;
    mbCtx.beginPath();
    let vx = Math.random() * 512;
    let vy = 0;
    mbCtx.moveTo(vx, vy);
    for (let s = 0; s < 6; s++) {
      vx += (Math.random() - 0.5) * 90;
      vy += 90;
      mbCtx.lineTo(vx, vy);
    }
    mbCtx.stroke();
  }
  mbCtx.strokeStyle = 'rgba(130,115,96,0.3)';
  mbCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    mbCtx.beginPath();
    mbCtx.moveTo(i, 0);
    mbCtx.lineTo(i, 512);
    mbCtx.moveTo(0, i);
    mbCtx.lineTo(512, i);
    mbCtx.stroke();
  }
  // Subtle diamond gold inlay at tile intersections
  mbCtx.fillStyle = 'rgba(196, 152, 65, 0.55)';
  for (let x = 128; x < 512; x += 128) {
    for (let y = 128; y < 512; y += 128) {
      mbCtx.save();
      mbCtx.translate(x, y);
      mbCtx.rotate(Math.PI / 4);
      mbCtx.fillRect(-5, -5, 10, 10);
      mbCtx.restore();
    }
  }
  const marble = reg(finalizeTexture(mbC, maxAnisotropy, 6, 4));

  // Plaza granite tiles
  const [plC, plCtx] = makeCanvas(256, 256);
  plCtx.fillStyle = '#ddd3c4';
  plCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const shade = 205 + ((x + y) % 128 === 0 ? 12 : -8);
      plCtx.fillStyle = `rgb(${shade},${shade - 10},${shade - 22})`;
      plCtx.fillRect(x + 1, y + 1, 62, 62);
    }
  }
  const plazaTile = reg(finalizeTexture(plC, maxAnisotropy, 8, 5));

  // Warehouse concrete floor
  const [wcC, wcCtx] = makeCanvas(256, 256);
  wcCtx.fillStyle = '#8b9096';
  wcCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = 120 + Math.floor(Math.random() * 30);
    wcCtx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.35)`;
    wcCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  wcCtx.strokeStyle = 'rgba(60,65,72,0.35)';
  wcCtx.lineWidth = 2;
  wcCtx.strokeRect(2, 2, 252, 252);
  const warehouseConcrete = reg(finalizeTexture(wcC, maxAnisotropy, 4, 3));

  // Warm walnut wood texture
  const [wdC, wdCtx] = makeCanvas(256, 256);
  wdCtx.fillStyle = '#6f482b';
  wdCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const wave = Math.sin(y * 0.11) * 14 + (Math.random() - 0.5) * 10;
    wdCtx.fillStyle = `rgb(${Math.round(108 + wave)},${Math.round(68 + wave * 0.65)},${Math.round(42 + wave * 0.4)})`;
    wdCtx.fillRect(0, y, 256, 3);
  }
  const wood = reg(finalizeTexture(wdC, maxAnisotropy, 1, 1));

  // Fluted vertical walnut wall paneling (luxury boutique interior)
  const [fwC, fwCtx] = makeCanvas(256, 256);
  fwCtx.fillStyle = '#3d2415';
  fwCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const slatGrad = fwCtx.createLinearGradient(x, 0, x + 16, 0);
    slatGrad.addColorStop(0, '#2a170c');
    slatGrad.addColorStop(0.22, '#7d5030');
    slatGrad.addColorStop(0.55, '#9b663f');
    slatGrad.addColorStop(0.85, '#59361f');
    slatGrad.addColorStop(1, '#1e1008');
    fwCtx.fillStyle = slatGrad;
    fwCtx.fillRect(x, 0, 16, 256);
  }
  const flutedWood = reg(finalizeTexture(fwC, maxAnisotropy, 4, 2));

  // Ornate royal burgundy, cream & gold woven carpet rug
  const [rgC, rgCtx] = makeCanvas(512, 512);
  rgCtx.fillStyle = '#4a1226';
  rgCtx.fillRect(0, 0, 512, 512);
  rgCtx.strokeStyle = '#d4af37';
  rgCtx.lineWidth = 14;
  rgCtx.strokeRect(20, 20, 472, 472);
  rgCtx.strokeStyle = '#f3e5cc';
  rgCtx.lineWidth = 5;
  rgCtx.strokeRect(42, 42, 428, 428);
  rgCtx.strokeStyle = 'rgba(212,175,55,0.6)';
  rgCtx.lineWidth = 3;
  rgCtx.strokeRect(58, 58, 396, 396);
  // Decorative inner geometric Indian medallion
  rgCtx.save();
  rgCtx.translate(256, 256);
  for (let r = 0; r < 12; r++) {
    rgCtx.rotate(Math.PI / 6);
    rgCtx.fillStyle = r % 2 === 0 ? 'rgba(212,175,55,0.45)' : 'rgba(243,229,204,0.28)';
    rgCtx.beginPath();
    rgCtx.moveTo(0, -118);
    rgCtx.lineTo(24, -68);
    rgCtx.lineTo(0, -30);
    rgCtx.lineTo(-24, -68);
    rgCtx.closePath();
    rgCtx.fill();
  }
  rgCtx.fillStyle = '#2d0a16';
  rgCtx.beginPath();
  rgCtx.arc(0, 0, 54, 0, Math.PI * 2);
  rgCtx.fill();
  rgCtx.strokeStyle = '#d4af37';
  rgCtx.lineWidth = 6;
  rgCtx.stroke();
  rgCtx.fillStyle = '#fde6a6';
  rgCtx.font = '800 32px Outfit, Arial, sans-serif';
  rgCtx.textAlign = 'center';
  rgCtx.textBaseline = 'middle';
  rgCtx.fillText('DD', 0, 2);
  rgCtx.restore();
  const luxuryRug = reg(finalizeTexture(rgC, maxAnisotropy, 1, 1));
  luxuryRug.wrapS = THREE.ClampToEdgeWrapping;
  luxuryRug.wrapT = THREE.ClampToEdgeWrapping;

  // Framed boutique geometric artwork
  const [faC, faCtx] = makeCanvas(256, 384);
  faCtx.fillStyle = '#1b1117';
  faCtx.fillRect(0, 0, 256, 384);
  faCtx.strokeStyle = '#d4af37';
  faCtx.lineWidth = 10;
  faCtx.strokeRect(14, 14, 228, 356);
  faCtx.fillStyle = '#be185d';
  faCtx.beginPath();
  faCtx.arc(128, 170, 74, 0, Math.PI * 2);
  faCtx.fill();
  faCtx.fillStyle = '#f5b942';
  faCtx.beginPath();
  faCtx.arc(128, 170, 42, 0, Math.PI * 2);
  faCtx.fill();
  faCtx.fillStyle = '#f3e5cc';
  faCtx.fillRect(64, 286, 128, 4);
  faCtx.font = '700 24px Outfit, Arial, sans-serif';
  faCtx.textAlign = 'center';
  faCtx.fillText('DD FOOTWEAR', 128, 326);
  const framedArt = reg(finalizeTexture(faC, maxAnisotropy, 1, 1));
  framedArt.wrapS = THREE.ClampToEdgeWrapping;
  framedArt.wrapT = THREE.ClampToEdgeWrapping;

  // Helper for crisp dark-burgundy/obsidian brass plaques
  const makePlaque = (title: string, subtitle?: string, w = 512, h = 128): THREE.CanvasTexture => {
    const [pc, pCtx] = makeCanvas(w, h);
    pCtx.fillStyle = '#1e0b14';
    pCtx.fillRect(0, 0, w, h);
    pCtx.strokeStyle = '#f5b942';
    pCtx.lineWidth = 6;
    pCtx.strokeRect(8, 8, w - 16, h - 16);
    pCtx.fillStyle = '#fde6a6';
    pCtx.font = `800 ${subtitle ? 42 : 48}px Outfit, Arial, sans-serif`;
    pCtx.textAlign = 'center';
    pCtx.textBaseline = 'middle';
    pCtx.fillText(title, w / 2, subtitle ? h * 0.42 : h * 0.52);
    if (subtitle) {
      pCtx.fillStyle = '#f5b942';
      pCtx.font = '600 19px Plus Jakarta Sans, Arial, sans-serif';
      pCtx.fillText(subtitle, w / 2, h * 0.76);
    }
    const t = reg(finalizeTexture(pc, maxAnisotropy, 1, 1));
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  };

  const officeSign = makePlaque('EXECUTIVE OFFICE', 'MANAGEMENT SUITE');
  const stockroomSign = makePlaque('WAREHOUSE', 'DD FOOTWEAR STOCKROOM');
  const catSneakers = makePlaque('SNEAKERS', 'URBAN & SPORT', 512, 112);
  const catShoes = makePlaque('SHOES & HEELS', 'FORMAL & FESTIVE', 512, 112);
  const catSandals = makePlaque('SANDALS', 'ARTISAN COLLECTION', 512, 112);
  const catSlippers = makePlaque('SLIPPERS', 'CLOUD COMFORT', 512, 112);

  // HUGE DD FOOTWEAR main illuminated signboard
  const [ddC, ddCtx] = makeCanvas(1024, 256);
  const bgGrad = ddCtx.createLinearGradient(0, 0, 1024, 256);
  bgGrad.addColorStop(0, '#180911');
  bgGrad.addColorStop(0.5, '#3b0b20');
  bgGrad.addColorStop(1, '#180911');
  ddCtx.fillStyle = bgGrad;
  ddCtx.fillRect(0, 0, 1024, 256);
  ddCtx.strokeStyle = '#f5b942';
  ddCtx.lineWidth = 10;
  ddCtx.strokeRect(14, 14, 996, 228);
  ddCtx.strokeStyle = 'rgba(245, 185, 66, 0.4)';
  ddCtx.lineWidth = 3;
  ddCtx.strokeRect(28, 28, 968, 200);

  // Emblem diamond left
  ddCtx.save();
  ddCtx.translate(158, 128);
  ddCtx.fillStyle = '#f5b942';
  ddCtx.beginPath();
  ddCtx.moveTo(0, -60);
  ddCtx.lineTo(60, 0);
  ddCtx.lineTo(0, 60);
  ddCtx.lineTo(-60, 0);
  ddCtx.closePath();
  ddCtx.fill();
  ddCtx.fillStyle = '#2a0918';
  ddCtx.font = 'bold 50px Outfit, Arial, sans-serif';
  ddCtx.textAlign = 'center';
  ddCtx.textBaseline = 'middle';
  ddCtx.fillText('DD', 0, 2);
  ddCtx.restore();

  // Main shop title: DD FOOTWEAR
  ddCtx.fillStyle = '#fde6a6';
  ddCtx.font = '800 94px Outfit, Arial, sans-serif';
  ddCtx.textAlign = 'left';
  ddCtx.textBaseline = 'middle';
  ddCtx.fillText('DD FOOTWEAR', 250, 110);

  // Subtitle
  ddCtx.fillStyle = '#f5b942';
  ddCtx.font = '600 28px Plus Jakarta Sans, Arial, sans-serif';
  ddCtx.fillText('PREMIUM SHOWROOM  •  SHOES  •  SNEAKERS  •  SANDALS  •  SLIPPERS', 252, 182);
  const ddSignboard = reg(finalizeTexture(ddC, maxAnisotropy, 1, 1));
  ddSignboard.wrapS = THREE.ClampToEdgeWrapping;
  ddSignboard.wrapT = THREE.ClampToEdgeWrapping;

  // Interior reception backlit wall logo
  const [wlC, wlCtx] = makeCanvas(512, 256);
  const wlGrad = wlCtx.createRadialGradient(256, 128, 20, 256, 128, 260);
  wlGrad.addColorStop(0, '#441126');
  wlGrad.addColorStop(1, '#1a0810');
  wlCtx.fillStyle = wlGrad;
  wlCtx.fillRect(0, 0, 512, 256);
  wlCtx.strokeStyle = '#f5b942';
  wlCtx.lineWidth = 8;
  wlCtx.strokeRect(12, 12, 488, 232);
  wlCtx.fillStyle = '#fde6a6';
  wlCtx.font = '800 66px Outfit, Arial, sans-serif';
  wlCtx.textAlign = 'center';
  wlCtx.textBaseline = 'middle';
  wlCtx.fillText('DD FOOTWEAR', 256, 108);
  wlCtx.fillStyle = '#f5b942';
  wlCtx.font = '600 22px Plus Jakarta Sans, Arial, sans-serif';
  wlCtx.fillText('FLAGSHIP BOUTIQUE  •  SINCE 1998', 256, 170);
  const ddWallLogo = reg(finalizeTexture(wlC, maxAnisotropy, 1, 1));
  ddWallLogo.wrapS = THREE.ClampToEdgeWrapping;
  ddWallLogo.wrapT = THREE.ClampToEdgeWrapping;

  // Metro Mall signboard
  const [mlC, mlCtx] = makeCanvas(512, 128);
  mlCtx.fillStyle = '#151c2c';
  mlCtx.fillRect(0, 0, 512, 128);
  mlCtx.strokeStyle = '#ec4899';
  mlCtx.lineWidth = 6;
  mlCtx.strokeRect(8, 8, 496, 112);
  mlCtx.fillStyle = '#ffffff';
  mlCtx.font = '800 54px Outfit, Arial, sans-serif';
  mlCtx.textAlign = 'center';
  mlCtx.textBaseline = 'middle';
  mlCtx.fillText('METRO MALL', 256, 56);
  mlCtx.fillStyle = '#f9a8d4';
  mlCtx.font = '600 20px Plus Jakarta Sans, Arial, sans-serif';
  mlCtx.fillText('SHOPPING  •  CAFE  •  LIFESTYLE', 256, 95);
  const mallSignboard = reg(finalizeTexture(mlC, maxAnisotropy, 1, 1));
  mallSignboard.wrapS = THREE.ClampToEdgeWrapping;
  mallSignboard.wrapT = THREE.ClampToEdgeWrapping;

  // Chai corner board
  const [chC, chCtx] = makeCanvas(512, 128);
  chCtx.fillStyle = '#7c2d12';
  chCtx.fillRect(0, 0, 512, 128);
  chCtx.strokeStyle = '#fbbf24';
  chCtx.lineWidth = 6;
  chCtx.strokeRect(8, 8, 496, 112);
  chCtx.fillStyle = '#fef3c7';
  chCtx.font = '800 48px Outfit, Arial, sans-serif';
  chCtx.textAlign = 'center';
  chCtx.textBaseline = 'middle';
  chCtx.fillText('MASALA CHAI POINT', 256, 54);
  chCtx.fillStyle = '#fde68a';
  chCtx.font = '600 20px Plus Jakarta Sans, Arial, sans-serif';
  chCtx.fillText('FRESH TEA  •  SNACKS  •  SHANTI CHOWK', 256, 94);
  const chaiSignboard = reg(finalizeTexture(chC, maxAnisotropy, 1, 1));
  chaiSignboard.wrapS = THREE.ClampToEdgeWrapping;
  chaiSignboard.wrapT = THREE.ClampToEdgeWrapping;

  // DD warehouse shoe box texture
  const [bxC, bxCtx] = makeCanvas(256, 256);
  bxCtx.fillStyle = '#c89b6e';
  bxCtx.fillRect(0, 0, 256, 256);
  bxCtx.fillStyle = '#4a1228';
  bxCtx.fillRect(0, 0, 256, 62);
  bxCtx.fillStyle = '#fde6a6';
  bxCtx.font = '800 28px Outfit, Arial, sans-serif';
  bxCtx.textAlign = 'center';
  bxCtx.fillText('DD FOOTWEAR', 128, 41);
  bxCtx.fillStyle = '#f8fafc';
  bxCtx.fillRect(28, 96, 200, 110);
  bxCtx.fillStyle = '#1e293b';
  bxCtx.font = '700 20px JetBrains Mono, monospace';
  bxCtx.fillText('SIZE: UK 6-9', 128, 134);
  bxCtx.fillStyle = '#64748b';
  bxCtx.font = '600 16px Plus Jakarta Sans, Arial, sans-serif';
  bxCtx.fillText('PREMIUM STOCK', 128, 168);
  bxCtx.fillStyle = '#0f172a';
  for (let i = 0; i < 18; i++) {
    bxCtx.fillRect(58 + i * 8, 180, i % 3 === 0 ? 4 : 2, 18);
  }
  const shoeBox = reg(finalizeTexture(bxC, maxAnisotropy, 1, 1));

  // Window facade texture for Indian city apartments & buildings
  const [wfC, wfCtx] = makeCanvas(256, 256);
  wfCtx.fillStyle = '#e7dfd3';
  wfCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = col * 64 + 12;
      const wy = row * 64 + 12;
      wfCtx.fillStyle = '#243447';
      wfCtx.fillRect(wx, wy, 40, 38);
      wfCtx.fillStyle = 'rgba(255, 224, 155, 0.25)';
      wfCtx.fillRect(wx + 3, wy + 3, 15, 32);
      wfCtx.strokeStyle = '#9ca3af';
      wfCtx.lineWidth = 2;
      wfCtx.strokeRect(wx, wy, 40, 38);
      // Small balcony sill
      wfCtx.fillStyle = '#c2b6a4';
      wfCtx.fillRect(wx - 4, wy + 38, 48, 5);
    }
  }
  const windowFacade = reg(finalizeTexture(wfC, maxAnisotropy, 2, 2));

  // Soft radial contact shadow plane texture
  const [rsC, rsCtx] = makeCanvas(128, 128);
  const rg = rsCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  rg.addColorStop(0, 'rgba(10,12,18,0.62)');
  rg.addColorStop(0.55, 'rgba(10,12,18,0.28)');
  rg.addColorStop(1, 'rgba(10,12,18,0.0)');
  rsCtx.fillStyle = rg;
  rsCtx.fillRect(0, 0, 128, 128);
  const radialShadow = reg(finalizeTexture(rsC, maxAnisotropy, 1, 1));
  radialShadow.wrapS = THREE.ClampToEdgeWrapping;
  radialShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    asphalt,
    sidewalk,
    grass,
    marble,
    plazaTile,
    warehouseConcrete,
    wood,
    flutedWood,
    luxuryRug,
    framedArt,
    ddSignboard,
    ddWallLogo,
    officeSign,
    stockroomSign,
    catSneakers,
    catShoes,
    catSandals,
    catSlippers,
    mallSignboard,
    chaiSignboard,
    shoeBox,
    windowFacade,
    radialShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
