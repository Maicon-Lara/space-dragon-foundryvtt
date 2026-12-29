/**
 * A interface nova, EM TESTE (1.52).
 *
 * ── POR QUE ATRÁS DE UMA OPÇÃO ──────────────────────────────────────────────
 *
 * A mesa joga toda semana e o pedido foi "não quebrar nada". Cada melhoria de
 * tela nasce aqui, desligada, numa opção do CLIENTE: quem liga vê a mudança só
 * no próprio navegador. O Mestre testa, compara com a linha de base
 * (ux-linha-de-base/2026-12-29) e, aprovada, a mudança passa a valer para todos
 * numa versão seguinte.
 *
 * Desligada, este arquivo não toca em nada: nem classe no <body>, nem texto.
 * Todo o CSS dela vive sob `body.sd-ui-nova`.
 *
 * ── O QUE ELA FAZ HOJE ──────────────────────────────────────────────────────
 *
 * 1. Tira os resquícios de fantasia do Old Dragon 2:
 *    - Ficha de poder: "Arcana" vira "Grandeza", e Divina, Necromante e
 *      Ilusionista somem QUANDO VAZIAS (os poderes do módulo só usam a
 *      primeira; um poder com valor nelas continua mostrando).
 *    - Aba Poderes vazia: "Adicione poderes mentais", e não "magias".
 *    - Equipamentos: valor em CR (os Créditos são o campo de ouro do sistema)
 *      e "Veículos & Transportes" no lugar de "Montarias & Transportes".
 * 2. Arruma o cabeçalho: Movimento, XP e PV dividem a linha sem cortar o
 *    "PV | Pontos de Vida", e a classe mostra o nome inteiro (o sistema corta
 *    com "..." no próprio texto; aqui o corte é do CSS, com o nome no balão).
 * 3. (1.53) Janela de teste com largura fixa, sem a nota "(campo inteligencia
 *    da ficha)" nos rótulos: a ficha já mostra CIE, INT e COM (testes.js).
 * 5. (1.53) Ficha de item abre maior na primeira vez (640 × 600 em vez de
 *    530 × 340, onde a descrição não cabia). Se o jogador redimensionar, o
 *    tamanho dele fica: só a abertura muda. * 6. (1.54) Mais resquícios de fantasia:
 *    - Arma de fogo (pistola, rifle, blaster) com o ícone de arco do sistema
 *      mostra o ícone próprio (icons/arma-de-fogo.svg). Só a EXIBIÇÃO muda:
 *      o item guarda o ícone de sempre, então vale para as fichas que já
 *      existem e desligar volta tudo.
 *    - Ficha de arma: Flecha, Virote, Virote pequeno, Haste e Item mágico
 *      somem quando desmarcados.
 *    - Descrição com @UUID[...] vira link: a ficha do sistema não converte o
 *      texto quando é só leitura (compêndio).
 *    - Ficha de Nave: sem a linha "Desarmado" e sem Escalar e Nadar.
 */

import { ehFichaSD } from "./ficha.js";
import { interfaceNovaLigada } from "./opcoes.js";
import { ehFogo } from "./alcance.js";

const ID = "spacedragon";
const CLASSE = "sd-ui-nova";

export { interfaceNovaLigada };

function aplicarNoCorpo() {
  globalThis.document?.body?.classList?.toggle(CLASSE, interfaceNovaLigada());
}

function redesenharAbertas() {
  for (const app of Object.values(globalThis.ui?.windows ?? {})) {
    if (app?.document instanceof Actor || app?.document instanceof Item) app.render(false);
  }
}

export function registrarInterfaceNova() {
  globalThis.game.settings.register(ID, "interfaceNova", {
    name: "spacedragon.opcao.interfaceNova.nome",
    hint: "spacedragon.opcao.interfaceNova.dica",
    scope: "client",
    config: true,
    type: Boolean,
    default: false,
    onChange: () => {
      aplicarNoCorpo();
      redesenharAbertas();
    },
  });
}

/** Troca só os nós de texto de um elemento, sem apagar ícones nem filhos. */
function trocarTexto(el, de, para) {
  if (!el) return;
  for (const no of el.childNodes) {
    if (no.nodeType === 3 && de.test(no.textContent)) no.textContent = no.textContent.replace(de, para);
  }
}

const raizDe = (elemento) => (elemento?.querySelectorAll ? elemento : elemento?.[0]);

/** O nome inteiro da classe e da raça no cabeçalho, com o corte feito pelo CSS. */
function nomesInteiros(raiz, ator) {
  for (const [seletor, tipo] of [[".character-class", "class"], [".character-race", "race"]]) {
    const link = raiz.querySelector(`${seletor} a.item-edit`);
    const item = ator?.items?.find?.((i) => i.type === tipo);
    if (!link || !item?.name) continue;
    link.textContent = item.name;
    link.setAttribute("title", item.name);
    link.classList.add("sd-nome-inteiro");
  }
}

const ICONE_DO_SISTEMA = /olddragon2e\/assets\/icons\/ranged\.svg$/;

/** O ícone de arma de fogo, com a versão do módulo contra o cache do servidor. */
export function iconeDeArmaDeFogo() {
  const v = globalThis.game?.modules?.get?.(ID)?.version;
  return `modules/${ID}/icons/arma-de-fogo.svg${v ? `?v=${v}` : ""}`;
}

/** Troca o arco do sistema pelo ícone de arma de fogo, se a arma for de fogo. */
function trocarIcone(img, arma) {
  if (!img || !ehFogo(arma) || !ICONE_DO_SISTEMA.test(img.getAttribute("src") ?? "")) return;
  img.setAttribute("src", iconeDeArmaDeFogo());
  img.classList.add("sd-icone-fogo");
}

/** A Ficha de Nave: a nave não luta desarmada, nem escala ou nada. */
function ajustarNave(raiz) {
  for (const botao of raiz.querySelectorAll(".unarmed-attack-roll")) botao.closest("li")?.classList.add("sd-oculto");
  for (const nome of ["system.movement_climb", "system.movement_swim"]) {
    raiz.querySelector(`input[name="${nome}"]`)?.closest(".mv-value")?.classList.add("sd-oculto");
  }
}

const ehNaveNaTela = (app, raiz) =>
  [app?.element?.[0], app?.element, raiz].some((e) => e?.classList?.contains?.("spacedragon-nave-pc")) ||
  !!raiz?.closest?.(".spacedragon-nave-pc");

export function ajustarFichaDePersonagem(app, elemento) {
  try {
    if (!interfaceNovaLigada()) return;
    const raiz = raizDe(elemento);
    const ator = app?.actor ?? app?.document;
    if (!raiz?.querySelector || ator?.type !== "character" || !ehFichaSD(app)) return;

    nomesInteiros(raiz, ator);
    if (ehNaveNaTela(app, raiz)) ajustarNave(raiz);
    for (const linha of raiz.querySelectorAll("li.item[data-item-id]")) {
      const arma = ator.items?.get?.(linha.dataset.itemId);
      if (arma?.type === "weapon") trocarIcone(linha.querySelector(".weapon-type img"), arma);
    }

    for (const p of raiz.querySelectorAll(".character-tab-spells p.text-center")) {
      trocarTexto(p, /Adicione magias para que sejam listadas aqui\./, "Adicione poderes mentais para que sejam listados aqui.");
    }
    for (const custo of raiz.querySelectorAll("li.item .item-cost")) trocarTexto(custo, /\bPO\b/, "CR");
    for (const tipo of raiz.querySelectorAll(".type")) trocarTexto(tipo, /^\s*Montarias & Transportes\s*$/, "Veículos & Transportes");
  } catch (e) {
    console.warn(`${ID} | interface nova: ficha de personagem`, e);
  }
}

const TRADICOES_DE_FANTASIA = ["divine", "necromancer", "illusionist"];

export function ajustarFichaDePoder(app, elemento) {
  try {
    if (!interfaceNovaLigada()) return;
    const raiz = raizDe(elemento);
    const item = app?.item ?? app?.document;
    if (!raiz?.querySelector || item?.type !== "spell") return;

    const arcana = raiz.querySelector(".arcane > label");
    if (arcana) arcana.textContent = "Grandeza";
    for (const t of TRADICOES_DE_FANTASIA) {
      const valor = item.system?.[t];
      const vazio = valor === null || valor === undefined || valor === "" || valor === "null" || Number(valor) === 0;
      if (vazio) raiz.querySelector(`.${t}`)?.classList.add("sd-oculto");
    }
  } catch (e) {
    console.warn(`${ID} | interface nova: ficha de poder`, e);
  }
}

/** Caixas do sistema que só fazem sentido em fantasia; somem quando desmarcadas. */
const CAIXAS_DE_FANTASIA = ["arrow", "bolt", "bolt_small", "polearm", "magic_item"];

export function ajustarFichaDeArma(app, elemento) {
  try {
    if (!interfaceNovaLigada()) return;
    const raiz = raizDe(elemento);
    const item = app?.item ?? app?.document;
    if (!raiz?.querySelector || item?.type !== "weapon") return;
    for (const c of CAIXAS_DE_FANTASIA) {
      if (item.system?.[c] === true) continue;
      raiz.querySelector(`input[name="system.${c}"]`)?.closest(".checkbox")?.classList.add("sd-oculto");
    }
    trocarIcone(raiz.querySelector('img[data-edit="img"]'), item);
  } catch (e) {
    console.warn(`${ID} | interface nova: ficha de arma`, e);
  }
}

const TEM_LINK = /@(UUID|Compendium)\[/;

/** Converte @UUID[...]{...} em link na descrição que a ficha mostra sem converter. */
export async function converterLinks(app, elemento) {
  try {
    if (!interfaceNovaLigada()) return;
    const raiz = raizDe(elemento);
    const item = app?.item ?? app?.document;
    const editor = globalThis.foundry?.applications?.ux?.TextEditor?.implementation ?? globalThis.TextEditor;
    if (!raiz?.querySelectorAll || !editor?.enrichHTML) return;
    for (const caixa of raiz.querySelectorAll(".editor-content")) {
      if (!TEM_LINK.test(caixa.innerHTML)) continue;
      caixa.innerHTML = await editor.enrichHTML(caixa.innerHTML, { relativeTo: item, secrets: item?.isOwner ?? false });
    }
  } catch (e) {
    console.warn(`${ID} | interface nova: links da descrição`, e);
  }
}

export const TAMANHO_DO_ITEM = { width: 640, height: 600 };

/** Abre a ficha de item maior, só na primeira vez que ela é desenhada. */
export function ajustarTamanhoDoItem(app) {
  try {
    if (!interfaceNovaLigada() || !app || app._sdTamanhoNovo) return;
    app._sdTamanhoNovo = true;
    const atual = app.position ?? {};
    const largura = Math.max(Number(atual.width) || 0, TAMANHO_DO_ITEM.width);
    const altura = Math.max(Number(atual.height) || 0, TAMANHO_DO_ITEM.height);
    if (largura !== atual.width || altura !== atual.height) app.setPosition?.({ width: largura, height: altura });
  } catch (e) {
    console.warn(`${ID} | interface nova: tamanho da ficha de item`, e);
  }
}

export function ligarInterfaceNova() {
  aplicarNoCorpo();
  // Depois dos rótulos (passo anterior no ready): eles também mexem na aba de Poderes.
  Hooks.on("renderOD2CharacterSheet", ajustarFichaDePersonagem);
  Hooks.on("renderOD2ItemSheet", ajustarFichaDePoder);
  Hooks.on("renderOD2ItemSheet", ajustarTamanhoDoItem);
  Hooks.on("renderOD2ItemSheet", ajustarFichaDeArma);
  Hooks.on("renderOD2ItemSheet", converterLinks);
  console.log(`${ID} | interface nova (teste): ${interfaceNovaLigada() ? "LIGADA neste navegador" : "desligada"}`);
}
