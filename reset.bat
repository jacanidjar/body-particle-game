@echo off
echo ===================================================
echo   PARTICLE MIRROR - QUICK RESTART
echo ===================================================
echo.

echo [1/3] Closing existing Node processes...
taskkill /F /IM node.exe /T 2>nul
if %errorlevel% equ 0 (
    echo    - Processes closed.
) else (
    echo    - No active processes found.
)
echo.

echo [2/3] Verifying dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Could not verify dependencies.
    pause
    exit /b %errorlevel%
)
echo    - Dependencies checked.
echo.

echo [3/3] Starting Server...
echo.
echo ===================================================
echo   Ready! Opening App...
echo ===================================================
echo.
call npm run dev
