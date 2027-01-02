# Starts the Windows build of an app, takes screenshots, and (for the editor) drives it by clicks.
# Usage: drive.ps1 -App editor|pantry|hello   (run in the app's folder)
# Click positions are screen pixels on the runner's 1024x768 screen, with the editor window fitted to 1000x700.
param([string]$App = "editor")
$ws = $env:GITHUB_WORKSPACE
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
Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
