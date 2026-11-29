@echo off
cd /d "%~dp0"
if not exist "node_modules\next\package.json" (
  echo Installing portfolio dependencies...
  call npm install
  if errorlevel 1 goto failed
)
call npm run setup:local
echo.
echo Your portfolio: http://127.0.0.1:3000
echo Your private dashboard: http://127.0.0.1:3000/admin
echo Keep this window open while using your local portfolio.
echo.
call npm run dev
goto done
:failed
echo The portfolio could not start. Check your internet connection and try again.
:done
pause
