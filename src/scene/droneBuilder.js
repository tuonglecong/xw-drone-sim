import * as THREE from 'three';
import {
  createEsp32PcbTexture,
  createEsp32ShieldTexture,
  createCap470TopTexture,
  createIcLaserTexture,
  createSmdLedBaseTexture,
  createMotorCanTexture,
  createMpu6500Texture,
  createMainPcbCenterSilkscreen,
  createResistorLabelTexture,
  createBatteryTexture,
  createFloatingLabel,
} from './textures.js';

// Shared Realistic PBR Materials (kết hợp RoomEnvironment cho ánh kim loại bạc & thiếc hàn thật)
const MAT = {
  pcbBlack: new THREE.MeshStandardMaterial({ color: 0x13171e, roughness: 0.48, metalness: 0.14 }),
  pcbEdge: new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.65, metalness: 0.1 }),
  solder: new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.96, roughness: 0.14 }),
  silverMetal: new THREE.MeshStandardMaterial({ color: 0xdce4ee, metalness: 0.94, roughness: 0.2 }),
  brushedSilver: new THREE.MeshStandardMaterial({ color: 0xd3dde8, metalness: 0.9, roughness: 0.26 }),
  goldPad: new THREE.MeshStandardMaterial({ color: 0xe0b94b, metalness: 0.92, roughness: 0.22 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xd4a63a, metalness: 0.9, roughness: 0.26 }),
  fluxHalo: new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.28 }),
  icBlack: new THREE.MeshStandardMaterial({ color: 0x191c22, roughness: 0.44, metalness: 0.08 }),
  plasticBlack: new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.52, metalness: 0.06 }),
  plasticWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.36, metalness: 0.02 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xb6c2d0, metalness: 0.94, roughness: 0.18 }),
  ceramicCap: new THREE.MeshPhysicalMaterial({ color: 0xc28a4e, roughness: 0.24, metalness: 0.08, clearcoat: 0.65, clearcoatRoughness: 0.2 }),
  ceramicCap22u: new THREE.MeshPhysicalMaterial({ color: 0xb3743b, roughness: 0.26, metalness: 0.08, clearcoat: 0.6, clearcoatRoughness: 0.22 }),
  propBlack: new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.3, metalness: 0.18 }),
  wireRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 }),
  wireBlue: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42 }),
  wireBlack: new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.48 }),
  wireWhite: new THREE.MeshStandardMaterial({ color: 0xe8eef5, roughness: 0.42 }),
};

// Pre-built shared organic solder geometries (mối hàn nón lõm meniscus giống hàn thiếc thật!)
const TH_SOLDER_GEO = (() => {
  const pts = [
    new THREE.Vector2(0.86, 0.0),
    new THREE.Vector2(0.76, 0.14),
    new THREE.Vector2(0.56, 0.36),
    new THREE.Vector2(0.38, 0.68),
    new THREE.Vector2(0.28, 0.96),
  ];
  return new THREE.LatheGeometry(pts, 18);
})();

const SMD_FILLET_GEO = (() => {
  const geo = new THREE.SphereGeometry(0.5, 14, 10);
  geo.scale(1.0, 0.48, 1.0);
  return geo;
})();

// Pre-built laser-etched textures (tái sử dụng cho 4 kênh motor để tối ưu GPU)
const TEX = {
  mosfetTop: createIcLaserTexture('A6s', 'AO3416', { width: 256, height: 128 }),
  diodeTop: createIcLaserTexture('SL', 'B5819', { cathodeBand: true, width: 256, height: 128 }),
  ldoTop: createIcLaserTexture('6118A', '33PG', { width: 256, height: 140 }),
  mpuChipTop: createIcLaserTexture('MP65', '6500', { pin1Dot: true, width: 192, height: 192 }),
  ch340Top: createIcLaserTexture('CH340C', '2056B4', { pin1Dot: true, width: 256, height: 160 }),
  amsTop: createIcLaserTexture('AMS1117', '3.3V', { width: 256, height: 140 }),
  cap470Vin: createCap470TopTexture('10V', 'RVT'),
  cap470V33: createCap470TopTexture('10V', 'RVT'),
  ledBase: createSmdLedBaseTexture(),
  motorCw: createMotorCanTexture('CW'),
  motorCcw: createMotorCanTexture('CCW'),
};

// Gán ID linh kiện cho toàn bộ mesh con
function tagGroup(group, componentId) {
  group.userData.componentId = componentId;
  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.componentId = componentId;
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return group;
}

// Tạo pad đồng vàng + vệt nhựa thông mờ + giọt thiếc hàn bóng dạng vòm mịn
function createSolderPad(x, y, z, w = 1.05, d = 1.05, heightScale = 1.0) {
  const g = new THREE.Group();

  // Quầng nhựa thông (flux) siêu nhẹ quanh chân hàn tạo cảm giác hàn tay ngoài đời
  const flux = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(w, d) * 0.68, Math.max(w, d) * 0.68, 0.02, 14), MAT.fluxHalo);
  flux.position.set(x, y + 0.015, z);
  g.add(flux);

  // Pad đồng mạ vàng ENIG
  const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), MAT.goldPad);
  pad.position.set(x, y + 0.04, z);
  g.add(pad);

  // Giọt thiếc hàn căng bóng meniscus (mượt hơn khối hộp rất nhiều)
  const blob = new THREE.Mesh(SMD_FILLET_GEO, MAT.solder);
  blob.scale.set(w * 0.88, 0.62 * heightScale, d * 0.88);
  blob.position.set(x, y + 0.14, z);
  g.add(blob);

  return g;
}

// Tạo mối hàn xuyên lỗ (Through-hole solder joint): vòm nón lõm + đầu chân kim loại nhô ra đỉnh!
function createThroughHoleSolder(x, y, z, invert = false, tipMat = MAT.goldPad) {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(TH_SOLDER_GEO, MAT.solder);
  cone.position.set(x, y, z);
  if (invert) cone.rotation.x = Math.PI;
  g.add(cone);

  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.46), tipMat);
  tip.position.set(x, y + (invert ? -0.95 : 0.95), z);
  g.add(tip);
  return g;
}

// Tạo chân cánh chim (gull-wing lead) cong thực tế nối từ thân IC/MOSFET xuống pad hàn
function createGullWingLeg(w = 0.42, topY = 0.52, reachZ = 0.85, dirZ = 1) {
  const g = new THREE.Group();
  const s = dirZ;
  // Đoạn vai đi ngang ra khỏi thân chip
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, reachZ * 0.35), MAT.silverMetal);
  shoulder.position.set(0, topY, s * reachZ * 0.18);
  g.add(shoulder);

  // Đoạn chân nghiêng đi xuống pad PCB
  const knee = new THREE.Mesh(new THREE.BoxGeometry(w, topY - 0.12, 0.18), MAT.silverMetal);
  knee.position.set(0, (topY + 0.14) * 0.5, s * reachZ * 0.48);
  knee.rotation.x = -s * 0.38;
  g.add(knee);

  // Đoạn bàn chân phẳng nằm trong mối hàn thiếc
  const foot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, reachZ * 0.48), MAT.silverMetal);
  foot.position.set(0, 0.16, s * reachZ * 0.78);
  g.add(foot);
  return g;
}

// Tạo bóng đèn LED SMD 0603/0805 CHI TIẾT NHƯ NGOÀI ĐỜI (đế gốm trắng + vạch cực âm + nhân phát quang + chóa trong suốt)
function createRealisticSmdLed(hexColor, initialIntensity = 0.25, scale = 1.0) {
  const g = new THREE.Group();

  // 2 pad hàn thiếc 2 đầu
  g.add(createSolderPad(-0.95, 0, 0, 0.72, 1.05, 0.9));
  g.add(createSolderPad(0.95, 0, 0, 0.72, 1.05, 0.9));

  // Đế gốm trắng SMD in vạch xanh Cathode (-) và chén phản xạ vàng
  const baseMats = [
    MAT.silverMetal, MAT.silverMetal,
    new THREE.MeshStandardMaterial({ map: TEX.ledBase, roughness: 0.35 }),
    MAT.plasticWhite, MAT.plasticWhite, MAT.plasticWhite,
  ];
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 0.95), baseMats);
  base.position.set(0, 0.22, 0);
  g.add(base);

  // 2 đầu cực thiếc bọc mép đế gốm
  [-0.84, 0.84].forEach((cx) => {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.98), MAT.solder);
    cap.position.set(cx, 0.23, 0);
    g.add(cap);
  });

  // Nhân chip bán dẫn phát quang nhỏ bên trong chén vàng
  const dieMat = new THREE.MeshStandardMaterial({
    color: hexColor,
    emissive: hexColor,
    emissiveIntensity: initialIntensity,
    roughness: 0.15,
  });
  const die = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.36), dieMat);
  die.position.set(-0.04, 0.45, 0);
  g.add(die);

  // Sợi dây vàng siêu mảnh (bond wire) nối từ nhân chip sang cực
  const bondWire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), MAT.goldPad);
  bondWire.rotation.z = Math.PI / 2.5;
  bondWire.position.set(0.14, 0.52, 0);
  g.add(bondWire);

  // Chóa nhựa epoxy trong suốt bóng loáng phủ bên trên (Clear/tinted glossy lens)
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: hexColor,
    emissiveIntensity: initialIntensity * 0.28,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.58,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const lens = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.82), lensMat);
  lens.position.set(0, 0.46, 0);
  g.add(lens);

  g.scale.setScalar(scale);

  // Cho phép đồng bộ chỉnh độ sáng cho cả nhân die lẫn chóa nhựa từ bên ngoài
  g.userData.ledMaterial = {
    set emissiveIntensity(val) {
      dieMat.emissiveIntensity = val;
      lensMat.emissiveIntensity = val * 0.32;
    },
    get emissiveIntensity() {
      return dieMat.emissiveIntensity;
    },
  };
  return g;
}

// Tạo điện trở SMD 0603 (mã số rõ nét) hoặc tụ gốm MLCC (0603 = 100nF, 0805 = 22uF) kèm mối hàn mượt
function createSmdPassive(type, spec = '') {
  const g = new THREE.Group();
  const is0805 = type === 'cap22u';
  const bodyW = is0805 ? 2.0 : 1.6;
  const bodyH = is0805 ? 0.82 : 0.56;
  const bodyD = is0805 ? 1.25 : 0.86;
  const padX = is0805 ? 1.02 : 0.86;

  g.add(createSolderPad(-padX, 0, 0, is0805 ? 0.85 : 0.68, bodyD + 0.16, is0805 ? 1.15 : 0.85));
  g.add(createSolderPad(padX, 0, 0, is0805 ? 0.85 : 0.68, bodyD + 0.16, is0805 ? 1.15 : 0.85));

  // 2 nắp thiếc bạc mạ Niken-Thiếc ôm 2 đầu
  const capW = is0805 ? 0.42 : 0.32;
  const capGeo = new THREE.BoxGeometry(capW, bodyH + 0.03, bodyD + 0.03);
  const capL = new THREE.Mesh(capGeo, MAT.solder);
  capL.position.set(-(bodyW - capW) * 0.5, bodyH / 2 + 0.08, 0);
  const capR = new THREE.Mesh(capGeo, MAT.solder);
  capR.position.set((bodyW - capW) * 0.5, bodyH / 2 + 0.08, 0);
  g.add(capL, capR);

  if (type === 'resistor') {
    const topTex = createResistorLabelTexture(spec);
    const mats = [
      MAT.icBlack, MAT.icBlack,
      new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.4 }),
      MAT.icBlack, MAT.icBlack, MAT.icBlack,
    ];
    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW - capW * 1.85, bodyH, bodyD), mats);
    body.position.set(0, bodyH / 2 + 0.08, 0);
    g.add(body);
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW - capW * 1.8, bodyH, bodyD),
      is0805 ? MAT.ceramicCap22u : MAT.ceramicCap
    );
    body.position.set(0, bodyH / 2 + 0.08, 0);
    g.add(body);
  }
  return g;
}

// Tạo MOSFET SOT-23 (AO3416) — có chữ khắc laser "A6s AO3416", 3 chân cánh chim bạc & mối hàn mịn
function createSot23Mosfet() {
  const g = new THREE.Group();
  const mats = [
    MAT.icBlack, MAT.icBlack,
    new THREE.MeshStandardMaterial({ map: TEX.mosfetTop, roughness: 0.42, metalness: 0.08 }),
    MAT.icBlack, MAT.icBlack, MAT.icBlack,
  ];
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.96, 1.35), mats);
  body.position.set(0, 0.62, 0);
  g.add(body);

  // Pin 1 (Gate) & Pin 2 (Source) bên +Z, Pin 3 (Drain) bên -Z
  [
    { x: -0.95, dir: 1 },
    { x: 0.95, dir: 1 },
    { x: 0.0, dir: -1 },
  ].forEach(({ x, dir }) => {
    const leg = createGullWingLeg(0.42, 0.46, 0.85, dir);
    leg.position.set(x, 0, dir * 0.58);
    g.add(leg);
    g.add(createSolderPad(x, 0, dir * 1.2, 0.78, 0.92, 0.95));
  });

  return g;
}

// Tạo Diode Schottky SOD-123 (B5819W) — khắc laser "SL B5819" + VẠCH BẠC CATHODE + chân cánh chim
function createSod123Diode() {
  const g = new THREE.Group();
  const mats = [
    MAT.icBlack, MAT.icBlack,
    new THREE.MeshStandardMaterial({ map: TEX.diodeTop, roughness: 0.38, metalness: 0.1 }),
    MAT.icBlack, MAT.icBlack, MAT.icBlack,
  ];
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.05, 1.6), mats);
  body.position.set(0, 0.66, 0);
  g.add(body);

  // 2 chân cánh chim bạc 2 đầu X
  [-1, 1].forEach((dirX) => {
    const leg = createGullWingLeg(0.65, 0.5, 0.68, 1);
    leg.rotation.y = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
    leg.position.set(dirX * 1.3, 0, 0);
    g.add(leg);
    g.add(createSolderPad(dirX * 1.82, 0, 0, 0.96, 1.15, 1.0));
  });

  return g;
}

// Tạo IC Ổn áp SOT-89 (ME6118A33PG) — khắc laser "6118A 33PG" + miếng tản nhiệt bạc + 3 chân bạc
function createSot89Ldo() {
  const g = new THREE.Group();
  const mats = [
    MAT.icBlack, MAT.icBlack,
    new THREE.MeshStandardMaterial({ map: TEX.ldoTop, roughness: 0.42, metalness: 0.08 }),
    MAT.icBlack, MAT.icBlack, MAT.icBlack,
  ];
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.5, 2.55), mats);
  body.position.set(0, 0.84, 0);
  g.add(body);

  // Tab tản nhiệt bạc rộng phía -Z (VIN)
  const tab = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.46, 1.25), MAT.silverMetal);
  tab.position.set(0, 0.3, -1.52);
  g.add(tab);
  g.add(createSolderPad(0, 0, -1.85, 2.35, 1.35, 1.2));

  // 3 chân phía +Z: GND (-1.5), VIN (0), VOUT (+1.5)
  [-1.5, 0, 1.5].forEach((lx) => {
    const leg = createGullWingLeg(0.56, 0.56, 0.95, 1);
    leg.position.set(lx, 0, 1.15);
    g.add(leg);
    g.add(createSolderPad(lx, 0, 1.9, 0.88, 1.15, 1.05));
  });

  return g;
}

// Tạo tụ hóa nhôm SMD 470uF 10V SIÊU CHI TIẾT: đế nhựa vát 2 góc cực dương, thân nhôm phay bạc, đỉnh in "470 10V RVT" + vạch đen cực âm!
function createAluminumCap470uF(topTexture) {
  const g = new THREE.Group();

  // Đế nhựa đen vuông vát 2 góc bên cực DƯƠNG (+X) giống tụ SMD ngoài đời
  const s = 3.25;
  const ch = 1.05;
  const baseShape = new THREE.Shape();
  baseShape.moveTo(-s, -s);
  baseShape.lineTo(s - ch, -s);
  baseShape.lineTo(s, -s + ch);
  baseShape.lineTo(s, s - ch);
  baseShape.lineTo(s - ch, s);
  baseShape.lineTo(-s, s);
  baseShape.closePath();

  const baseGeo = new THREE.ExtrudeGeometry(baseShape, { depth: 0.72, bevelEnabled: false });
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, MAT.plasticBlack);
  baseMesh.position.y = 0.78;
  g.add(baseMesh);

  // 2 chân nhôm phẳng uốn từ dưới đế ra 2 mối hàn thiếc sáng bóng
  [-1, 1].forEach((dirX) => {
    const lead = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.95), MAT.silverMetal);
    lead.position.set(dirX * 3.15, 0.16, 0);
    g.add(lead);
    g.add(createSolderPad(dirX * 3.35, 0, 0, 1.55, 1.75, 1.15));
  });

  // Thân trụ nhôm bạc bóng (mặt trên phủ texture in thông số "470 / 10V / RVT" + vạch đen cực âm)
  const capTopMat = new THREE.MeshStandardMaterial({
    map: topTexture,
    metalness: 0.72,
    roughness: 0.26,
  });
  const canMats = [MAT.silverMetal, capTopMat, MAT.silverMetal];
  const can = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 5.25, 36), canMats);
  can.position.set(0, 3.42, 0);
  // Xoay nhẹ để dải đen cực âm nằm đúng phía -X (chân GND)
  can.rotation.y = 0;
  g.add(can);

  // Vành mí cuộn kim loại (rolled rim) ở mép trên tụ nhôm
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.96, 0.14, 12, 36), MAT.silverMetal);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 6.02, 0);
  g.add(rim);

  // Đường thắt cổ gần đáy vỏ tụ nhôm
  const groove = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.08, 10, 32), MAT.steel);
  groove.rotation.x = Math.PI / 2;
  groove.position.set(0, 1.25, 0);
  g.add(groove);

  return g;
}

// Tạo giắc trắng MX1.25-2P hoặc PH2.0-2P với chân đồng và mối hàn mịn
function createWhiteConnector(width, height, depth, pinCount = 2) {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), MAT.plasticWhite);
  housing.position.set(0, height / 2 + 0.06, 0);
  g.add(housing);

  const cavity = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.78, height * 0.68, depth * 0.45),
    MAT.plasticBlack
  );
  cavity.position.set(0, height * 0.52, depth * 0.32);
  g.add(cavity);

  const spacing = width / (pinCount + 1);
  for (let i = 0; i < pinCount; i++) {
    const px = -width / 2 + spacing * (i + 1);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, depth * 0.78), MAT.silverMetal);
    pin.position.set(px, height * 0.45, -depth * 0.08);
    g.add(pin);
    g.add(createSolderPad(px, 0, -depth * 0.62, 0.88, 1.05, 1.1));
  }
  // 2 tai ngàm cơ khí mạ bạc bên hông được hàn dính xuống PCB
  [-1, 1].forEach((s) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.9), MAT.silverMetal);
    tab.position.set(s * (width * 0.52), 0.72, 0);
    g.add(tab);
    g.add(createSolderPad(s * (width * 0.58), 0, 0, 0.92, 1.35, 1.1));
  });

  return g;
}

// Tạo thanh header cái 15 chân (H1 / H2) có mối hàn nón mượt ở mặt dưới
function createFemaleHeader15P() {
  const g = new THREE.Group();
  const pitch = 2.54;
  const len = 15 * pitch;
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.54, 8.5, len), MAT.plasticBlack);
  body.position.set(0, 4.3, 0);
  g.add(body);

  for (let i = 0; i < 15; i++) {
    const pz = (i - 7) * pitch;
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.25, 0.88), MAT.goldPad);
    hole.position.set(0, 8.56, pz);
    g.add(hole);

    // Mối hàn nón lõm + đầu chân kim loại ở mặt dưới PCB
    g.add(createThroughHoleSolder(0, -1.62, pz, true, MAT.silverMetal));

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.08, 14), MAT.goldPad);
    pad.position.set(0, 0.05, pz);
    g.add(pad);
  }
  return g;
}

// Tạo thân PCB khung chữ X màu đen liền khối (XW_Z1_V2.0)
function createMainXFramePcb() {
  const group = new THREE.Group();
  const pcbThick = 1.6;

  const centerShape = new THREE.Shape();
  const cw = 23;
  const ch = 30;
  const r = 4;
  centerShape.moveTo(-cw + r, -ch);
  centerShape.lineTo(cw - r, -ch);
  centerShape.quadraticCurveTo(cw, -ch, cw, -ch + r);
  centerShape.lineTo(cw, ch - r);
  centerShape.quadraticCurveTo(cw, ch, cw - r, ch);
  centerShape.lineTo(-cw + r, ch);
  centerShape.quadraticCurveTo(-cw, ch, -cw, ch - r);
  centerShape.lineTo(-cw, -ch + r);
  centerShape.quadraticCurveTo(-cw, -ch, -cw + r, -ch);

  const extrudeSettings = { depth: pcbThick, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2 };
  const centerGeo = new THREE.ExtrudeGeometry(centerShape, extrudeSettings);
  centerGeo.rotateX(Math.PI / 2);
  const centerMesh = new THREE.Mesh(centerGeo, [MAT.pcbBlack, MAT.pcbEdge]);
  centerMesh.position.y = pcbThick;
  group.add(centerMesh);

  const silkTex = createMainPcbCenterSilkscreen();
  const silkPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 60),
    new THREE.MeshBasicMaterial({ map: silkTex, transparent: true, depthWrite: false })
  );
  silkPlane.rotation.x = -Math.PI / 2;
  silkPlane.position.y = pcbThick + 0.14;
  group.add(silkPlane);

  const armSpecs = [
    { x: -54, z: -54 },
    { x: 54, z: -54 },
    { x: -54, z: 54 },
    { x: 54, z: 54 },
  ];

  armSpecs.forEach(({ x, z }) => {
    const start = new THREE.Vector2(Math.sign(x) * 18, Math.sign(z) * 22);
    const end = new THREE.Vector2(x, z);
    const dist = start.distanceTo(end);
    const angle = Math.atan2(end.y - start.y, end.x - start.x);

    const armShape = new THREE.Shape();
    const aw = 5.4;
    armShape.moveTo(0, -aw);
    armShape.lineTo(dist, -aw * 0.85);
    armShape.lineTo(dist, aw * 0.85);
    armShape.lineTo(0, aw);
    armShape.closePath();

    const slot = new THREE.Path();
    slot.moveTo(dist * 0.22, -1.7);
    slot.lineTo(dist * 0.68, -1.7);
    slot.lineTo(dist * 0.68, 1.7);
    slot.lineTo(dist * 0.22, 1.7);
    slot.closePath();
    armShape.holes.push(slot);

    const armGeo = new THREE.ExtrudeGeometry(armShape, { depth: pcbThick, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 1 });
    armGeo.rotateX(Math.PI / 2);
    const armMesh = new THREE.Mesh(armGeo, [MAT.pcbBlack, MAT.pcbEdge]);
    armMesh.position.set(start.x, pcbThick, start.y);
    armMesh.rotation.y = -angle;
    group.add(armMesh);

    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, 7.6, 0, Math.PI * 2, false);
    const motorHole = new THREE.Path();
    motorHole.absarc(0, 0, 4.45, 0, Math.PI * 2, true);
    ringShape.holes.push(motorHole);

    const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: pcbThick, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 1 });
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, [MAT.pcbBlack, MAT.pcbEdge]);
    ringMesh.position.set(x, pcbThick, z);
    group.add(ringMesh);

    const collarMat = MAT.plasticBlack.clone();
    collarMat.side = THREE.DoubleSide;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 8.5, 28, 1, true), collarMat);
    collar.position.set(x, 0.5, z);
    group.add(collar);
  });

  return group;
}

// Tạo bo ESP32-DEVKITV1 CHÂN THỰC NHƯ NGOÀI ĐỜI (ánh bạc kim loại, chân hàn bán nguyệt castellated, CH340C, AMS1117, USB-C bạc, nút nhấn bạc, LED thật!)
function createEsp32Module() {
  const g = new THREE.Group();
  const pcbW = 28;
  const pcbL = 51.5;
  const pcbH = 1.6;

  // Thân PCB ESP32
  const topTex = createEsp32PcbTexture();
  const pcbMats = [
    MAT.pcbEdge, MAT.pcbEdge,
    new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.44, metalness: 0.14 }),
    MAT.pcbBlack, MAT.pcbEdge, MAT.pcbEdge,
  ];
  const board = new THREE.Mesh(new THREE.BoxGeometry(pcbW, pcbH, pcbL), pcbMats);
  board.position.y = pcbH / 2;
  g.add(board);

  // Module ESP-WROOM-32 PCB nền phía trước (-Z)
  const wroomPcb = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.85, 25.5), MAT.pcbBlack);
  wroomPcb.position.set(0, pcbH + 0.42, -12.8);
  g.add(wroomPcb);

  // 38 mối hàn chân bán nguyệt (castellated half-moon silver pads) dọc 2 bên & cạnh sau module ESP-WROOM-32!
  for (let i = 0; i < 14; i++) {
    const cz = -19.2 + i * 1.27;
    [-9.05, 9.05].forEach((cx) => {
      const fillet = new THREE.Mesh(SMD_FILLET_GEO, MAT.solder);
      fillet.scale.set(0.68, 0.72, 0.55);
      fillet.position.set(cx, pcbH + 0.25, cz);
      g.add(fillet);
    });
  }
  for (let i = 0; i < 10; i++) {
    const cx = -5.7 + i * 1.27;
    const fillet = new THREE.Mesh(SMD_FILLET_GEO, MAT.solder);
    fillet.scale.set(0.55, 0.72, 0.68);
    fillet.position.set(cx, pcbH + 0.25, -0.05);
    g.add(fillet);
  }

  // Anten WiFi ziczac mạ bạc/vàng thực tế ở đầu module (-Z)
  const antMat = MAT.silverMetal;
  const antBar = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.12, 0.55), antMat);
  antBar.position.set(0, pcbH + 0.9, -24.2);
  g.add(antBar);
  for (let i = -3; i <= 3; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 3.6), antMat);
    tooth.position.set(i * 2.1, pcbH + 0.9, -22.5);
    g.add(tooth);
  }
  const antCross = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.12, 0.55), antMat);
  antCross.position.set(0, pcbH + 0.9, -20.8);
  g.add(antCross);

  // Nắp chắn nhiễu RF kim loại BẠC PHAY XƯỚC bóng chân thực
  const shieldTex = createEsp32ShieldTexture();
  const shieldTopMat = new THREE.MeshStandardMaterial({
    map: shieldTex,
    metalness: 0.88,
    roughness: 0.22,
  });
  const shieldMats = [
    MAT.silverMetal, MAT.silverMetal,
    shieldTopMat,
    MAT.silverMetal, MAT.silverMetal, MAT.silverMetal,
  ];
  const shield = new THREE.Mesh(new THREE.BoxGeometry(16.2, 2.85, 17.6), shieldMats);
  shield.position.set(0, pcbH + 2.26, -10.0);
  g.add(shield);

  // Viền bo nhẹ ánh bạc trên nắp RF
  const shieldBevel = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.22, 17.8), MAT.silverMetal);
  shieldBevel.position.set(0, pcbH + 0.95, -10.0);
  g.add(shieldBevel);

  // Chip nạp CH340C (SOIC-16 với chữ laser + 16 chân cánh chim bạc + mối hàn)
  const ch340Group = new THREE.Group();
  const ch340Mats = [
    MAT.icBlack, MAT.icBlack,
    new THREE.MeshStandardMaterial({ map: TEX.ch340Top, roughness: 0.42 }),
    MAT.icBlack, MAT.icBlack, MAT.icBlack,
  ];
  const ch340Body = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.15, 9.8), ch340Mats);
  ch340Body.position.set(0, 0.68, 0);
  ch340Group.add(ch340Body);
  for (let i = 0; i < 8; i++) {
    const lz = -4.2 + i * 1.2;
    [-1, 1].forEach((side) => {
      const leg = createGullWingLeg(0.38, 0.5, 0.65, 1);
      leg.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      leg.position.set(side * 1.9, 0, lz);
      ch340Group.add(leg);
      ch340Group.add(createSolderPad(side * 2.45, 0, lz, 0.65, 0.55, 0.75));
    });
  }
  ch340Group.position.set(1.2, pcbH, 10.5);
  g.add(ch340Group);

  // Thạch anh vỏ bạc 12MHz nhỏ bên cạnh CH340C
  const xtal = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.7, 3.2), MAT.silverMetal);
  xtal.position.set(6.5, pcbH + 0.38, 10.5);
  g.add(xtal);
  g.add(createSolderPad(6.5, pcbH, 8.7, 1.4, 0.6, 0.7));
  g.add(createSolderPad(6.5, pcbH, 12.3, 1.4, 0.6, 0.7));

  // IC ổn áp AMS1117-3.3 trên ESP32 (SOT-223 khắc chữ + tab bạc + 3 chân bạc)
  const amsGroup = new THREE.Group();
  const amsMats = [
    MAT.icBlack, MAT.icBlack,
    new THREE.MeshStandardMaterial({ map: TEX.amsTop, roughness: 0.42 }),
    MAT.icBlack, MAT.icBlack, MAT.icBlack,
  ];
  const amsBody = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 6.4), amsMats);
  amsBody.position.set(0, 0.76, 0);
  amsGroup.add(amsBody);
  const amsTab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 3.2), MAT.silverMetal);
  amsTab.position.set(-2.15, 0.26, 0);
  amsGroup.add(amsTab);
  amsGroup.add(createSolderPad(-2.35, 0, 0, 1.2, 3.6, 1.0));
  [-2.2, 0, 2.2].forEach((lz) => {
    const leg = createGullWingLeg(0.62, 0.52, 0.85, 1);
    leg.rotation.y = Math.PI / 2;
    leg.position.set(1.65, 0, lz);
    amsGroup.add(leg);
    amsGroup.add(createSolderPad(2.3, 0, lz, 0.9, 0.95, 0.9));
  });
  amsGroup.position.set(-6.0, pcbH, 11.2);
  g.add(amsGroup);

  // Vài tụ lọc & điện trở nhỏ trên mặt bo ESP32 cho sống động như mạch thật
  [[-6.2, 4.5, 'cap22u'], [5.5, 4.5, 'cap100n'], [-2.0, 17.2, 'resistor', '103'], [2.2, 17.2, 'resistor', '103']].forEach(([px, pz, type, code]) => {
    const p = createSmdPassive(type, code || '');
    p.scale.setScalar(0.82);
    p.position.set(px, pcbH, pz);
    g.add(p);
  });

  // Cổng USB-C vỏ thép BẠC BÓNG ở ĐUÔI (+Z) với lưỡi tiếp điểm & 4 mối hàn tai giữ!
  const usbGroup = new THREE.Group();
  const usbShell = new THREE.Mesh(new THREE.BoxGeometry(9.0, 3.25, 7.4), MAT.silverMetal);
  usbShell.position.set(0, 1.68, 0);
  usbGroup.add(usbShell);
  const usbCavity = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.85, 1.4), MAT.plasticBlack);
  usbCavity.position.set(0, 1.68, 3.2);
  usbGroup.add(usbCavity);
  const usbTongue = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 1.6), MAT.goldPad);
  usbTongue.position.set(0, 1.68, 3.0);
  usbGroup.add(usbTongue);
  // 4 mối hàn chân vỏ giữ cổng USB-C chắc chắn
  [[-4.7, -2.0], [4.7, -2.0], [-4.7, 2.0], [4.7, 2.0]].forEach(([ux, uz]) => {
    usbGroup.add(createSolderPad(ux, 0, uz, 1.1, 1.4, 1.25));
  });
  usbGroup.position.set(0, pcbH, 22.8);
  g.add(usbGroup);

  // 2 nút bấm EN (trái) và BOOT (phải) vỏ bạc + 4 mối hàn góc
  [-7.2, 7.2].forEach((bx) => {
    const swGroup = new THREE.Group();
    const swMetal = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.25, 4.2), MAT.silverMetal);
    swMetal.position.set(0, 0.68, 0);
    const swBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.94, 0.85, 16), MAT.plasticBlack);
    swBtn.position.set(0, 1.52, 0);
    swGroup.add(swMetal, swBtn);
    [[-1.65, -1.6], [1.65, -1.6], [-1.65, 1.6], [1.65, 1.6]].forEach(([sx, sz]) => {
      swGroup.add(createSolderPad(sx, 0, sz, 0.65, 0.75, 0.8));
    });
    swGroup.position.set(bx, pcbH, 21.4);
    g.add(swGroup);
  });

  // Đèn LED đỏ báo nguồn & LED xanh GPIO2 trên ESP32 (dùng cấu trúc LED SMD chóa trong suốt thật!)
  const pwrLed = createRealisticSmdLed(0xef4444, 1.8, 0.92);
  pwrLed.position.set(-4.2, pcbH, 18.8);
  g.add(pwrLed);

  const blueLed = createRealisticSmdLed(0x3b82f6, 0.3, 0.92);
  blueLed.position.set(4.2, pcbH, 18.8);
  g.add(blueLed);
  g.userData.gpio2LedMat = blueLed.userData.ledMaterial;

  // 30 chân Header đực + mối hàn thiếc hình nón lõm bóng + đầu chân nhô lên mặt trên ESP32
  const pitch = 2.54;
  [-12.7, 12.7].forEach((hx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 15 * pitch), MAT.plasticBlack);
    strip.position.set(hx, -1.25, 0);
    g.add(strip);

    for (let i = 0; i < 15; i++) {
      const pz = (i - 7) * pitch;
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 8.8, 0.62), MAT.goldPad);
      pin.position.set(hx, -4.1, pz);
      g.add(pin);

      // Mối hàn nón lõm meniscus + chóp chân vàng nhô lên trên đỉnh mối hàn!
      g.add(createThroughHoleSolder(hx, pcbH, pz, false, MAT.goldPad));
    }
  });

  return tagGroup(g, 'BOARD1');
}

// Tạo cảm biến MPU6500 màu xanh dương nằm dưới ESP32 (chip QFN khắc chữ + chân hàn xung quanh)
function createMpu6500Module() {
  const g = new THREE.Group();
  const w = 15;
  const l = 25;
  const h = 1.2;

  const topTex = createMpu6500Texture();
  const mats = [
    MAT.pcbEdge, MAT.pcbEdge,
    new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.4, metalness: 0.1 }),
    new THREE.MeshStandardMaterial({ color: 0x0e4c92, roughness: 0.5 }),
    MAT.pcbEdge, MAT.pcbEdge,
  ];
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mats);
  pcb.position.y = h / 2;
  g.add(pcb);

  // Chip QFN-24 MPU-6500 khắc laser "MP65 6500" + 24 mối hàn siêu nhỏ 4 cạnh!
  const chipMats = [
    MAT.icBlack, MAT.icBlack,
    new THREE.MeshStandardMaterial({ map: TEX.mpuChipTop, roughness: 0.4 }),
    MAT.icBlack, MAT.icBlack, MAT.icBlack,
  ];
  const chip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.92, 3.2), chipMats);
  chip.position.set(1.2, h + 0.46, -1.5);
  g.add(chip);

  for (let i = 0; i < 6; i++) {
    const off = -1.25 + i * 0.5;
    [
      [1.2 + off, -1.5 - 1.72],
      [1.2 + off, -1.5 + 1.72],
      [1.2 - 1.72, -1.5 + off],
      [1.2 + 1.72, -1.5 + off],
    ].forEach(([qx, qz]) => {
      const f = new THREE.Mesh(SMD_FILLET_GEO, MAT.solder);
      f.scale.set(0.32, 0.4, 0.32);
      f.position.set(qx, h + 0.12, qz);
      g.add(f);
    });
  }

  // Các tụ gốm lọc 0402 trên module MPU
  [[-1.8, -5], [4.5, -4], [4.5, 2], [-1.5, 4]].forEach(([cx, cz]) => {
    const cap = createSmdPassive('cap100n');
    cap.scale.setScalar(0.68);
    cap.position.set(cx, h, cz);
    g.add(cap);
  });

  // 10 mối hàn xuyên lỗ chân header dọc mép trái X = -6.2
  for (let i = 0; i < 10; i++) {
    const pz = -10.2 + i * 2.26;
    g.add(createThroughHoleSolder(-6.2, h, pz, false, MAT.goldPad));
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 8), MAT.goldPad);
    pin.position.set(-6.2, -0.5, pz);
    g.add(pin);
  }

  return tagGroup(g, 'MPU1');
}

// Tạo cụm motor 8520 (vỏ bạc khắc 8520 3.7V, bạc thau đồng trục, mối hàn dây đáy) + dây màu chuẩn + cánh quạt A/B
function createMotorUnit(config) {
  const { id, x, z, sockX, sockZ, cw, wirePair } = config;
  const motorGroup = new THREE.Group();

  // Thân motor 8520 kim loại bạc phay khắc chữ "8520 · 3.7V · CW/CCW"
  const canMat = new THREE.MeshStandardMaterial({
    map: cw ? TEX.motorCw : TEX.motorCcw,
    metalness: 0.88,
    roughness: 0.24,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(4.25, 4.25, 20, 32), [canMat, MAT.silverMetal, MAT.plasticBlack]);
  body.position.set(x, -1.5, z);
  motorGroup.add(body);

  // Vành dập mép trên vỏ nhôm + bạc đồng thau ôm trục quay
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(4.05, 0.22, 10, 28), MAT.silverMetal);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.set(x, 8.5, z);
  motorGroup.add(topRim);

  const bushing = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 1.2, 18), MAT.brass);
  bushing.position.set(x, 9.0, z);
  motorGroup.add(bushing);

  // Nắp đuôi nhựa dưới cùng + 2 mối hàn thiếc nối dây motor ở đáy
  const endCap = new THREE.Mesh(new THREE.CylinderGeometry(4.18, 4.18, 2.4, 24), MAT.plasticBlack);
  endCap.position.set(x, -11.5, z);
  motorGroup.add(endCap);

  [-0.95, 0.95].forEach((ox) => {
    const wireJoint = new THREE.Mesh(SMD_FILLET_GEO, MAT.solder);
    wireJoint.scale.set(0.95, 1.2, 0.95);
    wireJoint.position.set(x + ox, -12.65, z - ox * 0.5);
    motorGroup.add(wireJoint);
  });

  // Trục thép đánh bóng nhô lên trên (+Y)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 8.5, 16), MAT.steel);
  shaft.position.set(x, 12.2, z);
  motorGroup.add(shaft);

  // 2 dây dẫn cong 3D thực tế đi từ đáy motor vào giắc trắng MX1.25
  const mat1 = wirePair === 'red-blue' ? MAT.wireRed : MAT.wireWhite;
  const mat2 = wirePair === 'red-blue' ? MAT.wireBlue : MAT.wireBlack;
  const dirX = Math.sign(x);
  const dirZ = Math.sign(z);
  const midX = (x + sockX) * 0.5;
  const midZ = (z + sockZ) * 0.5;

  [
    { mat: mat1, offset: -0.75 },
    { mat: mat2, offset: 0.75 },
  ].forEach(({ mat, offset }) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x + offset * 0.8, -12.6, z - offset * 0.5),
      new THREE.Vector3(x - dirX * 4 + offset, -11.0, z - dirZ * 4 - offset),
      new THREE.Vector3(midX + offset * 0.9, -1.5, midZ - offset * 0.9),
      new THREE.Vector3(sockX + dirX * 2.5 + offset * 0.6, 2.5, sockZ + dirZ * 2.5 - offset * 0.6),
      new THREE.Vector3(sockX + offset * 0.4, 2.9, sockZ - offset * 0.4),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.42, 8, false), mat);
    motorGroup.add(tube);
  });

  tagGroup(motorGroup, id);

  // Cánh quạt 2 lá 55mm
  const propGroup = new THREE.Group();
  propGroup.position.set(x, 15.8, z);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 3.8, 20), MAT.propBlack);
  propGroup.add(hub);

  const pitchAngle = cw ? 0.24 : -0.24;
  for (let side = 0; side < 2; side++) {
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.y = side * Math.PI;

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(1.5, -1.4);
    bladeShape.quadraticCurveTo(14, -4.2, 26.5, -2.2);
    bladeShape.quadraticCurveTo(28.5, 0, 26.5, 2.2);
    bladeShape.quadraticCurveTo(14, 3.8, 1.5, 1.4);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 1 });
    bladeGeo.rotateX(Math.PI / 2);
    const blade = new THREE.Mesh(bladeGeo, MAT.propBlack);
    blade.rotation.x = pitchAngle;
    blade.position.y = 0.25;
    bladeWrap.add(blade);
    propGroup.add(bladeWrap);
  }

  const ringColor = cw ? 0x38bdf8 : 0x22c55e;
  const spinRing = new THREE.Mesh(
    new THREE.RingGeometry(27.2, 28.4, 40),
    new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.16 })
  );
  spinRing.rotation.x = -Math.PI / 2;
  spinRing.position.y = 0.6;
  propGroup.add(spinRing);
  propGroup.userData.spinRingMat = spinRing.material;

  tagGroup(propGroup, id);
  return { motorGroup, propGroup };
}

// Tạo đường mạch đồng 3D nổi nhẹ trên mặt PCB
function createTraceGroup(pointsList, hexColor) {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: hexColor,
    emissive: hexColor,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.6,
    transparent: true,
    opacity: 0.72,
  });

  pointsList.forEach((pts) => {
    const vectors = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CurvePath();
    for (let i = 0; i < vectors.length - 1; i++) {
      curve.add(new THREE.LineCurve3(vectors[i], vectors[i + 1]));
    }
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 4, 0.22, 6, false), baseMat);
    g.add(mesh);
  });

  g.userData.material = baseMat;
  g.userData.baseColor = hexColor;
  return g;
}

/**
 * Hàm dựng toàn bộ mô hình 3D XW-Drone chuẩn sơ đồ SCH_XW_Z1_V2.0.pdf
 */
export function buildXWDroneScene() {
  const root = new THREE.Group();
  const pcbTopY = 1.62;

  // 1. Main Black X-Frame PCB
  const mainPcb = createMainXFramePcb();
  root.add(mainPcb);

  // 2. 2 Thanh Header cái 15 chân H1 & H2
  const headersGroup = new THREE.Group();
  const h1 = createFemaleHeader15P();
  h1.position.set(-12.7, pcbTopY, 0);
  const h2 = createFemaleHeader15P();
  h2.position.set(12.7, pcbTopY, 0);
  headersGroup.add(h1, h2);
  tagGroup(headersGroup, 'H1_H2');
  root.add(headersGroup);

  // 3. Cảm biến IMU MPU6500 dưới ESP32
  const mpuGroup = createMpu6500Module();
  mpuGroup.position.set(0, pcbTopY + 0.6, -7.5);
  root.add(mpuGroup);

  // 4. Khối nguồn 3.3V (dưới phần đuôi ESP32)
  const ldoGroup = createSot89Ldo();
  ldoGroup.position.set(0, pcbTopY, 11.5);
  tagGroup(ldoGroup, 'U1');
  root.add(ldoGroup);

  // Cặp tụ nhôm 470uF 10V (in rõ thông số 470 / 10V / RVT trên nắp bạc!) + tụ gốm 22uF (0805) & 100nF (0603)
  const capsGroup = new THREE.Group();
  const c10 = createAluminumCap470uF(TEX.cap470Vin);
  c10.position.set(-5.2, pcbTopY, 18.2);
  const c11 = createAluminumCap470uF(TEX.cap470V33);
  c11.position.set(5.2, pcbTopY, 18.2);
  capsGroup.add(c10, c11);

  // C5, C7 = 22uF (0805 to & đậm hơn); C6, C8 = 100nF (0603)
  [
    [-6.6, 11.0, 'cap22u'],
    [-6.6, 13.4, 'cap100n'],
    [6.6, 11.0, 'cap22u'],
    [6.6, 13.4, 'cap100n'],
  ].forEach(([cx, cz, type]) => {
    const mlcc = createSmdPassive(type);
    mlcc.position.set(cx, pcbTopY, cz);
    capsGroup.add(mlcc);
  });
  tagGroup(capsGroup, 'CAPS_PWR');
  root.add(capsGroup);

  // Giắc nguồn pin 1S trắng U2 (PH2.0-2P)
  const u2Group = createWhiteConnector(6.6, 4.6, 5.4, 2);
  u2Group.position.set(0, pcbTopY, 26.2);
  tagGroup(u2Group, 'U2');
  root.add(u2Group);

  // LED1 báo nguồn 3.3V (bóng SMD trong suốt có nhân phát sáng xanh lá) + R9 (1K)
  const led1Group = new THREE.Group();
  const led1 = createRealisticSmdLed(0x22c55e, 2.2, 1.05);
  led1.position.set(7.6, pcbTopY, 24.4);
  const r9 = createSmdPassive('resistor', '102');
  r9.position.set(7.6, pcbTopY, 22.0);
  led1Group.add(led1, r9);
  tagGroup(led1Group, 'LED1');
  root.add(led1Group);

  // Cầu chia áp đo pin VBAT (R11 10K "103", R10 33K "333", C9 100nF)
  const vdivGroup = new THREE.Group();
  const r11 = createSmdPassive('resistor', '103');
  r11.position.set(-16.2, pcbTopY, -16.8);
  const r10 = createSmdPassive('resistor', '333');
  r10.position.set(-16.2, pcbTopY, -14.6);
  const c9 = createSmdPassive('cap100n');
  c9.position.set(-16.2, pcbTopY, -12.4);
  vdivGroup.add(r11, r10, c9);
  tagGroup(vdivGroup, 'VDIV');
  root.add(vdivGroup);

  // 5. 4 Cụm lái Motor (Q1-Q4 AO3416, D1-D4 B5819W, R 47Ω/10KΩ/1KΩ, C 100nF, LED2-LED5 trong suốt, giắc MX1.25)
  const motorLeds = {};
  const driverConfigs = [
    { id: 'Q4', motorKey: 'FL', side: -1, zBase: -17.5, sockX: -20.2, sockZ: -25.2, sockRot: Math.PI * 0.75 },
    { id: 'Q1', motorKey: 'FR', side: 1,  zBase: -17.5, sockX: 20.2,  sockZ: -25.2, sockRot: -Math.PI * 0.75 },
    { id: 'Q3', motorKey: 'RL', side: -1, zBase: 14.5,  sockX: -20.2, sockZ: 25.2,  sockRot: Math.PI * 0.25 },
    { id: 'Q2', motorKey: 'RR', side: 1,  zBase: 14.5,  sockX: 20.2,  sockZ: 25.2,  sockRot: -Math.PI * 0.25 },
  ];

  driverConfigs.forEach(({ id, motorKey, side, zBase, sockX, sockZ, sockRot }) => {
    const drv = new THREE.Group();
    const xOuter = side * 19.8;
    const xInner = side * 16.5;

    const mos = createSot23Mosfet();
    mos.position.set(xOuter, pcbTopY, zBase);
    mos.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    drv.add(mos);

    const diode = createSod123Diode();
    diode.position.set(xOuter, pcbTopY, zBase + (zBase < 0 ? -4.2 : 4.2));
    drv.add(diode);

    const rGate = createSmdPassive('resistor', '470');
    rGate.position.set(xInner, pcbTopY, zBase + (zBase < 0 ? 3.2 : -3.2));
    const rPull = createSmdPassive('resistor', '103');
    rPull.position.set(xInner, pcbTopY, zBase + (zBase < 0 ? 5.2 : -5.2));
    drv.add(rGate, rPull);

    const cFilt = createSmdPassive('cap100n');
    cFilt.position.set(xOuter, pcbTopY, zBase + (zBase < 0 ? 3.5 : -3.5));

    // Bóng đèn LED báo kênh motor (LED2–LED5) chi tiết trong suốt
    const mLed = createRealisticSmdLed(0x38bdf8, 0.25, 1.0);
    mLed.position.set(xOuter, pcbTopY, zBase + (zBase < 0 ? 5.8 : -5.8));
    motorLeds[motorKey] = mLed.userData.ledMaterial;

    const rLed = createSmdPassive('resistor', '102');
    rLed.position.set(xInner, pcbTopY, zBase + (zBase < 0 ? 7.4 : -7.4));
    drv.add(cFilt, mLed, rLed);

    const sock = createWhiteConnector(4.4, 3.4, 4.2, 2);
    sock.position.set(sockX, pcbTopY, sockZ);
    sock.rotation.y = sockRot;
    drv.add(sock);

    tagGroup(drv, id);
    root.add(drv);
  });

  // 6. Cổng SBUS (H3 - 3 chân header mạ vàng + mối hàn nón)
  const h3Group = new THREE.Group();
  const h3Base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 7.6), MAT.plasticBlack);
  h3Base.position.set(19.5, pcbTopY + 1.2, 0);
  h3Group.add(h3Base);
  [-2.54, 0, 2.54].forEach((pz) => {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 6.2, 0.62), MAT.goldPad);
    pin.position.set(19.5, pcbTopY + 3.1, pz);
    h3Group.add(pin);
    h3Group.add(createThroughHoleSolder(19.5, pcbTopY, pz, false, MAT.goldPad));
  });
  tagGroup(h3Group, 'H3');
  root.add(h3Group);

  // 7. Bo ESP32-DEVKITV1
  const esp32Group = createEsp32Module();
  const esp32BaseY = pcbTopY + 9.2;
  esp32Group.position.set(0, esp32BaseY, 0);
  root.add(esp32Group);

  // 8. 4 Motor 8520 + Dây màu chuẩn + 4 Cánh quạt (A / B)
  const motorSpecs = [
    { key: 'FL', id: 'M_FL', x: -54, z: -54, sockX: -20.2, sockZ: -25.2, cw: true,  wirePair: 'red-blue' },
    { key: 'FR', id: 'M_FR', x: 54,  z: -54, sockX: 20.2,  sockZ: -25.2, cw: false, wirePair: 'black-white' },
    { key: 'RL', id: 'M_RL', x: -54, z: 54,  sockX: -20.2, sockZ: 25.2,  cw: false, wirePair: 'black-white' },
    { key: 'RR', id: 'M_RR', x: 54,  z: 54,  sockX: 20.2,  sockZ: 25.2,  cw: true,  wirePair: 'red-blue' },
  ];

  const propGroups = {};
  const propBaseY = 15.8;
  motorSpecs.forEach((spec) => {
    const { motorGroup, propGroup } = createMotorUnit(spec);
    root.add(motorGroup);
    root.add(propGroup);
    propGroups[spec.key] = { group: propGroup, cw: spec.cw };
  });

  // 9. Pin LiPo 1S 3.7V dưới bụng PCB
  const batteryGroup = new THREE.Group();
  const batBaseY = -5.6;
  const batTex = createBatteryTexture();
  const batMats = [
    MAT.brushedSilver, MAT.brushedSilver,
    new THREE.MeshStandardMaterial({ map: batTex, roughness: 0.32, metalness: 0.52 }),
    new THREE.MeshStandardMaterial({ map: batTex, roughness: 0.32, metalness: 0.52 }),
    MAT.brushedSilver, MAT.brushedSilver,
  ];
  const batBody = new THREE.Mesh(new THREE.BoxGeometry(24, 7.6, 44), batMats);
  batteryGroup.add(batBody);

  [-10, 10].forEach((bz) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(25, 8.2, 2.2), MAT.plasticBlack);
    strap.position.set(0, 0.2, bz);
    batteryGroup.add(strap);
  });

  [
    { mat: MAT.wireRed, xOff: -1.4 },
    { mat: MAT.wireBlack, xOff: 1.4 },
  ].forEach(({ mat, xOff }) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff, 0, 22),
      new THREE.Vector3(xOff, -1.5, 31),
      new THREE.Vector3(xOff, 5.0, 32.5),
      new THREE.Vector3(xOff, 8.4, 28.5),
    ]);
    const wMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.72, 8, false), mat);
    batteryGroup.add(wMesh);
  });

  batteryGroup.position.set(0, batBaseY, 0);
  tagGroup(batteryGroup, 'BAT');
  root.add(batteryGroup);

  // 10. Đường mạch đồng phát sáng (PCB Trace Overlay)
  const tracesContainer = new THREE.Group();
  const ty = pcbTopY + 0.22;
  const pinZ = (pinNum) => (pinNum - 8) * 2.54;

  const traceGroups = {
    pwm_fl: createTraceGroup([
      [[-12.7, ty, pinZ(11)], [-15.0, ty, pinZ(11)], [-15.0, ty, -14.3], [-16.5, ty, -14.3]],
      [[-16.5, ty, -14.3], [-19.8, ty, -17.5], [-20.2, ty, -25.2]],
    ], 0x22c55e),

    pwm_fr: createTraceGroup([
      [[12.7, ty, pinZ(13)], [15.0, ty, pinZ(13)], [15.0, ty, -14.3], [16.5, ty, -14.3]],
      [[16.5, ty, -14.3], [19.8, ty, -17.5], [20.2, ty, -25.2]],
    ], 0x22c55e),

    pwm_rl: createTraceGroup([
      [[-12.7, ty, pinZ(12)], [-16.5, ty, pinZ(12)], [-19.8, ty, 14.5], [-20.2, ty, 25.2]],
    ], 0x22c55e),

    pwm_rr: createTraceGroup([
      [[-12.7, ty, pinZ(13)], [-9.5, ty, pinZ(13)], [9.5, ty, 11.3], [16.5, ty, 11.3], [19.8, ty, 14.5], [20.2, ty, 25.2]],
    ], 0x22c55e),

    spi: createTraceGroup([
      [[12.7, ty, pinZ(1)], [9.5, ty, pinZ(1)], [9.5, ty, -10.9], [-6.2, ty, -10.9]],
      [[12.7, ty, pinZ(6)], [8.6, ty, pinZ(6)], [8.6, ty, -4.1], [-6.2, ty, -4.1]],
      [[12.7, ty, pinZ(7)], [9.8, ty, pinZ(7)], [9.8, ty, -13.2], [-6.2, ty, -13.2]],
      [[12.7, ty, pinZ(8)], [10.4, ty, pinZ(8)], [10.4, ty, 0.4], [-6.2, ty, 0.4]],
    ], 0x06b6d4),

    v33: createTraceGroup([
      [[1.5, ty, 13.3], [5.2, ty, 18.2], [7.6, ty, 22.0]],
      [[5.2, ty, 18.2], [12.7, ty, pinZ(15)]],
      [[1.5, ty, 13.3], [1.5, ty, 6.0], [-6.2, ty, -17.7]],
    ], 0xf59e0b),

    vbat: createTraceGroup([
      [[-1.6, ty, 26.2], [-5.2, ty, 18.2], [0, ty, 11.5]],
      [[-5.2, ty, 18.2], [-20.2, ty, 25.2]],
      [[-5.2, ty, 18.2], [-21.5, ty, 0], [-20.2, ty, -25.2]],
      [[-1.6, ty, 26.2], [20.2, ty, 25.2]],
      [[20.2, ty, 25.2], [21.5, ty, 0], [20.2, ty, -25.2]],
    ], 0xef4444),

    vbat_adc: createTraceGroup([
      [[-20.2, ty, -25.2], [-16.2, ty, -16.8], [-16.2, ty, -14.6], [-12.7, ty, pinZ(2)]],
    ], 0xa855f7),
  };

  Object.values(traceGroups).forEach((tg) => tracesContainer.add(tg));
  root.add(tracesContainer);

  // 11. Nhãn 3D nổi
  const labelsGroup = new THREE.Group();
  const labelConfigs = [
    { text: '▲ ĐẦU (FRONT)', sub: 'Anten ESP32 hướng này', pos: [0, 14, -40], color: '#38bdf8' },
    { text: 'FL · GPIO14 (CW)', sub: 'Đỏ-Xanh · Cánh A', pos: [-54, 24, -54], color: '#38bdf8' },
    { text: 'FR · GPIO15 (CCW)', sub: 'Đen-Trắng · Cánh B', pos: [54, 24, -54], color: '#22c55e' },
    { text: 'RL · GPIO12 (CCW)', sub: 'Đen-Trắng · Cánh B', pos: [-54, 24, 54], color: '#22c55e' },
    { text: 'RR · GPIO13 (CW)', sub: 'Đỏ-Xanh · Cánh A', pos: [54, 24, 54], color: '#38bdf8' },
    { text: 'ĐUÔI: USB-C & PIN', sub: 'Cùng quay về phía này', pos: [0, 14, 42], color: '#f59e0b' },
  ];
  labelConfigs.forEach(({ text, sub, pos, color }) => {
    const sp = createFloatingLabel(text, sub, color);
    sp.position.set(...pos);
    labelsGroup.add(sp);
  });
  root.add(labelsGroup);

  return {
    root,
    esp32Group,
    esp32BaseY,
    batteryGroup,
    batBaseY,
    propGroups,
    propBaseY,
    tracesContainer,
    traceGroups,
    labelsGroup,
    motorLeds,
    gpio2LedMat: esp32Group.userData.gpio2LedMat,
  };
}
