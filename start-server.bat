@echo off
cd /d "D:\Mobile Service Platform\server"
echo [%date% %time%] Building server... >> "D:\Mobile Service Platform\server\server.log"
call npm run build >> "D:\Mobile Service Platform\server\server.log" 2>&1
echo [%date% %time%] Starting SMAT server... >> "D:\Mobile Service Platform\server\server.log"
"C:\Program Files\nodejs\node.exe" dist/index.js >> "D:\Mobile Service Platform\server\server.log" 2>&1
