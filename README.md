# Space Dragon — módulo para Foundry VTT

O conteúdo do *Space Dragon — Livro Básico Aprimorado* como compêndios para o
Foundry VTT, rodando no sistema **Old Dragon 2**.

**As regras são as do livro base, sem conversão.** Os modificadores, as
porcentagens e a escala de 1 a 29 são os do Space Dragon.

> **Estado: 1.69.0 — os onze capítulos portados.** 503 documentos em onze
> compêndios, agrupados na pasta **Space Dragon** da barra de compêndios: 42 de
> classe, 10 de espécie, 64 de equipamento, 101 poderes mentais, 80 aparatos e
> feitos, 59 criaturas e personagens de exemplo, 68 de naves, 4 tabelas de
> rolagem, 24 macros, 40 efeitos do QdV e 11 journals de regra, um por capítulo.

## O que ele é

Um **módulo de conteúdo** para o sistema `olddragon2e` — não um sistema próprio.
O sistema continua sendo o do Old Dragon 2; este módulo só entrega compêndios.

## O que a ficha do OD2 calcula errado

A ficha calcula o modificador pela tabela **dela**: faixa neutra em 9–12, e para
em 20. A do Space Dragon tem faixa neutra em **10–11** e vai até **29**.

**Ignore o modificador que a ficha exibe** e use o das tabelas T1-1 a T1-6, que
estão no compêndio de Regras. Não há como consertar isso de dentro de um módulo
— quem calcula é o sistema.

## Onde anotar cada atributo

A ficha do OD2 tem seis campos rotulados com os nomes dele. Três atributos do
Space Dragon têm nome próprio, então o módulo adota esta colocação:

| Space Dragon | campo na ficha |
|---|---|
| Força | Força |
| Destreza | Destreza |
| Constituição | Constituição |
| **Ciência** | **Inteligência** |
| **Intelecto** | **Sabedoria** |
| **Comunicação** | **Carisma** |

**Isto é convenção do módulo, não regra do jogo.** Nenhum número muda — a tabela
só diz onde escrever. A colocação sai do que o próprio livro diz que cada
atributo faz: a Ciência é aptidão tecnológica, o Intelecto é proteção mental, a
Comunicação é reação e seguidores. Vive em `tools/data/onde-anotar.mjs`.

## O que já está pronto

**O livro inteiro**, dos onze capítulos. Sem a arte, a diagramação e os logos,
que os créditos excluem da permissão de reprodução.

| Compêndio | Conteúdo |
|---|---|
| **Espécies** | Humano, Androide, Mutante — o Mutante escolhe as duas mutações na própria ficha |
| **Classes** | as 4 do Cap. 3 e as 13 especializações, cada uma como classe própria que herda a base |
| **Equipamento** | 32 armas, 8 vestes e 24 itens gerais, do Cap. 5 |
| **Poderes Mentais** | os 101 do Cap. 9, uma pasta por Grandeza |
| **Aparatos** | 54 aparatos e 26 feitos científicos, do Cap. 8 |
| **Bestiário** | 49 criaturas e 8 personagens de exemplo, do Cap. 11 |
| **Macros** | um botão por teste de porcentagem, mais PV, dano crítico e ordem de ação |
| **Tabelas** | T2-1 rolável, clichês e interesses de exploração |
| **Regras** | onze journals: atributos, mutações, subatributos, testes, equipamento, aparatos, poderes mentais, combate, naves, seção do mestre e aventuras |

## O que o módulo conserta na ficha

O sistema Old Dragon 2 calcula com a escala dele, que não é a do Space Dragon.
O módulo troca os seis modificadores de atributo no modelo de dados, e com isso
BAC, BAD, CP, PV e JP passam a sair certos. É uma opção, ligada por padrão, e
desligar devolve o sistema ao original sem tocar em nada gravado.

Também: o seletor de nível vai ao 20º, a aba de poderes vai à 10ª Grandeza, as
moedas do cabeçalho viram Danos Mortais, e os rótulos passam a ser os do Space
Dragon — Ciência, Intelecto, Comunicação, CP, JPR/JPF/JPM.

**As mutações do Mutante entram sozinhas.** O que é número fixo — atributo ±3,
teto de Intelecto 10, JPR e JPM, CP, ataque à distância e dado de vida — é
aplicado assim que a mutação é escolhida no seletor da aba de Espécie. O valor
digitado no atributo não muda: o módulo calcula o efetivo e mostra o ajuste num
selo ao lado do campo. O que depende de situação ou de narrativa (XP, descanso,
doenças, poderes) aparece num resumo no fim da aba. **Quem já tinha somado o +3
à mão no campo precisa tirar.**

As alterações no sistema passam pelo [libWrapper](https://foundryvtt.com/packages/lib-wrapper),
recomendado. Sem ele, uma implementação reserva é usada e um aviso aparece para o
Mestre.

## Só o livro base, ou com as regras a mais nas naves

O combate de naves do Cap. 10 vale sempre: T10-6, disparo, ativar equipamento,
manobra evasiva, T10-5 e penalidade por avaria. Duas coisas que a Ficha de Nave
faz **não são do livro**, e cada uma tem a sua opção em *Configurações › Space
Dragon*:

| Opção | O que liga | Padrão |
|---|---|---|
| **Combate de naves das Regras Compiladas** | os cinco postos com as quinze ações, a câmara danificada que cala a nave (Ponte avariada: sem armas nem escudos) e as três camadas | ligada |
| **Nave modular (regra da casa)** | de fábrica só Ponte, Sala de Máquinas e casco; o resto se compra pela T10-2, com limite por tamanho | ligada |
| **Dano de nave por margem (regra da casa)** | +1 dado de dano a cada 5 pontos acima do CP do alvo | ligada |
| **Escudo de força como reserva (regra da casa)** | o escudo absorve 20 / 50 / 100 de dano por combate (M / G / C), em vez de +10 no CP | ligada |
| **Multiplicador de dano de nave (regra da casa)** | ×1 (livro), ×2 ou ×3 no dano das armas de nave | ×1 |
| **Combate de Convés de naves (regra da casa)** | versão enxuta do Cinematográfico: escala menor, duas ações por posto, golpe forte em d6, +1 dado de dano da 4ª rodada e Colapso de 3 rodadas, em que a tripulação pode morrer. Ligada, é a regra usada mesmo com o Cinematográfico ligado. Depois de ligar, use o botão de escala em cada nave | desligada |
| Camada: energia do reator | §7 das Regras Compiladas; com ela, a ação extra por 2 pontos e o Calor do reator (casa) | desligada |
| Camada: controle de avarias | §7 das Regras Compiladas; com ela, a avaria por dano pesado, 10% do PV (casa) | desligada |
| Camada: fuga como relógio | §7 das Regras Compiladas | desligada |
| **Combate Cinematográfico de naves (regra da casa)** | Escudo e Casco no lugar do PV de dados, duelo de pilotos que ordena a iniciativa, Tensão crescente, postos com quatro ações, acerto forte que atinge uma câmara (d12) e vira incêndio, brecha ou sistema avariado. Ligada, substitui os postos das Compiladas, as camadas, o dano por margem e o escudo-reserva | desligada |

Para jogar **só com o livro**, desligue as duas primeiras. A aba Tripulação passa
a mostrar o combate do Cap. 10, a câmara deixa de se danificar e a aba Câmaras
só marca o que a nave tem, sem compra nem limite. As camadas só aparecem com as
Regras Compiladas ligadas. Trocar uma opção redesenha as Fichas de Nave abertas,
e nada gravado na nave se perde: religar devolve tudo como estava.

**O Combate Cinematográfico** (opção, desligada) nasceu do teste da mesa: com os PV do
livro, uma Espaçonave particular levava umas 27 rodadas para cair. Ligada a opção, use o
botão *Aplicar escala do tipo* na aba Tripulação de cada nave (Escudo e Casco cheios; o PV de
antes fica guardado, e *Voltar ao PV do livro* o devolve), arraste a ficha de cada
personagem para o posto dele, e a rodada fica: **Duelo de pilotos** → turnos na ordem do rastreador →
o Mestre avança, e o **fim da rodada** é cobrado sozinho. O disparo e o botão *Aplicar* do cartão já fazem a conta nova. As regras
estão no journal do Cap. 10, página *Combate Cinematográfico (casa)*.

**Os postos aceitam a ficha do personagem.** Arraste o personagem (da barra lateral
ou do token) para o campo de um posto: a nave guarda o vínculo e lê da ficha, na hora
de rolar, o que o posto precisa. O selo ao lado do nome mostra o que foi lido.

| Posto | O que a nave lê da ficha |
|---|---|
| Leme | Pilotar Naves (%) pela tabela da classe (e da especialização); quem não tem, Operar Máquinas (%); sem nenhuma, vale o campo digitado na nave |
| Artilharia | o BA à distância, no disparo |
| Engenharia e quem resolver avaria | Operar Máquinas (%) do Técnico, ou teste de Intelecto (1d20) dos demais |
| Ponte e Sala de Máquinas atingidas | o cartão pede a JPR de quem está no posto da câmara; a falha custa 1d6 de PV |

Os cartões do duelo, do disparo e das ações saem em nome de quem está no posto. O
nome digitado continua valendo para NPC ou droide sem ficha, e digitar outro nome
solta o vínculo.

**O alcance das armas de nave é regra da casa.** A T10-4 não dá alcance; o
módulo usa três faixas, como as da T5-1 (média −2, longa −4):

| Arma | Curta | Média (−2) | Longa (−4) |
|---|---|---|---|
| Metralhadora de energia | 80 m | 160 m | 240 m |
| Disparadores laser | 100 m | 200 m | 300 m |
| Canhões de energia | 150 m | 300 m | 450 m |
| Mísseis teleguiados | 200 m | 400 m | 600 m |

**O mapa do combate espacial (regra da casa):** uma cena só para naves, com
distância **10** e unidade **m** no grid (10 m por quadrado). O disparo mede
pela escala da cena e, fora de metros, avisa e deixa a faixa para a mesa. O
token da nave toma o tamanho do tipo — Pequena 1×1, Média 2×2, Gigantesca 4×4,
Colossal 6×6 — ao criar a nave, ao trocar o tipo e, uma vez, nas naves que já
existiam. O journal do Cap. 10 tem a página *Guia rápido de combate espacial*,
com movimento em quadrados, alcances, a rodada, a T10-5 e a XP.

O ataque de uma arma de nave é rolado pela Ficha de Nave: ela mede a distância
até o alvo marcado no mapa, escolhe a faixa (ou avisa que está fora de alcance),
preenche o BA à distância de quem está na Artilharia e rola 1d20 + BA da nave +
Computador Balístico + artilheiro. Isso também dispensa a munição que a automação
de combate do Qualidade de Vida exige de toda arma à distância e que travava o
disparo. Os outros ataques continuam com o sistema e o Qualidade de Vida.

**Desde a 1.31 o disparo lê as duas naves** (`module/nave-combate.js`): Firmar,
Travar, Rajada, Supressão, Interferência, a energia, o Escudo de força e as
avarias entram na conta, e sem Ponte (ou em pane geral) a nave não atira. O
crítico e a falha da T10-6 são rolados no cartão, a metralhadora faz os quatro
ataques, e o Mestre aplica o dano no alvo pelo botão do cartão: o escudo
absorve, o PV desce e as avarias entram com a rodada. O Fim da Rodada cobra o
Calor e os prazos de avaria. A regra inteira está na página *Guia rápido de
combate espacial* do journal do Cap. 10.

**Botão de iniciativa.** Com a Ordem de Ação desligada, a ficha de personagem e
a de nave têm o botão *Rolar iniciativa* no topo da aba de ataques, pela regra do
Old Dragon 2 (modo padrão ou individual, o que estiver nas opções do sistema).

**A iniciativa da nave.** A nave não tem atributo, e a iniciativa padrão do Old
Dragon 2 (1d20 contra Destreza ou Sabedoria) a punha em "atributos inválidos".
Com a Ordem de Ação do módulo, a nave declara pela **T10-6**: disparo vale o
dano da arma, ativar equipamento vale o BA da nave, manobra evasiva vale a JP.
Com a iniciativa padrão do Old Dragon 2, a nave testa com a Destreza e a
Sabedoria de quem está no **Leme**; sem piloto com ficha, contra 10.

**XP de nave abatida (regra da casa).** O livro não dá XP a naves. O módulo usa
uma tabela por tipo, na escala do bestiário:

| Tipo | XP | | Tipo | XP |
|---|---|---|---|---|
| Cápsula | 100 | | Transuniversal | 1.390 |
| Caça | 405 | | Cargueiro | 1.390 |
| Escolta | 555 | | Cruzador | 2.615 |
| Espaçonave particular | 875 | | Nave-mãe | 7.250 |

O Mestre troca o valor de uma nave no Painel de Voo dela (campo *XP ao ser
abatida*, que só ele vê). No fim do combate, o cartão do Qualidade de Vida passa
a listar as naves inimigas entre os derrotados, e quem recebe a XP é a
tripulação: os personagens do combate, os que estão nos postos das naves dos
jogadores e, sem ninguém nos postos, os personagens dos donos. A nave nunca
recebe XP. Os derrotados que contam continuam sendo escolhidos no diálogo dele.

## Revisão de ataques pessoais

Com uma arma automatizada e um alvo marcado, segure **Shift** ao clicar em **BAC** ou **BAD**. Para abrir a janela em todos esses ataques, o mestre pode ligar **Revisar ataques antes de rolar** nas opções do Space Dragon. O padrão é desligado.

Confira CP, alcance cadastrado e distância entre centros dos tokens. A régua usa a unidade da cena. Quando houver mais de um token do atacante, selecione apenas um deles para medir. Ajuste a dificuldade e o bônus de acordo com a cobertura e as regras da mesa. O alcance é informativo.

Um disparo com vários alvos pede a escolha do destinatário. Para rajadas, marque no máximo um alvo por disparo. Ações de área sem ataque continuam usando todos os expostos. Se faltar CP, confira a ficha do alvo antes de atacar. Armas com munição rastreada continuam no fluxo do OD2.

## Com o "Old Dragon 2: Qualidade de Vida"

Os dois convivem. O Qualidade de Vida é feito para o Old Dragon 2, e em alguns
pontos a regra do Space Dragon é outra. O Space Dragon acerta o que dá do lado
dele; o resto é opção do Qualidade de Vida que a mesa liga ou desliga.

**O que o Space Dragon já acerta sozinho**

- Os efeitos de JP do gerenciador de efeitos ("+2 na JPD") valem na ficha do
  Space Dragon como bônus na rolagem de 1d20, no sentido da regra do livro.
- O pedido de agonização a 0 PV vira o lembrete do Space Dragon: em 0 PV o
  personagem está inconsciente e estável; abaixo de 0, JPF por rodada; morte
  nos Danos Mortais.
- Os botões de tesouro do Old Dragon 2 não aparecem na Ficha de Ameaça, onde o
  campo guarda as relíquias O, D, U.
- O XP do bestiário vai sem ponto de milhar, para o fim de combate do
  Qualidade de Vida ler 7250, e não 7.
- O **Realizar descanso** dele (no diretório de Journals) também faz o
  descanso do Space Dragon: o alcance mental volta inteiro e, se o Mestre
  responder que foi um dia de repouso total, os personagens recuperam PV pelo
  Cap. 7 — 1 por nível, 2 com Recuperação Acelerada, 1 a cada 2 dias com
  Recuperação Lenta, nenhum para androide. Sai um cartão só no chat.

**Desfazer dano (1.48).** O cartão *Dano aplicado* do Qualidade de Vida e o
botão *Aplicar em (alvo)* ganham, só para o Mestre, o botão *Desfazer dano*:
devolve o dano até o PV máximo, pergunta se o PV mudou depois, tira o
Inconsciente, o Morto e o derrotado que esse dano causou e libera o *Aplicar*
de novo. Naves no combate cinemático ficam de fora, porque o escudo também
muda.

**Munição e recarga (1.49).** O QDV desconta o disparo da munição equipada.
Os perfis de munição da mesma arma (Arsenal Galáctico do Star Wars SD, ou
`flags.spacedragon.municaoDe`) equipados juntos dividem o mesmo saldo, e o QDV
pergunta o modo na hora do tiro. Na aba de ataques, a arma de disparo com carga
reserva desequipada mostra *Recarregar (N)*: a reserva entra, a carga usada fica
no inventário e sai um cartão avisando que a ação do turno foi gasta. Com o QDV
ligado, o rastreamento de munição do OD2 2.6.1 não roda e não há desconto em
dobro.

**Penalidade de alcance (1.50).** No ataque à distância pelo QDV, com um token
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

**Atualização sem cache velho (1.50.1).** O servidor da mesa manda o navegador
guardar os scripts por 4 horas. O zip agora entra por `module/sd-<versão>.js` e
todo import leva `?v=<versão>`, então a página nova busca os arquivos novos. Só o
zip muda (`tools/empacotar.py`); no repositório os nomes seguem os de sempre. Desde
a 1.50.3 os estilos também: o manifesto do zip aponta para `styles/<nome>-<versão>.css`.

**Baú da Tripulação (1.51).** O saque comum, de onde cada um pega o que quiser.
O Mestre cria pelo Painel do Mestre (*Baú da Tripulação*): é uma ficha de
personagem marcada pelo módulo, com todos os jogadores como Proprietários, e
fica fora do grupo Tripulação. Arrastar um item do baú para a própria ficha
**move** o item (pergunta quantos, quando há pilha) e soma na pilha igual que
já existir; arrastar da ficha para o baú deposita. Recipientes, e o que se
solta sobre eles, seguem o QDV, que já move sem duplicar. O botão *Créditos do
baú* move créditos entre o baú e uma ficha de quem clica. Cada movimento sai
num cartão no chat. No saque do Star Wars SD, o baú é o primeiro destino do
*Entregar*.

**Interface nova (1.52–1.56).** Testada da 1.52 à 1.55 atrás de uma opção do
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

**Ficha no estilo da impressa (1.57, em teste).** Opção do navegador, desligada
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

**Painel do Mestre no tema (1.69).** O painel é criado com `new DialogV2`
e ficou fora da marcação da 1.68; agora leva `sd-dialogo`, os grupos
(Tripulação, Ameaças, Naves) viram a barra e o PV de quem caiu usa a cor de
Erro.

**Janelas dos módulos no tema (1.68).** Os diálogos do Space Dragon (teste,
JP, baú, munição, descanso, nave, relíquias…) e os do Star Wars SD (1.65)
levam a classe `sd-dialogo`, posta em cada chamada; com o tema ligado, eles
ganham cabeçalho em barra, fundo papel e campos e botões da paleta, e o botão
padrão vem destacado. Os diálogos do sistema e de outros módulos não mudam.

**Cartão de poder, relíquias e dados no texto (1.67, com o tema).** O cartão
de poder do sistema repetia Alcance, Duração e JP (no cabeçalho e de novo na
descrição): na exibição, saem da descrição só os parágrafos cujo conteúdo já
está no cabeçalho, e os campos ficam numa linha. O título do poder e o das
relíquias ganham a barra dos outros cartões, e o dado no meio do texto sai do
marrom do Foundry para a paleta.

**Rolagens e automação no estilo do cartão novo (1.66, com o tema).** A
rolagem comum do Foundry (JP, testes, iniciativa) ganha a fórmula em pílula e
o total na barra grande, como o cartão do QDV. O cartão de automação do Space
Dragon (vários alvos, por isso sem "um total") vira fileiras com o fio da
paleta, e as linhas "acertou" e "errou" ganham a cor de Acerto e Erro,
reconhecidas na exibição pelo próprio texto do idioma.

**Lista dos seletores no escuro (1.65).** Com o tema no escuro, a lista
aberta de um seletor (nível, alinhamento…) vinha em branco: o texto seguia a
paleta (claro) e o fundo era o nativo do navegador (claro também). As
`<option>` ganham fundo e cor da paleta.

**Tema como opção do Mestre (1.64).** "Ficha no estilo da impressa" deixa
de ser por navegador e deixa de ser "em teste": vira opção do mundo, que o
Mestre liga uma vez e vale para todos (fichas, chat, livro e compêndios).
Continua desligada por padrão. A escolha que cada um fez no próprio navegador
deixa de valer.

**Cartão de ataque e de dano mais limpo (1.63, com o tema).** O cartão do QDV
repetia o resultado três vezes e empilhava cinco rótulos. Com o tema ligado, o
topo dele é redesenhado na exibição (`module/cartao-compacto.js`), no estilo
do cartão do Tormenta 20 que a mesa mostrou: a arma com a imagem, o alvo
numa linha, a seção com losango e fio, a fórmula numa pílula, o total grande
numa barra com Acerto/Erro na cor da paleta, e o resto (d20 natural,
alcance, tipo de dano) numa linha miúda. A mensagem gravada não muda; crítico
e botões ficam embaixo, como estavam.

**Níveis 16 a 20 (1.62).** O seletor ia ao 20º desde cedo, mas do 16º em
diante a ficha mostrava BA 0 e JP 0, e no 15º o XP do próximo nível vinha 0. O
Old Dragon 2 define a tabela da classe com os campos 1 a 15 fixos, e o que
passa disso é descartado ao carregar e ao arrastar a classe para a ficha. Agora
a classe de dados do item de classe é trocada, no `init`, por uma subclasse que
vai ao 20º (os cálculos continuam os do sistema). E no `ready` o Mestre ativo
completa os níveis 16 a 20 das classes já gravadas no mundo (fichas, itens
soltos, compêndios do mundo destrancados) copiando da classe de origem nos
compêndios dos módulos. Só preenche nível vazio; classe inventada pela mesa fica
como está; rodar de novo não muda nada (`module/niveis-altos.js`).

**Opções fora do menu (1.61).** Cinco opções que a mesa mantinha desligadas
saem das Configurações: as três da Ordem de Ação (usar, gravar no rastreador,
perguntar ao começar o combate), o Combate Cinematográfico de naves e o Ataque
automático nas armas (quem ataca é o QDV; o padrão desta passa a desligado,
para não duplicar o ataque num mundo novo). O código fica: voltar é trocar
`config: false` por `config: true` no registro da opção.

**Para todos, sem a opção (1.60).** Os rótulos do cartão de ataque do QDV
(Atacante, Alvo, D20, Total, Fórmula) perdem a sombra preta que o Foundry 13
põe em todo `dl dt` e que os borrava no balão claro. E as fichas não estreitam
além do ponto em que o layout do OD2 ainda cabe (personagem 820 px, ajudante
780, nave 720, ameaça 640); antes, a 620 px, cabeçalho e CA estouravam a
janela.

**Migração 1.57.** A correção das imagens das ameaças (1.55.1) passa a entrar
também nos compêndios do mundo que não estão trancados (os de campanha), e as
armas que já estavam no mundo perdem o ícone de arco quando são de fogo
(ícone novo) ou de arremesso (`throw.svg`). Só o Mestre ativo grava; rodar de
novo não muda nada.

**Retrato e token das ameaças (1.55).** Até a 1.54 as 59 ameaças do bestiário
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

**Os estados de dano (Cap. 7)**

Valem com ou sem o Qualidade de Vida, e para qualquer caminho que mude o PV — o
botão *Aplicar em (alvo)*, a automação de ataque, a cura e o número digitado na
ficha:

- o dano aplicado pelo módulo desconta a **Redução de Dano**: a da Ficha de
  Ameaça e a da mutação Tato (2). RD com condição ("6/FÍSICO", "IMUNE A
  ATAQUES FÍSICOS") pergunta se vale contra aquele dano;
- personagem em 0 PV fica **Inconsciente** (estável); abaixo de 0 continua
  inconsciente e está morrendo; nos Danos Mortais fica **Morto**, e o
  combatente, derrotado. Ameaça em 0 ou menos fica Morta e derrotada;
- a cada rodada nova, quem está abaixo de 0 e não estabilizou recebe (ele e o
  Mestre) um cartão com **Rolar JPF**: passar estabiliza, falhar custa 1d4 PV;
- os status são os do core, os mesmos do Qualidade de Vida, então as travas
  dele de atacar e mover continuam valendo.

**As opções do Qualidade de Vida numa mesa de Space Dragon**

| Opção | Recomendação |
|---|---|
| Automação de combate | Pode usar, com **Aplicar dano automático desligado**: ele trava o PV em 0, e o Space Dragon tem PV negativos, Danos Mortais e Redução de Dano. Os críticos dele são os do Old Dragon 2; use "Perguntar" e role a T7-4 e a T7-5 pelas macros do Space Dragon. |
| Gerenciador de efeitos | Recomendado: é como um monstro causa efeito. |
| Monstros carregam itens | Pode usar; a Ficha de Ameaça cede a aba de equipamento a ele. |
| Tomo de Magia, Gerador de pergaminhos, Gerador de tesouros, Gerador de personagens, Habilidades de classe e raça | Desligar: são magias, classes e tesouros do Old Dragon 2. |

**Monstros que causam efeitos**

Monte o efeito no gerenciador de efeitos do Qualidade de Vida, no próprio
monstro, com gatilho de ataque ou de dano e cópia para o alvo atingido.
Exemplos: o veneno que tira 1d6 PV por rodada durante 3 rodadas; o choque que
deixa o alvo paralisado por 1d4 rodadas. Quando o livro manda resistir com JP,
o jogador rola a JP pela ficha do Space Dragon (1d20 + mod ≥ JP) e o Mestre
mantém ou remove o efeito: as condicionais de JP do Qualidade de Vida comparam
no sentido do Old Dragon 2.

## Com o Heartbeat e o Health Estimate

Os dois leem os PV no caminho do D&D 5e (`system.attributes.hp`), e o Old
Dragon 2 os guarda em `system.hp` — daí o aviso "Heartbeat | HP Data Path
incorrect.". Ao abrir o mundo, o Mestre tem as opções deles acertadas sozinhas:

| módulo | opção | valor |
|---|---|---|
| Heartbeat | HP Data Path | `system.hp.value` |
| Heartbeat | Max HP Data Path | `system.hp.max` |
| Heartbeat | Additional Actor Types | inclui `monster` |
| Health Estimate | Hit Points Attribute Data Path | `actor.system.hp` |

Um caminho que o Mestre já tenha trocado para outra coisa é mantido.

## As porcentagens

Subjugar, furtividade, clonagem, aptidão tecnológica e a chance de poder mental
são `%`, e o OD2 não trabalha assim. Estão **como o livro as escreve** — o
módulo não converte, e elas se resolvem rolando percentual na mesa.

## Estrutura

```
tools/data/     o conteúdo — é AQUI que se edita
  onde-anotar.mjs onde cada atributo mora na ficha (convenção, não regra)
  atributos.mjs   as tabelas nativas T1-1..T1-6
  mutacoes.mjs    as 20 mutações e as subtabelas
  especies.mjs    Humano, Androide, Mutante
  regras.mjs      o journal
packs-src/      JSON legível — saída do build, entra no git para se diffar
spacedragon-module/   o que o Foundry carrega
```

```
npm install
npm run build       # tools/data → packs-src → LevelDB
npm test            # os testes, em paralelo (node tools/roda-testes.mjs --filtro nave roda só alguns)
npm run publicar    # build + testes + zip
```

`packs-src/` e os LevelDB **nunca na mão**: são saída do build. Os LevelDB e o
`spacedragon.zip` **não entram no git**: quem os gera é o build, local ou na
release.

## Como sai uma versão

1. Suba a versão em `spacedragon-module/module.json` e faça o commit.
2. Crie a release no GitHub com a tag `v<versão>` (ex.: `v1.27.0`) e as notas.
3. O workflow `.github/workflows/release.yml` confere que a tag bate com o
   `module.json`, roda o build e os testes, e anexa `spacedragon.zip` e
   `module.json` à release. O `download` do manifesto publicado aponta para o
   zip daquela versão, então dá para instalar uma versão antiga pela URL dela.

Se a tag não bater com a versão, a release fica sem os anexos e o workflow
acusa o erro. Todo push também roda o build completo em
`.github/workflows/testes.yml`.

## O livro, capítulo a capítulo

| Capítulo | Págs. | Estado |
|---|--:|---|
| 1 — Atributos | 9 | ✅ as seis tabelas T1-1 a T1-6 |
| 2 — Espécies | 15 | ✅ as três, com as 20 mutações |
| 3 — Classes | 24 | ✅ as quatro, com as 12 especializações |
| 4 — Subatributos | 6 | ✅ PV, CP, BA, JP, idiomas, Afiliação |
| 5 — Créditos e Equipamento | 10 | ✅ journal (T5-1 a T5-5) + 64 itens |
| 6 — Aventuras Espaciais | 10 | ✅ journal (gravidade, vácuo, transporte) |
| 7 — Combate e Danos | 16 | ✅ journal (Ordem de Ação, críticos, cura e morte) |
| 8 — Aparatos e Feitos Científicos | 34 | ✅ journal + 82 aparatos e feitos, por NT |
| 9 — Poderes Mentais | 41 | ✅ journal (anulação, contra-ataque e RM automáticos) + 112 poderes, da 1ª à 10ª Grandeza |
| 10 — Espaçonaves e Estações | 15 | ✅ journal (T10-1 a T10-7, combate espacial) |
| 11 — Seção do Mestre | 56 | ✅ journal + 61 criaturas + gerador de relíquias |

## Licença

Conteúdo em **CC BY-SA 3.0**, por obrigação da licença do livro-fonte. Código em
MIT. Nenhuma arte do livro. Ver [LICENSE.md](LICENSE.md).
