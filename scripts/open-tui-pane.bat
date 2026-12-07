@echo off
rem Run the TUI block (src\feedbag.py) in a new terminal panel next to the focused pane.
rem NOT VERIFIED: the --argv format. herdr-app docs show a JSON array, e.g. --argv '["pi"]'.
rem Usage: open-tui-pane.bat [right^|down]

set "DIRECTION=%~1"
if "%DIRECTION%"=="" set "DIRECTION=right"

set "SCRIPT=%~dp0..\src\feedbag.py"

herdr-app do pane.split --direction %DIRECTION% --argv "python -X utf8 \"%SCRIPT%\" host"
