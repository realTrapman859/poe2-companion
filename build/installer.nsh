; Default install folder: E:\StudioClaudeBlenderStuff\POE2 Companion\App when that folder exists
; (the developer's PC). Everyone else gets the normal default and can pick any folder.
!macro preInit
  IfFileExists "E:\StudioClaudeBlenderStuff\*.*" poe2_hasE poe2_noE
  poe2_hasE:
    WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "E:\StudioClaudeBlenderStuff\POE2 Companion\App"
    StrCpy $INSTDIR "E:\StudioClaudeBlenderStuff\POE2 Companion\App"
  poe2_noE:
!macroend
