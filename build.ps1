# Gera dist\EstudioLT.exe. Usa so o compilador que ja vem no Windows (.NET Framework 4).
$ErrorActionPreference='Stop'; $r=$PSScriptRoot; $csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$f=@('index.html','app.css','app.js','guard.js','core.js','catalog.json','drums.json','template.txt','engine\gp200usb.js','engine\nam_engine.js','engine\dsp_fit.js','engine\nam_a2lite.js','engine\importers.js','engine\kmodel.js','engine\record.js','engine\calworker.js')
$a=@('/nologo','/target:winexe','/optimize+','/codepage:65001',"/out:$r\dist\EstudioLT.exe","/win32icon:$r\host\icon.ico",'/r:System.Windows.Forms.dll','/r:System.Drawing.dll',"/resource:$r\host\icon.png,icon.png")
foreach($x in $f){ $a+="/resource:$r\src\$x,$(Split-Path $x -Leaf)" }
& $csc $a "$r\host\Program.cs"; if($LASTEXITCODE){ throw "csc falhou" }
Get-Item "$r\dist\EstudioLT.exe" | Select-Object Length
