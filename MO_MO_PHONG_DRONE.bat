@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========================================================
echo   XW-DRONE ESP32 - TRINH MO PHONG 3D & BAY THU (QNU)
echo ========================================================
if not exist "node_modules" (
  echo Dang cai dat thu vien lan dau...
  call npm install
)
echo Dang khoi chay may chu tai http://localhost:5173/ ...
start "" http://localhost:5173/
call npm run dev
pause
