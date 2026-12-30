/**
 * Dano das armas de disparo na aba Ataques da ficha.
 *
 * ── O QUE O OD2 FAZ ─────────────────────────────────────────────────────────
 *
 * No Old Dragon 2 o arco não tem dano: quem tem é a flecha. Por isso o modelo
 * da linha de ataque (`attack-card.hbs`) só escreve o dano de arma corpo a
 * corpo, de arremesso e de munição; a arma "à distância" fica com o botão de
 * dano só com o ícone. E a janela de rolar dano chega com "Corpo a corpo"
 * marcado para ela (`DamageRoll.itemAttackType` cai no `default`), o que soma
 * o modificador de Força.
 *
 * No Space Dragon a pistola tem dano próprio (Pistola Laser, 1d6), e o livro
 * diz que só o corpo a corpo soma Força ao dano (cap. 7). Então:
 *
 *  1. a linha passa a mostrar o dano da arma de disparo, com o bônus da arma e
 *     o da raça, como o OD2 mostra o da munição;
 *  2. a janela de dano aberta por essa linha chega com "À distância" marcado.
 *     O jogador ainda pode trocar (coronhada, por exemplo).
 *
 * Nada é gravado: é só a tela e o valor inicial da janela.
 */

const CLASSE = "sd-dano-disparo";
const PRAZO_MS = 4000;

let pendente = 0;

/** "1d6", "1d6+1", "1d8-1"… ou null se a arma não é de disparo com dano. */
export function textoDoDano(arma, ator) {
  const s = arma?.system ?? {};
  if (arma?.type !== "weapon" || s.type !== "ranged") return null;
  const dado = String(s.damage ?? "").trim();
  if (!dado) return null;
  let raca = 0;
  try { raca = Number(ator?.system?.raceBonusDamage?.(arma)) || 0; } catch { raca = 0; }
  const extra = (Number(s.bonus_damage) || 0) + raca;
  return extra ? `${dado}${extra < 0 ? extra : `+${extra}`}` : dado;
}

export function desenharDano(app, el) {
  const ator = app?.actor;
  const raiz = el?.querySelector ? el : el?.[0];
  for (const linha of raiz?.querySelectorAll?.("li.item.attack[data-item-id]") ?? []) {
    const arma = ator?.items?.get?.(linha.dataset.itemId);
    const texto = textoDoDano(arma, ator);
    const botao = linha.querySelector(".weapon-damage .damage-roll");
    if (!texto || !botao || botao.classList.contains(CLASSE)) continue;
    botao.classList.add(CLASSE);
    // O OD2 já pôs o ícone do dado; o texto vai depois dele, como nas outras.
    if (!botao.textContent.trim()) botao.append(` ${texto}`);
    botao.addEventListener("click", () => { pendente = Date.now(); }, { capture: true });
  }
}

/** A janela de dano que acabou de abrir veio de uma arma de disparo? Marca "À distância". */
export function ajustarJanela(app, el) {
  if (!pendente || Date.now() - pendente > PRAZO_MS) return false;
  const raiz = el?.querySelector ? el : el?.[0] ?? app?.element?.[0] ?? app?.element;
  const modo = raiz?.querySelector?.("select#attack-mode");
  if (!modo || ![...modo.options].some((o) => o.value === "ranged")) return false;
  pendente = 0;
  // Depois do render do próprio OD2, que também escolhe um valor ao abrir.
  setTimeout(() => {
    modo.value = "ranged";
    modo.dispatchEvent(new Event("change", { bubbles: true }));
  }, 0);
  return true;
}

export function ligarDanoDisparo(ligarNaFicha) {
  const H = globalThis.Hooks;
  ligarNaFicha(desenharDano);
  H?.on?.("renderOD2RetainerSheet", desenharDano);
  H?.on?.("renderDialog", ajustarJanela);
  H?.on?.("renderDialogV2", ajustarJanela);
  return true;
}
