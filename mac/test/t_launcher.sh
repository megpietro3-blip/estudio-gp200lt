# teste do abridor do Mac com open/osascript de mentira. uso: sh t_launcher.sh pasta-nova
set -u; P="$1"; mkdir -p "$P/app" "$P/home" "$P/bin"; python -c "import zipfile,sys;zipfile.ZipFile('dist/Estudio-GP200-Mac.zip').extractall(sys.argv[1])" "$P/app"
A="$P/app/Estudio GP-200.app/Contents"; sh -n "$A/MacOS/estudio-gp200" && echo "sintaxe ok"
sed -e "s#/usr/bin/open#$P/bin/open#" -e "s#/usr/bin/osascript#$P/bin/osa#" -e "s#/usr/bin/xattr#true#" -e "s#\"/Applications\"#\"$P/Apps\"#" "$A/MacOS/estudio-gp200" > "$A/MacOS/teste.sh"
printf '#!/bin/sh\nfor a in "$@"; do echo "  [$a]"; done\n' > "$P/bin/open"; printf '#!/bin/sh\necho "$2" >> "%s/osa.txt"\n' "$P" > "$P/bin/osa"; chmod +x "$P/bin/open" "$P/bin/osa"
echo "-- sem navegador"; HOME="$P/home" sh "$A/MacOS/teste.sh"; echo "saida $?"; cat "$P/osa.txt"
mkdir -p "$P/Apps/Brave Browser.app"; echo "-- brave"; HOME="$P/home" sh "$A/MacOS/teste.sh"; echo "saida $?"
mkdir -p "$P/Apps/Google Chrome.app"; echo "-- chrome tem prioridade"; HOME="$P/home" sh "$A/MacOS/teste.sh" | head -2
cmp "$P/home/Library/Application Support/Estudio GP-200/Estudio-GP200.html" dist/Estudio-GP200.html && echo "copia igual"
