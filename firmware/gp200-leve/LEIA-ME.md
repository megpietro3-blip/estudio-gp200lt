# Firmware 2.8 da GP-200 comum: a mesma conta, com menos trabalho

Leva para a GP-200 comum o que a 2.7 fez na [GP-200LT](../lt-leve/LEIA-ME.md). O processador tem um tempo fixo para cada bloco de 64 amostras. Aqui o NAM, o CAB/IR e a parte fixa da cadeia fazem as mesmas contas, na mesma ordem, com menos instruções em volta.

| Instruções por bloco (emulador) | 2.4 | 2.8 |
|---|---|---|
| Cadeia vazia | 39.062 | 20.005 |
| Só um CAB | 81.127 | 47.245 |
| Só um NAM, pior bloco | 262.384 | 216.768 |
| NAM + CAB + reverb, pior bloco | 335.066 | 274.625 |

## O som

- **NAM e parte fixa:** saída igual bit a bit à do 2.4 nos testes, com os knobs parados ou girados.
- **CAB e IR:** o 2.4 usava o CAB do Custom 0.8.4. O 2.8 usa o de fábrica da Valeton com o miolo mais leve, igual bit a bit ao de fábrica nos testes. A diferença para o 2.4 fica por volta de 70 dB ou mais abaixo do som.
- Nada aqui foi medido numa pedaleira de verdade.

## Arquivos

- `src/base.S`: os laços da parte fixa. `constroi.py <imagem 2.4>` compila para `base_blob.json`.
- `leve.py <2.4.bin> <oficial-1.8.0.bin> <saida.bin>`: aplica tudo. O NAM vem de `../lt-leve/nam` e o CAB de `../lt-leve/cab`. O módulo de CAB de fábrica é lido do firmware oficial da pessoa e não está aqui.
- O bit 25 das capacidades (`HELLO`) avisa os programas que é a versão leve.

Os scripts conferem os bytes originais antes de trocar. Partindo do 2.4 (`7325c094…`, veja [`../gp200-fonte`](../gp200-fonte/LEIA-ME.md)), o resultado tem SHA-256 `70aade7d5a77745f663c74c04a7bda2e3fb863e30a1df59a04d28d55998d97c0`.

Licença: GPL-3.0, como o resto do firmware da GP-200 comum. Compilar pede Python com `ziglang` 0.13 e `pyelftools`.
