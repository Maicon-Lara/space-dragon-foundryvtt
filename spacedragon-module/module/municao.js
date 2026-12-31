/**
 * Munição: saldo compartilhado entre perfis e recarga pela ficha.
 *
 * ── QUEM GASTA ──────────────────────────────────────────────────────────────
 *
 * O QDV. Ele captura o clique de ataque antes da ficha do OD2 e desconta uma
 * unidade da munição equipada que o jogador escolhe. Por isso o rastreamento
 * de munição do OD2 2.6.1 nunca chega a rodar com o QDV ligado, e este módulo
 * não desconta nada: só mantém o saldo coerente e faz a troca de carga.
 *
 * ── PERFIS DA MESMA ARMA ────────────────────────────────────────────────────
 *
 * O Arsenal Galáctico do Star Wars SD gera um item de munição por perfil de
 * dano (flag starwars-sd.municaoArsenal = id da arma no compêndio). Os perfis
 * equipados da mesma arma são a mesma fonte: o tiro de um desconta de todos.
 * Munição de outro módulo pode usar flags.spacedragon.municaoDe da mesma forma.
 *
 * ── RECARGA ─────────────────────────────────────────────────────────────────
 *
 * Livro: sacar ou recarregar uma arma é a ação do turno. A carga reserva entra;
 * a usada fica no inventário (pode ser reabastecida depois, 4 h por célula).
 * Mesma munição (mesmo perfil ou mesmo nome): trocam-se os saldos, e os perfis
 * equipados continuam equipados. Munição de outro tipo: troca-se qual está
 * equipada, porque o dano mora no item.
 */
import { t as txt } from "./i18n.js";
import { ligarNaFicha } from "./ficha.js";

const ID = "spacedragon";
const SINCRONIA = "sdMunicao";
const CLASSE = "sd-recarregar";
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const qtd = (i) => Math.max(0, Math.trunc(Number(i?.system?.quantity) || 0));

export const ehMunicao = (i) => i?.type === "weapon" && i.system?.type === "ammunition";
export const grupoDe = (i) => i?.flags?.["starwars-sd"]?.municaoArsenal ?? i?.flags?.[ID]?.municaoDe ?? null;
const origemDe = (arma) => String(arma?._stats?.compendiumSource ?? arma?.flags?.core?.sourceId ?? "").split(".").pop() || null;

/** Esta munição serve nesta arma de disparo? */
export function serve(arma, mun) {
  if (!ehMunicao(mun) || arma?.type !== "weapon" || arma.system?.type !== "ranged") return false;
  const g = grupoDe(mun);
  if (g) return g === origemDe(arma) || g === arma.id;
  const n = norm(arma.name), m = norm(mun.name);
  if (n && m.includes(n)) return true;
  // As mesmas regras do QDV para arco e besta.
  if (/\bbesta\s+de\s+mao\b/.test(n)) return m.includes("virote pequeno");
  if (n.includes("besta")) return m.includes("virote") && !m.includes("pequeno");
  if (n.includes("arco")) return m.includes("flecha");
  // Space Dragon (T5-1): as armas de projétil usam os Projéteis, e o
  // lança-mísseis, o Míssil. O nome da munição não traz o da arma.
  if (n.includes("projeteis")) return m.includes("projeteis");
  if (/lanca.?misseis/.test(n)) return m.includes("missil");
  return false;
}

/** Os outros perfis equipados da mesma fonte. */
export function irmaos(ator, item) {
  const g = grupoDe(item);
  if (!g) return [];
  return Array.from(ator?.items ?? []).filter((i) => i.id !== item.id && ehMunicao(i) && grupoDe(i) === g && i.system?.is_equipped);
}

export const emUso = (ator, arma) => Array.from(ator?.items ?? []).filter((i) => serve(arma, i) && i.system?.is_equipped);
export const reservas = (ator, arma) => Array.from(ator?.items ?? []).filter((i) => serve(arma, i) && !i.system?.is_equipped && qtd(i) > 0);

const mesmaMunicao = (a, b) => (grupoDe(a) && grupoDe(a) === grupoDe(b)) || norm(a.name) === norm(b.name);

/** As mudanças da recarga, para um updateEmbeddedDocuments. */
export function planoRecarga(ator, arma, reserva) {
  const atuais = emUso(ator, arma);
  const iguais = atuais.filter((a) => mesmaMunicao(a, reserva));
  if (iguais.length) {
    const usada = qtd(iguais[0]), cheia = qtd(reserva);
    return [...iguais.map((a) => ({ _id: a.id, "system.quantity": cheia })), { _id: reserva.id, "system.quantity": usada }];
  }
  return [...atuais.map((a) => ({ _id: a.id, "system.is_equipped": false })), { _id: reserva.id, "system.is_equipped": true }];
}

async function escolher(arma, lista) {
  if (lista.length === 1) return lista[0];
  const opcoes = lista.map((i) => `<option value="${i.id}">${esc(i.name)} — ${qtd(i)}</option>`).join("");
  const id = await foundry.applications.api.DialogV2.prompt({ classes: ["sd-dialogo"],
    window: { title: txt("spacedragon.municao.titulo", { arma: arma.name }) },
    content: `<div class="form-group"><label>${txt("spacedragon.municao.reserva")}</label><select name="reserva">${opcoes}</select></div>`,
    ok: { label: txt("spacedragon.municao.recarregar"), callback: (_e, b) => b.form.elements.reserva.value },
    rejectClose: false,
  });
  return lista.find((i) => i.id === id) ?? null;
}

export async function recarregar(ator, arma) {
  if (!ator?.isOwner) return null;
  const lista = reservas(ator, arma);
  if (!lista.length) {
    globalThis.ui?.notifications?.warn?.(txt("spacedragon.municao.semReserva", { arma: arma.name }));
    return null;
  }
  const reserva = await escolher(arma, lista);
  if (!reserva) return null;
  const cheia = qtd(reserva);
  await ator.updateEmbeddedDocuments("Item", planoRecarga(ator, arma, reserva), { [SINCRONIA]: true });
  await globalThis.ChatMessage?.create?.({
    speaker: globalThis.ChatMessage.getSpeaker?.({ actor: ator }),
    content: `<div class="sd-nota"><p>${txt("spacedragon.municao.cartao", { quem: esc(ator.name), arma: esc(arma.name), municao: esc(reserva.name), n: cheia })}</p></div>`,
  });
  return reserva;
}

function desenhar(app, el) {
  const ator = app?.actor;
  if (!ator?.isOwner) return;
  const raiz = el?.querySelector ? el : el?.[0];
  for (const linha of raiz?.querySelectorAll?.("li.item.attack[data-item-id]") ?? []) {
    if (linha.querySelector(`.${CLASSE}`)) continue;
    const arma = ator.items?.get?.(linha.dataset.itemId);
    if (arma?.system?.type !== "ranged") continue;
    const n = reservas(ator, arma).length;
    if (!n) continue;
    const b = linha.ownerDocument.createElement("button");
    b.type = "button";
    b.className = CLASSE;
    b.textContent = txt("spacedragon.municao.botao", { n });
    b.title = txt("spacedragon.municao.dica");
    b.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      b.disabled = true;
      recarregar(ator, arma).catch((e) => console.error(`${ID} | recarregar ${arma.name}`, e)).finally(() => { b.disabled = false; });
    });
    (linha.querySelector(".weapon-description") ?? linha).appendChild(b);
  }
}

/**
 * A janela "Disparar <arma>" do QDV lista TODA munição equipada (o filtro dele
 * só separa arco e besta): com uma granada equipada, ela aparecia no tiro da
 * pistola, e a primeira da lista nem sempre era a da arma. Aqui ficam só as que
 * servem nela, pela mesma regra da recarga. Se nenhuma servir, a lista fica
 * como está: o filtro nunca impede um tiro.
 */
export function filtrarJanelaDeDisparo(app, el) {
  const raiz = el?.querySelector ? el : el?.[0] ?? app?.element?.[0] ?? app?.element;
  const sel = raiz?.querySelector?.('select[name="ammunition"]');
  if (!sel) return 0;
  const titulo = String(app?.title ?? app?.options?.window?.title ?? app?.data?.title ?? "");
  const m = titulo.match(/^Disparar\s+(.+)$/);
  if (!m) return 0;
  const arma = { type: "weapon", name: m[1].trim(), system: { type: "ranged" } };
  const opcoes = [...sel.options];
  const nomeDe = (o) => String(o.textContent ?? "").split(" — ")[0].trim();
  const servem = opcoes.filter((o) => serve(arma, { type: "weapon", name: nomeDe(o), system: { type: "ammunition" } }));
  if (!servem.length || servem.length === opcoes.length) return 0;
  for (const o of opcoes) if (!servem.includes(o)) o.remove();
  sel.value = servem[0].value;
  return opcoes.length - servem.length;
}

export function ligarMunicao() {
  const H = globalThis.Hooks;
  H?.on?.("updateItem", (item, mud, opcoes, usuario) => {
    if (usuario !== globalThis.game?.user?.id || opcoes?.[SINCRONIA]) return;
    const ator = item.parent;
    if (!ator || !ehMunicao(item) || !grupoDe(item) || !item.system?.is_equipped) return;
    const tem = (k) => globalThis.foundry?.utils?.hasProperty?.(mud, k);
    const outros = irmaos(ator, item);
    if (!outros.length) return;
    // Equipou um perfil: ele assume o saldo de quem já estava em uso.
    if (tem("system.is_equipped") && !tem("system.quantity")) {
      if (qtd(outros[0]) !== qtd(item)) item.update({ "system.quantity": qtd(outros[0]) }, { [SINCRONIA]: true }).catch(console.error);
      return;
    }
    // Gastou ou ajustou: os outros perfis acompanham.
    if (tem("system.quantity")) {
      const mudancas = outros.filter((i) => qtd(i) !== qtd(item)).map((i) => ({ _id: i.id, "system.quantity": qtd(item) }));
      if (mudancas.length) ator.updateEmbeddedDocuments("Item", mudancas, { [SINCRONIA]: true }).catch(console.error);
    }
  });
  ligarNaFicha(desenhar);
  H?.on?.("renderOD2RetainerSheet", desenhar);
  H?.on?.("renderDialog", filtrarJanelaDeDisparo);
  H?.on?.("renderDialogV2", filtrarJanelaDeDisparo);
  return true;
}
