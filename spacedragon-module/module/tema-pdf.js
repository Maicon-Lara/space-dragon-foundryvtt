/**
 * Tema "ficha impressa" (1.57; fichas de ator e escuro na 1.58; itens na 1.59; chat, livro e
 * compêndios na 1.60; janelas dos módulos na 1.68; fora de teste desde a 1.69): a ficha com a cara da
 * ficha impressa do Space Dragon 2ª ed. O visual todo está em
 * styles/tema-pdf.css, sob `body.sd-tema-pdf`; aqui só se registra a opção e
 * se põe ou tira a classe do <body>.
 *
 * Opção do Mestre (scope world) desde a 1.64, desligada por padrão: ligada,
 * vale para todos; desligar volta à ficha de sempre na hora, sem F5 (o
 * onChange roda em todos os clientes).
 */

const ID = "spacedragon";
export const CLASSE_TEMA = "sd-tema-pdf";

export function temaPdfLigado() {
  try {
    return globalThis.game?.settings?.get?.(ID, "temaPdf") === true;
  } catch {
    return false;
  }
}

/** Põe ou tira a classe do <body> conforme a opção. */
export function aplicarTemaPdf(ligado = temaPdfLigado()) {
  const corpo = globalThis.document?.body;
  if (!corpo) return;
  if (ligado) corpo.classList.add(CLASSE_TEMA);
  else corpo.classList.remove(CLASSE_TEMA);
}

export function registrarTemaPdf(aoMudar = () => {}) {
  globalThis.game.settings.register(ID, "temaPdf", {
    name: "spacedragon.opcao.temaPdf.nome",
    hint: "spacedragon.opcao.temaPdf.dica",
    // Do mundo desde a 1.64: o Mestre liga uma vez e vale para todos. Antes era
    // por navegador (client), e cada jogador tinha de ligar a sua.
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    onChange: (valor) => { aplicarTemaPdf(valor === true); aoMudar(valor === true); },
  });
}
