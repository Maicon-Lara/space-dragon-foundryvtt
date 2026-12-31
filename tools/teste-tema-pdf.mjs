// O tema "ficha impressa" (1.57) só pode valer com a opção ligada, só na ficha
// de personagem, e tem de levar junto a fonte e a licença dela.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODULO = path.join(RAIZ, "spacedragon-module");
const css = fs.readFileSync(path.join(MODULO, "styles", "tema-pdf.css"), "utf8");

/** Seletores de cada regra, sem comentários nem @font-face. */
function seletores(texto) {
  const limpo = texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@font-face\s*\{[^}]*\}/g, "");
  return [...limpo.matchAll(/([^{}]+)\{[^}]*\}/g)].flatMap((m) => separar(m[1]));
}

/** Separa uma lista de seletores pelas vírgulas de fora dos parênteses. */
function separar(lista) {
  const partes = [];
  let nivel = 0;
  let atual = "";
  for (const ch of lista) {
    if (ch === "(") nivel += 1;
    if (ch === ")") nivel -= 1;
    if (ch === "," && nivel === 0) { partes.push(atual); atual = ""; } else atual += ch;
  }
  partes.push(atual);
  return partes.map((x) => x.trim()).filter(Boolean);
}

// Desde o pedido da mesa: toda ficha de ator (1.58) e de item (1.59).
const ESCOPO = ".olddragon2e.sheet:is(.character, .retainer, .monster, .item)";

test("tema: toda regra depende de body.sd-tema-pdf e vale só nas fichas de ator e de item", () => {
  const lista = seletores(css);
  assert.ok(lista.length > 20, `poucas regras lidas (${lista.length})`);
  const soltas = lista.filter((s) => !/^body\.sd-tema-pdf(\.theme-dark)? /.test(s));
  assert.deepEqual(soltas, [], "regra que vale sem a opção");
  // e, desde a 1.60, o chat, o livro de regras e os compêndios DOS MÓDULOS
  const OUTROS = [
    ".chat-message",
    ".journal-entry:has(.spacedragon-doc, .starwars-sd-doc)",
    ':is([id^="compendium-spacedragon_"], [id^="compendium-starwars-sd_"])',
    // desde a 1.68, as janelas dos módulos (marcadas com sd-dialogo em cada chamada)
    ".application.sd-dialogo",
  ];
  const foraDoEscopo = lista.filter((s) => !s.includes(ESCOPO)
    && !OUTROS.some((o) => s.replace(/^body\.sd-tema-pdf(\.theme-dark)? /, "").startsWith(o)));
  assert.deepEqual(foraDoEscopo, [], "regra fora das fichas, do chat, do livro, dos compêndios e das janelas dos módulos");
});

test("tema: fontes e licença no módulo, CSS no manifesto", () => {
  for (const m of css.matchAll(/url\("\.\.\/(fonts\/[^"]+)"\)/g)) {
    assert.ok(fs.existsSync(path.join(MODULO, m[1])), `falta ${m[1]}`);
  }
  assert.ok(fs.existsSync(path.join(MODULO, "fonts", "OFL.txt")), "falta a licença OFL da fonte");
  const manifesto = JSON.parse(fs.readFileSync(path.join(MODULO, "module.json"), "utf8"));
  assert.ok(manifesto.styles.includes("styles/tema-pdf.css"));
});

test("tema: opção do navegador, desligada, e a classe entra e sai do <body>", async () => {
  const registradas = {};
  const classes = new Set();
  globalThis.document = { body: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } } };
  globalThis.game = {
    settings: {
      register: (id, chave, def) => (registradas[`${id}.${chave}`] = { ...def, valor: def.default }),
      get: (id, chave) => registradas[`${id}.${chave}`]?.valor,
    },
  };
  const { registrarTemaPdf, aplicarTemaPdf, temaPdfLigado, CLASSE_TEMA } = await import("../spacedragon-module/module/tema-pdf.js");
  registrarTemaPdf();
  const op = registradas["spacedragon.temaPdf"];
  assert.equal(op.scope, "world", "opção do Mestre desde a 1.64");
  assert.equal(op.default, false);
  assert.equal(temaPdfLigado(), false);
  aplicarTemaPdf();
  assert.equal(classes.has(CLASSE_TEMA), false, "desligada não pode pôr a classe");
  op.onChange(true);
  assert.equal(classes.has(CLASSE_TEMA), true);
  op.onChange(false);
  assert.equal(classes.has(CLASSE_TEMA), false);
  delete globalThis.game;
  delete globalThis.document;
});

test("tema: vem ligado de fábrica só com o Star Wars SD ativo", async () => {
  const { temaPadrao } = await import("../spacedragon-module/module/tema-pdf.js");
  const com = (ativo) => ({ modules: { get: (id) => (id === "starwars-sd" ? { active: ativo } : undefined) } });
  globalThis.game = com(true);
  assert.equal(temaPadrao(), true);
  globalThis.game = com(false);
  assert.equal(temaPadrao(), false);
  globalThis.game = { modules: { get: () => undefined } };
  assert.equal(temaPadrao(), false, "sem o Star Wars SD instalado, desligado como sempre");
  delete globalThis.game;
});

// Uma cor fixa fora da paleta escaparia de quem troca a paleta (o Star Wars SD)
// e do cálculo de contraste abaixo.
/** Os blocos de paleta: regras que só declaram variáveis --sdp-*. */
function paletas(texto) {
  const limpo = texto.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@font-face\s*\{[^}]*\}/g, "");
  return [...limpo.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter((m) => m[2].split(";").map((d) => d.trim()).filter(Boolean).every((d) => d.startsWith("--sdp-")))
    .map((m) => ({ seletor: m[1].trim(), cores: Object.fromEntries([...m[2].matchAll(/(--sdp-[a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((x) => [x[1], x[2]])) }));
}

test("tema: nenhuma cor fixa fora dos blocos de paleta", () => {
  const limpo = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@font-face\s*\{[^}]*\}/g, "");
  const resto = [...limpo.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => !m[2].split(";").map((d) => d.trim()).filter(Boolean).every((d) => d.startsWith("--sdp-")));
  const fixas = resto.flatMap((m) => m[2].match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g) ?? []);
  assert.deepEqual(fixas, []);
});

test("tema: há uma paleta clara e uma escura, e a escura segue o theme-dark do Foundry", () => {
  const p = paletas(css);
  assert.equal(p.length, 2, p.map((x) => x.seletor).join(" | "));
  assert.ok(!/theme-dark/.test(p[0].seletor));
  assert.match(p[1].seletor, /^body\.sd-tema-pdf\.theme-dark /);
  const faltam = Object.keys(p[0].cores).filter((k) => !(k in p[1].cores));
  assert.deepEqual(faltam, [], "cor da paleta clara sem par no escuro");
});

function luminancia(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

export const PARES = [
    ["--sdp-tinta", "--sdp-papel"], ["--sdp-tinta", "--sdp-campo"], ["--sdp-barra-tinta", "--sdp-barra"], ["--sdp-azul", "--sdp-papel"],
    ["--sdp-rotulo", "--sdp-papel"], ["--sdp-cabeca-tinta", "--sdp-cabeca-a"], ["--sdp-cabeca-tinta", "--sdp-cabeca-b"],
    ["--sdp-cabeca-tinta", "--sdp-cabeca-c"],
    ["--sdp-acerto", "--sdp-papel"], ["--sdp-erro", "--sdp-papel"],
];

test("tema: as duas paletas com contraste de 4,5:1 nos pares que se leem", () => {
  for (const { seletor, cores } of paletas(css)) {
    for (const [t, f] of PARES) {
      const r = contraste(cores[t], cores[f]);
      assert.ok(r >= 4.5, `${/theme-dark/.test(seletor) ? "escuro" : "claro"}: ${t} sobre ${f}: ${r.toFixed(2)}:1`);
    }
  }
});
