Unicode true
!include "x64.nsh"
!include "LogicLib.nsh"
!include "MUI2.nsh"
!include "nsDialogs.nsh"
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
Var DirectoryInput
Var DesktopOption
Var CreateDesktop
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
Page custom ShowInstallOptions SaveInstallOptions
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\AppLingo.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动 AppLingo"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "AppLingo 需要 64 位 Windows。"
    Abort
  ${EndIf}
  SetShellVarContext current
  StrCpy $CreateDesktop 0
  IfFileExists "$DESKTOP\AppLingo.lnk" 0 +2
  StrCpy $CreateDesktop 1
  SetRegView 32
  ReadRegStr $ExistingInstall HKCU "${UninstallKey}" "InstallLocation"
  ${If} $ExistingInstall != ""
    StrCpy $INSTDIR $ExistingInstall
  ${EndIf}
FunctionEnd

Function ShowInstallOptions
  !insertmacro MUI_HEADER_TEXT "安装位置与选项" "确认 AppLingo 的安装目录和快捷方式。"
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  ${If} $ExistingInstall == ""
    ${NSD_CreateLabel} 0 0 100% 12u "安装目录"
  ${Else}
    ${NSD_CreateLabel} 0 0 100% 12u "升级将沿用以下安装目录"
  ${EndIf}
  Pop $0
  ${NSD_CreateText} 0 16u 75% 13u "$INSTDIR"
  Pop $DirectoryInput
  ${If} $ExistingInstall == ""
    ${NSD_CreateButton} 77% 15u 23% 15u "浏览…"
    Pop $0
    ${NSD_OnClick} $0 BrowseInstallDirectory
  ${Else}
    EnableWindow $DirectoryInput 0
  ${EndIf}
  ${NSD_CreateCheckbox} 0 42u 100% 12u "创建桌面快捷方式"
  Pop $DesktopOption
  ${NSD_SetState} $DesktopOption $CreateDesktop
  nsDialogs::Show
FunctionEnd

Function BrowseInstallDirectory
  Pop $0
  ${NSD_GetText} $DirectoryInput $1
  nsDialogs::SelectFolderDialog "选择 AppLingo 安装目录" "$1"
  Pop $0
  ${If} $0 != error
    ${NSD_SetText} $DirectoryInput $0
  ${EndIf}
FunctionEnd

Function SaveInstallOptions
  ${NSD_GetState} $DesktopOption $CreateDesktop
  ${If} $ExistingInstall == ""
    ${NSD_GetText} $DirectoryInput $0
    StrCpy $1 $0 2 1
    ${If} $1 != ":\"
      MessageBox MB_ICONSTOP "请选择有效的本地安装目录。"
      Abort
    ${EndIf}
    StrCpy $INSTDIR $0
  ${EndIf}
FunctionEnd

Section "AppLingo"
  IfFileExists "$INSTDIR\AppLingo.exe" 0 checkWebView
  StrCpy $3 0
tryReplace:
  ClearErrors
  FileOpen $0 "$INSTDIR\AppLingo.exe" a
  ${IfNot} ${Errors}
    FileClose $0
    Goto checkWebView
  ${EndIf}
  ${If} $3 == 0
    System::Call 'kernel32::OpenEventW(i 2, i 0, w "Local\AppLingo.UpgradeExit") p.r0'
    ${If} $0 != 0
      System::Call 'kernel32::SetEvent(p r0)'
      System::Call 'kernel32::CloseHandle(p r0)'
      StrCpy $3 40
    ${EndIf}
  ${EndIf}
  ${If} $3 > 0
    IntOp $3 $3 - 1
    ${If} $3 > 0
      Sleep 250
      Goto tryReplace
    ${EndIf}
  ${EndIf}
  MessageBox MB_ICONSTOP "请从托盘退出 AppLingo 后再升级。如果正在扫描，请先完成或取消扫描。" /SD IDOK
  SetErrorLevel 1
  Quit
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
    ClearErrors
    ExecWait '"$PLUGINSDIR\WebView2Setup.exe" /silent /install' $2
    ${If} ${Errors}
    ${OrIf} $2 != 0
      MessageBox MB_ICONSTOP "Microsoft Edge WebView2 安装失败。" /SD IDOK
      SetErrorLevel 1
      Quit
    ${EndIf}
  ${EndIf}
  SetOutPath "$INSTDIR"
  File "..\..\bin\AppLingo.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$SMPROGRAMS\AppLingo.lnk" "$INSTDIR\AppLingo.exe"
  ${If} $CreateDesktop == 1
    CreateShortCut "$DESKTOP\AppLingo.lnk" "$INSTDIR\AppLingo.exe"
  ${EndIf}
  WriteRegStr HKCU "${UninstallKey}" "DisplayName" "AppLingo"
  WriteRegStr HKCU "${UninstallKey}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UninstallKey}" "DisplayIcon" "$INSTDIR\AppLingo.exe"
  WriteRegStr HKCU "${UninstallKey}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UninstallKey}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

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
