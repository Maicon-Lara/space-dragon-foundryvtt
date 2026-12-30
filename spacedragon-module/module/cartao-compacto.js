/**
 * O cartão de ataque e de dano do QDV, mais limpo (1.63, com o tema).
 *
 * ── O QUE ESTAVA POLUÍDO ────────────────────────────────────────────────────
 *
 * O cartão do Qualidade de Vida repete e empilha: o cabeçalho já diz
 * "Ataque: Erro", o título diz "Ataque com X", a linha seguinte diz "Erro" de
 * novo, e vêm cinco rótulos (Atacante, Alvo, D20, Total, Fórmula), sendo que o
 * atacante é o próprio autor da mensagem.
 *
 * ── O QUE FICA ──────────────────────────────────────────────────────────────
 *
 * Inspirado no cartão do Tormenta 20 que a mesa mostrou: a arma com a imagem
 * dela; o alvo numa linha discreta; a seção (Ataque ou Dano) com o fio ao
 * lado; a fórmula numa pílula; o TOTAL grande numa barra, com Acerto/Erro na
 * cor da paleta; e o que sobra (d20 natural, alcance, tipo de dano) numa
 * linha miúda. Crítico, falha crítica e os botões (aplicar dano, desfazer)
 * ficam como estão, embaixo.
 *
 * ── COMO ────────────────────────────────────────────────────────────────────
 *
 * Só na EXIBIÇÃO, e só com o tema ligado neste navegador: a mensagem gravada
 * não muda (o QDV, o alcance e o desfazer continuam lendo o HTML original).
 * Os textos do topo são os que o QDV já gravou (com escape, e o Foundry os
 * exibe do mesmo jeito); só o caminho da imagem, que vem do item, é escapado
 * aqui. Os elementos do topo do cartão são trocados; o resto do cartão, inclusive
 * botões que outros ganchos já penduraram, fica onde está, com os eventos.
 */

import { temaPdfLigado } from "./tema-pdf.js";

const TITULO = /<div class="od2ca-title">\s*([^<]*?)\s+com\s+<strong>([\s\S]*?)<\/strong>\s*<\/div>/;
const RESULTADO = /<div class="(od2ca-hit|od2ca-miss)?">([^<]*)<\/div>/;
const LISTA = /<dl>([\s\S]*?)<\/dl>/;
const PAR = /<dt>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g;

/** Escape de atributo: o caminho da imagem vem do item, não do QDV. */
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const limpo = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const chave = (s) => limpo(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Lê o topo do cartão do QDV (o HTML de dentro de .od2ca-card). Devolve null
 * se não for um cartão de "Ataque com" ou "Dano com".
 */
export function lerCartao(html) {
  const s = String(html ?? "");
  // Só o topo: o crítico vem depois, num bloco próprio com outra <dl>.
  const topo = s.split('<div class="od2ca-critical">')[0];
  const t = TITULO.exec(topo);
  if (!t) return null;
  const tipo = chave(t[1]);
  if (tipo !== "ataque" && tipo !== "dano") return null;
  const lista = LISTA.exec(topo);
  if (!lista) return null;
  const linhas = [...lista[1].matchAll(PAR)].map((m) => [limpo(m[1]), limpo(m[2])]);
  const pega = (...nomes) => {
    const i = linhas.findIndex(([r]) => nomes.includes(chave(r)));
    return i < 0 ? null : linhas.splice(i, 1)[0][1];
  };
  pega("atacante");
  const alvo = pega("alvo");
  const formula = pega("formula", "fórmula");
  const total = tipo === "ataque" ? pega("total") : pega("dano");
  const depoisDoTitulo = topo.slice(t.index + t[0].length);
  const r = tipo === "ataque" ? RESULTADO.exec(depoisDoTitulo) : null;
  const resultado = r ? { texto: limpo(r[2]), tom: r[1] === "od2ca-hit" ? "acerto" : r[1] === "od2ca-miss" ? "erro" : null } : null;
  return { tipo, secao: limpo(t[1]), item: t[2], alvo, formula, total, resultado, extras: linhas };
}

/** O HTML do topo novo. `img` é a imagem da arma, se achada. */
export function montarCartao(c, img = null) {
  const res = c.resultado?.tom ? c.resultado : null;
  const extras = c.extras.map(([r, v]) => `<li><span class="sd-cc-rotulo">${r}</span> ${v}</li>`).join("");
  return `<div class="sd-cc">` +
    `<div class="sd-cc-item">${img ? `<img src="${attr(img)}" alt="">` : ""}<span class="sd-cc-nome">${c.item}</span></div>` +
    (c.alvo ? `<div class="sd-cc-alvo"><span class="sd-cc-rotulo">Alvo</span> ${c.alvo}</div>` : "") +
    `<div class="sd-cc-secao">${c.secao}</div>` +
    (c.formula ? `<div class="sd-cc-formula">${c.formula}</div>` : "") +
    `<div class="sd-cc-total${res ? ` sd-cc-${res.tom}` : ""}">` +
    `<span class="sd-cc-valor">${c.total ?? "–"}</span>` +
    (res ? `<span class="sd-cc-res">${res.texto}</span>` : "") +
    `</div>` +
    (extras ? `<ul class="sd-cc-extras">${extras}</ul>` : "") +
    `</div>`;
}

/** A imagem da arma: o item de mesmo nome no ator que falou. */
function imagemDaArma(msg, nome) {
  try {
    const ator = globalThis.ChatMessage?.getSpeakerActor?.(msg?.speaker);
    return ator?.items?.getName?.(nome)?.img ?? null;
  } catch {
    return null;
  }
}

/** Troca o topo do cartão no HTML já desenhado. Devolve true se trocou. */
export function compactar(msg, html) {
  const card = html?.querySelector?.(".od2ca-card");
  if (!card || card.querySelector(".sd-cc")) return false;
  const c = lerCartao(card.innerHTML);
  if (!c) return false;
  const nome = card.querySelector(":scope > .od2ca-title strong")?.textContent ?? "";
  for (const el of card.querySelectorAll(":scope > .od2ca-title, :scope > .od2ca-hit, :scope > .od2ca-miss, :scope > dl")) el.remove();
  // a linha "Rolagem de ataque" (sem alvo) é uma <div> sem classe
  for (const el of card.querySelectorAll(":scope > div:not([class])")) if (el.textContent.trim() === c.resultado?.texto) el.remove();
  card.insertAdjacentHTML("afterbegin", montarCartao(c, imagemDaArma(msg, nome)));
  html.classList?.add?.("sd-cc-msg");
  return true;
}

/**
 * O padrão de uma linha do idioma: "{nome}: acertou ({total} contra CP {cp})."
 * vira uma expressão que casa a linha já preenchida. Feito do próprio texto do
 * idioma, para não descasar quando o texto mudar.
 */
export function padraoDe(modelo) {
  if (!modelo) return null;
  const partes = String(modelo).split(/\{[^}]+\}/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${partes.join("[\\s\\S]*?")}$`);
}

/** O tom de uma linha do cartão de automação: "acerto", "erro" ou null. */
export function tomDaLinha(texto, padroes) {
  const t = String(texto ?? "").replace(/\s+/g, " ").trim();
  if (padroes.acerto?.test(t)) return "acerto";
  if (padroes.erro?.test(t)) return "erro";
  return null;
}

/** Marca as linhas de acerto e de erro do cartão de automação do Space Dragon. */
export function marcarAutomacao(html, padroes) {
  let n = 0;
  for (const li of html?.querySelectorAll?.(".sd-automacao > ul > li") ?? []) {
    const tom = tomDaLinha(li.textContent, padroes);
    if (!tom) continue;
    li.classList.add(`sd-cc-li-${tom}`);
    n += 1;
  }
  return n;
}

/**
 * O cartão de poder do sistema (div.spell) mostra Alcance, Duração e JP no
 * cabeçalho, e a descrição dos poderes do cenário repete as mesmas linhas
 * ("Grandeza: 1ª" e "Alcance: … · Duração: … · JP: …"). Na exibição, tira da
 * descrição só os parágrafos que começam por um desses rótulos E cujo
 * conteúdo já está no cabeçalho; a mensagem gravada não muda.
 */
const ROTULOS_REPETIDOS = /^(Grandeza|Alcance|Duração|JP)\s*:/i;
export function limparPoder(html) {
  const poder = html?.querySelector?.(".spell");
  const desc = poder?.querySelector?.(".spell-description");
  if (!desc) return 0;
  const cabecalho = [...poder.children].filter((c) => c !== desc).map((c) => c.textContent).join(" ");
  const norm = (s) => String(s).replace(/\s+/g, " ").trim().toLowerCase();
  const cab = norm(cabecalho);
  let n = 0;
  for (const p of [...desc.children]) {
    if (p.tagName !== "P") break;
    const t = norm(p.textContent);
    if (!ROTULOS_REPETIDOS.test(t)) break;
    // Cada valor do parágrafo ("toque", "instantâneo", "1ª"…) tem de estar no cabeçalho.
    const valores = t.split("·").map((x) => x.split(":").slice(1).join(":").trim()).filter(Boolean);
    const grandeza = /^grandeza/.test(t) && /grandeza/.test(cab);
    if (!grandeza && !valores.every((v) => cab.includes(v))) break;
    p.remove();
    n += 1;
  }
  return n;
}

let padroes = null;
const padroesDoIdioma = () => padroes ??= {
  acerto: padraoDe(globalThis.game?.i18n?.localize?.("spacedragon.auto.acertou")),
  erro: padraoDe(globalThis.game?.i18n?.localize?.("spacedragon.auto.errou")),
};

export function ligarCartaoCompacto() {
  globalThis.Hooks?.on?.("renderChatMessageHTML", (msg, html) => {
    if (!temaPdfLigado()) return;
    try { compactar(msg, html); } catch (e) { console.error("spacedragon | cartão compacto", e); }
    try { marcarAutomacao(html, padroesDoIdioma()); } catch (e) { console.error("spacedragon | cartão de automação", e); }
    try { limparPoder(html); } catch (e) { console.error("spacedragon | cartão de poder", e); }
  });
  // O chat é desenhado antes do `ready`, antes deste gancho: as mensagens que
  // já estavam lá são redesenhadas uma vez.
  if (temaPdfLigado()) redesenharChat();
  return true;
}

/** Redesenha as últimas mensagens do chat (ao ligar ou desligar o tema). */
export function redesenharChat(quantas = 60) {
  const log = globalThis.ui?.chat;
  const msgs = globalThis.game?.messages?.contents ?? [];
  if (typeof log?.updateMessage !== "function") return;
  for (const m of msgs.slice(-quantas)) {
    try { log.updateMessage(m); } catch { /* mensagem fora do log: ignora */ }
  }
}
