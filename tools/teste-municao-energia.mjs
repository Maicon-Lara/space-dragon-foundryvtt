import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f) };

const { ARMAS_DE_ENERGIA, DISPAROS, nomeDaCarga, ehArmaDeEnergia, armasSemCarga, cargasQueFaltam, darCargasNoReady, ajusteDeProjeteis, ajustarProjeteisNoReady } =
  await import("../spacedragon-module/module/municao-energia.js");
const { serve } = await import("../spacedragon-module/module/municao.js");
const { ARMAS } = await import("./data/equipamento.mjs");

const arma = (name, type = "ranged") => ({ name, type: "weapon", system: { type } });
const mun = (name, extra = {}) => ({ name, type: "weapon", system: { type: "ammunition", quantity: DISPAROS, ...extra } });

// A lista bate com a T5-1 e só tem arma de disparo com dano.
for (const n of ARMAS_DE_ENERGIA) {
  const a = ARMAS.find((x) => x.nome === n);
  assert.ok(a, `${n} está na T5-1`);
  assert.ok(a.dano && /^F/.test(a.tipo), `${n} é arma de fogo com dano`);
}

// O compêndio: uma carga por arma, 30 disparos, sem preço, com o dano da arma.
const pasta = path.join(AQUI, "..", "packs-src", "spacedragon-equipamento");
const doPacote = fs.readdirSync(pasta).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(pasta, f), "utf8")));
const cargas = doPacote.filter((d) => /^Carga de Energia/.test(d.name));
assert.equal(cargas.length, ARMAS_DE_ENERGIA.length);
const pistola = doPacote.find((d) => d.name === "Pistola Laser");
const cargaPistola = cargas.find((c) => c.name === nomeDaCarga("Pistola Laser"));
assert.ok(cargaPistola, "Carga de Energia (30) · Pistola Laser");
assert.equal(cargaPistola.system.type, "ammunition");
assert.equal(cargaPistola.system.quantity, 30);
assert.equal(cargaPistola.system.cost, "");
assert.equal(cargaPistola.system.damage, pistola.system.damage, "o QDV rola o dano da munição");
assert.equal(cargas.find((c) => c.name.endsWith("Disparador Protônico")).system.damage, "2d6");
assert.equal(cargas.find((c) => c.name.endsWith("Pistola Autodestrutiva")).system.damage, "1d6", "só o dado, sem a área");
for (const c of cargas) assert.equal(c.folder, pistola.folder, "na pasta Armas");

// A recarga da ficha reconhece a carga certa, e não a de outra arma.
assert.equal(serve(arma("Pistola Laser"), mun(nomeDaCarga("Pistola Laser"))), true);
assert.equal(serve(arma("Rifle Laser"), mun(nomeDaCarga("Pistola Laser"))), false);
assert.equal(serve(arma("Fuzil de Laser"), mun(nomeDaCarga("Rifle Laser"))), false);
// …e as munições do livro que a recarga não reconhecia.
assert.equal(serve(arma("Pistola de Projéteis"), mun("Projéteis (30)")), true);
assert.equal(serve(arma("Rifle de Projéteis"), mun("Projéteis Explosivos (10)")), true);
assert.equal(serve(arma("Lança-Mísseis"), mun("Míssil (1)")), true);
assert.equal(serve(arma("Pistola Laser"), mun("Projéteis (30)")), false);

// Quem precisa de carga.
assert.equal(ehArmaDeEnergia(arma("Pistola Laser")), true);
assert.equal(ehArmaDeEnergia(arma("Pistola de Projéteis")), false);
assert.equal(ehArmaDeEnergia(arma("Pistola Laser", "melee")), false);
const ator = (itens) => ({ items: itens, criados: [], async createEmbeddedDocuments(_, l) { this.criados.push(...l); } });
assert.deepEqual(armasSemCarga(ator([arma("Pistola Laser"), arma("Espada de Energia", "melee")])).map((a) => a.name), ["Pistola Laser"]);
assert.deepEqual(armasSemCarga(ator([arma("Pistola Laser"), mun(nomeDaCarga("Pistola Laser"), { quantity: 0 })])), [], "carga vazia já conta: não ganha outra");
assert.deepEqual(armasSemCarga(ator([arma("Pistola Laser"), arma("Pistola Laser")])).length, 1, "duas pistolas, uma carga");

const modelos = cargas.map((c) => ({ ...c, uuid: `Compendium.spacedragon.spacedragon-equipamento.Item.${c._id}` }));
const [nova] = cargasQueFaltam(ator([arma("Pistola Laser")]), modelos);
assert.equal(nova.name, nomeDaCarga("Pistola Laser"));
assert.equal(nova.system.is_equipped, true);
assert.equal(nova.system.quantity, 30);
assert.equal(nova._id, undefined);
assert.equal(nova.folder, undefined);
assert.match(nova._stats.compendiumSource, /spacedragon-equipamento\.Item\./);

// A migração: uma vez por mundo, só o Mestre ativo.
const opcoes = { cargasDeEnergia: false };
const lyra = ator([arma("Pistola Laser"), arma("Rifle de Plasma")]);
const kael = ator([arma("Pistola Laser"), mun(nomeDaCarga("Pistola Laser"), { quantity: 4 })]);
const avisos = [];
globalThis.ui = { notifications: { info: (m) => avisos.push(m) } };
globalThis.game = {
  user: { id: "M", isGM: true }, users: { activeGM: { id: "M" } },
  settings: { get: (_, k) => opcoes[k], set: async (_, k, v) => { opcoes[k] = v; } },
  packs: { get: () => ({ getDocuments: async () => modelos.map((m) => ({ ...m, toObject: () => structuredClone(m) })) }) },
  actors: [lyra, kael],
};
assert.equal(await darCargasNoReady(), 2);
assert.deepEqual(lyra.criados.map((c) => c.name).sort(), [nomeDaCarga("Pistola Laser"), nomeDaCarga("Rifle de Plasma")].sort());
assert.equal(kael.criados.length, 0, "quem já tem carga fica como está");
assert.equal(opcoes.cargasDeEnergia, true);
assert.equal(avisos.length, 1);
assert.equal(await darCargasNoReady(), 0, "não roda de novo");

opcoes.cargasDeEnergia = false;
game.user.isGM = false;
assert.equal(await darCargasNoReady(), 0, "jogador não grava");
game.user.isGM = true;
game.users.activeGM = { id: "OUTRO" };
assert.equal(await darCargasNoReady(), 0, "só o Mestre ativo grava");

// Munições por arma (1.73): o dano que o QDV rola.
const dano = (n) => doPacote.find((d) => d.name === n)?.system;
assert.equal(dano("Projéteis (30) · Pistola de Projéteis").damage, "1d8");
assert.equal(dano("Projéteis (30) · Rifle de Projéteis").damage, "1d10");
assert.equal(dano("Projéteis Explosivos (10) · Pistola de Projéteis").damage, "1d8+1d4");
assert.equal(dano("Projéteis Explosivos (10) · Rifle de Projéteis").damage, "1d10+1d4");
assert.equal(dano("Granada Elétrica (1) · Lança-Granadas").damage, "1d8");
assert.equal(dano("Granada Explosiva (1) · Lança-Granadas").damage, "1d10");
assert.equal(dano("Granada Explosiva (1) · Lança-Granadas").cost, "30.000 créditos", "preço da granada da T5-1");
assert.equal(dano("Projéteis (30) · Pistola de Projéteis").type, "ammunition");
assert.equal(doPacote.some((d) => d.name === "Projéteis (30)"), false, "o genérico saiu");
assert.equal(serve(arma("Lança-Granadas"), mun("Granada Elétrica (1) · Lança-Granadas")), true);
assert.equal(serve(arma("Lança-Granadas"), { name: "Granada Elétrica (1)", type: "weapon", system: { type: "throwing" } }), false);

// O genérico que já estava na ficha ganha nome e dano no lugar.
const item = (id, name, sistema) => ({ id, name, type: "weapon", system: sistema });
const comPistola = { items: [item("p", "Pistola de Projéteis", { type: "ranged", damage: "1d8" }), item("m", "Projéteis (30)", { type: "ammunition", damage: "", quantity: 12 }), item("x", "Projéteis Explosivos (10)", { type: "ammunition", damage: "", quantity: 3 })] };
assert.deepEqual(ajusteDeProjeteis(comPistola, comPistola.items[1]), { _id: "m", name: "Projéteis (30) · Pistola de Projéteis", "system.damage": "1d8" });
assert.deepEqual(ajusteDeProjeteis(comPistola, comPistola.items[2]), { _id: "x", name: "Projéteis Explosivos (10) · Pistola de Projéteis", "system.damage": "1d8+1d4" });
const comAsDuas = { items: [...comPistola.items, item("r", "Rifle de Projéteis", { type: "ranged", damage: "1d10" })] };
assert.equal(ajusteDeProjeteis(comAsDuas, comAsDuas.items[1]), null, "com as duas armas, o jogador escolhe");
const semArma = { items: [comPistola.items[1]] };
assert.equal(ajusteDeProjeteis(semArma, semArma.items[0]), null);
assert.equal(ajusteDeProjeteis(comPistola, item("j", "Projéteis (30) · Pistola de Projéteis", { type: "ammunition", damage: "1d8" })), null, "já ajustado fica");

const mudados = [];
game.users.activeGM = { id: "M" };
game.actors = [{ ...comPistola, async updateEmbeddedDocuments(_, l) { mudados.push(...l); } }];
assert.equal(await ajustarProjeteisNoReady(), 2);
assert.equal(mudados.length, 2);

console.log("municao-energia: ok");
