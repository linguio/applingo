$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '../..')
try {
    $arch = go env GOARCH
    if ($LASTEXITCODE) { throw 'Unable to determine the Go target architecture.' }
    $resource = "applingo_generated_windows_$arch.syso"
    if (Test-Path -LiteralPath $resource) { throw "Resource already exists: $resource" }

    $lock = Get-Item frontend/package-lock.json
    $installedLock = Get-Item frontend/node_modules/.package-lock.json -ErrorAction SilentlyContinue
    if (!$installedLock -or $installedLock.LastWriteTimeUtc -lt $lock.LastWriteTimeUtc) {
        npm --prefix frontend ci --no-audit --no-fund
        if ($LASTEXITCODE) { throw 'Frontend dependency installation failed.' }
    }
    npm --prefix frontend run build
    if ($LASTEXITCODE) { throw 'Frontend build failed.' }

    $version = (Get-Content -Raw VERSION).Trim()
    if ($version -notmatch '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$' -or
        ($version.Split('.') | Where-Object { [double]$_ -gt 65535 })) {
        throw "Invalid Windows release version: $version"
    }
    $info = Join-Path ([IO.Path]::GetTempPath()) ("applingo-" + [guid]::NewGuid() + ".json")
    try {
        @{
            fixed = @{ type = 'app'; file_version = "$version.0"; product_version = "$version.0" }
            info = @{ '0409' = @{ ProductName = 'AppLingo'; FileDescription = 'AppLingo'; FileVersion = $version; ProductVersion = $version } }
        } | ConvertTo-Json -Depth 4 | Set-Content -Encoding ascii $info
        go run github.com/wailsapp/wails/v3/cmd/wails3@v3.0.0 generate syso -arch $arch -icon assets/applingo-windows.ico -manifest build/windows/AppLingo.exe.manifest -info $info -out $resource
        if ($LASTEXITCODE) { throw 'Windows resource generation failed.' }
        go build -tags production -ldflags '-H=windowsgui' -o bin/AppLingo.exe .
        if ($LASTEXITCODE) { throw 'Windows build failed.' }
    } finally {
        if (Test-Path -LiteralPath $info) { Remove-Item -LiteralPath $info }
        if (Test-Path -LiteralPath $resource) { Remove-Item -LiteralPath $resource }
    }
} finally {
    Pop-Location
}
