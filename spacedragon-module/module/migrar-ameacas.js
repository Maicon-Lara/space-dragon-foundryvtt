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
 *
 * 1.57: entram também os COMPÊNDIOS DO MUNDO (os que a mesa montou, como os da
 * campanha), que a 1.55.1 não olhava, e o ícone das armas que já estavam no
 * mundo: o `ranged.svg` do sistema é um arco, e a arma de fogo copiada antes da
 * 1.56 seguia com ele na barra lateral e no chat. Troca só esse ícone, só em
 * arma de fogo (pistola, blaster…) ou de arremesso; arco, besta, zarabatana e
 * funda ficam com o arco. Compêndio trancado não é aberto: fica como está.
 */

import { t as txt } from "./i18n.js";
import { ehFogo } from "./alcance.js";

const OD2I = "systems/olddragon2e/assets/icons";
const ICONE_FOGO = "modules/spacedragon/icons/arma-de-fogo.svg";

/** O ícone novo de uma arma com o arco do sistema, ou null. */
export function iconeDeArmaCorrigido(item) {
  if (item?.type !== "weapon" || item.img !== `${OD2I}/ranged.svg`) return null;
  if (item.system?.type === "throwing") return `${OD2I}/throw.svg`;
  return ehFogo(item) ? ICONE_FOGO : null;
}

/** Os updates das armas de um ator, já no formato de updateEmbeddedDocuments. */
function armasDoAtor(ator) {
  return [...(ator?.items ?? [])].map((i) => {
    const img = iconeDeArmaCorrigido(i);
    return img ? { _id: i.id, img } : null;
  }).filter(Boolean);
}

/** Corrige um ator (ficha, token padrão e armas). Devolve [ficha mudou, armas]. */
async function corrigirAtor(ator) {
  const mud = correcaoDoAtor(ator);
  if (mud) await ator.update(mud);
  const armas = armasDoAtor(ator);
  if (armas.length) await ator.updateEmbeddedDocuments("Item", armas);
  return [mud ? 1 : 0, armas.length];
}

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

const NADA = Object.freeze({ atores: 0, tokens: 0, armas: 0, compendio: 0 });

export async function migrarAmeacasNoReady() {
  const jogo = globalThis.game;
  if (!jogo?.user?.isGM || (jogo.users?.activeGM && jogo.users.activeGM.id !== jogo.user.id)) return { ...NADA };
  const r = { ...NADA };
  for (const ator of jogo.actors ?? []) {
    const [ficha, armas] = await corrigirAtor(ator);
    r.atores += ficha;
    r.armas += armas;
  }
  for (const item of jogo.items ?? []) {
    const img = iconeDeArmaCorrigido(item);
    if (!img) continue;
    await item.update({ img });
    r.armas += 1;
  }
  for (const cena of jogo.scenes ?? []) {
    const lista = [...(cena.tokens ?? [])].map(correcaoDoToken).filter(Boolean);
    if (!lista.length) continue;
    await cena.updateEmbeddedDocuments("Token", lista);
    r.tokens += lista.length;
  }
  // Os compêndios do mundo. Os dos módulos e do sistema vêm prontos da versão.
  for (const pack of jogo.packs ?? []) {
    if (pack?.metadata?.packageType !== "world" || pack.locked) continue;
    if (!["Actor", "Item"].includes(pack.documentName)) continue;
    for (const doc of await pack.getDocuments()) {
      if (pack.documentName === "Actor") {
        const [ficha, armas] = await corrigirAtor(doc);
        r.compendio += ficha + armas;
      } else {
        const img = iconeDeArmaCorrigido(doc);
        if (!img) continue;
        await doc.update({ img });
        r.compendio += 1;
      }
    }
  }
  if (r.atores || r.tokens || r.armas || r.compendio) {
    const { atores, tokens, armas, compendio } = r;
    globalThis.ui?.notifications?.info?.(txt("spacedragon.aviso.ameacasMigradas", { atores, tokens, armas, compendio }));
  }
  return r;
}
