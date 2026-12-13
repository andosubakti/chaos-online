import * as THREE from 'three';

export interface MaterialLibrary {
  metalBump: THREE.CanvasTexture;
  hexTechBump: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  deckMap: THREE.CanvasTexture;
  holoGridTex: THREE.CanvasTexture;
  runeTexture: THREE.CanvasTexture;
  contactShadowTexture: THREE.CanvasTexture;
  ironSteel: THREE.MeshStandardMaterial;
  ironChrome: THREE.MeshStandardMaterial;
  ironArmorDark: THREE.MeshStandardMaterial;
  ironAccent: THREE.MeshStandardMaterial;
  terraAlloy: THREE.MeshStandardMaterial;
  terraTitanium: THREE.MeshStandardMaterial;
  terraDeck: THREE.MeshStandardMaterial;
  terraAccent: THREE.MeshStandardMaterial;
  astralObsidian: THREE.MeshStandardMaterial;
  astralTrim: THREE.MeshStandardMaterial;
  astralCyanCrystal: THREE.MeshStandardMaterial;
  astralMagentaCrystal: THREE.MeshStandardMaterial;
  holoShieldMat: THREE.MeshBasicMaterial;
  oreCrystal: THREE.MeshStandardMaterial;
  oreDepleted: THREE.MeshStandardMaterial;
  basaltRock: THREE.MeshStandardMaterial;
  alienSpire: THREE.MeshStandardMaterial;
  alienCanopy: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function makeHexTechBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle metallic micro-brush
  for (let y = 0; y < 256; y += 2) {
    const v = 120 + Math.floor(Math.sin(y * 1.3) * 8 + Math.random() * 10);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 2);
  }

  // Sci-fi hexagonal armor plating grooves
  ctx.strokeStyle = '#303030';
  ctx.lineWidth = 2.5;
  const r = 24;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let row = -1; row < 10; row++) {
    for (let col = -1; col < 10; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Diagonal tech seam bevels
  ctx.strokeStyle = '#b8b8b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(256, 64);
  ctx.moveTo(0, 192);
  ctx.lineTo(256, 192);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeSciFiDeckTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1d2536';
  ctx.fillRect(0, 0, 512, 512);

  // Tech panel grid
  ctx.strokeStyle = '#2d3a54';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Concentric glowing landing-pad rings
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(256, 256, 210, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(256, 256, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Corner hazard ticks
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#f59e0b';
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    ctx.save();
    ctx.translate(256 + Math.cos(ang) * 182, 256 + Math.sin(ang) * 182);
    ctx.rotate(ang);
    ctx.fillRect(-5, -14, 10, 28);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeHoloGridTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = 2;
  const r = 18;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let row = -1; row < 12; row++) {
    for (let col = -1; col < 12; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeMetalBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const v = 115 + Math.floor(Math.sin(y * 1.7) * 12 + Math.random() * 12);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.strokeStyle = '#323232';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.strokeRect(6, 134, 244, 116);

  // Diagonal beveled tech vents
  ctx.strokeStyle = '#242424';
  ctx.lineWidth = 4;
  for (let x = 32; x <= 224; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 12, 42);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeStoneBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7c7c7c';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 2 + Math.random() * 7;
    const v = 90 + Math.floor(Math.random() * 80);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(x, y, r, r * 0.7);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeRuneCircleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  // High-tech sci-fi arcane holographic rings
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#e879f9';
  ctx.lineWidth = 3;
  ctx.setLineDash([28, 12]);
  ctx.beginPath();
  ctx.arc(cx, cy, 210, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Octagonal circuit geometry
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 3.5;
  for (let s = 0; s < 2; s++) {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = (i * Math.PI) / 2 + (s * Math.PI) / 4;
      const x = cx + Math.cos(a) * 184;
      const y = cy + Math.sin(a) * 184;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Radial holographic emitter nodes
  ctx.fillStyle = '#e879f9';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 222, cy + Math.sin(a) * 222, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 130);
  grad.addColorStop(0, 'rgba(34, 211, 238, 0.58)');
  grad.addColorStop(0.55, 'rgba(232, 121, 249, 0.24)');
  grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 130, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(4, 6, 14, 0.74)');
  grad.addColorStop(0.6, 'rgba(4, 6, 14, 0.36)');
  grad.addColorStop(1, 'rgba(4, 6, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer): MaterialLibrary {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const metalBump = makeMetalBumpTexture(maxAniso);
  const hexTechBump = makeHexTechBumpTexture(maxAniso);
  const stoneBump = makeStoneBumpTexture(maxAniso);
  const deckMap = makeSciFiDeckTexture(maxAniso);
  const holoGridTex = makeHoloGridTexture(maxAniso);
  const runeTexture = makeRuneCircleTexture(maxAniso);
  const contactShadowTexture = makeContactShadowTexture();

  // Iron Dominion (Accretia-inspired futuristic dark titanium-gunmetal + orange plasma)
  const ironSteel = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.9,
    roughness: 0.24,
    bumpMap: hexTechBump,
    bumpScale: 0.08,
  });

  const ironChrome = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.94,
    roughness: 0.16,
  });

  const ironArmorDark = new THREE.MeshStandardMaterial({
    color: 0x1a2230,
    metalness: 0.55,
    roughness: 0.58,
    bumpMap: metalBump,
    bumpScale: 0.06,
  });

  const ironAccent = new THREE.MeshStandardMaterial({
    color: 0xff8533,
    emissive: 0xf97316,
    emissiveIntensity: 2.1,
    roughness: 0.18,
    metalness: 0.2,
  });

  // Terra Union (Bellato-inspired futuristic gold-titanium alloy, white-steel trim & amber plasma)
  const terraAlloy = new THREE.MeshStandardMaterial({
    color: 0xd49b38,
    metalness: 0.88,
    roughness: 0.24,
    bumpMap: hexTechBump,
    bumpScale: 0.06,
  });

  const terraTitanium = new THREE.MeshStandardMaterial({
    color: 0x5c687c,
    metalness: 0.82,
    roughness: 0.32,
    bumpMap: metalBump,
    bumpScale: 0.05,
  });

  const terraDeck = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: deckMap,
    metalness: 0.45,
    roughness: 0.52,
  });

  const terraAccent = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xeab308,
    emissiveIntensity: 2.0,
    roughness: 0.18,
    metalness: 0.15,
  });

  // Astral Order (Cora-inspired futuristic obsidian-nano armor + cyan/magenta hard-light)
  const astralObsidian = new THREE.MeshStandardMaterial({
    color: 0x222040,
    metalness: 0.62,
    roughness: 0.38,
    bumpMap: hexTechBump,
    bumpScale: 0.07,
  });

  const astralTrim = new THREE.MeshStandardMaterial({
    color: 0x818cf8,
    metalness: 0.85,
    roughness: 0.22,
  });

  const astralCyanCrystal = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.9,
    metalness: 0.22,
    roughness: 0.14,
    flatShading: true,
  });

  const astralMagentaCrystal = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xd946ef,
    emissiveIntensity: 1.8,
    metalness: 0.22,
    roughness: 0.16,
    flatShading: true,
  });

  const holoShieldMat = new THREE.MeshBasicMaterial({
    map: holoGridTex,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const oreCrystal = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.95,
    metalness: 0.25,
    roughness: 0.12,
    flatShading: true,
  });

  const oreDepleted = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x0f172a,
    emissiveIntensity: 0.15,
    metalness: 0.2,
    roughness: 0.82,
    flatShading: true,
  });

  const basaltRock = new THREE.MeshStandardMaterial({
    color: 0x262e42,
    metalness: 0.22,
    roughness: 0.8,
    flatShading: true,
  });

  // Alien sci-fi flora (metallic-organic spire trunks + bioluminescent crystalline canopy)
  const alienSpire = new THREE.MeshStandardMaterial({
    color: 0x2c2840,
    metalness: 0.45,
    roughness: 0.55,
    flatShading: true,
  });

  const alienCanopy = new THREE.MeshStandardMaterial({
    color: 0x246b7a,
    emissive: 0x0e4f5c,
    emissiveIntensity: 0.45,
    metalness: 0.3,
    roughness: 0.35,
    flatShading: true,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });

  const allMaterials: THREE.Material[] = [
    ironSteel,
    ironChrome,
    ironArmorDark,
    ironAccent,
    terraAlloy,
    terraTitanium,
    terraDeck,
    terraAccent,
    astralObsidian,
    astralTrim,
    astralCyanCrystal,
    astralMagentaCrystal,
    holoShieldMat,
    oreCrystal,
    oreDepleted,
    basaltRock,
    alienSpire,
    alienCanopy,
    contactShadowMat,
  ];
  const allTextures: THREE.Texture[] = [
    metalBump,
    hexTechBump,
    stoneBump,
    deckMap,
    holoGridTex,
    runeTexture,
    contactShadowTexture,
  ];

  return {
    metalBump,
    hexTechBump,
    stoneBump,
    deckMap,
    holoGridTex,
    runeTexture,
    contactShadowTexture,
    ironSteel,
    ironChrome,
    ironArmorDark,
    ironAccent,
    terraAlloy,
    terraTitanium,
    terraDeck,
    terraAccent,
    astralObsidian,
    astralTrim,
    astralCyanCrystal,
    astralMagentaCrystal,
    holoShieldMat,
    oreCrystal,
    oreDepleted,
    basaltRock,
    alienSpire,
    alienCanopy,
    contactShadowMat,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
