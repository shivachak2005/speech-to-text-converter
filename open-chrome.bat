@echo off
REM Pehle server chalu rakho (serve.bat ya python command). Phir yeh file double-click karo.

set "CHROME="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if defined CHROME (
  start "" "%CHROME%" "http://127.0.0.1:8080/"
) else (
  echo Chrome nahi mila. Default browser khul raha hai...
  start "" "http://127.0.0.1:8080/"
)
