# Gera dist\EstudioLT.exe (GP-200LT) e dist\EstudioGP200.exe (GP-200 comum). Usa so o compilador que ja vem no Windows (.NET Framework 4).
param([string]$Saida='dist')
$ErrorActionPreference='Stop'; $r=$PSScriptRoot; $csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"; New-Item -ItemType Directory -Force "$r\$Saida" | Out-Null
$base=@('index.html','app.css','engine\htmlui.js','engine\avisos.js','engine\cores.js','app.js','guard.js','core.js','catalog.json','drums.json','engine\gp200usb.js','engine\painel.js','engine\looper.js','engine\banda.js','engine\estudio.js','engine\cenas.js','engine\ordem.js','engine\nam_engine.js','engine\dsp_fit.js','engine\nam_a2lite.js','engine\importers.js','engine\desenhos.js','engine\motor3d.js','engine\equip3d.js','engine\palco.js','engine\atualiza.js','engine\motores.js','engine\provedores.js','engine\timbre.js','engine\volume.js','engine\copia.js','engine\efeito.js','engine\instala.js','engine\vfx.js','engine\iatela.js','engine\efeitotela.js','engine\escuta.js','engine\somtela.js','engine\pacote.js','engine\portao.js','engine\circuito.js','engine\esquema.js','engine\esquematela.js','engine\show.js','engine\abertura.js','engine\voltar.js')
function New-App($exe,$src,$files,$def){
  $a=@('/nologo','/target:winexe','/optimize+','/codepage:65001',"/out:$r\$Saida\$exe","/win32icon:$r\host\icon.ico",'/r:System.Windows.Forms.dll','/r:System.IO.Compression.dll','/r:System.Drawing.dll',"/resource:$r\host\icon.png,icon.png"); if($def){ $a+="/define:$def" }
  foreach($x in $files){ $file=Join-Path "$r/common" $x; if(!(Test-Path -LiteralPath $file)){ $file=Join-Path "$r/$src" $x }; $a+="/resource:$file,$(Split-Path $x -Leaf)" }
  & $csc $a "$r\host\Program.cs" "$r\host\Vst.cs" "$r\host\Som.cs"; if($LASTEXITCODE){ throw "csc falhou: $exe" }
}
New-App 'EstudioLT.exe' 'src' ($base+@('engine\helix.js','engine\criar.js','engine\criartela.js','template.txt','engine\kmodel.js','engine\record.js','engine\calworker.js','engine\montafw.js','firmware.json')) ''
New-App 'EstudioGP200.exe' 'gp200\src' ($base+@('engine\criar.js','engine\kmodel.js','engine\calworker.js','engine\nam_cal.js','engine\montafw.js','firmware.json')) 'GP200'
Get-ChildItem "$r\$Saida\*.exe" | Select-Object Name,Length
