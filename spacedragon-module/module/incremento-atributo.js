/**
 * +1 em um atributo a cada 4 níveis (1.78), no quadro de PV, junto do botão de PV.
 *
 * O Humano do livro: "A cada 4 níveis, escolha um atributo e aumente-o em 1
 * ponto." O Mutante não tem (Herança Humana: "nem o incremento de 1 ponto a
 * cada 4 níveis"). No Star Wars SD, o molde Androide mantém ("Mantém o +1 em
 * um atributo a cada 4 níveis"). Por isso quem decide é o TEXTO das
 * habilidades da espécie que estão na ficha, como no ajuste de Rolar
 * atributos: frase afirmativa conta, frase com "não recebe"/"nem o" não.
 *
 * Mesmo esquema do botão de PV (botao-pv.js): a ficha guarda até que nível o
 * incremento já foi dado (`flags.spacedragon.atributoAte`). Sem a marca, conta
 * como pago até o nível atual; quando o nível sobe, o preUpdateActor grava o
 * nível ANTERIOR e o botão aparece no 4º, 8º, 12º, 16º e 20º. Um por clique.
 *
 * Vai na mesma opção do Mestre do botão de PV (botaoPV).
 */
import { t as txt } from "./i18n.js";
import { ehNave } from "./nave-marca.js";
import { ladoDa } from "./mutacoes.js";
import { ATRIBUTOS } from "./rolar-atributos.js";

const ID = "spacedragon";
const MARCA = "sd-botao-atributo";
export const A_CADA = 4;

const nivelDe = (ator) => Math.max(1, Math.trunc(Number(ator?.system?.level) || 1));
const texto = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Livro: "A cada 4 níveis, escolha um atributo e aumente-o"; Star Wars SD:
// "+1 em um atributo (à escolha) a cada 4 níveis" e "Mantém o +1 em um atributo a cada 4 níveis".
const DIZ_QUE_TEM = /(a cada 4 níveis\s*,?\s*escolha um atributo e aumente|\+1 em um atributo[^.]{0,20}?a cada 4 níveis)/i;
const DIZ_QUE_NAO = /(não recebe|nem o incremento)/i;

/** A habilidade da espécie que dá o +1 a cada 4 níveis, ou null. */
export function habilidadeDoIncremento(ator) {
  const itens = Array.from(ator?.items ?? []);
  for (const item of itens) {
    if (item.type !== "race_ability" || ladoDa(item)) continue;
    const t = texto(item.system?.description);
    if (DIZ_QUE_TEM.test(t) && !DIZ_QUE_NAO.test(t)) return item;
  }
  // O Androide do livro: "Demais características idênticas às do Homo
  // sapiens". A habilidade Base Humana diz isso desde a 1.78; as fichas de
  // antes têm a espécie sem ela, e são reconhecidas pela espécie.
  const raca = itens.find((i) => i.type === "race");
  if (raca && (raca.name === "Androide" || /Homo machina/i.test(texto(raca.system?.flavor)))) return { name: "Androide (Homo machina)" };
  return null;
}

/** Até que nível o incremento já foi dado. Sem marca: o nível atual. */
export function incrementoAte(ator) {
  const marca = ator?.flags?.[ID]?.atributoAte;
  if (marca !== null && marca !== undefined && Number.isFinite(Number(marca))) return Math.trunc(Number(marca));
  return nivelDe(ator);
}

/** O próximo nível (4, 8, 12…) a pagar, ou null. */
export function proximoIncremento(ator) {
  if (ator?.type !== "character" || ehNave(ator) || !habilidadeDoIncremento(ator)) return null;
  const proximo = (Math.floor(incrementoAte(ator) / A_CADA) + 1) * A_CADA;
  return proximo <= nivelDe(ator) ? proximo : null;
}

/** preUpdateActor: o nível vai mudar e a ficha não tem marca? Grava o nível de antes. */
export function marcarIncrementoAntesDeSubir(ator, mudou) {
  if (ator?.type !== "character") return false;
  const novo = mudou?.system?.level ?? mudou?.["system.level"];
  if (novo === undefined || novo === null) return false;
  const marca = ator?.flags?.[ID]?.atributoAte;
  if (marca !== undefined && marca !== null) return false;
  if (mudou?.flags?.[ID]?.atributoAte !== undefined || mudou?.[`flags.${ID}.atributoAte`] !== undefined) return false;
  mudou.flags ??= {};
  mudou.flags[ID] ??= {};
  mudou.flags[ID].atributoAte = incrementoAte(ator);
  return true;
}

/** Pergunta o atributo, soma 1 e manda ao chat. Devolve o campo, ou null. */
export async function darIncremento(ator, n) {
  const hab = habilidadeDoIncremento(ator);
  const opcoes = ATRIBUTOS.map((a) => `<option value="${a.campo}">${a.nome} (${a.sigla}) — hoje ${esc(ator.system?.[a.campo] ?? "")}</option>`).join("");
  const campo = await foundry.applications.api.DialogV2.wait({
    classes: ["sd-dialogo"],
    window: { title: txt("spacedragon.janela.incremento", { nome: ator.name, n }) },
    content: `<form class="sd-dialogo">
  <p class="sd-explica"><strong>${esc(hab?.name ?? "")}:</strong> a cada 4 níveis, +1 em um atributo à escolha.</p>
  <div class="form-group"><label>+1 em</label><select name="campo">${opcoes}</select></div>
</form>`,
    buttons: [
      { action: "ok", label: txt("spacedragon.botao.aplicar"), default: true, callback: (_e, b) => b.form.elements.campo.value },
      { action: "nao", label: txt("spacedragon.botao.cancelar"), callback: () => null },
    ],
    rejectClose: false,
  });
  if (!campo) return null;
  const a = ATRIBUTOS.find((x) => x.campo === campo);
  const antes = Number(ator.system?.[campo]) || 0;
  const depois = Math.min(29, antes + 1);
  const pago = Math.max(Number(ator.flags?.[ID]?.atributoAte) || 0, n);
  await ator.update({ [`system.${campo}`]: depois, [`flags.${ID}.atributoAte`]: pago });
  await ChatMessage.create({
    content:
      `<div class="title">Atributo — ${n}º nível</div>` +
      `<div class="sd-teste"><p class="result"><strong class="success">+1 em ${a.nome}</strong> — ${antes} → ${depois}</p>` +
      `<p class="sd-nota"><em>${esc(hab?.name ?? "")}: a cada 4 níveis, +1 em um atributo.</em></p></div>`,
    speaker: ChatMessage.getSpeaker({ actor: ator }),
  });
  return campo;
}

function desenhar(app, el, { ligado, dar }) {
  const ator = app?.actor ?? app?.document;
  const raiz = el?.querySelector ? el : el?.[0];
  if (!raiz?.querySelector || !ator?.isOwner || !ligado()) return;
  raiz.querySelector(`.${MARCA}`)?.remove();
  const n = proximoIncremento(ator);
  if (!n) return;
  const bloco = raiz.querySelector(".hp-values")?.parentElement ?? raiz.querySelector(".hp");
  const doc = raiz.ownerDocument ?? globalThis.document;
  if (!bloco || !doc?.createElement) return;
  const b = doc.createElement("button");
  b.type = "button";
  b.className = MARCA;
  const icone = doc.createElement("i");
  icone.className = "fa-solid fa-arrow-up-wide-short";
  b.append(icone, ` ${txt("spacedragon.incremento.botao", { n })}`);
  b.title = txt("spacedragon.incremento.dica");
  b.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    b.disabled = true;
    dar(ator, n).catch((e) => console.error(`${ID} | +1 atributo do ${n}º nível`, e)).finally(() => { b.disabled = false; });
  });
  bloco.appendChild(b);
}

export function ligarIncremento({ ligarNaFicha, ligado, dar = darIncremento }) {
  globalThis.Hooks?.on?.("preUpdateActor", (ator, mudou) => { marcarIncrementoAntesDeSubir(ator, mudou); });
  ligarNaFicha((app, el) => desenhar(app, el, { ligado, dar }));
  return true;
}
