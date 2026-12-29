# atualizacao no abridor do Mac, com curl/open/osascript/shasum de mentira. uso, na raiz: sh t_mac_up.sh pasta-nova lt|gp200
set -u; P="$1"; if [ "$2" = lt ]; then N="Estudio LT"; F=Estudio-LT; E=estudio-lt; K=lt-mac; else N="Estudio GP-200"; F=Estudio-GP200; E=estudio-gp200; K=gp200-mac; fi
mkdir -p "$P/app" "$P/home" "$P/bin" "$P/feed" "$P/Apps/Google Chrome.app"; python -c "import zipfile,sys;zipfile.ZipFile(sys.argv[2]).extractall(sys.argv[1])" "$P/app" "dist/$F-Mac.zip"; N="$(cd "$P/app" && ls -d *.app)"; N="${N%.app}"; A="$P/app/$N.app/Contents"; E="$(ls "$A/MacOS")"; F="$(cd "$A/Resources" && ls *.html)"; F="${F%.html}"; # em cada idioma os nomes mudam
 T="$A/MacOS/teste.sh"
sed -e "s#/usr/bin/open#$P/bin/open#" -e "s#/usr/bin/osascript#$P/bin/osa#" -e "s#/usr/bin/xattr#true#" -e "s#/usr/bin/shasum -a 256#sha256sum#" -e "s#/usr/bin/curl#$P/bin/curl#g" -e "s#\"/Applications\"#\"$P/Apps\"#" "$A/MacOS/$E" > "$T"
printf '#!/bin/sh\necho aberto\n' > "$P/bin/open"
printf '#!/bin/sh\necho "$*" >> "%s/osa.txt"\ncase "$*" in *"Agora n"*|*"Not now"*|*"Ahora no"*) [ -f "%s/sim" ] ;; *"Voltar para"*|*"Go back to"*|*"Volver a la"*) [ -f "%s/volta" ] ;; esac\n' "$P" "$P" "$P" > "$P/bin/osa"
cat > "$P/bin/curl" <<X
#!/bin/sh
o=; u=; while [ \$# -gt 0 ]; do case "\$1" in -o) o="\$2"; shift;; https://*) u="\$1";; --proto|--max-time|--max-filesize) shift;; esac; shift; done
f="$P/feed/\${u##*/}"; [ -f "\$f" ] || exit 22; if [ -n "\$o" ]; then cp "\$f" "\$o"; else cat "\$f"; fi
X
chmod +x "$P"/bin/*; ok=0; bad=0; t() { if [ "$2" = 0 ]; then ok=$((ok+1)); else bad=$((bad+1)); echo "FALHA $1"; fi; }
D="$P/home/Library/Application Support/$N"; go() { : > "$P/osa.txt"; HOME="$P/home" sh "$T" > "$P/sai.txt"; R=$?; }; igual() { cmp -s "$D/$F.html" "$1"; }; feed() { printf '%s\n' "$1" > "$P/feed/$K.txt"; }
O="dist/$F.html"; { cat "$O"; echo '<!--novo-->'; } > "$P/feed/novo.html"; H=$(sha256sum "$P/feed/novo.html" | cut -d ' ' -f 1); Z=0000000000000000000000000000000000000000000000000000000000000000
go; t "sem internet abre" $R; igual "$O"; t "usa a original" $?; [ ! -s "$P/osa.txt" ]; t "sem aviso" $?
feed "2.3 1 novo.html $H"; go; [ ! -s "$P/osa.txt" ]; t "mesma versao, sem aviso" $?
feed "2.2 1 novo.html $H"; go; [ ! -s "$P/osa.txt" ]; t "mais velha, sem aviso" $?
feed "9.9 2 novo.html $H"; go; grep -qE "pela página|from the project page|desde la página" "$P/osa.txt"; t "nivel mais novo: manda para a pagina" $?; [ ! -f "$D/versao/atual.txt" ]; t "e nao instala" $?
for x in '<html> 1 a b' "9.9 1 ../x.html $H" '9.9;ls 1 novo.html '$H '* * * *' ''; do feed "$x"; go; [ "$R" = 0 ] && [ ! -s "$P/osa.txt" ]; t "linha estranha: $x" $?; done
feed "2.100 1 novo.html $H"; go; grep -q "2.100" "$P/osa.txt"; t "2.100 e mais nova que 2.14: compara numeros, nao letras" $?; [ ! -f "$D/versao/atual.txt" ]; t "disse nao, nao instala" $?
: > "$P/sim"; feed "9.9 1 novo.html $Z"; go; [ ! -f "$D/versao/atual.txt" ] && [ ! -f "$D/versao/baixando" ]; t "soma errada recusada" $?
feed "9.9 1 sumiu.html $H"; go; [ ! -f "$D/versao/atual.txt" ]; t "arquivo que nao existe" $?
feed "9.9 1 novo.html $H"; go; [ -f "$D/versao/atual.txt" ]; t "instala" $?; go; igual "$P/feed/novo.html"; t "abre a nova" $?; [ ! -s "$P/osa.txt" ]; t "nao oferece de novo" $?
echo x >> "$D/versao/$F.html"; rm "$P/sim"; go; igual "$O"; t "arquivo estragado: volta para a original" $?
# volta quando a versao baixada nunca abriu direito
V="$D/versao"; L="$D/janela/Default/Local Storage/leveldb"; velho() { touch -d '3 minutes ago' "$V/tentando.txt"; }
inst() { rm -rf "$V"; : > "$P/sim"; feed "9.9 1 novo.html $H"; go; go; }
inst; igual "$P/feed/novo.html" && [ -f "$V/tentando.txt" ] && [ ! -s "$P/osa.txt" ]; t "primeira vez: abre e espera o sinal" $?
go; [ ! -s "$P/osa.txt" ]; t "aberta de novo logo em seguida: nao pergunta" $?
velho; : > "$P/volta"; go; grep -qE "Voltar para|Go back to|Volver a la" "$P/osa.txt" && igual "$O" && [ ! -f "$V/atual.txt" ]; t "sem sinal: pergunta e volta" $?
go; igual "$O" && [ ! -s "$P/osa.txt" ]; t "a versao ruim nao e oferecida de novo" $?
feed "9.10 1 novo.html $H"; go; [ -f "$V/atual.txt" ]; t "a seguinte e oferecida" $?
rm -f "$P/volta"; inst; velho; go; igual "$P/feed/novo.html" && [ -f "$V/abriu.txt" ]; t "respondeu que funciona: fica" $?; go; [ ! -s "$P/osa.txt" ]; t "e nao pergunta mais" $?
inst; mkdir -p "$L"; printf 'xx\001EstudioOK:9.9;\003' > "$L/000003.log"; velho; go; igual "$P/feed/novo.html" && [ -f "$V/abriu.txt" ] && [ ! -s "$P/osa.txt" ]; t "com o sinal da pagina: fica, sem perguntar" $?
echo "$2 passou $ok, falhou $bad"; [ $bad = 0 ]
