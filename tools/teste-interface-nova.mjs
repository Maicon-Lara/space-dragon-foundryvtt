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

const { ajustarFichaDePersonagem, ajustarFichaDePoder, ajustarTamanhoDoItem, ajustarFichaDeArma, converterLinks, ligarInterfaceNova } = await import("../spacedragon-module/module/interface-nova.js");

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

// ── 1.54: arma, ícone, links e nave ──
function caixa(nome) { const c = el(`.checkbox`); const input = { closest: (s) => (s === ".checkbox" ? c : null) }; return { c, input }; }
function fichaDeArma(system, nome = "Pistola Blaster Esportiva", src = "systems/olddragon2e/assets/icons/ranged.svg") {
  const caixas = Object.fromEntries(["arrow", "bolt", "bolt_small", "polearm", "magic_item", "two_handed"].map((n) => [n, caixa(n)]));
  const attrs = { src };
  const img = { cls: new Set(), getAttribute: (k) => attrs[k], setAttribute: (k, v) => (attrs[k] = v), classList: { add(c) { img.cls.add(c); } } };
  const mapa = { 'img[data-edit="img"]': [img] };
  for (const [n, x] of Object.entries(caixas)) mapa[`input[name="system.${n}"]`] = [x.input];
  return { raiz: raizCom(mapa), item: { type: "weapon", name: nome, system: { type: "ranged", ...system } }, caixas, img, attrs };
}
{
  ligada = false;
  const a = fichaDeArma({});
  ajustarFichaDeArma({ item: a.item }, a.raiz);
  assert.equal(a.caixas.arrow.c.cls.size, 0, "desligada, as caixas ficam");
  assert.match(a.attrs.src, /ranged\.svg$/, "desligada, o ícone fica");
  ligada = true;

  const b = fichaDeArma({ polearm: true });
  ajustarFichaDeArma({ item: b.item }, b.raiz);
  for (const n of ["arrow", "bolt", "bolt_small", "magic_item"]) assert.ok(b.caixas[n].c.cls.has("sd-oculto"), n);
  assert.equal(b.caixas.polearm.c.cls.size, 0, "marcada, continua à vista");
  assert.equal(b.caixas.two_handed.c.cls.size, 0, "Duas mãos não é de fantasia");
  assert.match(b.attrs.src, /^modules\/spacedragon\/icons\/arma-de-fogo\.svg/);

  // Arco continua com o ícone de arco; arma com ícone próprio também fica.
  const arco = fichaDeArma({}, "Arco Longo");
  ajustarFichaDeArma({ item: arco.item }, arco.raiz);
  assert.match(arco.attrs.src, /ranged\.svg$/);
  const propria = fichaDeArma({}, "Rifle Blaster", "icons/svg/lightning.svg");
  ajustarFichaDeArma({ item: propria.item }, propria.raiz);
  assert.equal(propria.attrs.src, "icons/svg/lightning.svg");
}
{
  // @UUID vira link; descrição sem link não é tocada.
  const chamadas = [];
  globalThis.foundry = { applications: { ux: { TextEditor: { implementation: { enrichHTML: async (h) => { chamadas.push(h); return h.replace(/@UUID\[[^\]]+\]\{([^}]+)\}/, '<a class="content-link">$1</a>'); } } } } } };
  const comLink = { innerHTML: "<p>Poder Mental: @UUID[Compendium.spacedragon.spacedragon-poderes.Item.x]{Criar Sonho}</p>" };
  const semLink = { innerHTML: "<p>Texto comum.</p>" };
  await converterLinks({ item: { isOwner: false } }, { querySelectorAll: () => [comLink, semLink] });
  assert.equal(comLink.innerHTML, '<p>Poder Mental: <a class="content-link">Criar Sonho</a></p>');
  assert.equal(chamadas.length, 1);
  ligada = false;
  const outro = { innerHTML: "<p>@UUID[Actor.y]{Alguém}</p>" };
  await converterLinks({ item: {} }, { querySelectorAll: () => [outro] });
  assert.match(outro.innerHTML, /@UUID/, "desligada, o texto fica como está");
  ligada = true;
}
{
  // Nave: Desarmado, Escalar e Nadar somem; o personagem comum mantém.
  function fichaComMovimento(nave) {
    const li = el("li"); const botao = { closest: (s) => (s === "li" ? li : null) };
    const mv = Object.fromEntries(["climb", "swim", "fly"].map((n) => [n, el(".mv-value")]));
    const mapa = { ".unarmed-attack-roll": [botao] };
    for (const [n, e] of Object.entries(mv)) mapa[`input[name="system.movement_${n}"]`] = [{ closest: () => e }];
    const raiz = raizCom(mapa);
    raiz.classList = { contains: (c) => nave && c === "spacedragon-nave-pc" };
    return { raiz, li, mv };
  }
  const ator = { type: "character", items: { find: () => null, get: () => null } };
  const n = fichaComMovimento(true);
  ajustarFichaDePersonagem({ actor: ator }, n.raiz);
  assert.ok(n.li.cls.has("sd-oculto"));
  assert.ok(n.mv.climb.cls.has("sd-oculto") && n.mv.swim.cls.has("sd-oculto"));
  assert.equal(n.mv.fly.cls.size, 0, "a nave voa");
  const p = fichaComMovimento(false);
  ajustarFichaDePersonagem({ actor: ator }, p.raiz);
  assert.equal(p.li.cls.size, 0);
  assert.equal(p.mv.climb.cls.size, 0);
}

console.log("Interface nova · desligada não muda nada; ligada troca rótulos de fantasia, CR, ícone de arma de fogo, links, nave sem Desarmado e tamanho das janelas.");
