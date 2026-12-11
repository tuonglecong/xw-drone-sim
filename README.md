# XW-Drone ESP32 (`XW_Z1_V2.0`) — Soi 3D Linh Kiện & Mô Phỏng Bay (ĐH Quy Nhơn)

## Cách mở lại bất kỳ lúc nào (1 chạm)
- Nhấp đúp file **`MO_MO_PHONG_DRONE.bat`** trong thư mục này — hệ thống sẽ tự chạy máy chủ và mở trình duyệt tại **http://localhost:5173/**.
- Hoặc mở PowerShell tại thư mục này và chạy:
  ```powershell
  npm run dev
  ```

## Các tính năng đã lưu
1. **Chế độ 1 — Soi 3D Linh kiện & Mối hàn**:
   - Dùng đúng mô hình CAD B-Rep (`public/xw_drone.glb`) chuẩn theo sơ đồ `SCH_XW_Z1_V2.0.pdf`.
   - Click linh kiện để xem sơ đồ chân GPIO, hướng hàn, làm sáng đường mạch đồng, kéo thanh **Tách lớp (Exploded)** soi `MPU6500`, `LDO U1` & `Cổng ESC U7–U10` dưới ESP32, và theo dõi **Tiến độ hàn 8 bước**.
2. **Sơ đồ đi dây (`SCH_XW_Z1_V2.0.pdf`) & Full Code Drone (`XW-Drone`)**:
   - Mục **📐 Sơ đồ đi dây** ở menu trái cho phép phóng to, kéo xem sơ đồ gốc 嘉立创EDA, lọc theo từng khối (ESP32, MPU6500, SBUS H3, Nguồn 3.3V, 4 kênh Motor/ESC) và bấm nhảy thẳng sang soi trên Drone 3D.
   - Mục **💻 Code Drone** ngay bên dưới hiển thị đầy đủ 25 file mã nguồn firmware ESP32 `XW-Drone`, hỗ trợ tìm kiếm, xem gộp All-in-One và sao chép nhanh.
3. **Chế độ 2 — Mô phỏng bay 6-DOF quanh ĐH Quy Nhơn (bán kính 1km)**:
   - Chạy **100% nguyên bản firmware `XW-Drone`** (`control.ino`, `estimate.ino`, `pid.h`, `lpf.h`, `quaternion.h`, `safety.ino`, `battery.ino`, `motors.ino`).
   - Hỗ trợ bay thử nhẹ 1 chạm (`Space`), tay cầm ảo Mode 2 / phím `W S A D` + phím mũi tên `↑ ↓ ← →`, dừng khẩn cấp (`Esc`), thử thổi gió PID và xem 4 kênh PWM `78kHz (0–1023)`.

## Thư mục CAD (`../xw-drone-cad`)
- Mã nguồn CAD tham số `build123d`: `src/*.py`
- File 3D đã xuất sẵn trong `../xw-drone-cad/exports/`:
  - `xw_drone.step` — Mở trực tiếp bằng **SolidWorks, Fusion 360, FreeCAD**
  - `xw_drone.glb` — Mô hình 3D hoàn chỉnh dùng cho web / Blender
  - `xw_drone_flight_lab.glb` — Sân bay H-Pad kèm hoạt ảnh bay 10 giây chạy bằng PID `XW-Drone`
