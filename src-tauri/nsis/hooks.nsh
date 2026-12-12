; Fivida Collage NSIS hooks.
; Close a running copy before upgrading/uninstalling so Windows does not lock
; tauri-app.exe. The installer is per-machine and elevated, so taskkill can
; terminate a process launched by another user/session as well.

!macro NSIS_HOOK_PREINSTALL
  nsExec::Exec 'taskkill /F /T /IM tauri-app.exe'
  nsExec::Exec 'taskkill /F /T /IM fivida-collage.exe'
  Sleep 800
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::Exec 'taskkill /F /T /IM tauri-app.exe'
  nsExec::Exec 'taskkill /F /T /IM fivida-collage.exe'
  Sleep 800
!macroend
