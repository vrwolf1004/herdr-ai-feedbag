@echo off
rem Build a grid of panes below this cmd pane and pick a mod for each pane. See start-pane-mod.ps1.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-pane-mod.ps1"
