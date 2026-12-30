/**
 * Baú da Tripulação: o saque comum, de onde cada um pega o que quiser.
 *
 * É uma ficha de personagem marcada com flags.spacedragon.bau, criada pelo
 * Painel do Mestre, com todos os jogadores como Proprietários (ownership
 * default 3): todos abrem, veem e mexem.
 *
 * ── PEGAR E DEPOSITAR SEM DUPLICAR ──────────────────────────────────────────
 *
 * Soltar um item de uma ficha em outra, no OD2, CRIA UMA CÓPIA: o original
 * fica onde estava, e o baú viraria uma fonte infinita. O QDV já MOVE quando
 * o destino é um recipiente (mochila) ou quando o item arrastado é um
 * recipiente inteiro, e esses casos continuam com ele. Este módulo cobre o
 * resto: quando a origem ou o destino é o baú, o item sai de um e entra no
 * outro, perguntando quantos quando há pilha. Cada movimento sai num cartão
 * no chat, para a mesa saber quem pegou o quê.
 *
 * O OD2 sobrescreve o _onDrop da ficha e não chama o gancho
 * dropActorSheetData; por isso o drop é ouvido na raiz da ficha, na fase de
 * captura, como o QDV faz com os recipientes.
 *
 * ── CRÉDITOS ────────────────────────────────────────────────────────────────
 *
 * O botão "Créditos do baú" na ficha do baú move créditos (system.economy.gp,
 * o campo que o cabeçalho do Space Dragon mostra como Créditos) entre o baú e
 * uma ficha de quem clica.
 */
import { t as txt } from "./i18n.js";
import { ligarNaFicha } from "./ficha.js";

const ID = "spacedragon";
const QDV = "old-dragon-2-qualidade-de-vida";
const TIPOS = new Set(["weapon", "armor", "shield", "misc"]);
const CLASSE = "sd-bau-barra";
const ligadas = new WeakSet();
const ocupados = new Set();

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const ehBau = (a) => a?.flags?.[ID]?.bau === true;
export const bauDoMundo = () => globalThis.game?.actors?.find?.(ehBau) ?? null;
const qtd = (i) => Math.max(0, Math.trunc(Number(i?.system?.quantity ?? 1) || 0));
const creditos = (a) => Math.max(0, Math.trunc(Number(a?.system?.economy?.gp) || 0));

/** Mestre: abre o baú; se o mundo ainda não tem, cria. */
export async function abrirBau() {
  let bau = bauDoMundo();
  if (!bau) {
    if (!globalThis.game?.user?.isGM) return null;
    bau = await globalThis.Actor.implementation.create({
      name: txt("spacedragon.bau.nome"), type: "character", img: "icons/svg/chest.svg",
      ownership: { default: 3 }, flags: { [ID]: { bau: true } },
    });
    globalThis.ui?.notifications?.info?.(txt("spacedragon.bau.criado"));
  }
  bau?.sheet?.render?.(true);
  return bau;
}

/** O que soltar no baú, ou tirar dele, deve fazer: null quando não é com este módulo. */
export function planoDoDrop(item, alvo, alvoDaLinha = null) {
  const origem = item?.parent;
  if (!origem || origem.documentName !== "Actor" || !alvo || origem === alvo || origem.id === alvo.id) return null;
  if (!ehBau(origem) && !ehBau(alvo)) return null;
  // Recipientes, e qualquer coisa solta sobre um recipiente, são do QDV.
  if (item.type === "container" || alvoDaLinha?.type === "container") return null;
  if (!TIPOS.has(item.type)) return null;
  return { origem, alvo, pegar: ehBau(origem) };
}

/** Os dados do item novo no destino: sem o recipiente de origem e desequipado. */
export function copiaPara(item, n) {
  const dados = item.toObject();
  delete dados._id;
  dados.system = { ...dados.system, quantity: n, is_equipped: false };
  if (dados.flags?.[QDV]) {
    dados.flags = { ...dados.flags, [QDV]: { ...dados.flags[QDV] } };
    delete dados.flags[QDV].parentContainerId;
  }
  return dados;
}

/** Item igual já solto no destino, para somar à pilha em vez de abrir outra. */
export function pilhaNoDestino(alvo, item) {
  const fonte = item._stats?.compendiumSource ?? null;
  return alvo.items?.find?.((i) => i.type === item.type && i.name === item.name && !i.system?.is_equipped &&
    !i.flags?.[QDV]?.parentContainerId && (i._stats?.compendiumSource ?? null) === fonte) ?? null;
}

async function quantos(item, pegar) {
  const total = qtd(item);
  if (total <= 1) return total;
  const D = globalThis.foundry?.applications?.api?.DialogV2;
  if (!D?.prompt) return total;
  const r = await D.prompt({ classes: ["sd-dialogo"],
    window: { title: pegar ? txt("spacedragon.bau.pegarTitulo", { item: item.name }) : txt("spacedragon.bau.depositarTitulo", { item: item.name }) },
    content: `<div class="form-group"><label>${txt("spacedragon.bau.quantos", { total })}</label><input type="number" name="n" min="1" max="${total}" value="${total}" autofocus></div>`,
    ok: { label: txt(pegar ? "spacedragon.bau.pegar" : "spacedragon.bau.depositar"), callback: (_e, b) => Number(b.form.elements.n.value) },
    rejectClose: false,
  });
  const n = Math.trunc(Number(r) || 0);
  return n >= 1 ? Math.min(n, total) : 0;
}

async function cartao(texto, ator) {
  await globalThis.ChatMessage?.create?.({
    speaker: globalThis.ChatMessage?.getSpeaker?.({ actor: ator }),
    content: `<div class="sd-nota"><p>${texto}</p></div>`,
  });
}

/** Move n unidades do item da origem para o destino. Devolve o que moveu. */
export async function mover(item, alvo, n) {
  const origem = item.parent;
  const total = qtd(item);
  if (!(n >= 1) || n > total) return 0;
  const pilha = pilhaNoDestino(alvo, item);
  if (pilha) await pilha.update({ "system.quantity": qtd(pilha) + n });
  else await alvo.createEmbeddedDocuments("Item", [copiaPara(item, n)]);
  if (n >= total) await origem.deleteEmbeddedDocuments("Item", [item.id]);
  else await item.update({ "system.quantity": total - n });
  return n;
}

/** O drop numa ficha: se for com o baú, move e devolve true. */
export async function aoSoltar(event, alvo) {
  let dados;
  try { dados = JSON.parse(event.dataTransfer?.getData("text/plain") || "null"); } catch { return false; }
  if (dados?.type !== "Item" || !dados.uuid) return false;
  const item = globalThis.fromUuidSync?.(dados.uuid);
  const linha = event.target?.closest?.(".item[data-item-id]");
  const plano = planoDoDrop(item, alvo, linha ? alvo.items?.get?.(linha.dataset.itemId) : null);
  if (!plano) return false;
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
  if (!plano.origem.isOwner || !alvo.isOwner) {
    globalThis.ui?.notifications?.warn?.(txt("spacedragon.bau.semPermissao"));
    return true;
  }
  if (ocupados.has(item.uuid)) return true;
  ocupados.add(item.uuid);
  try {
    const n = await quantos(item, plano.pegar);
    if (!n) return true;
    const movidos = await mover(item, alvo, n);
    if (!movidos) return true;
    const quem = plano.pegar ? alvo : plano.origem;
    await cartao(plano.pegar
      ? txt("spacedragon.bau.pegou", { quem: esc(quem.name), n: movidos, item: esc(item.name) })
      : txt("spacedragon.bau.depositou", { quem: esc(quem.name), n: movidos, item: esc(item.name) }), quem);
  } finally {
    ocupados.delete(item.uuid);
  }
  return true;
}

/** Créditos: entre o baú e uma ficha de quem clica. */
export async function moverCreditos(bau, ficha, valor, pegar) {
  const n = Math.trunc(Number(valor) || 0);
  if (n < 1) return 0;
  const [de, para] = pegar ? [bau, ficha] : [ficha, bau];
  if (creditos(de) < n) {
    globalThis.ui?.notifications?.warn?.(txt("spacedragon.bau.semCreditos", { nome: de.name, n: creditos(de) }));
    return 0;
  }
  await de.update({ "system.economy.gp": creditos(de) - n });
  await para.update({ "system.economy.gp": creditos(para) + n });
  await cartao(pegar
    ? txt("spacedragon.bau.pegouCreditos", { quem: esc(ficha.name), n })
    : txt("spacedragon.bau.depositouCreditos", { quem: esc(ficha.name), n }), ficha);
  return n;
}

async function dialogoCreditos(bau) {
  const minhas = (globalThis.game?.actors?.filter?.((a) => !ehBau(a) && a.isOwner && ["character", "retainer"].includes(a.type)) ?? [])
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const meu = globalThis.game?.user?.character;
  if (!minhas.length) return globalThis.ui?.notifications?.warn?.(txt("spacedragon.bau.semFicha"));
  const D = globalThis.foundry?.applications?.api?.DialogV2;
  const opcoes = minhas.map((a) => `<option value="${a.id}"${a === meu ? " selected" : ""}>${esc(a.name)} · ${creditos(a)} CR</option>`).join("");
  const r = await D.wait({ classes: ["sd-dialogo"],
    window: { title: txt("spacedragon.bau.creditosTitulo") },
    content: `<p>${txt("spacedragon.bau.noBau", { n: creditos(bau) })}</p>` +
      `<div class="form-group"><label>${txt("spacedragon.bau.ficha")}</label><select name="ficha">${opcoes}</select></div>` +
      `<div class="form-group"><label>${txt("spacedragon.bau.valor")}</label><input type="number" name="valor" min="1" value="1"></div>`,
    buttons: [
      { action: "pegar", label: txt("spacedragon.bau.pegar"), callback: (_e, b) => ({ pegar: true, ficha: b.form.elements.ficha.value, valor: b.form.elements.valor.value }) },
      { action: "depositar", label: txt("spacedragon.bau.depositar"), callback: (_e, b) => ({ pegar: false, ficha: b.form.elements.ficha.value, valor: b.form.elements.valor.value }) },
    ],
    rejectClose: false,
  });
  if (!r || typeof r !== "object") return;
  const ficha = globalThis.game.actors.get(r.ficha);
  if (ficha) await moverCreditos(bau, ficha, r.valor, r.pegar);
}

function desenhar(app, el) {
  const ator = app?.actor;
  const raiz = el?.querySelector ? el : el?.[0];
  if (!ator || !raiz) return;
  if (!ligadas.has(raiz)) {
    ligadas.add(raiz);
    raiz.addEventListener("drop", (ev) => { aoSoltar(ev, app.actor).catch((e) => console.error(`${ID} | baú`, e)); }, true);
  }
  if (!ehBau(ator) || raiz.querySelector(`.${CLASSE}`)) return;
  const barra = raiz.ownerDocument.createElement("div");
  barra.className = `${CLASSE} sd-nota`;
  barra.innerHTML = `<p>${txt("spacedragon.bau.dica")}</p>`;
  const botao = raiz.ownerDocument.createElement("button");
  botao.type = "button";
  botao.textContent = txt("spacedragon.bau.creditosBotao");
  botao.addEventListener("click", (ev) => { ev.preventDefault(); dialogoCreditos(ator); });
  barra.append(botao);
  const alvo = raiz.querySelector(".window-content form, form, .window-content") ?? raiz;
  alvo.prepend(barra);
}

export function ligarBau() {
  ligarNaFicha(desenhar);
  globalThis.Hooks?.on?.("renderOD2RetainerSheet", desenhar);
  return true;
}
