/**
 * Os níveis 16 a 20 da classe (1.62).
 *
 * ── O DEFEITO ───────────────────────────────────────────────────────────────
 *
 * O Old Dragon 2 para no 15º nível, e o esquema do item de classe tem a tabela
 * `system.levels` com os campos 1 a 15 FIXOS (um SchemaField, não um mapa). O
 * Space Dragon vai ao 20º e as classes dos compêndios trazem a tabela inteira,
 * mas o esquema descarta o que não conhece: ao carregar, a classe fica com 15
 * níveis; ao ser arrastada para a ficha, é GRAVADA com 15. Do 16º em diante a
 * ficha lê `levels[16]`, não acha, e BA e JP viram 0; no 15º, o XP do próximo
 * nível também (o sistema lê `levels[nível + 1]`).
 *
 * ── A CORREÇÃO ──────────────────────────────────────────────────────────────
 *
 * 1. No `init`, antes de qualquer documento existir, a classe do sistema ganha
 *    uma subclasse cujo esquema vai ao 20º. Subclasse, e não remendo: o
 *    Foundry guarda o esquema na própria classe, numa propriedade que não se
 *    reescreve; a subclasse monta o dela. Os cálculos (BA, JP, XP) são os do
 *    sistema, herdados: só passam a achar o nível.
 *
 * 2. No `ready`, o Mestre ativo completa os níveis 16 a 20 das classes que já
 *    estavam gravadas no mundo (fichas, itens soltos e compêndios do mundo
 *    destrancados), copiando da classe de origem nos compêndios dos módulos.
 *    A origem vem do endereço que o Foundry grava ao arrastar
 *    (`_stats.compendiumSource`); sem ele, pelo nome, e só se todas as classes
 *    com esse nome tiverem a mesma tabela. Só preenche nível VAZIO (ba, jp e xp
 *    zerados): uma tabela que o Mestre preencheu à mão fica. Classe sem origem
 *    nos módulos (inventada pela mesa) fica como está. Rodar de novo não muda
 *    nada.
 */

import { t as txt } from "./i18n.js";

export const NIVEL_MAXIMO = 20;
const ALTOS = [16, 17, 18, 19, 20];
const MODULOS = new Set(["spacedragon", "starwars-sd"]);

/**
 * Troca a classe de dados do item de classe por uma que vai ao 20º.
 * Devolve true se o esquema ficou estendido (ou já estava).
 */
export function estenderEsquemaDaClasse(cfg = globalThis.CONFIG, fields = globalThis.foundry?.data?.fields) {
  const Base = cfg?.Item?.dataModels?.class;
  if (!Base || !fields?.SchemaField) return false;
  if (Base.sdNiveisAltos) return true;
  const { SchemaField, NumberField } = fields;
  const nivel = () => new SchemaField({
    ba: new NumberField({ required: true, integer: true, initial: 0 }),
    jp: new NumberField({ required: true, integer: true, initial: 0 }),
    xp: new NumberField({ integer: true, initial: 0 }),
  });
  class ClasseAteO20 extends Base {
    static sdNiveisAltos = true;

    static defineSchema() {
      const esquema = super.defineSchema();
      // defineSchema monta campos novos a cada chamada, e a tabela que o
      // sistema acabou de montar é descartada aqui. O Foundry recusa campo que
      // já tem dono, então os níveis 1 a 15 são soltos dela antes de entrar na
      // nova: ficam os campos do sistema como ele os define.
      const niveis = { ...(esquema.levels?.fields ?? {}) };
      for (const campo of Object.values(niveis)) campo.parent = undefined;
      for (const n of ALTOS) niveis[n] ??= nivel();
      esquema.levels = new SchemaField(niveis);
      return esquema;
    }
  }
  cfg.Item.dataModels.class = ClasseAteO20;
  return true;
}

/** Um nível sem nada (o que o esquema estendido põe onde não havia dado). */
const vazio = (lv) => !lv || (!Number(lv.ba) && !Number(lv.jp) && !Number(lv.xp));

/** Os níveis altos que faltam numa tabela, em número. */
export function niveisQueFaltam(levels) {
  return ALTOS.filter((n) => vazio(levels?.[n] ?? levels?.[String(n)]));
}

/** Uma tabela traz os níveis altos? */
const completa = (levels) => niveisQueFaltam(levels).length === 0;

/** A origem gravada pelo Foundry ao arrastar do compêndio. */
export const origemDe = (item) => item?._stats?.compendiumSource ?? item?.flags?.core?.sourceId ?? null;

/**
 * As tabelas das classes dos módulos, por endereço e por nome. `entradas` são
 * { uuid, name, levels } lidas do índice cru (o índice não passa pelo esquema
 * e por isso tem os 20 níveis).
 */
export function montarTabelas(entradas) {
  const porUuid = new Map();
  const porNome = new Map();
  for (const e of entradas ?? []) {
    if (!completa(e?.levels)) continue;
    porUuid.set(e.uuid, e.levels);
    const lista = porNome.get(e.name) ?? [];
    lista.push(e.levels);
    porNome.set(e.name, lista);
  }
  return { porUuid, porNome };
}

const altosDe = (levels) => JSON.stringify(ALTOS.map((n) => levels[n] ?? levels[String(n)]));

/** A tabela de origem de uma classe, ou null. */
export function tabelaDe(item, { porUuid, porNome }) {
  const pelaOrigem = porUuid.get(origemDe(item));
  if (pelaOrigem) return pelaOrigem;
  const mesmas = porNome.get(item?.name) ?? [];
  if (!mesmas.length) return null;
  // Mesmo nome com tabelas diferentes: não dá para saber qual é. Fica.
  return mesmas.every((t) => altosDe(t) === altosDe(mesmas[0])) ? mesmas[0] : null;
}

/** O update de uma classe, ou null. */
export function correcaoDaClasse(item, tabelas) {
  if (item?.type !== "class") return null;
  const faltam = niveisQueFaltam(item.system?.levels);
  if (!faltam.length) return null;
  const tabela = tabelaDe(item, tabelas);
  if (!tabela) return null;
  const mud = {};
  for (const n of faltam) {
    const lv = tabela[n] ?? tabela[String(n)];
    mud[`system.levels.${n}`] = { ba: Number(lv.ba) || 0, jp: Number(lv.jp) || 0, xp: Number(lv.xp) || 0 };
  }
  return mud;
}

/** As tabelas a partir dos compêndios de Item dos dois módulos. */
async function lerTabelas(jogo) {
  const entradas = [];
  for (const pack of jogo.packs ?? []) {
    if (pack?.documentName !== "Item" || !MODULOS.has(pack.metadata?.packageName)) continue;
    const indice = await pack.getIndex({ fields: ["system.levels"] });
    for (const e of indice) {
      if (e.type !== "class") continue;
      entradas.push({ uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, name: e.name, levels: e.system?.levels });
    }
  }
  return montarTabelas(entradas);
}

async function corrigirClassesDoAtor(ator, tabelas) {
  const lista = [...(ator?.items ?? [])]
    .map((i) => { const mud = correcaoDaClasse(i, tabelas); return mud ? { _id: i.id, ...mud } : null; })
    .filter(Boolean);
  if (lista.length) await ator.updateEmbeddedDocuments("Item", lista);
  return lista.length;
}

const NADA = Object.freeze({ fichas: 0, itens: 0, compendio: 0 });

export async function completarNiveisNoReady() {
  const jogo = globalThis.game;
  if (!jogo?.user?.isGM || (jogo.users?.activeGM && jogo.users.activeGM.id !== jogo.user.id)) return { ...NADA };
  const tabelas = await lerTabelas(jogo);
  const r = { ...NADA };
  if (!tabelas.porUuid.size) return r;
  for (const ator of jogo.actors ?? []) r.fichas += await corrigirClassesDoAtor(ator, tabelas);
  for (const item of jogo.items ?? []) {
    const mud = correcaoDaClasse(item, tabelas);
    if (!mud) continue;
    await item.update(mud);
    r.itens += 1;
  }
  // Os compêndios do mundo. Os dos módulos vêm prontos da versão.
  for (const pack of jogo.packs ?? []) {
    if (pack?.metadata?.packageType !== "world" || pack.locked) continue;
    if (!["Actor", "Item"].includes(pack.documentName)) continue;
    for (const doc of await pack.getDocuments()) {
      if (pack.documentName === "Actor") {
        r.compendio += await corrigirClassesDoAtor(doc, tabelas);
      } else {
        const mud = correcaoDaClasse(doc, tabelas);
        if (!mud) continue;
        await doc.update(mud);
        r.compendio += 1;
      }
    }
  }
  if (r.fichas || r.itens || r.compendio) {
    const { fichas, itens, compendio } = r;
    globalThis.ui?.notifications?.info?.(txt("spacedragon.aviso.niveisCompletados", { fichas, itens, compendio }));
  }
  return r;
}
