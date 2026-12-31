/**
 * Botão de PV na ficha (1.76): "+ PV do 4º nível", no quadro de Pontos de Vida.
 *
 * A conta é a de rolarPV (vitalidade.js), a mesma da macro: no 1º nível o
 * máximo do dado da classe mais a Constituição, sem rolar; depois o dado da
 * classe, ou o número fixo da tabela, com a Constituição e o mínimo de 1.
 *
 * ── NÃO DAR PV DUAS VEZES ───────────────────────────────────────────────────
 *
 * A ficha guarda até que nível o PV já foi dado: `flags.spacedragon.pvAte`.
 * O botão só aparece quando o nível da ficha passa dele, e cada clique paga UM
 * nível (o próximo). Quem subiu dois níveis vê o botão duas vezes.
 *
 * Ficha criada na mesa nasce com a marca 0 (preCreateActor): o botão pede o
 * 1º nível. Não dá para reconhecer ficha nova pelo PV, porque o OD2 cria todo
 * personagem com 10/10. Ficha vinda de compêndio, ou criada acima do 1º nível,
 * já traz PV de verdade e fica sem marca.
 *
 * Sem marca (as fichas que já existiam), o PV conta como pago até o nível
 * atual e o botão não aparece. Quando o nível sobe, o preUpdateActor grava a
 * marca com o nível ANTERIOR, e o botão aparece para o nível novo.
 *
 * Desligável pelo Mestre (opção botaoPV). Nada aqui roda sem dono da ficha.
 */
import { t as txt } from "./i18n.js";
import { ehNave } from "./nave-marca.js";

const ID = "spacedragon";
const MARCA = "sd-botao-pv";

const nivelDe = (ator) => Math.max(1, Math.trunc(Number(ator?.system?.level) || 1));
const temClasse = (ator) => !!(ator?.system?.class ?? Array.from(ator?.items ?? []).find((i) => i.type === "class"));

/** Até que nível o PV já foi dado. Sem marca: o nível atual. */
export function pagoAte(ator) {
  const marca = ator?.flags?.[ID]?.pvAte;
  if (marca !== null && marca !== undefined && Number.isFinite(Number(marca))) return Math.trunc(Number(marca));
  return nivelDe(ator);
}

/**
 * preCreateActor: personagem novo, criado na mesa no 1º nível, nasce devendo o
 * PV do 1º nível. Devolve true se marcou.
 */
export function marcarFichaNova(dados) {
  if (dados?.type !== "character" || ehNave(dados)) return false;
  if (dados.flags?.[ID]?.pvAte !== undefined) return false;
  if (dados._stats?.compendiumSource || dados.flags?.core?.sourceId) return false;
  if ((Number(dados.system?.level) || 1) > 1) return false;
  return true;
}

/** O próximo nível a pagar, ou null. */
export function proximoNivel(ator) {
  // A nave é um personagem por baixo (nave-marca.js), mas não tem PV de nível.
  if (ator?.type !== "character" || ehNave(ator) || !temClasse(ator)) return null;
  const pago = pagoAte(ator);
  return pago < nivelDe(ator) ? pago + 1 : null;
}

/**
 * preUpdateActor: o nível vai mudar e a ficha não tem marca? Grava a marca com
 * o que estava pago ANTES da mudança. Devolve true se mexeu em `mudou`.
 */
export function marcarAntesDeSubir(ator, mudou) {
  if (ator?.type !== "character") return false;
  const novo = mudou?.system?.level ?? mudou?.["system.level"];
  if (novo === undefined || novo === null) return false;
  const marca = ator?.flags?.[ID]?.pvAte;
  if (marca !== undefined && marca !== null) return false;
  if (mudou?.flags?.[ID]?.pvAte !== undefined || mudou?.[`flags.${ID}.pvAte`] !== undefined) return false;
  mudou.flags ??= {};
  mudou.flags[ID] ??= {};
  mudou.flags[ID].pvAte = pagoAte(ator);
  return true;
}

function desenhar(app, el, { ligado, rolar }) {
  const ator = app?.actor ?? app?.document;
  const raiz = el?.querySelector ? el : el?.[0];
  if (!raiz?.querySelector || !ator?.isOwner || !ligado()) return;
  raiz.querySelector(`.${MARCA}`)?.remove();
  const n = proximoNivel(ator);
  if (!n) return;
  const bloco = raiz.querySelector(".hp-values")?.parentElement ?? raiz.querySelector(".hp");
  if (!bloco) return;
  const doc = raiz.ownerDocument ?? globalThis.document;
  if (!doc?.createElement) return;
  const b = doc.createElement("button");
  b.type = "button";
  b.className = MARCA;
  const icone = doc.createElement("i");
  icone.className = "fa-solid fa-heart-circle-plus";
  b.append(icone, ` ${txt("spacedragon.pv.botao", { n })}`);
  b.title = n === 1 ? txt("spacedragon.pv.dica1") : txt("spacedragon.pv.dica", { n });
  b.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    b.disabled = true;
    rolar(ator, { nivel: n }).catch((e) => console.error(`${ID} | PV do ${n}º nível`, e)).finally(() => { b.disabled = false; });
  });
  bloco.appendChild(b);
}

export function ligarBotaoPV({ ligarNaFicha, rolar, ligado }) {
  const H = globalThis.Hooks;
  H?.on?.("preCreateActor", (doc, dados) => {
    if (marcarFichaNova(dados)) doc.updateSource?.({ [`flags.${ID}.pvAte`]: 0 });
  });
  H?.on?.("preUpdateActor", (ator, mudou) => { marcarAntesDeSubir(ator, mudou); });
  ligarNaFicha((app, el) => desenhar(app, el, { ligado, rolar }));
  return true;
}
