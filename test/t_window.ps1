# Abre o .exe com janela de verdade. MIDI bloqueado no perfil de teste: nenhuma porta real pode ser aberta.
$r=Split-Path $PSScriptRoot; $d="$r\test\tmp\win"; Remove-Item $d -Recurse -Force -ErrorAction Ignore; New-Item -ItemType Directory -Force "$d\janela\Default" | Out-Null
[IO.File]::WriteAllText("$d\janela\Default\Preferences",'{"profile":{"default_content_setting_values":{"midi_sysex":2,"midi":2}}}')
$p=Start-Process "$r\dist\EstudioLT.exe" -ArgumentList '--data',"`"$d`"",'--quiet' -PassThru; $w=$null
foreach($i in 1..40){ Start-Sleep -Milliseconds 300; $w=Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*tmp\win\janela*' -and $_.CommandLine -notlike '*--type=*' } | ForEach-Object { Get-Process -Id $_.ProcessId -ErrorAction Ignore } | Where-Object MainWindowHandle -ne 0 | Select-Object -First 1; if($w){ Start-Sleep 2; $w.Refresh(); break } }
"janela: '$($w.MainWindowTitle)'"; "exe rodando: $(-not $p.HasExited)"; $pr=[IO.File]::ReadAllText("$d\janela\Default\Preferences"); "MIDI bloqueado: $($pr -match '"midi_sysex":2')"
$w.CloseMainWindow() | Out-Null; $ok=$p.WaitForExit(20000); "fechou sozinho: $ok codigo $($p.ExitCode)"
