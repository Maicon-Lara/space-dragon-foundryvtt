/**
 * As opções de mundo que o código lê, num lugar que não depende de ficha.
 *
 * ── POR QUE ESTE ARQUIVO NASCEU ─────────────────────────────────────────────
 *
 * `camadaLigada` morava em nave-ficha.js, que foi apagado junto com o Combate
 * Tático. Ela não tinha nada a ver com aquela ficha — lia uma opção de mundo —
 * e teria ido embora de carona.
 *
 * `regraDeNave`, que morava ao lado, NÃO veio: ela escolhia entre o modo
 * Tático e o modo Livro, e sem o Tático não há escolha a fazer. Trazer uma
 * função que só pode devolver um valor seria manter a pergunta depois de a
 * resposta virar única.
 */

const ID = "spacedragon";

/**
 * Se a mesa ligou uma das camadas opcionais da tripulação.
 *
 * Fora do Foundry — nos testes — não há settings, e todas contam como
 * DESLIGADAS. Isso deixa o teste exercitar o código sem simular as opções, e
 * faz o padrão ser o conservador: uma camada que a mesa não ligou não aparece.
 */
export function camadaLigada(qual) {
  try {
    return globalThis.game?.settings?.get?.(ID, qual) === true;
  } catch {
    return false;
  }
}

/** As três camadas opcionais do §7, com o nome da opção de mundo de cada uma. */
export const CAMADAS = [
  { chave: "camadaEnergia", rotulo: "Energia do reator" },
  { chave: "camadaAvarias", rotulo: "Controle de avarias" },
  { chave: "camadaFuga", rotulo: "Fuga como relógio" },
];

/* ── O QUE É DO LIVRO E O QUE É ACRÉSCIMO, NO COMBATE DE NAVES ──────────────
 *
 * O Cap. 10 do livro base dá a T10-6, o disparo (1d20 + BA da nave + BA de quem
 * opera), ativar equipamento, a manobra evasiva, a T10-5 e a penalidade por
 * avaria. Isso vale sempre.
 *
 * Duas coisas que a ficha faz NÃO são do livro, e por isso viram opção:
 *
 *   naveCombateCompilado  os cinco postos com as quinze ações, a câmara
 *                         danificada que cala a nave e as três camadas — tudo
 *                         das Regras Compiladas (SW-SUP-Naves);
 *   naveModular           a regra da casa: a nave sai de fábrica com Ponte,
 *                         Sala de Máquinas e casco, e o resto se compra pela
 *                         T10-2, com limite por tamanho.
 *
 * As duas nascem LIGADAS: é como a mesa joga hoje, e uma atualização não pode
 * mudar a regra de quem não pediu. Quem quer só o livro desliga.
 *
 * Fora do Foundry (nos testes) contam como ligadas, pelo mesmo motivo: os
 * testes que já existiam descrevem a ficha com as regras ligadas.
 */
export function regraDeNave(qual) {
  try {
    const v = globalThis.game?.settings?.get?.(ID, qual);
    return v === undefined ? true : v === true;
  } catch {
    return true;
  }
}

export const combateCompilado = () => regraDeNave("naveCombateCompilado");
export const naveModular = () => regraDeNave("naveModular");

/* ── AS REGRAS DA CASA DO DANO (1.31) ────────────────────────────────────────
 *
 * Ligadas por padrão, como o combate das Compiladas: são a resposta ao "as
 * armas dão pouco dano para o PV das naves" do teste da mesa. Quem quiser o
 * livro puro desliga — o multiplicador em ×1 já é o livro.
 */
export const danoPorMargem = () => regraDeNave("naveDanoPorMargem");
export const escudoComoReserva = () => regraDeNave("naveEscudoReserva");

/* ── O COMBATE CINEMATOGRÁFICO (1.33) ────────────────────────────────────────
 *
 * Regra da casa (nave-cinematico.js). Ao contrário das de cima, nasce
 * DESLIGADA: ela troca a escala inteira do combate (Escudo e Casco no lugar do
 * PV de dados), e uma atualização não pode fazer isso com a nave de quem não
 * pediu. Fora do Foundry também conta como desligada, para os testes que já
 * existiam continuarem descrevendo a ficha de sempre.
 */
export const combateConves = () => camadaLigada("naveConves");
// O Convés roda no motor do Cinematográfico: ligar qualquer um dos dois põe a
// ficha nesse modo, e `combateConves` escolhe a regra.
export const combateCinematico = () => camadaLigada("naveCinematico") || combateConves();

/* As integrações da 1.37: só acrescentam botões e avisos, e por isso nascem
 * ligadas, com opção para desligar. */
export const aplicarDanoNoAlvoLigado = () => regraDeNave("aplicarDanoNoAlvo");
export const meuPostoLigado = () => regraDeNave("naveMeuPosto");
export const golpesComoEfeitosLigado = () => regraDeNave("naveGolpesComoEfeitos");
export const automacaoDeItensLigada = () => regraDeNave("automacaoDeItens");
export const automacaoDeArmasLigada = () => regraDeNave("automacaoDeArmas");
export const alcanceAutomaticoLigado = () => regraDeNave("alcanceAutomatico");
export const botaoPVLigado = () => regraDeNave("botaoPV");

/**
 * A interface nova (interface-nova.js). Testada atrás de uma opção do navegador
 * da 1.52 à 1.55 e aprovada pelo Mestre: desde a 1.56 vale para todos e a
 * opção saiu. Fica como ponto único, caso uma opção volte a ser preciso.
 */
export function interfaceNovaLigada() {
  return true;
}

export function multiplicadorDeDano() {
  try {
    const v = Number(globalThis.game?.settings?.get?.(ID, "naveMultiplicadorDano"));
    return [1, 2, 3].includes(v) ? v : 1;
  } catch {
    return 1;
  }
}

/**
 * As opções de nave. `aoMudar` redesenha as Fichas de Nave abertas: quem
 * troca a opção quer ver o efeito sem fechar a ficha.
 *
 * As camadas existiam no código e eram lidas por `camadaLigada`, mas nunca
 * tinham sido registradas: nenhuma mesa conseguia ligá-las.
 */
export function registrarOpcoesDeNave(aoMudar = () => {}) {
  // Uma chamada por opção, com o nome por extenso: o teste de idioma acha as
  // chaves lendo `name: "..."` no código, e um nome montado ficaria invisível.
  const reg = (chave, padrao, textos) =>
    globalThis.game.settings.register(ID, chave, {
      ...textos,
      scope: "world",
      config: textos.config ?? true,
      type: Boolean,
      default: padrao,
      onChange: () => aoMudar(),
    });
  reg("naveCombateCompilado", true, {
    name: "spacedragon.opcao.naveCombateCompilado.nome",
    hint: "spacedragon.opcao.naveCombateCompilado.dica",
  });
  reg("naveModular", true, {
    name: "spacedragon.opcao.naveModular.nome",
    hint: "spacedragon.opcao.naveModular.dica",
  });
  reg("naveDanoPorMargem", true, {
    name: "spacedragon.opcao.naveDanoPorMargem.nome",
    hint: "spacedragon.opcao.naveDanoPorMargem.dica",
  });
  reg("naveEscudoReserva", true, {
    name: "spacedragon.opcao.naveEscudoReserva.nome",
    hint: "spacedragon.opcao.naveEscudoReserva.dica",
  });
  globalThis.game.settings.register(ID, "naveMultiplicadorDano", {
    name: "spacedragon.opcao.naveMultiplicadorDano.nome",
    hint: "spacedragon.opcao.naveMultiplicadorDano.dica",
    scope: "world",
    config: true,
    type: Number,
    choices: { 1: "×1", 2: "×2", 3: "×3" },
    default: 1,
    onChange: () => aoMudar(),
  });
  // Fora do menu desde a 1.61 (a mesa não usa): fica desligada, e voltar é
  // tirar o `config: false`.
  reg("naveCinematico", false, {
    name: "spacedragon.opcao.naveCinematico.nome",
    hint: "spacedragon.opcao.naveCinematico.dica",
    config: false,
  });
  reg("naveConves", false, {
    name: "spacedragon.opcao.naveConves.nome",
    hint: "spacedragon.opcao.naveConves.dica",
  });
  reg("aplicarDanoNoAlvo", true, {
    name: "spacedragon.opcao.aplicarDanoNoAlvo.nome",
    hint: "spacedragon.opcao.aplicarDanoNoAlvo.dica",
  });
  reg("alcanceAutomatico", true, {
    name: "spacedragon.opcao.alcanceAutomatico.nome",
    hint: "spacedragon.opcao.alcanceAutomatico.dica",
  });
  reg("botaoPV", true, {
    name: "spacedragon.opcao.botaoPV.nome",
    hint: "spacedragon.opcao.botaoPV.dica",
  });
  reg("automacaoDeItens", true, {
    name: "spacedragon.opcao.automacaoDeItens.nome",
    hint: "spacedragon.opcao.automacaoDeItens.dica",
  });
  reg("revisarAtaques", false, {
    name: "spacedragon.opcao.revisarAtaques.nome",
    hint: "spacedragon.opcao.revisarAtaques.dica",
  });
  // Fora do menu desde a 1.61: quem ataca é o QDV, e esta automação ligada
  // duplicaria o ataque. Por isso o padrão também passa a desligado (num
  // mundo novo viria ligada, sem como desligar). Voltar é tirar o
  // `config: false` e devolver o padrão.
  reg("automacaoDeArmas", false, {
    name: "spacedragon.opcao.automacaoDeArmas.nome",
    hint: "spacedragon.opcao.automacaoDeArmas.dica",
    config: false,
  });
  reg("naveMeuPosto", true, {
    name: "spacedragon.opcao.naveMeuPosto.nome",
    hint: "spacedragon.opcao.naveMeuPosto.dica",
  });
  reg("naveGolpesComoEfeitos", true, {
    name: "spacedragon.opcao.naveGolpesComoEfeitos.nome",
    hint: "spacedragon.opcao.naveGolpesComoEfeitos.dica",
  });
  reg("camadaEnergia", false, {
    name: "spacedragon.opcao.camadaEnergia.nome",
    hint: "spacedragon.opcao.camadaEnergia.dica",
  });
  reg("camadaAvarias", false, {
    name: "spacedragon.opcao.camadaAvarias.nome",
    hint: "spacedragon.opcao.camadaAvarias.dica",
  });
  reg("camadaFuga", false, {
    name: "spacedragon.opcao.camadaFuga.nome",
    hint: "spacedragon.opcao.camadaFuga.dica",
  });
}
