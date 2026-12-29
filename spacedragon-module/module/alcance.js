/**
 * Penalidade de alcance no ataque à distância (Cap. 7, Modificadores · Distância).
 *
 *     queima-roupa  arma de fogo até 3 m   +2 no ataque e no dano
 *     curta         até o alcance          0
 *     média         até 2 × alcance        −2
 *     longa         até 3 × alcance        −4
 *     além disso    fora de alcance        aviso, sem modificador
 *
 * O "alcance mínimo" do livro é o primeiro número da T5-1 (15 / 30 / 45), o
 * mesmo que o OD2 guarda em system.shoot_range.
 *
 * ── COMO ENTRA NA CONTA ─────────────────────────────────────────────────────
 *
 * Quem rola o ataque na mesa é o QDV. A fórmula dele soma
 * game.od2Qdv.effects.modifierDelta(ator, "attack", contexto) e o dano soma a
 * chave "damage" (combat.js: getAttackFormula e a fórmula de dano). Este módulo
 * envolve essas duas funções e acrescenta a faixa. O QDV continua sendo quem
 * rola; a opção de mundo desliga tudo sem publicar versão.
 *
 * A distância vem da régua da cena, entre o token de quem ataca e o alvo
 * marcado. Cena em unidade que não seja metro, pé ou km fica sem penalidade.
 */
import { t as txt } from "./i18n.js";
import { ehNave } from "./nave-marca.js";
import { alcanceAutomaticoLigado } from "./opcoes.js";

const ID = "spacedragon";
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Arma de fogo da T5-1: disparo que não é arco, besta, zarabatana nem funda. */
export const ehFogo = (arma) => arma?.system?.type === "ranged" && !/\b(arco|besta|zarabatana|funda)\b/.test(norm(arma.name));

export function emMetros(n, unidade) {
  if (!Number.isFinite(n)) return null;
  const u = norm(unidade).replace(/\.$/, "");
  if (/^(m|mt|metro|metros)$/.test(u)) return n;
  if (/^(ft|pe|pes|feet|foot)$/.test(u)) return n * 0.3048;
  if (/^(km|quilometro|quilometros)$/.test(u)) return n * 1000;
  return null;
}

/** A faixa pela distância em metros e pelo alcance da arma (tabela do Space Dragon). */
export function faixa(metros, alcance, { fogo = false } = {}) {
  if (!(alcance > 0) || !Number.isFinite(metros)) return null;
  const max = 3 * alcance;
  if (fogo && metros <= 3) return { id: "queimaRoupa", ataque: 2, dano: 2, max };
  if (metros <= alcance) return { id: "curta", ataque: 0, dano: 0, max };
  if (metros <= 2 * alcance) return { id: "media", ataque: -2, dano: 0, max };
  if (metros <= 3 * alcance) return { id: "longa", ataque: -4, dano: 0, max };
  return { id: "fora", ataque: 0, dano: 0, max };
}

/*
 * ── A TABELA PRÓPRIA DA ARMA ─────────────────────────────────────────────────
 *
 * As armas do Star Wars SD trazem na descrição a tabela do livro delas
 * (Pistolas, Rifles, Armas simples, Artilharia, Arremesso):
 *
 *     "Alcance — Pistolas: queima-roupa 0–20 m (+2), curto 21–40 (−2),
 *      médio 41–60 (−5), longo 61–80 (−10)."
 *
 * Quando o texto está lá, vale ele, e não a tabela do Space Dragon. Lido da
 * descrição, e não de um dado novo, para valer também nas cópias que já estão
 * nas fichas da mesa. O +2 da queima-roupa, aqui, é só no ataque: é o que o
 * texto diz.
 */
const NUM = "([+−-]?\\d+)";
const TABELA = new RegExp(
  "queima-roupa\\s*\\d+\\s*[–-]\\s*(\\d+)\\s*m?\\s*\\(" + NUM + "\\)\\s*,\\s*" +
  "curto\\s*\\d+\\s*[–-]\\s*(\\d+)\\s*m?\\s*\\(" + NUM + "\\)\\s*,\\s*" +
  "m[ée]dio\\s*\\d+\\s*[–-]\\s*(\\d+)\\s*m?\\s*\\(" + NUM + "\\)\\s*,\\s*" +
  "longo\\s*\\d+\\s*[–-]\\s*(\\d+)\\s*m?\\s*\\(" + NUM + "\\)", "i");
const inteiro = (s) => Number(String(s).replace("−", "-"));

/** A tabela escrita na descrição da arma, ou null. */
export function tabelaDaArma(arma) {
  const texto = String(arma?.system?.description ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");
  const m = TABELA.exec(texto);
  if (!m) return null;
  const [, q, mq, c, mc, me, mm, l, ml] = m;
  return { queima: inteiro(q), modQueima: inteiro(mq), curto: inteiro(c), modCurto: inteiro(mc),
    medio: inteiro(me), modMedio: inteiro(mm), longo: inteiro(l), modLongo: inteiro(ml) };
}

/** A faixa pela tabela própria da arma. */
export function faixaPelaTabela(metros, t) {
  if (!t || !Number.isFinite(metros)) return null;
  const max = t.longo;
  if (metros <= t.queima) return { id: "queimaRoupa", ataque: t.modQueima, dano: 0, max };
  if (metros <= t.curto) return { id: "curta", ataque: t.modCurto, dano: 0, max };
  if (metros <= t.medio) return { id: "media", ataque: t.modMedio, dano: 0, max };
  if (metros <= t.longo) return { id: "longa", ataque: t.modLongo, dano: 0, max };
  return { id: "fora", ataque: 0, dano: 0, max };
}

function tokenDe(ator) {
  const tokens = ator?.getActiveTokens?.() ?? [];
  const sel = tokens.filter((t) => t.controlled);
  return sel.length === 1 ? sel[0] : tokens.length === 1 ? tokens[0] : null;
}
function alvoDe(ctx) {
  const marcados = Array.from(globalThis.game?.user?.targets ?? []);
  if (marcados.length !== 1) return null;
  const t = marcados[0];
  return !ctx?.targetActor || t.actor === ctx.targetActor || t.actor?.uuid === ctx.targetActor?.uuid ? t : null;
}

/** Metros entre o token de quem ataca e um token alvo, pela régua da cena; ou null. */
export function metrosAte(ator, alvo) {
  try {
    const a = tokenDe(ator);
    if (!a?.center || !alvo?.center) return null;
    const n = globalThis.canvas?.grid?.measurePath?.([a.center, alvo.center])?.distance;
    return emMetros(Number(n), globalThis.canvas?.scene?.grid?.units);
  } catch { return null; }
}

/** Distância em metros entre quem ataca e o alvo marcado, ou null. */
export const distancia = (ator, ctx) => metrosAte(ator, alvoDe(ctx));

/** A faixa de um disparo já medido, ou null quando a regra não se aplica. */
export function faixaDoDisparo(ator, arma, metros) {
  if (!alcanceAutomaticoLigado() || ehNave(ator)) return null;
  const tabela = tabelaDaArma(arma);
  // Com tabela própria vale também no arremesso (o livro do Star Wars tem a
  // dele); sem ela, só a arma de disparo, como no Space Dragon.
  if (tabela) return ["ranged", "throwing"].includes(arma?.system?.type) ? faixaPelaTabela(metros, tabela) : null;
  if (arma?.system?.type !== "ranged") return null;
  return faixa(metros, Number(arma.system.shoot_range), { fogo: ehFogo(arma) });
}

/** Rótulo da parcela no cartão ("média", "queima-roupa"...). */
const ROTULOS = {
  queimaRoupa: () => txt("spacedragon.alcance.rotulo.queimaRoupa"),
  curta: () => txt("spacedragon.alcance.rotulo.curta"),
  media: () => txt("spacedragon.alcance.rotulo.media"),
  longa: () => txt("spacedragon.alcance.rotulo.longa"),
  fora: () => txt("spacedragon.alcance.rotulo.fora"),
};
export const rotuloFaixa = (f) => (f ? ROTULOS[f.id]?.() ?? "" : "");

const avisados = new Map();
function avisar(ator, arma, f, metros) {
  const chave = [ator?.uuid, arma?.id, f.id, Math.round(metros)].join("|");
  const agora = Date.now();
  if (agora - (avisados.get(chave) ?? 0) < 3000) return;
  avisados.set(chave, agora);
  const n = globalThis.ui?.notifications;
  const arma_ = arma.name, m = Math.round(metros);
  if (f.id === "fora") n?.warn?.(txt("spacedragon.alcance.fora", { arma: arma_, m, max: f.max }));
  const resumo = linhaDoCartao(f, metros);
  if (f.id !== "fora" && (f.ataque || f.dano)) n?.info?.(txt("spacedragon.alcance.aviso", { arma: arma_, faixa: resumo }));
}

// A última faixa somada no ataque pelo QDV, para a linha "Alcance" do cartão
// dele: sem ela, o −2 some dentro da fórmula e ninguém vê de onde veio.
let ultima = null;
const PRAZO_CARTAO = 5000;

/** Linha "Alcance" do cartão do QDV: "distância média (20 m) −2". */
export function linhaDoCartao(f, metros) {
  const n = f.ataque ? " " + (f.ataque > 0 ? "+" : "−") + Math.abs(f.ataque) : "";
  const dano = f.dano ? txt("spacedragon.alcance.tambemDano", { n: f.dano }) : "";
  return `${rotuloFaixa(f)} (${Math.round(metros)} m)${n}${dano}`;
}

/** Põe a linha no cartão de ataque do QDV que acabou de sair deste cliente. */
export function anotarCartao(msg, dados) {
  const conteudo = String(dados?.content ?? msg?.content ?? "");
  if (!ultima || Date.now() - ultima.quando > PRAZO_CARTAO) return false;
  if (!conteudo.includes("od2ca-card") || !conteudo.includes("od2ca-title") || !conteudo.includes("</dl>")) return false;
  const quem = dados?.speaker?.actor ?? msg?.speaker?.actor;
  if (quem && ultima.ator && quem !== ultima.ator) return false;
  const linha = `<dt>${txt("spacedragon.alcance.titulo")}</dt><dd class="sd-alcance">${linhaDoCartao(ultima.f, ultima.metros)}</dd>`;
  const novo = conteudo.replace("</dl>", linha + "</dl>");
  ultima = null;
  if (typeof msg?.updateSource === "function") msg.updateSource({ content: novo });
  else if (dados) dados.content = novo;
  return true;
}

/** O que a faixa soma para esta chave do QDV ("attack" ou "damage"). */
export function modificador(ator, chave, ctx = {}) {
  if (chave !== "attack" && chave !== "damage") return 0;
  const arma = ctx.weapon ?? ctx.item;
  if (ctx.attackBasis && ctx.attackBasis !== "bad") return 0;
  const metros = distancia(ator, ctx);
  const f = faixaDoDisparo(ator, arma, metros);
  if (!f) return 0;
  if (chave === "attack") {
    avisar(ator, arma, f, metros);
    if (f.ataque || f.dano || f.id === "fora") ultima = { ator: ator?.id ?? null, f, metros, quando: Date.now() };
  }
  return chave === "attack" ? f.ataque : f.dano;
}

/** Envolve as funções do QDV uma vez. Devolve true se instalou. */
export function instalarNoQdv(api = globalThis.game?.od2Qdv?.effects) {
  if (!api || api.__sdAlcance || typeof api.modifierDelta !== "function") return false;
  const md = api.modifierDelta;
  api.modifierDelta = (ator, chave, ctx = {}) => md.call(api, ator, chave, ctx) + modificador(ator, chave, ctx);
  if (typeof api.modifierDeltaExcluding === "function") {
    const mde = api.modifierDeltaExcluding;
    api.modifierDeltaExcluding = (ator, chave, fora, ctx = {}) => {
      const r = mde.call(api, ator, chave, fora, ctx);
      return r == null ? r : r + modificador(ator, chave, ctx);
    };
  }
  api.__sdAlcance = true;
  return true;
}

export function ligarAlcance() {
  globalThis.Hooks?.on?.("preCreateChatMessage", (msg, dados) => { anotarCartao(msg, dados); });
  // O QDV cria game.od2Qdv.effects no ready dele; a ordem entre módulos não é
  // garantida, então instala depois de todos os ready terem rodado.
  setTimeout(() => {
    if (!instalarNoQdv()) console.log(`${ID} | alcance: QDV sem API de efeitos, penalidade de alcance desligada`);
  }, 0);
  return true;
}
