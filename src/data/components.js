// Toàn bộ dữ liệu linh kiện chuẩn theo sơ đồ SCH_XW_Z1_V2.0.pdf & mã nguồn XW-Drone

export const COMPONENT_CATEGORIES = [
  { id: 'core', label: '🧠 Trung tâm điều khiển & Cảm biến' },
  { id: 'power', label: '⚡ Khối nguồn 3.3V & Đo pin VBAT' },
  { id: 'drivers', label: '🔥 4 Kênh lái Motor (MOSFET + Diode)' },
  { id: 'motors', label: '🚁 4 Motor 8520 & Cánh quạt (A / B)' },
  { id: 'io', label: '📡 Giao tiếp & Mở rộng' },
];

export const COMPONENTS = {
  BOARD1: {
    id: 'BOARD1',
    ref: 'BOARD1',
    category: 'core',
    name: 'ESP32-DEVKITV1 (ESP-WROOM-32)',
    pkg: 'Module 30 chân',
    badge: 'MCU Chính',
    role: 'Bộ não trung tâm điều khiển bay PID 1kHz, đọc cảm biến MPU6500 qua SPI, phát WiFi Web-RC (192.168.4.1:8080) và xuất 4 xung PWM 78kHz điều khiển MOSFET.',
    traces: ['pwm_fl', 'pwm_fr', 'pwm_rl', 'pwm_rr', 'spi', 'v33', 'vbat_adc', 'sbus'],
    codeFile: 'board_config.h',
    needsUnderView: false,
    focus: { target: [0, 14, 0], offset: [38, 42, 48] },
    pins: [
      ['D14 (H1-11)', 'PWM4', 'R7 (47Ω) → MOSFET Q4 & cổng ESC U10 (Motor LF - Trái trước)'],
      ['D15 (H2-13)', 'PWM1', 'R1 (47Ω) → MOSFET Q1 & cổng ESC U7 (Motor RF - Phải trước)'],
      ['D12 (H1-12)', 'PWM3', 'R5 (47Ω) → MOSFET Q3 & cổng ESC U9 (Motor LR - Trái sau)'],
      ['D13 (H1-13)', 'PWM2', 'R3 (47Ω) → MOSFET Q2 & cổng ESC U8 (Motor RR - Phải sau)'],
      ['D4 (H2-11)', 'SBUS', 'Nối chân 1 cổng H3 (SBUS) — D16/RX2 (H2-10) để trống NC'],
      ['D18/19/23/5', 'SPI Bus', 'SCK / MISO / MOSI / NCS → Cảm biến MPU6500'],
      ['VP / D36 (H1-2)', 'ADC_1', 'Cầu chia áp R11 (10K) & R10 (33K) đo áp pin'],
      ['3V3 (H2-15)', '+3.3V', 'Nhận nguồn ổn áp 3.3V từ LDO U1 (ME6118A33PG)'],
      ['VIN (H1-15)', '+5V BEC', 'Nhận nguồn BEC 5V từ cổng ESC U9 Pin 2 (khi dùng ESC ngoài)'],
      ['D2 (H2-12)', 'LED', 'Đèn báo trạng thái (Chậm 1Hz=Bay, Nhanh 8Hz=Cảnh báo)'],
    ],
    tips: [
      'CẮM ĐÚNG CHIỀU: Cổng USB-C phải quay về phía ĐUÔI (+Z), CÙNG CHIỀU với giắc cắm pin PH2.0! Nếu cắm ngược sẽ cháy mạch ngay khi cấp nguồn.',
      'Nên hàn 2 thanh rào cái 15 chân (H1, H2) lên PCB trước, sau đó mới cắm ESP32 lên để dễ tháo sửa cảm biến MPU6500 bên dưới.',
      'Kiểm tra kỹ 30 mối hàn chân header trên ESP32, tránh dính thiếc giữa 3V3 và GND (chân 14 & 15 bên phải).',
    ],
    code: `// board_config.h (ESP32 mặc định)
#define BOARD_MOTOR_PINS   {12, 13, 15, 14} // RL, RR, FR, FL
#define BOARD_VBAT_ADC_PIN 36
#define BOARD_SPI_SCK      18  // MISO=19, MOSI=23, CS=5`,
  },

  MPU1: {
    id: 'MPU1',
    ref: 'MPU1',
    category: 'core',
    name: 'Cảm biến IMU MPU6500 / MPU-92/65',
    pkg: 'Module 10 chân',
    badge: 'SPI 1kHz',
    role: 'Đo tốc độ góc 3 trục (Gyroscope ±2000°/s) và gia tốc 3 trục (Accelerometer ±4g) tốc độ 1kHz để tính góc nghiêng Quaternion giữ thăng bằng cho drone.',
    traces: ['spi', 'v33'],
    codeFile: 'imu.ino',
    needsUnderView: true,
    focus: { target: [1.2, 4.5, -3.1], offset: [20, 22, 22] },
    pins: [
      ['Pin 1 (VCC)', '+3V3', 'Nguồn 3.3V từ LDO U1 (tuyệt đối không cấp 5V)'],
      ['Pin 2 (GND)', 'GND', 'Mass chung toàn mạch'],
      ['Pin 3 (SCL)', 'SCK', 'ESP32 GPIO18 (H2-7)'],
      ['Pin 4 (SDA)', 'MOSI', 'ESP32 GPIO23 (H2-1)'],
      ['Pin 7 (ADO)', 'MISO', 'ESP32 GPIO19 (H2-6)'],
      ['Pin 9 (NCS)', 'CS', 'ESP32 GPIO5 (H2-8) — Chọn chip SPI'],
    ],
    tips: [
      'Lắp NẰM NGANG sát mặt PCB, nằm GỌN BÊN DƯỚI bo ESP32 (tách lớp để xem rõ).',
      'HƯỚNG LẮP QUAN TRỌNG: Mặt chip hướng lên trên, trục X in trên mạch chỉ sang PHẢI, trục Y chỉ về PHÍA TRƯỚC (khớp với imuRotation(0, 0, -PI/2) trong code).',
      'Hàn phẳng và chắc chắn, không để mạch bị nghiêng hay rung lỏng vì sẽ gây nhiễu nặng cho bộ lọc PID.',
    ],
    code: `// imu.ino
MPU9250 imu(SPI, BOARD_SPI_CS); // CS = GPIO5
Vector imuRotation(0, 0, -PI / 2); // X→Phải, Y→Trước
SPI.begin(18, 19, 23, 5);`,
  },

  H1_H2: {
    id: 'H1_H2',
    ref: 'H1 / H2',
    category: 'core',
    name: '2 Thanh Header cái 15 chân (H1 & H2)',
    pkg: '2.54mm 1x15P',
    badge: '30 chân',
    role: 'Đế cắm cho bo mạch ESP32-DEVKITV1 lên PCB chính XW_Z1_V2.0, giữ khoảng trống phía dưới cho MPU6500, LDO và 2 tụ 470µF.',
    traces: ['pwm_fl', 'pwm_fr', 'pwm_rl', 'pwm_rr', 'spi', 'v33', 'vbat_adc', 'sbus'],
    codeFile: 'board_config.h',
    needsUnderView: true,
    focus: { target: [0, 6, 0], offset: [32, 28, 36] },
    pins: [
      ['H1 (Trái)', '15 chân', 'Pin 2=ADC_1, Pin 11=PWM4, Pin 12=PWM3, Pin 13=PWM2, Pin 14=GND, Pin 15=+5V (BEC U9)'],
      ['H2 (Phải)', '15 chân', 'Pin 1=MOSI, 6=MISO, 7=SCK, 8=NCS, 10=NC, 11=D4 (H3 SBUS), 13=PWM1, 14=GND, 15=+3V3'],
    ],
    tips: [
      'Cắm thử ESP32 vào 2 thanh H1 & H2 trước khi hàn để canh 2 hàng chân song song tuyệt đối, sau đó chấm cố định 2 chân góc trước.',
      'Hàn từ mặt dưới PCB, giữ mỏ hàn 1–2 giây mỗi chân để thiếc phủ tròn đều hình nón.',
    ],
    code: `// Khớp sơ đồ chân ESP32-DEVKITV1 (khoảng cách 2 hàng = 25.4mm)`,
  },

  U2: {
    id: 'U2',
    ref: 'U2',
    category: 'power',
    name: 'Giắc nguồn Pin 1S (PH2.0-2P)',
    pkg: 'WAFER-PH2.0-2PWZ',
    badge: 'VBAT 3.7V',
    role: 'Cổng cắm pin LiPo 1S (3.7V – 4.2V) cấp dòng lớn trực tiếp cho 4 motor 8520 và đầu vào của IC ổn áp LDO 3.3V.',
    traces: ['vbat', 'vbat_adc'],
    codeFile: 'battery.ino',
    needsUnderView: true,
    focus: { target: [-7.2, 3.5, 20.8], offset: [18, 16, 22] },
    pins: [
      ['Pin 1 (+)', 'VBAT', 'Cực dương pin 1S (Dây Đỏ) → Cấp nguồn 4 motor, LDO U1, cầu chia áp R11'],
      ['Pin 2 (-)', 'GND', 'Cực âm pin 1S (Dây Đen) → Mass chung PCB'],
    ],
    tips: [
      'KIỂM TRA ĐÚNG CỰC (+/-) dây pin của bạn trước khi cắm! Một số pin bán rời có dây Đỏ/Đen đảo chiều trong đầu nhựa PH2.0.',
      'Chân giắc pin chịu dòng cao (có thể lên tới 6A–8A khi hết ga), cần hàn đẫm thiếc cả 2 chân đồng và 2 ngàm giữ cơ khí.',
    ],
    code: `// Nguồn VBAT 1S LiPo: 4.2V (đầy) -> 3.3V (thấp) -> 3.0V (tự hạ cánh)`,
  },

  U1: {
    id: 'U1',
    ref: 'U1',
    category: 'power',
    name: 'IC Ổn áp LDO 3.3V (ME6118A33PG)',
    pkg: 'SOT-89',
    badge: '3.3V LDO',
    role: 'Ổn áp sụt áp thấp (Low-Dropout) chuyển điện áp pin 1S (3.3V–4.2V) thành nguồn +3.3V sạch và ổn định nuôi ESP32 và cảm biến MPU6500.',
    traces: ['vbat', 'v33'],
    codeFile: 'battery.ino',
    needsUnderView: true,
    focus: { target: [3.6, 2.5, 13.4], offset: [15, 16, 16] },
    pins: [
      ['Pin 1', 'GND', 'Mass chung'],
      ['Pin 2 (Tab giữa)', 'VIN', 'Đầu vào VBAT từ pin 1S (lọc bởi C10 470µF, C5 22µF, C6 100nF)'],
      ['Pin 3', 'VOUT', 'Đầu ra +3.3V (lọc bởi C11 470µF, C7 22µF, C8 100nF) → ESP32 & MPU6500'],
    ],
    tips: [
      'Đây là linh kiện SOT-89 nằm dưới bo ESP32: chân giữa nối liền với miếng đồng tản nhiệt phía sau.',
      'Bôi chút nhựa thông (flux), hàn cố định 1 chân nhỏ trước rồi hàn miếng đồng lớn (giữ mỏ hàn lâu hơn 1 chút ~3 giây cho thiếc chảy đều).',
      'Sau khi hàn xong khối nguồn, CẮM PIN ĐO THỬ ĐỒNG HỒ VOM chân VOUT đạt đúng ~3.3V trước khi cắm ESP32!',
    ],
    code: `// Cấp nguồn +3V3 trực tiếp vào chân 3V3 (H2-15) và MPU6500 VCC`,
  },

  CAPS_PWR: {
    id: 'CAPS_PWR',
    ref: 'C10 / C11',
    category: 'power',
    name: 'Cặp tụ hóa lọc nguồn 470µF (C10, C11) & Tụ gốm C5–C8',
    pkg: 'SMD 6.3x5.4mm',
    badge: '470µF x2',
    role: 'Chống sụt áp tức thời (brownout) khi 4 motor 8520 kéo dòng lớn đột ngột lúc tăng ga, giữ cho ESP32 không bị tự reset giữa không trung.',
    traces: ['vbat', 'v33'],
    codeFile: 'battery.ino',
    needsUnderView: true,
    focus: { target: [0.0, 4.5, 16.8], offset: [20, 18, 22] },
    pins: [
      ['C10 (470µF)', 'VBAT — GND', 'Lọc nhiễu đầu vào pin trước LDO U1 (kèm C5 22µF + C6 100nF)'],
      ['C11 (470µF)', '+3V3 — GND', 'Lọc giữ áp đầu ra +3.3V cho ESP32 (kèm C7 22µF + C8 100nF)'],
    ],
    tips: [
      'CHÚ Ý CỰC TÍNH: Phần đỉnh tụ nhôm có VẠCH ĐEN là CỰC ÂM (- / GND), phía vát tròn không có vạch là CỰC DƯƠNG (+). Hàn ngược tụ sẽ phồng/nổ!',
      'Tụ gốm dán C5, C7 (22µF) và C6, C8 (100nF) không phân cực, hàn chiều nào cũng được.',
    ],
    code: `// XW-Drone.ino: disableBrownOut(); kết hợp tụ 470µF chống sập nguồn`,
  },

  VDIV: {
    id: 'VDIV',
    ref: 'R10 / R11 / C9',
    category: 'power',
    name: 'Cầu chia áp đo pin (R11 10K + R10 33K + C9 100nF)',
    pkg: 'SMD 0603',
    badge: 'GPIO36 ADC',
    role: 'Chia điện áp pin VBAT (tối đa 4.2V) xuống mức an toàn (< 3.23V) cho chân ADC GPIO36 của ESP32 đọc mức pin và cảnh báo hạ cánh.',
    traces: ['vbat_adc'],
    codeFile: 'battery.ino',
    needsUnderView: true,
    focus: { target: [-8.8, 2.2, -18.8], offset: [-14, 16, 14] },
    pins: [
      ['R11 (10KΩ - mã 103)', 'VBAT → ADC_1', 'Điện trở nhánh trên nối từ VBAT vào điểm giữa ADC_1'],
      ['R10 (33KΩ - mã 333)', 'ADC_1 → GND', 'Điện trở nhánh dưới nối từ ADC_1 xuống Mass'],
      ['C9 (100nF)', 'ADC_1 — GND', 'Tụ lọc nhiễu cao tần cho chân đo ADC'],
      ['Điểm giữa ADC_1', 'ESP32 VP (GPIO36)', 'Tỉ lệ chia: Vbat = Vadc × (10+33)/33 = Vadc × 1.303'],
    ],
    tips: [
      'ĐỪNG HÀN NHẦM VỊ TRÍ R11 (10K) và R10 (33K)! Nếu đảo ngược, code sẽ đọc sai điện áp pin và báo pin yếu giả hoặc tự hạ cánh.',
      'Kiểm tra chữ in trên lưng điện trở dán: 10K ghi "103" hoặc "1002", 33K ghi "333" hoặc "3302".',
    ],
    code: `// battery.ino
#define VBAT_ADC_PIN 36
#define VBAT_DIVIDER (43.0f / 33.0f) // R11=10K + R10=33K
// Cảnh báo: <3.5V chờ, <3.3V đang bay, <3.0V tự hạ cánh`,
  },

  LED1: {
    id: 'LED1',
    ref: 'LED1 / R9',
    category: 'power',
    name: 'Đèn báo nguồn 3.3V (LED1 + R9 1KΩ)',
    pkg: 'SMD 0603',
    badge: '+3.3V PWR',
    role: 'Báo hiệu khối ổn áp LDO 3.3V đã có điện áp ra bình thường ngay khi cắm pin.',
    traces: ['v33'],
    codeFile: 'led.ino',
    needsUnderView: true,
    focus: { target: [-1.6, 2.2, 20.8], offset: [14, 15, 16] },
    pins: [
      ['R9 (1KΩ - mã 102)', '+3V3 → Anode LED1', 'Điện trở hạn dòng cho đèn báo nguồn'],
      ['LED1 (Cathode)', 'GND', 'Nối Mass (phía có vạch xanh/chấm xanh lá trên mặt LED)'],
    ],
    tips: [
      'LED SMD có phân cực: đầu có vạch màu xanh lá (hoặc tam giác chỉ về) là cực âm (Cathode → nối GND).',
    ],
    code: `// Sáng liên tục ngay khi LDO ME6118A33PG xuất nguồn +3.3V`,
  },

  // ===== 4 MOTOR DRIVERS =====
  Q4: {
    id: 'Q4',
    ref: 'Q4 / D4 / R7-R8',
    category: 'drivers',
    name: 'Cụm lái Motor FL — Trái Trước (AO3416 + B5819W)',
    pkg: 'SOT-23 + SOD-123',
    badge: 'GPIO14 (PWM4)',
    role: 'Đóng cắt dòng cao tốc độ 78kHz cho Motor Trái Trước (LF). Diode Schottky B5819W dập xung điện áp ngược bảo vệ MOSFET không bị đánh thủng.',
    traces: ['pwm_fl', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: false,
    focus: { target: [-19.2, 2.2, -11.4], offset: [-16, 17, -14] },
    pins: [
      ['Q4 Pin 1 (G - Gate)', 'PWM4 qua R7 (47Ω)', 'Nhận xung PWM từ ESP32 GPIO14 (H1-11). Kéo Mass bằng R8 (10KΩ). Cổng ESC U10 Pin 3'],
      ['Q4 Pin 2 (S - Source)', 'GND', 'Nối trực tiếp xuống Mass công suất'],
      ['Q4 Pin 3 (D - Drain)', 'Motor LF (-)', 'Nối chân âm giắc U6, tụ lọc C4 (100nF), Anode Diode D4 & LED5 (qua R15 1K từ VBAT)'],
      ['D4 (B5819W)', 'Song song Motor', 'Cathode (vạch trắng) → VBAT (+), Anode → Q4 Drain'],
    ],
    tips: [
      'MOSFET AO3416 (SOT-23) có 3 chân không đối xứng (2 chân 1 bên, 1 chân 1 bên) nên không thể lắp ngược, nhưng chú ý đừng làm cầu thiếc giữa chân G và S.',
      'DIODE B5819W (D4) CỰC KỲ QUAN TRỌNG: Đầu có VẠCH TRẮNG (Cathode) PHẢI quay về phía VBAT (+). Hàn ngược sẽ chập thẳng nguồn pin làm nóng cháy ngay lập tức!',
      'R7 (47Ω - mã 470) hạn dòng kích cổng; R8 (10KΩ - mã 103) giữ motor tắt hẳn khi ESP32 khởi động.',
    ],
    code: `// motors.ino: MOTOR_FRONT_LEFT = 3 -> GPIO14
ledcAttach(14, 78000, 10); // PWM 78kHz, độ phân giải 10-bit`,
  },

  Q1: {
    id: 'Q1',
    ref: 'Q1 / D1 / R1-R2',
    category: 'drivers',
    name: 'Cụm lái Motor FR — Phải Trước (AO3416 + B5819W)',
    pkg: 'SOT-23 + SOD-123',
    badge: 'GPIO15 (PWM1)',
    role: 'Đóng cắt dòng cao 78kHz cho Motor Phải Trước (RF) kèm diode dập xung B5819W (D1), tụ lọc nhiễu C1 (100nF) và đèn báo LED2.',
    traces: ['pwm_fr', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: false,
    focus: { target: [19.2, 2.2, -11.4], offset: [16, 17, -14] },
    pins: [
      ['Q1 Pin 1 (G - Gate)', 'PWM1 qua R1 (47Ω)', 'Nhận xung PWM từ ESP32 GPIO15 (H2-13). Kéo Mass bằng R2 (10KΩ). Cổng ESC U7 Pin 3'],
      ['Q1 Pin 2 (S - Source)', 'GND', 'Nối Mass công suất'],
      ['Q1 Pin 3 (D - Drain)', 'Motor RF (-)', 'Nối chân âm giắc U3, C1 (100nF), Anode D1 & LED2 (qua R12 1K từ VBAT)'],
      ['D1 (B5819W)', 'Song song Motor', 'Cathode (vạch trắng) → VBAT (+), Anode → Q1 Drain'],
    ],
    tips: [
      'Kiểm tra kỹ chiều VẠCH TRẮNG của Diode D1 (B5819W) phải hướng về đường dương VBAT.',
      'Chân GPIO15 của ESP32 là strapping pin, điện trở kéo xuống R2 (10KΩ) giúp motor không bị giật quay khi mới bật nguồn.',
    ],
    code: `// motors.ino: MOTOR_FRONT_RIGHT = 2 -> GPIO15
ledcAttach(15, 78000, 10); // PWM 78kHz, 10-bit`,
  },

  Q3: {
    id: 'Q3',
    ref: 'Q3 / D3 / R5-R6',
    category: 'drivers',
    name: 'Cụm lái Motor RL — Trái Sau (AO3416 + B5819W)',
    pkg: 'SOT-23 + SOD-123',
    badge: 'GPIO12 (PWM3)',
    role: 'Đóng cắt dòng cao 78kHz cho Motor Trái Sau (LR) kèm diode dập xung B5819W (D3), tụ C3 (100nF) và đèn báo LED4.',
    traces: ['pwm_rl', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: false,
    focus: { target: [-19.2, 2.2, 11.4], offset: [-16, 17, 16] },
    pins: [
      ['Q3 Pin 1 (G - Gate)', 'PWM3 qua R5 (47Ω)', 'Nhận xung PWM từ ESP32 GPIO12 (H1-12). Kéo Mass bằng R6 (10KΩ). Cổng ESC U9 Pin 3 (Pin 2 = BEC 5V → VIN)'],
      ['Q3 Pin 2 (S - Source)', 'GND', 'Nối Mass công suất'],
      ['Q3 Pin 3 (D - Drain)', 'Motor LR (-)', 'Nối chân âm giắc U5, C3 (100nF), Anode D3 & LED4 (qua R14 1K từ VBAT)'],
      ['D3 (B5819W)', 'Song song Motor', 'Cathode (vạch trắng) → VBAT (+), Anode → Q3 Drain'],
    ],
    tips: [
      'GPIO12 là strapping pin (chọn điện áp flash), R6 (10KΩ) kéo xuống GND đảm bảo ESP32 boot bình thường ở 3.3V — tuyệt đối không bỏ qua R6!',
      'Kiểm tra vạch trắng Diode D3 hướng về VBAT (+).',
    ],
    code: `// motors.ino: MOTOR_REAR_LEFT = 0 -> GPIO12
ledcAttach(12, 78000, 10); // PWM 78kHz, 10-bit`,
  },

  Q2: {
    id: 'Q2',
    ref: 'Q2 / D2 / R3-R4',
    category: 'drivers',
    name: 'Cụm lái Motor RR — Phải Sau (AO3416 + B5819W)',
    pkg: 'SOT-23 + SOD-123',
    badge: 'GPIO13 (PWM2)',
    role: 'Đóng cắt dòng cao 78kHz cho Motor Phải Sau (RR) kèm diode dập xung B5819W (D2), tụ C2 (100nF) và đèn báo LED3.',
    traces: ['pwm_rr', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: false,
    focus: { target: [19.2, 2.2, 11.4], offset: [16, 17, 16] },
    pins: [
      ['Q2 Pin 1 (G - Gate)', 'PWM2 qua R3 (47Ω)', 'Nhận xung PWM từ ESP32 GPIO13 (H1-13). Kéo Mass bằng R4 (10KΩ). Cổng ESC U8 Pin 3'],
      ['Q2 Pin 2 (S - Source)', 'GND', 'Nối Mass công suất'],
      ['Q2 Pin 3 (D - Drain)', 'Motor RR (-)', 'Nối chân âm giắc U4, C2 (100nF), Anode D2 & LED3 (qua R13 1K từ VBAT)'],
      ['D2 (B5819W)', 'Song song Motor', 'Cathode (vạch trắng) → VBAT (+), Anode → Q2 Drain'],
    ],
    tips: [
      'Đảm bảo vạch trắng Diode D2 quay về VBAT (+).',
      'Khi kích thử motor RR, đèn LED3 sẽ sáng tỷ lệ thuận với độ rộng xung PWM.',
    ],
    code: `// motors.ino: MOTOR_REAR_RIGHT = 1 -> GPIO13
ledcAttach(13, 78000, 10); // PWM 78kHz, 10-bit`,
  },

  // ===== 4 MOTORS =====
  M_FL: {
    id: 'M_FL',
    ref: 'M-FL (U6)',
    category: 'motors',
    name: 'Motor 8520 Trái Trước (LF) — Dây Đỏ/Xanh, Cánh A',
    pkg: '8520 Coreless',
    badge: 'CW · Cánh A',
    role: 'Động cơ chổi than 8520 (Ø8.5 × 20mm) quay theo chiều kim đồng hồ (CW) nhìn từ trên xuống, dùng cánh quạt ký hiệu A để đẩy gió xuống dưới.',
    traces: ['pwm_fl', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: false,
    focus: { target: [-54, 4, -54], offset: [-26, 28, -26] },
    pins: [
      ['Dây Đỏ (+)', 'U6 Pin 2', 'Nối nguồn dương VBAT'],
      ['Dây Xanh dương (-)', 'U6 Pin 1', 'Nối cực Drain của MOSFET Q4 (điều khiển bởi GPIO14)'],
    ],
    tips: [
      'ĐÚNG MÀU DÂY: Vị trí Trái Trước (FL) dùng motor dây ĐỎ - XANH DƯƠNG (quay CW).',
      'ĐÚNG CÁNH QUẠT: Lắp cánh có khắc chữ A (hoặc cạnh cao hơn hướng theo chiều quay kim đồng hồ CW để quạt gió THỔI XUỐNG DƯỚI).',
      'Luồn dây gọn dọc theo cánh tay PCB và cắm chặt vào giắc trắng U6 (MX1.25-2P).',
    ],
    code: `// motors[MOTOR_FRONT_LEFT] (index 3) -> GPIO14
// Điều khiển (control.ino): thrust + roll - pitch + yaw`,
  },

  M_FR: {
    id: 'M_FR',
    ref: 'M-FR (U3)',
    category: 'motors',
    name: 'Motor 8520 Phải Trước (RF) — Dây Đen/Trắng, Cánh B',
    pkg: '8520 Coreless',
    badge: 'CCW · Cánh B',
    role: 'Động cơ chổi than 8520 quay ngược chiều kim đồng hồ (CCW) nhìn từ trên xuống, dùng cánh quạt ký hiệu B.',
    traces: ['pwm_fr', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: false,
    focus: { target: [54, 4, -54], offset: [26, 28, -26] },
    pins: [
      ['Dây Trắng (+)', 'U3 Pin 2', 'Nối nguồn dương VBAT'],
      ['Dây Đen (-)', 'U3 Pin 1', 'Nối cực Drain của MOSFET Q1 (điều khiển bởi GPIO15)'],
    ],
    tips: [
      'ĐÚNG MÀU DÂY: Vị trí Phải Trước (FR) dùng motor dây ĐEN - TRẮNG (quay CCW).',
      'ĐÚNG CÁNH QUẠT: Lắp cánh ký hiệu B (thổi gió hướng xuống dưới khi quay ngược chiều kim đồng hồ).',
    ],
    code: `// motors[MOTOR_FRONT_RIGHT] (index 2) -> GPIO15
// Điều khiển (control.ino): thrust - roll - pitch - yaw`,
  },

  M_RL: {
    id: 'M_RL',
    ref: 'M-RL (U5)',
    category: 'motors',
    name: 'Motor 8520 Trái Sau (LR) — Dây Đen/Trắng, Cánh B',
    pkg: '8520 Coreless',
    badge: 'CCW · Cánh B',
    role: 'Động cơ chổi than 8520 quay ngược chiều kim đồng hồ (CCW) nhìn từ trên xuống, dùng cánh quạt ký hiệu B.',
    traces: ['pwm_rl', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: false,
    focus: { target: [-54, 4, 54], offset: [-26, 28, 26] },
    pins: [
      ['Dây Trắng (+)', 'U5 Pin 2', 'Nối nguồn dương VBAT'],
      ['Dây Đen (-)', 'U5 Pin 1', 'Nối cực Drain của MOSFET Q3 (điều khiển bởi GPIO12)'],
    ],
    tips: [
      'ĐÚNG MÀU DÂY: Vị trí Trái Sau (RL) dùng motor dây ĐEN - TRẮNG (quay CCW) — chéo góc với FR.',
      'ĐÚNG CÁNH QUẠT: Lắp cánh ký hiệu B.',
    ],
    code: `// motors[MOTOR_REAR_LEFT] (index 0) -> GPIO12
// Điều khiển (control.ino): thrust + roll + pitch - yaw`,
  },

  M_RR: {
    id: 'M_RR',
    ref: 'M-RR (U4)',
    category: 'motors',
    name: 'Motor 8520 Phải Sau (RR) — Dây Đỏ/Xanh, Cánh A',
    pkg: '8520 Coreless',
    badge: 'CW · Cánh A',
    role: 'Động cơ chổi than 8520 quay theo chiều kim đồng hồ (CW) nhìn từ trên xuống, dùng cánh quạt ký hiệu A.',
    traces: ['pwm_rr', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: false,
    focus: { target: [54, 4, 54], offset: [26, 28, 26] },
    pins: [
      ['Dây Đỏ (+)', 'U4 Pin 2', 'Nối nguồn dương VBAT'],
      ['Dây Xanh dương (-)', 'U4 Pin 1', 'Nối cực Drain của MOSFET Q2 (điều khiển bởi GPIO13)'],
    ],
    tips: [
      'ĐÚNG MÀU DÂY: Vị trí Phải Sau (RR) dùng motor dây ĐỎ - XANH DƯƠNG (quay CW) — chéo góc với FL.',
      'ĐÚNG CÁNH QUẠT: Lắp cánh ký hiệu A.',
    ],
    code: `// motors[MOTOR_REAR_RIGHT] (index 1) -> GPIO13
// Điều khiển (control.ino): thrust - roll + pitch + yaw`,
  },

  BAT: {
    id: 'BAT',
    ref: 'BAT 1S',
    category: 'power',
    name: 'Pin LiPo 1S 3.7V (500–600mAh 25C)',
    pkg: 'Pouch 1S PH2.0',
    badge: '3.7V 1S',
    role: 'Nguồn năng lượng chính gắn phía dưới bụng PCB bằng dây thun/băng dính xốp để giữ trọng tâm (CG) ngay giữa khung X.',
    traces: ['vbat'],
    codeFile: 'battery.ino',
    needsUnderView: false,
    focus: { target: [0, -7, 2], offset: [32, -16, 40] },
    pins: [
      ['Dây Đỏ (+)', 'U2 Pin 1 (VBAT)', '3.7V danh định (4.2V khi sạc đầy)'],
      ['Dây Đen (-)', 'U2 Pin 2 (GND)', 'Mass nguồn'],
    ],
    tips: [
      'Cố định pin thật chặt ngay chính giữa bụng dưới PCB để trọng tâm cân bằng 4 góc.',
      'Không để pin cạn dưới 3.0V — code XW-Drone sẽ tự động giảm ga hạ cánh khi pin xuống dưới 3.0V.',
    ],
    code: `// battery.ino: L1=3.5V (cảnh báo chờ), L2=3.3V (đang bay), L3=3.0V (hạ cánh)`,
  },

  H3: {
    id: 'H3',
    ref: 'H3',
    category: 'io',
    name: 'Cổng thu sóng tay cầm ngoài SBUS (H3)',
    pkg: 'Header 3 chân',
    badge: 'SBUS · GPIO4',
    role: 'Cổng mở rộng gắn bộ thu sóng RC ngoài (FlySky / FrSky SBUS) nếu không điều khiển qua WiFi điện thoại.',
    traces: ['sbus', 'vbat', 'gnd'],
    codeFile: 'rc.ino',
    needsUnderView: false,
    focus: { target: [0, 4.0, -22.8], offset: [16, 16, -16] },
    pins: [
      ['Pin 1', 'D4 (GPIO4)', 'Nối chân H2-11 (ESP32 D4). Mặc định code để RX=16, cần đặt RC_RX_PIN=4 khi dùng H3'],
      ['Pin 2', 'VBAT', 'Nguồn trực tiếp từ pin 1S (3.7V–4.2V) — kiểm tra áp chịu đựng của RX ngoài!'],
      ['Pin 3', 'GND', 'Mass chung toàn mạch'],
    ],
    tips: [
      'CẢNH BÁO PHẦN CỨNG: Sơ đồ XW_Z1_V2.0 nối H3 Pin 1 vào D4 (GPIO4) và Pin 2 vào VBAT (không phải 3.3V), còn GPIO16 để trống (NC).',
      'Khi dùng tay cầm SBUS trên bo này, hãy mở Web Console / CLI gõ `set RC_RX_PIN 4` (vì firmware mặc định GPIO16). Nếu chỉ điều khiển bằng WiFi Web-RC thì không cần hàn H3.',
    ],
    code: `// board_config.h: mặc định BOARD_RC_RX_PIN = 16
// Trên mạch XW_Z1_V2.0, H3 nối GPIO4 -> chỉnh bằng CLI: set RC_RX_PIN 4`,
  },

  U7_U10: {
    id: 'U7_U10',
    ref: 'U7–U10',
    category: 'io',
    name: '4 Cổng mở rộng ESC không chổi than (ZX-MX1.25-3PZZ)',
    pkg: 'MX1.25-3P x4',
    badge: 'ESC + BEC 5V',
    role: '4 cổng cắm tín hiệu PWM cho ESC không chổi than (Brushless) khi không dùng MOSFET/motor 8520. Riêng cổng U9 có chân giữa nhận nguồn BEC 5V nuôi ESP32 VIN.',
    traces: ['pwm_fl', 'pwm_fr', 'pwm_rl', 'pwm_rr', 'vbat'],
    codeFile: 'motors.ino',
    needsUnderView: true,
    focus: { target: [-16.2, 3.0, 2.2], offset: [-18, 20, 18] },
    pins: [
      ['U10 (LF - Trái trước)', '3=PWM4 · 2=NC · 1=GND', 'PWM4 nối GPIO14 (H1-11)'],
      ['U7 (RF - Phải trước)', '3=PWM1 · 2=NC · 1=GND', 'PWM1 nối GPIO15 (H2-13)'],
      ['U9 (LR - Trái sau)', '3=PWM3 · 2=BEC 5V · 1=GND', 'PWM3 nối GPIO12; Pin 2 cấp +5V vào ESP32 VIN (H1-15)'],
      ['U8 (RR - Phải sau)', '3=PWM2 · 2=NC · 1=GND', 'PWM2 nối GPIO13 (H1-13)'],
    ],
    tips: [
      'Nếu lắp motor chổi than 8520 (giắc U3–U6) thì KHÔNG cần hàn 4 cổng U7–U10.',
      'Khi nâng cấp ESC không chổi than: chỉ nối dây BEC +5V vào đúng chân 2 của U9 (các cổng U7, U8, U10 chân 2 để trống NC).',
    ],
    code: `// motors.ino: Chế độ ESC không chổi than
// Đổi pwmFrequency = 400; pwmStop = 1000; pwmMin = 1050; pwmMax = 2000;`,
  },

  FRAME: {
    id: 'FRAME',
    ref: 'XW_Z1_V2.0',
    category: 'core',
    name: 'Khung X-Frame PCB & 4 Chân đáp FR-4',
    pkg: 'FR-4 1.6mm (2 lớp)',
    badge: 'Khung + Mạch',
    role: 'Bo mạch chính XW_Z1_V2.0 tích hợp khung X, 4 ngàm kẹp motor chữ C (8520), 4 chân đáp bảo vệ pin và toàn bộ đường mạch đồng 2 lớp.',
    traces: ['vbat', 'v33', 'gnd', 'pwm_fl', 'pwm_fr', 'pwm_rl', 'pwm_rr', 'spi', 'vbat_adc', 'sbus'],
    codeFile: 'XW-Drone.ino',
    needsUnderView: false,
    focus: { target: [0, 2, 0], offset: [78, 86, 94] },
    pins: [
      ['Ngàm chữ C (4 góc)', '8520 (Ø8.5mm)', 'Kẹp trực tiếp motor 8520, phần hở hướng ra ngoài'],
      ['6 Khe cắm chân đáp', 'Khung FR-4', 'Hàn thiếc cố định 4 chân đáp bên hông và 2 thanh đỡ pin trước/sau'],
    ],
    tips: [
      'Bẻ 4 chân đáp và 2 thanh đỡ pin rời khỏi bo viền ngoài, cắm vào 6 khe vuông trên thân PCB rồi hàn đẫm thiếc cố định.',
      'Kiểm tra kỹ không để bavia đồng chạm vào dây nguồn motor khi luồn dọc cánh tay.',
    ],
    code: `// Kích thước khung: tâm-tới-tâm motor 108mm (chéo 152.7mm)`,
  },
};

export const SOLDERING_STEPS = [
  {
    id: 'step1',
    title: 'Bước 1: Hàn 4 MOSFET (Q1–Q4) & 4 Diode (D1–D4)',
    desc: 'Hàn 4 MOSFET AO3416 và 4 Diode B5819W trước khi mặt PCB còn phẳng. Kiểm tra cực kỹ VẠCH TRẮNG Diode hướng về VBAT!',
    focusId: 'Q4',
    explode: 0,
  },
  {
    id: 'step2',
    title: 'Bước 2: Hàn điện trở & tụ dán SMD (R1–R15, C1–C9, LED1–5)',
    desc: 'Hàn đúng giá trị: 47Ω (R1,3,5,7), 10KΩ (R2,4,6,8,11), 33KΩ (R10), 1KΩ (R9,12–15), tụ 100nF & 22µF và 5 đèn LED SMD.',
    focusId: 'VDIV',
    explode: 0.9,
  },
  {
    id: 'step3',
    title: 'Bước 3: Hàn IC ổn áp LDO U1 (ME6118A33PG) & 2 tụ 470µF',
    desc: 'Hàn U1 SOT-89 và C10, C11 (chú ý vạch đen tụ 470µF là cực ÂM). Hàn tiếp giắc pin trắng U2 (PH2.0) ở đuôi mạch.',
    focusId: 'U1',
    explode: 0.9,
  },
  {
    id: 'step4',
    title: 'Bước 4: Cấp nguồn test 3.3V (CHƯA gắn ESP32 & MPU)',
    desc: 'Cắm pin 1S vào U2: LED1 phải sáng, đo đồng hồ VOM chân 3V3 phải đúng ~3.30V, không nóng bất thường rồi rút pin ra.',
    focusId: 'LED1',
    explode: 0.9,
  },
  {
    id: 'step5',
    title: 'Bước 5: Hàn cảm biến MPU6500 (MPU1) nằm sát mặt PCB',
    desc: 'Đặt đúng chiều: chip hướng lên trên, trục X chỉ sang PHẢI, trục Y chỉ về PHÍA TRƯỚC. Hàn chắc chắn cả hàng chân SPI.',
    focusId: 'MPU1',
    explode: 0.95,
  },
  {
    id: 'step6',
    title: 'Bước 6: Hàn 4 giắc motor MX1.25 (U3–U6) & 2 rào cái H1/H2',
    desc: 'Hàn 4 giắc motor ở gốc 4 cánh tay, sau đó hàn 2 thanh header cái 15 chân (H1, H2) thật thẳng và song song.',
    focusId: 'H1_H2',
    explode: 0.75,
  },
  {
    id: 'step7',
    title: 'Bước 7: Cắm ESP32-DEVKITV1 đúng chiều cổng USB',
    desc: 'Cắm ESP32 vào H1 & H2 sao cho cổng USB-C quay về ĐUÔI (cùng phía giắc pin PH2.0), anten kim loại hướng về ĐẦU.',
    focusId: 'BOARD1',
    explode: 0.35,
  },
  {
    id: 'step8',
    title: 'Bước 8: Lắp 4 Motor 8520 (đúng màu dây) & 4 Cánh (A/B)',
    desc: 'FL & RR: dây Đỏ-Xanh + Cánh A (CW). FR & RL: dây Đen-Trắng + Cánh B (CCW). Cố định pin 1S dưới bụng mạch.',
    focusId: 'M_FL',
    explode: 0,
  },
];
