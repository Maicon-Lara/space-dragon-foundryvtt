// Teste da migração das imagens das ameaças (1.55.1).
// Uso: node tools/teste-migrar-ameacas.mjs
import assert from "node:assert/strict";
import { instalarLang } from "./lang-de-teste.mjs";

const avisos = [];
globalThis.ui = { notifications: { info: (m) => avisos.push(m) } };
const atores = []; const cenas = [];
const mestre = { id: "gm", isGM: true };
const itensSoltos = []; const packs = [];
globalThis.game = { user: mestre, users: { activeGM: mestre }, actors: atores, scenes: cenas, items: itensSoltos, packs };
instalarLang();

const { imagemCorrigida, correcaoDoAtor, correcaoDoToken, iconeDeArmaCorrigido, migrarAmeacasNoReady } = await import("../spacedragon-module/module/migrar-ameacas.js");

const velho = (c, t = "medio") => `systems/olddragon2e/assets/concepts/${c}-${t}.webp`;
assert.equal(imagemCorrigida(velho("inseto", "imenso")), "modules/spacedragon/icons/ameacas/inseto.svg");
assert.equal(imagemCorrigida(velho("dragao")), "modules/spacedragon/icons/ameacas/dragao.svg");
assert.equal(imagemCorrigida(velho("morcego")), "modules/spacedragon/icons/ameacas/besta.svg", "conceito desconhecido cai em besta");
assert.equal(imagemCorrigida("worlds/mesa/ameacas/verme.webp"), null, "imagem escolhida à mão fica");
assert.equal(imagemCorrigida("modules/spacedragon/icons/ameacas/inseto.svg"), null, "já corrigida fica");
assert.equal(imagemCorrigida(undefined), null);

const ARCO = "systems/olddragon2e/assets/icons/ranged.svg";
const FOGO = "modules/spacedragon/icons/arma-de-fogo.svg";
const ARREMESSO = "systems/olddragon2e/assets/icons/throw.svg";
let seq = 0;
function arma(name, tipo, img = ARCO) {
  const i = { id: `i${++seq}`, type: "weapon", name, img, system: { type: tipo }, async update(m) { i.img = m.img; } };
  return i;
}
function ator(img, tok, items = []) {
  const a = { img, prototypeToken: { texture: { src: tok } }, items, updates: [], armasGravadas: 0,
    async update(m) { a.updates.push(m); if (m.img) a.img = m.img; if (m["prototypeToken.texture.src"]) a.prototypeToken.texture.src = m["prototypeToken.texture.src"]; },
    async updateEmbeddedDocuments(tipo, lista) { assert.equal(tipo, "Item"); for (const u of lista) { a.items.find((x) => x.id === u._id).img = u.img; a.armasGravadas += 1; } } };
  return a;
}

// O ícone das armas: só o arco do sistema, e só em arma de fogo ou de arremesso.
assert.equal(iconeDeArmaCorrigido(arma("Pistola Blaster Pesada", "ranged")), FOGO);
assert.equal(iconeDeArmaCorrigido(arma("Granada Explosiva (1)", "throwing")), ARREMESSO);
assert.equal(iconeDeArmaCorrigido(arma("Arco Longo", "ranged")), null, "arco fica com o arco");
assert.equal(iconeDeArmaCorrigido(arma("Besta de Mão", "ranged")), null);
assert.equal(iconeDeArmaCorrigido(arma("Pistola", "ranged", "worlds/mesa/pistola.webp")), null, "ícone escolhido à mão fica");
assert.equal(iconeDeArmaCorrigido({ type: "misc", img: ARCO, name: "Pistola", system: { type: "ranged" } }), null, "só arma");
function cena(tokens) {
  const c = { tokens, chamadas: [], async updateEmbeddedDocuments(tipo, lista) {
    c.chamadas.push([tipo, lista]);
    for (const u of lista) { const t = tokens.find((x) => x.id === u._id); if (u["texture.src"]) t.texture.src = u["texture.src"]; if (u["delta.img"]) t.delta.img = u["delta.img"]; }
  } };
  return c;
}

const verme = ator(velho("inseto", "imenso"), velho("inseto", "imenso"));
const retocado = ator("worlds/mesa/verme.webp", velho("inseto", "imenso"));
const pistola = arma("Pistola de Íons", "ranged");
const arcoDoJogador = arma("Arco Curto", "ranged");
const jogador = ator("icons/svg/mystery-man.svg", "icons/svg/mystery-man.svg", [pistola, arcoDoJogador]);
const granadaSolta = arma("Granada de Fragmentação", "throwing");
itensSoltos.push(granadaSolta, arma("Funda", "ranged"));

// Compêndios: um do mundo aberto (ameaça quebrada + arma), um do mundo
// trancado e um de módulo, que não podem ser tocados.
function pack(documentName, packageType, docs, locked = false) {
  return { documentName, locked, metadata: { packageType }, abertos: 0, async getDocuments() { this.abertos += 1; return docs; } };
}
const capanga = ator(velho("humanoide"), velho("humanoide"), [arma("Blaster", "ranged")]);
const doCompendio = arma("Rifle Blaster", "ranged");
const trancado = ator(velho("besta"), velho("besta"));
const doModulo = ator(velho("besta"), velho("besta"));
const pAtores = pack("Actor", "world", [capanga]);
const pItens = pack("Item", "world", [doCompendio]);
const pTrancado = pack("Actor", "world", [trancado], true);
const pModulo = pack("Actor", "module", [doModulo]);
const pDiario = pack("JournalEntry", "world", []);
packs.push(pAtores, pItens, pTrancado, pModulo, pDiario);
atores.push(verme, retocado, jogador);
assert.deepEqual(correcaoDoAtor(jogador), null);
assert.deepEqual(correcaoDoAtor(retocado), { "prototypeToken.texture.src": "modules/spacedragon/icons/ameacas/inseto.svg" });

const t1 = { id: "t1", texture: { src: velho("humanoide") }, delta: { img: velho("humanoide") } };
const t2 = { id: "t2", texture: { src: "worlds/mesa/token.webp" }, delta: {} };
cenas.push(cena([t1, t2]), cena([{ id: "t3", texture: { src: "icons/svg/mystery-man.svg" }, delta: null }]));
assert.equal(correcaoDoToken(t2), null);

const r = await migrarAmeacasNoReady();
assert.deepEqual(r, { atores: 2, tokens: 1, armas: 2, compendio: 3 });
assert.equal(pistola.img, FOGO);
assert.equal(arcoDoJogador.img, ARCO);
assert.equal(granadaSolta.img, ARREMESSO);
assert.equal(itensSoltos[1].img, ARCO, "a funda fica com o arco");
assert.equal(capanga.img, "modules/spacedragon/icons/ameacas/humanoide.svg");
assert.equal(capanga.items[0].img, FOGO);
assert.equal(doCompendio.img, FOGO);
assert.equal(trancado.img, velho("besta"), "compêndio trancado fica como está");
assert.equal(pTrancado.abertos, 0, "compêndio trancado nem é aberto");
assert.equal(pModulo.abertos, 0, "compêndio de módulo não é aberto");
assert.equal(pDiario.abertos, 0, "compêndio de diário não é aberto");
assert.equal(verme.img, "modules/spacedragon/icons/ameacas/inseto.svg");
assert.equal(verme.prototypeToken.texture.src, "modules/spacedragon/icons/ameacas/inseto.svg");
assert.equal(retocado.img, "worlds/mesa/verme.webp", "a imagem que a mesa escolheu fica");
assert.equal(jogador.updates.length, 0, "a ficha do jogador não muda, só a arma");
assert.equal(t1.texture.src, "modules/spacedragon/icons/ameacas/humanoide.svg");
assert.equal(t1.delta.img, "modules/spacedragon/icons/ameacas/humanoide.svg");
assert.equal(t2.texture.src, "worlds/mesa/token.webp");
assert.equal(cenas[1].chamadas.length, 0, "cena sem nada a corrigir não é gravada");
assert.equal(avisos.length, 1);
assert.match(avisos[0], /2 ficha\(s\).*1 token.*2 arma.*3 documento/);

// Rodar de novo não muda nada nem avisa.
assert.deepEqual(await migrarAmeacasNoReady(), { atores: 0, tokens: 0, armas: 0, compendio: 0 });
assert.equal(avisos.length, 1);

// Jogador, ou Mestre que não é o ativo, não grava.
globalThis.game.user = { id: "p", isGM: false };
verme.img = velho("inseto");
assert.deepEqual(await migrarAmeacasNoReady(), { atores: 0, tokens: 0, armas: 0, compendio: 0 });
globalThis.game.user = { id: "gm2", isGM: true };
assert.deepEqual(await migrarAmeacasNoReady(), { atores: 0, tokens: 0, armas: 0, compendio: 0 });

console.log("✔ Migração das ameaças: só o caminho quebrado muda, em ficha, token padrão, tokens das cenas e compêndios abertos do mundo; armas de fogo e arremesso perdem o arco; idempotente; só o Mestre ativo.");
