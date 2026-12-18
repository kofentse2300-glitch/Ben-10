import * as THREE from 'three';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureRepeat(tex: THREE.CanvasTexture, repeat: number, isColor: boolean, maxAniso: number): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export interface TextureLibrary {
  groundDetail: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  upgradeCircuit: THREE.CanvasTexture;
  upgradeEmissive: THREE.CanvasTexture;
  omnitrixFace: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  scorchDecal: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  hawaiianShirt: THREE.CanvasTexture;
  skyDome: THREE.CanvasTexture;
  dispose: () => void;
}

export function createTextureLibrary(maxAniso: number): TextureLibrary {
  const textures: THREE.CanvasTexture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };

  // 1. Soft painterly mottled forest ground detail (multiplies with vertexColors)
  const [gdC, gd] = makeCanvas(512);
  gd.fillStyle = '#e6e6e6';
  gd.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const x = (i * 137) % 512;
    const y = (i * 251) % 512;
    const r = 14 + (i % 34);
    const v = 212 + ((i * 23) % 34);
    const g = gd.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${v},${v},${v},0.42)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    gd.fillStyle = g;
    gd.beginPath();
    gd.arc(x, y, r, 0, Math.PI * 2);
    gd.fill();
  }
  // Subtle fine organic grass & pine needle strokes
  gd.lineWidth = 1.4;
  for (let i = 0; i < 950; i++) {
    const x = (i * 193) % 512;
    const y = (i * 107) % 512;
    const ang = -Math.PI / 2 + ((i % 9) - 4) * 0.22;
    const len = 5 + (i % 7);
    gd.strokeStyle = i % 2 === 0 ? 'rgba(175,175,175,0.28)' : 'rgba(255,255,255,0.2)';
    gd.beginPath();
    gd.moveTo(x, y);
    gd.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    gd.stroke();
  }
  const groundDetail = reg(configureRepeat(new THREE.CanvasTexture(gdC), 14, true, maxAniso));

  // 2. Ground bump map
  const [gbC, gb] = makeCanvas(256);
  gb.fillStyle = '#808080';
  gb.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const x = (i * 41) % 256;
    const y = (i * 89) % 256;
    const v = 90 + ((i * 37) % 85);
    gb.fillStyle = `rgb(${v},${v},${v})`;
    gb.fillRect(x, y, 2 + (i % 4), 2 + ((i * 3) % 4));
  }
  const groundBump = reg(configureRepeat(new THREE.CanvasTexture(gbC), 28, false, maxAniso));

  // 3. Stratified rock bump
  const [rbC, rb] = makeCanvas(256);
  rb.fillStyle = '#787878';
  rb.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    const v = 70 + Math.round(Math.sin(y * 0.14) * 35 + ((y * 19) % 28));
    rb.fillStyle = `rgb(${v},${v},${v})`;
    rb.fillRect(0, y, 256, 5);
  }
  for (let i = 0; i < 900; i++) {
    const x = (i * 61) % 256;
    const y = (i * 113) % 256;
    rb.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.16)';
    rb.fillRect(x, y, 6 + (i % 10), 2);
  }
  const rockBump = reg(configureRepeat(new THREE.CanvasTexture(rbC), 2, false, maxAniso));

  // 4. Pine bark bump
  const [bbC, bb] = makeCanvas(128);
  bb.fillStyle = '#6c6c6c';
  bb.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 5) {
    const v = 60 + ((x * 23) % 85);
    bb.fillStyle = `rgb(${v},${v},${v})`;
    bb.fillRect(x, 0, 3, 128);
  }
  const barkBump = reg(configureRepeat(new THREE.CanvasTexture(bbC), 2, false, maxAniso));

  // 5. Upgrade glowing circuit-board texture (color + emissive)
  const [ucC, uc] = makeCanvas(256);
  uc.fillStyle = '#090d0a';
  uc.fillRect(0, 0, 256, 256);
  const [ueC, ue] = makeCanvas(256);
  ue.fillStyle = '#000000';
  ue.fillRect(0, 0, 256, 256);
  const drawCircuit = (ctx: CanvasRenderingContext2D, color: string) => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 4;
    for (let i = 0; i < 14; i++) {
      const y = 16 + i * 18;
      ctx.beginPath();
      ctx.moveTo(0, y);
      const mid1 = 48 + ((i * 53) % 120);
      ctx.lineTo(mid1, y);
      ctx.lineTo(mid1 + 14, y + (i % 2 === 0 ? 12 : -12));
      ctx.lineTo(256, y + (i % 2 === 0 ? 12 : -12));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mid1, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      const x = 24 + i * 32;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  };
  drawCircuit(uc, '#39ff14');
  drawCircuit(ue, '#5dff36');
  const upgradeCircuit = reg(configureRepeat(new THREE.CanvasTexture(ucC), 1.5, true, maxAniso));
  const upgradeEmissive = reg(configureRepeat(new THREE.CanvasTexture(ueC), 1.5, true, maxAniso));

  // 6. Classic Omnitrix Hourglass Face Decal (white-black-lime iconic symbol)
  const [omC, om] = makeCanvas(256);
  om.clearRect(0, 0, 256, 256);
  om.beginPath();
  om.arc(128, 128, 122, 0, Math.PI * 2);
  om.fillStyle = '#c4d0c8';
  om.fill();
  om.beginPath();
  om.arc(128, 128, 104, 0, Math.PI * 2);
  om.fillStyle = '#0a0f0b';
  om.fill();
  // Classic white/grey top & bottom hourglass triangles with vibrant lime accent
  om.save();
  om.beginPath();
  om.arc(128, 128, 96, 0, Math.PI * 2);
  om.clip();
  om.fillStyle = '#80ff1c';
  om.beginPath();
  om.moveTo(28, 28);
  om.lineTo(228, 28);
  om.lineTo(138, 128);
  om.lineTo(228, 228);
  om.lineTo(28, 228);
  om.lineTo(118, 128);
  om.closePath();
  om.fill();
  // Crisp inner white outline bevel for classic series feel
  om.strokeStyle = '#ffffff';
  om.lineWidth = 7;
  om.stroke();
  om.restore();
  // 4 silver bezel rivets
  om.fillStyle = '#7cff1a';
  for (const [rx, ry] of [
    [128, 16],
    [128, 240],
    [16, 128],
    [240, 128],
  ]) {
    om.beginPath();
    om.arc(rx, ry, 7, 0, Math.PI * 2);
    om.fill();
  }
  const omnitrixFace = reg(new THREE.CanvasTexture(omC));
  omnitrixFace.colorSpace = THREE.SRGBColorSpace;
  omnitrixFace.anisotropy = maxAniso;

  // 7. Soft radial contact shadow
  const [csC, cs] = makeCanvas(128);
  const grad = cs.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  cs.fillStyle = grad;
  cs.fillRect(0, 0, 128, 128);
  const contactShadow = reg(new THREE.CanvasTexture(csC));

  // 8. Crater scorch & glowing emerald crack decal
  const [scC, sc] = makeCanvas(512);
  const sg = sc.createRadialGradient(256, 256, 18, 256, 256, 248);
  sg.addColorStop(0, 'rgba(120, 255, 40, 0.75)');
  sg.addColorStop(0.18, 'rgba(40, 120, 25, 0.55)');
  sg.addColorStop(0.42, 'rgba(12, 14, 12, 0.72)');
  sg.addColorStop(0.75, 'rgba(18, 16, 14, 0.35)');
  sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sc.fillStyle = sg;
  sc.fillRect(0, 0, 512, 512);
  sc.strokeStyle = 'rgba(140, 255, 50, 0.85)';
  sc.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.15;
    sc.beginPath();
    sc.moveTo(256 + Math.cos(a) * 20, 256 + Math.sin(a) * 20);
    sc.lineTo(256 + Math.cos(a + 0.12) * 85, 256 + Math.sin(a + 0.12) * 85);
    sc.lineTo(256 + Math.cos(a - 0.08) * 145, 256 + Math.sin(a - 0.08) * 145);
    sc.stroke();
  }
  const scorchDecal = reg(new THREE.CanvasTexture(scC));
  scorchDecal.colorSpace = THREE.SRGBColorSpace;
  scorchDecal.anisotropy = maxAniso;

  // 9. Stylized water ripple bump
  const [wnC, wn] = makeCanvas(256);
  wn.fillStyle = '#808080';
  wn.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = (i * 59) % 256;
    const y = (i * 97) % 256;
    const r = 10 + (i % 24);
    wn.strokeStyle = 'rgba(215,215,215,0.28)';
    wn.lineWidth = 3;
    wn.beginPath();
    wn.ellipse(x, y, r, r * 0.45, 0.2, 0, Math.PI * 2);
    wn.stroke();
  }
  const waterNormal = reg(configureRepeat(new THREE.CanvasTexture(wnC), 5, false, maxAniso));

  // 10. Grandpa Max's classic red Hawaiian floral shirt
  const [hsC, hs] = makeCanvas(128);
  hs.fillStyle = '#c82333';
  hs.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 18; i++) {
    const x = (i * 37 + 12) % 128;
    const y = (i * 53 + 16) % 128;
    hs.fillStyle = '#ffd166';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      hs.beginPath();
      hs.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4.2, 0, Math.PI * 2);
      hs.fill();
    }
    hs.fillStyle = '#fff4d6';
    hs.beginPath();
    hs.arc(x, y, 2.5, 0, Math.PI * 2);
    hs.fill();
  }
  const hawaiianShirt = reg(configureRepeat(new THREE.CanvasTexture(hsC), 1.5, true, maxAniso));

  // 11. Twilight summer sunset sky dome gradient (equator is at y = 256 on SphereGeometry)
  const [skC, sk] = makeCanvas(512);
  const skyGrad = sk.createLinearGradient(0, 0, 0, 512);
  skyGrad.addColorStop(0.0, '#070e1f'); // deep starry indigo zenith
  skyGrad.addColorStop(0.24, '#13264a');
  skyGrad.addColorStop(0.38, '#2d4670');
  skyGrad.addColorStop(0.46, '#6e5878'); // warm dusk violet
  skyGrad.addColorStop(0.51, '#c9714d'); // sunset coral-amber above mountains
  skyGrad.addColorStop(0.55, '#eb9f58'); // golden horizon band
  skyGrad.addColorStop(0.62, '#3c4d63'); // fog blend
  skyGrad.addColorStop(1.0, '#1e2835');
  sk.fillStyle = skyGrad;
  sk.fillRect(0, 0, 512, 512);
  // Warm low setting sun glow just above the eastern mountain ridge
  const sunGlow = sk.createRadialGradient(210, 268, 8, 210, 268, 125);
  sunGlow.addColorStop(0, 'rgba(255, 232, 168, 0.92)');
  sunGlow.addColorStop(0.32, 'rgba(255, 152, 74, 0.48)');
  sunGlow.addColorStop(1, 'rgba(255, 120, 60, 0)');
  sk.fillStyle = sunGlow;
  sk.fillRect(0, 0, 512, 512);
  const skyDome = reg(new THREE.CanvasTexture(skC));
  skyDome.colorSpace = THREE.SRGBColorSpace;

  return {
    groundDetail,
    groundBump,
    rockBump,
    barkBump,
    upgradeCircuit,
    upgradeEmissive,
    omnitrixFace,
    contactShadow,
    scorchDecal,
    waterNormal,
    hawaiianShirt,
    skyDome,
    dispose: () => {
      for (const t of textures) t.dispose();
    },
  };
}
