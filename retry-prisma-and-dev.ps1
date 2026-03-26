$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $false

function Sanitize-Text([string]$text) {
  if ($null -eq $text) { return "" }
  $text = [regex]::Replace($text, "postgresql://\S+", "postgresql://<REDACTED>")
  $text = [regex]::Replace($text, "db\.[a-z0-9]+\.supabase\.co", "<REDACTED_HOST>")
  return $text
}

function Print-FailureAndExit([string]$label, [string]$output) {
  $sanitized = Sanitize-Text $output
  Write-Output ("{0}: FAIL" -f $label)
  if ($sanitized) {
    $lines = $sanitized -split "`r?`n"
    $lines | Select-Object -Last 60 | ForEach-Object { Write-Output $_ }
  }
  exit 1
}

Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

$envFile = if (Test-Path ".env.local") { ".env.local" } elseif (Test-Path ".env") { ".env" } else { $null }
if (-not $envFile) { Write-Output "DATABASE_URL missing"; exit 1 }
$line = Get-Content $envFile | Where-Object { $_ -like "DATABASE_URL=*" } | Select-Object -First 1
if (-not $line) { Write-Output "DATABASE_URL missing"; exit 1 }
$val = $line.Substring($line.IndexOf("=") + 1).Trim().Trim('"')
if ([string]::IsNullOrWhiteSpace($val)) { Write-Output "DATABASE_URL empty"; exit 1 }
$env:DATABASE_URL = $val

$env:NODE_OPTIONS = "--dns-result-order=ipv4first"

$dbPullOutput = & cmd.exe /d /c "npx prisma db pull --print 2>&1" | Out-String
if ($LASTEXITCODE -ne 0) {
  Print-FailureAndExit "db pull" $dbPullOutput
}
Write-Output "db pull: PASS"

$migrateOutput = & cmd.exe /d /c "npx prisma migrate deploy 2>&1" | Tee-Object -FilePath prisma-migrate-deploy-debug.log | Out-String
if ($LASTEXITCODE -ne 0) {
  Print-FailureAndExit "migrate deploy" $migrateOutput
}
Write-Output "migrate deploy: PASS"

$generateOutput = & cmd.exe /d /c "npx prisma generate 2>&1" | Out-String
if ($LASTEXITCODE -ne 0) {
  Print-FailureAndExit "generate" $generateOutput
}
Write-Output "generate: PASS"

$devLog = Join-Path (Get-Location) "dev-server.log"
$errLog = Join-Path (Get-Location) "dev-server.err.log"
if (Test-Path $devLog) { Remove-Item $devLog -Force }
if (Test-Path $errLog) { Remove-Item $errLog -Force }

$proc = Start-Process -FilePath "pnpm.cmd" -ArgumentList "dev" -WorkingDirectory (Get-Location) -RedirectStandardOutput $devLog -RedirectStandardError $errLog -PassThru
Start-Sleep -Seconds 12

if ($proc.HasExited) {
  $devOutput = ""
  if (Test-Path $devLog) { $devOutput += (Get-Content $devLog -Raw) }
  if (Test-Path $errLog) { $devOutput += "`n" + (Get-Content $errLog -Raw) }
  Print-FailureAndExit "dev server started" $devOutput
}

$listen = netstat -ano | findstr ":3000"
if (-not $listen) {
  $devOutput = ""
  if (Test-Path $devLog) { $devOutput += (Get-Content $devLog -Raw) }
  if (Test-Path $errLog) { $devOutput += "`n" + (Get-Content $errLog -Raw) }
  Print-FailureAndExit "dev server started" $devOutput
}

Write-Output "dev server started: PASS"
Write-Output ("dev server pid: " + $proc.Id)
