import assert from "node:assert/strict";

const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f) };
const { pagoAte, proximoNivel, marcarAntesDeSubir, marcarFichaNova, ligarBotaoPV } = await import("../spacedragon-module/module/botao-pv.js");

const ficha = ({ nivel = 1, max = 0, marca, classe = true, tipo = "character" } = {}) => ({
  type: tipo, isOwner: true,
  system: { level: nivel, hp: { max, value: max }, class: classe ? { system: { hp: 8 } } : null },
  flags: marca === undefined ? {} : { spacedragon: { pvAte: marca } },
  items: [],
});

// Sem marca: paga até o nível atual (as fichas que já existiam, inclusive as 10/10 do OD2).
assert.equal(pagoAte(ficha({ nivel: 1, max: 10 })), 1);
assert.equal(proximoNivel(ficha({ nivel: 1, max: 10 })), null);
assert.equal(pagoAte(ficha({ nivel: 4, max: 23 })), 4);
// Ficha nova nasce com marca 0 e pede o 1º nível.
assert.equal(proximoNivel(ficha({ nivel: 1, max: 10, marca: 0 })), 1);
assert.equal(marcarFichaNova({ type: "character", name: "Nova" }), true);
assert.equal(marcarFichaNova({ type: "character", system: { level: 1 } }), true);
assert.equal(marcarFichaNova({ type: "character", system: { level: 5 } }), false, "criada acima do 1º: já tem PV");
assert.equal(marcarFichaNova({ type: "character", _stats: { compendiumSource: "Compendium.x.y.Actor.z" } }), false, "veio de compêndio");
assert.equal(marcarFichaNova({ type: "character", flags: { spacedragon: { pvAte: 3 } } }), false, "cópia de ficha já marcada");
assert.equal(marcarFichaNova({ type: "monster" }), false);
assert.equal(marcarFichaNova({ type: "character", flags: { spacedragon: { nave: { tipo: "Cargueiro" } } } }), false, "nave não tem PV de nível");
const nave = ficha({ nivel: 2, max: 10, marca: 0 }); nave.flags.core = { sheetClass: "spacedragon.NaveSheet" };
assert.equal(proximoNivel(nave), null, "nave não ganha botão");
assert.equal(proximoNivel(ficha({ nivel: 4, max: 23 })), null, "ficha antiga não ganha botão");

// Com marca: um nível por vez.
assert.equal(proximoNivel(ficha({ nivel: 5, max: 23, marca: 3 })), 4);
assert.equal(proximoNivel(ficha({ nivel: 5, max: 30, marca: 5 })), null);
assert.equal(proximoNivel(ficha({ nivel: 3, max: 30, marca: 5 })), null, "desceu de nível: nada a pagar");
assert.equal(proximoNivel(ficha({ nivel: 2, max: 0, classe: false })), null, "sem classe não há dado de vida");
assert.equal(proximoNivel(ficha({ nivel: 2, max: 0, tipo: "monster" })), null);

// Subir de nível numa ficha sem marca grava o que já estava pago antes.
let m = { system: { level: 5 } };
assert.equal(marcarAntesDeSubir(ficha({ nivel: 4, max: 23 }), m), true);
assert.equal(m.flags.spacedragon.pvAte, 4);
m = { "system.level": 2 };
assert.equal(marcarAntesDeSubir(ficha({ nivel: 1, max: 10, marca: 0 }), m), false, "ficha nova já tem marca: continua devendo o 1º");
m = { system: { level: 6 } };
assert.equal(marcarAntesDeSubir(ficha({ nivel: 5, max: 30, marca: 5 }), m), false, "com marca, não mexe");
assert.equal(m.flags, undefined);
m = { system: { hp: { value: 3 } } };
assert.equal(marcarAntesDeSubir(ficha({ nivel: 4, max: 23 }), m), false, "sem mudança de nível, não mexe");

// O botão: aparece só com nível a pagar, para o dono, com a opção ligada.
function dom() {
  const filhos = [];
  const bloco = { appendChild: (b) => filhos.push(b) };
  const doc = {
    createElement: (tag) => ({
      tag, className: "", title: "", disabled: false, ouvintes: [], filhos: [], textContent: "",
      append(...x) { for (const p of x) if (typeof p === "string") this.textContent += p; else this.filhos.push(p); },
      addEventListener(t, f) { this.ouvintes.push(f); },
      remove() { filhos.splice(filhos.indexOf(this), 1); },
    }),
  };
  const raiz = {
    ownerDocument: doc,
    querySelector: (s) => (s === ".hp-values" ? { parentElement: bloco } : s === ".sd-botao-pv" ? filhos[0] ?? null : null),
  };
  return { raiz, filhos };
}
let desenhar;
const pedidos = [];
let ligado = true;
ligarBotaoPV({ ligarNaFicha: (f) => { desenhar = f; }, rolar: async (a, o) => pedidos.push(o.nivel), ligado: () => ligado });
assert.ok(ganchos.preUpdateActor?.length === 1);

let d = dom();
desenhar({ actor: ficha({ nivel: 3, max: 10, marca: 1 }) }, d.raiz);
assert.equal(d.filhos.length, 1);
assert.match(d.filhos[0].textContent, /2/);
d.filhos[0].ouvintes[0]({ preventDefault() {}, stopPropagation() {} });
await new Promise((r) => setTimeout(r, 5));
assert.deepEqual(pedidos, [2], "um clique paga o próximo nível");

d = dom();
desenhar({ actor: ficha({ nivel: 4, max: 23 }) }, d.raiz);
assert.equal(d.filhos.length, 0, "ficha antiga, sem botão");
const criacao = [];
ganchos.preCreateActor[0]({ updateSource: (u) => criacao.push(u) }, { type: "character", name: "Nova" });
assert.deepEqual(criacao, [{ "flags.spacedragon.pvAte": 0 }]);

d = dom();
const alheia = ficha({ nivel: 1, max: 10, marca: 0 }); alheia.isOwner = false;
desenhar({ actor: alheia }, d.raiz);
assert.equal(d.filhos.length, 0, "ficha de outro jogador, sem botão");

ligado = false;
d = dom();
desenhar({ actor: ficha({ nivel: 1, max: 10, marca: 0 }) }, d.raiz);
assert.equal(d.filhos.length, 0, "opção desligada");

console.log("botao-pv: ok");
