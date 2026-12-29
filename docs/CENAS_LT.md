# GP-200LT: mensagens das cenas (0x1003, versão 2)

Estado: testado em emulador, nunca numa pedaleira. O nosso firmware responde desde a versão 2.2 e aceita 8 cenas (A–H) desde a 2.11. O da 2.1 devolve a resposta de 20 bytes da versão 1 (byte 0 = 1).

As cenas em si são do ANLX v0.4.7: uma Base e quatro cenas (A–D). O nosso firmware só acrescenta o acesso por USB e corrige um defeito: ao chamar uma cena, o ANLX lia o liga/desliga atual um byte acima do certo e o VOL que segue o pedal voltava desligado.

Pedido, 4 bytes: `[2, op, arg, 0]`.

| Comando | op | arg | Efeito |
|---|---|---|---|
| ler (0x11) | 0 | 0 | estado |
| ler | 5 | 0..3 | estado e os 664 bytes da cena |
| ler | 5 | 4 | idem, da Base gravada |
| ler | 5 | 6..9 | idem, das cenas E–H (2.11) |
| ler | 5 | 5 | idem, começo do banco: em +8, 11 máscaras u16 dos parâmetros |
| gravar (0x12) | 1 | 0 | modo de cenas nas chaves (cria o banco) |
| gravar | 2 | 0..3 (2.11: 0..7) | abre a cena |
| gravar | 3 | 0..3 (2.11: 0..7) | guarda na cena o que está tocando |
| gravar | 4 | 0 | volta para a Base |

Resposta, 12 bytes (mais 664 no op 5): `[2, op, resultado, página das chaves, há banco, modo, presença (0, 15 ou, com 8 cenas, 255), ativa (255 = Base), pendente, na fila, Base válida, quantas cenas aceita (8 na 2.11; 0 nas anteriores = 4)]`. Resultado: 0 aceito, 1 recusado, 2 fila cheia (repita). Os comandos são executados depois: leia o estado até "pendente" e "na fila" serem 0.

Uma cena tem 664 bytes: 11 blocos de 15 palavras de 32 bits (parâmetros) e, em +660, a máscara de blocos ligados.

Regras:

- Gravar é o STORE comum (0x2003), sempre a partir da Base e com a Base igual à do preset gravado. Com a ordem ou um modelo mudado e não gravado, a volta para a Base falha.
- Escrever o preset inteiro apaga as cenas.
- As cenas dividem 380 bytes comprimidos. Se passar disso, a pedaleira descarta o banco sem avisar, então quem grava precisa fazer a conta antes (`size` em `src/engine/cenas.js`).
- Página das chaves: 0 Preset, 1 Stomp, 2 Usuário, 3 Cenas. Na Usuário, as funções 27 a 30 (mensagem 0x100F) são as cenas A–D e, na 2.11, 47 a 50 são E–H, ao pisar ou ao segurar.
- Guardar uma das cenas E–H num preset de 4 cria as quatro de cima, todas iguais ao som de agora.
- Um preset de 4 cenas é gravado como antes. O de 8 usa presença 0xFF, 8 palavras de ligados e as 8 cenas em seguida (`firmware/lt-painel/cenas.h`). Um firmware anterior abre esse preset normalmente, sem as cenas.
