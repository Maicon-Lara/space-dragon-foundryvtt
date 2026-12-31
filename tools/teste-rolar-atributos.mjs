import assert from "node:assert/strict";

// Foundry de mentira: dados viciados (uma fila de resultados) e janelas que respondem o que o teste mandar.
let fila = [];
globalThis.Roll = class {
  constructor(f) { this.formula = f; }
  async evaluate() {
    const heroico = this.formula === "4d6dl1";
    const r = fila.shift();
    const res = r.map((result) => ({ result }));
    if (heroico) { const menor = res.reduce((m, d) => (d.result < m.result ? d : m)); menor.discarded = true; menor.active = false; }
    this.dice = [{ results: res }];
    this.total = res.filter((d) => !d.discarded).reduce((s, d) => s + d.result, 0);
    return this;
  }
};
const chat = [];
globalThis.ChatMessage = { create: async (d) => chat.push(d), getSpeaker: (o) => ({ alias: o?.actor?.name ?? "Mestre" }) };
globalThis.CONFIG = { sounds: { dice: "d" } };
const avisos = [];
globalThis.ui = { notifications: { info: (m) => avisos.push(["info", m]), warn: (m) => avisos.push(["warn", m]) } };
let respostas = [];
globalThis.foundry = { applications: { api: { DialogV2: { wait: async (o) => { const r = respostas.shift(); return typeof r === "function" ? r(o) : r ?? null; } } } } };
globalThis.game = { user: { character: null } };
globalThis.canvas = { tokens: { controlled: [] } };

const M = await import("../spacedragon-module/module/rolar-atributos.js");
const { ATRIBUTOS, ESTILOS, modificador, distribuicaoValida, atualizacao, formulario, rolarAtributos, dadosDe, ajustesDaEspecie, ajusteFinal, livreValido } = M;

// Campos: colocação do módulo (Ciência em inteligencia, Intelecto em sabedoria).
assert.deepEqual(ATRIBUTOS.map((a) => a.campo), ["forca", "destreza", "constituicao", "sabedoria", "inteligencia", "carisma"]);

// Escala do Space Dragon: 10–11 neutro, faixas de dois, 1 e 29 nas pontas.
assert.equal(modificador(10), 0);
assert.equal(modificador(11), 0);
assert.equal(modificador(12), 1);
assert.equal(modificador(13), 1);
assert.equal(modificador(9), -1);
assert.equal(modificador(18), 4);
assert.equal(modificador(3), -4);
assert.equal(modificador(1), -5);
assert.equal(modificador(0), -5);
assert.equal(modificador(29), 9);
assert.equal(modificador(40), 9);

assert.equal(distribuicaoValida([0, 1, 2, 3, 4, 5]), true);
assert.equal(distribuicaoValida([0, 0, 2, 3, 4, 5]), false);
assert.equal(distribuicaoValida([0, 1, 2, 3, 4, 6]), false);
assert.equal(distribuicaoValida(null), false);
assert.deepEqual(atualizacao([17, 6, 12, 12, 7, 15], [0, 5, 2, 3, 4, 1]), {
  "system.forca": 17, "system.destreza": 15, "system.constituicao": 12,
  "system.sabedoria": 12, "system.inteligencia": 7, "system.carisma": 6,
});
assert.match(formulario([17, 6, 12, 12, 7, 15], { system: { forca: 10 } }), /Força \(FOR\) <em>— hoje 10<\/em>/);
assert.equal(dadosDe({ dice: [{ results: [{ result: 1, discarded: true }, { result: 5 }] }] }), "<s>1</s> 5");

const seisDe = (...t) => t.map((v) => [v, 0, 0].map((x, i) => (i === 0 ? v : 0))); // 3d6 "falso": o total é o primeiro dado
const lyra = () => { const g = []; return { name: "Lyra", type: "character", isOwner: true, system: { forca: 10 }, gravado: g, update: async (m) => { g.push({ ...m }); for (const k of Object.keys(m)) delete m[k]; } }; }; // o Foundry reescreve o objeto do update

// Aventureiro (o do livro), sem ficha: rola no chat e avisa.
fila = seisDe(17, 6, 12, 12, 7, 15);
let r = await rolarAtributos({ estilo: "aventureiro", gravar: true });
assert.equal(r.aplicado, false);
assert.equal(chat.at(-1).rolls.length, 6);
assert.match(chat.at(-1).content, /Aventureiro/);
assert.equal(avisos.at(-1)[0], "info");

// Clássico grava na ordem, sem janela de distribuir.
let a = lyra();
fila = seisDe(8, 9, 10, 11, 12, 13);
chat.length = 0;
r = await rolarAtributos({ estilo: "classico", gravar: true }, a);
assert.equal(r.aplicado, true);
assert.deepEqual(a.gravado[0], { "system.forca": 8, "system.destreza": 9, "system.constituicao": 10, "system.sabedoria": 11, "system.inteligencia": 12, "system.carisma": 13 });
assert.equal(chat.length, 2);
assert.match(chat[0].content, /<strong>FOR<\/strong> <strong>8<\/strong>/, "no Clássico o cartão sai na ordem dos atributos");

// Heroico: 4d6 descartando o menor; distribuição repetida avisa e reabre.
a = lyra();
fila = [[6, 6, 6, 1], [1, 1, 1, 1], [3, 3, 3, 3], [4, 4, 4, 4], [5, 5, 5, 2], [2, 2, 2, 2]];
respostas = [() => ({ ordem: [0, 0, 2, 3, 4, 5] }), () => ({ ordem: [0, 5, 2, 3, 4, 1] })];
chat.length = 0;
r = await rolarAtributos({ estilo: "heroico", gravar: true }, a);
assert.deepEqual(r.valores, [18, 3, 9, 12, 15, 6]);
assert.equal(avisos.at(-1)[0], "warn");
assert.deepEqual(a.gravado[0]["system.destreza"], 6);
assert.match(chat[0].content, /<s>1<\/s>/, "o dado descartado aparece riscado");

// Regra da casa: rerrola enquanto a soma dos modificadores for < +1, e manda todos os Rolls ao chat.
fila = [...seisDe(10, 10, 10, 10, 10, 10), ...seisDe(9, 9, 10, 11, 12, 12), ...seisDe(14, 10, 10, 10, 10, 10)];
chat.length = 0;
r = await rolarAtributos({ estilo: "aventureiro", casa: true, gravar: false }, lyra());
assert.equal(r.tentativas, 3);
assert.deepEqual(r.valores, [14, 10, 10, 10, 10, 10]);
assert.equal(chat[0].rolls.length, 18, "os conjuntos recusados vão à vista");
assert.match(chat[0].content, /3 conjuntos rolados/);

// Sem a regra: o conjunto fraco fica.
fila = seisDe(10, 10, 10, 10, 10, 10);
r = await rolarAtributos({ estilo: "aventureiro", casa: false, gravar: false }, lyra());
assert.equal(r.tentativas, 1);

// Trava: nunca rola para sempre.
fila = Array.from({ length: 6 * 20 }, () => [3, 0, 0]);
r = await rolarAtributos({ estilo: "aventureiro", casa: true, gravar: false }, lyra());
assert.equal(r.tentativas, 20);

// Cancelar a primeira janela não rola nada; cancelar a distribuição não grava.
chat.length = 0;
respostas = [null];
assert.equal(await rolarAtributos(null, lyra()), null);
assert.equal(chat.length, 0);
a = lyra();
fila = seisDe(17, 6, 12, 12, 7, 15);
respostas = [{ estilo: "aventureiro", casa: false, gravar: true }, null];
r = await rolarAtributos(null, a);
assert.equal(r.aplicado, false);
assert.equal(a.gravado.length, 0);
assert.equal(chat.length, 1, "a rolagem fica no chat");

// ── Modificador da espécie ──
const hab = (name, description, flags = {}) => ({ type: "race_ability", name, system: { description }, flags });
const androide = [hab("Resistência Física", "<p>Mais fortes que humanos comuns: <strong>+2 em Força</strong>.</p>"),
  hab("Cérebro Positrônico", "<p>... cobra o preço: <strong>−2 em Comunicação</strong> (o campo Carisma da ficha).</p>"),
  hab("Corpo Robótico", "<p>Vence qualquer JP física.</p>")];
let aj = ajustesDaEspecie({ items: androide });
assert.deepEqual(aj.fixos, { forca: 2, carisma: -2 });
assert.equal(aj.livre, null);
assert.equal(aj.mutante, false);
const humano = [hab("Diversidade e Adaptabilidade", "A diversidade de genes e culturas concede <strong>+2 em um atributo à escolha do jogador e −2 em outro</strong>. A cada 4 níveis, escolha um atributo e aumente-o em 1 ponto.")];
aj = ajustesDaEspecie({ items: humano });
assert.deepEqual(aj.fixos, {});
assert.deepEqual(aj.livre, { mais: 2, menos: 2, nome: "Diversidade e Adaptabilidade" });
assert.deepEqual(ajusteFinal(aj, { mais: "destreza", menos: "forca" }).soma, { destreza: 2, forca: -2 });
assert.equal(livreValido({ mais: "forca", menos: "forca" }), false);
assert.equal(livreValido({ mais: "forca", menos: null }), true);
// Mutante: as mutações (com +3 em Força nas opções) não entram, porque já valem no atributo efetivo.
const mutante = [hab("Aprimoramento", "Atributo Ampliado: +3 em Força, +3 em Destreza…"), hab("Degeneração", "−3 em Força…"),
  hab("Herança Humana", "Mas não recebe o bônus de +2 num atributo, a penalidade de −2 em outro, nem o incremento.")];
aj = ajustesDaEspecie({ items: mutante });
assert.deepEqual(aj.fixos, {});
assert.equal(aj.livre, null);
assert.equal(aj.mutante, true);
// Efeito passageiro ("por uma hora") não é da espécie; Star Wars: "+2 em X, −2 em Y (fixos…)".
aj = ajustesDaEspecie({ items: [hab("Estimulante", "+2 em Força por uma hora."), hab("Colosso Peludo", "+2 em Força, −2 em Comunicação (fixos — substituem o +2/−2 livre do Humano).")] });
assert.deepEqual(aj.fixos, { forca: 2, carisma: -2 });
assert.deepEqual(atualizacao([1, 6, 12, 12, 7, 15], [0, 1, 2, 3, 4, 5], { forca: -2 })["system.forca"], 1, "nunca abaixo de 1");
// Os textos reais do Star Wars SD, quando o repositório está ao lado.
{
  const { readFileSync, readdirSync, existsSync } = await import("node:fs");
  const SW = new URL("../../starwars-astro/packs-src/starwars-sd-especies", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
  if (existsSync(SW)) {
    const doPack = (nome) => { const f = readdirSync(SW).find((x) => x.startsWith(nome + "__")); const d = JSON.parse(readFileSync(`${SW}/${f}`, "utf8")); return { type: d.type, name: d.name, system: d.system, flags: d.flags ?? {} }; };
    let sw = ajustesDaEspecie({ items: [doPack("adaptavel"), doPack("em-ascensao")] });
    assert.deepEqual(sw.livre && [sw.livre.mais, sw.livre.menos], [2, 2], "Humano do Star Wars: +2/−2 à escolha");
    assert.deepEqual(sw.fixos, {});
    sw = ajustesDaEspecie({ items: [doPack("cerebro-positronico"), doPack("chassi-reforcado"), doPack("frieza-de-maquina")] });
    assert.deepEqual(sw.fixos, { carisma: -2, forca: 2 }, "Droide: o −2 em Comunicação lembrado no Cérebro não conta duas vezes");
    sw = ajustesDaEspecie({ items: [doPack("colosso-peludo"), doPack("em-ascensao"), doPack("forca-bruta")] });
    assert.deepEqual(sw.fixos, { forca: 2, carisma: -2 }, "Wookiee");
  }
}

// Androide no Clássico: grava com o ajuste, sem janela, e o cartão diz de onde veio.
a = { ...lyra(), items: androide };
fila = seisDe(8, 9, 10, 11, 12, 13);
chat.length = 0;
r = await rolarAtributos({ estilo: "classico", gravar: true }, a);
assert.equal(a.gravado[0]["system.forca"], 10);
assert.equal(a.gravado[0]["system.carisma"], 11);
assert.match(chat.at(-1).content, /Força \(FOR\): <strong>10<\/strong> \(0\) <em>8 \+2 Resistência Física<\/em>/);
assert.match(chat.at(-1).content, /com o ajuste da espécie/);

// Humano no Clássico: abre a janela só para o +2/−2; escolha no mesmo atributo avisa e reabre.
a = { ...lyra(), items: humano };
fila = seisDe(8, 9, 10, 11, 12, 13);
let janelas = [];
respostas = [(o) => { janelas.push(o.content); return { ordem: [0, 1, 2, 3, 4, 5], livre: { mais: "forca", menos: "forca" } }; },
  () => ({ ordem: [0, 1, 2, 3, 4, 5], livre: { mais: "inteligencia", menos: "carisma" } })];
r = await rolarAtributos({ estilo: "classico", gravar: true }, a);
assert.match(avisos.at(-1)[1], /especieMesmoAtributo|diferentes/);
assert.match(janelas[0], /name="mais"/);
assert.match(janelas[0], /select name="a0" disabled/, "no Clássico a ordem não se mexe");
assert.equal(a.gravado[0]["system.inteligencia"], 14);
assert.equal(a.gravado[0]["system.carisma"], 11);

// Mutante: grava o rolado e avisa que as mutações vão à parte.
a = { ...lyra(), items: mutante };
fila = seisDe(8, 9, 10, 11, 12, 13);
r = await rolarAtributos({ estilo: "classico", gravar: true }, a);
assert.equal(a.gravado[0]["system.forca"], 8);
assert.match(chat.at(-1).content, /mutações do Mutante entram à parte/);

assert.ok(ESTILOS.aventureiro.resumo.includes("Space Dragon"));
console.log("rolar-atributos: ok");
