# Creates your Google Play upload key, once.
#
#   powershell -ExecutionPolicy Bypass -File scripts\make-upload-key.ps1
#
# - The key goes OUTSIDE the project: %USERPROFILE%\dear-year-keys\dear-year-upload.jks
# - android\keystore.properties is written so Gradle can sign the release (it is gitignored).
# - Back up the .jks file and the password somewhere safe (a password manager).
#   Play App Signing keeps the real app-signing key, so a lost upload key can be reset
#   through Play support, but that takes days.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$keyDir = Join-Path $env:USERPROFILE 'dear-year-keys'
$keyFile = Join-Path $keyDir 'dear-year-upload.jks'
$props = Join-Path $root 'android\keystore.properties'

if (Test-Path $keyFile) {
  Write-Host "An upload key already exists at $keyFile. Not overwriting it." -ForegroundColor Yellow
  exit 1
}

# keytool: Android Studio's bundled JDK, then JAVA_HOME, then PATH
$keytool = @(
  'C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe',
  $(if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin\keytool.exe' })
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $keytool) { $keytool = (Get-Command keytool -ErrorAction Stop).Source }

function Read-Secret([string]$prompt) {
  $s = Read-Host -Prompt $prompt -AsSecureString
  [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
}

Write-Host 'Choose a password for the upload key (at least 8 characters). It is not shown as you type.'
$pw = Read-Secret 'Password'
if ($pw.Length -lt 8) { Write-Host 'Too short.' -ForegroundColor Red; exit 1 }
if ($pw -ne (Read-Secret 'Same password again')) { Write-Host 'The passwords do not match.' -ForegroundColor Red; exit 1 }
if ($pw -match '[\\\r\n]') { Write-Host 'Please avoid backslashes in the password.' -ForegroundColor Red; exit 1 }

$name = Read-Host -Prompt 'Your name or studio name, for the certificate (e.g. Prakhar)'
if (-not $name) { $name = 'Dear Year' }
$name = $name -replace '[,=+<>#;"\\]', ' '

New-Item -ItemType Directory -Force $keyDir | Out-Null
$env:DY_UPLOAD_PW = $pw
try {
  & $keytool -genkeypair -v -keystore $keyFile -storetype PKCS12 -alias upload `
    -keyalg RSA -keysize 4096 -validity 10000 `
    -storepass:env DY_UPLOAD_PW -keypass:env DY_UPLOAD_PW `
    -dname "CN=$name, O=Dear Year, C=IN"
  if ($LASTEXITCODE -ne 0) { throw 'keytool failed' }
} finally {
  Remove-Item Env:DY_UPLOAD_PW -ErrorAction SilentlyContinue
}

$storeFile = $keyFile -replace '\\', '/'
@"
# Upload key for Google Play. Never commit this file.
storeFile=$storeFile
storePassword=$pw
keyAlias=upload
keyPassword=$pw
"@ | Set-Content -Encoding ascii $props

Write-Host ''
Write-Host "Upload key created: $keyFile" -ForegroundColor Green
Write-Host "Signing config written: $props (gitignored)" -ForegroundColor Green
Write-Host 'Now back up the .jks file and the password. Then build the release with:'
Write-Host "  npm run bundle"
