#!/bin/sh
# Abre o @ASCII@ numa janela propria do navegador. Nao instala nada e nao usa a internet.
RES="$(cd "$(dirname "$0")/../Resources" && pwd)"
DEST="$HOME/Library/Application Support/@ASCII@"
PAGE="$DEST/@FILE@"
say() { /usr/bin/osascript -e "display dialog \"$1\" with title \"@NAME@\" buttons {\"OK\"} default button 1 with icon caution" >/dev/null 2>&1; }
# copia para um lugar fixo: o macOS pode abrir programas baixados de uma pasta temporaria
if ! mkdir -p "$DEST" || ! cp -f "$RES/@FILE@" "$PAGE"; then say "Não consegui preparar o programa na sua pasta Biblioteca."; exit 1; fi
/usr/bin/xattr -d com.apple.quarantine "$PAGE" >/dev/null 2>&1
URL="file://$(printf '%s' "$PAGE" | sed -e 's/%/%25/g' -e 's/ /%20/g' -e 's/#/%23/g' -e 's/?/%3F/g')"
for NAME in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium"; do
  for DIR in "/Applications" "$HOME/Applications"; do
    if [ -d "$DIR/$NAME.app" ]; then
      /usr/bin/open -na "$DIR/$NAME.app" --args "--app=$URL" "--user-data-dir=$DEST/janela" "--window-size=1750,980" --no-first-run --no-default-browser-check --disable-sync --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows && exit 0
    fi
  done
done
say "Este programa precisa do Google Chrome, do Microsoft Edge ou do Brave na pasta Aplicativos. O Safari não conversa com a pedaleira. Instale um deles e abra de novo."
exit 1
