Unicode true
!include "x64.nsh"
!include "LogicLib.nsh"
!define UninstallKey "Software\Microsoft\Windows\CurrentVersion\Uninstall\AppLingo"
!define WebViewKey "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"

Name "AppLingo"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\AppLingo"
RequestExecutionLevel user
SetCompressor /SOLID lzma
Icon "..\..\assets\applingo-windows.ico"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1033 "ProductName" "AppLingo"
VIAddVersionKey /LANG=1033 "FileDescription" "AppLingo Setup"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${VERSION}"

Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "AppLingo requires 64-bit Windows."
    Abort
  ${EndIf}
  IfFileExists "$INSTDIR\AppLingo.exe" 0 done
  ClearErrors
  FileOpen $0 "$INSTDIR\AppLingo.exe" a
  ${If} ${Errors}
    MessageBox MB_ICONSTOP "Exit AppLingo from the system tray before upgrading."
    Abort
  ${EndIf}
  FileClose $0
done:
FunctionEnd

Section "AppLingo"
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
      MessageBox MB_ICONSTOP "Microsoft Edge WebView2 installation failed."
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

Section "Uninstall"
  ClearErrors
  Delete "$INSTDIR\AppLingo.exe"
  ${If} ${Errors}
    MessageBox MB_ICONSTOP "Exit AppLingo from the system tray before uninstalling."
    Abort
  ${EndIf}
  Delete "$SMPROGRAMS\AppLingo.lnk"
  Delete "$INSTDIR\Uninstall.exe"
  SetRegView 32
  DeleteRegKey HKCU "${UninstallKey}"
  RMDir "$INSTDIR"
SectionEnd
