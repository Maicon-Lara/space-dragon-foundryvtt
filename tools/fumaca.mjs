/**
 * Teste de fumaça: o script do módulo CARREGA?
 *
 * ── POR QUE ISTO EXISTE ─────────────────────────────────────────────────────
 *
 * A v0.8.2 foi publicada com um `import { TESTES } from "./testes.js"` que o
 * `testes.js` não exportava. Isso é SyntaxError na resolução do módulo, e o
 * Foundry simplesmente NÃO CARREGA o esmodule inteiro — sem diálogo de erro,
 * sem nada na tela. O resultado foi uma ficha sem nenhum botão de rolagem e
 * travada no 15º nível, e o único sintoma visível era a ausência de sintoma.
 *
 * O `lang` continua funcionando nesse cenário, porque não depende de JS. Foi
 * justamente isso que disfarçou a falha: os rótulos certos na tela davam a
 * impressão de que o módulo estava vivo.
 *
 * Aqui o módulo é importado de verdade, com o mínimo do Foundry fingido, e o
 * gancho `ready` é executado. Qualquer erro de import, de nome exportado ou de
 * código de topo estoura o build.
 *
 * ⚠️ Não é substituto de testar na mesa: nada aqui prova que o seletor de CSS
 * casa com a ficha real. Prova que o módulo SOBE.
 *
 *     npm run fumaca
 */

import { i18n as i18nDeTeste } from "./lang-de-teste.mjs";

const niveisIniciais = Object.fromEntries(
  Array.from({ length: 15 }, (_, i) => [i + 1, `olddragon2e.levels.${i + 1}`])
);

// ── O mínimo do Foundry ─────────────────────────────────────────────────────
// Só o que o módulo toca no caminho de carga. `Hooks.once` roda o retorno na
// hora, que é o ponto: queremos executar o `ready` e ver o que ele faz.
const ganchos = [];
// `hookAtual` guarda em que gancho cada ficha foi registrada: no Foundry
// 13.351 o registro no `init` não enxerga a ficha do sistema (ver ficha.js).
let hookAtual = null;
globalThis.Hooks = {
  on: (nome, fn) => ganchos.push({ nome, fn }),
  once: (nome, fn) => { hookAtual = nome; try { return fn(); } finally { hookAtual = null; } },
};
// O modelo de dados do personagem, com os getters que o sistema define. É
// neste protótipo que o módulo troca a tabela de modificadores.
class FichaOD2 {
  // O sistema devolve os itens na ordem da coleção do ator, sem ordenar.
  get class_abilities() { return this._habilidades ?? []; }
  get mod_forca() { return od2(this.forca); }
  get mod_destreza() { return od2(this.destreza); }
  get mod_constituicao() { return od2(this.constituicao); }
  get mod_inteligencia() { return od2(this.inteligencia); }
  get mod_sabedoria() { return od2(this.sabedoria); }
  get mod_carisma() { return od2(this.carisma); }
  // Como o sistema: 10 + armadura equipada + Destreza (sem escudo nem extra).
  get ac_total() { return 10 + (this._armadura ?? 0) + this.mod_destreza; }
  // Como o sistema: JP da classe + bônus de espécie + modificador, e o
  // sistema passa com d20 MENOR OU IGUAL a isso.
  get jp() { return this._jp ?? 0; }
  get jpd_total() { return this.jp + (this.jpd_race_bonus ?? 0) + this.mod_destreza; }
  get jpc_total() { return this.jp + (this.jpc_race_bonus ?? 0) + this.mod_constituicao; }
  get jps_total() { return this.jp + (this.jps_race_bonus ?? 0) + this.mod_sabedoria; }
}
function od2(v) {
  if (v < 2) return -4;
  if (v < 4) return -3;
  if (v < 6) return -2;
  if (v < 9) return -1;
  if (v < 13) return 0;
  if (v < 15) return 1;
  if (v < 17) return 2;
  if (v < 19) return 3;
  return 4;
}
// A ficha do sistema, que o módulo procura no registro do Foundry para
// estender. O nome da classe importa: é por ele que ela é achada.
class OD2CharacterSheet {
  static get defaultOptions() { return { classes: ["olddragon2e", "sheet", "character"] }; }
}
// A ficha de monstro do sistema, que a Ficha de Ameaça estende.
class OD2MonsterSheet {
  static get defaultOptions() { return { classes: ["olddragon2e", "sheet", "monster"] }; }
}
const fichasRegistradas = [];
globalThis.CONFIG = {
  olddragon2e: { levels: niveisIniciais },
  sounds: {},
  Actor: {
    dataModels: { character: FichaOD2 },
    sheetClasses: {
      character: { "olddragon2e.OD2CharacterSheet": { cls: OD2CharacterSheet } },
      monster: { "olddragon2e.OD2MonsterSheet": { cls: OD2MonsterSheet } },
    },
  },
};
globalThis.foundry = {
  applications: { api: {} },
  utils: { mergeObject: (a, b) => ({ ...a, ...b }) },
  documents: {
    collections: {
      Actors: { registerSheet: (id, cls, cfg) => fichasRegistradas.push({ id, cls, cfg, gancho: hookAtual }) },
    },
  },
};
const opcoes = new Map();
globalThis.game = {
  // O lang DE VERDADE: o módulo traduz avisos, títulos e nomes de ficha por
  // `t()` (module/i18n.js), e o teste tem de ver o texto que o jogador vê.
  i18n: i18nDeTeste,
  settings: {
    register: (mod, chave, cfg) => opcoes.set(`${mod}.${chave}`, cfg.default),
    get: (mod, chave) => opcoes.get(`${mod}.${chave}`),
    set: (mod, chave, v) => opcoes.set(`${mod}.${chave}`, v),
  },
};
globalThis.ui = { notifications: { warn: () => {}, error: () => {} }, windows: {} };
globalThis.Roll = class { async evaluate() { this.total = 1; return this; } };
globalThis.ChatMessage = { getSpeaker: () => ({}), create: async () => {} };
globalThis.FormDataExtended = class { constructor() { this.object = {}; } };

// O tema marca o <body>. Um dublê de classList basta para provar que ele liga
// e desliga sem depender de gancho de render.
const classes = new Set();
globalThis.document = {
  body: {
    classList: {
      toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)),
      contains: (c) => classes.has(c),
    },
  },
};

await import("../spacedragon-module/module/spacedragon.js");

// Os painéis só desenham na ficha do módulo — trocar para a do Old Dragon 2
// devolve o sistema puro. Os testes abaixo precisam, portanto, de um app que
// SEJA a ficha do módulo.
const FichaSD = fichasRegistradas.find((f) => f.id === "spacedragon")?.cls;
const appSD = (ator) => {
  if (!FichaSD) throw new Error("a ficha Space Dragon não foi registrada");
  const app = new FichaSD();
  app.actor = ator;
  return app;
};

// ── O que o `ready` tinha de ter feito ──────────────────────────────────────
const falhas = [];

const api = globalThis.game.spacedragon;
if (!api) falhas.push("game.spacedragon não foi criado");
else {
  for (const m of ["teste", "rolar", "preparar", "TESTES"]) {
    if (!api[m]) falhas.push(`game.spacedragon.${m} está faltando`);
  }
  if (Array.isArray(api.TESTES) && !api.TESTES.length) falhas.push("TESTES veio vazio");
}

/* ── O TEMA DE CORES SAIU DO MÓDULO ──────────────────────────────────────
 *
 * Esta asserção exigia que o módulo marcasse o `<body>` com a própria classe
 * de tema. Ela fazia sentido enquanto havia um tema: o módulo pintava a ficha,
 * os cartões e os painéis com uma paleta própria.
 *
 * A mesa pediu o contrário — que o visual volte a ser o do sistema, e que só a
 * TIPOGRAFIA seja nossa. Sem cores, não há o que marcar no body, e a classe
 * viraria um gancho de CSS que ninguém usa.
 *
 * O que ficou no lugar: o módulo NÃO pode voltar a pintar o body sem que
 * alguém decida isso de novo.
 */
if (classes.has("spacedragon-tema")) {
  falhas.push(
    "o módulo voltou a marcar o <body> com a classe de tema — as cores saíram " +
    "na 1.26.0, e só a tipografia é nossa agora"
  );
}

const niveis = Object.keys(CONFIG.olddragon2e.levels).map(Number);
const teto = Math.max(...niveis);
if (teto !== 20) falhas.push(`o seletor de nível parou no ${teto}º, devia ir ao 20º`);

// A Ficha de Nave tem de estar registrada: foi ela que sumiu quando um passo
// anterior do `ready` caiu, e com ela o botão de criar nave.
if (!fichasRegistradas.some((f) => f.cfg?.label === "Ficha de Nave (Space Dragon)")) {
  falhas.push("a Ficha de Nave não foi registrada no ready");
}

if (!ganchos.some((g) => g.nome === "renderOD2CharacterSheet")) {
  falhas.push("ninguém se registrou em renderOD2CharacterSheet");
}

if (falhas.length) {
  for (const f of falhas) console.error(`  ✘ ${f}`);
  process.exit(1);
}

console.log(
  `  ✔ fumaça: módulo carrega, ${api.TESTES.length} testes na API, ` +
  `nível até o ${teto}º, ${ganchos.length} gancho(s) registrado(s)`
);

// ── A injeção acha as habilidades na ficha? ─────────────────────────────────
//
// O HTML abaixo é o que o template do olddragon2e produz para a aba de Classe
// (templates/partials/tabs/character-tab-class.hbs, sistema 2.6.0). Se o
// sistema mudar essa marcação, este teste quebra — que é exatamente o aviso
// que faltou quando a injeção parou de achar as habilidades em silêncio.
import { monta } from "./dom-minimo.mjs";

const FICHA = `
<div class="character-tab-class">
  <div class="class-abilities">
    <ol class="item-list">
      <li class="item" data-item-id="aaa">
        <div class="ability">
          <span class="ability-level">1</span>
          <span><strong>Talentos de Gatuno</strong>:</span>
        </div>
        <p>Seis talentos, cada um com progressao propria.</p>
      </li>
      <li class="item" data-item-id="bbb">
        <div class="ability">
          <span class="ability-level">1</span>
          <span><strong>Nao Existe Este Poder</strong>:</span>
        </div>
      </li>
    </ol>
  </div>
</div>`;

const raiz = monta(FICHA);
const ator = {
  type: "character",
  name: "Cobaia",
  system: { class: { name: "Sabotador — Gatuno" }, level: 7, destreza: 16, inteligencia: 14 },
};

const render = ganchos.find((g) => g.nome === "renderOD2CharacterSheet");
render.fn(appSD(ator), raiz);

const botoes = raiz.querySelectorAll(".sd-rolar");
const chaves = botoes.map((b) => b.dataset.teste);
const esperadas = api.TESTES.filter((t) => t.habilidade === "Talentos de Gatuno").map((t) => t.chave);

const problemas = [];
if (!botoes.length) problemas.push("nenhum botão foi injetado na ficha de brinquedo");
if (chaves.join() !== esperadas.join()) {
  problemas.push(`botões errados: ${chaves.join(", ") || "(nenhum)"} — esperava ${esperadas.join(", ")}`);
}
// O poder sem teste não pode receber nada.
const intruso = raiz.querySelectorAll(".item").find(
  (li) => li.querySelector(".ability strong")?.textContent === "Nao Existe Este Poder"
);
if (intruso?.querySelector(".spacedragon-testes")) {
  problemas.push("injetou num poder que não tem teste nenhum");
}
// Rodar duas vezes não pode duplicar.
render.fn(appSD(ator), raiz);
if (raiz.querySelectorAll(".sd-rolar").length !== botoes.length) {
  problemas.push("renderizar duas vezes duplicou os botões");
}
// Os alvos têm de vir CALCULADOS, não copiados da tabela.
//
// Gatuno de 7º nível, T3-5: sabotagem 45%, escalar 86%, furtividade 50%,
// furtar 50%, percepção 1-3. Destreza 16 dá +15% e Ciência 14 dá +10% de
// aptidão tecnológica — lidos à mão nas T1-2 e T1-5 do Aprimorado.
const alvos = raiz.querySelectorAll(".sd-alvo").map((n) => n.textContent.trim());
const esperados = ["55%", "86%", "65%", "65%", "1–3"];
if (alvos.join(" ") !== esperados.join(" ")) {
  problemas.push(`alvos ${alvos.join(" ")} — esperava ${esperados.join(" ")}`);
}

if (problemas.length) {
  for (const p of problemas) console.error(`  ✘ ${p}`);
  process.exit(1);
}
console.log(`  ✔ injeção: ${botoes.length} botões no poder certo (${chaves.join(", ")}), alvos ${alvos.join(" ")}`);

// ── A tabela de modificadores virou a do Space Dragon? ──────────────────────
//
// Os valores abaixo saem das T1-1 a T1-6 do Aprimorado, lidos à mão. O contraste
// com o Old Dragon 2 é o ponto: Constituição 9 dá 0 lá e -1 aqui, e Destreza 29
// nem existe na escala de lá.
// `parent` é o ator, e é nele que mora a escolha de ficha. Sem a flag, o
// personagem usa a ficha do sistema e DEVE continuar na escala do Old Dragon 2.
const atributos = { forca: 9, destreza: 29, constituicao: 9, inteligencia: 17, sabedoria: 1, carisma: 13 };
const ficha = Object.assign(new CONFIG.Actor.dataModels.character(), atributos, {
  parent: { flags: { core: { sheetClass: "spacedragon.SDCharacterSheet" } } },
});
const fichaOD2 = Object.assign(new CONFIG.Actor.dataModels.character(), atributos, {
  parent: { flags: { core: { sheetClass: "olddragon2e.OD2CharacterSheet" } } },
});

const ESPERADO = {
  mod_forca: -1,          // T1-1, faixa 8-9
  mod_destreza: 9,        // T1-2, faixa 28-29 — fora da escala do OD2
  mod_constituicao: -1,   // T1-3, faixa 8-9. O OD2 daria 0
  mod_inteligencia: 15,   // T1-5 aptidão tecnológica, faixa 16-17, em %
  mod_sabedoria: -5,      // T1-4 proteção mental, valor 1
  mod_carisma: 5,         // T1-6 ajuste de reação, faixa 12-13, em %
};

const erros = [];
for (const [campo, valor] of Object.entries(ESPERADO)) {
  if (ficha[campo] !== valor) erros.push(`${campo} deu ${ficha[campo]}, esperava ${valor}`);
}

// ⚠️ O personagem que NÃO é do Space Dragon fica na escala do Old Dragon 2,
// mesmo com a emenda instalada. É isto que permite os dois módulos no mesmo
// mundo: o Jedi ao lado não é contaminado.
if (fichaOD2.mod_constituicao !== 0) {
  erros.push(`sem a ficha do módulo, Constituição 9 deu ${fichaOD2.mod_constituicao} — devia ser 0, a escala do OD2`);
}
if (fichaOD2.mod_destreza !== 4) {
  erros.push(`sem a ficha do módulo, Destreza 29 deu ${fichaOD2.mod_destreza} — devia ser 4, o teto do OD2`);
}

// E desligar a opção tem de devolver o sistema ao que ele era.
const { aplicarModificadores } = await import("../spacedragon-module/module/atributos.js");
aplicarModificadores(false);
if (ficha.mod_constituicao !== 0) {
  erros.push(`desligar não restaurou o OD2: Constituição 9 deu ${ficha.mod_constituicao}, esperava 0`);
}
aplicarModificadores(true);

// ── O CP como o livro: vestes + Destreza + bônus por nível (T4-1) ──
// Vestes médias, proteção 12, entram com +2. Destreza 29 dá +9 na escala do
// Space Dragon. No 8º nível a T4-1 dá +2: CP = 12 + 9 + 2 = 23. O personagem
// de Old Dragon 2 não ganha bônus de nível: 10 + 2 + 4 = 16.
Object.assign(ficha, { _armadura: 2, level: 8 });
Object.assign(fichaOD2, { _armadura: 2, level: 8 });
if (ficha.ac_total !== 23) erros.push(`CP no 8º com vestes médias e Destreza 29 deu ${ficha.ac_total}, esperava 23 (12 + 9 + 2)`);
if (fichaOD2.ac_total !== 16) erros.push(`o personagem de OD2 ganhou bônus de CP: ${fichaOD2.ac_total}, esperava 16`);
const { bonusDeCP } = await import("../spacedragon-module/module/atributos.js");
const T4_1 = [[1, 0], [3, 0], [4, 1], [7, 1], [8, 2], [11, 2], [12, 3], [15, 3], [16, 4], [19, 4], [20, 5]];
for (const [nivel, bonus] of T4_1) {
  if (bonusDeCP(nivel) !== bonus) erros.push(`T4-1: nível ${nivel} deu +${bonusDeCP(nivel)}, esperava +${bonus}`);
}

// ── Nave não tem atributo: os modificadores valem 0 ──
// Os campos nascem em 0 no sistema, e 0 na escala do Space Dragon é −5 (e −25%
// em Ciência e Comunicação). Toda nave perdia 5 de CP, de BA e de JPR.
{
  const zerados = { forca: 0, destreza: 0, constituicao: 0, inteligencia: 0, sabedoria: 0, carisma: 0 };
  const naveFicha = Object.assign(new CONFIG.Actor.dataModels.character(), zerados, {
    parent: { flags: { core: { sheetClass: "spacedragon.NaveSheet" } } },
  });
  const navePelaFlag = Object.assign(new CONFIG.Actor.dataModels.character(), zerados, {
    parent: { flags: { spacedragon: { nave: { tipo: "caca" } } } },
  });
  for (const [nome, n] of [["pela ficha", naveFicha], ["pela flag do tipo", navePelaFlag]]) {
    for (const m of ["mod_forca", "mod_destreza", "mod_constituicao", "mod_inteligencia", "mod_sabedoria", "mod_carisma"]) {
      if (n[m] !== 0) erros.push(`nave (${nome}) com ${m} = ${n[m]}, devia ser 0 — nave não tem atributo`);
    }
  }
  const pessoa = Object.assign(new CONFIG.Actor.dataModels.character(), zerados, {
    parent: { flags: { core: { sheetClass: "spacedragon.SDCharacterSheet" } } },
  });
  if (pessoa.mod_destreza === 0) erros.push("o zero da nave vazou para personagem: Destreza 0 devia dar a pior faixa");
}

// ── As mutações do Mutante chegam aos getters ──
// Força 9 com Atributo Ampliado (+3) tem de dar o modificador de Força 12, e
// Intelecto 17 com Mente Simplificada (teto 10) o de Intelecto 10 — sem que
// o campo mude. Sexto Sentido ampliado soma +2 no CP.
{
  const mutante = (aprimoramento, degeneracao, extra = {}) => {
    const m = Object.assign(new CONFIG.Actor.dataModels.character(), atributos, extra);
    const opcoes = (lado) => ({ variable_construction: { available_options: [] }, lado });
    m.variable_construction_selections = { apr: [{ key: aprimoramento }], deg: [{ key: degeneracao }] };
    m.parent = {
      flags: { core: { sheetClass: "spacedragon.SDCharacterSheet" } },
      system: m,
      items: new Map([
        ["apr", { name: "Aprimoramento", flags: {}, system: opcoes("aprimoramento") }],
        ["deg", { name: "Degeneração", flags: {}, system: opcoes("degeneracao") }],
      ]),
    };
    return m;
  };
  const referencia = (extra) => Object.assign(new CONFIG.Actor.dataModels.character(), atributos, extra, {
    parent: { flags: { core: { sheetClass: "spacedragon.SDCharacterSheet" } } },
  });

  const a = mutante("08-forca-3", "03-mente-simplificada", { sabedoria: 17 });
  if (a.mod_forca !== referencia({ forca: 12 }).mod_forca) {
    erros.push(`Força 9 + Atributo Ampliado deu mod ${a.mod_forca}, esperava o de Força 12 (${referencia({ forca: 12 }).mod_forca})`);
  }
  if (a.forca !== 9) erros.push(`a mutação alterou o campo de Força: ${a.forca}`);
  if (a.mod_sabedoria !== referencia({ sabedoria: 10 }).mod_sabedoria) {
    erros.push(`Intelecto 17 + Mente Simplificada deu mod ${a.mod_sabedoria}, esperava o de Intelecto 10`);
  }

  const b = mutante("07-sexto-sentido", "08-forca-3", { _armadura: 2, level: 8 });
  const semMutacao = referencia({ _armadura: 2, level: 8 });
  if (b.ac_total !== semMutacao.ac_total + 2) {
    erros.push(`Sexto Sentido deu CP ${b.ac_total}, esperava ${semMutacao.ac_total + 2} (+2 sobre o mesmo personagem sem mutação)`);
  }
}

if (erros.length) {
  for (const e of erros) console.error(`  ✘ ${e}`);
  process.exit(1);
}
console.log("  ✔ modificadores: escala do Space Dragon só em quem usa a ficha dele, e reversível; CP com o bônus da T4-1; mutações do Mutante no atributo efetivo e no CP");

// ── Danos Mortais no PV, e a Economia virou Créditos? ─────────────────────
//
// A marcação abaixo é a do character-sheet.hbs do olddragon2e 2.6.0: a linha de
// Pontos de Vida com Atual e Total, e a caixa de Economia com as três moedas.
//
// A versão anterior punha os dois juntos numa caixa sem título, e ficou órfã na
// tela: mais alta que as vizinhas e sem dizer o que era. Agora cada um vai para
// onde pertence, e o teste exige os dois lugares.
const CABECALHO = `
<div class="header">
  <div class="hp">
    <label class="font-bold">PV | Pontos de Vida</label>
    <div class="hp-values">
      <div class="hp-value"><input name="system.hp.value" type="text" value="10"></div>
      <div class="hp-value"><input name="system.hp.max" type="text" value="10"></div>
    </div>
  </div>
  <div class="economy border">
    <label class="font-bold">Economia</label>
    <div class="currency">
      <div class="gp"><input name="system.economy.gp" type="text" value="120"></div>
      <div class="sp"><input name="system.economy.sp" type="text" value="0"></div>
      <div class="cp"><input name="system.economy.cp" type="text" value="0"></div>
    </div>
  </div>
</div>`;

const cab = monta(CABECALHO);
// Constituição 9 → faixa 8-9 → morre em -9. O Old Dragon 2 mataria em -10 fixo.
const atorCab = {
  type: "character",
  name: "Cobaia",
  isOwner: true,
  system: { class: { name: "Gatuno" }, level: 1, constituicao: 9, economy: { gp: 120 } },
  update: async () => {},
};

const trocaCab = ganchos.filter((g) => g.nome === "renderOD2CharacterSheet");
for (const g of trocaCab) g.fn(appSD(atorCab), cab);

const falhasCab = [];

// Danos Mortais entra como TERCEIRA caixa de PV, herdando o visual das outras.
const caixasPV = cab.querySelectorAll(".hp-values .hp-value");
if (caixasPV.length !== 3) falhasCab.push(`${caixasPV.length} caixas de PV, esperava 3`);
const mortais = cab.querySelector(".spacedragon-mortais input")?.atributos.value;
if (mortais !== "-9") falhasCab.push(`danos mortais deu ${mortais}, esperava -9 para Constituição 9`);
const rotuloMortais = cab.querySelector(".spacedragon-mortais label")?.textContent.trim();
if (rotuloMortais !== "Mortais") falhasCab.push(`o rótulo ficou "${rotuloMortais}"`);

// A Economia vira Créditos, COM moldura — é ela que iguala a caixa às vizinhas.
const economia = cab.querySelector(".economy");
if (!economia?.classList.contains("border")) falhasCab.push("a caixa de Créditos ficou sem moldura");
const tituloCR = economia?.querySelector("label")?.textContent.trim();
if (tituloCR !== "CR | Créditos") falhasCab.push(`o título ficou "${tituloCR}"`);
const cr = cab.querySelector(".sd-creditos input");
if (cr?.atributos.name !== "system.economy.gp") falhasCab.push("os créditos não gravam em system.economy.gp");
if (cr?.atributos.value !== "120") falhasCab.push(`créditos vieram ${cr?.atributos.value}, esperava 120`);
if (cab.querySelectorAll(".sp").length || cab.querySelectorAll(".cp").length) {
  falhasCab.push("prata ou cobre sobreviveram à troca");
}

// Rodar de novo não pode duplicar nem desfazer.
for (const g of trocaCab) g.fn(appSD(atorCab), cab);
if (cab.querySelectorAll(".spacedragon-mortais").length !== 1) falhasCab.push("renderizar duas vezes duplicou os Danos Mortais");
if (cab.querySelectorAll(".sd-creditos").length !== 1) falhasCab.push("renderizar duas vezes duplicou os Créditos");

if (falhasCab.length) {
  for (const f of falhasCab) console.error(`  ✘ ${f}`);
  process.exit(1);
}
console.log("  ✔ cabeçalho: Danos Mortais −9 como 3ª caixa de PV, e Créditos com moldura e título");

// ── A 10ª Grandeza para de cair no 1º círculo? ─────────────────────────────
//
// A ficha do OD2 monta os círculos de 1 a 9 e joga o resto no 1º, sem erro
// nenhum: um "Universo mental" de 10ª apareceria listado entre os poderes mais
// fracos, e ninguém percebe até a mesa.
//
// O dublê abaixo imita o getData do sistema: nove faixas e o mesmo fallback.
class FichaFalsa {
  constructor(itens) { this.actor = { items: itens }; }
  async getData() {
    const grade = {};
    for (let i = 1; i <= 9; i += 1) grade[i] = { circle: i, spells: [] };
    for (const m of this.actor.items.filter((i) => i.type === "spell")) {
      const c = parseInt(m.system.arcane, 10);
      (grade[c] ?? grade[1]).spells.push(m);
    }
    return { spell_by_circle: grade };
  }
}
FichaFalsa.prototype.constructor = FichaFalsa;
Object.defineProperty(FichaFalsa, "name", { value: "OD2CharacterSheet" });

const poder = (nome, g) => ({ type: "spell", name: nome, system: { arcane: String(g) } });
const itens = [poder("Telepatia", 1), poder("Universo mental", 10), poder("Morte cerebral", 10)];
itens.filter = Array.prototype.filter.bind(itens);

CONFIG.Actor.sheetClasses = { character: { "olddragon2e.OD2CharacterSheet": { cls: FichaFalsa } } };

// Antes: os dois de 10ª caem no 1º junto com a Telepatia.
const antes = await new FichaFalsa(itens).getData();
if (antes.spell_by_circle[1].spells.length !== 3) {
  console.error("  ✘ o dublê não reproduz o fallback do sistema");
  process.exit(1);
}

const { ligarGrandezas } = await import("../spacedragon-module/module/poderes.js");
ligarGrandezas();

const depois = await new FichaFalsa(itens).getData();
const problemas10 = [];
if (!depois.spell_by_circle[10]) problemas10.push("a 10ª Grandeza não existe na grade");
if (depois.spell_by_circle[1]?.spells.length !== 1) {
  problemas10.push(`o 1º círculo ficou com ${depois.spell_by_circle[1]?.spells.length} poderes, esperava 1`);
}
if (depois.spell_by_circle[10]?.spells.length !== 2) {
  problemas10.push(`a 10ª ficou com ${depois.spell_by_circle[10]?.spells.length} poderes, esperava 2`);
}
if (Object.keys(depois.spell_by_circle).length !== 10) {
  problemas10.push(`a grade tem ${Object.keys(depois.spell_by_circle).length} faixas, esperava 10`);
}

if (problemas10.length) {
  for (const p of problemas10) console.error(`  ✘ ${p}`);
  process.exit(1);
}
console.log("  ✔ grandezas: a grade vai à 10ª, e os poderes de 10ª saíram do 1º círculo");

// ── A ordem de ação sobe, e a rodada tem duração ───────────────────────────
//
// Age primeiro o MENOR resultado, que é o contrário da iniciativa do Old
// Dragon 2 e o contrário do que qualquer um espera ao ler o código. Um `sort`
// invertido por descuido passaria despercebido: a lista continuaria ordenada,
// só que ao contrário.
const { abrirOrdem } = await import("../spacedragon-module/module/ordem.js");

// Dados fixos: 1d4 sempre 3, 1d12 sempre 3 — os dados nao decidem o teste, as
// tres formas da T7-2 decidem.
globalThis.Roll = class {
  constructor(f) { this.formula = f; }
  async evaluate() { this.total = 3; return this; }
};

const cartoes = [];
globalThis.ChatMessage = { getSpeaker: () => ({}), create: async (m) => cartoes.push(m) };

globalThis.foundry.applications.api = {
  DialogV2: {
    async wait({ buttons }) {
      // Simula a mesa preenchendo tres linhas, uma de cada tipo da T7-2.
      const form = {
        nome0: "Faca",      modo0: "ataque",    valor0: "1d4",
        nome1: "Aparato",   modo1: "aparato",   valor1: "7",
        nome2: "Corrida",   modo2: "movimento", valor2: "4",
        nome3: "", nome4: "", nome5: "",
      };
      return buttons.find((b) => b.action === "ok").callback(null, { form: { __dados: form } });
    },
  },
};
globalThis.FormDataExtended = class {
  constructor(f) { this.object = f.__dados; }
};

const res = await abrirOrdem(6);
const probOrdem = [];
if (!res) probOrdem.push("a janela não devolveu nada");
else {
  const nomes = res.combatentes.map((c) => c.nome);
  // Faca: 1d4 deu 3. Aparato: NT 7. Corrida: 10 - 4 = 6.
  // Crescente: Faca (3), Corrida (6), Aparato (7).
  if (nomes.join(" < ") !== "Faca < Corrida < Aparato") {
    probOrdem.push(`ordem saiu "${nomes.join(" < ")}", esperava "Faca < Corrida < Aparato"`);
  }
  if (res.duracao !== 14) probOrdem.push(`rodada durou ${res.duracao}s, esperava 14 (o maior, 7, vezes 2)`);
  if (!cartoes.length) probOrdem.push("nenhum cartão foi para o chat");
}

if (probOrdem.length) {
  for (const p of probOrdem) console.error(`  ✘ ${p}`);
  process.exit(1);
}
console.log(`  ✔ ordem de ação: crescente (${res.combatentes.map((c) => `${c.nome} ${c.n}`).join(", ")}), rodada de ${res.duracao}s`);

/* ── O TEMA DE CORES SAIU ──────────────────────────────────────────────────
 *
 * Aqui havia um bloco que ligava e desligava o tema do módulo e conferia que
 * todo o CSS ficava sob a classe do `<body>`, para quem desligasse voltar à
 * ficha original.
 *
 * Ele existia porque o módulo tinha paleta própria. A mesa pediu o contrário:
 * o visual volta a ser o do sistema, e só a TIPOGRAFIA é nossa. Sem cores não
 * há tema para ligar, e a folha `tema.css` foi apagada.
 *
 * O que ficou no lugar é a guarda inversa — que o módulo não volte a pintar
 * sem que alguém decida isso de novo. Ela está lá em cima, na checagem do
 * `<body>`.
 */


// ── As habilidades de classe saem em ordem de nível? ──────────────────────
const { ordenarHabilidades } = await import("../spacedragon-module/module/atributos.js");
const hab = (nome, level, sort) => ({ name: nome, sort, system: { level } });
const fichaOrdem = Object.assign(new CONFIG.Actor.dataModels.character(), {
  _habilidades: [
    hab("Ataques Múltiplos", 7, 0),
    hab("Pilotar Naves", 1, 10),
    hab("Desarmar e Subjugar", 1, 20),
    hab("Dano Crítico", 1, 30),
  ],
});
// O gancho `ready` do módulo já rodou na importação, então o getter JÁ está
// trocado aqui. Para provar que o dublê reproduz o problema, a ordem crua é
// medida numa classe virgem.
class FichaCrua { get class_abilities() { return this._habilidades ?? []; } }
const crua = Object.assign(new FichaCrua(), { _habilidades: fichaOrdem._habilidades });
if (crua.class_abilities[0].name !== "Ataques Múltiplos") {
  console.error("  ✘ o dublê não reproduz a ordem crua do sistema");
  process.exit(1);
}
ordenarHabilidades(true);
const ordem = fichaOrdem.class_abilities.map((h) => `${h.system.level}:${h.name}`);
const esperadaOrdem = ["1:Pilotar Naves", "1:Desarmar e Subjugar", "1:Dano Crítico", "7:Ataques Múltiplos"];
if (ordem.join(" ") !== esperadaOrdem.join(" ")) {
  console.error(`  ✘ ordem saiu ${ordem.join(", ")}`);
  console.error(`    esperava  ${esperadaOrdem.join(", ")}`);
  process.exit(1);
}
console.log("  ✔ habilidades: ordenadas por nível, desempatando pela ordem do livro");

// ── O orçamento de alcance mental ──────────────────────────────────────────
//
// Os valores saem da T3-6 e da T1-4 do Aprimorado, lidos à mão. O caso que
// importa é a GRANDEZA LIMITE: a coluna traz um traço nos níveis em que ela não
// sobe, e o traço NÃO pode zerar o limite — ele fica no último valor preenchido.
const mental = await import("../spacedragon-module/module/mental.js");

const mentalico = (nivel, intelecto, gasto = 0) => ({
  type: "character",
  system: { class: { name: "Mentálico" }, level: nivel, sabedoria: intelecto },
  getFlag: () => gasto,
});

const CASOS_MENTAL = [
  // nível, Intelecto, gasto → total, restante, limite
  [1, 10, 0, 1, 1, 1, "1º nível: 1% da T3-6, Intelecto 10-11 não soma, 1ª Grandeza"],
  [4, 10, 0, 6, 6, 2, "4º nível: 6%. A grandeza subiu no 3º e o 4º traz traço — fica na 2ª"],
  [10, 16, 12, 39, 27, 5, "10º nível: 36% + 3% do Intelecto 16-17. Gastou 12, restam 27. 5ª Grandeza"],
  [20, 29, 0, 159, 159, 10, "20º nível: 150% + 9% do topo do Intelecto. 10ª Grandeza"],
];

const probMental = [];
for (const [nivel, intel, gasto, total, restante, limite, porque] of CASOS_MENTAL) {
  const o = mental.orcamento(mentalico(nivel, intel, gasto));
  if (o.total !== total) probMental.push(`nível ${nivel}: total ${o.total}%, esperava ${total}% — ${porque}`);
  if (o.restante !== restante) probMental.push(`nível ${nivel}: restante ${o.restante}%, esperava ${restante}%`);
  if (o.limite !== limite) probMental.push(`nível ${nivel}: limite ${o.limite}ª, esperava ${limite}ª — ${porque}`);
}

// A injeção: o painel entra, a Grandeza dentro do limite ganha custo e a de
// fora apaga em vez de virar botão.
const ABA = `
<div class="character-tab-spells">
  <div class="spell">
    <div class="circle">3º Grandeza</div>
    <ol class="item-list"><li class="item" data-item-id="a"></li></ol>
    <div class="circle">9º Grandeza</div>
    <ol class="item-list"><li class="item" data-item-id="b"></li></ol>
  </div>
</div>`;
const abaDom = monta(ABA);
const atorMental = {
  ...mentalico(10, 16, 0),
  name: "Cobaia",
  items: { find: () => null, filter: () => [] },
};
for (const g of ganchos.filter((x) => x.nome === "renderOD2CharacterSheet")) g.fn(appSD(atorMental), abaDom);

if (!abaDom.querySelector(".spacedragon-mental")) probMental.push("o painel não foi injetado");
const custos = abaDom.querySelectorAll(".sd-custo").map((n) => n.textContent.trim());
if (custos[0] !== "custa 3%") probMental.push(`a 3ª Grandeza diz "${custos[0]}", esperava "custa 3%"`);
if (!/acima/.test(custos[1] ?? "")) probMental.push(`a 9ª Grandeza devia estar acima do limite de um mentálico de 10º`);
if (abaDom.querySelectorAll(".sd-usar").length !== 1) {
  probMental.push(`${abaDom.querySelectorAll(".sd-usar").length} botões de usar, esperava 1 — só a Grandeza dentro do limite`);
}
if (!abaDom.querySelectorAll(".sd-apagado").length) probMental.push("o poder acima do limite não apagou");

if (probMental.length) {
  for (const p of probMental) console.error(`  ✘ ${p}`);
  process.exit(1);
}
console.log(`  ✔ alcance mental: ${CASOS_MENTAL.length} orçamentos conferem, e só a Grandeza dentro do limite vira botão`);

// ── A ficha Space Dragon aparece no seletor, e a do sistema fica intocada? ──
//
// Todo ator tem um botão "Sheet" no cabeçalho da janela. Registrar ali faz a
// escolha ser POR PERSONAGEM, e trocar de volta para a do Old Dragon 2 tem de
// devolver o sistema PURO — se o módulo continuar desenhando em cima dela, a
// opção não serve para nada.
const probFicha = [];

const registro = fichasRegistradas.find((f) => f.id === "spacedragon");
if (!registro) probFicha.push("a ficha Space Dragon não foi registrada");
else {
  if (registro.cfg?.label !== "Ficha Space Dragon") probFicha.push(`rótulo "${registro.cfg?.label}"`);
  if (!registro.cfg?.types?.includes("character")) probFicha.push("não foi registrada para personagem");
  // Padrão pela opção "Fichas Space Dragon como padrão", que vem ligada: numa
  // mesa de Space Dragon ninguém marca ator por ator. A mesa mista desliga.
  // (Antes era sempre não-padrão — e, como no Foundry 13.351 a ficha nem
  // chegava a ser registrada, ninguém percebia. Ver ficha.js.)
  if (registro.cfg?.makeDefault !== opcoes.get("spacedragon.fichasPadrao")) probFicha.push("a ficha não seguiu a opção de padrão do mundo");
  const classes = registro.cls.defaultOptions?.classes ?? [];
  if (!classes.includes("spacedragon-ficha")) probFicha.push(`classes ${classes.join(" ")} sem a marca do módulo`);
  // Herda a ficha do sistema, e por isso herda o template: o módulo não mantém
  // cópia de template nenhum.
  if (!(registro.cls.prototype instanceof OD2CharacterSheet)) {
    probFicha.push("a ficha do módulo não estende a do sistema");
  }
}

// Com a ficha do sistema escolhida, nada é desenhado.
const abaSistema = monta(FICHA);
const atorSistema = {
  type: "character",
  name: "Cobaia",
  system: { class: { name: "Sabotador — Gatuno" }, level: 7, destreza: 16, inteligencia: 14 },
};
const appSistema = new OD2CharacterSheet();
appSistema.actor = atorSistema;
for (const g of ganchos.filter((x) => x.nome === "renderOD2CharacterSheet")) g.fn(appSistema, abaSistema);
if (abaSistema.querySelectorAll(".sd-rolar").length) {
  probFicha.push("o módulo desenhou em cima da ficha do Old Dragon 2");
}

// Com a ficha do módulo, desenha.
const abaModulo = monta(FICHA);
const appModulo = new registro.cls();
appModulo.actor = atorSistema;
for (const g of ganchos.filter((x) => x.nome === "renderOD2CharacterSheet")) g.fn(appModulo, abaModulo);
const botoesFicha = abaModulo.querySelectorAll(".sd-rolar").length;
if (botoesFicha !== 5) probFicha.push(`${botoesFicha} botões na ficha do módulo, esperava 5`);

if (probFicha.length) {
  for (const p of probFicha) console.error(`  ✘ ${p}`);
  process.exit(1);
}
console.log('  ✔ ficha: "Ficha Space Dragon" no seletor, padrão pela opção do mundo, e a do sistema fica intocada');

// ── Um suplemento que renomeia as classes é reconhecido pela flag? ─────────
//
// O Star Wars para Space Dragon chama o Mentálico de "Sensível à Força" e os
// Talentos de Gatuno de "Talentos de Operativo", sem mudar um número. A flag
// no item diz ao módulo o que é o quê — e uma classe de OUTRO módulo que só
// tenha o mesmo nome (o "Veterano" do Star Dragon, que é Old Dragon 2) não
// pode ser confundida com nada.
const { chassiDe, habilidadeDe } = await import("../spacedragon-module/module/chassi.js");
const probChassi = [];

const comClasse = (cls) => ({ system: { class: cls } });
const CASOS_CHASSI = [
  [{ name: "Guardião — Sensível à Força", flags: { spacedragon: { chassi: "Mentálico" } } }, "Mentálico", "a flag manda"],
  [{ name: "Emissário — Cosmonauta" }, "Cosmonauta", "sem flag, vale o fim do nome"],
  [{ name: "Veterano" }, "Veterano", "o Veterano do Star Dragon não vira Cosmonauta por engano"],
];
for (const [cls, esperado, porque] of CASOS_CHASSI) {
  const obtido = chassiDe(comClasse(cls));
  if (obtido !== esperado) probChassi.push(`"${cls.name}" deu "${obtido}", esperava "${esperado}" — ${porque}`);
}

// O orçamento mental de um Sensível à Força é o de um Mentálico.
const sensivel = {
  type: "character",
  system: {
    class: { name: "Sensível à Força", flags: { spacedragon: { chassi: "Mentálico" } } },
    level: 10, sabedoria: 16,
  },
  getFlag: () => 0,
};
const oSensivel = mental.orcamento(sensivel);
if (oSensivel.total !== 39) probChassi.push(`Sensível à Força de 10º com Intelecto 16: ${oSensivel.total}%, esperava 39% como o Mentálico`);

// "Talentos de Operativo" ganha os botões de "Talentos de Gatuno".
const operativo = {
  type: "character",
  name: "Cobaia",
  system: { class: { name: "Operativo", flags: { spacedragon: { chassi: "Gatuno" } } }, level: 7, destreza: 16, inteligencia: 14 },
  items: [{ type: "class_ability", name: "Talentos de Operativo", flags: { spacedragon: { habilidade: "Talentos de Gatuno" } } }],
};
if (habilidadeDe(operativo, "Talentos de Operativo") !== "Talentos de Gatuno") {
  probChassi.push("a flag de habilidade não foi lida");
}
const abaOperativo = monta(FICHA.replace("Talentos de Gatuno", "Talentos de Operativo"));
for (const g of ganchos.filter((x) => x.nome === "renderOD2CharacterSheet")) g.fn(appSD(operativo), abaOperativo);
const botoesOperativo = abaOperativo.querySelectorAll(".sd-rolar").length;
if (botoesOperativo !== 5) probChassi.push(`${botoesOperativo} botões em "Talentos de Operativo", esperava os 5 do Gatuno`);

if (probChassi.length) {
  for (const p of probChassi) console.error(`  ✘ ${p}`);
  process.exit(1);
}
console.log("  ✔ suplementos: o chassi e a habilidade vêm da flag, e um nome igual sem flag não engana");

// ── Os degraus acima do nível somem da ficha ───────────────────────────────
//
// O sistema já esconde a habilidade de nível acima do personagem e os blocos
// de 3º/6º/10º. Os degraus de 5º/10º/20º do Space Dragon moram no texto, e é
// o módulo que os esconde. Duas marcas: `data-degrau` (as especializações
// daqui) e o item de lista que abre com `<code>10º</code>` (o Star Wars para
// Space Dragon). O caso é a Soresu de um Guardião de 5º, que mostrava o
// "Mestre Soresu" do 20º.
{
  const FICHA_DEGRAUS = `
<div class="character-tab-class"><div class="class-abilities"><ol class="item-list">
  <li class="item" data-item-id="soresu">
    <div class="ability"><span class="ability-level">5</span><span><strong>Soresu (III)</strong>:</span></div>
    <ul>
      <li><code>5º</code> <strong>Postura Defensiva:</strong> deflete disparos.</li>
      <li><code>10º</code> <strong>Devolver ao Remetente:</strong> redireciona.</li>
      <li><code>20º</code> <strong>Mestre Soresu:</strong> só no crítico.</li>
      <li>Um item comum, sem degrau, com <code>+7/+1</code> no meio.</li>
    </ul>
  </li>
  <li class="item" data-item-id="emissario">
    <div class="ability"><span class="ability-level">5</span><span><strong>Emissário</strong>:</span></div>
    <p>O que vale desde o 5º.</p>
    <p data-degrau="10">Atingindo o 10º nível…</p>
    <p data-degrau="20">No 20º nível…</p>
  </li>
</ol></div></div>`;
  const probDeg = [];
  const ocultos = (nivel) => {
    const raiz = monta(FICHA_DEGRAUS);
    const ator = { type: "character", name: "Cobaia", system: { class: { name: "Guardião — Sensível à Força" }, level: nivel } };
    for (const g of ganchos.filter((x) => x.nome === "renderOD2CharacterSheet")) g.fn(appSD(ator), raiz);
    return [...raiz.querySelectorAll(".class-abilities .item li"), ...raiz.querySelectorAll(".class-abilities .item p")]
      .filter((el) => el.classList.contains("sd-degrau-futuro"))
      .map((el) => el.textContent.replace(/\s+/g, " ").trim().slice(0, 12));
  };
  const no5 = ocultos(5);
  if (no5.length !== 4) probDeg.push(`no 5º esperava 4 degraus ocultos (10º e 20º da Soresu, 10º e 20º do Emissário), vieram ${no5.length}: ${no5.join(" | ")}`);
  const no12 = ocultos(12);
  if (no12.length !== 2) probDeg.push(`no 12º esperava 2 ocultos (os de 20º), vieram ${no12.length}: ${no12.join(" | ")}`);
  if (ocultos(20).length) probDeg.push("no 20º nada devia ficar oculto");
  if (probDeg.length) {
    for (const p of probDeg) console.error(`  ✘ ${p}`);
    process.exit(1);
  }
  console.log("  ✔ degraus: acima do nível somem (lista com <code>Nº</code> e parágrafo com data-degrau), e voltam quando o nível sobe");
}

// ── Poder mental pela regra do livro, e não magia vanciana ─────────────────
//
// Cap. 9.3–9.4: conhecido realiza livremente; desconhecido rola 1d100 ≤
// "realizar e aprender" do Intelecto ANTES, e desconta a Grandeza mesmo se
// falhar; realizou um desconhecido, pode rolar de novo para aprender. Nunca
// passa do limite nem do alcance. O botão de lançar do sistema cai nisto
// para quem tem o chassi do Mentálico.
{
  const { realizarPoder } = await import("../spacedragon-module/module/poder-mental.js");
  const probPM = [];
  let fila = [];
  const RollOriginal = globalThis.Roll;
  globalThis.Roll = class {
    constructor(f) { this.formula = f; }
    async evaluate() { this.total = fila.shift(); if (this.total === undefined) throw new Error(`rolagem não prevista: ${this.formula}`); return this; }
  };
  globalThis.CONFIG.sounds = { dice: "" };

  const novoMentalico = (gasto = 0) => {
    const flags = { alcanceGasto: gasto };
    return {
      type: "character", name: "Cobaia", id: "a1",
      system: { class: { name: "Mentálico" }, level: 10, sabedoria: 16 },
      getFlag: (_m, k) => flags[k],
      setFlag: async (_m, k, v) => { flags[k] = v; },
      flags,
    };
  };
  const poder = (circle, sabe) => {
    const f = { memorized: sabe };
    return {
      _id: "p1", name: `Poder de ${circle}ª`, system: { circle: String(circle) },
      getFlag: () => f,
      update: async (u) => { if ("flags.olddragon2e.spell.memorized" in u) f.memorized = u["flags.olddragon2e.spell.memorized"]; },
      _f: f,
    };
  };
  const alvo = api.preparar("realizar-poder", { nivel: 10, valores: { intelecto: 16 } }).alvo;
  const sim = async () => true;

  // Conhecido: não rola, desconta 3.
  let a = novoMentalico();
  fila = [];
  let r = await realizarPoder(a, poder(3, true), { perguntar: sim });
  if (!r?.realizou || a.flags.alcanceGasto !== 3) probPM.push(`conhecido de 3ª devia realizar sem rolar e gastar 3%, gastou ${a.flags.alcanceGasto}`);

  // Desconhecido que realiza e aprende.
  a = novoMentalico();
  let p = poder(2, false);
  fila = [alvo, alvo];
  r = await realizarPoder(a, p, { perguntar: sim });
  if (!r?.realizou || !r.aprendeu || !p._f.memorized) probPM.push("desconhecido com 1d100 = chance devia realizar e, na 2ª rolagem, aprender");
  if (a.flags.alcanceGasto !== 2) probPM.push(`o desconhecido de 2ª devia gastar 2%, gastou ${a.flags.alcanceGasto}`);

  // Desconhecido que falha: gasta mesmo assim, e não oferece aprender.
  a = novoMentalico();
  p = poder(2, false);
  let perguntou = false;
  fila = [Math.min(100, alvo + 1)];
  r = await realizarPoder(a, p, { perguntar: async () => { perguntou = true; return true; } });
  if (r?.realizou) probPM.push("1d100 acima da chance não devia realizar");
  if (a.flags.alcanceGasto !== 2) probPM.push("a falha devia descontar a Grandeza mesmo assim");
  if (perguntou) probPM.push("a falha não devia oferecer aprender");

  // Acima do limite (um mentálico de 10º vai até a 5ª) e sem alcance.
  a = novoMentalico();
  fila = [];
  if (await realizarPoder(a, poder(6, true))) probPM.push("6ª Grandeza num mentálico de 10º devia ser recusada");
  a = novoMentalico(38);
  if (await realizarPoder(a, poder(3, true))) probPM.push("com 1% restante, um poder de 3ª devia ser recusado");
  if (a.flags.alcanceGasto !== 38) probPM.push("a recusa não pode gastar alcance");

  // O botão de lançar do sistema cai na regra do livro, na ficha do módulo.
  a = novoMentalico();
  p = poder(1, true);
  a.items = { get: (id) => (id === "p1" ? p : null) };
  fila = [];
  const appPM = appSD(a);
  await appPM._onSpellCast({ preventDefault() {}, currentTarget: { closest: () => ({ dataset: { itemId: "p1" } }) } });
  if (a.flags.alcanceGasto !== 1) probPM.push(`o lançar do sistema devia gastar 1% pela regra do livro, gastou ${a.flags.alcanceGasto}`);

  globalThis.Roll = RollOriginal;
  if (probPM.length) {
    for (const x of probPM) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log(`  ✔ poder mental: conhecido sem rolar, desconhecido rola ${alvo}% e gasta mesmo falhando, aprende na 2ª, e o lançar do sistema segue o livro`);
}

// ── Anulação, contra-ataque mental e RM (Cap. 9.5 e 9.6) ───────────────────
//
// 1d6 + nível de cada um; +1 a cada 2% a mais, até a Grandeza. Maior anula,
// menor deixa passar, empate é choque mental, o dobro abre o contra-ataque.
// A RM rola d%: abaixo dela, aquele poder nunca mais afeta a criatura.
{
  const an = await import("../spacedragon-module/module/anulacao.js");
  const { realizarPoder } = await import("../spacedragon-module/module/poder-mental.js");
  const prob = [];
  let fila = [];
  const RollOriginal = globalThis.Roll;
  const ChatAntes = globalThis.ChatMessage;
  const cartoesA = [];
  globalThis.ChatMessage = { getSpeaker: () => ({}), create: async (m) => cartoesA.push(m) };
  globalThis.Roll = class {
    constructor(f) { this.formula = f; }
    async evaluate() { this.total = fila.shift(); if (this.total === undefined) throw new Error(`rolagem não prevista: ${this.formula}`); return this; }
  };
  globalThis.CONFIG.sounds = { dice: "" };

  const mentalico = (nome, nivel, gasto = 0) => {
    const flags = { alcanceGasto: gasto };
    return {
      type: "character", name: nome, id: nome, uuid: `Actor.${nome}`, isOwner: true,
      system: { class: { name: "Mentálico" }, level: nivel, sabedoria: 16 },
      getFlag: (_m, k) => flags[k], setFlag: async (_m, k, v) => { flags[k] = v; }, flags,
    };
  };
  const r = (o) => an.resolverAnulacao(o);
  if (r({ dadoDefensor: 4, nivelDefensor: 3, dadoAtacante: 2, nivelAtacante: 3 }).resultado !== "anulado") prob.push("7 contra 5 devia anular");
  if (r({ dadoDefensor: 4, nivelDefensor: 3, dadoAtacante: 2, nivelAtacante: 3 }).contraAtaque) prob.push("7 contra 5 não é o dobro");
  if (!r({ dadoDefensor: 6, nivelDefensor: 4, dadoAtacante: 1, nivelAtacante: 4 }).contraAtaque) prob.push("10 contra 5 é o dobro: devia abrir o contra-ataque");
  if (r({ dadoDefensor: 3, nivelDefensor: 2, bonus: 1, dadoAtacante: 2, nivelAtacante: 4 }).resultado !== "choque") prob.push("6 contra 6 devia ser choque mental");
  if (r({ dadoDefensor: 1, nivelDefensor: 1, dadoAtacante: 2, nivelAtacante: 1 }).resultado !== "ineficaz") prob.push("2 contra 3 devia deixar o poder passar");
  if (an.bonusDoExtra(5) !== 2) prob.push("5% a mais dão +2 (a cada 2%)");
  if (an.extraMaximo(3, 20) !== 3) prob.push("o extra não passa da Grandeza");
  if (an.extraMaximo(3, 4) !== 1) prob.push("o extra não passa do que resta depois da Grandeza");

  // Anulação de verdade: defensor de 10º (39% no dia) anula uma 4ª gastando 4% a mais.
  let def = mentalico("Defensora", 10), atk = mentalico("Atacante", 5);
  fila = [3, 5];
  let res = await an.anularPoder(def, atk, 4, 4, "Medo");
  if (res?.resultado !== "anulado" || res.bonus !== 2) prob.push(`3+10+2 contra 5+5 devia anular com +2, deu ${JSON.stringify(res)}`);
  if (def.flags.alcanceGasto !== 8) prob.push(`a anulação devia gastar 4% + 4%, gastou ${def.flags.alcanceGasto}`);
  // Pedir mais que a Grandeza não passa: 3ª com 6% a mais vira 3% a mais.
  def = mentalico("Defensora", 10);
  fila = [1, 6];
  res = await an.anularPoder(def, atk, 3, 6, "Medo");
  if (res?.gasto !== 6 || res.bonus !== 1) prob.push(`o extra da 3ª não passa de 3%, deu ${JSON.stringify(res)}`);
  if (atk.flags.alcanceGasto !== 0) prob.push("a anulação não mexe no alcance do atacante");
  if (cartoesA.at(-1)?.content.includes(an.BOTAO_CONTRA)) prob.push("15 contra 10 não é o dobro: o cartão não oferece contra-ataque");

  // O dobro abre o botão de contra-atacar.
  def = mentalico("Defensora", 10); atk = mentalico("Atacante", 1);
  fila = [6, 1];
  cartoesA.length = 0;
  res = await an.anularPoder(def, atk, 1, 0, "Medo");
  if (!res?.contraAtaque || !cartoesA[0]?.content.includes(an.BOTAO_CONTRA)) prob.push("16 contra 2 devia trazer o botão de contra-atacar");

  // Empate: choque mental, 1d4 para cada, JPM dos dois, 6d10 para quem falha.
  def = mentalico("Defensora", 5); atk = mentalico("Atacante", 5);
  const jpms = [];
  fila = [3, 3, 2, 4, 37];
  cartoesA.length = 0;
  res = await an.anularPoder(def, atk, 2, 0, "Medo", { jpm: async (a) => { jpms.push(a.name); return { passou: a === def }; } });
  if (res?.resultado !== "choque" || res.choque?.defensor !== 2 || res.choque?.atacante !== 4) prob.push(`empate devia dar choque com 1d4 para cada, deu ${JSON.stringify(res)}`);
  if (jpms.join() !== "Defensora,Atacante") prob.push("o choque pede JPM dos dois");
  if (!cartoesA.some((c) => c.content.includes("37 segundos"))) prob.push("quem falha na JPM fica atordoado por 6d10 segundos");

  // Sem alcance para a Grandeza: recusa e não gasta.
  def = mentalico("Defensora", 10, 38);
  fila = [];
  if (await an.anularPoder(def, atk, 3, 0, "Medo")) prob.push("com 1% restante, anular uma 3ª devia ser recusado");

  // O cartão do poder: botão de anular para o alvo mentálico, RM para a criatura.
  const flagsBicho = { ameaca: { rm: "20%" } };
  const bicho = { type: "monster", name: "Zork", uuid: "Actor.Zork", isOwner: true, system: {}, getFlag: (_m, k) => flagsBicho[k], setFlag: async (_m, k, v) => { flagsBicho[k] = v; } };
  const poder = { _id: "p1", name: "Medo", system: { circle: "2" }, getFlag: () => ({ memorized: true }) };
  atk = mentalico("Atacante", 10); def = mentalico("Defensora", 10);
  fila = [15];
  cartoesA.length = 0;
  await realizarPoder(atk, poder, { alvos: [def, bicho] });
  const c = cartoesA[0]?.content ?? "";
  if (!c.includes(an.BOTAO_ANULAR) || !c.includes('data-alvo="Actor.Defensora"')) prob.push("o cartão do poder devia trazer Anular para o alvo mentálico");
  if (!c.includes("resistiu") || !flagsBicho.imuneAPoderes?.includes("Medo")) prob.push("d% 15 contra RM 20% devia resistir e marcar a criatura como imune");
  fila = [];
  cartoesA.length = 0;
  await realizarPoder(atk, poder, { alvos: [bicho] });
  if (!cartoesA[0]?.content.includes("imune")) prob.push("a criatura que resistiu não é afetada de novo pelo mesmo poder");

  globalThis.Roll = RollOriginal;
  globalThis.ChatMessage = ChatAntes;
  if (prob.length) {
    for (const x of prob) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ anulação mental: 1d6 + nível, +1 a cada 2%, choque no empate, contra-ataque no dobro, e a RM barra o poder para sempre");
}

// ── A JP pela regra do livro: 1d20 + mod ≥ JP da classe ────────────────────
//
// O sistema faz o contrário (d20 ≤ JP + mod). Cosmonauta de 1º, JP 16,
// Destreza 13: pelo livro passa com 16 − mod ou mais no d20. O número grande
// da ficha mostra esse mínimo; o personagem de OD2 ao lado continua com a
// conta do sistema.
{
  const { rolarJP } = await import("../spacedragon-module/module/jp.js");
  const probJP = [];
  const cosmo = Object.assign(new CONFIG.Actor.dataModels.character(), {
    parent: { flags: { core: { sheetClass: "spacedragon.SDCharacterSheet" } } },
    destreza: 13, constituicao: 10, sabedoria: 10, _jp: 16,
  });
  const vizinho = Object.assign(new CONFIG.Actor.dataModels.character(), {
    parent: { flags: { core: { sheetClass: "olddragon2e.OD2CharacterSheet" } } }, destreza: 13, constituicao: 10, sabedoria: 10, _jp: 16,
  });
  const modDes = cosmo.mod_destreza;
  if (cosmo.jpd_total !== 16 - modDes) probJP.push(`JPR na ficha do módulo deu ${cosmo.jpd_total}, esperava ${16 - modDes} (16 − ${modDes})`);
  if (vizinho.jpd_total !== 16 + vizinho.mod_destreza) probJP.push(`o personagem de OD2 perdeu a conta do sistema: ${vizinho.jpd_total}`);

  const RollOriginal = globalThis.Roll;
  let d20 = 0;
  globalThis.Roll = class {
    constructor(f) { this.formula = f; }
    async evaluate() { const m = Number(this.formula.replace(/^1d20\s*\+\s*/, "")) || 0; this.total = d20 + m; return this; }
  };
  globalThis.CONFIG.sounds = { dice: "" };
  const ator = { system: cosmo, name: "Cobaia" };
  d20 = 16 - modDes;
  if (!(await rolarJP(ator, "jpd")).passou) probJP.push(`d20 ${d20} + ${modDes} = 16 contra JP 16 devia passar (igual ou maior)`);
  d20 = 15 - modDes;
  if ((await rolarJP(ator, "jpd")).passou) probJP.push(`d20 ${d20} + ${modDes} = 15 contra JP 16 devia falhar`);
  d20 = 14 - modDes;
  if (!(await rolarJP(ator, "jpd", 2)).passou) probJP.push("com +2 de situação, 14 + 2 = 16 devia passar");
  globalThis.Roll = RollOriginal;

  if (probJP.length) {
    for (const x of probJP) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log(`  ✔ JP: 1d20 + mod ≥ JP da classe (JPR ${cosmo.jpd_total} no d20 com JP 16 e DES ${modDes >= 0 ? "+" : ""}${modDes}), e o OD2 ao lado fica com a conta dele`);
}

// ── A Ficha de Ameaça: JP e Moral pela regra do livro ──────────────────────
//
// O bestiário grava "15 (+2 CONTRA VENENO)" e "70%", e o sistema fazia
// Number(...) disso: NaN, e toda JP e Moral saía falha. Pelo livro (11.6), a
// JP do alienígena é vencida com 1d20 ≥ JP, sem modificador; a Moral é d% ≤
// Moral. O caso é a Aranha Gigante.
{
  const { rolarJPAmeaca, rolarMoral, lerJP } = await import("../spacedragon-module/module/ameaca.js");
  const probAm = [];
  const reg = fichasRegistradas.find((f) => f.cfg?.label === "Ficha de Ameaça Space Dragon");
  if (!reg) probAm.push("a Ficha de Ameaça não foi registrada");
  else {
    if (reg.cfg.types?.join() !== "monster") probAm.push(`a Ficha de Ameaça devia ser para monster, é para ${reg.cfg.types}`);
    if (reg.cfg.makeDefault !== opcoes.get("spacedragon.fichasPadrao")) probAm.push("a Ficha de Ameaça não seguiu a opção de padrão do mundo");
  }
  const lido = lerJP("15 (+2 CONTRA VENENO)");
  if (lido.valor !== 15 || lido.nota !== "+2 CONTRA VENENO") probAm.push(`lerJP leu ${JSON.stringify(lido)}`);

  const RollOriginal = globalThis.Roll;
  let dado = 0;
  globalThis.Roll = class {
    constructor(f) { this.formula = f; }
    async evaluate() { const m = Number(this.formula.replace(/^1d\d+\s*\+?\s*/, "")) || 0; this.total = dado + m; return this; }
  };
  globalThis.CONFIG.sounds = { dice: "" };
  const aranha = { name: "Aranha Gigante", system: { jp: "15 (+2 CONTRA VENENO)", mo: "70%" } };
  dado = 15; if (!(await rolarJPAmeaca(aranha)).passou) probAm.push("JP: 15 no d20 contra 15 devia passar (igual ou maior)");
  dado = 14; if ((await rolarJPAmeaca(aranha)).passou) probAm.push("JP: 14 contra 15 devia falhar");
  dado = 13; if (!(await rolarJPAmeaca(aranha, 2)).passou) probAm.push("JP: 13 + 2 (o veneno) contra 15 devia passar");
  dado = 70; if (!(await rolarMoral(aranha)).fica) probAm.push("Moral: 70 contra 70% devia ficar");
  dado = 71; if ((await rolarMoral(aranha)).fica) probAm.push("Moral: 71 contra 70% devia fugir");
  dado = 1; if ((await rolarMoral({ name: "X", system: { mo: "0%" } })).fica) probAm.push("Moral 0% sempre foge");
  dado = 100; if (!(await rolarMoral({ name: "X", system: { mo: "100%" } })).fica) probAm.push("Moral 100% nunca desiste");
  globalThis.Roll = RollOriginal;

  if (probAm.length) {
    for (const x of probAm) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ ameaça: ficha registrada, padrão pela opção do mundo; JP 1d20 ≥ JP sem modificador, Moral d% ≤ %, 0% foge e 100% fica");
}

// ── Os rótulos da Ficha de Ameaça saem pelo gancho do SISTEMA ──────────────
// No v13, a ficha appv1 garantidamente dispara render + o nome da classe
// concreta do sistema (renderOD2MonsterSheet); o da subclasse do módulo não
// é garantido, e sem rótulos a ficha nova parecia a do sistema.
{
  const probRot = [];
  const reg = fichasRegistradas.find((f) => f.cfg?.label === "Ficha de Ameaça Space Dragon");
  const gancho = ganchos.find((g) => g.nome === "renderOD2MonsterSheet");
  if (!gancho) probRot.push("ninguém se registrou em renderOD2MonsterSheet");
  else {
    const html = `<div class="sidebar"><div class="stats">
      <div class="stat"><label class="font-bold">CA</label><input name="system.ca" value="15 (TRAJES DE COMBATE)"></div>
      <div class="stat"><a class="font-bold jp-roll"><i class="fa-thin fa-dice-d20"></i>JP</a></div>
      <div class="stat"><a class="font-bold mo-roll"><i class="fa-thin fa-dice-d6"></i>MO</a></div>
      <div class="encounter"><label class="font-bold">Encontro</label>
        <div class="encounter-value"><input name="system.encounters" value="3D6"><label class="text-xs">Errantes</label></div>
        <div class="encounter-value"><input name="system.encounters_lair" value="10D6"><label class="text-xs">Covil</label></div>
      </div>
      <div class="treasure"><label class="font-bold">Tesouros</label>
        <div class="treasure-value"><input name="system.treasure" value="O, D"><label class="text-xs">Errantes</label></div>
        <div class="treasure-value"><input name="system.treasure_lair" value=""><label class="text-xs">Covil</label></div>
      </div>
    </div></div>
    <div class="alignment"><select name="system.alignment"><option>Ordeiro</option><option>Neutro</option><option>Caótico</option></select><label class="font-bold">Alinhamento</label></div>
    <div class="xp"><label class="font-bold">XP</label><input name="system.xp" value="37 XP"></div>`;
    const raizAm = monta(html);
    const app = new reg.cls();
    app.actor = { type: "monster", name: "Zork", flags: { spacedragon: { ameaca: { encontro: { grupo: "BANDO", covil: "BASE" } } } } };
    gancho.fn(app, raizAm);
    const rotulo = raizAm.querySelector(".stats .stat label")?.textContent.trim();
    const moral = raizAm.querySelector(".mo-roll")?.textContent.trim();
    if (rotulo !== "CP") probRot.push(`o rótulo da defesa ficou "${rotulo}", esperava CP`);
    // A ficha falava a língua da fantasia: Alinhamento, Tesouros, Covil.
    const rotuloDe = (sel) => raizAm.querySelector(sel)?.textContent.trim();
    if (rotuloDe(".alignment label") !== "Afiliação") probRot.push(`Alinhamento virou "${rotuloDe(".alignment label")}"`);
    const afil = raizAm.querySelectorAll(".alignment option").map((o) => o.textContent.trim()).join("/");
    if (afil !== "Leal/Neutro/Rebelde") probRot.push(`afiliações "${afil}", esperava Leal/Neutro/Rebelde`);
    if (rotuloDe(".treasure label") !== "Relíquias") probRot.push(`Tesouros virou "${rotuloDe(".treasure label")}"`);
    // Desde a 1.56 (interface nova para todos) a sigla vem por extenso.
    if (!/O ofensiva · D defensiva · U utilitária/.test(raizAm.querySelector(".treasure-value label")?.textContent ?? "")) probRot.push("as relíquias não foram explicadas");
    if (!raizAm.querySelectorAll(".treasure-value")[1]?.classList.contains("sd-escondido")) probRot.push("o tesouro de covil, que o Space Dragon não tem, continuou à vista");
    if (rotuloDe(".xp label") !== "Prêmio") probRot.push(`XP virou "${rotuloDe(".xp label")}"`);
    const encs = raizAm.querySelectorAll(".encounter-value label").map((l) => l.textContent.trim()).join("/");
    if (encs !== "Bando/Base") probRot.push(`encontros "${encs}", esperava Bando/Base (do bloco do Zork)`);
    // O valor que não cabe na caixa vai para a dica.
    if (raizAm.querySelector(".stats .stat input")?.getAttribute("title") !== "15 (TRAJES DE COMBATE)") probRot.push("o CP inteiro não foi para a dica");
    if (moral !== "Moral") probRot.push(`o botão de Moral ficou "${moral}"`);
    // A ficha do sistema, sem o módulo, não é tocada.
    const raizOD2 = monta(html);
    gancho.fn({ actor: { type: "monster" } }, raizOD2);
    if (raizOD2.querySelector(".stats .stat label")?.textContent.trim() !== "CA") probRot.push("a ficha de monstro do sistema foi relabelada");
  }
  if (probRot.length) {
    for (const x of probRot) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ ameaça: os rótulos saem pelo gancho da ficha do sistema, e só na Ficha de Ameaça");
}

// ── O painel do bloco do livro na Ficha de Ameaça ──────────────────────────
// Atributos, RM, RD e nome científico, em campos com `name` de flag para o
// formulário da própria ficha salvar. Só na Ficha de Ameaça, e uma vez só.
{
  const probPainel = [];
  const reg = fichasRegistradas.find((f) => f.cfg?.label === "Ficha de Ameaça Space Dragon");
  const gancho = ganchos.find((g) => g.nome === "renderOD2MonsterSheet");
  const html = `<div class="basic-info"><div class="name"><input name="name" value="Tiranossauro"></div></div>
    <div class="stats"><div class="stat"><label class="font-bold">CA</label></div></div>`;
  const raizP = monta(html);
  const app = new reg.cls();
  app.actor = {
    type: "monster", name: "Tiranossauro",
    flags: { spacedragon: { ameaca: {
      cientifico: "Tyrannosaurus spatialis",
      atributos: { FOR: 24, DES: 10, CON: 20, INT: 3, CIE: null, COM: 4 },
      rm: "", rd: "6/FÍSICO",
    } } },
  };
  gancho.fn(app, raizP);
  gancho.fn(app, raizP);
  const campos = raizP.querySelectorAll(".sd-ameaca-painel input");
  const porNome = Object.fromEntries(campos.map((c) => [c.getAttribute("name"), c.getAttribute("value")]));
  if (raizP.querySelectorAll(".sd-ameaca-painel").length !== 1) probPainel.push("o painel entrou mais de uma vez");
  if (campos.length !== 8) probPainel.push(`${campos.length} campos no painel, esperava 8 (6 atributos, RM, RD)`);
  if (porNome["flags.spacedragon.ameaca.atributos.FOR"] !== "24") probPainel.push(`FOR = ${porNome["flags.spacedragon.ameaca.atributos.FOR"]}`);
  if (porNome["flags.spacedragon.ameaca.atributos.CIE"] !== "") probPainel.push("atributo sem valor devia ficar vazio");
  if (porNome["flags.spacedragon.ameaca.rd"] !== "6/FÍSICO") probPainel.push(`RD = ${porNome["flags.spacedragon.ameaca.rd"]}`);
  const cient = raizP.querySelector(".basic-info .sd-ameaca-cientifico input");
  if (cient?.getAttribute("value") !== "Tyrannosaurus spatialis") probPainel.push("o nome científico não entrou no cabeçalho");
  // A ficha do sistema não ganha painel.
  const raizOD2 = monta(html);
  gancho.fn({ actor: { type: "monster", flags: {} } }, raizOD2);
  if (raizOD2.querySelector(".sd-ameaca-painel")) probPainel.push("a ficha de monstro do sistema ganhou o painel");
  if (probPainel.length) {
    for (const x of probPainel) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ ameaça: painel de atributos, RM, RD e nome científico, só na Ficha de Ameaça");
}

// ── A tabela da especialização entra na conta ──────────────────────────────
// O Sabotador rolava a Sabotagem do Operativo: 35% no 5º, sem os +16% (100%
// menos os 84% de Escalar). O item de classe traz a própria tabela em
// flags.spacedragon.progressao, e o motor cai na do livro onde ela não fala.
// Os números são os da tabela do cofre SW-SUP, que é a fonte do suplemento.
{
  const probEsp = [];
  const { preparar: prep } = await import("../spacedragon-module/module/testes.js");
  const { progressaoDe } = await import("../spacedragon-module/module/chassi.js");
  const vit = await import("../spacedragon-module/module/vitalidade.js");
  const { COLUNA_DERIVADA: CD } = await import("../spacedragon-module/module/dados.js");
  const comEsp = (chassi, progressao, extra = {}) => ({
    type: "character",
    system: { class: { name: "X", flags: { spacedragon: { chassi, progressao } } }, ...extra },
    getFlag: () => 0,
  });
  const sabotador = { fonte: "Sabotador", colunas: { sabotagem: { "5": "51% / 1d8", "10": "71% / 1d6" }, furtar: { "10": "40%" } } };
  if (progressaoDe(comEsp("Gatuno", sabotador))?.fonte !== "Sabotador") probEsp.push("progressaoDe não leu a flag do item de classe");

  const v10 = { ciencia: 10, destreza: 10 };
  const s5 = prep("sabotagem", { nivel: 5, valores: v10, progressao: sabotador });
  if (s5.alvo !== 51) probEsp.push(`Sabotador 5º: Sabotagem ${s5.alvo}%, esperava 51% (35% + 16%)`);
  if (!/Sabotador/.test(s5.base.texto)) probEsp.push(`o cartão não diz de onde veio: "${s5.base.texto}"`);
  if (prep("sabotagem", { nivel: 5, valores: v10 }).alvo !== 35) probEsp.push("sem especialização a Sabotagem do 5º devia ser 35%");
  if (prep("sabotagem", { nivel: 3, valores: v10, progressao: sabotador }).alvo !== 25) probEsp.push("antes do 5º vale a tabela do livro (25% no 3º)");
  if (prep("furtar", { nivel: 10, valores: v10, progressao: sabotador }).alvo !== 40) probEsp.push("Furtar do Sabotador devia estar congelado em 40% no 10º");
  if (prep("escalar", { nivel: 10, valores: v10, progressao: sabotador }).alvo !== 89) probEsp.push("coluna que a especialização não declara devia vir do livro (Escalar 89% no 10º)");

  // O Espião conta o Crédito Tecnológico dobrado — o bônus, não a penalidade.
  const espiao = { fonte: "Espião", colunas: { sabotagem: { "5": "40% / 1d8" } }, ajuste: { sabotagem: 2 } };
  const semEsp = prep("sabotagem", { nivel: 5, valores: { ciencia: 17 } });
  const comE = prep("sabotagem", { nivel: 5, valores: { ciencia: 17 }, progressao: espiao });
  if (comE.ajuste.valor !== semEsp.ajuste.valor * 2 || comE.alvo !== 40 + semEsp.ajuste.valor * 2) {
    probEsp.push(`Espião com Ciência 17: alvo ${comE.alvo}, esperava 40 + 2×${semEsp.ajuste.valor}`);
  }
  const ruim = prep("sabotagem", { nivel: 5, valores: { ciencia: 3 } }).ajuste.valor;
  if (ruim < 0 && prep("sabotagem", { nivel: 5, valores: { ciencia: 3 }, progressao: espiao }).ajuste.valor !== ruim) {
    probEsp.push("a penalidade de Ciência baixa não pode dobrar");
  }

  // Consular: 17% e 4ª Grandeza já no 5º; o Mentálico teria 9% e 3ª.
  const consular = { fonte: "Consular", colunas: { alcanceMental: { "5": "17%" }, grandezaMental: { "5": "4ª" } } };
  const oc = mental.orcamento(comEsp("Mentálico", consular, { level: 5, sabedoria: 10 }));
  if (oc.daClasse !== 17 || oc.limite !== 4) probEsp.push(`Consular 5º: ${oc.daClasse}% e ${oc.limite}ª, esperava 17% e 4ª`);
  // Um traço na coluna da especialização não zera o limite.
  const sentinela = { fonte: "Sentinela", colunas: { grandezaMental: { "19": "10ª", "20": "—" } } };
  if (mental.orcamento(comEsp("Mentálico", sentinela, { level: 20, sabedoria: 10 })).limite !== 10) probEsp.push("o traço da Sentinela no 20º zerou a Grandeza");

  // Mercenário: um multiplicador acima já no 5º. Emissário: congela no ×2.
  const merc = { fonte: "Mercenário", colunas: { danoCritico: { "5": "×3" } } };
  const emis = { fonte: "Emissário", colunas: { danoCritico: { "12": "×2" } } };
  if (vit.multiplicadorCritico(comEsp("Cosmonauta", merc, { level: 5 })) !== 3) probEsp.push("Mercenário 5º devia critar ×3");
  if (vit.multiplicadorCritico(comEsp("Cosmonauta", emis, { level: 12 })) !== 2) probEsp.push("Emissário 12º devia ficar no ×2");
  if (vit.multiplicadorCritico(comEsp("Cosmonauta", null, { level: 12 })) !== 4) probEsp.push("Cosmonauta 12º sem especialização devia critar ×4");

  // PV depois do 9º: o fixo da tabela MAIS a Constituição, no mínimo 1 (Cap. 5).
  const pv = async (chassi, progressao, nivel, con) => {
    const ator = comEsp(chassi, progressao, { level: nivel, constituicao: con, hp: { max: 50, value: 50 } });
    ator.system.class.system = { hp: 8 };
    ator.update = async () => {};
    return (await vit.rolarPV(ator)).ganho;
  };
  const mod16 = Number(CD.constituicao[8]);
  const g12 = await pv("Cientista", null, 12, 16);
  if (g12 !== 2 + mod16) probEsp.push(`Cientista 12º com Constituição 16: +${g12} PV, esperava ${2 + mod16} (+2 da tabela ${mod16 >= 0 ? "+" : ""}${mod16})`);
  const mod4 = Number(CD.constituicao[2]);
  if (2 + mod4 < 1 && (await pv("Cientista", null, 12, 4)) !== 1) probEsp.push("Constituição ruim depois do 9º devia dar o mínimo de 1 PV");
  if ((await pv("Mentálico", null, 17, 16)) !== 0) probEsp.push("o Mentálico no 17º não ganha PV nenhum");
  const artifice = { fonte: "Artífice", colunas: { dv: { "17": "+2 PV" } } };
  if ((await pv("Mentálico", artifice, 17, 10)) !== 2) probEsp.push("o Artífice volta a ganhar +2 PV no 17º");
  // O Psiquista (Consular) PERDE os PV da tabela: sem Constituição, sem mínimo de 1.
  const consularPV = { fonte: "Consular", colunas: { dv: { "10": "−1 PV", "15": "−2 PV" } } };
  if ((await pv("Mentálico", consularPV, 10, 16)) !== -1) probEsp.push("o Consular devia perder 1 PV no 10º, mesmo com Constituição boa");
  if ((await pv("Mentálico", consularPV, 15, 4)) !== -2) probEsp.push("o Consular devia perder 2 PV no 15º");
  {
    const quase = comEsp("Mentálico", consularPV, { level: 15, constituicao: 10, hp: { max: 2, value: 2 } });
    quase.system.class.system = { hp: 4 };
    let gravado = null;
    quase.update = async (u) => { gravado = u["system.hp.max"]; };
    await vit.rolarPV(quase);
    if (gravado !== 1) probEsp.push(`a perda de PV não pode deixar o máximo abaixo de 1 (ficou ${gravado})`);
  }

  if (probEsp.length) {
    for (const x of probEsp) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ especialização: Sabotador 51% no 5º, Espião com CT dobrado, Consular 17%/4ª, Mercenário ×3, PV fixo com Constituição, a perda de PV do Consular");
}

// ── Desativar Robôs na ficha ───────────────────────────────────────────────
// 1d20 ≥ T3-2, linha = nível do disruptor (o do personagem). Um botão por tipo
// de robô, como os talentos; N apagado e sem botão; A e D sem d20. Quantos
// caem é o dado da coluna de robôs da Ciência (T1-5): Ciência 16 → 1d6.
{
  const probR = [];
  const rob = await import("../spacedragon-module/module/robos.js");
  const FICHA_R = `<div class="class-abilities"><ol class="item-list">
    <li class="item" data-item-id="rrr"><div class="ability"><span><strong>Desativar Robôs</strong>:</span></div></li>
  </ol></div>`;
  const raizR = monta(FICHA_R);
  const tecnico = {
    type: "character", name: "Técnico",
    system: { class: { name: "Técnico", flags: { spacedragon: { chassi: "Cientista" } } }, level: 1, inteligencia: 16 },
  };
  render.fn(appSD(tecnico), raizR);
  const linhasR = raizR.querySelectorAll(".sd-robos .sd-teste-linha");
  const alvosR = raizR.querySelectorAll(".sd-robos .sd-alvo").map((n) => n.textContent.trim());
  if (linhasR.length !== 8) probR.push(`${linhasR.length} linhas, esperava os 8 tipos da T3-2`);
  // Disruptor de 1º: sucata 13, protótipo 17, repetidor 19, o resto N.
  if (alvosR.join(" ") !== "13+ 17+ 19+ — — — — —") probR.push(`alvos no 1º: ${alvosR.join(" ")}`);
  const botoesR = raizR.querySelectorAll(".sd-robos .sd-rolar").filter((n) => n.getAttribute("data-robo"));
  if (botoesR.length !== 3) probR.push(`${botoesR.length} botões no 1º, esperava 3 (os N ficam sem botão)`);
  if (!/1d6/.test(raizR.querySelector(".sd-robos .sd-rodape")?.textContent ?? "")) probR.push("o rodapé não mostra 1d6 de robôs para Ciência 16");

  // A rolagem: d20 = 13 passa na sucata (13+), 12 falha; a quantidade é 1d6.
  const cartoesR = [];
  const RollAntes = globalThis.Roll;
  const ChatAntes = globalThis.ChatMessage;
  let d20 = 13;
  globalThis.Roll = class { constructor(f) { this.f = f; } async evaluate() { this.total = this.f === "1d20" ? d20 : 4; return this; } };
  globalThis.ChatMessage = { getSpeaker: () => ({}), create: async (m) => cartoesR.push(m) };
  const ok = await rob.rolarDesativar(tecnico, { tipo: "sucata" });
  d20 = 12;
  const falha = await rob.rolarDesativar(tecnico, { tipo: "sucata" });
  const imune = await rob.rolarDesativar(tecnico, { tipo: "androide" });
  const auto = await rob.rolarDesativar(tecnico, { tipo: "sucata", nivel: 7 });
  const destroi = await rob.rolarDesativar(tecnico, { tipo: "sucata", nivel: 10 });
  if (!ok.passou || falha.passou) probR.push("13 devia passar e 12 falhar contra 13+ na sucata");
  if (imune.passou || cartoesR[2].rolls.length) probR.push("androide no 1º é N: não rola nada e não afeta");
  if (!auto.passou || cartoesR[3].rolls.length !== 1) probR.push("sucata com disruptor de 7º é A: sem d20, só o 1d6 da quantidade");
  if (!/Destruído/.test(cartoesR[4].content)) probR.push("sucata com disruptor de 10º é D: destruída");
  if (!/<strong>4<\/strong> robô/.test(cartoesR[0].content)) probR.push("o sucesso não rolou a quantidade pela Ciência");
  // O Slicer reprograma a partir do 10º.
  const slicer = { ...tecnico, system: { ...tecnico.system, class: { name: "Slicer — Técnico" }, level: 10 } };
  await rob.rolarDesativar(slicer, { tipo: "sucata" });
  if (!/reprograma/.test(cartoesR[5].content)) probR.push("o Slicer de 10º devia ver o aviso de reprogramar");
  globalThis.Roll = RollAntes;
  globalThis.ChatMessage = ChatAntes;

  if (probR.length) {
    for (const x of probR) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ desativar robôs: 8 tipos na ficha, 1d20 ≥ T3-2 pelo nível, A/D sem d20, N sem botão, 1d6 de robôs com Ciência 16");
}

// ── O que a criatura carrega, na Ficha de Ameaça ───────────────────────────
// A ficha do sistema só lista ataque de monstro, mas o ator guarda item de
// qualquer tipo. O bloco mostra o que está lá, deixa abrir, remover e copiar
// uma arma para os ataques, que é o que tem botão de rolar.
{
  const probEq = [];
  const am = await import("../spacedragon-module/module/ameaca.js");
  const reg = fichasRegistradas.find((f) => f.cfg?.label === "Ficha de Ameaça Space Dragon");
  const gancho = ganchos.find((g) => g.nome === "renderOD2MonsterSheet");
  const criados = [];
  const apagados = [];
  const abertos = [];
  const itens = [
    { id: "w1", type: "weapon", name: "Blaster DL-44", img: "b.webp", system: { damage: "1d8", bonus_damage: 2, bonus_ba: 1 }, sheet: { render: () => abertos.push("w1") } },
    { id: "a1", type: "armor", name: "Armadura Beskar", img: "a.webp", system: {}, sheet: { render: () => abertos.push("a1") } },
    { id: "m1", type: "monster_attack", name: "Mordida", system: {} },
  ];
  const bicho = {
    type: "monster", name: "Mandaloriano",
    flags: { spacedragon: { ameaca: { atributos: {} } } },
    items: { filter: (f) => itens.filter(f), get: (id) => itens.find((i) => i.id === id) },
    createEmbeddedDocuments: async (_t, dados) => criados.push(...dados),
    deleteEmbeddedDocuments: async (_t, ids) => apagados.push(...ids),
  };
  const raizEq = monta(`<div class="basic-info"></div><div class="stats"></div><div class="monster-tab-attacks"><div class="attacks"></div></div>`);
  const appEq = new reg.cls();
  appEq.actor = bicho;
  gancho.fn(appEq, raizEq);
  gancho.fn(appEq, raizEq);

  const linhas = raizEq.querySelectorAll(".sd-equipamento .sd-equip-linha");
  if (raizEq.querySelectorAll(".sd-equipamento").length !== 1) probEq.push("o bloco entrou mais de uma vez");
  if (linhas.length !== 2) probEq.push(`${linhas.length} linhas, esperava 2 (o ataque de monstro não entra no equipamento)`);
  if (raizEq.querySelectorAll(".sd-equip-ataque").length !== 1) probEq.push("só a arma pode virar ataque");

  raizEq.querySelector(".sd-equip-abrir")?.clique();
  if (abertos[0] !== "w1") probEq.push("abrir não abriu a ficha do item");

  raizEq.querySelector(".sd-equip-ataque")?.clique();
  const novo = criados[0];
  if (novo?.type !== "monster_attack" || novo?.system?.damage !== "1d8" || novo?.system?.damage_description !== "1d8+2" || novo?.system?.ba !== 1) {
    probEq.push(`a arma virou ataque errado: ${JSON.stringify(novo)}`);
  }

  raizEq.querySelector(".sd-equip-remover")?.clique();
  await new Promise((r) => setTimeout(r, 0));
  if (apagados[0] !== "w1") probEq.push(`remover apagou ${apagados[0] ?? "nada"}`);

  // Sem nada equipado, o bloco explica como pôr.
  const vazio = { ...bicho, items: { filter: () => [], get: () => null } };
  const raizV = monta(`<div class="basic-info"></div><div class="stats"></div><div class="monster-tab-attacks"></div>`);
  const appV = new reg.cls();
  appV.actor = vazio;
  gancho.fn(appV, raizV);
  if (!raizV.querySelector(".sd-equip-vazio")) probEq.push("criatura sem equipamento devia ver o convite para arrastar");

  // Com o "Qualidade de Vida" na mesa, quem lista o equipamento é a aba dele.
  const raizQV = monta(`<div class="basic-info"></div><div class="stats"></div>
    <nav class="tabs"><a class="item" data-tab="od2qdv-monster-equipment">Equipamentos</a></nav>
    <div class="monster-tab-attacks"></div>`);
  const appQV = new reg.cls();
  appQV.actor = bicho;
  gancho.fn(appQV, raizQV);
  if (raizQV.querySelector(".sd-equipamento")) probEq.push("com aba de equipamento na ficha, o bloco não devia entrar");
  if (!raizQV.querySelector(".sd-ameaca-painel")) probEq.push("o painel de atributos tem de entrar de qualquer jeito");

  if (probEq.length) {
    for (const x of probEq) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ ameaça: equipamento da criatura na ficha — abrir, virar ataque e remover");
}

// ── Relíquias tecnológicas (T11-3) e defeitos (T11-4) ──────────────────────
// O bloco da criatura diz as letras — "PRÊMIOS O,D 37 XP" —, e elas decidem o
// tipo de aparato, no lugar do d6. O cartão vai sussurrado ao Mestre, porque o
// livro manda manter a instabilidade em segredo.
{
  const probRel = [];
  const rel = await import("../spacedragon-module/module/reliquias.js");

  // As faixas da tabela, lidas à mão na T11-3 (pág. 194).
  const { RELIQUIAS: TAB } = await import("../spacedragon-module/module/dados.js");
  const FAIXAS = [
    ["Tipo de relíquia (1d20)", 1, "Arma"], ["Tipo de relíquia (1d20)", 9, "Item mundano"],
    ["Tipo de relíquia (1d20)", 10, "Aparato tecnológico"], ["Tipo de relíquia (1d20)", 20, "Nave"],
    ["Nível tecnológico (1d20)", 7, "3º NT"], ["Nível tecnológico (1d20)", 20, "10º NT"],
    ["Instabilidade (1d10)", 3, "30%"], ["Tipo de aparato (1d6)", 5, "Utilitário"],
    ["Criadores (1d10)", 8, "Xhenianos"],
  ];
  for (const [tabela, valor, esperado] of FAIXAS) {
    const lido = rel.daFaixa(TAB[tabela], valor);
    if (lido !== esperado) probRel.push(`${tabela} com ${valor} deu "${lido}", esperava "${esperado}"`);
  }

  if (rel.letrasDe({ system: { treasure: "O, D" } }).join("") !== "OD") probRel.push("as letras do bloco não foram lidas");
  if (rel.letrasDe({ system: { treasure: "" } }).length) probRel.push("criatura sem letras não carrega relíquia");

  // Dados fixos: tipo 10 (aparato), NT 7 (3º), instabilidade 3, o resto 1.
  const cartoesRel = [];
  const RollAntes = globalThis.Roll;
  const ChatAntes = globalThis.ChatMessage;
  const fila = { "1d20": [10, 7], "1d10": [3, 1, 1, 1], "1d6": [5] };
  globalThis.Roll = class {
    constructor(f) { this.f = f; }
    async evaluate() { this.total = (fila[this.f] ?? []).shift() ?? 1; return this; }
  };
  globalThis.ChatMessage = {
    getSpeaker: () => ({}),
    getWhisperRecipients: (q) => [q],
    create: async (m) => cartoesRel.push(m),
  };
  globalThis.game.packs = { get: () => null };

  const r = await rel.gerarReliquia({ categoria: "Defensivo" });
  if (r.tipo.texto !== "Aparato tecnológico") probRel.push(`tipo ${r.tipo.texto} com 10 no d20`);
  if (r.nt.texto !== "3º NT") probRel.push(`NT ${r.nt.texto} com 7 no d20`);
  if (r.instabilidade.texto !== "30%") probRel.push(`instabilidade ${r.instabilidade.texto} com 3 no d10`);
  if (r.aparato.valor !== null || r.aparato.texto !== "Defensivo") probRel.push("a letra do bloco devia decidir o aparato, sem rolar o d6");
  if (cartoesRel[0]?.whisper?.[0] !== "GM") probRel.push("o cartão da relíquia tem de ir sussurrado ao Mestre");

  // A criatura com duas letras gera duas relíquias, uma por letra.
  const zork = { name: "Zork", system: { treasure: "O, D" } };
  fila["1d20"] = [1, 1, 1, 1]; fila["1d10"] = [1, 1, 1, 1, 1, 1, 1, 1]; fila["1d6"] = [];
  const duas = await rel.gerarDaCriatura(zork);
  if (duas.length !== 2) probRel.push(`${duas.length} relíquias para "O, D", esperava 2`);
  if (!/ofensiva/.test(cartoesRel[1]?.content ?? "") || !/defensiva/.test(cartoesRel[2]?.content ?? "")) {
    probRel.push("os títulos deviam dizer qual letra gerou cada relíquia");
  }

  // T11-4: a linha 2 muda com o tipo da relíquia.
  fila["1d10"] = [2];
  const def = await rel.rolarDefeito("defensivo");
  if (!/inverso dos originais/.test(def.texto)) probRel.push(`defeito 2 de defensiva: "${def.texto}"`);
  fila["1d10"] = [2];
  const defO = await rel.rolarDefeito("ofensivo");
  if (!/voltam-se contra o usuário/.test(defO.texto)) probRel.push(`defeito 2 de ofensiva: "${defO.texto}"`);
  fila["1d10"] = [10];
  if (!/inutilizável/.test((await rel.rolarDefeito()).texto)) probRel.push("defeito 10 inutiliza a relíquia");

  globalThis.Roll = RollAntes;
  globalThis.ChatMessage = ChatAntes;

  if (probRel.length) {
    for (const x of probRel) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ relíquias: T11-3 pelas faixas do livro, a letra do bloco decide o aparato, duas letras dão duas relíquias, e a T11-4 muda com o tipo");
}

// ── A opção "Fichas Space Dragon como padrão" ──────────────────────────────
// Ligada (o padrão), o ator SEM ficha marcada é do Space Dragon — é a mesa
// de Space Dragon, onde ninguém marca ator por ator. Com a ficha do sistema
// escolhida no botão Sheet, volta a ser OD2. E as duas fichas do módulo
// seguem a opção ao se registrar.
{
  const { atorUsaFichaSD } = await import("../spacedragon-module/module/ficha.js");
  const probPad = [];
  if (!atorUsaFichaSD({ flags: {} })) probPad.push("com a opção ligada, o ator sem ficha marcada devia ser do Space Dragon");
  if (atorUsaFichaSD({ flags: { core: { sheetClass: "olddragon2e.OD2CharacterSheet" } } })) probPad.push("o ator com a ficha do sistema escolhida não pode ser do Space Dragon");
  const regPers = fichasRegistradas.find((f) => f.cfg?.label === "Ficha Space Dragon");
  const regAm = fichasRegistradas.find((f) => f.cfg?.label === "Ficha de Ameaça Space Dragon");
  if (!regPers?.cfg.makeDefault || !regAm?.cfg.makeDefault) probPad.push("com a opção ligada, as duas fichas deviam se registrar como padrão");
  if (probPad.length) {
    for (const x of probPad) console.error(`  ✘ ${x}`);
    process.exit(1);
  }
  console.log("  ✔ padrão: opção ligada, ator sem ficha marcada é do Space Dragon, e a ficha do sistema escolhida devolve o OD2");
}

// ── As fichas são registradas no ready, não no init ────────────────────────
// No Foundry 13.351 o registro de fichas é uma fila processada DEPOIS do init
// e do setup: no init a ficha do sistema não está lá para ser estendida, e as
// fichas do módulo nunca eram registradas — só aparecia na mesa de verdade.
{
  const noInit = fichasRegistradas.filter((f) => f.id === "spacedragon" && f.gancho !== "ready");
  if (noInit.length) {
    console.error(`  ✘ ficha registrada fora do ready: ${noInit.map((f) => `${f.cfg.label} (${f.gancho})`).join(", ")}`);
    process.exit(1);
  }
  console.log("  ✔ registro: as duas fichas entram no ready, quando a fila de fichas do Foundry já foi processada");
}
