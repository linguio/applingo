<p align="center">
  <img src="./assets/applingo-windows.svg" width="128" height="128" alt="AppLingo">
</p>

<p align="center"><strong>AppLingo</strong></p>

<p align="center">
  Learn the language of your apps.
</p>

<p align="center">
  从使用到认识，从认识到理解，从理解到无障碍使用。
</p>

### Desktop Architecture

<p align="center">
  <img src="./assets/applingo-client-architecture.svg" width="820" alt="AppLingo 客户端架构">
</p>

### Run Locally

On Windows, use Go 1.26+, Node.js 24 LTS, and Microsoft Edge WebView2 Runtime.
From the repository root, build the frontend and launch the desktop window:

```powershell
npm --prefix frontend ci
npm --prefix frontend run build
go run .
```

To build the Windows GUI executable with the embedded AppLingo icon:

```powershell
& ./build/windows/build.ps1
```

Open `bin/AppLingo.exe`. Launching it again restores the existing window.

### Windows Releases

To build the same installer locally, run `./build/windows/package.ps1`. The installer and its checksum are written to `bin/release/`.

Update `VERSION` on `main` to build an unsigned Windows x64 installer and SHA-256 checksum. GitHub Actions prepares a draft release. Test the installer before publishing the draft.
