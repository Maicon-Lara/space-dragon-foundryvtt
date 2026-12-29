// Teste das imagens dos compêndios.
//
// ── POR QUE ESTE TESTE EXISTE ───────────────────────────────────────────────
//
// Da v0.15.0 à 1.54 as 59 ameaças do bestiário apontaram para
// `systems/olddragon2e/assets/concepts/<conceito>-<tamanho>.webp`, que o
// sistema nunca teve. Retrato e token saíam quebrados, e nenhum teste via,
// porque nada conferia se o arquivo existia.
//
// Duas regras:
//   1. Imagem do próprio módulo (`modules/spacedragon/...`) tem de existir em
//      `spacedragon-module/`.
//   2. Imagem de fora (sistema, Foundry) tem de estar em
//      `imagens-conferidas.json`, a lista que foi aberta uma a uma no servidor
//      da mesa. Imagem nova de fora: abrir no servidor e só então acrescentar.
//
// Uso: node tools/teste-imagens.mjs
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(fileURLToPath(import.meta.url), "../..");
const MODULO = path.join(RAIZ, "spacedragon-module");
const conferidas = new Set(JSON.parse(fs.readFileSync(path.join(RAIZ, "tools/imagens-conferidas.json"), "utf8")).imagens);

function* arquivos(pasta) {
  for (const e of fs.readdirSync(pasta, { withFileTypes: true })) {
    const p = path.join(pasta, e.name);
    if (e.isDirectory()) yield* arquivos(p);
    else if (e.name.endsWith(".json")) yield p;
  }
}

const problemas = [];
let total = 0;
for (const arq of arquivos(path.join(RAIZ, "packs-src"))) {
  const texto = fs.readFileSync(arq, "utf8");
  for (const m of texto.matchAll(/"(?:img|src)":\s*"([^"]+)"/g)) {
    const u = m[1].split("?")[0];
    if (/^(https?:|data:)/.test(u)) continue;
    total += 1;
    const onde = path.relative(RAIZ, arq);
    if (u.startsWith("modules/spacedragon/")) {
      if (!fs.existsSync(path.join(MODULO, u.slice("modules/spacedragon/".length)))) problemas.push(`${onde}: ${u} não existe no módulo`);
    } else if (!conferidas.has(u)) {
      problemas.push(`${onde}: ${u} não foi conferida no servidor (tools/imagens-conferidas.json)`);
    }
  }
}

assert.ok(total > 300, `poucas imagens lidas (${total}): o teste não achou os compêndios`);
if (problemas.length) {
  for (const p of [...new Set(problemas)].slice(0, 20)) console.error("  ✘ " + p);
  process.exit(1);
}
console.log(`✔ Imagens dos compêndios: ${total} referências, todas no módulo ou conferidas no servidor.`);
