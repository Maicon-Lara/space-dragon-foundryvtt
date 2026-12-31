import assert from "node:assert/strict";

const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f) };
let resposta = null;
globalThis.foundry = { applications: { api: { DialogV2: { wait: async (o) => (typeof resposta === "function" ? resposta(o) : resposta) } } } };
const chat = [];
globalThis.ChatMessage = { create: async (d) => chat.push(d), getSpeaker: () => ({}) };

const M = await import("../spacedragon-module/module/incremento-atributo.js");
const { habilidadeDoIncremento, incrementoAte, proximoIncremento, marcarIncrementoAntesDeSubir, darIncremento, ligarIncremento } = M;

const hab = (name, description) => ({ type: "race_ability", name, system: { description }, flags: {} });
const HUMANO = hab("Diversidade e Adaptabilidade", "<p>+2 em um atributo à escolha do jogador e −2 em outro. A cada 4 níveis, escolha um atributo e aumente-o em 1 ponto.</p>");
const MUTANTE = hab("Herança Humana", "Mas não recebe o bônus de +2 num atributo, a penalidade de −2 em outro, nem o incremento de 1 ponto a cada 4 níveis.");
const SW_ANDROIDE = hab("Chassi Reforçado", "+2 em Força, −2 em Comunicação (fixos). Mantém o +1 em um atributo a cada 4 níveis.");
const ANDROIDE = hab("Resistência Física", "Mais fortes que humanos comuns: +2 em Força.");

const ficha = ({ nivel = 1, marca, itens = [HUMANO], tipo = "character", flags = {} } = {}) => {
  const g = [];
  return { type: tipo, name: "Kael", isOwner: true, system: { level: nivel, destreza: 15, forca: 12 },
    flags: { ...flags, ...(marca === undefined ? {} : { spacedragon: { atributoAte: marca } }) }, items: itens, gravado: g,
    update: async (m) => { g.push({ ...m }); } };
};

assert.equal(habilidadeDoIncremento(ficha())?.name, "Diversidade e Adaptabilidade");
assert.equal(habilidadeDoIncremento(ficha({ itens: [MUTANTE] })), null, "o Mutante não tem");
assert.equal(habilidadeDoIncremento(ficha({ itens: [ANDROIDE] })), null, "só a habilidade de Força não dá o incremento");
// O Androide do livro tem ("Demais características idênticas às do Homo sapiens"):
// pela Base Humana (1.78) ou, em ficha antiga, pela espécie.
assert.equal(habilidadeDoIncremento(ficha({ itens: [ANDROIDE, { type: "race", name: "Androide", system: { flavor: "<p><em>Homo machina</em></p>" } }] }))?.name, "Androide (Homo machina)");
assert.equal(habilidadeDoIncremento(ficha({ itens: [SW_ANDROIDE] }))?.name, "Chassi Reforçado", "o Androide do Star Wars mantém");

// Sem marca: pago até o nível atual. Com marca: múltiplos de 4.
assert.equal(incrementoAte(ficha({ nivel: 6 })), 6);
assert.equal(proximoIncremento(ficha({ nivel: 6 })), null, "ficha antiga não ganha botão");
assert.equal(proximoIncremento(ficha({ nivel: 4, marca: 3 })), 4);
assert.equal(proximoIncremento(ficha({ nivel: 3, marca: 1 })), null);
assert.equal(proximoIncremento(ficha({ nivel: 9, marca: 3 })), 4, "subiu muito: um por vez");
assert.equal(proximoIncremento(ficha({ nivel: 9, marca: 4 })), 8);
assert.equal(proximoIncremento(ficha({ nivel: 9, marca: 8 })), null);
assert.equal(proximoIncremento(ficha({ nivel: 4, marca: 1, itens: [MUTANTE] })), null);
assert.equal(proximoIncremento(ficha({ nivel: 4, marca: 1, tipo: "monster" })), null);
assert.equal(proximoIncremento(ficha({ nivel: 4, marca: 1, flags: { core: { sheetClass: "spacedragon.NaveSheet" } } })), null);

// Subir de nível sem marca grava o nível de antes.
let m = { system: { level: 4 } };
assert.equal(marcarIncrementoAntesDeSubir(ficha({ nivel: 3 }), m), true);
assert.equal(m.flags.spacedragon.atributoAte, 3);
m = { system: { level: 5 } };
assert.equal(marcarIncrementoAntesDeSubir(ficha({ nivel: 4, marca: 4 }), m), false);

// Dar: escolhe na janela, soma 1, grava a marca e manda ao chat.
let a = ficha({ nivel: 4, marca: 3 });
let janela;
resposta = (o) => { janela = o; return "destreza"; };
assert.equal(await darIncremento(a, 4), "destreza");
assert.deepEqual(a.gravado[0], { "system.destreza": 16, "flags.spacedragon.atributoAte": 4 });
assert.match(janela.content, /Destreza \(DES\) — hoje 15/);
assert.ok(janela.classes.includes("sd-dialogo"));
assert.match(chat.at(-1).content, /\+1 em Destreza<\/strong> — 15 → 16/);
// Cancelar não grava.
a = ficha({ nivel: 4, marca: 3 });
resposta = null;
assert.equal(await darIncremento(a, 4), null);
assert.equal(a.gravado.length, 0);

// O botão.
let desenhar; const pedidos = [];
ligarIncremento({ ligarNaFicha: (f) => { desenhar = f; }, ligado: () => true, dar: async (_a, n) => pedidos.push(n) });
assert.equal(ganchos.preUpdateActor.length, 1);
function dom() {
  const filhos = [];
  const bloco = { appendChild: (b) => filhos.push(b) };
  const doc = { createElement: () => ({ className: "", title: "", textContent: "", ouvintes: [], append(...x) { for (const p of x) if (typeof p === "string") this.textContent += p; }, addEventListener(t, f) { this.ouvintes.push(f); }, remove() {} }) };
  return { filhos, raiz: { ownerDocument: doc, querySelector: (s) => (s === ".hp-values" ? { parentElement: bloco } : null) } };
}
let d = dom();
desenhar({ actor: ficha({ nivel: 8, marca: 4 }) }, d.raiz);
assert.equal(d.filhos.length, 1);
assert.match(d.filhos[0].textContent, /8/);
d.filhos[0].ouvintes[0]({ preventDefault() {}, stopPropagation() {} });
await new Promise((r) => setTimeout(r, 5));
assert.deepEqual(pedidos, [8]);
d = dom();
desenhar({ actor: ficha({ nivel: 8, marca: 8 }) }, d.raiz);
assert.equal(d.filhos.length, 0);

// O texto de verdade, do compêndio (o HTML limpo deixa "níveis , escolha").
import { readFileSync, readdirSync, existsSync } from "node:fs";
const doPack = (dir, nome) => {
  const f = readdirSync(dir).find((x) => x.startsWith(nome + "__"));
  const d = JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
  return { type: d.type, name: d.name, system: d.system, flags: d.flags ?? {} };
};
const SD = new URL("../packs-src/spacedragon-especies", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
assert.equal(habilidadeDoIncremento({ items: [doPack(SD, "diversidade-e-adaptabilidade")] })?.name, "Diversidade e Adaptabilidade");
assert.equal(habilidadeDoIncremento({ items: [doPack(SD, "heranca-humana"), doPack(SD, "aprimoramento"), doPack(SD, "degeneracao")] }), null);
assert.equal(habilidadeDoIncremento({ items: [doPack(SD, "resistencia-fisica"), doPack(SD, "cerebro-positronico")] }), null);
assert.equal(habilidadeDoIncremento({ items: [doPack(SD, "base-humana")] })?.name, "Base Humana");
const SW = new URL("../../starwars-astro/packs-src/starwars-sd-especies", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
if (existsSync(SW)) {
  assert.ok(habilidadeDoIncremento({ items: [doPack(SW, "chassi-reforcado")] }));
  assert.ok(habilidadeDoIncremento({ items: [doPack(SW, "em-ascensao")] }), "Humano e Wookiee do Star Wars: \"+1 em um atributo (à escolha) a cada 4 níveis\"");
}

console.log("incremento-atributo: ok");
