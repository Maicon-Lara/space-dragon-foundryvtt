// Teste dos níveis 16 a 20 da classe (1.62).
// Uso: node tools/teste-niveis-altos.mjs
import assert from "node:assert/strict";
import { instalarLang } from "./lang-de-teste.mjs";

const avisos = [];
globalThis.ui = { notifications: { info: (m) => avisos.push(m) } };
const mestre = { id: "gm", isGM: true };
const atores = []; const itensSoltos = []; const packs = [];
globalThis.game = { user: mestre, users: { activeGM: mestre }, actors: atores, items: itensSoltos, packs };
instalarLang();

const { estenderEsquemaDaClasse, niveisQueFaltam, montarTabelas, tabelaDe, correcaoDaClasse, completarNiveisNoReady } =
  await import("../spacedragon-module/module/niveis-altos.js");

// ── O esquema: campos falsos no formato do Foundry ──
class NumberField { constructor(o) { this.o = o; } }
class SchemaField {
  // como o do Foundry: campo que já tem dono não entra em outro
  constructor(f) {
    for (const [nome, campo] of Object.entries(f)) {
      if (campo.parent !== undefined) throw new Error(`O "${nome}" field already belongs to some other parent`);
      campo.parent = this;
    }
    this.fields = f;
  }
}
const fields = { NumberField, SchemaField };
class ClasseDoSistema {
  static defineSchema() {
    const niveis = {};
    for (let n = 1; n <= 15; n += 1) niveis[n] = new SchemaField({ ba: new NumberField({}), jp: new NumberField({}) });
    return { name: "nome", levels: new SchemaField(niveis) };
  }
  get ba() { return "herdado"; }
}
const cfg = { Item: { dataModels: { class: ClasseDoSistema } } };
assert.equal(estenderEsquemaDaClasse(cfg, fields), true);
const Nova = cfg.Item.dataModels.class;
assert.notEqual(Nova, ClasseDoSistema, "a classe de dados é trocada");
assert.ok(new Nova() instanceof ClasseDoSistema, "e herda do sistema (BA, JP e XP continuam os dele)");
assert.equal(new Nova().ba, "herdado");
const esquema = Nova.defineSchema();
assert.deepEqual(Object.keys(esquema.levels.fields).map(Number), Array.from({ length: 20 }, (_, i) => i + 1), "1 a 20");
assert.equal(esquema.name, "nome", "o resto do esquema fica");
assert.equal(Object.keys(esquema.levels.fields[20].fields).join(), "ba,jp,xp");
assert.equal(Object.keys(ClasseDoSistema.defineSchema().levels.fields).length, 15, "o esquema do sistema não é tocado");
assert.equal(estenderEsquemaDaClasse(cfg, fields), true, "rodar de novo não empilha subclasse");
assert.equal(cfg.Item.dataModels.class, Nova);
assert.equal(estenderEsquemaDaClasse({ Item: { dataModels: {} } }, fields), false, "sem a classe do sistema, avisa");

// ── A tabela ──
const tabela = (base) => {
  const t = {};
  for (let n = 1; n <= 20; n += 1) t[n] = { ba: base + Math.floor(n / 2), jp: 16 - Math.floor(n / 3), xp: n === 1 ? 0 : n * 1000 };
  return t;
};
const ate15 = (t, zerados = true) => {
  const c = {};
  for (let n = 1; n <= 20; n += 1) c[n] = n <= 15 ? { ...t[n] } : zerados ? { ba: 0, jp: 0, xp: 0 } : undefined;
  return c;
};
assert.deepEqual(niveisQueFaltam(ate15(tabela(1))), [16, 17, 18, 19, 20], "o que o esquema estendido põe zerado conta como falta");
assert.deepEqual(niveisQueFaltam(ate15(tabela(1), false)), [16, 17, 18, 19, 20], "e o que nem existe também");
assert.deepEqual(niveisQueFaltam(tabela(1)), []);

const COSMO = "Compendium.spacedragon.spacedragon-classes.Item.cosmo";
const VET = "Compendium.starwars-sd.starwars-sd-classes.Item.vet";
const tabelas = montarTabelas([
  { uuid: COSMO, name: "Cosmonauta", levels: tabela(1) },
  { uuid: VET, name: "Mercenário — Veterano", levels: tabela(2) },
  { uuid: "x1", name: "Gêmea", levels: tabela(3) },
  { uuid: "x2", name: "Gêmea", levels: tabela(4) },
  { uuid: "x3", name: "Só até 15", levels: ate15(tabela(5)) },
]);
assert.equal(tabelas.porUuid.has("x3"), false, "classe de módulo sem os níveis altos não serve de origem");

const classe = (name, levels, origem) => ({ id: `c-${name}`, type: "class", name, system: { levels }, _stats: { compendiumSource: origem } });
assert.equal(tabelaDe(classe("Outro nome", ate15(tabela(1)), COSMO), tabelas), tabelas.porUuid.get(COSMO), "pela origem, mesmo renomeada");
assert.equal(tabelaDe(classe("Cosmonauta", ate15(tabela(1)), null), tabelas), tabelas.porUuid.get(COSMO), "sem origem, pelo nome");
assert.equal(tabelaDe(classe("Gêmea", ate15(tabela(3)), null), tabelas), null, "nome com duas tabelas diferentes: fica");
assert.equal(tabelaDe(classe("Da mesa", ate15(tabela(9)), null), tabelas), null, "classe inventada pela mesa: fica");

const mud = correcaoDaClasse(classe("Cosmonauta", ate15(tabela(1)), COSMO), tabelas);
assert.deepEqual(Object.keys(mud), ["system.levels.16", "system.levels.17", "system.levels.18", "system.levels.19", "system.levels.20"]);
assert.deepEqual(mud["system.levels.20"], tabela(1)[20]);
const mexida = ate15(tabela(1)); mexida[18] = { ba: 99, jp: 1, xp: 5 };
const parcial = correcaoDaClasse(classe("Cosmonauta", mexida, COSMO), tabelas);
assert.equal(parcial["system.levels.18"], undefined, "nível que o Mestre preencheu fica");
assert.equal(Object.keys(parcial).length, 4);
assert.equal(correcaoDaClasse(classe("Cosmonauta", tabela(1), COSMO), tabelas), null, "completa: nada");
assert.equal(correcaoDaClasse({ type: "race", name: "Humano", system: {} }, tabelas), null, "só classe");

// ── A migração no mundo ──
let seq = 0;
const itemDoMundo = (dados) => { const i = { id: `i${++seq}`, ...dados, async update(m) { aplicar(i, m); i.gravacoes = (i.gravacoes ?? 0) + 1; } }; return i; };
function aplicar(alvo, m) { for (const [k, v] of Object.entries(m)) { const n = k.split(".").pop(); alvo.system.levels[n] = v; } }
const ator = (items) => { const a = { items, gravados: 0, async updateEmbeddedDocuments(tipo, lista) { assert.equal(tipo, "Item"); for (const u of lista) { const { _id, ...m } = u; aplicar(a.items.find((x) => x.id === _id), m); a.gravados += 1; } } }; return a; };
const pack = (meta, documentName, coisas, indice = []) => ({ metadata: meta, documentName, locked: !!meta.locked, collection: `${meta.packageName}.${meta.name}`,
  async getIndex() { return indice; }, async getDocuments() { return coisas; } });

const indiceSD = [{ _id: "cosmo", uuid: COSMO, type: "class", name: "Cosmonauta", system: { levels: tabela(1) } },
  { _id: "esp", type: "race", name: "Humano", system: {} }];
const indiceSW = [{ _id: "vet", uuid: VET, type: "class", name: "Mercenário — Veterano", system: { levels: tabela(2) } }];
packs.push(pack({ packageName: "spacedragon", packageType: "module", name: "spacedragon-classes" }, "Item", [], indiceSD));
packs.push(pack({ packageName: "starwars-sd", packageType: "module", name: "starwars-sd-classes" }, "Item", [], indiceSW));

const talik = ator([itemDoMundo({ type: "weapon", name: "Blaster", system: {} }), itemDoMundo(classe("Mercenário — Veterano", ate15(tabela(2)), VET))]);
const daMesa = ator([itemDoMundo(classe("Da mesa", ate15(tabela(9)), null))]);
atores.push(talik, daMesa);
const solta = itemDoMundo(classe("Cosmonauta", ate15(tabela(1)), COSMO));
itensSoltos.push(solta);
const npcCampanha = ator([itemDoMundo(classe("Cosmonauta", ate15(tabela(1)), null))]);
const trancada = ator([itemDoMundo(classe("Cosmonauta", ate15(tabela(1)), COSMO))]);
packs.push(pack({ packageName: "mundo", packageType: "world", name: "campanha" }, "Actor", [npcCampanha]));
packs.push(pack({ packageName: "mundo", packageType: "world", name: "velha", locked: true }, "Actor", [trancada]));

globalThis.game.user = { id: "jogador", isGM: false };
assert.deepEqual(await completarNiveisNoReady(), { fichas: 0, itens: 0, compendio: 0 }, "jogador não grava");
const outro = { id: "gm2", isGM: true };
globalThis.game.user = outro;
assert.deepEqual(await completarNiveisNoReady(), { fichas: 0, itens: 0, compendio: 0 }, "só o Mestre ativo grava");
globalThis.game.user = mestre;

const r = await completarNiveisNoReady();
assert.deepEqual(r, { fichas: 1, itens: 1, compendio: 1 });
assert.deepEqual(talik.items[1].system.levels[16], tabela(2)[16], "a classe do Talik ganha o 16º da origem");
assert.deepEqual(solta.system.levels[20], tabela(1)[20]);
assert.deepEqual(npcCampanha.items[0].system.levels[17], tabela(1)[17], "compêndio do mundo, pelo nome");
assert.deepEqual(daMesa.items[0].system.levels[16], { ba: 0, jp: 0, xp: 0 }, "classe da mesa fica");
assert.deepEqual(trancada.items[0].system.levels[16], { ba: 0, jp: 0, xp: 0 }, "compêndio trancado não é aberto");
assert.equal(avisos.length, 1);
assert.match(avisos[0], /1 classe\(s\) nas fichas/);

assert.deepEqual(await completarNiveisNoReady(), { fichas: 0, itens: 0, compendio: 0 }, "rodar de novo não muda nada");
assert.equal(avisos.length, 1, "e não avisa de novo");

console.log("teste-niveis-altos: ok");
