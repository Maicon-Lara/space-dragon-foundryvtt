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
  return [...limpo.matchAll(/([^{}]+)\{[^}]*\}/g)].flatMap((m) => m[1].split(",").map((s) => s.trim()).filter(Boolean));
}

test("tema: toda regra depende de body.sd-tema-pdf e fica fora da nave", () => {
  const lista = seletores(css);
  assert.ok(lista.length > 20, `poucas regras lidas (${lista.length})`);
  const soltas = lista.filter((s) => !s.startsWith("body.sd-tema-pdf "));
  assert.deepEqual(soltas, [], "regra que vale sem a opção");
  const naNave = lista.filter((s) => !/:not\(\.spacedragon-nave-pc\)/.test(s));
  assert.deepEqual(naNave, [], "regra que alcança a Ficha de Nave");
  const foraDaFicha = lista.filter((s) => !/\.spacedragon-ficha/.test(s));
  assert.deepEqual(foraDaFicha, [], "regra fora da ficha de personagem");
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
  assert.equal(op.scope, "client");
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

// Uma cor fixa fora da paleta escaparia de quem troca a paleta (o Star Wars SD)
// e do cálculo de contraste abaixo.
test("tema: nenhuma cor fixa fora do bloco da paleta", () => {
  const semComentario = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const inicio = semComentario.indexOf("--sdp-fonte");
  const fixas = semComentario.slice(semComentario.indexOf("}", inicio)).match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g) ?? [];
  assert.deepEqual(fixas, []);
});

function luminancia(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

test("tema: paleta com contraste de 4,5:1 nos pares que se leem", () => {
  const paleta = Object.fromEntries([...css.matchAll(/(--sdp-[a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
  const pares = [
    ["--sdp-tinta", "--sdp-papel"], ["--sdp-barra-tinta", "--sdp-tinta"], ["--sdp-azul", "--sdp-papel"],
    ["--sdp-rotulo", "--sdp-papel"], ["--sdp-cabeca-tinta", "--sdp-cabeca-a"], ["--sdp-cabeca-tinta", "--sdp-cabeca-b"],
    ["--sdp-cabeca-tinta", "--sdp-cabeca-c"],
  ];
  for (const [t, f] of pares) {
    const r = contraste(paleta[t], paleta[f]);
    assert.ok(r >= 4.5, `${t} sobre ${f}: ${r.toFixed(2)}:1`);
  }
});
