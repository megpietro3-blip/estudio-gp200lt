# Firmware 2.10: CTRL 5 a 8 nas chaves

A GP-200LT guarda 8 botões CTRL por preset, e o MIDI usa os 8. Mas a rotina que lê as chaves parava na função 22, e os CTRL 5 a 8 são as funções 23 a 26: a pedaleira aceitava a configuração e não fazia nada ao pisar. A GP-200 comum não tem esse defeito.

`ctrl58.py` acrescenta esse caminho à rotina, põe os nomes "CTRL 5" a "CTRL 8" na tabela da tela (os textos já existiam no firmware) e muda o número da versão. São 38 bytes. O som não é tocado.

Uso: `python ctrl58.py <imagem 2.7> <imagem 2.10>`. A imagem 2.7 sai de `../lt-leve/monta.py`. Precisa de `keystone-engine`. O teste é `test/t_ctrl.js`.
