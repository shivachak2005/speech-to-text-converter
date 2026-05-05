@echo off
cd /d "%~dp0"
echo.
echo Starting server... Open in your browser:
echo   http://127.0.0.1:8080
echo.
echo Press Ctrl+C in this window to stop the server.
echo.
python -m http.server 8080 --bind 127.0.0.1
if errorlevel 1 (
  echo.
  echo If "python" was not found, try: py -m http.server 8080 --bind 127.0.0.1
  pause
)
