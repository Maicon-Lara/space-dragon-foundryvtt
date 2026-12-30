/**
 * Desfazer dano pelo cartão do chat. Só o Mestre vê o botão.
 *
 * ── DE ONDE VEM O REGISTRO ──────────────────────────────────────────────────
 *
 * QDV: aplica com `actor.update` e cria o cartão "Dano aplicado" logo em
 * seguida, no mesmo cliente, sem guardar o alvo nem o PV anterior. O
 * `preUpdateActor` anota a queda de PV, e o `preCreateChatMessage` seguinte
 * do mesmo cliente, se for esse cartão, recebe o registro em flags.
 *
 * Space Dragon (botão "Aplicar em"): o registro vai no próprio ator, junto do
 * FEITOS de dano-no-alvo.js, porque quem aplica pode não ser o autor do cartão.
 *
 * ── O QUE O DESFAZER FAZ ────────────────────────────────────────────────────
 *
 * Devolve a diferença (antes − depois), limitada ao PV máximo. Se os PV
 * mudaram desde o dano, pergunta antes. Se o dano levou o alvo a 0, tira o
 * Inconsciente que o QDV põe. No fluxo do Space Dragon, libera o "Aplicar"
 * de novo. Naves no combate cinematico não entram: o escudo também mudou.
 */
import { t as txt } from "./i18n.js";

const ID = "spacedragon";
export const FLAG_REGISTRO = "desfazer";
export const FLAG_DESFEITO = "desfeito";
export const FLAG_DANOS = "danosDesfaziveis";
// Os nomes de dano-no-alvo.js: o FEITOS no ator e o vínculo no cartão.
const FEITOS = "danosAplicados";
const FLAG_CARTAO = "danoNoAlvo";
const PRAZO = 5000;
let pendente = null;

const pv = (ator) => Number(ator?.system?.hp?.value);
const maximo = (ator) => Number(ator?.system?.hp?.max);

/** A queda de PV que um update vai causar, ou null. */
export function queda(ator, mudanca) {
  const novo = mudanca?.["system.hp.value"] ?? mudanca?.system?.hp?.value;
  const antes = pv(ator);
  if (novo === undefined || !Number.isFinite(antes) || !(Number(novo) < antes)) return null;
  return { alvo: ator.uuid, nome: ator.name ?? "", antes, depois: Number(novo) };
}

/** O cartão "Dano aplicado" do QDV, no idioma ativo ou no padrão dele. */
export function ehCartaoQdv(conteudo, titulo) {
  const c = String(conteudo ?? "");
  return c.includes("od2ca-card") && [titulo, "Dano aplicado"].some((x) => x && c.includes(`od2ca-title">${x}<`));
}

/** Registro deste cartão: o do QDV na mensagem, o do Space Dragon no ator. */
export function registroDe(msg, atorDoSd = null) {
  const r = msg?.flags?.[ID]?.[FLAG_REGISTRO];
  if (r) return r;
  const lista = [].concat(atorDoSd?.flags?.[ID]?.[FLAG_DANOS] ?? []);
  const achado = lista.find((d) => d.msg === msg?.id);
  return achado ? { ...achado, alvo: atorDoSd.uuid, nome: atorDoSd.name ?? "" } : null;
}

/** PV depois de desfazer: devolve o dano sem passar do máximo. */
export function pvDesfeito(atual, registro, max) {
  const volta = Math.max(0, registro.antes - registro.depois);
  const alvo = atual + volta;
  return Number.isFinite(max) && max > 0 ? Math.min(max, alvo) : alvo;
}

export async function desfazer(msg, registro) {
  if (!globalThis.game?.user?.isGM) return null;
  if (msg.getFlag?.(ID, FLAG_DESFEITO)) return null;
  const doc = await globalThis.fromUuid?.(registro.alvo);
  const ator = doc?.actor ?? doc;
  if (!ator?.update) {
    globalThis.ui?.notifications?.warn?.(txt("spacedragon.desfazer.semAlvo"));
    return null;
  }
  const atual = pv(ator);
  if (atual !== registro.depois) {
    const ok = await foundry.applications.api.DialogV2.confirm({ classes: ["sd-dialogo"],
      window: { title: txt("spacedragon.desfazer.titulo") },
      content: `<p>${txt("spacedragon.desfazer.mudou", { alvo: ator.name, depois: registro.depois, atual, volta: registro.antes - registro.depois })}</p>`,
      rejectClose: false,
    });
    if (!ok) return null;
  }
  const novo = pvDesfeito(atual, registro, maximo(ator));
  const mud = { "system.hp.value": novo };
  if (registro.msg) {
    // Fluxo do Space Dragon: tira o cartão do FEITOS para o "Aplicar" voltar.
    mud[`flags.${ID}.${FEITOS}`] = [].concat(ator.flags?.[ID]?.[FEITOS] ?? []).filter((m) => m !== registro.msg);
    mud[`flags.${ID}.${FLAG_DANOS}`] = [].concat(ator.flags?.[ID]?.[FLAG_DANOS] ?? []).filter((d) => d.msg !== registro.msg);
  }
  await ator.update(mud);
  // O dano desfeito tinha derrubado o alvo: sai o Inconsciente do QDV e, se os
  // Danos Mortais o mataram, o Morto e o "derrotado" do combate. Os estados de
  // dano só tiram o Inconsciente sozinhos.
  if (registro.antes > 0 && registro.depois <= 0 && novo > 0) {
    for (const id of ["unconscious", "dead"])
      if (ator.statuses?.has?.(id)) await ator.toggleStatusEffect?.(id, { active: false });
    const c = globalThis.game?.combat?.combatants?.find?.((x) => x.actor?.uuid === ator.uuid);
    if (c?.defeated) await c.update({ defeated: false });
  }
  await msg.setFlag(ID, FLAG_DESFEITO, { por: game.user.id, pv: novo });
  globalThis.ui?.notifications?.info?.(txt("spacedragon.desfazer.feito", { alvo: ator.name, pv: novo }));
  return novo;
}

function botao(msg, html, registro) {
  if (html.querySelector?.(".sd-desfazer-dano")) return;
  const b = html.ownerDocument.createElement("button");
  b.type = "button";
  b.className = "sd-desfazer-dano";
  const feito = !!msg.getFlag?.(ID, FLAG_DESFEITO);
  b.textContent = feito ? txt("spacedragon.desfazer.feitoBotao") : txt("spacedragon.desfazer.botao", { dano: registro.antes - registro.depois });
  b.disabled = feito;
  b.addEventListener("click", (ev) => {
    ev.preventDefault();
    b.disabled = true;
    desfazer(msg, registro)
      .then((r) => { if (r === null) b.disabled = !!msg.getFlag?.(ID, FLAG_DESFEITO); })
      .catch((e) => { b.disabled = false; console.error(`${ID} | desfazer dano`, e); });
  });
  (html.querySelector(".od2ca-card") ?? html).appendChild(b);
}

export function ligarDesfazer() {
  const H = globalThis.Hooks;
  H?.on?.("preUpdateActor", (ator, mudanca) => {
    const q = queda(ator, mudanca);
    if (q) pendente = { ...q, em: Date.now() };
  });
  H?.on?.("preCreateChatMessage", (msg) => {
    if (!pendente || Date.now() - pendente.em > PRAZO) return;
    const titulo = globalThis.game?.i18n?.localize?.("OD2CA.Chat.damageApplied");
    if (!ehCartaoQdv(msg.content, titulo)) return;
    const { em, ...registro } = pendente;
    pendente = null;
    msg.updateSource({ flags: { [ID]: { [FLAG_REGISTRO]: registro } } });
  });
  H?.on?.("renderChatMessageHTML", (msg, html) => {
    if (!globalThis.game?.user?.isGM || !html) return;
    let registro = registroDe(msg);
    if (!registro) {
      const alvo = msg.flags?.[ID]?.[FLAG_CARTAO]?.alvo;
      if (!alvo) return;
      const doc = globalThis.fromUuidSync?.(alvo);
      registro = registroDe(msg, doc?.actor ?? doc);
    }
    if (registro) botao(msg, html, registro);
  });
  return true;
}
