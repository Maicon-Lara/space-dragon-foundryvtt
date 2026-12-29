// Teste da interface nova (em teste, 1.52).
//
// O que mais importa aqui é a primeira metade: com a opção DESLIGADA, nenhuma
// ficha muda. A mesa joga com ela desligada até o Mestre aprovar.
//
// Uso: node tools/teste-interface-nova.mjs
import assert from "node:assert/strict";

const ganchos = {};
globalThis.Hooks = { on: (n, f) => (ganchos[n] ??= []).push(f), once() {} };
let ligada = false;
globalThis.game = { settings: { get: (m, k) => (m === "spacedragon" && k === "interfaceNova" ? ligada : undefined), register() {} } };
const classes = new Set();
globalThis.document = { body: { classList: { toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)) } } };

const { ajustarFichaDePersonagem, ajustarFichaDePoder, ajustarTamanhoDoItem, ligarInterfaceNova } = await import("../spacedragon-module/module/interface-nova.js");

// ── Um DOM de mentira, só com o que o código toca ──
const texto = (t) => ({ nodeType: 3, textContent: t });
function el(seletor, textos = [], extra = {}) {
  const attrs = {}; const cls = new Set();
  return { seletor, childNodes: textos.map(texto), textContent: textos.join(""), attrs, cls,
    setAttribute: (k, v) => (attrs[k] = v), classList: { add: (c) => cls.add(c) }, ...extra };
}
function raizCom(mapa) {
  return {
    querySelector: (s) => (mapa[s] ?? [])[0] ?? null,
    querySelectorAll: (s) => mapa[s] ?? [],
  };
}
const ler = (e) => e.childNodes.map((n) => n.textContent).join("");

function fichaDePersonagem() {
  const classe = el(".character-class a.item-edit", ["Mandaloriano..."]);
  const raca = el(".character-race a.item-edit", ["Chiss"]);
  const vazio = el("p", ["Adicione magias para que sejam listadas aqui."]);
  const custo = el(".item-cost", ["\n  50 PO\n"]);
  const montarias = el(".type", ["Montarias & Transportes"]);
  const armas = el(".type", ["Armas"]);
  const raiz = raizCom({
    ".character-class a.item-edit": [classe], ".character-race a.item-edit": [raca],
    ".character-tab-spells p.text-center": [vazio], "li.item .item-cost": [custo], ".type": [montarias, armas],
  });
  const ator = { type: "character", items: [{ type: "class", name: "Mandaloriano — Veterano" }, { type: "race", name: "Chiss" }] };
  return { raiz, ator, classe, raca, vazio, custo, montarias, armas };
}
function fichaDePoder(system) {
  const arcana = el(".arcane > label", ["Arcana"]); arcana.textContent = "Arcana";
  const tradicoes = Object.fromEntries(["divine", "necromancer", "illusionist"].map((t) => [t, el(`.${t}`)]));
  const raiz = raizCom({ ".arcane > label": [arcana], ...Object.fromEntries(Object.entries(tradicoes).map(([t, e]) => [`.${t}`, [e]])) });
  return { raiz, item: { type: "spell", system }, arcana, tradicoes };
}

// ── Desligada: nada muda ──
ligarInterfaceNova();
assert.ok(!classes.has("sd-ui-nova"), "desligada, o <body> não ganha a classe");
assert.ok(ganchos.renderOD2CharacterSheet?.length && ganchos.renderOD2ItemSheet?.length);
{
  const f = fichaDePersonagem();
  ajustarFichaDePersonagem({ actor: f.ator }, f.raiz);
  assert.equal(ler(f.classe), "Mandaloriano...");
  assert.equal(ler(f.vazio), "Adicione magias para que sejam listadas aqui.");
  assert.match(ler(f.custo), /50 PO/);
  assert.equal(ler(f.montarias), "Montarias & Transportes");
  const p = fichaDePoder({ arcane: 4, divine: null, necromancer: null, illusionist: null });
  ajustarFichaDePoder({ item: p.item }, p.raiz);
  assert.equal(p.arcana.textContent, "Arcana");
  assert.equal(p.tradicoes.divine.cls.size, 0);
  const janela = { position: { width: 530, height: 340 }, setPosition(p) { Object.assign(this.position, p); } };
  ajustarTamanhoDoItem(janela);
  assert.deepEqual(janela.position, { width: 530, height: 340 }, "desligada, a ficha de item abre do tamanho de sempre");
}

// ── Ligada ──
ligada = true;
ligarInterfaceNova();
assert.ok(classes.has("sd-ui-nova"));
{
  const f = fichaDePersonagem();
  ajustarFichaDePersonagem({ actor: f.ator }, f.raiz);
  assert.equal(f.classe.textContent, "Mandaloriano — Veterano", "o nome inteiro, no lugar do corte do sistema");
  assert.equal(f.classe.attrs.title, "Mandaloriano — Veterano");
  assert.ok(f.classe.cls.has("sd-nome-inteiro"));
  assert.equal(ler(f.vazio), "Adicione poderes mentais para que sejam listados aqui.");
  assert.match(ler(f.custo), /50 CR/);
  assert.equal(ler(f.montarias), "Veículos & Transportes");
  assert.equal(ler(f.armas), "Armas", "os outros títulos ficam");

  // Nave e ameaça não são "character": não mexe.
  const g = fichaDePersonagem();
  ajustarFichaDePersonagem({ actor: { ...g.ator, type: "monster" } }, g.raiz);
  assert.match(ler(g.custo), /50 PO/);

  // Poder do módulo: Grandeza, e as tradições vazias somem.
  const p = fichaDePoder({ arcane: 4, divine: null, necromancer: "null", illusionist: 0 });
  ajustarFichaDePoder({ item: p.item }, p.raiz);
  assert.equal(p.arcana.textContent, "Grandeza");
  for (const t of ["divine", "necromancer", "illusionist"]) assert.ok(p.tradicoes[t].cls.has("sd-oculto"), t);

  // Poder com valor numa tradição de fantasia: ela continua à vista.
  const q = fichaDePoder({ arcane: 2, divine: 3, necromancer: null, illusionist: null });
  ajustarFichaDePoder({ item: q.item }, q.raiz);
  assert.equal(q.tradicoes.divine.cls.size, 0);
  assert.ok(q.tradicoes.necromancer.cls.has("sd-oculto"));

  // Item que não é poder: não mexe.
  const r = fichaDePoder({ arcane: 4 });
  ajustarFichaDePoder({ item: { ...r.item, type: "weapon" } }, r.raiz);
  assert.equal(r.arcana.textContent, "Arcana");
}

{
  const janela = { position: { width: 530, height: 340 }, setPosition(p) { Object.assign(this.position, p); } };
  ajustarTamanhoDoItem(janela);
  assert.deepEqual(janela.position, { width: 640, height: 600 });
  // O jogador redimensiona; o próximo desenho não desfaz.
  janela.setPosition({ width: 500, height: 400 });
  ajustarTamanhoDoItem(janela);
  assert.deepEqual(janela.position, { width: 500, height: 400 });
  // Janela que já abre maior não encolhe.
  const grande = { position: { width: 800, height: 700 }, setPosition(p) { Object.assign(this.position, p); } };
  ajustarTamanhoDoItem(grande);
  assert.deepEqual(grande.position, { width: 800, height: 700 });
}

console.log("Interface nova · desligada não muda nada; ligada troca rótulos de fantasia, CR, nome inteiro da classe e esconde tradições vazias.");
