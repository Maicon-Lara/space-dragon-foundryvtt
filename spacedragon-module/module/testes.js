/**
 * Testes de porcentagem do Space Dragon.
 *
 * ── A REGRA ─────────────────────────────────────────────────────────────────
 *
 * Rola 1d100 e passa com MENOR OU IGUAL ao alvo. É o inverso do d20 do Old
 * Dragon 2, onde se quer o número alto, e é por isso que o sistema não tem como
 * rolar isto sozinho: não é uma fórmula diferente, é uma comparação diferente.
 *
 * O alvo tem duas parcelas fixas e uma da mesa:
 *
 *     alvo = porcentagem da tabela (pelo nível) + coluna do atributo + situação
 *
 * ── POR QUE UM DIÁLOGO, E NÃO UM BOTÃO NA FICHA ─────────────────────────────
 *
 * `renderActorSheet` não dispara no sistema olddragon2e: a ficha herda da
 * camada de compatibilidade `foundry.appv1.sheets.ActorSheet`, cujo nome
 * interno o Foundry usa para montar o nome do gancho, e ele não bate. Injetar
 * botão na ficha alheia daria trabalho e quebraria na próxima versão do
 * sistema. Um diálogo próprio não depende de gancho nenhum.
 *
 * ── POR QUE TODO CAMPO É EDITÁVEL ───────────────────────────────────────────
 *
 * O módulo LÊ nível e atributo da ficha quando consegue, mas o Space Dragon
 * mora numa ficha de outro jogo: a Ciência está escrita no campo Inteligência,
 * e nada garante que o jogador tenha preenchido. Então o que foi lido vem
 * preenchido e nada vem travado — se a leitura errou, corrige na hora, e o
 * cartão de chat mostra de onde cada parcela saiu.
 */

import {
  FAIXAS, CAMPO_NA_FICHA, NOME_ATRIBUTO, SIGLA,
  PROGRESSAO, ATRIBUTO, ROTULO_COLUNA, TESTES,
} from "./dados.js";
import { t as txt } from "./i18n.js";
import { interfaceNovaLigada } from "./opcoes.js";
import { atributoEfetivo } from "./mutacoes.js";
import { chassiDe, celulaDe, progressaoDe } from "./chassi.js";

// Reexportado de propósito: quem quer a regra importa daqui, não do arquivo
// gerado. Sem esta linha, `import { TESTES } from "./testes.js"` é SyntaxError
// na carga — e um erro de carga derruba o módulo INTEIRO em silêncio, o que já
// custou uma versão publicada sem botão nenhum e sem nível acima do 15º.
export { TESTES };

const porChave = (c) => TESTES.find((t) => t.chave === c);
const sinal = (n) => (n > 0 ? `+${n}` : `${n}`);

/** Índice da faixa de atributo. Satura fora da escala de 1 a 29. */
function faixaDe(valor) {
  if (valor <= 1) return 0;
  if (valor >= 29) return FAIXAS.length - 1;
  return FAIXAS.findIndex(([min, max]) => valor >= min && valor <= max);
}

/**
 * A porcentagem de uma célula da tabela.
 *
 *   "80%"        → 80
 *   "1-3"        → 3, o teto da faixa de percepção
 *   "15% / 1d8"  → 15. O que vem depois da barra são as RODADAS que a
 *                  sabotagem leva, não parte do alvo.
 *   "-5%"        → -5
 */
function numero(cel) {
  if (typeof cel === "number") return cel;
  const s = String(cel ?? "").trim();
  const faixa = s.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (faixa) return Number(faixa[2]);
  return Number(s.match(/^[+-]?\d+/)?.[0] ?? 0);
}

/** "15% / 1d8" → "1d8". O dado de rodadas, quando a célula traz um. */
function rodadas(cel) {
  return String(cel ?? "").match(/\/\s*(\S+)\s*$/)?.[1] ?? null;
}

// ── Leitura da ficha ────────────────────────────────────────────────────────
//
// Caminhos em ordem de tentativa. O módulo não conhece o esquema interno do
// olddragon2e por contrato — conhece por observação —, então tenta o que é
// plausível e desiste em silêncio. Desistir aqui custa preencher um campo no
// diálogo; chutar custaria uma rolagem errada que ninguém percebe.
function leNumero(obj, caminhos) {
  for (const c of caminhos) {
    const v = c.split(".").reduce((o, k) => o?.[k], obj);
    const n = Number(v?.value ?? v);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

export function nivelDe(ator) {
  const doItem = ator?.items?.find?.((i) => i.type === "class")?.system;
  return (
    leNumero(ator?.system, ["level", "nivel", "details.level", "attributes.level", "experience.level"]) ??
    leNumero(doItem, ["level", "nivel"]) ??
    null
  );
}

/**
 * O valor de um atributo do Space Dragon, lido do campo do OD2 onde este
 * módulo convenciona anotá-lo. Ver o journal "Onde anotar cada um na ficha".
 */
export function atributoDe(ator, atributo) {
  const campo = CAMPO_NA_FICHA[atributo];
  const cru = leNumero(ator?.system, [
    campo, `atributos.${campo}`, `attributes.${campo}`, `abilities.${campo}`,
  ]);
  // O valor EFETIVO: o campo mais as mutações do Mutante (mutacoes.js).
  return cru ? atributoEfetivo(ator, atributo, cru) : cru;
}

/**
 * A classe do livro por trás da ficha, se houver — só para pré-selecionar o teste.
 *
 * Era o nome do item, inteiro, comparado com "Cosmonauta": "Emissário —
 * Cosmonauta" nunca casava, e quem tinha especialização abria o diálogo no
 * primeiro teste da lista. O chassi resolve isso e a flag dos suplementos.
 */
function classeDe(ator) {
  if (!ator?.items?.find?.((i) => i.type === "class")) return null;
  return chassiDe(ator) || null;
}

// ── O cálculo ───────────────────────────────────────────────────────────────
/** A parcela que vem da tabela: da progressão pelo nível, ou do atributo. */
function baseDe(teste, { nivel, valores, progressao = null }) {
  const f = teste.base;
  if (f.tabela) {
    // A especialização, quando declara a coluna, manda (ver chassi.js).
    const cel = celulaDe(progressao, f.tabela, f.coluna, nivel);
    const daEspec = cel !== undefined && progressao?.colunas?.[f.coluna]?.[String(nivel)] === cel;
    const texto = daEspec ? `nível ${nivel}, ${progressao.fonte ?? "especialização"}` : `nível ${nivel}`;
    return { valor: numero(cel), texto, cru: cel };
  }
  const v = valores[f.atributo];
  const cel = ATRIBUTO[f.atributo]?.[f.coluna]?.[faixaDe(v)];
  return { valor: numero(cel), texto: `${NOME_ATRIBUTO[f.atributo]} ${v}`, cru: cel };
}

/** A parcela do atributo que ajusta a porcentagem da tabela. */
function ajusteDe(teste, { valores, progressao = null }) {
  if (!teste.ajuste) return null;
  const { atributo, coluna } = teste.ajuste;
  const v = valores[atributo];
  if (!Number.isFinite(v)) return null;
  let valor = numero(ATRIBUTO[atributo]?.[coluna]?.[faixaDe(v)]);
  let rotulo = ROTULO_COLUNA[`${atributo}.${coluna}`] ?? coluna;
  // O Espião conta o Crédito Tecnológico dobrado na Sabotagem, "se houver":
  // multiplica o bônus, nunca a penalidade.
  const mult = Number(progressao?.ajuste?.[teste.base?.coluna]) || 1;
  if (mult !== 1 && valor > 0) {
    valor *= mult;
    rotulo += ` ×${mult} (${progressao.fonte ?? "especialização"})`;
  }
  return { valor, atributo, valorAtributo: v, rotulo };
}

/**
 * Tudo o que o teste precisa saber antes de rolar.
 *
 * `progressao` é a tabela da especialização do ator (chassi.js ›
 * progressaoDe); sem ela vale a tabela do livro, como sempre.
 */
export function preparar(chave, { nivel, valores, situacional = 0, progressao = null }) {
  const teste = porChave(chave);
  if (!teste) throw new Error(`Teste desconhecido: ${chave}`);
  const base = baseDe(teste, { nivel, valores, progressao });
  const ajuste = ajusteDe(teste, { valores, progressao });
  const alvo = base.valor + (ajuste?.valor ?? 0) + situacional;
  return { teste, base, ajuste, situacional, alvo };
}

// ── Rolagem e cartão ────────────────────────────────────────────────────────
//
// As classes .title/.result/.success/.failure são as do próprio olddragon2e
// (src/styles/chat.less), e o sistema só as estiliza dentro de #chat. Por isso
// o cartão as usa e o diálogo não.
export async function rolar(chave, ctx, { ator = null, publico = true } = {}) {
  const p = preparar(chave, ctx);
  const { teste, base, ajuste, situacional, alvo } = p;
  const formula = teste.dado ?? "1d100";

  const roll = await new Roll(formula).evaluate();
  const passou = roll.total <= alvo;

  const parcelas = [`<li>${base.cru ?? base.valor} <em>(${base.texto})</em></li>`];
  if (ajuste) {
    parcelas.push(
      `<li>${sinal(ajuste.valor)} <em>${ajuste.rotulo} — ` +
      `${SIGLA[ajuste.atributo]} ${ajuste.valorAtributo}</em></li>`
    );
  }
  if (situacional) parcelas.push(`<li>${sinal(situacional)} <em>situação</em></li>`);

  const veredito = passou
    ? `<strong class="success">Sucesso</strong>`
    : `<strong class="failure">Falha</strong>`;

  const comparador = teste.dado === "1d6" ? `cair em 1–${alvo}` : `≤ ${alvo}`;

  let aviso = "";
  if (alvo <= 0) {
    aviso = `<p class="result"><em>Alvo ${alvo}: não há chance nenhuma aqui.</em></p>`;
  } else if (formula === "1d100" && alvo >= 100) {
    aviso = `<p class="result"><em>Alvo ${alvo}: só um 100 falha.</em></p>`;
  }

  const giro = rodadas(base.cru);
  const corpo =
    `<div class="sd-teste">` +
    `<p class="result">${veredito} — rolou <strong>${roll.total}</strong>, precisava ${comparador}</p>` +
    `<ul class="sd-parcelas">${parcelas.join("")}</ul>` +
    aviso +
    (giro ? `<p class="result">Leva <strong>${giro}</strong> rodadas.</p>` : "") +
    (teste.nota ? `<p class="sd-nota"><em>${teste.nota}</em></p>` : "") +
    `</div>`;

  const dados = {
    content: `<div class="title">${teste.nome}${teste.classe ? ` — ${teste.classe}` : ""}</div>${corpo}`,
    speaker: ChatMessage.getSpeaker({ actor: ator ?? undefined }),
    rolls: [roll],
    sound: CONFIG.sounds.dice,
  };
  // Esgueirar-se e ocultar-se são rolagem do MESTRE por regra: o gatuno acha
  // que passou até algo provar o contrário. Mostrar o número ao jogador
  // apagaria a regra, então esses dois vão sussurrados.
  if (!publico) dados.whisper = ChatMessage.getWhisperRecipients("GM");

  await ChatMessage.create(dados);
  return { ...p, roll, passou };
}

// ── Diálogo ─────────────────────────────────────────────────────────────────
//
// DialogV2 com queda para o Dialog antigo: o módulo declara compatibilidade
// 13–14, e sobreviver a um mundo mais velho não custa nada.
async function pergunta({ titulo, conteudo, rotuloOk, largura = null }) {
  // O global FormDataExtended sai na v15. O caminho novo existe desde a v13.
  const FDE = foundry.applications?.ux?.FormDataExtended ?? globalThis.FormDataExtended;
  const colhe = (form) => (form ? new FDE(form).object : null);
  const V2 = foundry.applications?.api?.DialogV2;
  if (V2) {
    return V2.wait({ classes: ["sd-dialogo"],
      window: { title: titulo },
      ...(largura ? { position: { width: largura } } : {}),
      content: conteudo,
      buttons: [
        { action: "ok", label: rotuloOk, default: true, callback: (_e, botao) => colhe(botao.form) },
        { action: "nao", label: txt("spacedragon.botao.cancelar"), callback: () => null },
      ],
      rejectClose: false,
    });
  }
  return new Promise((ok) => {
    new Dialog({
      title: titulo,
      content: conteudo,
      buttons: {
        ok: { label: rotuloOk, callback: (html) => ok(colhe((html[0] ?? html).querySelector("form"))) },
        nao: { label: txt("spacedragon.botao.cancelar"), callback: () => ok(null) },
      },
      default: "ok",
      close: () => ok(null),
    }).render(true);
  });
}

function atorDe(alvo) {
  const a = alvo ?? canvas?.tokens?.controlled?.[0]?.actor ?? game.user?.character ?? null;
  if (a && !a.isOwner) {
    ui.notifications.warn(txt("spacedragon.aviso.semPermissao", { nome: a.name }));
    return null;
  }
  return a;
}

/** Quais atributos este teste precisa que estejam preenchidos. */
function atributosDe(teste) {
  const s = new Set();
  for (const f of [teste.base, teste.ajuste]) if (f?.atributo) s.add(f.atributo);
  return [...s];
}

/**
 * Abre o diálogo do teste. Sem `chave`, o menu começa pela classe da ficha.
 * É isto que a macro do compêndio chama.
 */
export async function abrirTeste(chave = null, alvo = null, { secreto = false } = {}) {
  const ator = atorDe(alvo);
  const teste = chave ? porChave(chave) : null;
  if (chave && !teste) {
    ui.notifications.error(txt("spacedragon.aviso.testeDesconhecido", { chave }));
    return null;
  }

  const classe = classeDe(ator);
  const nivel = nivelDe(ator) ?? 1;

  const opcoes = TESTES.map((t) => {
    const sel = teste ? t.chave === teste.chave : classe && t.classe === classe;
    return `<option value="${t.chave}"${sel ? " selected" : ""}>` +
           `${t.classe ? `${t.classe} — ` : ""}${t.nome}</option>`;
  }).join("");

  // Todos os atributos que algum teste usa entram no formulário. Mostrar e
  // esconder conforme a escolha exigiria um listener dentro do diálogo;
  // deixá-los à vista custa três campos e ganha que o jogador veja o que está
  // em jogo antes de escolher.
  const usados = [...new Set(TESTES.flatMap(atributosDe))];
  const nova = interfaceNovaLigada();
  const campos = usados.map((a) => {
    const v = atributoDe(ator, a) ?? "";
    const campo = CAMPO_NA_FICHA[a];
    // A nota do campo é para quem conhece a ficha por dentro; a interface
    // nova tira, porque a ficha já mostra CIE, INT e COM.
    const dica = campo === a || nova ? "" : ` <em>(campo ${campo} da ficha)</em>`;
    return `<div class="form-group"><label>${NOME_ATRIBUTO[a]}${dica}</label>` +
           `<input type="number" name="attr_${a}" value="${v}" min="1" max="29"></div>`;
  }).join("");

  // A tabela da especialização entra sozinha (ver chassi.js). Sem ela, o
  // bônus de uma especialização que o módulo não conhece vai na situação.
  const prog = progressaoDe(ator);
  const espec = prog
    ? `<p class="sd-explica">Usa a tabela de <strong>${prog.fonte ?? "especialização"}</strong> a partir do 5º nível.</p>`
    : `<p class="sd-explica">Bônus de especialização que não esteja no item de classe entra como modificador de situação.</p>`;

  const quem = ator
    ? `Lido da ficha de <strong>${ator.name}</strong>`
    : "Nenhum token selecionado";

  // O texto vale para qualquer teste do menu, já que o diálogo não reage à troca.
  const deFaixa = TESTES.filter((t) => t.dado === "1d6").map((t) => t.nome);
  const regraFaixa = deFaixa.length
    ? ` ${deFaixa.join(", ")} rola <strong>1d6</strong> e passa se cair dentro da faixa do nível.`
    : "";

  const conteudo = `
<form class="sd-dialogo">
  <p class="sd-explica">Rola <strong>1d100</strong> e passa com <strong>menor ou igual</strong> ao alvo.${regraFaixa}
  ${quem} — corrija o que estiver errado antes de rolar.</p>
  <div class="form-group"><label>Teste</label><select name="chave">${opcoes}</select></div>
  <div class="form-group"><label>Nível</label><input type="number" name="nivel" value="${nivel}" min="1" max="20"></div>
  ${campos}
  <div class="form-group"><label>Modificador de situação</label><input type="number" name="situacional" value="0"></div>
${espec}
</form>`;

  const r = await pergunta({
    titulo: secreto ? "Teste secreto — Space Dragon" : "Teste de porcentagem — Space Dragon",
    conteudo,
    rotuloOk: "Rolar",
    largura: nova ? 520 : null,
  });
  if (!r) return null;

  const valores = {};
  for (const a of usados) valores[a] = Number(r[`attr_${a}`]) || 0;

  const escolhido = porChave(String(r.chave));
  for (const a of atributosDe(escolhido)) {
    if (!valores[a]) {
      ui.notifications.warn(txt("spacedragon.aviso.faltaAtributo", { teste: escolhido.nome, atributo: NOME_ATRIBUTO[a], campo: CAMPO_NA_FICHA[a] }));
      return null;
    }
  }

  return rolar(
    escolhido.chave,
    { nivel: Number(r.nivel) || 1, valores, situacional: Number(r.situacional) || 0, progressao: progressaoDe(ator) },
    { ator, publico: !secreto && !escolhido.segredo }
  );
}

export const api = { abrirTeste, rolar, preparar, TESTES };
