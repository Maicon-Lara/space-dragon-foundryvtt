import assert from "node:assert/strict";

const avisos = [];
let ligada = true;
globalThis.game = { user: { targets: new Set() }, settings: { get: (_, k) => (k === "alcanceAutomatico" ? ligada : undefined) } };
globalThis.ui = { notifications: { info: (m) => avisos.push(["info", m]), warn: (m) => avisos.push(["warn", m]) } };
globalThis.canvas = { scene: { grid: { units: "m" } }, grid: { measurePath: ([a, b]) => ({ distance: Math.hypot(b.x - a.x, b.y - a.y) }) } };

const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f) };
const { faixa, ehFogo, emMetros, modificador, instalarNoQdv, ligarAlcance, anotarCartao, tabelaDaArma, faixaDoDisparo } = await import("../spacedragon-module/module/alcance.js");

// A tabela do Cap. 7 com o alcance da T5-1.
assert.deepEqual(faixa(2, 15, { fogo: true }), { id: "queimaRoupa", ataque: 2, dano: 2, max: 45 });
assert.equal(faixa(2, 15).id, "curta");
assert.equal(faixa(15, 15).id, "curta");
assert.equal(faixa(16, 15).ataque, -2);
assert.equal(faixa(30, 15).ataque, -2);
assert.equal(faixa(45, 15).ataque, -4);
assert.equal(faixa(46, 15).id, "fora");
assert.equal(faixa(10, 0), null);
assert.equal(emMetros(30, "ft"), 30 * 0.3048);
assert.equal(emMetros(5, "quadrados"), null);
assert.ok(ehFogo({ name: "Pistola Laser", system: { type: "ranged" } }));
assert.ok(!ehFogo({ name: "Arco para Flechas", system: { type: "ranged" } }));

const token = (x, actor) => ({ center: { x, y: 0 }, actor, controlled: true });
const alvo = { name: "Pirata", uuid: "Actor.P" };
const atirador = { name: "Mesla", uuid: "Actor.M", type: "character", system: {}, getActiveTokens: () => [token(0)] };
const pistola = { id: "w1", name: "Pistola Laser", system: { type: "ranged", shoot_range: 15 } };
const espada = { id: "w2", name: "Espada", system: { type: "melee" } };
const mira = (x) => { game.user.targets = new Set([token(x, alvo)]); };
const ctx = { weapon: pistola, item: pistola, attackBasis: "bad", targetActor: alvo };

// O QDV soma modifierDelta na fórmula: a faixa entra por ali.
const api = { modifierDelta: () => 1, modifierDeltaExcluding: () => 1 };
assert.ok(instalarNoQdv(api));
assert.ok(!instalarNoQdv(api));
mira(25);
assert.equal(api.modifierDelta(atirador, "attack", ctx), 1 - 2);
assert.equal(api.modifierDeltaExcluding(atirador, "attack", ["x"], ctx), 1 - 2);
assert.equal(api.modifierDelta(atirador, "damage", ctx), 1);
assert.equal(api.modifierDelta(atirador, "save", ctx), 1);
assert.match(avisos.at(-1)[1], /distância média \(25 m\)/);
mira(40);
assert.equal(modificador(atirador, "attack", ctx), -4);
mira(2);
assert.equal(modificador(atirador, "attack", ctx), 2);
assert.equal(modificador(atirador, "damage", ctx), 2);
mira(60);
assert.equal(modificador(atirador, "attack", ctx), 0);
assert.equal(avisos.at(-1)[0], "warn");
assert.match(avisos.at(-1)[1], /fora de alcance \(máximo 45 m\)/);
// Sem penalidade: corpo a corpo, sem alvo, dois alvos, cena fora de metro, opção desligada.
mira(25);
assert.equal(modificador(atirador, "attack", { weapon: espada, attackBasis: "bac" }), 0);
game.user.targets = new Set();
assert.equal(modificador(atirador, "attack", ctx), 0);
game.user.targets = new Set([token(25, alvo), token(30, { uuid: "Actor.Q" })]);
assert.equal(modificador(atirador, "attack", ctx), 0);
mira(25);
canvas.scene.grid.units = "hex";
assert.equal(modificador(atirador, "attack", ctx), 0);
canvas.scene.grid.units = "m";
ligada = false;
assert.equal(modificador(atirador, "attack", ctx), 0);
ligada = true;
assert.equal(modificador(atirador, "attack", ctx), -2);

// O cartão do QDV ganha a linha "Alcance" logo depois do ataque com faixa.
const cartao = () => ({ speaker: { actor: atirador.id }, content: '<div class="od2ca-card"><div class="od2ca-title">Ataque</div><dl><dt>Total</dt><dd>14</dd></dl></div>' });
atirador.id = "M";
mira(25);
modificador(atirador, "attack", ctx);
const msg = { updateSource(d) { this.content = d.content; } };
ligarAlcance();
await new Promise((r) => setTimeout(r, 5));
ganchos.preCreateChatMessage[0](msg, cartao());
assert.match(msg.content, /<dt>Alcance<\/dt><dd class="sd-alcance">distância média \(25 m\) −2<\/dd><\/dl>/);
// Uma vez só: o próximo cartão, sem ataque novo, fica como está.
const outro = { updateSource(d) { this.content = d.content; } };
assert.equal(anotarCartao(outro, cartao()), false);
mira(2);
modificador(atirador, "attack", ctx);
const perto = { updateSource(d) { this.content = d.content; } };
anotarCartao(perto, cartao());
assert.match(perto.content, /queima-roupa \(2 m\) \+2, \+2 no dano/);
// Curta não anota; cartão de outro ator também não.
mira(10);
modificador(atirador, "attack", ctx);
assert.equal(anotarCartao({ updateSource() {} }, cartao()), false);
mira(25);
modificador(atirador, "attack", ctx);
assert.equal(anotarCartao({ updateSource() {} }, { ...cartao(), speaker: { actor: "OUTRO" } }), false);

// Arma do Star Wars SD: vale a tabela escrita na descrição, não a do Space Dragon.
const blaster = { id: "w9", name: "Pistola Blaster Esportiva", system: { type: "ranged", shoot_range: 20,
  description: "<p>Dano 2d4, tipo Energia. Alcance — Pistolas: queima-roupa 0–20 m (+2), curto 21–40 (−2), médio 41–60 (−5), longo 61–80 (−10). Disponibilidade: Licenciada.</p>" } };
assert.deepEqual(tabelaDaArma(blaster), { queima: 20, modQueima: 2, curto: 40, modCurto: -2, medio: 60, modMedio: -5, longo: 80, modLongo: -10 });
const ctxB = { weapon: blaster, item: blaster, attackBasis: "bad", targetActor: alvo };
const casos = [[10, "queimaRoupa", 2], [20, "queimaRoupa", 2], [25, "curta", -2], [60, "media", -5], [70, "longa", -10], [90, "fora", 0]];
for (const [m, id, mod] of casos) {
  const f = faixaDoDisparo(atirador, blaster, m);
  assert.equal(f.id, id, `${m} m`);
  assert.equal(f.ataque, mod, `${m} m`);
  assert.equal(f.dano, 0);
}
assert.equal(faixaDoDisparo(atirador, blaster, 90).max, 80);
mira(25);
assert.equal(modificador(atirador, "attack", ctxB), -2);
assert.equal(modificador(atirador, "damage", ctxB), 0);
const cartaoB = { updateSource(d) { this.content = d.content; } };
anotarCartao(cartaoB, cartao());
assert.match(cartaoB.content, /curta \(25 m\) −2<\/dd>/);
// Arremesso com tabela (Star Wars) entra; arremesso sem tabela (Space Dragon) não.
const granada = { id: "g", name: "Granada de Fragmentação", system: { type: "throwing", throw_range: 6, description: "Alcance — Arremesso: queima-roupa 0–6 m (+2), curto 7–8 (−2), médio 9–10 (−5), longo 11–12 (−10)." } };
assert.equal(faixaDoDisparo(atirador, granada, 9).ataque, -5);
assert.equal(faixaDoDisparo(atirador, { name: "Faca", system: { type: "throwing", throw_range: 3 } }, 5), null);
// Texto sem a tabela completa: volta para a tabela do Space Dragon.
assert.equal(tabelaDaArma({ system: { description: "Alcance — Pistolas: queima-roupa 0–20 m (+2)." } }), null);

console.log("Alcance · queima-roupa, média, longa e fora de alcance somados no ataque do QDV.");
