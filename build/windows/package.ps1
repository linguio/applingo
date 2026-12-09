$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$version = [IO.File]::ReadAllText((Join-Path $repo 'VERSION')).Trim()
$tools = (New-Item -ItemType Directory -Force (Join-Path $repo 'bin/tools')).FullName
$nsisVersion = '3.13'
$nsis = Join-Path $tools "nsis-$nsisVersion/makensis.exe"
$programFiles = @(${env:ProgramFiles(x86)}, $env:ProgramFiles)
foreach ($folder in $programFiles) {
    if (!$folder) { continue }
    $installed = Join-Path $folder 'NSIS/makensis.exe'
    if ((Test-Path -LiteralPath $installed) -and ((& $installed /VERSION) -match '^v3\.13(?:\s|$)')) {
        $nsis = $installed
        break
    }
}
if (!(Test-Path -LiteralPath $nsis)) {
    $zip = Join-Path $tools "nsis-$nsisVersion.zip"
    try {
        Invoke-WebRequest "https://downloads.sourceforge.net/project/nsis/NSIS%203/$nsisVersion/nsis-$nsisVersion.zip" -UseBasicParsing -OutFile $zip
    } catch {
        throw "Could not download NSIS $nsisVersion. Install that version or extract its official ZIP into $tools. $($_.Exception.Message)"
    }
    Expand-Archive -LiteralPath $zip -DestinationPath $tools -Force
}
if (!(Test-Path -LiteralPath $nsis)) { throw "NSIS compiler missing: $nsis" }

$arch = go env GOARCH
if ($LASTEXITCODE -ne 0 -or $arch -ne 'amd64') { throw 'AppLingo setup requires a Windows x64 Go target.' }
& (Join-Path $PSScriptRoot 'build.ps1')

$bootstrapper = Join-Path $tools 'WebView2Setup.exe'
Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -UseBasicParsing -OutFile $bootstrapper
$out = (New-Item -ItemType Directory -Force (Join-Path $repo 'bin/release')).FullName
$name = "AppLingo-$version-windows-x64-setup.exe"
$installer = Join-Path $out $name
Push-Location $PSScriptRoot
try {
    & $nsis "/DVERSION=$version" "/DOUTPUT=$installer" "/DWEBVIEW=$bootstrapper" installer.nsi
    if ($LASTEXITCODE) { throw 'NSIS packaging failed.' }
} finally {
    Pop-Location
}
if ((Get-Item -LiteralPath $installer).VersionInfo.FileVersion -ne $version) { throw 'Installer version mismatch.' }
$sha256 = [Security.Cryptography.SHA256]::Create()
$stream = [IO.File]::OpenRead($installer)
try {
    $hash = [BitConverter]::ToString($sha256.ComputeHash($stream)).Replace('-', '').ToLowerInvariant()
} finally {
    $stream.Dispose()
    $sha256.Dispose()
}
"$hash  $name" | Set-Content -Encoding ascii "$installer.sha256"
Write-Output $installer
