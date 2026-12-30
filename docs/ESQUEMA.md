# Pedal pela foto do esquemático

Função dos dois programas (GP-200LT e GP-200). No LT fica em **Criar/Importar → Foto do esquemático**; nos dois, em **Efeitos → Pedais novos → Pela foto do esquemático**.

## O caminho

1. **Foto ou PDF** de um esquema de pedal analógico que a pessoa tem. A imagem é ajustada no próprio programa (girar, endireitar, contraste, recortar e ampliar a parte do circuito). O PDF vai inteiro.
2. **Leitura**: só pela chave Google da própria pessoa (`iaChave`), direto do programa para o Google. Nada passa pelo servidor do programa. Sem chave, a lista de peças é digitada.
3. **Conferência obrigatória**: a lista vira uma netlist editável (peças, valores normalizados como 4k7 e 2u2, nós, alimentação, terra, meia alimentação, entrada, saída, potenciômetros com função, valor e curva). Cada peça mostra a certeza da leitura. Peça com valor que falta, pino sem destino, falta de entrada ou saída, ou caminho partido entre a entrada e a saída **bloqueiam**; certeza abaixo de 80% fica marcada até a pessoa conferir.
4. **Geração**: a netlist conferida é simulada (`src/engine/circuito.js`: ponto de repouso e resposta de frequência, só com soma, subtração, multiplicação e divisão, para dar o mesmo resultado no Windows e no Mac) e o motor de pedais (`efeitos/pedal`, o mesmo dos pedais prontos) é ajustado aos valores do esquema (`src/engine/esquema.js`). Cada pedal sai com um relatório do que é fiel, aproximado e simplificado, com números.
5. **Ouvir**: A/B com o mesmo som seco, no mesmo volume.
6. **Gravar**: antes, a tela mostra a pedaleira exata, o bloco, a escolha do lugar, a cópia e como desfazer. O projeto e o efeito são guardados neste computador. Depois vem o portão de qualidade (`portao.js`), que mede o efeito e só então grava.

O projeto (foto, leitura, netlist conferida, relatório e receita) fica na biblioteca deste computador e pode ser exportado como `.pedal.json`; o mesmo arquivo abre igual no Windows e no Mac.

## Famílias comprovadas

| Família | Exemplo de teste | O que entra no motor |
|---|---|---|
| Overdrive de op-amp, diodos no retorno | `test/esquemas/od_diodos.json` | corte de graves e ganho do estágio, limite de agudos do capacitor do retorno, curva dos diodos, som limpo somado, tom e volume |
| Distorção de op-amp, diodos para o terra | `test/esquemas/dist_diodos.json` | ganho com as duas pernas RC, banda do op-amp pela compensação, corte nos trilhos, diodos para o terra, filtro de um polo, volume |
| Fuzz de op-amps | `test/esquemas/fuzz_opamp.json` | primeiro corte nos trilhos, segundo corte nos diodos do retorno, tom que cava os médios, volume |
| Drive de dois NPN | `test/esquemas/drive_2npn.json` | ponto de repouso, corte assimétrico (transistor cortado e saturado), ganho e graves que mudam com o Drive, volume |

Qualquer outro circuito: o programa diz que não foi comprovado, mostra o que não reconheceu e oferece uma aproximação (só filtros e volume) ou cancelar.

Limites conhecidos, também escritos no relatório de cada pedal: o knob do motor anda em linha reta (dB ou Hz), então a curva do potenciômetro fica aproximada; o limite de slew rate não é copiado à parte; o corte fica fora do laço do op-amp; a fonte de entrada é ideal.

## Porta aberta (sem prazo e sem promessa)

Só depois que os quatro tipos acima estiverem aprovados com pedais de verdade, e um tipo por vez, com o mesmo critério de prova:

- **Delay com PT2399**: emular o chip como algoritmo (linha de atraso com a banda e o ruído do chip, filtros e retorno em volta), não componente por componente.
- **Modulação**: modelo com LFO (forma de onda, fase, retorno, linha de atraso ou fase variável). Um WAV estático não guarda movimento; serve só para a forma do LFO ou para comparar.
- **Amplificador e caixa, compressor, equalizador, wah, reverb**: cada um com o seu modelo e as suas medidas, depois do MVP.
