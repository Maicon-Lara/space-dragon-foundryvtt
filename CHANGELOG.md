# Changelog do Space Dragon

As notas de cada versão, da mais nova para a mais antiga. O resumo está no
[README](README.md#o-que-mudou); as notas das versões até a 1.47 estão nas
[releases do GitHub](https://github.com/Maicon-Lara/space-dragon-foundryvtt/releases).

## 1.79 — Tema ligado de fábrica no Star Wars SD

- A opção **Ficha no estilo da impressa** vem **ligada** quando o Star Wars SD
  está ativo no mundo, com a paleta Star Wars. Numa mesa só de Space Dragon
  continua desligada. Se o Mestre já tinha mexido na opção, vale a escolha dele.

## 1.78 — +1 de atributo a cada 4 níveis

- Botão **+1 atributo do Nº nível** no quadro de Pontos de Vida, junto do
  botão de PV, para a espécie que ganha +1 em um atributo à escolha a cada 4
  níveis: o Humano e o Androide do livro e, no Star Wars SD, todas as espécies com "Em
  ascensão" e os droides ("Chassi Reforçado"). O Mutante não tem. O botão
  aparece no 4º, 8º, 12º, 16º e 20º nível, pergunta o atributo, soma 1 e manda
  um cartão ao chat. Cada incremento é dado uma vez; fichas que já existem só
  ganham o botão ao subir de nível, como o de PV.
- **Androide ganha o +1 a cada 4 níveis.** O livro diz "Demais características
  idênticas às do Homo sapiens": o +2 em Força e −2 em Comunicação tomam o
  lugar do +2/−2 livre, e o incremento fica. Nova habilidade **Base Humana** no
  compêndio de espécies; fichas de Androide de antes são reconhecidas pela
  espécie.
- A opção do Mestre passa a se chamar *Botões de subir de nível na ficha* e
  vale para os dois botões.
- **Rolar atributos** entende a escrita do Star Wars SD: o +2/−2 do Humano
  ("+2 em um atributo e −2 em outro, à sua escolha") é perguntado, e o −2 em
  Comunicação do Droide, que o Cérebro Positrônico só lembra, não conta duas
  vezes. Conferido nas 15 espécies do Star Wars SD e nas 3 do livro.

## 1.77 — Letras maiores, ficha estreita e espécie nos atributos

- **Letras.** Com o tema "ficha impressa", as listas de armas, poderes,
  equipamento e ataques da ameaça passam de 11,7 px a 13 px, e os cabeçalhos
  delas a 12 px (o ALCANCE, que caía para 9,9 px, fica em 11 px). A fonte do
  Poder Mental, o "descansar", as explicações, o botão de PV e a nota das
  câmaras vão de 11 px a 12 px. Só os rótulos em caixa-alta ficam em 11 px.
- **Ficha de ameaça estreita.** Na largura mínima, o Eixo moral invadia o
  Habitat e o nome ficava com 53 px. Os campos do cabeçalho agora descem para
  uma segunda linha quando não cabem.
- **Cabeçalho de personagem e de nave.** Alinhamento e Eixo moral não
  encostam mais um no outro, e na nave o nome não fica com três letras: o que
  não cabe desce de linha.
- O rótulo **Eixo moral** (do QdV) fica do tamanho de NOME, CLASSE e NÍVEL.
- **Rolar atributos aplica o ajuste da espécie**, lendo as habilidades da
  espécie que estão na ficha:
  - fixos, como o +2 em Força e −2 em Comunicação do Androide, entram
    sozinhos (e os das espécies do Star Wars SD, escritas do mesmo jeito);
  - o +2/−2 à escolha do Humano é perguntado na janela de distribuir (no
    Clássico, a janela abre só para isso);
  - no Mutante nada é somado: as mutações já entram sozinhas no atributo
    efetivo.
  O cartão do chat mostra o valor rolado e cada ajuste, com o nome da
  habilidade de onde veio.
- **Botão de PV** não aparece mais na ficha de nave.

## 1.76 — Botão de PV na ficha

- No quadro de **Pontos de Vida** da ficha de personagem, o botão **PV do Nº
  nível** dá o PV pela regra do livro, a mesma conta da macro *Pontos de Vida
  do nível*:
  - **1º nível:** o máximo do dado de vida da classe mais o ajuste de
    Constituição (T1-3), sem rolar. Substitui os 10/10 com que o Old Dragon 2
    cria todo personagem;
  - **dali em diante:** rola o dado da classe, ou o número fixo da tabela
    ("+2 PV"), soma a Constituição, com mínimo de 1 por nível.
- Cada nível é pago **uma vez**: a ficha anota até que nível já recebeu PV, e o
  botão só aparece quando o nível passa dele. Subiu dois níveis, o botão
  aparece duas vezes.
- **Fichas que já existem** não ganham o botão até subirem de nível: o PV
  delas conta como pago. Personagem novo, criado na mesa, já nasce pedindo o
  1º nível.
- O ganho entra no PV atual **sem curar** o que estava perdido (antes, a macro
  enchia o PV atual até o máximo).
- Só o dono da ficha e o Mestre veem o botão. Opção do Mestre para desligar:
  *Botão de PV na ficha*.

## 1.75 — Macro de rolar atributos

- **Rolar atributos**, na pasta *Ferramentas da mesa* do compêndio de macros
  (`game.spacedragon.atributos()`). Serve também no Star Wars SD, que usa
  este módulo. Três estilos:
  - **Aventureiro**, o do livro do Space Dragon (cap. 1) e o que vem marcado:
    3d6 seis vezes, distribuídos como quiser;
  - **Clássico**, do Old Dragon 2: 3d6 na ordem FOR, DES, CON, INT, CIE, COM;
  - **Heroico**, do Old Dragon 2: 4d6 descartando o menor, distribuídos.
- Os dados vão a um cartão no chat, com o modificador da escala do Space
  Dragon e o dado descartado riscado. Com o token do personagem selecionado,
  a janela de distribuir grava na ficha (cada valor em um atributo só) e manda
  ao chat como ficou. O modificador da espécie fica para depois, como manda o
  livro.
- **Regra da casa**, desligada por padrão: rerrolar o conjunto inteiro se a
  soma dos modificadores ficar abaixo de +1. Os conjuntos recusados também vão
  ao chat.

## 1.74 — Só a munição da arma na janela de disparo

- A janela "Disparar…" do Qualidade de Vida listava toda munição equipada,
  porque o filtro dele só separa arco e besta: a granada aparecia no tiro da
  pistola, e a primeira da lista nem sempre era a da arma. Agora a lista fica
  só com as munições que servem naquela arma (mesma regra da recarga), com a
  certa já escolhida. Se nenhuma servir, a lista fica inteira: o filtro nunca
  impede um tiro. Vale também para os perfis do Arsenal do Star Wars SD.

## 1.73 — Projéteis e Lança-Granadas atiram pela automação

- **Projéteis com dano.** O Qualidade de Vida rola o dano da munição, e os
  Projéteis do livro não têm dano próprio: a pistola e o rifle de projéteis
  acertavam sem causar dano. O compêndio troca os dois itens genéricos por
  uma versão por arma: **Projéteis (30) · Pistola de Projéteis** (1d8),
  **· Rifle de Projéteis** (1d10), e os **Projéteis Explosivos (10)** com o
  1d4 do livro somado (1d8+1d4 e 1d10+1d4). Mesmo preço do livro. A versão da
  pistola herda o id do item antigo.
- **Fichas que já existiam.** O item genérico de projéteis que já estava numa
  ficha ganha o nome e o dano da arma, no lugar (saldo e "equipado" ficam).
  Só quando a ficha tem um tipo só de arma de projétil; com as duas, o jogador
  troca pela versão certa do compêndio.
- **Lança-Granadas.** Sem dano na T5-1 e sem munição, não atirava pela
  automação. Ganhou **Granada Elétrica (1) · Lança-Granadas** (1d8, área de
  5m²) e **Granada Explosiva (1) · Lança-Granadas** (1d10, 10m²), com o preço
  das granadas da T5-1. As granadas de arremesso continuam como estão.

## 1.72 — Cargas de energia

- **Armas de energia atiram pela automação.** O Qualidade de Vida cancela o
  tiro de arma de disparo sem munição equipada, e o livro só traz munição para
  projétil, flecha, dardo e míssil. O compêndio de Equipamento ganhou uma
  **Carga de Energia (30)** para cada arma de energia (Anel de Laser, Arma de
  Raios, Disparador Protônico, Fuzil de Laser, Pistola Autodestrutiva,
  Pistola Laser, Rifle Laser, Rifle de Plasma). Regra da mesa, já que o livro
  não dá carga nem preço: 30 disparos, sem preço, com o dano da arma (é o
  dano da munição que o QDV rola).
- **Fichas que já existiam.** Uma vez por mundo, quando o Mestre abre a mesa,
  toda ficha com arma de energia e sem carga dela ganha uma carga equipada.
  Só acrescenta itens.
- **Recarga pela ficha.** O botão de recarregar passa a reconhecer os
  Projéteis nas armas de projétil e o Míssil no Lança-Mísseis.

## 1.71 — Dano das armas de disparo e JP no tema

- **Armas de disparo.** Na aba Ataques, a pistola (e todo blaster do Star Wars
  SD) mostrava o botão de dano vazio: o modelo do Old Dragon 2 só escreve o
  dano de corpo a corpo, arremesso e munição. Agora mostra o dano da arma, com
  o bônus da arma e o da raça.
- **Força no dano à distância.** A janela de rolar dano chegava com "Corpo a
  corpo" marcado para arma de disparo e somava o modificador de Força. Pelo
  livro (cap. 7) só o corpo a corpo soma Força ao dano: a janela aberta por
  uma arma de disparo agora chega com "À distância". O jogador ainda pode
  trocar (uma coronhada, por exemplo). A automação de itens já fazia a conta
  certa.
- **Tema da ficha.** Só a JPR tinha a caixa de borda grossa; a JPF e a JPM
  ficavam finas porque o Old Dragon 2 não põe classe nelas. As três agora são
  iguais.

## 1.70 — Health Estimate com o caminho certo, termo da nave e README

- **Health Estimate.** Um caminho de PV gravado com espaço na frente
  (`" actor.system.hp"`) quebrava a estimativa de PV em todas as fichas, e o
  Space Dragon, que apara antes de comparar, achava que estava certo e não
  regravava. Agora o caminho é regravado sem o espaço (o que o Mestre escolheu
  continua, só aparado). Vale também para os caminhos do Heartbeat.
- **Ficha de Nave.** O aviso dos Aposentos dizia "Alcance da Força", termo do
  Star Wars, também nas mesas de Space Dragon: agora diz "alcance mental".
- **README** reescrito para quem vai instalar, com prints da mesa, e este
  CHANGELOG com as notas que estavam espalhadas nele.

## 1.69 — Painel do Mestre no tema

O painel é criado com `new DialogV2`
e ficou fora da marcação da 1.68; agora leva `sd-dialogo`, os grupos
(Tripulação, Ameaças, Naves) viram a barra e o PV de quem caiu usa a cor de
Erro.

## 1.68 — Janelas dos módulos no tema

Os diálogos do Space Dragon (teste,
JP, baú, munição, descanso, nave, relíquias…) e os do Star Wars SD (1.65)
levam a classe `sd-dialogo`, posta em cada chamada; com o tema ligado, eles
ganham cabeçalho em barra, fundo papel e campos e botões da paleta, e o botão
padrão vem destacado. Os diálogos do sistema e de outros módulos não mudam.

## 1.67 — Cartão de poder, relíquias e dados no texto (com o tema)

O cartão
de poder do sistema repetia Alcance, Duração e JP (no cabeçalho e de novo na
descrição): na exibição, saem da descrição só os parágrafos cujo conteúdo já
está no cabeçalho, e os campos ficam numa linha. O título do poder e o das
relíquias ganham a barra dos outros cartões, e o dado no meio do texto sai do
marrom do Foundry para a paleta.

## 1.66 — Rolagens e automação no estilo do cartão novo (com o tema)

A
rolagem comum do Foundry (JP, testes, iniciativa) ganha a fórmula em pílula e
o total na barra grande, como o cartão do QDV. O cartão de automação do Space
Dragon (vários alvos, por isso sem "um total") vira fileiras com o fio da
paleta, e as linhas "acertou" e "errou" ganham a cor de Acerto e Erro,
reconhecidas na exibição pelo próprio texto do idioma.

## 1.65 — Lista dos seletores no escuro

Com o tema no escuro, a lista
aberta de um seletor (nível, alinhamento…) vinha em branco: o texto seguia a
paleta (claro) e o fundo era o nativo do navegador (claro também). As
`<option>` ganham fundo e cor da paleta.

## 1.64 — Tema como opção do Mestre

"Ficha no estilo da impressa" deixa
de ser por navegador e deixa de ser "em teste": vira opção do mundo, que o
Mestre liga uma vez e vale para todos (fichas, chat, livro e compêndios).
Continua desligada por padrão. A escolha que cada um fez no próprio navegador
deixa de valer.

## 1.63 — Cartão de ataque e de dano mais limpo (com o tema)

O cartão do QDV
repetia o resultado três vezes e empilhava cinco rótulos. Com o tema ligado, o
topo dele é redesenhado na exibição (`module/cartao-compacto.js`), no estilo
do cartão do Tormenta 20 que a mesa mostrou: a arma com a imagem, o alvo
numa linha, a seção com losango e fio, a fórmula numa pílula, o total grande
numa barra com Acerto/Erro na cor da paleta, e o resto (d20 natural,
alcance, tipo de dano) numa linha miúda. A mensagem gravada não muda; crítico
e botões ficam embaixo, como estavam.

## 1.62 — Níveis 16 a 20

O seletor ia ao 20º desde cedo, mas do 16º em
diante a ficha mostrava BA 0 e JP 0, e no 15º o XP do próximo nível vinha 0. O
Old Dragon 2 define a tabela da classe com os campos 1 a 15 fixos, e o que
passa disso é descartado ao carregar e ao arrastar a classe para a ficha. Agora
a classe de dados do item de classe é trocada, no `init`, por uma subclasse que
vai ao 20º (os cálculos continuam os do sistema). E no `ready` o Mestre ativo
completa os níveis 16 a 20 das classes já gravadas no mundo (fichas, itens
soltos, compêndios do mundo destrancados) copiando da classe de origem nos
compêndios dos módulos. Só preenche nível vazio; classe inventada pela mesa fica
como está; rodar de novo não muda nada (`module/niveis-altos.js`).

## 1.61 — Opções fora do menu

Cinco opções que a mesa mantinha desligadas
saem das Configurações: as três da Ordem de Ação (usar, gravar no rastreador,
perguntar ao começar o combate), o Combate Cinematográfico de naves e o Ataque
automático nas armas (quem ataca é o QDV; o padrão desta passa a desligado,
para não duplicar o ataque num mundo novo). O código fica: voltar é trocar
`config: false` por `config: true` no registro da opção.

## 1.60 — Para todos, sem a opção

Os rótulos do cartão de ataque do QDV
(Atacante, Alvo, D20, Total, Fórmula) perdem a sombra preta que o Foundry 13
põe em todo `dl dt` e que os borrava no balão claro. E as fichas não estreitam
além do ponto em que o layout do OD2 ainda cabe (personagem 820 px, ajudante
780, nave 720, ameaça 640); antes, a 620 px, cabeçalho e CA estouravam a
janela.

## 1.57 a 1.60 — Ficha no estilo da impressa

Opção do navegador, desligada
por padrão: a ficha de personagem ganha a cara da ficha impressa do Space
Dragon 2ª ed. (fonte Barlow Condensed, caixas de borda preta, títulos em barra
preta com canto cortado, cabeçalho verde-azulado). Só CSS, em
`styles/tema-pdf.css`, todo sob `body.sd-tema-pdf`; nenhum campo muda de lugar,
e a nave, a ameaça e os itens ficam como estão. A fonte vai em `fonts/` com a
licença (SIL OFL 1.1). Na 1.58: vale em toda ficha de ator (personagem, nave,
ameaça e ajudante; as de item ficam de fora), tem versão escura que segue o
esquema de cores das aplicações do Foundry (`theme-dark` no `<body>`, porque a
ficha V1 do OD2 é sempre marcada clara), e botões e ícones seguem a paleta.
Na 1.59: também as fichas de item, as abas das fichas de item, e as caixas que
o OD2 pinta de branco fixo (habilidades de raça e classe, Idiomas, editores de
Detalhes, Ação Heroica do ajudante, `<code>`, dicas do QDV), que no escuro
deixavam o texto invisível. As cores ficam todas em variáveis `--sdp-*`: o Star Wars
SD (1.61) troca só elas, pela paleta do livro.
Na 1.60: o chat inteiro (balão, cabeçalho, botões e dados), com os quatro
cartões (teste do Space Dragon, automação e nave, Star Wars e o ataque do QDV)
num desenho só e Acerto/Erro em cores próprias; o livro de regras dos dois
módulos (só a janela que mostra `.spacedragon-doc` ou `.starwars-sd-doc`, os
diários do Mestre não mudam); as janelas dos compêndios dos dois módulos
(seguem o tema da interface do Foundry, que é o delas, e mantêm a cor das
pastas); e nenhuma letra das fichas abaixo de 12 px.

## 1.57 — Migração das ameaças e dos ícones de arma

A correção das imagens das ameaças (1.55.1) passa a entrar
também nos compêndios do mundo que não estão trancados (os de campanha), e as
armas que já estavam no mundo perdem o ícone de arco quando são de fogo
(ícone novo) ou de arremesso (`throw.svg`). Só o Mestre ativo grava; rodar de
novo não muda nada.

## 1.52–1.56 — Interface nova

Testada da 1.52 à 1.55 atrás de uma opção do
navegador e aprovada pelo Mestre; desde a 1.56 vale para todos e a opção saiu
(voltar ao de antes é reinstalar a 1.55.1). Inclui: Grandeza no lugar de Arcana/Divina/Necromante/
Ilusionista na ficha de poder (as tradições só somem quando vazias), valores em
CR, "Veículos & Transportes", aba de Poderes sem "magias", cabeçalho da ficha
sem texto cortado e o nome inteiro da classe. Na 1.53: janela de teste com
largura fixa e sem a nota "(campo … da ficha)", e ficha de item que abre em
640 × 600 (o tamanho que o jogador escolher depois fica). Na 1.54: arma de fogo com
ícone próprio no lugar do arco do sistema (só na exibição, o item não muda),
Flecha/Virote/Haste/Item mágico escondidos quando desmarcados, `@UUID[...]` da
descrição convertido em link, e Ficha de Nave sem Desarmado, Escalar e Nadar. Na 1.55: o campo de relíquias da Ficha de Ameaça diz "O ofensiva · D defensiva ·
U utilitária" e mostra um exemplo.

## 1.55 — Retrato e token das ameaças

Até a 1.54 as 59 ameaças do bestiário
apontavam para imagens que o Old Dragon 2 nunca teve, e saíam com retrato e
token quebrados. Agora cada uma usa o medalhão do seu conceito
(`icons/ameacas/`: humanoide, besta, constructo, inseto, gosma, planta,
dragão). Desde a 1.55.1, ao carregar o mundo o Mestre ativo também corrige as que já
estavam nele (`migrar-ameacas.js`): ficha, token padrão e tokens das cenas.
Troca só o caminho que nunca abriu imagem; imagem escolhida à mão fica.
`tools/teste-imagens.mjs` confere toda imagem dos compêndios: as do módulo
precisam existir, e as de fora precisam estar em `tools/imagens-conferidas.json`,
abertas uma a uma no servidor da mesa. As capturas de antes estão em
`ux-linha-de-base/2026-12-29`, fora do repositório. Na 1.56 os compêndios
passam a trazer o ícone de arma de fogo (e o de arremesso nas granadas), então ele
aparece também na barra lateral e no chat.

## 1.51 — Baú da Tripulação

O saque comum, de onde cada um pega o que quiser.
O Mestre cria pelo Painel do Mestre (*Baú da Tripulação*): é uma ficha de
personagem marcada pelo módulo, com todos os jogadores como Proprietários, e
fica fora do grupo Tripulação. Arrastar um item do baú para a própria ficha
**move** o item (pergunta quantos, quando há pilha) e soma na pilha igual que
já existir; arrastar da ficha para o baú deposita. Recipientes, e o que se
solta sobre eles, seguem o QDV, que já move sem duplicar. O botão *Créditos do
baú* move créditos entre o baú e uma ficha de quem clica. Cada movimento sai
num cartão no chat. No saque do Star Wars SD, o baú é o primeiro destino do
*Entregar*.

## 1.50.1 — Atualização sem cache velho

O servidor da mesa manda o navegador
guardar os scripts por 4 horas. O zip agora entra por `module/sd-<versão>.js` e
todo import leva `?v=<versão>`, então a página nova busca os arquivos novos. Só o
zip muda (`tools/empacotar.py`); no repositório os nomes seguem os de sempre. Desde
a 1.50.3 os estilos também: o manifesto do zip aponta para `styles/<nome>-<versão>.css`.

## 1.50 — Penalidade de alcance

No ataque à distância pelo QDV, com um token
de quem atira e um alvo marcado, a régua da cena dá a faixa do Cap. 7 pelo
alcance da T5-1 (`shoot_range`): queima-roupa +2 no ataque e no dano (arma de
fogo até 3 m), média −2 (até 2×), longa −4 (até 3×) e aviso fora de alcance.
A cena precisa estar em metros, pés ou km; em outra unidade, ou sem token e
alvo, nada muda. A opção de mundo *Penalidade de alcance automática* desliga.
Vale nos dois caminhos: o ataque pelo QDV e o ataque da ficha com alvo marcado
(automação de armas, que mostra a faixa como parcela da conta no cartão, 1.50.2).
Na revisão do ataque (Shift + clique), cada alvo mostra a faixa que vai entrar (1.50.3).
No ataque pelo QDV, o cartão dele ganha a linha *Alcance* com a faixa somada (1.50.4).
Desde a 1.52, uma arma cuja descrição traz a tabela do livro dela (as do Star
Wars SD: *queima-roupa 0–20 m (+2), curto 21–40 (−2), médio 41–60 (−5), longo
61–80 (−10)*) usa essa tabela, inclusive no arremesso; as do Space Dragon seguem
a do Cap. 7. A leitura é pela descrição, para valer também nas cópias que já
estão nas fichas.

## 1.49 — Munição e recarga

O QDV desconta o disparo da munição equipada.
Os perfis de munição da mesma arma (Arsenal Galáctico do Star Wars SD, ou
`flags.spacedragon.municaoDe`) equipados juntos dividem o mesmo saldo, e o QDV
pergunta o modo na hora do tiro. Na aba de ataques, a arma de disparo com carga
reserva desequipada mostra *Recarregar (N)*: a reserva entra, a carga usada fica
no inventário e sai um cartão avisando que a ação do turno foi gasta. Com o QDV
ligado, o rastreamento de munição do OD2 2.6.1 não roda e não há desconto em
dobro.

## 1.48 — Desfazer dano

O cartão *Dano aplicado* do Qualidade de Vida e o
botão *Aplicar em (alvo)* ganham, só para o Mestre, o botão *Desfazer dano*:
devolve o dano até o PV máximo, pergunta se o PV mudou depois, tira o
Inconsciente, o Morto e o derrotado que esse dano causou e libera o *Aplicar*
de novo. Naves no combate cinemático ficam de fora, porque o escudo também
muda.
