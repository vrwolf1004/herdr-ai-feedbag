@echo off
rem Open the app mod (herdr-ai-feedbag) as a panel next to the focused pane. No pane ID needed.
rem Usage: open-app-pane.bat [right^|down]

set "DIRECTION=%~1"
if "%DIRECTION%"=="" set "DIRECTION=right"

herdr-app do pane.split --direction %DIRECTION% --mod herdr-ai-feedbag
