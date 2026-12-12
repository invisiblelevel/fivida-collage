; Fivida Collage NSIS hooks.
; Close a running copy before upgrading/uninstalling so Windows does not lock
; tauri-app.exe. The installer is per-machine and elevated, so taskkill can
; terminate a process launched by another user/session as well.

!macro NSIS_HOOK_PREINSTALL
  nsExec::Exec 'taskkill /F /T /IM tauri-app.exe'
  nsExec::Exec 'taskkill /F /T /IM fivida-collage.exe'
  Sleep 800
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ; Recreate shortcuts with the new icon and target. This also fixes the
  ; stale 1.x icon when NSIS takes the update path and skips shortcut creation.
  Delete "$DESKTOP\${PRODUCTNAME}.lnk"
  CreateShortcut "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe" "" "$INSTDIR\${MAINBINARYNAME}.exe" 0 SW_SHOWNORMAL "" "Fivida Collage"
  !insertmacro SetLnkAppUserModelId "$DESKTOP\${PRODUCTNAME}.lnk"

  Delete "$SMPROGRAMS\${PRODUCTNAME}.lnk"
  CreateShortcut "$SMPROGRAMS\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe" "" "$INSTDIR\${MAINBINARYNAME}.exe" 0 SW_SHOWNORMAL "" "Fivida Collage"
  !insertmacro SetLnkAppUserModelId "$SMPROGRAMS\${PRODUCTNAME}.lnk"
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::Exec 'taskkill /F /T /IM tauri-app.exe'
  nsExec::Exec 'taskkill /F /T /IM fivida-collage.exe'
  Sleep 800
!macroend
