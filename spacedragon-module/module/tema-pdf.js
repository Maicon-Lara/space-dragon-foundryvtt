/**
 * Tema "ficha impressa" (em teste, 1.57; fichas de ator e escuro na 1.58; fichas de item na 1.59): a ficha com a cara da
 * ficha impressa do Space Dragon 2ª ed. O visual todo está em
 * styles/tema-pdf.css, sob `body.sd-tema-pdf`; aqui só se registra a opção e
 * se põe ou tira a classe do <body>.
 *
 * Opção do navegador (scope client), desligada por padrão: quem não liga não
 * vê diferença nenhuma, e desligar volta à ficha de sempre na hora, sem F5.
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
    scope: "client",
    config: true,
    type: Boolean,
    default: false,
    onChange: (valor) => { aplicarTemaPdf(valor === true); aoMudar(valor === true); },
  });
}
