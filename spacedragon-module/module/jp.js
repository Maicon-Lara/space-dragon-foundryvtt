/**
 * Jogadas de Proteção pela regra do Space Dragon.
 *
 * ── O QUE A FICHA DO SISTEMA FAZIA ──────────────────────────────────────────
 *
 * O Old Dragon 2 soma JP da classe + bônus de espécie + modificador num número
 * só, e a JP passa se o d20 sair MENOR OU IGUAL a ele. O Space Dragon faz o
 * contrário (Cap. 4.4, pág. 59): "rola-se 1d20 e aplica-se o modificador
 * adequado de Destreza, Constituição ou Intelecto. O resultado final precisa
 * ser IGUAL OU SUPERIOR ao indicado como valor da jogada de proteção na tabela
 * da classe". Por isso as JP da tabela DESCEM com o nível.
 *
 * Um Cosmonauta de 1º, JP 16, Destreza +2: pelo livro passa com 14 ou mais no
 * d20 (35%); pela ficha do sistema passava com 18 ou menos (90%).
 *
 * Os MODIFICADORES já estavam certos — a escala do módulo entrega a coluna de
 * proteção de cada atributo: JPR a da Destreza (T1-2), JPF a da Constituição
 * (T1-3), JPM a proteção mental do Intelecto (T1-4). O erro era a direção.
 *
 * ── O QUE MUDA NA FICHA DO SPACE DRAGON ─────────────────────────────────────
 *
 *   · O número grande de cada JP passa a ser o MÍNIMO NO d20: JP da classe −
 *     modificador − bônus de espécie. "JPR 14" = tire 14 ou mais. Os campos
 *     pequenos (classe, espécie, modificador) continuam como estão.
 *   · O botão rola 1d20 + modificador contra a JP da classe. Shift-clique abre
 *     o modificador de situação.
 */

import { atorUsaFichaSD } from "./ficha.js";
import { envolver, MODELO_PERSONAGEM } from "./envelope.js";
import { efeitosDe } from "./mutacoes.js";
import { venceJPPelaRaca, situacoesDaJP } from "./racas.js";

import { t as txt } from "./i18n.js";

const ID = "spacedragon";

/** As três JP: o nome no sistema, o rótulo do Space Dragon e o atributo. */
export const JPS = {
  jpd: { rotulo: "JPR", nome: "Jogada de Proteção de Reflexos", mod: "mod_destreza", atributo: "Destreza" },
  jpc: { rotulo: "JPF", nome: "Jogada de Proteção Física", mod: "mod_constituicao", atributo: "Constituição" },
  jps: { rotulo: "JPM", nome: "Jogada de Proteção Mental", mod: "mod_sabedoria", atributo: "Intelecto" },
};

/**
 * Modificador que entra na rolagem: o do atributo, o bônus de espécie e o das
 * mutações (Audição e Sexto Sentido na JPR, Mente na JPM — ver mutacoes.js).
 */
export function modificadorDaJP(sistema, qual) {
  const j = JPS[qual];
  return (Number(sistema[j.mod]) || 0) + (Number(sistema[`${qual}_race_bonus`]) || 0) +
    (efeitosDe(sistema.parent).jp[qual] || 0);
}

/**
 * Troca `jpd_total`, `jpc_total` e `jps_total` — o número grande da ficha —
 * pelo mínimo no d20, para quem usa a ficha do Space Dragon. O personagem de
 * Old Dragon 2 no mesmo mundo continua com a conta do sistema.
 */
let jpEnvolvida = false;

/**
 * O que OUTRO módulo somou à JP, na escala do Old Dragon 2.
 *
 * O gerenciador de efeitos do "Old Dragon 2: Qualidade de Vida" troca
 * `jpd_total` e companhia no protótipo e soma o efeito ("+2 na JPD") ao total
 * do sistema — que no OD2 é bom quanto MAIOR, porque lá se passa com d20 ≤
 * total. Esse total chega aqui como `wrapped()`. A conta pura do sistema é
 * JP + espécie + modificador; o que sobra é o efeito.
 *
 * No Space Dragon a JP é o mínimo no d20 (1d20 + mod ≥ JP): o mesmo +2 é +2 na
 * rolagem, e a JP mostrada desce 2. Antes, este envelope recalculava a JP do
 * zero e o efeito sumia.
 */
export function bonusExterno(sistema, qual, totalDeBaixo) {
  const j = JPS[qual];
  const puro = (Number(sistema.jp) || 0) + (Number(sistema[`${qual}_race_bonus`]) || 0) + (Number(sistema[j.mod]) || 0);
  const delta = Number(totalDeBaixo) - puro;
  return Number.isFinite(delta) ? delta : 0;
}

/**
 * A ordem dos envelopes importa: o nosso tem de ficar POR FORA do do Qualidade
 * de Vida, para receber o total dele como `wrapped()`. Ele troca os getters no
 * `ready` dele; se o nosso `ready` rodou antes (a ordem de carga não é nossa),
 * esperamos o fim do `ready` para envolver.
 */
const QDV = "old-dragon-2-qualidade-de-vida";
function qdvAindaVaiEnvolver(proto) {
  const qdv = globalThis.game?.modules?.get?.(QDV);
  return !!qdv?.active && !Object.prototype.hasOwnProperty.call(proto, "__od2QdvEffect_jpd_total");
}

export function aplicarJP({ adiado = false } = {}) {
  const proto = CONFIG.Actor?.dataModels?.character?.prototype;
  if (!proto || jpEnvolvida) return jpEnvolvida;
  if (!adiado && qdvAindaVaiEnvolver(proto)) {
    setTimeout(() => aplicarJP({ adiado: true }), 0);
    return false;
  }
  jpEnvolvida = true;
  for (const qual of Object.keys(JPS)) {
    const desc = Object.getOwnPropertyDescriptor(proto, `${qual}_total`);
    if (!desc?.get) {
      console.warn(`${ID} | ${qual}_total não é getter — a JP fica a do sistema`);
      continue;
    }
    // Pelo libWrapper (envelope.js).
    envolver(`${MODELO_PERSONAGEM}.${qual}_total`, function (wrapped) {
      const deBaixo = wrapped();
      if (!atorUsaFichaSD(this.parent)) return deBaixo;
      return (Number(this.jp) || 0) - modificadorDaJP(this, qual) - bonusExterno(this, qual, deBaixo);
    });
  }
  return true;
}

/** Rola a JP pela regra do livro e manda o cartão para o chat. */
export async function rolarJP(ator, qual, situacional = 0) {
  const j = JPS[qual];
  if (!j) return null;
  const s = ator.system;
  const alvo = Number(s.jp) || 0;
  if (venceJPPelaRaca(ator, qual)) {
    await ChatMessage.create({
      content: `<div class="title">${j.rotulo} — ${j.nome}</div><div class="sd-teste"><p class="result"><strong class="success">${txt("spacedragon.jp.venceSemRolar")}</strong></p></div>`,
      speaker: ChatMessage.getSpeaker({ actor: ator }),
    });
    return { roll: null, passou: true, alvo, mod: 0 };
  }
  // O modificador inteiro sai da JP mostrada (JP − total): atributo, espécie,
  // mutações e os efeitos de outros módulos, numa conta só com a ficha.
  const total = Number(s[`${qual}_total`]);
  const mod = Number.isFinite(total) ? alvo - total : modificadorDaJP(s, qual);
  const efeitos = mod - modificadorDaJP(s, qual);
  const sit = Number(situacional) || 0;

  const roll = await new Roll(`1d20 + ${mod + sit}`).evaluate();
  const passou = roll.total >= alvo;
  const sinal = (n) => (n >= 0 ? `+${n}` : `${n}`);

  await ChatMessage.create({
    content:
      `<div class="title">${j.rotulo} — ${j.nome}</div>` +
      `<div class="sd-teste">` +
      `<p>1d20 <strong>${roll.total - mod - sit}</strong> ${sinal(mod)} (${j.atributo}${s[`${qual}_race_bonus`] ? " e espécie" : ""}${efeitos ? `, ${sinal(efeitos)} de efeitos` : ""})` +
      (sit ? ` ${sinal(sit)} (situação)` : "") +
      ` = <strong>${roll.total}</strong> contra JP <strong>${alvo}</strong></p>` +
      `<p class="result"><strong class="${passou ? "success" : "failure"}">${passou ? "Sucesso" : "Falha"}</strong></p>` +
      `</div>`,
    speaker: ChatMessage.getSpeaker({ actor: ator }),
    rolls: [roll],
    sound: CONFIG.sounds?.dice,
  });
  return { roll, passou, alvo, mod };
}

/**
 * O ajuste da JP antes de rolar. Quem tem bônus de raça por situação vê as
 * caixas em todo clique; os outros só abrem a janela com Shift, como antes.
 * Devolve o ajuste, ou null se a janela foi fechada.
 */
export async function perguntarJP(ator, qual, { shift = false } = {}) {
  const j = JPS[qual];
  const caixas = venceJPPelaRaca(ator, qual) ? [] : situacoesDaJP(ator, qual);
  if (!caixas.length) return shift ? perguntarSituacao(j.rotulo) : 0;
  const V2 = foundry.applications?.api?.DialogV2;
  if (!V2?.prompt) return 0;
  const linhas = caixas.map((c, i) =>
    `<div class="form-group"><label>${txt("spacedragon.racas.caixaJP", { bonus: c.bonus, rotulo: c.rotulo, nome: c.nome })}</label><input type="checkbox" name="c${i}"></div>`).join("");
  const numero = shift ? `<div class="form-group"><label>Modificador de situação</label><input type="number" name="sit" value="0"></div>` : "";
  const r = await V2.prompt({ classes: ["sd-dialogo"],
    window: { title: txt("spacedragon.janela.situacao", { rotulo: j.rotulo }) },
    content: linhas + numero,
    ok: {
      label: txt("spacedragon.botao.rolar"),
      callback: (_ev, botao) => {
        const campos = botao.form?.elements ?? {};
        return caixas.reduce((soma, c, i) => soma + (campos[`c${i}`]?.checked ? c.bonus : 0), Number(campos.sit?.value) || 0);
      },
    },
    rejectClose: false,
  });
  return r ?? null;
}

/** Pede o modificador de situação (Shift-clique). */
export async function perguntarSituacao(rotulo) {
  const V2 = foundry.applications?.api?.DialogV2;
  if (!V2?.prompt) return 0;
  const r = await V2.prompt({ classes: ["sd-dialogo"],
    window: { title: txt("spacedragon.janela.situacao", { rotulo }) },
    content: `<div class="form-group"><label>Modificador de situação</label><input type="number" name="sit" value="0" autofocus></div>`,
    ok: { label: txt("spacedragon.botao.rolar"), callback: (ev, botao) => Number(botao.form?.elements?.sit?.value) || 0 },
    rejectClose: false,
  });
  return r ?? null;
}
