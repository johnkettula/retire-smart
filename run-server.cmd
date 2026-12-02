@echo off
REM Starts the RetireSmart server. Double-click this file, or run it from a terminal.
cd /d "%~dp0"

if not exist "site\index.html" (
  echo.
  echo  [!] site\index.html is missing.
  echo      Unzip your RetireSmart files into: %~dp0site
  echo.
  pause
  exit /b 1
)

REM Use the Maven copy in Downloads if present, otherwise mvn from PATH.
set "MVN=%USERPROFILE%\Downloads\apache-maven-3.10.0-bin\apache-maven-3.10.0\bin\mvn.cmd"
if not exist "%MVN%" set "MVN=mvn"

echo.
echo  Open one of these on your phone (same Wi-Fi):
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do for /f "tokens=*" %%b in ("%%a") do echo     http://%%b:8095
echo  Or on this PC: http://localhost:8095
echo  Press Ctrl+C to stop the server.
echo.

(
  echo MVN=%MVN%
  echo JAVA_HOME=%JAVA_HOME%
  where mvn
  where java
  java -version
  call "%MVN%" -v
  call echo mvn -v exit code: %%errorlevel%%
) > server-check.log 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -Command "& '%MVN%' -B spring-boot:run 2>&1 | Tee-Object -FilePath server.log"
echo Server stopped. Details are in server.log
pause
