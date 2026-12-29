# Firmware 2.7: a mesma conta, com menos trabalho

O processador da GP-200LT tem um tempo fixo para cada bloco de 64 amostras. Aqui o NAM, o CAB/IR e a parte fixa da cadeia fazem as mesmas contas, na mesma ordem, com menos instruções em volta.

| Instruções por bloco (emulador) | 2.5 | 2.7 |
|---|---|---|
| NAM, pior bloco | 339.500 | 196.295 |
| CAB ou IR de usuário | 88.620 | 27.320 |
| Cadeia vazia | 38.216 | 17.947 |

A saída é igual bit a bit à do 2.5 nos testes. Nada aqui foi medido numa pedaleira de verdade.

- `nam/`: `gera.py` escreve o assembly, `monta_asm.py` compila (rode de dentro da pasta) e `nam_leve.py` aplica.
- `cab/`: `src/` tem as fontes, `constroi.py` e `constroi_base.py <imagem 2.5>` compilam e `cab_leve.py` aplica.
- `monta.py`: aplica os dois sobre a imagem de `../lt-efeitos/monta.py`.

Compilar pede Python com `ziglang` 0.13 e `pyelftools`. Os scripts conferem os bytes originais antes de trocar.

## SnapTone (2.12)

`snap/` refaz o motor do SnapTone com as mesmas contas na mesma ordem. A saída é igual bit a bit em 6 capturas, 4 combinações de lugares e 364 casos sorteados (8.736 blocos).

| Instruções por bloco (emulador), cadeia inteira | 2.11 | 2.12 |
|---|---|---|
| LT, uma captura completa | 212.243 | 99.050 |
| LT, DST e AMP juntos | 406.386 | 180.000 |
| GP-200 comum, uma captura completa | 227.615 | 120.054 |
| GP-200 comum, DST e AMP juntos | 416.168 | 201.046 |

`constroi.py` compila e grava `snap_blob.json`; `snap_leve.py` aplica na LT; na comum quem aplica é `../gp200-leve/leve.py ... snap`. Nada aqui foi medido numa pedaleira de verdade.
