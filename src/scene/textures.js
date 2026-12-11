import * as THREE from 'three';

/**
 * Tạo texture silkscreen cho bo mạch ESP32-DEVKITV1 (mặt trên)
 */
export function createEsp32PcbTexture() {
  const w = 560;
  const h = 1030;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Nền PCB đen nhám hơi ánh than giống mạch DevKit thực tế
  ctx.fillStyle = '#141820';
  ctx.fillRect(0, 0, w, h);

  // Vài đường đồng chìm dưới lớp solder mask cho cảm giác PCB thật
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 15; i++) {
    const py = h / 2 + (i - 7) * 2.54 * 20;
    ctx.beginPath();
    ctx.moveTo(42, py);
    ctx.lineTo(105, py);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w - 42, py);
    ctx.lineTo(w - 105, py);
    ctx.stroke();
  }

  // Viền silkscreen trắng mảnh
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Khung vị trí module ESP-WROOM-32 ở phía trước (top = -Z)
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(98, 34, 364, 490);

  // Chữ ESP32-DEVKITV1 ở giữa
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 25px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ESP32-DEVKITV1', w / 2, 575);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '17px Consolas, monospace';
  ctx.fillText('30-PIN · 2.4GHz WiFi', w / 2, 604);

  // Mũi tên hướng đầu
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('▲ ĐẦU DRONE (FRONT)', w / 2, 26);

  // Nhãn EN / BOOT gần cổng USB (bottom = +Z)
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 22px Consolas, monospace';
  ctx.fillText('EN', 145, 922);
  ctx.fillText('BOOT', 415, 922);
  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 17px Consolas, monospace';
  ctx.fillText('USB-C (ĐUÔI)', w / 2, 1012);

  // 15 chân trái / phải
  const leftPins = ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN'];
  const rightPins = ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND', '3V3'];
  const activeLeft = new Set(['VP', 'D14', 'D12', 'D13', 'GND']);
  const activeRight = new Set(['D23', 'D19', 'D18', 'D5', 'D4', 'D2', 'D15', 'GND', '3V3']);

  const pxPerMm = 20;
  const centerY = h / 2;

  for (let i = 0; i < 15; i++) {
    const py = centerY + (i - 7) * 2.54 * pxPerMm;

    // Pad vòng thiếc bạc (HASL) giống ESP32 thật ngoài đời!
    [28, w - 28].forEach((px) => {
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
    });

    ctx.fillStyle = activeLeft.has(leftPins[i]) ? '#38bdf8' : '#cbd5e1';
    ctx.font = activeLeft.has(leftPins[i]) ? 'bold 20px Consolas, monospace' : '18px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(leftPins[i], 50, py + 7);

    ctx.fillStyle = activeRight.has(rightPins[i]) ? '#38bdf8' : '#cbd5e1';
    ctx.font = activeRight.has(rightPins[i]) ? 'bold 20px Consolas, monospace' : '18px Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(rightPins[i], w - 50, py + 7);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Tạo texture nắp chắn nhiễu RF kim loại bạc phay xước ESP-WROOM-32 ngoài đời (có mã DataMatrix, CE, WiFi)
 */
export function createEsp32ShieldTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Nền thép trắng / nhôm bạc phay xước chân thực
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#e6ecf2');
  grad.addColorStop(0.32, '#cfd8e3');
  grad.addColorStop(0.55, '#eef2f6');
  grad.addColorStop(0.78, '#bcc6d4');
  grad.addColorStop(1, '#dfe6ee');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Vệt phay xước siêu mảnh ngang
  for (let y = 0; y < 512; y += 2) {
    ctx.strokeStyle = y % 4 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Viền dập nổi mép nắp kim loại
  ctx.strokeStyle = 'rgba(71,85,105,0.38)';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 484, 484);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(21, 21, 470, 470);

  // Mã DataMatrix vuông ở góc trên trái giống chip ESP32 thật
  const qrX = 48, qrY = 48, cell = 9;
  ctx.fillStyle = '#334155';
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const border = r === 0 || c === 0 || (r === 10 && c % 2 === 0) || (c === 10 && r % 2 === 0);
      const pattern = ((r * 7 + c * 13 + r * c) % 3) === 0;
      if (border || pattern) {
        ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
      }
    }
  }

  // Logo Espressif + sóng WiFi góc trên phải
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  for (let r = 18; r <= 54; r += 18) {
    ctx.beginPath();
    ctx.arc(370, 128, r, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(370, 132, 7, 0, Math.PI * 2);
  ctx.fill();

  // Chữ khắc laser xám đậm trên mặt bạc
  ctx.fillStyle = '#2b3648';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ESPRESSIF', 256, 222);

  ctx.font = 'bold 38px Consolas, monospace';
  ctx.fillText('ESP-WROOM-32', 256, 276);

  ctx.font = 'bold 22px Consolas, monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('Wi-Fi + BT · 240MHz', 256, 318);

  ctx.font = '20px Consolas, monospace';
  ctx.fillText('FCC ID: 2AC7Z-ESPWROOM32', 256, 366);
  ctx.fillText('ISM 2.4GHz · 802.11b/g/n', 256, 398);

  // Ký hiệu CE & số lô góc dưới
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CE', 54, 464);
  ctx.font = '18px Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('M0N44 · REV3', 458, 462);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Tạo texture mặt đỉnh Tụ hóa SMD nhôm 470uF (CÓ VẠCH ĐEN CỰC ÂM + THÔNG SỐ 470 / 10V / RVT)
 */
export function createCap470TopTexture(voltage = '10V', batch = 'RVT') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Nền nhôm bạc phay tròn
  const grad = ctx.createRadialGradient(115, 115, 15, 128, 128, 130);
  grad.addColorStop(0, '#eef3f8');
  grad.addColorStop(0.65, '#cbd5e1');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Dải sơn đen đánh dấu CỰC ÂM (- / GND) ở cạnh trái (-X)
  ctx.fillStyle = '#11141a';
  ctx.fillRect(0, 0, 74, size);

  // Dấu trừ trắng mờ trên dải đen
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('−', 44, 142);

  // Rãnh dập chống nổ chữ K / dấu cộng rất nhẹ trên nắp nhôm
  ctx.strokeStyle = 'rgba(71,85,105,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(82, 128);
  ctx.lineTo(240, 128);
  ctx.stroke();

  // Thông số in mực đen sắc nét trên đỉnh tụ giống hệt tụ thật ngoài đời!
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Consolas, monospace';
  ctx.fillText(batch, 160, 74);

  ctx.font = 'bold 54px Consolas, monospace';
  ctx.fillText('470', 162, 136);

  ctx.font = 'bold 34px Consolas, monospace';
  ctx.fillText(voltage, 162, 184);

  // Ký hiệu + nhỏ ở phía cực dương
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('+', 226, 136);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Tạo texture mặt khắc laser trên IC / MOSFET / Diode / LDO (chữ xám bạc khắc trên nền epoxy đen)
 */
export function createIcLaserTexture(line1, line2 = '', options = {}) {
  const { cathodeBand = false, pin1Dot = false, width = 256, height = 160 } = options;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Nền nhựa epoxy đen mờ nhẹ hạt
  ctx.fillStyle = '#1a1d24';
  ctx.fillRect(0, 0, width, height);

  // Chấm lõm định vị Pin 1
  if (pin1Dot) {
    ctx.beginPath();
    ctx.arc(32, 34, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fill();
  }

  // Vạch bạc/trắng cực Cathode trên Diode B5819W
  if (cathodeBand) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(width - 54, 0, 38, height);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(width - 56, 0, 3, height);
  }

  // Chữ khắc laser màu bạc xám đặc trưng linh kiện thật
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const centerX = cathodeBand ? (width - 56) / 2 : width / 2;

  if (line2) {
    ctx.font = `bold ${Math.round(height * 0.30)}px Consolas, monospace`;
    ctx.fillText(line1, centerX, height * 0.38);
    ctx.font = `bold ${Math.round(height * 0.24)}px Consolas, monospace`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(line2, centerX, height * 0.70);
  } else {
    ctx.font = `bold ${Math.round(height * 0.40)}px Consolas, monospace`;
    ctx.fillText(line1, centerX, height * 0.52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Tạo texture mặt đế gốm trắng của đèn LED SMD 0603 (có vạch/mũi tên xanh cực Cathode & chén phản xạ vàng)
 */
export function createSmdLedBaseTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Nền gốm trắng ngà
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 128);

  // Vạch xanh lá đánh dấu cực Cathode (-) ở cạnh phải
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(198, 12, 22, 104);
  // Mũi tên chỉ về cực Cathode giống LED SMD 0603 thật
  ctx.beginPath();
  ctx.moveTo(192, 64);
  ctx.lineTo(166, 36);
  ctx.lineTo(166, 92);
  ctx.closePath();
  ctx.fill();

  // Chén đồng/vàng trung tâm đặt nhân chip phát quang
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(92, 34, 62, 60);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(92, 34, 62, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tạo texture vỏ kim loại bạc của Motor 8520 (có chữ khắc mờ 8520 3.7V)
 */
export function createMotorCanTexture(spinTag = 'CW') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#cfd8e3');
  grad.addColorStop(0.25, '#eef3f8');
  grad.addColorStop(0.5, '#b8c4d2');
  grad.addColorStop(0.75, '#e2e8f0');
  grad.addColorStop(1, '#cfd8e3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Vệt xước mịn theo chu vi thân motor
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.03)';
    ctx.fillRect(0, y, 512, 1);
  }

  ctx.fillStyle = 'rgba(30,41,59,0.58)';
  ctx.font = 'bold 28px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`8520 · 3.7V · ${spinTag}`, 256, 118);
  ctx.font = '20px Consolas, monospace';
  ctx.fillText('50000 RPM CORELESS', 256, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tạo texture silkscreen cho bo cảm biến MPU6500 màu xanh dương
 */
export function createMpu6500Texture() {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0e4c92';
  ctx.fillRect(0, 0, 400, 600);

  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 384, 584);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MPU-6500', 225, 65);
  ctx.font = '20px Consolas, monospace';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('SPI 1kHz · GY-6500', 225, 96);

  // Mũi tên trục tọa độ X → phải, Y ↑ trước
  ctx.strokeStyle = '#fde047';
  ctx.fillStyle = '#fde047';
  ctx.lineWidth = 7;

  ctx.beginPath();
  ctx.moveTo(225, 480);
  ctx.lineTo(225, 365);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(225, 345);
  ctx.lineTo(210, 375);
  ctx.lineTo(240, 375);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Y (TRƯỚC)', 225, 336);

  ctx.beginPath();
  ctx.moveTo(225, 480);
  ctx.lineTo(340, 480);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(360, 480);
  ctx.lineTo(330, 465);
  ctx.lineTo(330, 495);
  ctx.closePath();
  ctx.fill();
  ctx.fillText('X', 368, 520);

  const pins = ['VCC', 'GND', 'SCL', 'SDA', 'EDA', 'ECL', 'ADO', 'INT', 'NCS', 'FSY'];
  const active = new Set(['VCC', 'GND', 'SCL', 'SDA', 'ADO', 'NCS']);
  for (let i = 0; i < 10; i++) {
    const py = 55 + i * 54;
    ctx.beginPath();
    ctx.arc(32, py, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#d4af37';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(32, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    ctx.fillStyle = active.has(pins[i]) ? '#ffffff' : 'rgba(255,255,255,0.45)';
    ctx.font = active.has(pins[i]) ? 'bold 22px Consolas, monospace' : '19px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(pins[i], 56, py + 7);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Tạo texture mặt trên của Main PCB trung tâm (silkscreen XW_Z1_V2.0)
 */
export function createMainPcbCenterSilkscreen() {
  const w = 920;
  const h = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▲ FRONT · XW_Z1_V2.0', w / 2, 52);

  ctx.font = 'bold 26px Consolas, monospace';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.fillText('FL (PWM4)', 26, 96);
  ctx.fillText('RL (PWM3)', 26, h - 75);

  ctx.textAlign = 'right';
  ctx.fillText('FR (PWM1)', w - 26, 96);
  ctx.fillText('RR (PWM2)', w - 26, h - 75);

  ctx.font = 'bold 20px Consolas, monospace';
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'left';
  ctx.fillText('D4(SL)', 28, 178);
  ctx.fillText('Q4(3416)', 24, 305);
  ctx.fillText('R11/R10', 114, 290);

  ctx.fillText('Q3(3416)', 24, 835);
  ctx.fillText('D3(SL)', 28, 1020);

  ctx.textAlign = 'right';
  ctx.fillText('D1(SL)', w - 28, 178);
  ctx.fillText('Q1(3416)', w - 24, 305);
  ctx.fillText('H3 SBUS', w - 26, 635);

  ctx.fillText('Q2(3416)', w - 24, 835);
  ctx.fillText('D2(SL)', w - 28, 1020);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 21px Consolas, monospace';
  ctx.fillText('U1 ME6118A33 (3.3V)', w / 2, 795);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('C10 470uF   C11 470uF', w / 2, 1042);
  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 23px Consolas, monospace';
  ctx.fillText('+ VBAT   U2 PH2.0   GND -', w / 2, h - 22);

  // Ký hiệu LED1 bên phải
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 19px Consolas, monospace';
  ctx.fillText('LED1', 612, 1118);

  ctx.strokeStyle = 'rgba(56,189,248,0.55)';
  ctx.setLineDash([10, 6]);
  ctx.lineWidth = 3;
  ctx.strokeRect(w / 2 - 155, 225, 310, 495);
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(180, 200, 52, 800);
  ctx.strokeRect(688, 200, 52, 800);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Tạo texture nhãn dán trên điện trở SMD (470, 103, 333, 102)
 */
export function createResistorLabelTexture(code) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#15181e';
  ctx.fillRect(0, 0, 128, 64);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 36px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 64, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tạo texture nhãn Pin LiPo 1S 3.7V
 */
export function createBatteryTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#cfd8e3');
  grad.addColorStop(0.5, '#e6edf5');
  grad.addColorStop(1, '#b8c4d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Băng keo Kapton vàng trong mờ ở đầu ra dây
  ctx.fillStyle = '#d97706';
  ctx.fillRect(450, 0, 62, 256);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('XW-DRONE 1S LiPo', 32, 84);
  ctx.font = 'bold 42px Consolas, monospace';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('3.7V  600mAh  25C', 32, 146);
  ctx.font = '22px monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('2.22Wh · PH2.0 · +RED / -BLK', 32, 200);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tạo nhãn 3D Sprite (callout nổi trên màn hình 3D)
 * Hỗ trợ nền trắng chuẩn CAD ('light') hoặc nền tối ('dark')
 */
export function createFloatingLabel(text, subtext = '', accentColor = '#0284c7', theme = 'light') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d');

  const isLight = theme === 'light';

  if (isLight) {
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';
    roundRect(ctx, 14, 14, 484, 114, 18);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 5;
    roundRect(ctx, 14, 14, 484, 114, 18);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 36px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, subtext ? 62 : 84);

    if (subtext) {
      ctx.fillStyle = accentColor;
      ctx.font = 'bold 26px Consolas, monospace';
      ctx.fillText(subtext, 256, 104);
    }
  } else {
    ctx.fillStyle = 'rgba(11, 17, 30, 0.88)';
    roundRect(ctx, 10, 14, 492, 114, 20);
    ctx.fill();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 5;
    roundRect(ctx, 10, 14, 492, 114, 20);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 36px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, subtext ? 62 : 84);

    if (subtext) {
      ctx.fillStyle = accentColor;
      ctx.font = 'bold 26px Consolas, monospace';
      ctx.fillText(subtext, 256, 104);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(21, 6.0, 1);
  return sprite;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
