import assert from "node:assert/strict";

const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f) };

const { textoDoDano, desenharDano, ajustarJanela, ligarDanoDisparo } = await import("../spacedragon-module/module/dano-disparo.js");

const arma = (tipo, dano, bonus = 0) => ({ type: "weapon", system: { type: tipo, damage: dano, bonus_damage: bonus } });
const ator = (raca = 0, itens = {}) => ({ system: { raceBonusDamage: () => raca }, items: { get: (id) => itens[id] } });

// O texto: só arma de disparo com dano; bônus da arma e da raça somados, nunca Força.
assert.equal(textoDoDano(arma("ranged", "1d6"), ator()), "1d6");
assert.equal(textoDoDano(arma("ranged", "1d6", 1), ator()), "1d6+1");
assert.equal(textoDoDano(arma("ranged", "1d8", 1), ator(-2)), "1d8-1");
assert.equal(textoDoDano(arma("ranged", " 2d4 "), ator()), "2d4");
assert.equal(textoDoDano(arma("melee", "1d8"), ator()), null, "corpo a corpo o OD2 já mostra");
assert.equal(textoDoDano(arma("ammunition", "1d6"), ator()), null, "munição o OD2 já mostra");
assert.equal(textoDoDano(arma("ranged", ""), ator()), null, "arco sem dano próprio fica como está");
assert.equal(textoDoDano({ type: "armor", system: { type: "ranged", damage: "1d6" } }, ator()), null);
assert.equal(textoDoDano(arma("ranged", "1d6"), { system: { raceBonusDamage: () => { throw new Error("x"); } } }), "1d6", "erro no bônus de raça não derruba a ficha");

// Um pedaço de DOM: a linha de ataque com o botão de dano só com o ícone.
function botao(texto = "") {
  const cls = new Set(["damage-roll"]);
  const b = {
    textContent: texto, ouvintes: [],
    classList: { contains: (c) => cls.has(c), add: (c) => cls.add(c) },
    append(t) { this.textContent += t; },
    addEventListener(tipo, fn) { this.ouvintes.push([tipo, fn]); },
  };
  return b;
}
function linha(id, b) {
  return { dataset: { itemId: id }, querySelector: (s) => (s === ".weapon-damage .damage-roll" ? b : null) };
}
const bPist = botao(), bEspada = botao("1d8+2"), bArco = botao();
const raiz = { querySelector: () => null, querySelectorAll: () => [linha("p", bPist), linha("e", bEspada), linha("a", bArco)] };
const itens = { p: arma("ranged", "1d6", 1), e: arma("melee", "1d8"), a: arma("ranged", "") };
const app = { actor: ator(0, itens) };

desenharDano(app, raiz);
assert.equal(bPist.textContent, " 1d6+1");
assert.equal(bEspada.textContent, "1d8+2", "não mexe na linha que o OD2 já escreveu");
assert.equal(bArco.textContent, "");
desenharDano(app, raiz);
assert.equal(bPist.textContent, " 1d6+1", "redesenhar não repete o texto");
assert.equal(bPist.ouvintes.length, 1);

// A janela: só marca "À distância" se o clique veio de arma de disparo, e uma vez.
function janela() {
  const sel = {
    value: "melee", eventos: 0,
    options: [{ value: "melee" }, { value: "throwing" }, { value: "ranged" }],
    dispatchEvent() { this.eventos++; },
  };
  return { sel, el: { querySelector: (s) => (s === "select#attack-mode" ? sel : null) } };
}
const espera = () => new Promise((r) => setTimeout(r, 5));

const j0 = janela();
assert.equal(ajustarJanela({}, j0.el), false, "sem clique na pistola, não mexe");

bPist.ouvintes[0][1]();
const j1 = janela();
assert.equal(ajustarJanela({}, j1.el), true);
await espera();
assert.equal(j1.sel.value, "ranged");
assert.equal(j1.sel.eventos, 1, "dispara o change para a fórmula da janela se refazer");

const j2 = janela();
assert.equal(ajustarJanela({}, j2.el), false, "a marca vale para uma janela só");

bPist.ouvintes[0][1]();
assert.equal(ajustarJanela({}, { querySelector: () => null }), false, "outra janela (sem o seletor) não consome a marca");
const j3 = janela();
assert.equal(ajustarJanela({}, j3.el), true);
await espera();
assert.equal(j3.sel.value, "ranged");

// Ganchos ligados.
const fichas = [];
ligarDanoDisparo((f) => fichas.push(f));
assert.deepEqual(fichas, [desenharDano]);
assert.ok(ganchos.renderDialog?.includes(ajustarJanela));
assert.ok(ganchos.renderDialogV2?.includes(ajustarJanela));
assert.ok(ganchos.renderOD2RetainerSheet?.includes(desenharDano));

console.log("dano-disparo: ok");
