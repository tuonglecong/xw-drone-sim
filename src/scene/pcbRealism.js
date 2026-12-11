/**
 * Photorealistic PBR Material Polish, High-Res 2048x2048 XW_Z1_V2.0 PCB Silkscreen Decal,
 * ESP-WROOM-32 Laser-Etched Shield Decal, LiPo Foil Label, and Vivid/Copper Trace Mode.
 *
 * NOTE: Three.js GLTFLoader strips '/' from node names via PropertyBinding.sanitizeNodeName(),
 * so all nested node matching uses .includes(...)!
 */

import * as THREE from 'three';
import { createBatteryTexture, createEsp32ShieldTexture } from './textures.js';

const TRACE_COLORS = {
  vbat:     { vivid: 0xef4444, copper: 0xd97742 },
  v33:      { vivid: 0xf59e0b, copper: 0xe09648 },
  gnd:      { vivid: 0x94a3b8, copper: 0x64748b },
  pwm_fl:   { vivid: 0x22c55e, copper: 0xd98a4e },
  pwm_fr:   { vivid: 0x22c55e, copper: 0xd98a4e },
  pwm_rl:   { vivid: 0x22c55e, copper: 0xd98a4e },
  pwm_rr:   { vivid: 0x22c55e, copper: 0xd98a4e },
  spi:      { vivid: 0x06b6d4, copper: 0xd98a4e },
  vbat_adc: { vivid: 0xa855f7, copper: 0xd98a4e },
  sbus:     { vivid: 0x818cf8, copper: 0xd98a4e },
};

function resolveTraceNet(name) {
  if (!name || !name.includes('trace_')) return null;
  if (name.includes('trace_vbat')) return 'vbat';
  if (name.includes('trace_3v3')) return 'v33';
  if (name.includes('trace_gnd')) return 'gnd';
  if (name.includes('trace_pwm_fl')) return 'pwm_fl';
  if (name.includes('trace_pwm_fr')) return 'pwm_fr';
  if (name.includes('trace_pwm_rl')) return 'pwm_rl';
  if (name.includes('trace_pwm_rr')) return 'pwm_rr';
  if (name.includes('trace_spi_')) return 'spi';
  if (name.includes('trace_adc')) return 'vbat_adc';
  if (name.includes('trace_sbus')) return 'sbus';
  return null;
}

/**
 * Generates a crisp 2048x2048 transparent silkscreen + subtle copper-hatch overlay
 * mapped over [-66, +66] mm (132 x 132 mm) in CAD XY space.
 */
function createMainPcbSilkscreenTexture() {
  const S = 2048;
  const SPAN = 132.0; // mm (-66 .. +66)
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  // CAD mm -> canvas px (+X right, +Y up on PCB -> -Y on canvas)
  const px = (xMm) => ((xMm + SPAN / 2) / SPAN) * S;
  const py = (yMm) => ((SPAN / 2 - yMm) / SPAN) * S;
  const mm = (v) => (v / SPAN) * S;

  ctx.clearRect(0, 0, S, S);

  // Clip strictly to the X-frame PCB silhouette so nothing bleeds outside
  ctx.save();
  ctx.beginPath();
  // Hub
  ctx.roundRect(px(-22.8), py(24.8), mm(45.6), mm(49.6), mm(1.8));
  // 4 diagonal arms
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
    const ang = Math.atan2(sy * 54 - sy * 21.5, sx * 54 - sx * 19.5);
    const dx = Math.sin(ang) * mm(3.0);
    const dy = Math.cos(ang) * mm(3.0);
    ctx.moveTo(px(sx * 19.5) - dx, py(sy * 21.5) - dy);
    ctx.lineTo(px(sx * 54) - dx, py(sy * 54) - dy);
    ctx.lineTo(px(sx * 54) + dx, py(sy * 54) + dy);
    ctx.lineTo(px(sx * 19.5) + dx, py(sy * 21.5) + dy);
    ctx.closePath();
  });
  ctx.clip();

  // Subtle ground-plane copper hatch texture under soldermask
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
  ctx.lineWidth = 1.5;
  for (let i = -S; i < S * 2; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - S, S);
    ctx.stroke();
  }

  // Crisp white silkscreen helper
  const drawText = (txt, x, y, sizeMm, { color = 'rgba(241, 245, 249, 0.92)', align = 'center', rot = 0, bold = true } = {}) => {
    ctx.save();
    ctx.translate(px(x), py(y));
    if (rot) ctx.rotate(-rot);
    ctx.fillStyle = color;
    ctx.font = `${bold ? 'bold ' : ''}${mm(sizeMm).toFixed(1)}px Consolas, "Segoe UI", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, 0, 0);
    ctx.restore();
  };

  const drawBox = (x1, y1, x2, y2, lw = 0.18, color = 'rgba(241, 245, 249, 0.72)') => {
    ctx.strokeStyle = color;
    ctx.lineWidth = mm(lw);
    ctx.strokeRect(px(Math.min(x1, x2)), py(Math.max(y1, y2)), mm(Math.abs(x2 - x1)), mm(Math.abs(y2 - y1)));
  };

  // Header H1 & H2 silkscreen outlines + Pin 1 labels
  drawBox(-14.0, -19.2, -11.4, 19.2, 0.16);
  drawBox(11.4, -19.2, 14.0, 19.2, 0.16);
  drawText('EN', -13.0, 20.5, 1.45);
  drawText('23', 13.0, 20.5, 1.45);
  drawText('H1', -14.8, 0.0, 1.35, { rot: Math.PI / 2 });
  drawText('H2', 14.8, 0.0, 1.35, { rot: -Math.PI / 2 });

  // H3 SBUS box (XW_Z1_V2.0: Pin 1=D4, Pin 2=VBAT, Pin 3=GND)
  drawBox(-4.0, 21.3, 4.0, 24.3, 0.16);
  drawText('H3 SBUS', 0.0, 19.9, 1.15);
  drawText('D4', -2.54, 24.9, 0.85, { color: '#818cf8' });
  drawText('VB', 0.0, 24.9, 0.85, { color: '#f87171' });
  drawText('GND', 2.54, 24.9, 0.85, { color: '#94a3b8' });

  // XW square logo on left (-17.2, 0) & Front arrow (机头) on right (+17.2, 0)
  drawBox(-19.0, -2.2, -15.4, 2.2, 0.24, 'rgba(248, 250, 252, 0.92)');
  drawText('XW', -17.2, 0.0, 1.85);
  drawText('DAU', 17.8, 0.0, 1.55, { rot: -Math.PI / 2 });
  // Forward chevron arrow on right
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = mm(0.28);
  ctx.beginPath();
  ctx.moveTo(px(15.6), py(-1.4));
  ctx.lineTo(px(16.6), py(0.0));
  ctx.lineTo(px(15.6), py(1.4));
  ctx.stroke();

  // MPU-92/65 courtyard & pin labels matching Photo 3
  drawBox(-6.0, -9.8, 9.0, 16.2, 0.18, 'rgba(241, 245, 249, 0.85)');
  drawText('MPU-92/65', 5.4, 3.0, 1.7, { rot: Math.PI / 2 });
  drawText('MPU1', 1.8, 3.0, 1.15, { rot: Math.PI / 2 });

  const mpuPins = ['VCC', 'GND', 'SCL', 'SDA', 'EDA', 'ECL', 'ADO', 'INT', 'NCS', 'FSYNC'];
  mpuPins.forEach((lbl, i) => {
    const pyMm = 14.53 - i * 2.54;
    drawText(lbl, -3.1, pyMm, 1.25, { align: 'left' });
  });
  drawText('IO.18', -7.8, 9.45, 1.05);
  drawText('IO.23', -7.8, 6.91, 1.05);
  drawText('IO.19', -7.8, -0.71, 1.05);
  drawText('IO.5', -7.8, -5.79, 1.05);

  // Power & ADC silkscreen
  drawBox(-10.2, -24.2, 10.2, -10.4, 0.16);
  drawText('C10', -5.2, -9.2, 1.25);
  drawText('470uF', -8.8, -13.6, 1.15);
  drawText('C11', 5.2, -24.8, 1.25);
  drawText('470uF', 9.2, -20.0, 1.15);
  drawText('U1 ME6118A33', 3.6, -9.2, 1.1);
  drawText('3V3', 8.8, -18.0, 1.4);
  drawText('U2', -10.2, -21.0, 1.25);
  drawText('LED1', -3.8, -19.8, 1.05);
  drawText('R9 1K', -1.6, -23.6, 1.0);
  drawText('R11 10K', -6.8, 22.5, 1.05);
  drawText('C9 100nF', -6.6, 18.8, 1.0);
  drawText('R10 33K', -6.8, 16.6, 1.05);

  // 4 Motor driver channel silkscreens
  const drvLabels = [
    { sx: -1, sy: 1, q: 'Q4', d: 'D4', c: 'C4', led: 'LED5', rled: 'R15 1K', esc: 'U10', rg: 'R7 47Ω', rp: 'R8 10K', arm: 'FL', code: '8520-4', u: 'U6', cw: true },
    { sx:  1, sy: 1, q: 'Q1', d: 'D1', c: 'C1', led: 'LED2', rled: 'R12 1K', esc: 'U7',  rg: 'R1 47Ω', rp: 'R2 10K', arm: 'FR', code: '8520-1', u: 'U3', cw: false },
    { sx: -1, sy: -1, q: 'Q3', d: 'D3', c: 'C3', led: 'LED4', rled: 'R14 1K', esc: 'U9 5V', rg: 'R5 47Ω', rp: 'R6 10K', arm: 'RL', code: '8520-3', u: 'U5', cw: false },
    { sx:  1, sy: -1, q: 'Q2', d: 'D2', c: 'C2', led: 'LED3', rled: 'R13 1K', esc: 'U8',  rg: 'R3 47Ω', rp: 'R4 10K', arm: 'RR', code: '8520-2', u: 'U4', cw: true },
  ];
  drvLabels.forEach(({ sx, sy, q, d, c, led, rled, esc, rg, rp, arm, code, u, cw }) => {
    drawText(esc, sx * 16.2, sy * 0.2, 0.85, { color: '#a5b4fc' });
    drawText(rg, sx * 16.2, sy * 3.8, 0.95);
    drawText(rp, sx * 16.2, sy * 9.8, 0.95);
    drawText(`${q} AO3416`, sx * 19.2, sy * 13.3, 0.95);
    drawText(`${c} 100nF`, sx * 19.2, sy * 16.8, 0.95);
    drawText(`${d} B5819W`, sx * 19.2, sy * 20.8, 0.95);
    drawText(`${led} ${rled}`, sx * 22.8, sy * 14.8, 0.78, { color: '#86efac' });
    drawText(u, sx * 23.0, sy * 24.8, 1.1);

    // Arm labels + CW/CCW rotation arrow icon
    const armAng = Math.atan2(sy, sx);
    drawText(arm, sx * 31.5, sy * 31.5, 1.75);
    drawText('+', sx * 28.0 - sy * 2.1, sy * 28.0 + sx * 2.1, 1.5, { color: '#f87171' });
    drawText('-', sx * 28.0 + sy * 2.1, sy * 28.0 - sx * 2.1, 1.5, { color: '#94a3b8' });
    drawText(code, sx * 45.5, sy * 45.5, 1.45, { rot: armAng });

    // Circular CW/CCW arrow at r=38.5mm along arm
    const cx = px(sx * 38.5);
    const cy = py(sy * 38.5);
    const rPx = mm(1.9);
    ctx.strokeStyle = cw ? '#38bdf8' : '#4ade80';
    ctx.lineWidth = mm(0.32);
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0.3, Math.PI * 1.65);
    ctx.stroke();
  });

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Enhances the loaded GLB scene with photorealistic PBR materials, PCB silkscreen decal,
 * ESP32 shield laser engraving, LiPo foil label, and trace style control.
 */
export function enhanceDroneRealism(model) {
  const traceMeshes = {
    vbat: [], v33: [], gnd: [],
    pwm_fl: [], pwm_fr: [], pwm_rl: [], pwm_rr: [],
    spi: [], vbat_adc: [], sbus: [],
  };

  let mainPcbNode = null;
  let wroomNode = null;
  let lipoNode = null;

  model.traverse((obj) => {
    const nm = obj.name || '';
    if (nm === 'main_x_frame_pcb') mainPcbNode = obj;
    if (nm.includes('esp_wroom_32') && !nm.includes('rf_shield')) {
      if (!wroomNode) wroomNode = obj;
    }
    if (nm === 'battery_1s_600mAh') lipoNode = obj;

    if (!obj.isMesh) return;

    // 1. Capture and polish all PCB copper traces (replace legacy H3->GPIO16 trace with true XW_Z1_V2.0 D4 trace)
    const netKey = resolveTraceNet(nm);
    if (netKey) {
      if (netKey === 'sbus') {
        obj.visible = false;
        return;
      }
      obj.material = obj.material.clone();
      obj.material.transparent = true;
      obj.material.metalness = 0.65;
      obj.material.roughness = 0.25;
      obj.material.color.setHex(TRACE_COLORS[netKey].vivid);
      obj.userData.netKey = netKey;
      obj.userData.baseColor = new THREE.Color(TRACE_COLORS[netKey].vivid);
      traceMeshes[netKey].push(obj);
      return;
    }

    // 2. Satin matte-black FR-4 PCB & landing frame
    if (nm.includes('pcb_frame') || nm.includes('landing_skid') || nm.includes('battery_cage') || nm.includes('cage_post')) {
      obj.material = obj.material.clone();
      obj.material.color.setHex(0x161b22);
      obj.material.roughness = 0.42;
      obj.material.metalness = 0.08;
    } else if (nm.includes('mpu_pcb_blue')) {
      obj.material = obj.material.clone();
      obj.material.color.setHex(0x0b3d7a);
      obj.material.roughness = 0.20;
      obj.material.metalness = 0.05;
    } else if (nm.includes('rf_shield_silver')) {
      obj.material = obj.material.clone();
      obj.material.color.setHex(0xd8e0ea);
      obj.material.metalness = 0.90;
      obj.material.roughness = 0.22;
    } else if (nm.includes('motor_can_8520')) {
      obj.material = obj.material.clone();
      obj.material.metalness = 0.92;
      obj.material.roughness = 0.18;
    } else if (nm.includes('lipo_foil_pouch')) {
      obj.material = obj.material.clone();
      obj.material.metalness = 0.82;
      obj.material.roughness = 0.26;
    } else if (nm.includes('solder') || nm.includes('pad_') || nm.includes('pin_')) {
      obj.material = obj.material.clone();
      obj.material.metalness = 0.90;
      obj.material.roughness = 0.18;
    }
  });

  // Mount 2048x2048 crisp silkscreen decal on main_x_frame_pcb (CAD XY mm coords)
  if (mainPcbNode && !mainPcbNode.getObjectByName('pcb_silkscreen_decal')) {
    const silkTex = createMainPcbSilkscreenTexture();
    const silkMat = new THREE.MeshStandardMaterial({
      map: silkTex,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
      roughness: 0.36,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const silkPlane = new THREE.Mesh(new THREE.PlaneGeometry(132, 132), silkMat);
    silkPlane.name = 'pcb_silkscreen_decal';
    silkPlane.position.set(0, 0, 1.622);
    silkPlane.renderOrder = 2;
    mainPcbNode.add(silkPlane);
  }

  // Mount ESP-WROOM-32 laser-etched shield decal (in esp_wroom_32 local mm coords: shield top is z=3.63, y=-2.8)
  if (wroomNode && !wroomNode.getObjectByName('esp_shield_decal')) {
    const shieldTex = createEsp32ShieldTexture();
    const shieldMat = new THREE.MeshStandardMaterial({
      map: shieldTex,
      roughness: 0.28,
      metalness: 0.65,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const shieldPlane = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 16.4), shieldMat);
    shieldPlane.name = 'esp_shield_decal';
    shieldPlane.position.set(0, -2.8, 3.66);
    shieldPlane.renderOrder = 3;
    wroomNode.add(shieldPlane);
  }

  // Mount 1S LiPo label decal on bottom face of battery pouch (z = -3.55 in battery_1s_600mAh local mm)
  if (lipoNode && !lipoNode.getObjectByName('lipo_label_decal')) {
    const batTex = createBatteryTexture();
    const batMat = new THREE.MeshStandardMaterial({
      map: batTex,
      roughness: 0.32,
      metalness: 0.45,
    });
    const batPlane = new THREE.Mesh(new THREE.PlaneGeometry(20.0, 32.0), batMat);
    batPlane.name = 'lipo_label_decal';
    batPlane.rotation.y = Math.PI;
    batPlane.position.set(0, 0, -3.56);
    lipoNode.add(batPlane);
  }

  // Add true XW_Z1_V2.0 traces on main_x_frame_pcb: H3 SBUS->D4(H2-11), H3->VBAT, U9 BEC 5V->VIN(H1-15)
  if (mainPcbNode && !mainPcbNode.getObjectByName('trace_sbus_d4')) {
    const addTracePoly = (pts, width, netKey, name) => {
      const grp = new THREE.Group();
      grp.name = name;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[i + 1];
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 0.05) continue;
        const mat = new THREE.MeshStandardMaterial({
          color: TRACE_COLORS[netKey].vivid,
          metalness: 0.65,
          roughness: 0.25,
          transparent: true,
        });
        const seg = new THREE.Mesh(new THREE.BoxGeometry(len + width * 0.6, width, 0.07), mat);
        seg.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, 1.625);
        seg.rotation.z = Math.atan2(y2 - y1, x2 - x1);
        seg.userData.netKey = netKey;
        seg.userData.baseColor = new THREE.Color(TRACE_COLORS[netKey].vivid);
        traceMeshes[netKey].push(seg);
        grp.add(seg);
      }
      mainPcbNode.add(grp);
    };
    addTracePoly([[-2.54, 22.8], [-2.54, 24.4], [10.8, 24.4], [10.8, -7.62], [12.7, -7.62]], 0.28, 'sbus', 'trace_sbus_d4');
    addTracePoly([[0.0, 22.8], [-8.8, 22.8], [-8.8, 21.0]], 0.30, 'vbat', 'trace_h3_vbat');
    addTracePoly([[-16.2, -2.2], [-15.4, -2.2], [-15.4, -17.78], [-12.7, -17.78]], 0.32, 'vbat', 'trace_u9_bec5v');
  }

  // Add 4x Motor Indicator LED2-LED5 + R12-R15 (1K) on driver_* groups & 4x ESC ports U7-U10
  if (mainPcbNode && mainPcbNode.parent && !mainPcbNode.parent.getObjectByName('esc_ports_U7_U10')) {
    const assyParent = mainPcbNode.parent;
    const ledHousingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const ledDomeMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.85, roughness: 0.15, transparent: true, opacity: 0.88,
    });
    const resBodyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
    const solderMat = new THREE.MeshStandardMaterial({ color: 0xd8e0ea, metalness: 0.9, roughness: 0.18 });

    [
      ['driver_FL_Q4', -1, 1],
      ['driver_FR_Q1', 1, 1],
      ['driver_RL_Q3', -1, -1],
      ['driver_RR_Q2', 1, -1],
    ].forEach(([drvName, sx, sy]) => {
      const drv = assyParent.getObjectByName(drvName);
      if (!drv || drv.getObjectByName(`${drvName}_ind_led`)) return;
      const g = new THREE.Group();
      g.name = `${drvName}_ind_led`;

      // LED (0603)
      const ledBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.35), ledHousingMat.clone());
      ledBase.position.set(sx * 22.6, sy * 15.0, 1.80);
      const ledDome = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.35), ledDomeMat.clone());
      ledDome.position.set(sx * 22.6, sy * 15.0, 2.05);
      // 1K Resistor (0603)
      const resBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.82, 0.42), resBodyMat.clone());
      resBody.position.set(sx * 22.6, sy * 17.2, 1.82);
      const resCapL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.86, 0.46), solderMat.clone());
      resCapL.position.set(sx * 22.6 - 0.65, sy * 17.2, 1.82);
      const resCapR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.86, 0.46), solderMat.clone());
      resCapR.position.set(sx * 22.6 + 0.65, sy * 17.2, 1.82);

      g.add(ledBase, ledDome, resBody, resCapL, resCapR);
      drv.add(g);
    });

    // 4x ZX-MX1.25-3PZZ ESC extension sockets (hollow 3-pin wafer housing + 3 visible gold pins)
    const escGroup = new THREE.Group();
    escGroup.name = 'esc_ports_U7_U10';
    const mxHousingMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });

    [
      ['U10', -16.2, 1.8, -1],
      ['U7', 16.2, 1.8, 1],
      ['U9', -16.2, -1.8, -1],
      ['U8', 16.2, -1.8, 1],
    ].forEach(([tag, px, py, side]) => {
      const sock = new THREE.Group();
      sock.name = `esc_socket_${tag}`;
      sock.position.set(px, py, 1.62);
      // Orient opening outward (±X) away from ESP32 headers
      sock.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;

      const W = 4.4, D = 2.5, H = 1.7, t = 0.34;
      const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, D, t), mxHousingMat);
      bottom.position.set(0, 0, t * 0.5);
      const back = new THREE.Mesh(new THREE.BoxGeometry(W, t, H), mxHousingMat);
      back.position.set(0, D * 0.5 - t * 0.5, H * 0.5);
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(t, D, H), mxHousingMat);
      wallL.position.set(-W * 0.5 + t * 0.5, 0, H * 0.5);
      const wallR = new THREE.Mesh(new THREE.BoxGeometry(t, D, H), mxHousingMat);
      wallR.position.set(W * 0.5 - t * 0.5, 0, H * 0.5);
      sock.add(bottom, back, wallL, wallR);

      [-1.25, 0, 1.25].forEach((dx) => {
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.6, 0.28), goldMat);
        pin.position.set(dx, -0.1, H * 0.52);
        sock.add(pin);
      });
      escGroup.add(sock);
    });
    assyParent.add(escGroup);
  }

  let currentTraceStyle = 'vivid';
  const setTraceStyle = (style = 'vivid') => {
    currentTraceStyle = style;
    Object.entries(traceMeshes).forEach(([key, meshes]) => {
      const hex = TRACE_COLORS[key]?.[style] ?? 0xd98a4e;
      meshes.forEach((m) => {
        m.userData.baseColor.setHex(hex);
        m.material.color.setHex(hex);
        m.material.metalness = style === 'copper' ? 0.88 : 0.62;
        m.material.roughness = style === 'copper' ? 0.22 : 0.28;
      });
    });
  };

  return { traceMeshes, setTraceStyle, getTraceStyle: () => currentTraceStyle };
}
