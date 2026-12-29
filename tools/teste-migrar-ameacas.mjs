// Teste da migração das imagens das ameaças (1.55.1).
// Uso: node tools/teste-migrar-ameacas.mjs
import assert from "node:assert/strict";
import { instalarLang } from "./lang-de-teste.mjs";

const avisos = [];
globalThis.ui = { notifications: { info: (m) => avisos.push(m) } };
const atores = []; const cenas = [];
const mestre = { id: "gm", isGM: true };
globalThis.game = { user: mestre, users: { activeGM: mestre }, actors: atores, scenes: cenas };
instalarLang();

const { imagemCorrigida, correcaoDoAtor, correcaoDoToken, migrarAmeacasNoReady } = await import("../spacedragon-module/module/migrar-ameacas.js");

const velho = (c, t = "medio") => `systems/olddragon2e/assets/concepts/${c}-${t}.webp`;
assert.equal(imagemCorrigida(velho("inseto", "imenso")), "modules/spacedragon/icons/ameacas/inseto.svg");
assert.equal(imagemCorrigida(velho("dragao")), "modules/spacedragon/icons/ameacas/dragao.svg");
assert.equal(imagemCorrigida(velho("morcego")), "modules/spacedragon/icons/ameacas/besta.svg", "conceito desconhecido cai em besta");
assert.equal(imagemCorrigida("worlds/mesa/ameacas/verme.webp"), null, "imagem escolhida à mão fica");
assert.equal(imagemCorrigida("modules/spacedragon/icons/ameacas/inseto.svg"), null, "já corrigida fica");
assert.equal(imagemCorrigida(undefined), null);

function ator(img, tok) {
  const a = { img, prototypeToken: { texture: { src: tok } }, updates: [],
    async update(m) { a.updates.push(m); if (m.img) a.img = m.img; if (m["prototypeToken.texture.src"]) a.prototypeToken.texture.src = m["prototypeToken.texture.src"]; } };
  return a;
}
function cena(tokens) {
  const c = { tokens, chamadas: [], async updateEmbeddedDocuments(tipo, lista) {
    c.chamadas.push([tipo, lista]);
    for (const u of lista) { const t = tokens.find((x) => x.id === u._id); if (u["texture.src"]) t.texture.src = u["texture.src"]; if (u["delta.img"]) t.delta.img = u["delta.img"]; }
  } };
  return c;
}

const verme = ator(velho("inseto", "imenso"), velho("inseto", "imenso"));
const retocado = ator("worlds/mesa/verme.webp", velho("inseto", "imenso"));
const jogador = ator("icons/svg/mystery-man.svg", "icons/svg/mystery-man.svg");
atores.push(verme, retocado, jogador);
assert.deepEqual(correcaoDoAtor(jogador), null);
assert.deepEqual(correcaoDoAtor(retocado), { "prototypeToken.texture.src": "modules/spacedragon/icons/ameacas/inseto.svg" });

const t1 = { id: "t1", texture: { src: velho("humanoide") }, delta: { img: velho("humanoide") } };
const t2 = { id: "t2", texture: { src: "worlds/mesa/token.webp" }, delta: {} };
cenas.push(cena([t1, t2]), cena([{ id: "t3", texture: { src: "icons/svg/mystery-man.svg" }, delta: null }]));
assert.equal(correcaoDoToken(t2), null);

const r = await migrarAmeacasNoReady();
assert.deepEqual(r, { atores: 2, tokens: 1 });
assert.equal(verme.img, "modules/spacedragon/icons/ameacas/inseto.svg");
assert.equal(verme.prototypeToken.texture.src, "modules/spacedragon/icons/ameacas/inseto.svg");
assert.equal(retocado.img, "worlds/mesa/verme.webp", "a imagem que a mesa escolheu fica");
assert.equal(jogador.updates.length, 0);
assert.equal(t1.texture.src, "modules/spacedragon/icons/ameacas/humanoide.svg");
assert.equal(t1.delta.img, "modules/spacedragon/icons/ameacas/humanoide.svg");
assert.equal(t2.texture.src, "worlds/mesa/token.webp");
assert.equal(cenas[1].chamadas.length, 0, "cena sem nada a corrigir não é gravada");
assert.equal(avisos.length, 1);
assert.match(avisos[0], /2 ficha\(s\).*1 token/);

// Rodar de novo não muda nada nem avisa.
assert.deepEqual(await migrarAmeacasNoReady(), { atores: 0, tokens: 0 });
assert.equal(avisos.length, 1);

// Jogador, ou Mestre que não é o ativo, não grava.
globalThis.game.user = { id: "p", isGM: false };
verme.img = velho("inseto");
assert.deepEqual(await migrarAmeacasNoReady(), { atores: 0, tokens: 0 });
globalThis.game.user = { id: "gm2", isGM: true };
assert.deepEqual(await migrarAmeacasNoReady(), { atores: 0, tokens: 0 });

console.log("✔ Migração das ameaças: só o caminho quebrado muda, em ficha, token padrão e tokens das cenas; idempotente; só o Mestre ativo.");
