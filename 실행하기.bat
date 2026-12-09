@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [아이프렌드 업무일정 관리] 서버를 시작합니다...
echo 브라우저에서 http://localhost:3001 주소가 자동으로 열립니다.
start "" http://localhost:3001
node server/index.ts
pause
