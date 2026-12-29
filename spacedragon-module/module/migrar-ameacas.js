/**
 * Conserta o retrato e o token das ameaças que já estavam no mundo (1.55.1).
 *
 * Até a 1.54 o bestiário gravava `systems/olddragon2e/assets/concepts/
 * <conceito>-<tamanho>.webp`, arquivo que o Old Dragon 2 nunca teve. A 1.55
 * corrigiu o compêndio, mas a ameaça arrastada antes é uma cópia: ficha, token
 * padrão e os tokens já postos nas cenas seguiam quebrados.
 *
 * Troca SÓ esse caminho, que nunca abriu imagem nenhuma: não há o que perder,
 * e uma imagem que a mesa escolheu à mão não casa com ele e fica como está.
 * Rodar de novo não muda nada. Só o Mestre ativo grava.
 */

import { t as txt } from "./i18n.js";

const QUEBRADA = /^systems\/olddragon2e\/assets\/concepts\/([a-z]+)-[a-z]+\.webp$/;
const CONCEITOS = new Set(["humanoide", "constructo", "gosma", "planta", "inseto", "dragao", "besta"]);

/** O medalhão que substitui um caminho quebrado, ou null se o caminho não é desses. */
export function imagemCorrigida(caminho) {
  const m = QUEBRADA.exec(String(caminho ?? ""));
  if (!m) return null;
  return `modules/spacedragon/icons/ameacas/${CONCEITOS.has(m[1]) ? m[1] : "besta"}.svg`;
}

/** O update de um ator do mundo, ou null. */
export function correcaoDoAtor(ator) {
  const mud = {};
  const img = imagemCorrigida(ator?.img);
  if (img) mud.img = img;
  const tok = imagemCorrigida(ator?.prototypeToken?.texture?.src);
  if (tok) mud["prototypeToken.texture.src"] = tok;
  return Object.keys(mud).length ? mud : null;
}

/** O update de um token posto numa cena, ou null. */
export function correcaoDoToken(token) {
  const mud = {};
  const tex = imagemCorrigida(token?.texture?.src);
  if (tex) mud["texture.src"] = tex;
  // Token não vinculado guarda a própria cópia do ator.
  const delta = imagemCorrigida(token?.delta?.img);
  if (delta) mud["delta.img"] = delta;
  return Object.keys(mud).length ? { _id: token.id, ...mud } : null;
}

export async function migrarAmeacasNoReady() {
  const jogo = globalThis.game;
  if (!jogo?.user?.isGM || (jogo.users?.activeGM && jogo.users.activeGM.id !== jogo.user.id)) return { atores: 0, tokens: 0 };
  let atores = 0;
  let tokens = 0;
  for (const ator of jogo.actors ?? []) {
    const mud = correcaoDoAtor(ator);
    if (!mud) continue;
    await ator.update(mud);
    atores += 1;
  }
  for (const cena of jogo.scenes ?? []) {
    const lista = [...(cena.tokens ?? [])].map(correcaoDoToken).filter(Boolean);
    if (!lista.length) continue;
    await cena.updateEmbeddedDocuments("Token", lista);
    tokens += lista.length;
  }
  if (atores || tokens) globalThis.ui?.notifications?.info?.(txt("spacedragon.aviso.ameacasMigradas", { atores, tokens }));
  return { atores, tokens };
}
