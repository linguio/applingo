Unicode true
!include "x64.nsh"
!include "LogicLib.nsh"
!include "MUI2.nsh"
!define UninstallKey "Software\Microsoft\Windows\CurrentVersion\Uninstall\AppLingo"
!define WebViewKey "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"

Name "AppLingo"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\AppLingo"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "..\..\assets\applingo-windows.ico"
!define MUI_UNICON "..\..\assets\applingo-windows.ico"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1033 "ProductName" "AppLingo"
VIAddVersionKey /LANG=1033 "FileDescription" "AppLingo Setup"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${VERSION}"

Var ExistingInstall
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipDirectoryForUpgrade
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\AppLingo.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动 AppLingo"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "AppLingo 需要 64 位 Windows。"
    Abort
  ${EndIf}
  SetShellVarContext current
  SetRegView 32
  ReadRegStr $ExistingInstall HKCU "${UninstallKey}" "InstallLocation"
  ${If} $ExistingInstall != ""
    StrCpy $INSTDIR $ExistingInstall
  ${EndIf}
FunctionEnd

Function SkipDirectoryForUpgrade
  ${If} $ExistingInstall != ""
    Abort
  ${EndIf}
FunctionEnd

Section "AppLingo" SecApp
  SectionIn RO
  IfFileExists "$INSTDIR\AppLingo.exe" 0 checkWebView
  ClearErrors
  FileOpen $0 "$INSTDIR\AppLingo.exe" a
  ${If} ${Errors}
    MessageBox MB_ICONSTOP "请从托盘退出 AppLingo 后再升级。" /SD IDOK
    Abort
  ${EndIf}
  FileClose $0
checkWebView:
  SetRegView 32
  ReadRegStr $0 HKLM "${WebViewKey}" "pv"
  ReadRegStr $1 HKCU "${WebViewKey}" "pv"
  ${If} $0 == "0.0.0.0"
    StrCpy $0 ""
  ${EndIf}
  ${If} $1 == "0.0.0.0"
    StrCpy $1 ""
  ${EndIf}
  ${If} $0 == ""
  ${AndIf} $1 == ""
    InitPluginsDir
    File /oname=$PLUGINSDIR\WebView2Setup.exe "${WEBVIEW}"
    ExecWait '"$PLUGINSDIR\WebView2Setup.exe" /silent /install' $2
    ${If} $2 != 0
      MessageBox MB_ICONSTOP "Microsoft Edge WebView2 安装失败。"
      Abort
    ${EndIf}
  ${EndIf}
  SetOutPath "$INSTDIR"
  File "..\..\bin\AppLingo.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$SMPROGRAMS\AppLingo.lnk" "$INSTDIR\AppLingo.exe"
  WriteRegStr HKCU "${UninstallKey}" "DisplayName" "AppLingo"
  WriteRegStr HKCU "${UninstallKey}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UninstallKey}" "DisplayIcon" "$INSTDIR\AppLingo.exe"
  WriteRegStr HKCU "${UninstallKey}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UninstallKey}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section /o "创建桌面快捷方式" SecDesktop
  CreateShortCut "$DESKTOP\AppLingo.lnk" "$INSTDIR\AppLingo.exe"
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecApp} "安装 AppLingo，并在开始菜单创建快捷方式。"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDesktop} "在桌面上添加 AppLingo 的启动入口。"
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Section "Uninstall"
  SetShellVarContext current
  ClearErrors
  Delete "$INSTDIR\AppLingo.exe"
  ${If} ${Errors}
    MessageBox MB_ICONSTOP "请从托盘退出 AppLingo 后再卸载。"
    Abort
  ${EndIf}
  Delete "$DESKTOP\AppLingo.lnk"
  Delete "$SMPROGRAMS\AppLingo.lnk"
  Delete "$INSTDIR\Uninstall.exe"
  SetRegView 32
  DeleteRegKey HKCU "${UninstallKey}"
  RMDir "$INSTDIR"
SectionEnd
