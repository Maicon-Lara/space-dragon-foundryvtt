/**
 * Pontos de vida por classe, e o dano crítico do Cosmonauta.
 *
 * ── PONTOS DE VIDA ──────────────────────────────────────────────────────────
 *
 * O livro é curto e específico:
 *
 *   · No 1º nível NÃO SE ROLA. O personagem recebe o MÁXIMO do dado de vida da
 *     classe, mais o ajuste de Constituição.
 *   · A cada novo nível, rola o dado da classe e aplica o ajuste.
 *   · A partir de certo nível a classe para de dar dados e passa a dar um
 *     número fixo de PV — é a coluna "+1 PV", "+2 PV" da tabela.
 *
 * O dado de vida vive em `class.system.hp`, e o número fixo vem da coluna `dv`
 * da progressão, que este módulo já carrega. O ajuste de Constituição sai da
 * T1-3 do Space Dragon, e não da tabela do Old Dragon 2 — ver atributos.js.
 *
 * ── DANO CRÍTICO ────────────────────────────────────────────────────────────
 *
 * Só o Cosmonauta tem, e é um MULTIPLICADOR do dano final, não uma chance:
 * ×2 até o 5º nível, ×3 até o 11º, ×4 até o 17º, ×5 do 18º em diante. O
 * Mercenário sobe um degrau com a arma de preferência.
 *
 * Não há o que rolar para saber se é crítico — isso é do sistema. O que este
 * arquivo faz é aplicar o multiplicador certo a um dano já rolado, que é a
 * parte que a mesa erra ao consultar a tabela de cabeça.
 */

import { PROGRESSAO, FAIXAS, CAMPO_NA_FICHA, COLUNA_DERIVADA } from "./dados.js";
import { chassiDe, celulaDe, progressaoDe } from "./chassi.js";
import { efeitosDe, dadoDeVidaComMutacao } from "./mutacoes.js";

import { t as txt } from "./i18n.js";

const ID = "spacedragon";

function faixaDe(valor) {
  const v = Number(valor) || 0;
  if (v <= 1) return 0;
  if (v >= 29) return FAIXAS.length - 1;
  return FAIXAS.findIndex(([min, max]) => v >= min && v <= max);
}

/** O ajuste de Constituição pela T1-3, que é o que manda nos PV. */
function ajusteCon(ator) {
  const valor = Number(ator.system?.[CAMPO_NA_FICHA.constituicao]) || 0;
  return Number(COLUNA_DERIVADA.constituicao[faixaDe(valor)] ?? 0);
}

/** A classe-base por trás do item de classe: "Sabotador — Gatuno" → "Gatuno", ou o que a flag declarar. */
const classeBase = chassiDe;

const CHAVE = { Cientista: "CIENTISTA", Cosmonauta: "COSMONAUTA", Gatuno: "GATUNO", "Mentálico": "MENTALICO" };

/**
 * A célula `dv` da tabela da classe, no nível pedido.
 *
 * É "1", "2", … enquanto a classe dá dados, e vira "+1 PV", "+2 PV" quando ela
 * passa a dar um número fixo. O Mentálico chega a "–", que é nada.
 */
function celulaDV(ator, nivel) {
  const tabela = CHAVE[classeBase(ator)];
  if (!PROGRESSAO[tabela]?.dv) return null;
  // O Artífice volta a ganhar +2 PV do 17º em diante, onde o Mentálico não
  // ganha nada: a especialização, quando traz a tabela, manda.
  return celulaDe(progressaoDe(ator), tabela, "dv", nivel) ?? null;
}

/**
 * O dado de vida da classe, de `class.system.hp` — uma categoria acima ou
 * abaixo com Funções Vitais Superiores ou Debilitadas (mutacoes.js).
 */
const dadoDe = (ator) =>
  dadoDeVidaComMutacao(Number(ator.system?.class?.system?.hp) || 0, efeitosDe(ator).dv);

/**
 * Rola os pontos de vida do nível atual e soma ao total.
 *
 * No 1º nível não rola: entrega o máximo do dado, que é a regra do livro.
 */
export async function rolarPV(ator = null, { nivel = null } = {}) {
  ator = ator ?? canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? null;
  if (!ator?.system?.class) {
    ui.notifications.warn(txt("spacedragon.aviso.semClassePV"));
    return null;
  }
  const n = Number(nivel ?? ator.system?.level) || 1;
  const dado = dadoDe(ator);
  const cel = celulaDV(ator, n);
  const con = ajusteCon(ator);

  let ganho;
  let como;
  let roll = null;

  const fixo = String(cel ?? "").match(/\+(\d+)\s*PV/i);
  // Uma especialização pode trocar o ganho por PERDA: o Psiquista do livro
  // "perde 1 ou 2 pontos de vida de seu total ao subir de nível ao invés de
  // ganhá-los". A tabela dela traz "−1 PV"; a Constituição não entra, porque
  // não há ganho a modificar, e o mínimo de 1 PV por nível não vale.
  const perda = String(cel ?? "").match(/[−-]\s*(\d+)\s*PV/i);
  if (perda) {
    ganho = -Number(perda[1]);
    como = `${cel} da tabela, no ${n}º nível — a especialização perde PV em vez de ganhar`;
  } else if (fixo) {
    // A classe parou de dar dados: o número da tabela é o ganho do nível, e a
    // Constituição continua valendo. Cap. 5: "Seu modificador de Constituição
    // também influi na quantidade de pontos de vida ganhos, e a regra de 1 PV
    // no mínimo permanece." Esta linha ignorava o modificador até a 1.12.0.
    ganho = Number(fixo[1]) + con;
    como = `${cel} da tabela, no ${n}º nível`;
  } else if (!cel || cel === "–" || cel === "-") {
    ganho = 0;
    como = `a tabela não dá PV no ${n}º nível`;
  } else if (n === 1) {
    ganho = dado + con;
    como = `máximo do d${dado} — no 1º nível não se rola`;
  } else {
    roll = await new Roll(`1d${dado}`).evaluate();
    ganho = roll.total + con;
    como = `1d${dado} deu ${roll.total}`;
  }

  // A Constituição entra em todo ganho, rolado ou fixo; só não entra quando a
  // tabela não dá PV nenhum (o Mentálico do 17º em diante).
  const usouCon = !!cel && cel !== "–" && cel !== "-" && !perda;

  // O livro garante o mínimo de 1 PV por nível a partir do 2º: uma
  // Constituição ruim não pode tirar vida de quem subiu de nível.
  if (n > 1 && ganho < 1 && usouCon) {
    como += ` — elevado ao mínimo de 1`;
    ganho = 1;
  }

  const antes = Number(ator.system?.hp?.max) || 0;
  // O 1º nível É o PV inicial: substitui o que estiver lá (o OD2 cria todo
  // personagem com 10/10), em vez de somar. Dali em diante, soma.
  // A perda não leva ninguém abaixo de 1 PV máximo.
  const depois = n === 1 ? Math.max(1, ganho) : Math.max(perda ? 1 : 0, antes + ganho);
  // O ganho entra no PV atual, sem curar o que já estava perdido (até a 1.75 o
  // atual ia ao máximo). No 1º nível a ficha começa cheia.
  const atual = Number(ator.system?.hp?.value) || 0;
  const valor = n === 1 ? depois : Math.min(depois, atual + ganho);
  // E a ficha anota até que nível o PV foi pago (botao-pv.js): o botão some.
  const pago = Number(ator.flags?.[ID]?.pvAte);
  const marca = Number.isFinite(pago) ? Math.max(pago, n) : n;
  await ator.update({ "system.hp.max": depois, "system.hp.value": valor, [`flags.${ID}.pvAte`]: marca });

  const sinal = con > 0 ? `+${con}` : `${con}`;
  const rotulo = ganho < 0
    ? `<strong class="failure">−${-ganho} PV</strong>`
    : `<strong class="success">+${ganho} PV</strong>`;
  await ChatMessage.create({
    content:
      `<div class="title">Pontos de Vida — ${n}º nível</div>` +
      `<div class="sd-teste">` +
      `<p class="result">${rotulo} — total ${depois}</p>` +
      `<ul class="sd-parcelas"><li>${como}</li>` +
      (!usouCon ? "" : `<li>${sinal} <em>ajuste de Constituição (T1-3)</em></li>`) +
      `</ul></div>`,
    speaker: ChatMessage.getSpeaker({ actor: ator }),
    ...(roll ? { rolls: [roll], sound: CONFIG.sounds.dice } : {}),
  });

  return { ganho, total: depois };
}

/** O multiplicador de dano crítico do Cosmonauta, no nível dado. */
export function multiplicadorCritico(ator, nivel = null) {
  if (classeBase(ator) !== "Cosmonauta") return null;
  const n = Number(nivel ?? ator.system?.level) || 1;
  if (!PROGRESSAO.COSMONAUTA?.danoCritico) return null;
  // O Mercenário sobe um multiplicador, o Emissário congela no ×2.
  const cel = celulaDe(progressaoDe(ator), "COSMONAUTA", "danoCritico", n);
  return Number(String(cel ?? "").replace(/[^\d]/g, "")) || null;
}

const nomeDaClasse = (ator) => (ator?.system?.class ?? ator?.items?.find?.((i) => i.type === "class"))?.name ?? "";

/** O Mercenário escolhe a arma de preferência a partir do 5º nível. */
export const escolheArmaPreferida = (ator) =>
  /^Mercenário/.test(nomeDaClasse(ator)) && (Number(ator?.system?.level) || 1) >= 5;

/**
 * O multiplicador num acerto crítico com esta arma, ou null.
 *
 * O +1 do Mercenário é só da arma de preferência. A coluna da especialização o
 * traz em toda arma, e por isso a conta dele sai da tabela do livro.
 */
export function multiplicadorDaArma(ator, item) {
  const m = multiplicadorCritico(ator);
  if (!m || !/^Mercenário/.test(nomeDaClasse(ator))) return m;
  const n = Math.min(20, Math.max(1, Number(ator.system?.level) || 1));
  const livro = Number(String(PROGRESSAO.COSMONAUTA.danoCritico[n - 1]).replace(/[^\d]/g, ""));
  const preferida = escolheArmaPreferida(ator) && item?.id && item.id === ator.getFlag?.("spacedragon", "armaPreferida");
  return preferida ? livro + 1 : livro;
}

/**
 * O que o Mercenário ganha do 10º nível em diante, nesta arma, ou null.
 * Sem arma marcada, nada de −4: a escolha ainda não foi feita na ficha.
 */
export function regraDoMercenario(ator, item) {
  const level = Number(ator?.system?.level) || 1;
  if (item?.type !== "weapon" || !/^Mercenário/.test(nomeDaClasse(ator)) || level < 10) return null;
  const marcada = ator.getFlag?.("spacedragon", "armaPreferida") || "";
  return { marcada: Boolean(marcada), preferida: Boolean(marcada) && item.id === marcada, chance: level >= 20 ? 40 : 20 };
}

/** T3-5, coluna do Ataque Furtivo, do 1º ao 20º nível. */
const ATAQUE_FURTIVO = [2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5];

/** O multiplicador do Ataque Furtivo, ou null para quem não é Gatuno. */
export function multiplicadorFurtivo(ator) {
  if (classeBase(ator) !== "Gatuno") return null;
  const nome = nomeDaClasse(ator);
  let n = Math.min(20, Math.max(1, Number(ator.system?.level) || 1));
  // Estas especializações param de progredir no Ataque Furtivo no 5º nível.
  if (/^(Sabotador|Mandaloriano)/.test(nome)) n = Math.min(n, 5);
  return ATAQUE_FURTIVO[n - 1] + (/^Assassino/.test(nome) && n >= 5 ? 1 : 0);
}

/**
 * Aplica o multiplicador a um dano já rolado.
 *
 * `formula` é o dano da arma. O crítico do Space Dragon multiplica o DANO
 * FINAL, então rolamos uma vez e multiplicamos o resultado — não rolamos os
 * dados N vezes, que daria outra distribuição.
 */
export async function rolarCritico(ator, formula = null, { degrausExtra = 0 } = {}) {
  ator = ator ?? canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? null;
  if (!ator) {
    ui.notifications.warn(txt("spacedragon.aviso.selecioneCosmonauta"));
    return null;
  }
  const base = multiplicadorCritico(ator);
  if (!base) {
    ui.notifications.warn(txt("spacedragon.aviso.criticoCosmonauta"));
    return null;
  }
  if (!formula) {
    formula = await pedeFormula(base);
    if (!formula) return null;
  }
  const mult = base + Number(degrausExtra || 0);
  const roll = await new Roll(formula).evaluate();
  const total = roll.total * mult;

  await ChatMessage.create({
    content:
      `<div class="title">Dano Crítico ×${mult}</div>` +
      `<div class="sd-teste">` +
      `<p class="result"><strong class="success">${total}</strong> de dano</p>` +
      `<ul class="sd-parcelas">` +
      `<li>${formula} deu ${roll.total}</li>` +
      `<li>×${mult} <em>${ator.system?.level}º nível` +
      (degrausExtra ? `, ${degrausExtra > 0 ? "+" : ""}${degrausExtra} de especialização` : "") +
      `</em></li></ul>` +
      `<p class="sd-nota"><em>O multiplicador incide sobre o dano final, ` +
      `não sobre cada dado.</em></p></div>`,
    speaker: ChatMessage.getSpeaker({ actor: ator }),
    rolls: [roll],
    sound: CONFIG.sounds.dice,
  });
  return { mult, total };
}

/** Pergunta o dano da arma. O crítico multiplica o que a arma faz. */
async function pedeFormula(mult) {
  const conteudo = `
<form class="sd-dialogo">
  <p class="sd-explica">O crítico multiplica o <strong>dano final</strong> por
  <strong>×${mult}</strong> neste nível. Informe o dano da arma.</p>
  <div class="form-group"><label>Dano da arma</label>
  <input type="text" name="formula" value="1d8" placeholder="1d8+2"></div>
</form>`;
  const colhe = (form) => (form ? new FormDataExtended(form).object.formula : null);
  const V2 = foundry.applications?.api?.DialogV2;
  if (V2) {
    return V2.wait({ classes: ["sd-dialogo"],
      window: { title: txt("spacedragon.janela.danoCritico") },
      content: conteudo,
      buttons: [
        { action: "ok", label: txt("spacedragon.botao.rolar"), default: true, callback: (_e, b) => colhe(b.form) },
        { action: "nao", label: txt("spacedragon.botao.cancelar"), callback: () => null },
      ],
      rejectClose: false,
    });
  }
  return new Promise((ok) => {
    new Dialog({
      title: txt("spacedragon.janela.danoCritico"),
      content: conteudo,
      buttons: {
        ok: { label: txt("spacedragon.botao.rolar"), callback: (h) => ok(colhe((h[0] ?? h).querySelector("form"))) },
        nao: { label: txt("spacedragon.botao.cancelar"), callback: () => ok(null) },
      },
      default: "ok",
      close: () => ok(null),
    }).render(true);
  });
}
