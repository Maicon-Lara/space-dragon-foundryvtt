import assert from "node:assert/strict";

const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f) };
globalThis.game = { user: { id: "J1", isGM: false } };
globalThis.ui = { notifications: { warn() {}, info() {} } };
const hasProperty = (o, k) => k in o || k.split(".").reduce((x, p) => (x && p in x ? x[p] : undefined), o) !== undefined;
let escolha = null;
globalThis.foundry = { utils: { hasProperty }, applications: { api: { DialogV2: { prompt: async () => escolha } } } };
const cartoes = [];
globalThis.ChatMessage = { getSpeaker: ({ actor }) => ({ alias: actor.name }), create: async (d) => cartoes.push(d) };

const { serve, irmaos, planoRecarga, reservas, recarregar, ligarMunicao, grupoDe, filtrarJanelaDeDisparo } = await import("../spacedragon-module/module/municao.js");
ligarMunicao();

const SW = "Compendium.starwars-sd.starwars-sd-equipamentos.Item.";
function item(id, name, sistema, flags = {}, stats = {}) {
  return { id, name, type: "weapon", system: { quantity: 1, is_equipped: false, ...sistema }, flags, _stats: stats };
}
function ator(itens) {
  const a = {
    name: "Mesla", isOwner: true, items: itens,
    async updateEmbeddedDocuments(_, lista, opcoes) {
      for (const { _id, ...m } of lista) {
        const i = itens.find((x) => x.id === _id);
        for (const [k, v] of Object.entries(m)) i.system[k.split(".")[1]] = v;
        (ganchos.updateItem ?? []).forEach((f) => f(i, m, opcoes, game.user.id));
      }
    },
  };
  for (const i of itens) {
    i.parent = a;
    i.update = (m, o) => a.updateEmbeddedDocuments("Item", [{ _id: i.id, ...m }], o);
  }
  return a;
}
const espera = () => new Promise((r) => setTimeout(r, 10));

// Compatibilidade: perfil do Arsenal pela origem, carga pelo nome, arco/besta pela regra do QDV.
const banshee = item("w1", "Banshee Y5", { type: "ranged" }, {}, { compendiumSource: SW + "BAN" });
const curto = item("a1", "Munição · Banshee Y5 · Curto", { type: "ammunition", quantity: 30, is_equipped: true }, { "starwars-sd": { municaoArsenal: "BAN" } });
const cristal = item("a2", "Munição · Banshee Y5 · Cristalino", { type: "ammunition", quantity: 30, is_equipped: true }, { "starwars-sd": { municaoArsenal: "BAN" } });
const pistola = item("w2", "Pistola Blaster Esportiva", { type: "ranged" });
const carga = item("c1", "Carga de Energia · Pistola Blaster Esportiva", { type: "ammunition", quantity: 0, is_equipped: true });
const reserva = item("c2", "Carga de Energia · Pistola Blaster Esportiva", { type: "ammunition", quantity: 20 });
const ions = item("c3", "Carga de Íons · Pistola Blaster Esportiva", { type: "ammunition", quantity: 10 });
const arco = item("w3", "Arco longo", { type: "ranged" });
const flecha = item("f1", "Flecha (20)", { type: "ammunition", quantity: 20 });
const espada = item("w4", "Espada", { type: "melee" });
assert.equal(grupoDe(curto), "BAN");
assert.ok(serve(banshee, curto));
assert.ok(!serve(pistola, curto));
assert.ok(serve(pistola, carga) && serve(pistola, ions));
assert.ok(!serve(banshee, carga));
assert.ok(serve(arco, flecha));
assert.ok(!serve(espada, flecha));

const mesla = ator([banshee, curto, cristal, pistola, carga, reserva, ions, arco, flecha, espada]);
assert.deepEqual(irmaos(mesla, curto).map((i) => i.id), ["a2"]);
assert.deepEqual(reservas(mesla, pistola).map((i) => i.id), ["c2", "c3"]);

// Saldo compartilhado: o QDV desconta de um perfil e o outro acompanha.
await curto.update({ "system.quantity": 29 });
await espera();
assert.equal(cristal.system.quantity, 29);
// Equipar um perfil novo: ele assume o saldo de quem está em uso.
const longo = item("a3", "Munição · Banshee Y5 · Longo", { type: "ammunition", quantity: 30 }, { "starwars-sd": { municaoArsenal: "BAN" } });
mesla.items.push(longo); longo.parent = mesla;
longo.update = (m, o) => mesla.updateEmbeddedDocuments("Item", [{ _id: longo.id, ...m }], o);
await longo.update({ "system.is_equipped": true });
await espera();
assert.equal(longo.system.quantity, 29);
// Desequipado não acompanha (é reserva).
longo.system.is_equipped = false;
await curto.update({ "system.quantity": 28 });
await espera();
assert.equal(longo.system.quantity, 29);
assert.equal(cristal.system.quantity, 28);

// Recarga da mesma carga: trocam os saldos, a vazia fica no inventário com 0.
assert.deepEqual(planoRecarga(mesla, pistola, reserva), [{ _id: "c1", "system.quantity": 20 }, { _id: "c2", "system.quantity": 0 }]);
// Carga de outro tipo: troca qual está equipada.
assert.deepEqual(planoRecarga(mesla, pistola, ions), [{ _id: "c1", "system.is_equipped": false }, { _id: "c3", "system.is_equipped": true }]);
escolha = "c2";
await recarregar(mesla, pistola);
assert.equal(carga.system.quantity, 20);
assert.equal(reserva.system.quantity, 0);
assert.ok(carga.system.is_equipped && !reserva.system.is_equipped);
assert.equal(cartoes.length, 1);
assert.match(cartoes[0].content, /Mesla<\/strong> recarrega Pistola Blaster Esportiva com Carga de Energia · Pistola Blaster Esportiva \(20 disparos\)\. Gasta a ação do turno\./);
// Recarga de perfil do Arsenal: os perfis equipados recebem o saldo da reserva.
longo.system.quantity = 30;
assert.deepEqual(planoRecarga(mesla, banshee, longo), [{ _id: "a1", "system.quantity": 30 }, { _id: "a2", "system.quantity": 30 }, { _id: "a3", "system.quantity": 28 }]);
// Sem reserva: avisa e não cria cartão.
const canhao = item("w6", "Canhão portátil", { type: "ranged" });
mesla.items.push(canhao);
assert.equal(await recarregar(mesla, canhao), null);
assert.equal(cartoes.length, 1);
// Escapa o nome no cartão.
const pirata = ator([item("w5", "Rifle <b>", { type: "ranged" }), item("c5", "Carga · Rifle <b>", { type: "ammunition", quantity: 5 })]);
pirata.name = "<i>Zé</i>";
escolha = "c5";
await recarregar(pirata, pirata.items[0]);
assert.ok(!cartoes[1].content.includes("<i>Zé") && cartoes[1].content.includes("&lt;i&gt;"));

console.log("Munição · perfis com saldo compartilhado e recarga com troca de carga e cartão.");

// A janela "Disparar <arma>" do QDV fica só com as munições da arma.
{
  function janela(titulo, nomes) {
    const opcoes = nomes.map((n, i) => ({ value: `i${i}`, textContent: `${n} — 3 unidade(s) — dano 1d6`, remove() { opcoes.splice(opcoes.indexOf(this), 1); } }));
    const sel = { value: "i0", get options() { return [...opcoes]; } };
    return { app: { title: titulo }, el: { querySelector: (s) => (s === 'select[name="ammunition"]' ? sel : null) }, sel, opcoes };
  }
  const todas = ["Carga de Energia (30) · Pistola Laser", "Granada Explosiva (1) · Lança-Granadas", "Projéteis (30) · Pistola de Projéteis"];
  let j = janela("Disparar Lança-Granadas", todas);
  assert.equal(filtrarJanelaDeDisparo(j.app, j.el), 2);
  assert.deepEqual(j.opcoes.map((o) => o.value), ["i1"]);
  assert.equal(j.sel.value, "i1", "a da arma fica escolhida");
  j = janela("Disparar Pistola Laser", todas);
  filtrarJanelaDeDisparo(j.app, j.el);
  assert.deepEqual(j.opcoes.map((o) => o.value), ["i0"]);
  j = janela("Disparar Pistola de Projéteis", [...todas, "Projéteis (30)"]);
  filtrarJanelaDeDisparo(j.app, j.el);
  assert.deepEqual(j.opcoes.map((o) => o.value), ["i2", "i3"], "o genérico de projéteis também serve");
  j = janela("Disparar Blaster Estranho", todas);
  assert.equal(filtrarJanelaDeDisparo(j.app, j.el), 0, "nenhuma serve: a lista fica inteira");
  assert.equal(j.opcoes.length, 3);
  j = janela("Rolar ataque: Pistola Laser", todas);
  assert.equal(filtrarJanelaDeDisparo(j.app, j.el), 0, "outra janela não é mexida");
  j = janela("Disparar Banshee Y5", ["Munição · Banshee Y5 · Atordoar", "Munição · Banshee Y5 · Letal", "Carga de Energia (30) · Pistola Laser"]);
  filtrarJanelaDeDisparo(j.app, j.el);
  assert.deepEqual(j.opcoes.map((o) => o.value), ["i0", "i1"], "perfis do Arsenal do Star Wars SD");
  assert.ok(ganchos.renderDialog?.includes(filtrarJanelaDeDisparo));
  assert.ok(ganchos.renderDialogV2?.includes(filtrarJanelaDeDisparo));
}
