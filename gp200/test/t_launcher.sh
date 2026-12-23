# teste do abridor do Mac com open/osascript de mentira. uso, na raiz do projeto: sh gp200/test/t_launcher.sh pasta-nova [lt]
set -u; P="$1"; if [ "${2:-}" = lt ]; then N="Estudio LT"; F=Estudio-LT; E=estudio-lt; else N="Estudio GP-200"; F=Estudio-GP200; E=estudio-gp200; fi; mkdir -p "$P/app" "$P/home" "$P/bin"; python -c "import zipfile,sys;zipfile.ZipFile(sys.argv[2]).extractall(sys.argv[1])" "$P/app" "dist/$F-Mac.zip"
A="$P/app/$N.app/Contents"; sh -n "$A/MacOS/$E" && echo "sintaxe ok"
sed -e "s#/usr/bin/open#$P/bin/open#" -e "s#/usr/bin/osascript#$P/bin/osa#" -e "s#/usr/bin/xattr#true#" -e "s#\"/Applications\"#\"$P/Apps\"#" "$A/MacOS/$E" > "$A/MacOS/teste.sh"
printf '#!/bin/sh\nfor a in "$@"; do echo "  [$a]"; done\n' > "$P/bin/open"; printf '#!/bin/sh\necho "$2" >> "%s/osa.txt"\n' "$P" > "$P/bin/osa"; chmod +x "$P/bin/open" "$P/bin/osa"
echo "-- sem navegador"; HOME="$P/home" sh "$A/MacOS/teste.sh"; echo "saida $?"; cat "$P/osa.txt"
mkdir -p "$P/Apps/Brave Browser.app"; echo "-- brave"; HOME="$P/home" sh "$A/MacOS/teste.sh"; echo "saida $?"
mkdir -p "$P/Apps/Google Chrome.app"; echo "-- chrome tem prioridade"; HOME="$P/home" sh "$A/MacOS/teste.sh" | head -2
cmp "$P/home/Library/Application Support/$N/$F.html" dist/$F.html && echo "copia igual"
