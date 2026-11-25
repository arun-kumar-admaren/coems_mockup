# Puts a "Worklog Checker" shortcut on your desktop. Run: powershell -ExecutionPolicy Bypass -File scripts\make-shortcut.ps1
# Delete the shortcut any time; nothing else changes.
$here = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
$link = Join-Path $desktop 'Worklog Checker.lnk'
$shell = New-Object -ComObject WScript.Shell
$s = $shell.CreateShortcut($link)
$s.TargetPath = Join-Path $here 'Start Worklog Checker.bat'
$s.WorkingDirectory = $here
$s.WindowStyle = 7   # minimized: the black window stays in the taskbar while the app runs
$s.Description = 'Worklog Checker: starts the app and opens it in your browser'
$icon = Join-Path $here 'assets\worklog-checker.ico'
if (Test-Path $icon) { $s.IconLocation = $icon }
$s.Save()
Write-Output "Created $link"
