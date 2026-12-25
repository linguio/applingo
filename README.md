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

## 0.1.x · 历史收口

AppLingo 首个 Windows 版本是本地应用语言资源提取工具：识别安装应用，选择 Chromium `.pak` 资源，对齐中英日词条，并导出 CSV / JSONL。当前构建版本为 `0.1.6`，0.1.x 阶段以 `v0.1.0` 作为历史里程碑标识（不代表重新发布 0.1.0 安装包）。

[文档中心](docs/README.md) · [产品总纲](docs/product/overview.md) · [技术架构](docs/architecture/overview.md) · [0.1.0 路线图](docs/roadmap/0.1.0.md) · [Agent 总纲](AGENTS.md)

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
