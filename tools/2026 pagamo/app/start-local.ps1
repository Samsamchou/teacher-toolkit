# 本機試玩：開模擬器＋後端＋網站，建立 501 班測試資料，再打開瀏覽器。不連真的 Firebase，不花錢。
# 用法：在檔案總管雙擊 start-local.cmd，或在 PowerShell 執行：
#   powershell -ExecutionPolicy Bypass -File start-local.ps1 [-NoBrowser] [-Here]
param([switch]$NoBrowser, [switch]$Here)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

function Stop-WithMessage($text) { Write-Host ""; Write-Host $text -ForegroundColor Yellow; exit 1 }
function Test-Tool($name, $hint) { if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { Stop-WithMessage "找不到 $name。$hint" } }

Test-Tool "node" "請先安裝 Node.js 22 以上：https://nodejs.org"
Test-Tool "java" "資料庫模擬器需要 Java 21 以上：https://adoptium.net"
Test-Tool "firebase" "請先執行：npm install -g firebase-tools"

# 專案放在 Google 雲端硬碟時，不在那裡裝套件（幾萬個小檔會一直同步）：複製到 C 槽再執行
$ready = (Test-Path -LiteralPath "$root\functions\node_modules") -and (Test-Path -LiteralPath "$root\site\node_modules")
$work = $root
if (-not $ready -and -not $Here) {
  $work = if ($env:ERSHUI_LAND_HOME) { $env:ERSHUI_LAND_HOME } else { Join-Path $env:LOCALAPPDATA "ershui-land-local" }
  Write-Host "把程式複製到 $work（之後每次開啟都會更新）…"
  robocopy $root $work /MIR /XD node_modules dist .git .firebase /XF "*-debug.log" /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { Stop-WithMessage "複製沒有成功（代碼 $LASTEXITCODE）。" }
}
foreach ($d in "functions", "site") {
  $lock = "$work\$d\package-lock.json"; $stamp = "$work\$d\node_modules\.land-lock"
  $hash = (Get-FileHash -LiteralPath $lock).Hash
  $have = Test-Path -LiteralPath "$work\$d\node_modules"
  $same = (Test-Path -LiteralPath $stamp) -and ((Get-Content -LiteralPath $stamp -Raw).Trim() -eq $hash)
  if ($have -and ($same -or $work -eq $root)) { continue }
  Write-Host "第一次使用，正在安裝 $d 的套件（1 到 3 分鐘）…"
  Push-Location -LiteralPath "$work\$d"
  try { cmd /c "npm ci --prefer-offline --no-audit --no-fund --loglevel=error" } finally { Pop-Location }
  if ($LASTEXITCODE -ne 0) { Stop-WithMessage "$d 的套件沒有裝好，請檢查網路再試一次。" }
  Set-Content -LiteralPath $stamp -Value $hash -Encoding ascii
}

$opt = @("tests/local/stack.mjs", "--seed")
if (-not $NoBrowser) { $opt += "--open" }
Push-Location -LiteralPath $work
try { node $opt; $code = $LASTEXITCODE } finally { Pop-Location }
exit $code
