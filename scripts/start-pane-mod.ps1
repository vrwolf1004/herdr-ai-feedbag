# Build panes below the focused pane (the cmd pane this runs in), then pick a mod or a terminal for each pane.
# Presets: L<n>R<m> = n panes stacked on the left, m panes stacked on the right.
# Run from the cmd pane of a new tab: start-pane-mod.bat
# A copy of this script is in herdr-dock-grid/scripts. Keep the two in sync.

$ErrorActionPreference = "Stop"

# herdr's own mods. They are excluded from the picker by name (a fixed list, not per plugin).
$builtIn = @(
    "agents", "changes", "confirm", "files", "help", "machine-add", "menu", "new-menu", "pane", "peek",
    "picker", "prompt", "spaces", "tabs", "terminals-bar", "terminals-pane", "toast", "win98",
    "workspace-chrome", "workspace-status", "worktree"
)

function Split-Pane($anchor, $direction, $mod) {
    $params = @("do", "pane.split", "--pane", $anchor, "--direction", $direction)
    if ($mod) { $params += @("--mod", $mod) }
    $out = & herdr-app @params 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0) { throw "pane.split failed: $out" }
    return ($out | ConvertFrom-Json).pane
}

# A picker entry is a mod folder that has main.js and a mod.json with an overlay.
# No main.js means no mod code (a plugin); no overlay means a layout (dock-grid).
function Get-PickableMods {
    $root = Join-Path $env:USERPROFILE ".config\herdr-app\mods"
    Get-ChildItem $root -Directory |
        Where-Object {
            $builtIn -notcontains $_.Name -and
            (Test-Path (Join-Path $_.FullName "main.js")) -and
            (Test-Path (Join-Path $_.FullName "mod.json")) -and
            ((Get-Content (Join-Path $_.FullName "mod.json") -Raw | ConvertFrom-Json).PSObject.Properties.Name -contains "overlay")
        } |
        Select-Object -ExpandProperty Name |
        Sort-Object
}

$mods = @(Get-PickableMods)
$cmdPane = (& herdr-app status | ConvertFrom-Json).focused_pane

Write-Host "  1) L2R2  (left 2, right 2)"
Write-Host "  2) L3R2  (left 3, right 2)"
Write-Host "  3) L2R1  (left 2, right 1)"
Write-Host "  4) L1R1  (left 1, right 1)"
$layout = (Read-Host "Choose (number)").Trim()
switch ($layout) {
    "1" { $rowsPerCol = @(2, 2); break }
    "2" { $rowsPerCol = @(3, 2); break }
    "3" { $rowsPerCol = @(2, 1); break }
    "4" { $rowsPerCol = @(1, 1); break }
    default { throw "unknown layout: $layout" }
}
$cols = $rowsPerCol.Count

Write-Host ""
Write-Host "Mods:"
Write-Host "  0) terminal (no mod)"
for ($i = 0; $i -lt $mods.Count; $i++) { Write-Host ("  {0}) {1}" -f ($i + 1), $mods[$i]) }

# Ask for every pane before creating anything, so a wrong answer does not leave half a layout behind
$choice = @{}
for ($c = 0; $c -lt $cols; $c++) {
    for ($r = 0; $r -lt $rowsPerCol[$c]; $r++) {
        $index = [int](Read-Host ("Mod for column {0}, row {1}" -f ($c + 1), ($r + 1)))
        $choice["$r,$c"] = if ($index -gt 0 -and $index -le $mods.Count) { $mods[$index - 1] } else { $null }
    }
}

# Row 0 runs across the full width: the first pane splits the cmd pane downward, the rest split to the right
$cells = @{}
$cells["0,0"] = Split-Pane $cmdPane "down" $choice["0,0"]
for ($c = 1; $c -lt $cols; $c++) {
    $cells["0,$c"] = Split-Pane $cells["0,$($c - 1)"] "right" $choice["0,$c"]
}

# Each column then continues downward for its own number of rows
for ($c = 0; $c -lt $cols; $c++) {
    for ($r = 1; $r -lt $rowsPerCol[$c]; $r++) {
        $cells["$r,$c"] = Split-Pane $cells["$($r - 1),$c"] "down" $choice["$r,$c"]
    }
}

Write-Host ""
Write-Host ("Done: {0} columns, rows per column = {1}." -f $cols, ($rowsPerCol -join ", "))
