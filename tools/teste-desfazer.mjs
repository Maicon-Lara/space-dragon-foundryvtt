import assert from "node:assert/strict";

// Hooks, DOM e Foundry mínimos: só o que desfazer.js toca.
const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f) };
const disparar = (n, ...a) => (ganchos[n] ?? []).forEach((f) => f(...a));
let confirmar = true;
globalThis.foundry = { applications: { api: { DialogV2: { confirm: async () => confirmar } } } };
globalThis.ui = { notifications: { info() {}, warn() {} } };
globalThis.game = { user: { id: "GM", isGM: true }, i18n: { has: (k) => k === "OD2CA.Chat.damageApplied", localize: (k) => (k === "OD2CA.Chat.damageApplied" ? "Dano aplicado" : k) } };

function ator(uuid, hp, max, flags = {}) {
  const a = {
    uuid, name: uuid, flags: { spacedragon: flags }, system: { hp: { value: hp, max } },
    statuses: new Set(), getFlag: (s, k) => a.flags[s]?.[k],
    async update(m) {
      disparar("preUpdateActor", a, m);
      for (const [k, v] of Object.entries(m)) {
        const ks = k.split("."), u = ks.pop();
        ks.reduce((o, x) => (o[x] ??= {}), a)[u] = v;
      }
    },
    async toggleStatusEffect(id, { active }) { active ? a.statuses.add(id) : a.statuses.delete(id); },
  };
  return a;
}
const atores = new Map();
globalThis.fromUuid = async (u) => atores.get(u);
globalThis.fromUuidSync = (u) => atores.get(u);

function mensagem(id, content, flags = {}) {
  const m = {
    id, content, flags: { spacedragon: flags },
    getFlag: (s, k) => m.flags[s]?.[k],
    async setFlag(s, k, v) { (m.flags[s] ??= {})[k] = v; },
    updateSource(d) { for (const [s, o] of Object.entries(d.flags)) Object.assign(m.flags[s] ??= {}, o); },
  };
  return m;
}
function html() {
  const filhos = [];
  const raiz = {
    filhos,
    querySelector: (sel) => filhos.find((f) => sel === "." + f.className) ?? null,
    appendChild: (el) => filhos.push(el),
    ownerDocument: { createElement: () => ({ handlers: {}, addEventListener(t, f) { this.handlers[t] = f; } }) },
  };
  return raiz;
}
const clicar = async (b) => { b.handlers.click({ preventDefault() {} }); await new Promise((r) => setTimeout(r, 10)); };

const { ligarDesfazer, queda, ehCartaoQdv, pvDesfeito, FLAG_DANOS } = await import("../spacedragon-module/module/desfazer.js");
ligarDesfazer();

// Funções puras.
assert.equal(queda(ator("x", 10, 10), { "system.hp.value": 4 }).depois, 4);
assert.equal(queda(ator("x", 10, 10), { system: { hp: { value: 12 } } }), null);
assert.equal(queda(ator("x", 10, 10), { name: "y" }), null);
assert.ok(ehCartaoQdv('<div class="od2ca-card"><div class="od2ca-title">Dano aplicado</div>', "Damage applied"));
assert.ok(!ehCartaoQdv('<div class="od2ca-card"><div class="od2ca-title">Teste</div>', "Dano aplicado"));
assert.equal(pvDesfeito(3, { antes: 10, depois: 3 }, 10), 10);
assert.equal(pvDesfeito(5, { antes: 10, depois: 3 }, 10), 10);
assert.equal(pvDesfeito(0, { antes: 8, depois: 0 }, 0), 8);

// QDV: queda de PV, cartão "Dano aplicado" logo depois, botão só do Mestre.
const capanga = ator("Capanga", 6, 6);
atores.set("Capanga", capanga);
await capanga.update({ "system.hp.value": 0 });
await capanga.toggleStatusEffect("unconscious", { active: true });
const outro = mensagem("m0", '<div class="od2ca-card"><div class="od2ca-title">Ataque</div></div>');
disparar("preCreateChatMessage", outro);
assert.equal(outro.flags.spacedragon.desfazer, undefined);
const cartao = mensagem("m1", '<div class="od2ca-card"><div class="od2ca-title">Dano aplicado</div></div>');
disparar("preCreateChatMessage", cartao);
assert.deepEqual(cartao.flags.spacedragon.desfazer, { alvo: "Capanga", nome: "Capanga", antes: 6, depois: 0 });
// O registro é consumido: outro cartão igual não herda.
const repetido = mensagem("m2", cartao.content);
disparar("preCreateChatMessage", repetido);
assert.equal(repetido.flags.spacedragon.desfazer, undefined);

game.user.isGM = false;
const deJogador = html();
disparar("renderChatMessageHTML", cartao, deJogador);
assert.equal(deJogador.filhos.length, 0);
game.user.isGM = true;
const h = html();
disparar("renderChatMessageHTML", cartao, h);
assert.equal(h.filhos.length, 1);
assert.equal(h.filhos[0].textContent, "Desfazer dano (6)");
await capanga.toggleStatusEffect("dead", { active: true });
const combatente = { actor: capanga, defeated: true, async update(d) { Object.assign(this, d); } };
game.combat = { combatants: [combatente] };
await clicar(h.filhos[0]);
assert.equal(capanga.system.hp.value, 6);
assert.ok(!capanga.statuses.has("unconscious"));
assert.ok(!capanga.statuses.has("dead"));
assert.equal(combatente.defeated, false);
game.combat = null;
assert.ok(cartao.flags.spacedragon.desfeito);
const h2 = html();
disparar("renderChatMessageHTML", cartao, h2);
assert.equal(h2.filhos[0].textContent, "Dano desfeito");
assert.ok(h2.filhos[0].disabled);

// PV mudaram desde o dano: pergunta; recusar não muda nada, aceitar devolve o dano.
const trex = ator("Trex", 26, 26);
atores.set("Trex", trex);
await trex.update({ "system.hp.value": 20 });
const c2 = mensagem("m3", cartao.content);
disparar("preCreateChatMessage", c2);
trex.system.hp.value = 15;
const h3 = html();
disparar("renderChatMessageHTML", c2, h3);
confirmar = false;
await clicar(h3.filhos[0]);
assert.equal(trex.system.hp.value, 15);
assert.equal(c2.flags.spacedragon.desfeito, undefined);
confirmar = true;
await clicar(h3.filhos[0]);
assert.equal(trex.system.hp.value, 21);

// Prazo: uma queda antiga não se prende ao próximo cartão.
const r = Date.now;
await ator("Velho", 5, 5).update({ "system.hp.value": 1 });
Date.now = () => r() + 60_000;
const atrasado = mensagem("m4", cartao.content);
disparar("preCreateChatMessage", atrasado);
assert.equal(atrasado.flags.spacedragon.desfazer, undefined);
Date.now = r;

// Space Dragon: o registro fica no ator e o desfazer libera o "Aplicar".
const lia = ator("Lia", 4, 10, { danosAplicados: ["c9"], [FLAG_DANOS]: [{ msg: "c9", antes: 10, depois: 4 }] });
atores.set("Lia", lia);
const cartaoSd = mensagem("c9", "<div>Dano 6</div>", { danoNoAlvo: { alvo: "Lia", dano: 6 } });
const h4 = html();
disparar("renderChatMessageHTML", cartaoSd, h4);
assert.equal(h4.filhos[0].textContent, "Desfazer dano (6)");
await clicar(h4.filhos[0]);
assert.equal(lia.system.hp.value, 10);
assert.deepEqual(lia.flags.spacedragon.danosAplicados, []);
assert.deepEqual(lia.flags.spacedragon[FLAG_DANOS], []);

console.log("Desfazer dano · QDV e Space Dragon, só para o Mestre, com prazo, confirmação e Inconsciente.");
