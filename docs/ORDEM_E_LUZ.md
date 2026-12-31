# Reorganizar presets arrastando e cor do LED por função

## Arrastar na lista de presets (os dois programas)

Na lista de presets, cada preset pode ser arrastado para cima de outro:

- **Soltar no meio** do preset de destino **troca os dois de lugar** (troca simples).
- **Soltar na borda de cima** põe o arrastado **antes** do destino; **na borda de baixo**, **depois**.
  Os presets do meio empurram um lugar para o lado. Exemplo: arrastar o 35-A para a borda de cima
  do 33-B põe o 35-A em 33-B e empurra 33-B…34-D um lugar para a frente (34-D vai para 35-A).

Nos dois casos é uma **permutação**: nenhum preset é sobrescrito nem some. Antes de gravar, o
programa mostra a lista do que vai mudar e pede confirmação. Depois:

- botão **Desfazer reorganização** (embaixo da lista) volta todos aos lugares de antes;
- o preset arrastado fica aberto no fim;
- as **cenas de cada preset vão junto** com ele, e as marcas de “segundo modelo” (cenas) acompanham.

### Como não se perde nada (`src/engine/ordem.js`, igual nos dois)

1. **Lê todos os envolvidos antes de gravar o primeiro**, abrindo um a um: a leitura de um preset
   gravado só é fiel (números de parâmetro de EXP/acesso rápido) com o próprio preset aberto.
   Junto lê as cenas de cada um.
2. **Recusa antes de gravar** se algum envolvido tiver efeito desconhecido, cadeia inválida,
   recurso que o firmware desta pedaleira não tem (GP-200), cenas que não deu para ler ou cenas
   que não cabem. Mudança não salva no preset aberto também recusa (a tela pede salvar/descartar).
3. Grava um a um pelo caminho que já existia (`_write`, que confere o gravado byte a byte e os
   blocos carregados), recoloca as cenas (`_scCarry` + `_scStore`, o mesmo caminho de
   “salvar em outro slot”) e confere que preset sem cenas não ficou com as cenas antigas do destino.
4. **Relê todos** no fim (nome, ordem da cadeia, blocos, máscaras de CTRL e cenas).
5. Se algo falhar no meio (menos desconexão), **restaura a ordem anterior** com os originais
   guardados na memória e diz se conseguiu. Cada slot substituído também passa pelo aviso
   `antes` de sempre, então a cópia do que estava lá fica guardada como em qualquer gravação.
6. `undo[slot]` de cada envolvido passa a ser o conteúdo dele de antes da reorganização, para o
   “Desfazer gravação” continuar fazendo sentido slot a slot.

Limites conhecidos:

- Arrastar é com o mouse (HTML5 drag-and-drop); não há alternativa por teclado ainda.
- Com a busca da lista filtrada, as posições continuam sendo as de verdade (a confirmação lista
  slot a slot), mas o empurrão pode atravessar presets escondidos pelo filtro.
- Na GP-200 com firmware original não há cenas para ler: a reorganização segue a mesma regra do
  “salvar em outro slot” de hoje. Se um banco de cenas tiver sido criado com o firmware Custom e
  depois a pedaleira voltar ao original, ele pode se perder ao regravar o slot.
- Na LT com firmware sem leitura de cenas, a reorganização é recusada (não dá para garantir que
  as cenas acompanham).

Testes: `test/t_ordem.js` (plano, categorias, marcas e a operação inteira numa pedaleira falsa,
incluindo falha no meio e restauração) e `gp200/test/t_ordem.js` (o mesmo na GP-200 simulada,
com cenas; precisa da especificação em `gp200/ref`, fora do repositório). A LT emulada
(`test/emu`, também fora) ainda precisa rodar o equivalente — o algoritmo é o mesmo arquivo nos
dois, só mudam os três ganchos de cada `core.js`.

## Cor do LED por função da chave

### O que já existia

- **Por chave**: Ajustes gerais → Chaves → “Cor da luz de cada chave” (apagada, 7 cores ou a cor
  original), guardado na pedaleira, desde o firmware 2.12 nos dois modelos
  (`engine/painel.js`, mensagem `0x1003` versão 5, operação 1). Na LT quem aplica é
  `firmware/lt-painel/painel.c` (`acende()` troca o nível do LED 10+n pela cor da chave n);
  na GP-200 as cores e a aplicação são do Custom do Goaltoday (registro `0x106`, vetor `COR`),
  e o nosso `firmware/gp200-painel/painel.c` só faz a conversa com o programa.
- A função de cada chave (toque/segurar/juntas) fica nos ajustes gerais; o que um CTRL liga e
  desliga fica **em cada preset** (máscara de blocos). Cenas têm página própria de chaves.

Ou seja: a cor seguia a **chave**, não a **função**. Um CTRL que é boost num preset e ambiência
no outro acendia igual nos dois.

### O que entrou agora (só no programa, sem firmware novo)

Ajustes gerais → Chaves → **Cor pela função da chave**: uma cor por categoria — boost/drive/amp,
ambiência (delay/reverb), modulação/wah, cena, tempo (TAP/looper/bateria), banco/preset, CTRL
misturado e outra função. A categoria de um CTRL vem das famílias dos blocos da máscara dele
**no preset aberto**; a prévia mostra chave a chave o que vai acontecer, e **Aplicar** grava o
resultado pela tabela por chave que já existia (`trocarLuz`). A escolha das cores por categoria
fica guardada no programa (`localStorage`, chave `luzFuncao`).

Limite honesto, dito na própria tela: a cor continua gravada **por chave** na pedaleira. Trocou
de preset e o CTRL mudou de função, é preciso abrir e aplicar de novo. Sem o programa conectado,
a pedaleira não sabe a categoria.

### Desenho para a pedaleira fazer isso sozinha (não implementado)

Para a cor seguir a função sem o programa, o firmware precisaria, ao acender o LED da chave n,
saber a função dela no modo em uso e, sendo CTRL, a máscara e as famílias dos blocos do preset
aberto. Hoje nenhum dos dois firmwares tem essas três informações no ponto em que a cor é aplicada:

**LT** (`firmware/lt-painel/painel.c`): `pn_led(i,nivel,vezes,ritmo)` só recebe o LED e o pedido
da fábrica. Falta descobrir no emulador, antes de escrever qualquer código:

1. onde mora em RAM a tabela de funções das páginas Preset/Stomp/Usuário (a do modo Cenas é
   `PE_TAB`, `0x80188820`, já conhecida) e o modo em uso;
2. onde ficam a máscara de CTRL do preset aberto e o código de modelo de cada bloco
   (provavelmente perto de `ST`, como o BPM em `ST+0x26C` e o preset em `ST+0x0C`);
3. espaço para guardar a escolha: o registro do painel (`REG 0x10A`, 16 bytes) só tem
   `livre[2]` e `livre[3]` vagos — 7 categorias × 3 bits + ligado/não não cabem com folga.
   Saídas: reduzir para 5 categorias (15 bits + 1 de ligado) ou um registro novo `0x10B`
   (a fábrica usa 0, 1 e 2–257; o painel usa `0x10A`; o limite é 299) com magia própria,
   lido/gravado junto do registro 0 como o atual;
4. protocolo: operação nova (5) na mensagem `0x1003` versão 5, com o `pode()` do
   `engine/painel.js` e o porteiro (`guard.js`) atualizados juntos, e resposta trazendo o que ficou;
5. o que fazer com “segurar” e “duas juntas” (a cor é uma só por chave: a proposta é a função
   ao pisar mandar, como no programa) e com preset trocado no pé (recalcular ao carregar o preset,
   no mesmo gancho do tempo global, `pn_carrega`).

**GP-200** (`firmware/gp200-painel/painel.c`): as cores são do Custom do Goaltoday e quem acende
não é código nosso — seria preciso achar a rotina de LED dele e interceptá-la, ou convencer o
vetor `COR` a mudar a cada troca de preset/função a partir de um gancho nosso (o carregamento de
preset já é seguido para a tela de palco). O registro nosso (`0x10A`) tem `livre[1..7]` vagos,
então guardar a escolha é fácil; o difícil é o ponto de aplicação e não brigar com a tela de
cores do próprio Custom.

Nos dois casos é trabalho de firmware com prova em emulador antes de qualquer imagem — por isso
ficou só o desenho. O que o programa faz hoje (acima) usa exatamente as mesmas categorias, então
a escolha do usuário migra sem mudar de significado se o firmware um dia assumir.
