@echo off
echo Ozlem Metre baslatiliyor...
echo Tarayicida ac: http://localhost:8000
start http://localhost:8000
python -m http.server 8000
