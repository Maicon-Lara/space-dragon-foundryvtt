import assert from "node:assert/strict";
import { instalarLang } from "./lang-de-teste.mjs";

const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f), once() {} };
const avisos = [];
globalThis.ui = { notifications: { warn: (m) => avisos.push(m), info() {} } };
let resposta = null;
globalThis.foundry = { applications: { api: { DialogV2: { prompt: async () => resposta, wait: async () => resposta } } } };
const cartoes = [];
globalThis.ChatMessage = { getSpeaker: ({ actor }) => ({ alias: actor?.name }), create: async (d) => cartoes.push(d) };
const atores = [];
globalThis.game = { user: { isGM: true, character: null }, actors: { find: (f) => atores.find(f), filter: (f) => atores.filter(f), get: (id) => atores.find((a) => a.id === id) } };
const uuids = new Map();
globalThis.fromUuidSync = (u) => uuids.get(u);
instalarLang();

const { ehBau, planoDoDrop, copiaPara, mover, aoSoltar, moverCreditos } = await import("../spacedragon-module/module/bau.js");

let seq = 0;
function item(dono, name, type, system = {}, extra = {}) {
  const i = {
    id: `i${++seq}`, name, type, parent: dono, system: { quantity: 1, is_equipped: false, ...system }, flags: extra.flags ?? {}, _stats: extra._stats ?? {},
    get uuid() { return `Actor.${dono.id}.Item.${this.id}`; },
    toObject() { return structuredClone({ _id: this.id, name: this.name, type: this.type, system: this.system, flags: this.flags, _stats: this._stats }); },
    async update(m) { for (const [k, v] of Object.entries(m)) this.system[k.split(".")[1]] = v; },
  };
  dono.items.push(i);
  uuids.set(i.uuid, i);
  return i;
}
function ator(id, name, { bau = false, dono = true, gp = 0 } = {}) {
  const a = {
    id, name, documentName: "Actor", type: "character", isOwner: dono, flags: bau ? { spacedragon: { bau: true } } : {},
    system: { economy: { gp } }, items: [],
    async createEmbeddedDocuments(_, lista) { return lista.map((d) => item(a, d.name, d.type, d.system, d)); },
    async deleteEmbeddedDocuments(_, ids) { a.items = a.items.filter((i) => !ids.includes(i.id)); },
    async update(m) { a.system.economy.gp = m["system.economy.gp"]; },
  };
  a.items.get = (x) => a.items.find((i) => i.id === x);
  atores.push(a);
  return a;
}
const solta = (it, alvoLinha = null) => ({
  dataTransfer: { getData: () => JSON.stringify({ type: "Item", uuid: it.uuid }) },
  target: { closest: () => (alvoLinha ? { dataset: { itemId: alvoLinha.id } } : null) },
  preventDefault() { this.parou = true; }, stopPropagation() {}, stopImmediatePropagation() {},
});

const bau = ator("B", "Baú da Tripulação", { bau: true, gp: 500 });
const mesla = ator("M", "Mesla", { gp: 20 });
const darian = ator("D", "Darian");
assert.ok(ehBau(bau) && !ehBau(mesla));

// Quem decide: só movimento com o baú; recipiente e item fora do inventário ficam de fora.
const carga = item(bau, "Carga de Energia", "weapon", { type: "ammunition", quantity: 5 });
const mochila = item(mesla, "Mochila", "container");
const faca = item(mesla, "Faca", "weapon", { is_equipped: true }, { flags: { "old-dragon-2-qualidade-de-vida": { parentContainerId: "x", outra: 1 } } });
const poder = item(mesla, "Empurrão", "spell");
assert.deepEqual(planoDoDrop(carga, mesla), { origem: bau, alvo: mesla, pegar: true });
assert.equal(planoDoDrop(faca, bau).pegar, false);
assert.equal(planoDoDrop(faca, darian), null);
assert.equal(planoDoDrop(mochila, bau), null);
assert.equal(planoDoDrop(carga, mesla, mochila), null);
assert.equal(planoDoDrop(poder, bau), null);
assert.equal(planoDoDrop(carga, bau), null);
const copia = copiaPara(faca, 1);
assert.ok(!("_id" in copia) && copia.system.is_equipped === false && !copia.flags["old-dragon-2-qualidade-de-vida"].parentContainerId && copia.flags["old-dragon-2-qualidade-de-vida"].outra === 1);

// Pegar 2 de 5: o baú fica com 3, a Mesla ganha uma pilha de 2 e sai o cartão.
resposta = 2;
let ev = solta(carga);
assert.equal(await aoSoltar(ev, mesla), true);
assert.ok(ev.parou);
assert.equal(carga.system.quantity, 3);
const naMesla = mesla.items.find((i) => i.name === "Carga de Energia");
assert.equal(naMesla.system.quantity, 2);
assert.match(cartoes.at(-1).content, /Mesla<\/strong> pegou 2 × Carga de Energia do Baú/);
// Pegar o resto: soma na pilha que já existe e o item some do baú.
resposta = 3;
await aoSoltar(solta(carga), mesla);
assert.equal(naMesla.system.quantity, 5);
assert.ok(!bau.items.includes(carga));
// Depositar a faca (1 unidade, sem pergunta): sai da Mesla, entra desequipada e fora do recipiente.
resposta = null;
await aoSoltar(solta(faca), bau);
assert.ok(!mesla.items.includes(faca));
const facaNoBau = bau.items.find((i) => i.name === "Faca");
assert.ok(facaNoBau && !facaNoBau.system.is_equipped && !facaNoBau.flags["old-dragon-2-qualidade-de-vida"].parentContainerId);
assert.match(cartoes.at(-1).content, /depositou 1 × Faca/);
// Cancelar a pergunta não move nada.
const kits = item(bau, "Kit médico", "misc", { quantity: 4 });
resposta = null;
const antes = cartoes.length;
await aoSoltar(solta(kits), mesla);
assert.equal(kits.system.quantity, 4);
assert.equal(cartoes.length, antes);
// Sem ser dono da ficha de destino: avisa e não move.
const alheio = ator("X", "Alheio", { dono: false });
resposta = 1;
await aoSoltar(solta(kits), alheio);
assert.equal(kits.system.quantity, 4);
assert.match(avisos.at(-1), /Proprietário das duas fichas/);
// Recipiente solto no baú: o drop não é deste módulo (o QDV move).
const ev2 = solta(mochila);
assert.equal(await aoSoltar(ev2, bau), false);
assert.ok(!ev2.parou && mesla.items.includes(mochila));
assert.equal(await mover(kits, mesla, 9), 0);

// Créditos: pegar e depositar, sem deixar ficar negativo.
assert.equal(await moverCreditos(bau, mesla, 120, true), 120);
assert.deepEqual([bau.system.economy.gp, mesla.system.economy.gp], [380, 140]);
assert.match(cartoes.at(-1).content, /Mesla<\/strong> pegou 120 CR/);
assert.equal(await moverCreditos(bau, mesla, 40, false), 40);
assert.deepEqual([bau.system.economy.gp, mesla.system.economy.gp], [420, 100]);
assert.equal(await moverCreditos(bau, mesla, 999, false), 0);
assert.match(avisos.at(-1), /Mesla só tem 100 CR/);
assert.equal(await moverCreditos(bau, mesla, 0, true), 0);

console.log("Baú da Tripulação · pegar e depositar movem sem duplicar, créditos sem saldo negativo.");
