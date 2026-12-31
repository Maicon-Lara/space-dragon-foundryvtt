/**
 * Cargas de energia das armas de energia (1.72).
 *
 * ── POR QUE EXISTEM ─────────────────────────────────────────────────────────
 *
 * A automação de combate do Qualidade de Vida CANCELA o tiro de qualquer arma
 * `ranged` sem munição equipada ("Nenhuma munição compatível equipada"), e
 * rola o dano DA MUNIÇÃO, não o da arma (`damageItem = ammunition.item ??
 * item`). O livro do Space Dragon só traz munição para arma de projétil,
 * flecha, dardo e míssil: Pistola Laser, rifles e o resto das armas de energia
 * ficavam sem poder atirar pela automação.
 *
 * ── A REGRA DA MESA ─────────────────────────────────────────────────────────
 *
 * O livro não dá carga nem preço para essas armas. Decisão do Mestre: uma
 * carga por arma, com 30 disparos (o mesmo número dos Projéteis (30)) e sem
 * preço. Cada carga leva o dano da sua arma, porque é ele que o QDV rola.
 *
 * ── AS FICHAS QUE JÁ EXISTIAM ───────────────────────────────────────────────
 *
 * Uma vez por mundo, quando o Mestre ativo abre a mesa, toda ficha com arma de
 * energia e sem nenhuma carga dela ganha UMA carga equipada, copiada do
 * compêndio. Só acrescenta itens. A opção oculta `cargasDeEnergia` guarda que
 * já rodou: carga gasta e apagada depois disso não volta de graça.
 *
 * ── PROJÉTEIS E LANÇA-GRANADAS (1.73) ───────────────────────────────────────
 *
 * Pelo mesmo motivo (o QDV rola o dano da munição), os Projéteis do livro, que
 * não têm dano próprio, viram uma munição por arma, com o dano dela; e o
 * Lança-Granadas, sem dano na T5-1, dispara as granadas da T5-1 como munição.
 * O item genérico "Projéteis (30)" que já estava numa ficha é ajustado no lugar
 * (nome e dano) quando a ficha tem um só tipo de arma de projétil.
 *
 * Este arquivo também é lido pelo build (tools/build.mjs), em Node: nada de
 * Foundry no nível do módulo.
 */

import { t as txt } from "./i18n.js";

const ID = "spacedragon";
const OPCAO = "cargasDeEnergia";
const PACOTE = "spacedragon.spacedragon-equipamento";

export const DISPAROS = 30;

/** Como o livro escreve (T5-1). Projéteis, flecha, dardo e míssil já têm munição. */
export const ARMAS_DE_ENERGIA = [
  "Anel de laser",
  "Arma de raios",
  "Disparador protônico",
  "Fuzil de laser",
  "Pistola autodestrutiva",
  "Pistola laser",
  "Rifle laser",
  "Rifle de plasma",
];

const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const CHAVES = new Set(ARMAS_DE_ENERGIA.map(norm));

/** "Carga de Energia (30) · Pistola Laser" — o nome traz o da arma, e é por ele que a recarga a reconhece. */
export const nomeDaCarga = (tituloDaArma) => `Carga de Energia (${DISPAROS}) · ${tituloDaArma}`;

export const ehArmaDeEnergia = (item) => item?.type === "weapon" && item.system?.type === "ranged" && CHAVES.has(norm(item.name));

const ehCargaDe = (mun, arma) =>
  mun?.type === "weapon" && mun.system?.type === "ammunition" && norm(mun.name).includes(norm(arma.name));

/** As armas de energia deste ator que não têm nenhuma carga (equipada ou não). */
export function armasSemCarga(ator) {
  const itens = Array.from(ator?.items ?? []);
  const vistas = new Set();
  return itens.filter((a) => {
    if (!ehArmaDeEnergia(a) || vistas.has(norm(a.name))) return false;
    vistas.add(norm(a.name));
    return !itens.some((m) => ehCargaDe(m, a));
  });
}

/** Os dados de criação das cargas que faltam, a partir das cargas do compêndio (por nome de arma). */
export function cargasQueFaltam(ator, cargasDoCompendio) {
  const out = [];
  for (const arma of armasSemCarga(ator)) {
    const modelo = cargasDoCompendio.find((c) => ehCargaDe(c, arma));
    if (!modelo) continue;
    const dados = typeof modelo.toObject === "function" ? modelo.toObject() : structuredClone(modelo);
    delete dados._id;
    delete dados.folder;
    dados.system = { ...dados.system, is_equipped: true, quantity: DISPAROS };
    dados._stats = { ...(dados._stats ?? {}), compendiumSource: modelo.uuid ?? dados._stats?.compendiumSource ?? null };
    out.push(dados);
  }
  return out;
}

export function registrarCargas() {
  globalThis.game?.settings?.register?.(ID, OPCAO, { scope: "world", config: false, type: Boolean, default: false });
}

/** Uma vez por mundo, só o Mestre ativo. Devolve quantas cargas entraram. */
export async function darCargasNoReady() {
  const jogo = globalThis.game;
  if (!jogo?.user?.isGM || (jogo.users?.activeGM && jogo.users.activeGM.id !== jogo.user.id)) return 0;
  if (jogo.settings.get(ID, OPCAO)) return 0;
  const pacote = jogo.packs?.get?.(PACOTE);
  if (!pacote) return 0;
  const cargas = (await pacote.getDocuments()).filter((d) => d.type === "weapon" && d.system?.type === "ammunition" && /^carga de energia/i.test(d.name));
  if (!cargas.length) return 0;
  let total = 0;
  for (const ator of jogo.actors ?? []) {
    const novas = cargasQueFaltam(ator, cargas);
    if (!novas.length) continue;
    await ator.createEmbeddedDocuments("Item", novas);
    total += novas.length;
  }
  await jogo.settings.set(ID, OPCAO, true);
  if (total) globalThis.ui?.notifications?.info?.(txt("spacedragon.aviso.cargasDeEnergia", { n: total }));
  return total;
}

/**
 * Munições do livro desdobradas por arma. `herdaId`: a primeira de cada uma herda
 * o id do item genérico que já existia no compêndio. `soma`: dado que a
 * munição soma ao da arma. `propria`: a munição tem dado próprio (granada) e usa
 * o dela; sem as duas, usa o dado da arma.
 */
export const MUNICOES_POR_ARMA = [
  { municao: "Projéteis (30)", arma: "Pistola de projéteis", herdaId: true },
  { municao: "Projéteis (30)", arma: "Rifle de projéteis" },
  { municao: "Projéteis explosivos (10)", arma: "Pistola de projéteis", soma: "1d4", herdaId: true },
  { municao: "Projéteis explosivos (10)", arma: "Rifle de projéteis", soma: "1d4" },
  { municao: "Granada elétrica (1)", arma: "Lança-granadas", propria: true },
  { municao: "Granada explosiva (1)", arma: "Lança-granadas", propria: true },
];

/** "Projéteis (30) · Pistola de Projéteis" */
export const nomeDaMunicao = (tituloMunicao, tituloArma) => `${tituloMunicao} · ${tituloArma}`;

const GENERICAS = new Set(["projeteis (30)", "projeteis explosivos (10)"]);
const ARMAS_DE_PROJETIL = ["pistola de projeteis", "rifle de projeteis"];

/** O update que dá nome e dano ao item genérico de projéteis desta ficha, ou null. */
export function ajusteDeProjeteis(ator, item) {
  if (item?.type !== "weapon" || item.system?.type !== "ammunition" || !GENERICAS.has(norm(item.name))) return null;
  const armas = Array.from(ator?.items ?? []).filter((a) => a?.type === "weapon" && ARMAS_DE_PROJETIL.includes(norm(a.name)));
  const tipos = new Set(armas.map((a) => norm(a.name)));
  if (tipos.size !== 1) return null;
  const arma = armas[0];
  const dado = String(arma.system?.damage ?? "").trim();
  if (!dado) return null;
  const explosivo = norm(item.name).startsWith("projeteis explosivos");
  return { _id: item.id, name: nomeDaMunicao(item.name, arma.name), "system.damage": explosivo ? `${dado}+1d4` : dado };
}

/** A cada abertura, só o Mestre ativo; não muda nada na segunda vez. */
export async function ajustarProjeteisNoReady() {
  const jogo = globalThis.game;
  if (!jogo?.user?.isGM || (jogo.users?.activeGM && jogo.users.activeGM.id !== jogo.user.id)) return 0;
  let total = 0;
  for (const ator of jogo.actors ?? []) {
    const lista = Array.from(ator.items ?? []).map((i) => ajusteDeProjeteis(ator, i)).filter(Boolean);
    if (!lista.length) continue;
    await ator.updateEmbeddedDocuments("Item", lista);
    total += lista.length;
  }
  if (total) globalThis.ui?.notifications?.info?.(txt("spacedragon.aviso.projeteisAjustados", { n: total }));
  return total;
}
