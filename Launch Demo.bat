@echo off
rem ── DORSA · The Eclipse Ring — local demo launcher ──
cd /d "%~dp0"
echo Serving DORSA at http://127.0.0.1:4781  (Ctrl+C to stop)
start "" "http://127.0.0.1:4781"
python -m http.server 4781 --bind 127.0.0.1
