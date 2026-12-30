// Teste do cartão compacto do QDV (1.63).
// Uso: node tools/teste-cartao-compacto.mjs
import assert from "node:assert/strict";

import fs from "node:fs";
const { lerCartao, montarCartao, padraoDe, tomDaLinha, limparPoder } = await import("../spacedragon-module/module/cartao-compacto.js");

// O HTML como o QDV 0.10.69 grava (sendAttackResultMessage / sendDamageMessage),
// já com a linha de alcance que o Space Dragon acrescenta.
const ataque = (res, cls, extra = "") => `
    <div class="od2ca-card">
      <div class="od2ca-title">Ataque com <strong>Pistola Blaster &amp; Cia</strong></div>
      <div class="${cls}">${res}</div>
      <dl>
        <dt>Atacante</dt><dd>Talik Secura</dd>
        <dt>Alvo</dt><dd>Stormtrooper</dd>
        <dt>D20</dt><dd>7</dd>
        <dt>Total</dt><dd>9</dd>
        ${extra}
        <dt>Formula</dt><dd>1d20 + 2</dd>
      <dt>Alcance</dt><dd class="sd-alcance">curta (30 m) −2</dd></dl>
      ${cls === "od2ca-hit" ? `<div class="od2ca-critical"><div class="od2ca-title">Acerto Critico</div><dl><dt>Regra</dt><dd>x2</dd><dt>Total</dt><dd>99</dd></dl></div>` : ""}
    </div>`;

const erro = lerCartao(ataque("Erro", "od2ca-miss"));
assert.equal(erro.tipo, "ataque");
assert.equal(erro.secao, "Ataque");
assert.equal(erro.item, "Pistola Blaster &amp; Cia", "o nome continua com o escape do QDV");
assert.equal(erro.alvo, "Stormtrooper");
assert.equal(erro.formula, "1d20 + 2");
assert.equal(erro.total, "9");
assert.deepEqual(erro.resultado, { texto: "Erro", tom: "erro" });
assert.deepEqual(erro.extras, [["D20", "7"], ["Alcance", "curta (30 m) −2"]], "Atacante sai; o resto fica miúdo");

const acerto = lerCartao(ataque("Acerto", "od2ca-hit", "<dt>Tipo de dano</dt><dd>Energia</dd>"));
assert.deepEqual(acerto.resultado, { texto: "Acerto", tom: "acerto" });
assert.equal(acerto.total, "9", "o Total do crítico (outra <dl>) não é confundido");
assert.deepEqual(acerto.extras.map(([r]) => r), ["D20", "Tipo de dano", "Alcance"]);

const semAlvo = lerCartao(`<div class="od2ca-card"><div class="od2ca-title">Ataque com <strong>Faca</strong></div><div class="">Rolagem de ataque</div><dl><dt>Atacante</dt><dd>X</dd><dt>Alvo</dt><dd>Sem alvo (item ou objeto)</dd><dt>D20</dt><dd>12</dd><dt>Total</dt><dd>14</dd><dt>Formula</dt><dd>1d20+2</dd></dl></div>`);
assert.deepEqual(semAlvo.resultado, { texto: "Rolagem de ataque", tom: null });
const htmlSemAlvo = montarCartao(semAlvo);
assert.doesNotMatch(htmlSemAlvo, /sd-cc-res/, "sem alvo não há Acerto/Erro para mostrar");
assert.doesNotMatch(htmlSemAlvo, /<img/, "sem imagem achada, sem <img>");

const dano = lerCartao(`
    <div class="od2ca-card">
      <div class="od2ca-title">Dano com <strong>Rifle Blaster</strong></div>
      <dl>
        <dt>Alvo</dt><dd>Wampa</dd>
        <dt>Dano</dt><dd>14</dd>
        <dt>Formula</dt><dd>3d6+2</dd>
      </dl>
    </div>`);
assert.equal(dano.tipo, "dano");
assert.equal(dano.total, "14", "no dano, o total é a linha Dano");
assert.equal(dano.resultado, null);
assert.deepEqual(dano.extras, []);

assert.equal(lerCartao(`<div class="od2ca-card"><div class="od2ca-title">Dano aplicado</div><dl><dt>Alvo</dt><dd>X</dd></dl></div>`), null, "outros cartões do QDV ficam como estão");
assert.equal(lerCartao("<p>qualquer coisa</p>"), null);

const html = montarCartao(erro, 'icons/a"b.svg');
assert.match(html, /<img src="icons\/a&quot;b\.svg"/, "o caminho da imagem é escapado");
assert.match(html, /<span class="sd-cc-nome">Pistola Blaster &amp; Cia<\/span>/);
assert.match(html, /class="sd-cc-total sd-cc-erro"><span class="sd-cc-valor">9<\/span><span class="sd-cc-res">Erro<\/span>/);
assert.match(html, /<div class="sd-cc-formula">1d20 \+ 2<\/div>/);
assert.match(html, /<div class="sd-cc-secao">Ataque<\/div>/);
assert.doesNotMatch(html, /Atacante|Talik/, "o atacante não se repete (é o autor da mensagem)");

// ── O cartão de automação: acerto e erro pelo texto do próprio idioma ──
const lang = JSON.parse(fs.readFileSync(new URL("../spacedragon-module/lang/pt-BR.json", import.meta.url), "utf8"));
const padroes = { acerto: padraoDe(lang["spacedragon.auto.acertou"]), erro: padraoDe(lang["spacedragon.auto.errou"]) };
assert.equal(tomDaLinha("Capangas humanos e aqualish (1): acertou (20 contra CP 12).", padroes), "acerto", "texto real da mesa");
assert.equal(tomDaLinha("Capangas humanos e aqualish (1): errou (10 contra\n CP 12).", padroes), "erro", "com quebra de linha no meio");
assert.equal(tomDaLinha("Dano: 2d4 (6) = 6", padroes), null);
assert.equal(tomDaLinha("Ataque: 1d20 (15) +5 (BA) = 20", padroes), null);
assert.equal(tomDaLinha("Fulano (acertou o teto): errou (3 contra CP 9).", padroes), "erro", "nome com parênteses não engana");
assert.equal(padraoDe(""), null);
assert.ok(padraoDe("Custo: {n} (x+y)*?").test("Custo: 3 (x+y)*?"), "caracteres especiais do texto são escapados");

// ── O cartão de poder (1.67): tira da descrição só o que o cabeçalho já mostra ──
// DOM mínimo: o bastante para limparPoder (children, tagName, textContent, remove).
const no = (tag, cls, texto = "", filhos = []) => {
  const n = { tagName: tag, className: cls, filhos, pai: null, get children() { return this.filhos; },
    get textContent() { return texto + this.filhos.map((f) => f.textContent).join(" "); },
    remove() { this.pai.filhos = this.pai.filhos.filter((f) => f !== this); },
    querySelector(sel) { const c = sel.slice(1); for (const f of this.filhos) { if (f.className === c) return f; const r = f.querySelector(sel); if (r) return r; } return null; } };
  for (const f of filhos) f.pai = n;
  return n;
};
const poder = (cab, paragrafos) => {
  const desc = no("DIV", "spell-description", "", paragrafos.map((t) => no("P", "", t)));
  return no("LI", "chat-message", "", [no("DIV", "spell", "", [...cab.map((t) => no("DIV", "", t)), desc])]);
};
const restantes = (msg) => msg.querySelector(".spell-description").children.map((p) => p.textContent);
const CAB = ["Truque Mental", "Universal (1º Grandeza)", "Alcance: Visual", "Duração: instantâneo", "JP: JPS"];
let msg = poder(CAB, ["Grandeza: 1ª", "Alcance: Visual · Duração: instantâneo · JP: JPS", "O clássico aceno de mão.", "Alcance: só vale de dia."]);
assert.equal(limparPoder(msg), 2, "tira Grandeza e a linha de Alcance/Duração/JP");
assert.deepEqual(restantes(msg), ["O clássico aceno de mão.", "Alcance: só vale de dia."], "para no primeiro parágrafo de texto");
msg = poder(CAB, ["Alcance: 30 m · Duração: 1 turno", "Texto."]);
assert.equal(limparPoder(msg), 0, "valor diferente do cabeçalho: não tira");
msg = poder(["Cura pela Força", "Divine (1º Circle)", "Range: -"], ["Grandeza: 1ª", "Texto."]);
assert.equal(limparPoder(msg), 0, "mensagem antiga sem Grandeza no cabeçalho: não tira");
assert.equal(limparPoder(no("LI", "chat-message", "Olá")), 0, "mensagem sem cartão de poder");

console.log("teste-cartao-compacto: ok");
