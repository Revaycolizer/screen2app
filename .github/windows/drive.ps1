# Starts the Windows build of an app, takes screenshots, and (for the editor) drives it by clicks.
# Usage: drive.ps1 -App editor|preview|pantry|hello   (run in the app's folder)
# Click positions are screen pixels on the runner's 1024x768 screen, with the editor window fitted to 1000x700.
# "preview" seeds the Pantry design into Documents\screen2app, opens it in the editor, runs Preview and films a press.
param([string]$App = "editor")
$ws = $env:GITHUB_WORKSPACE
if ($App -eq "preview") {
  Add-Type -Path "$PSScriptRoot\Mouse.cs"
  # a CI machine has animations switched off, which apps read as prefers-reduced-motion: reduce; turn them on like a desktop has them
  "animations before: $([Mouse]::Animations())" | Add-Content "$ws\windows-anim.txt"
  if ($env:ANIMATIONS -ne "keep") { [Mouse]::AnimationsOn() }
  "animations now: $([Mouse]::Animations())" | Add-Content "$ws\windows-anim.txt"
  $dir = "$env:USERPROFILE\Documents\screen2app"
  New-Item -ItemType Directory -Force $dir | Out-Null
  Copy-Item "$ws\examples\pantry\design.json" "$dir\pantry.json"
  [IO.File]::WriteAllText("$dir\.last", "pantry.json")
}
$p = Start-Process -FilePath ".\.one\native\windows\one-windows-host.exe" -PassThru `
  -RedirectStandardOutput "$ws\windows-out.log" -RedirectStandardError "$ws\windows-err.log"
Start-Sleep -Seconds 40
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$b = [System.Windows.Forms.SystemInformation]::VirtualScreen

function Shot($name) {
  $x = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  [System.Drawing.Graphics]::FromImage($x).CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $x.Save("$ws\$name.png")
}
function Click($x, $y) { [Mouse]::ClickAt($x, $y); Start-Sleep -Seconds 2 }
# N screenshots as fast as the machine takes them, kept in memory and saved afterwards: a transition shows as partial frames
function Burst($name, $n) {
  $all = @(); $t = [Diagnostics.Stopwatch]::StartNew(); $stamps = @()
  for ($i = 0; $i -lt $n; $i++) {
    $x = New-Object System.Drawing.Bitmap $b.Width, $b.Height
    [System.Drawing.Graphics]::FromImage($x).CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
    $all += $x; $stamps += $t.ElapsedMilliseconds
  }
  for ($i = 0; $i -lt $n; $i++) { $all[$i].Save("$ws\$name-{0:D2}.png" -f $i) }
  "$name frame times (ms): $($stamps -join ' ')" | Add-Content "$ws\windows-burst.txt"
}

Shot "windows-screen"
"running: $(-not $p.HasExited)" | Tee-Object "$ws\windows-status.txt"

if ($App -eq "editor") {
  Add-Type -Path "$PSScriptRoot\Mouse.cs"
  [System.Windows.Forms.SendKeys]::SendWait("^s")
  Start-Sleep -Seconds 8
  Shot "windows-screen-after-save"
  [Mouse]::Fit("screen2app editor", 1000, 700)
  Start-Sleep -Seconds 4
  Shot "windows-fitted"

  $n = 0
  foreach ($kind in @("search bar", "time picker")) {
    Click 392 622                      # Insert
    $n++
    Shot "windows-picker-$n"
    [System.Windows.Forms.SendKeys]::SendWait($kind)
    Start-Sleep -Seconds 1
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Seconds 3
    Shot "windows-part-$n"
  }
  Click 166 53                         # the project name: the Designs dialog
  Shot "windows-designs"
  Click 668 398                        # Close
  Click 937 53                         # Export
  Shot "windows-export-dialog"
  Click 665 452                        # Export, in the dialog
  Start-Sleep -Seconds 20
  Shot "windows-export-done"
  Get-ChildItem "$env:USERPROFILE\Documents\screen2app" -ErrorAction SilentlyContinue | Out-File "$ws\windows-files.txt"
}
if ($App -eq "preview") {
  [Mouse]::Fit("screen2app editor", 1000, 700)
  Start-Sleep -Seconds 4
  Shot "preview-0-design"
  Click 33 183                         # the command bar, in the rail
  [System.Windows.Forms.SendKeys]::SendWait("preview")
  Start-Sleep -Seconds 1
  [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
  Start-Sleep -Seconds 3
  Shot "preview-1-open"
  $px = [int]($env:PRESS_X); $py = [int]($env:PRESS_Y)
  if ($px -gt 0) {
    [Mouse]::ClickAt($px, $py)
    Burst "preview-2-press" 24
    Start-Sleep -Seconds 2
    Shot "preview-3-after"
    [Mouse]::ClickAt(937, 53)          # Export: the editor's own dialog animation
    Burst "preview-4-export" 16
  }
}
Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
