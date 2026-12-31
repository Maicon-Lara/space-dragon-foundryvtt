/**
 * Rolagem de atributos da criação de personagem (cap. 1).
 *
 * O livro do Space Dragon: "role 3d6 seis vezes e distribua os resultados entre
 * Força, Destreza, Constituição, Intelecto, Ciência e Comunicação, como
 * preferir. Depois aplique os modificadores da espécie." É o estilo
 * Aventureiro, e é o que vem marcado.
 *
 * Os outros dois estilos são os do Old Dragon 2 (Livro I), para a mesa que
 * quiser: Clássico (3d6 NA ORDEM) e Heroico (4d6 descartando o menor). A regra
 * da casa de rerrolar conjunto fraco também é opção, desligada: o livro não
 * manda rerrolar nada.
 *
 * ── O QUE A MACRO FAZ ───────────────────────────────────────────────────────
 *
 * 1. Janela: estilo, regra da casa, gravar ou não na ficha.
 * 2. Rola tudo num cartão só, com os Rolls de verdade (o Dice So Nice anima, e
 *    fica no log). Com a regra da casa, os conjuntos recusados vão junto: a
 *    mesa vê que houve rerrolagem.
 * 3. Gravar: no Clássico a ordem é a regra; nos outros, a janela de distribuir
 *    (cada resultado em um atributo só). Grava e manda ao chat como ficou.
 *
 * Os campos são os do OD2, na colocação deste módulo, que o Star Wars SD também
 * usa: Ciência em `inteligencia`, Intelecto em `sabedoria`, Comunicação em
 * `carisma`.
 *
 * ── O MODIFICADOR DA ESPÉCIE (1.77) ─────────────────────────────────────────
 *
 * "Depois aplique os modificadores da espécie": a macro aplica, lendo as
 * habilidades da espécie que estão na ficha.
 *
 *   · Fixos: o texto da habilidade diz "+2 em Força", "−2 em Comunicação"
 *     (o Androide do livro, e as espécies do Star Wars SD, que usam a mesma
 *     escrita). Entram sozinhos. "por uma hora" é efeito passageiro e fica fora.
 *   · À escolha: o Humano ("+2 em um atributo à escolha do jogador e −2 em
 *     outro"). A janela de distribuir pergunta onde.
 *   · Mutante: as mutações já entram sozinhas no atributo efetivo
 *     (mutacoes.js), sem mexer no campo. Somar aqui seria contar duas vezes.
 *
 * O que foi aplicado vai ao cartão do chat, atributo por atributo.
 */
import { t as txt } from "./i18n.js";
import { FAIXAS } from "./dados.js";
import { ladoDa } from "./mutacoes.js";

/** Na ordem do livro do Space Dragon (cap. 1). */
export const ATRIBUTOS = [
  { campo: "forca", sigla: "FOR", nome: "Força" },
  { campo: "destreza", sigla: "DES", nome: "Destreza" },
  { campo: "constituicao", sigla: "CON", nome: "Constituição" },
  { campo: "sabedoria", sigla: "INT", nome: "Intelecto" },
  { campo: "inteligencia", sigla: "CIE", nome: "Ciência" },
  { campo: "carisma", sigla: "COM", nome: "Comunicação" },
];

export const ESTILOS = {
  aventureiro: { nome: "Aventureiro", formula: "3d6", ordenado: false, resumo: "3d6 seis vezes, distribuídos como quiser. É o do livro do Space Dragon." },
  classico: { nome: "Clássico", formula: "3d6", ordenado: true, resumo: "3d6 seis vezes, na ordem: FOR, DES, CON, INT, CIE, COM." },
  heroico: { nome: "Heroico", formula: "4d6dl1", ordenado: false, resumo: "4d6 descartando o menor, distribuídos como quiser. Personagens acima da média." },
};

/** Regra da casa (desligada por padrão): rerrola o conjunto se a soma dos modificadores ficar abaixo disto. */
export const REGRA_DA_CASA = { somaMinima: 1, maxTentativas: 20 };

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sinal = (m) => (m > 0 ? `+${m}` : m === 0 ? "0" : `${m}`);

/** Modificador da escala do Space Dragon (1 a 29, faixa neutra 10–11). Satura nas pontas. */
export function modificador(valor) {
  const v = Number(valor) || 0;
  const neutra = FAIXAS.findIndex(([min, max]) => 10 >= min && 10 <= max);
  if (v <= FAIXAS[0][1]) return -neutra;
  if (v >= FAIXAS.at(-1)[0]) return FAIXAS.length - 1 - neutra;
  return FAIXAS.findIndex(([min, max]) => v >= min && v <= max) - neutra;
}

export const somaDosModificadores = (valores) => valores.reduce((s, v) => s + modificador(v), 0);
export const passaNaRegraDaCasa = (valores) => somaDosModificadores(valores) >= REGRA_DA_CASA.somaMinima;

/** Cada resultado (índice 0–5) usado uma vez só? `escolha` é a lista de índices na ordem de ATRIBUTOS. */
export function distribuicaoValida(escolha, n = ATRIBUTOS.length) {
  if (!Array.isArray(escolha) || escolha.length !== ATRIBUTOS.length) return false;
  const idx = escolha.map(Number);
  if (idx.some((i) => !Number.isInteger(i) || i < 0 || i >= n)) return false;
  return new Set(idx).size === idx.length;
}

const PELO_NOME = Object.fromEntries(ATRIBUTOS.map((a) => [a.nome.toLowerCase(), a.campo]));
const texto = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");

/**
 * Os ajustes da espécie que está na ficha:
 * { fixos: { forca: 2, carisma: -2 }, origem: { forca: ["Resistência Física"] },
 *   livre: { mais: 2, menos: 2, nome } | null, mutante: bool }.
 */
export function ajustesDaEspecie(ator) {
  const r = { fixos: {}, origem: {}, livre: null, mutante: false };
  const itens = Array.from(ator?.items ?? []).filter((i) => i.type === "race_ability");
  for (const item of itens) {
    if (ladoDa(item)) { r.mutante = true; continue; }
    const t = texto(item.system?.description);
    // "+2 em um atributo à escolha do jogador e −2 em outro" (livro) ou
    // "+2 em um atributo e −2 em outro, à sua escolha" (Star Wars SD).
    const livre = /não recebe|nem o /i.test(t) ? null : t.match(/\+\s?(\d+) em um atributo[^.]*?[−-]\s?(\d+) em outro/i);
    if (livre) { r.livre = { mais: Number(livre[1]), menos: Number(livre[2]), nome: item.name }; continue; }
    for (const m of t.matchAll(/([+−-])\s?(\d+) em (Força|Destreza|Constituição|Intelecto|Ciência|Comunicação)(?! por )/gi)) {
      const campo = PELO_NOME[m[3].toLowerCase()];
      const n = (m[1] === "+" ? 1 : -1) * Number(m[2]);
      // O mesmo ajuste dito em duas habilidades é UM ajuste: no Droide do
      // Star Wars SD, o Cérebro Positrônico lembra o "−2 em Comunicação" que o
      // Chassi Reforçado dá. O primeiro que aparece fica como origem.
      if ((r.vistos ??= new Set()).has(`${campo}${n}`)) continue;
      r.vistos.add(`${campo}${n}`);
      r.fixos[campo] = (r.fixos[campo] ?? 0) + n;
      (r.origem[campo] ??= []).push(`${n > 0 ? "+" : "−"}${Math.abs(n)} ${item.name}`);
    }
  }
  delete r.vistos;
  return r;
}

/** Quanto a espécie soma em cada campo, com a escolha do Humano ({ mais, menos } = campos). */
export function ajusteFinal(ajustes, escolhaLivre = null) {
  const soma = { ...(ajustes?.fixos ?? {}) };
  const notas = Object.fromEntries(Object.entries(ajustes?.origem ?? {}).map(([c, l]) => [c, [...l]]));
  const L = ajustes?.livre;
  if (L && escolhaLivre?.mais) { soma[escolhaLivre.mais] = (soma[escolhaLivre.mais] ?? 0) + L.mais; (notas[escolhaLivre.mais] ??= []).push(`+${L.mais} ${L.nome}`); }
  if (L && escolhaLivre?.menos) { soma[escolhaLivre.menos] = (soma[escolhaLivre.menos] ?? 0) - L.menos; (notas[escolhaLivre.menos] ??= []).push(`−${L.menos} ${L.nome}`); }
  return { soma, notas };
}

/** A escolha do Humano é válida? Os dois em atributos diferentes, ou nenhum. */
export const livreValido = (e) => !e || !e.mais || !e.menos || e.mais !== e.menos;

/** O update da ficha: { "system.forca": 14, … }, com o ajuste da espécie (mínimo 1). */
export function atualizacao(valores, escolha, soma = {}) {
  return Object.fromEntries(ATRIBUTOS.map((a, k) => [`system.${a.campo}`, Math.max(1, valores[escolha[k]] + (soma[a.campo] ?? 0))]));
}

/** Os dados como saíram, riscando o que o `dl1` descartou. */
export function dadosDe(roll) {
  return (roll.dice?.[0]?.results ?? [])
    .map((d) => (d.discarded || d.active === false ? `<s>${d.result}</s>` : `${d.result}`))
    .join(" ");
}

/** A janela de distribuir (no Clássico, só mostra a ordem e pergunta a escolha do Humano). */
export function formulario(valores, ator, ajustes = null, ordenado = false) {
  const opcoes = (k) => valores.map((v, i) => `<option value="${i}"${i === k ? " selected" : ""}>${v} (${sinal(modificador(v))}) — ${i + 1}º</option>`).join("");
  const fixo = (campo) => ajustes?.fixos?.[campo] ? ` <strong>${sinal(ajustes.fixos[campo])}</strong> <em>da espécie</em>` : "";
  const linhas = ATRIBUTOS.map((a, k) => {
    const atual = ator?.system?.[a.campo];
    return `<div class="form-group"><label>${a.nome} (${a.sigla})${atual != null ? ` <em>— hoje ${esc(atual)}</em>` : ""}</label>` +
      `<select name="a${k}"${ordenado ? " disabled" : ""}>${opcoes(k)}</select>${fixo(a.campo)}</div>`;
  }).join("");
  const L = ajustes?.livre;
  const lista = (nome) => `<select name="${nome}"><option value="">—</option>${ATRIBUTOS.map((a) => `<option value="${a.campo}">${a.nome}</option>`).join("")}</select>`;
  const livre = L ? `<hr><p class="sd-explica"><strong>${esc(L.nome)}:</strong> +${L.mais} em um atributo e −${L.menos} em outro, à escolha.</p>` +
    `<div class="form-group"><label>+${L.mais} em</label>${lista("mais")}</div>` +
    `<div class="form-group"><label>−${L.menos} em</label>${lista("menos")}</div>` : "";
  const especie = ajustes?.mutante
    ? " As mutações do Mutante entram sozinhas na ficha, à parte."
    : Object.keys(ajustes?.fixos ?? {}).length || L ? " O ajuste da espécie entra junto." : "";
  const topo = ordenado
    ? `Saíram <strong>${valores.join(", ")}</strong>, na ordem do Clássico.${especie}`
    : `Saíram <strong>${valores.join(", ")}</strong>. Cada valor entra em <strong>um</strong>
  atributo; começa na ordem em que saíram.${especie}`;
  return `<form class="sd-dialogo">
  <p class="sd-explica">${topo}</p>
  ${linhas}${livre}
</form>`;
}

function atorPadrao() {
  return globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? globalThis.game?.user?.character ?? null;
}

async function perguntarEstilo(ator, podeGravar) {
  const estilos = Object.entries(ESTILOS).map(([k, e], i) => `
    <label class="sd-opcao"><input type="radio" name="estilo" value="${k}"${i === 0 ? " checked" : ""}>
    <span><strong>${e.nome}</strong> — ${e.resumo}</span></label>`).join("");
  return foundry.applications.api.DialogV2.wait({
    classes: ["sd-dialogo"],
    window: { title: txt("spacedragon.janela.rolarAtributos") },
    content: `<form class="sd-dialogo">
  <p class="sd-explica">O grupo todo deve usar o <strong>mesmo estilo</strong>.</p>
  ${estilos}
  <hr>
  <label class="sd-opcao"><input type="checkbox" name="casa">
  <span>Regra da casa: rerrolar o conjunto se a soma dos modificadores ficar abaixo de ${sinal(REGRA_DA_CASA.somaMinima)}
  <em>(não está no livro)</em></span></label>
  <label class="sd-opcao"><input type="checkbox" name="gravar"${podeGravar ? " checked" : " disabled"}>
  <span>${podeGravar ? `Gravar na ficha de <strong>${esc(ator.name)}</strong>` : "Gravar na ficha <em>(selecione o token do personagem)</em>"}</span></label>
</form>`,
    buttons: [
      {
        action: "rolar", label: txt("spacedragon.botao.rolar"), default: true,
        callback: (_e, b) => ({
          estilo: b.form.querySelector("input[name=estilo]:checked")?.value ?? "aventureiro",
          casa: !!b.form.elements.casa?.checked,
          gravar: !!b.form.elements.gravar?.checked,
        }),
      },
      { action: "nao", label: txt("spacedragon.botao.cancelar"), callback: () => null },
    ],
    rejectClose: false,
  });
}

async function distribuir(valores, ator, ajustes, ordenado) {
  const V2 = foundry.applications.api.DialogV2;
  return V2.wait({
    classes: ["sd-dialogo"],
    window: { title: txt("spacedragon.janela.atributos", { nome: ator.name }) },
    content: formulario(valores, ator, ajustes, ordenado),
    buttons: [
      {
        action: "ok", label: txt("spacedragon.botao.aplicar"), default: true,
        callback: (_e, b) => ({
          ordem: ATRIBUTOS.map((_a, k) => (ordenado ? k : Number(b.form.elements[`a${k}`].value))),
          livre: ajustes?.livre ? { mais: b.form.elements.mais?.value || null, menos: b.form.elements.menos?.value || null } : null,
        }),
      },
      { action: "nao", label: txt("spacedragon.botao.cancelar"), callback: () => null },
    ],
    rejectClose: false,
  });
}

/** Rola os seis; com a regra da casa, até passar (com trava). Devolve todos os Rolls, para irem ao chat. */
export async function rolarConjunto(estilo, casa) {
  const todos = [];
  let seis, tentativas = 0;
  do {
    tentativas++;
    seis = [];
    for (let i = 0; i < ATRIBUTOS.length; i++) seis.push(await new Roll(estilo.formula).evaluate());
    todos.push(...seis);
  } while (casa && !passaNaRegraDaCasa(seis.map((r) => r.total)) && tentativas < REGRA_DA_CASA.maxTentativas);
  return { seis, todos, tentativas };
}

/** O miolo do cartão da rolagem (o título e o .sd-teste ficam no ChatMessage.create). */
function corpoDaRolagem(estilo, seis, tentativas) {
  const linhas = seis.map((r, i) => ({ r, i }));
  if (!estilo.ordenado) linhas.sort((a, b) => b.r.total - a.r.total);
  const corpo = linhas.map(({ r, i }) =>
    `<li>${estilo.ordenado ? `<strong>${ATRIBUTOS[i].sigla}</strong> ` : ""}<strong>${r.total}</strong> ` +
    `(${sinal(modificador(r.total))}) <em>${dadosDe(r)}</em></li>`).join("");
  const valores = seis.map((r) => r.total);
  const soma = valores.reduce((s, v) => s + v, 0);
  return `<p class="sd-nota"><em>${estilo.resumo}</em></p>` +
    `<ul class="sd-parcelas">${corpo}</ul>` +
    (tentativas > 1 ? `<p class="sd-nota"><em>Regra da casa: ${tentativas} conjuntos rolados; os anteriores não chegaram ao piso.</em></p>` : "") +
    `<p class="sd-nota">Soma <strong>${soma}</strong> · média <strong>${(soma / 6).toFixed(1)}</strong> · ` +
    `modificadores <strong>${sinal(somaDosModificadores(valores))}</strong></p>`;
}

/**
 * A macro. `opcoes` pula a primeira janela ({ estilo, casa, gravar }), para
 * quem quiser uma macro fixa: game.spacedragon.atributos({ estilo: "heroico" }).
 */
export async function rolarAtributos(opcoes = null, ator = null) {
  ator = ator ?? atorPadrao();
  const podeGravar = !!ator?.isOwner && (ator.type ?? "character") === "character";
  const escolha = opcoes ?? (await perguntarEstilo(ator, podeGravar));
  if (!escolha) return null;
  const estilo = ESTILOS[escolha.estilo] ?? ESTILOS.aventureiro;

  const { seis, todos, tentativas } = await rolarConjunto(estilo, !!escolha.casa);
  const valores = seis.map((r) => r.total);
  await ChatMessage.create({
    content: `<div class="title">Atributos — ${estilo.nome}</div><div class="sd-teste">${corpoDaRolagem(estilo, seis, tentativas)}</div>`,
    speaker: ator ? ChatMessage.getSpeaker({ actor: ator }) : ChatMessage.getSpeaker(),
    rolls: todos,
    sound: CONFIG.sounds.dice,
  });

  if (!(escolha.gravar ?? true) || !podeGravar) {
    if (!podeGravar) ui.notifications.info(txt("spacedragon.aviso.atributosSemFicha"));
    return { valores, tentativas, aplicado: false };
  }

  const ajustes = ajustesDaEspecie(ator);
  // O Clássico só abre a janela se houver o que escolher (o +2/−2 do Humano).
  const pergunta = () => (estilo.ordenado && !ajustes.livre
    ? { ordem: ATRIBUTOS.map((_a, k) => k), livre: null }
    : distribuir(valores, ator, ajustes, estilo.ordenado));
  let resp = await pergunta();
  while (resp && (!distribuicaoValida(resp.ordem, valores.length) || !livreValido(resp.livre))) {
    ui.notifications.warn(!livreValido(resp.livre) ? txt("spacedragon.aviso.especieMesmoAtributo") : txt("spacedragon.aviso.atributosRepetidos"));
    resp = await pergunta();
  }
  if (!resp) return { valores, tentativas, aplicado: false };
  const ordem = resp.ordem;
  const { soma, notas } = ajusteFinal(ajustes, resp.livre);
  const upd = atualizacao(valores, ordem, soma);

  // Cópia: o Foundry reescreve o objeto que recebe no update.
  const finais = { ...upd };
  await ator.update({ ...upd });
  const linha = (a, k) => {
    const rolado = valores[ordem[k]];
    const final = finais[`system.${a.campo}`];
    const especie = notas[a.campo]?.length ? ` <em>${rolado} ${notas[a.campo].map(esc).join(" ")}</em>` : "";
    return `<li>${a.nome} (${a.sigla}): <strong>${final}</strong> (${sinal(modificador(final))})${especie}</li>`;
  };
  const rodape = ajustes.mutante
    ? "Gravado na ficha. As mutações do Mutante entram à parte, no atributo efetivo."
    : Object.keys(notas).length ? "Gravado na ficha, com o ajuste da espécie." : "Gravado na ficha.";
  await ChatMessage.create({
    content:
      `<div class="title">Atributos de ${esc(ator.name)}</div>` +
      `<div class="sd-teste"><ul class="sd-parcelas">` +
      ATRIBUTOS.map(linha).join("") +
      `</ul><p class="sd-nota"><em>${rodape}</em></p></div>`,
    speaker: ChatMessage.getSpeaker({ actor: ator }),
  });
  return { valores, tentativas, aplicado: true, escolha: ordem, especie: soma };
}
