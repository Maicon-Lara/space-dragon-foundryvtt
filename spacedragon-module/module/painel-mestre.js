import { ehNave } from "./nave-marca.js";
import { abrirTeste } from "./testes.js";
import { abrirReliquia, gerarDaCriatura } from "./reliquias.js";
import { dialogoDeNovaNave } from "./nave-nova.js";
import { mostrarDiagnostico } from "./dano-no-alvo.js";
import { abrirBau, ehBau } from "./bau.js";

let janela, abrindo=false;
const mestre=()=>!!globalThis.game?.user?.isGM;
const suplemento=()=>game.modules.get("starwars-sd")?.active ? game.starwarsSD?.painel : null;
// Busca sem acento, caixa, espaço ou pontuação: "r2 k9" acha "R2-K9".
export const normalizar=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
// A CP do monstro no OD2 é texto, como "15" ou "15 (CORPO ROBÓTICO +4)".
export function cpDe(s){
  for(const v of [s?.ac_total,s?.ac,s?.ca]){
    if(Number.isFinite(v)) return v;
    const n=String(v??"").match(/^\s*(-?\d+)/);
    if(n) return Number(n[1]);
  }
  return "–";
}

// Tripulação é só ficha com jogador Proprietário. PNJ, ajudante sem dono e cópia perdida ficam de fora.
export function temJogador(a){
  return Object.entries(a?.ownership??{}).some(([id,nivel])=>{
    const u=id!=="default" && nivel>=3 && globalThis.game?.users?.get(id);
    return !!u && !u.isGM;
  });
}
export function resumo(atores,tokens){
  const linhas=new Map();
  function incluir(a,t){
    if(!a || a.pack || !a.uuid) return;
    const grupo=ehNave(a)?"Naves":a.type==="monster"?"Ameaças":
      ["character","retainer"].includes(a.type) && temJogador(a) && !ehBau(a)?"Tripulação":null;
    if(!grupo) return;
    const s=a.system??{},hp=s.hp??{};
    const cp=cpDe(s);
    const condicoes=[...new Set(Array.from(a.appliedEffects??a.effects??[])
      .filter(e=>!e.disabled && !e.isSuppressed && (e.isTemporary || e.statuses?.size))
      .map(e=>e.name).filter(Boolean))];
    linhas.set(a.uuid,{ator:a,nome:t?.name||a.name,grupo,cena:!!t,cp,condicoes,
      pv:(hp.value??"–")+"/"+(hp.max??"–"),caido:typeof hp.value==="number" && hp.value<=0});
  }
  for(const a of atores) if(a.type!=="monster" || ehNave(a)) incluir(a);
  for(const t of tokens) incluir(t.actor,t);
  return [...linhas.values()].sort((a,b)=>Number(b.cena)-Number(a.cena)||a.nome.localeCompare(b.nome,"pt-BR"));
}
function elemento(pai,tag,texto,classe){
  const el=pai.ownerDocument.createElement(tag);
  if(classe) el.className=classe;
  el.textContent=texto;
  pai.append(el);
  return el;
}
function botao(pai,texto,executar){
  const b=elemento(pai,"button",texto);
  b.type="button";
  b.addEventListener("click",async ev=>{
    ev.preventDefault();
    if(!mestre() || b.disabled) return;
    b.disabled=true;
    try {await executar();}
    catch(e){console.error("Space Dragon | Painel do Mestre",e);ui.notifications.error("Não foi possível concluir a ação. Confira a ficha e as permissões.");}
    finally{b.disabled=false;}
  });
  return b;
}
export function atualizarPainel(){
  const raiz=janela?.element?.querySelector?.(".sd-central");
  if(!raiz || !mestre()) return;
  const lista=raiz.querySelector(".sd-lista");
  const busca=normalizar(raiz.querySelector("input").value.trim());
  const filtro=raiz.querySelector("select").value;
  const linhas=resumo(game.actors?.contents??[],globalThis.canvas?.scene?.tokens?.contents??[])
    .filter(l=>(filtro==="Todos" || (filtro==="Cena" ? l.cena : l.grupo===filtro)) &&
      normalizar([l.nome,l.ator.name,...l.condicoes].join(" ")).includes(busca));
  const pos=lista.scrollTop;
  lista.replaceChildren();
  if(!linhas.length) elemento(lista,"p","Nenhuma ficha encontrada. Confira a busca ou selecione Todos.");
  for(const grupo of ["Tripulação","Ameaças","Naves"]){
    const itens=linhas.filter(l=>l.grupo===grupo);
    if(!itens.length) continue;
    elemento(lista,"strong",grupo+" · "+itens.length,"sd-grupo");
    for(const l of itens){
      const a=l.ator;
      const linha=elemento(lista,"div","","sd-linha");
      const nome=botao(linha,l.nome,()=>a.sheet.render(true));
      nome.title="Abrir ficha de "+a.name+(l.cena?" · na cena":"");
      nome.className="sd-nome";
      elemento(linha,"span","PV "+l.pv,l.caido?"sd-caido":"");
      elemento(linha,"span","CP "+l.cp);
      if(grupo==="Tripulação") botao(linha,"Teste secreto",()=>abrirTeste(null,a,{secreto:true}));
      if(grupo==="Ameaças"){
        const sw=suplemento();
        if(sw?.origem(a)) botao(linha,"Saque",()=>sw.saque(a));
        else botao(linha,"Relíquias",()=>gerarDaCriatura(a));
      }
      if(l.condicoes.length) elemento(linha,"small",l.condicoes.join(" · "));
    }
  }
  lista.scrollTop=pos;
}
export async function abrirPainelMestre(){
  if(!mestre() || abrindo) return;
  if(janela?.rendered){atualizarPainel();janela.bringToFront?.();return;}
  abrindo=true;
  try{
    const D=foundry.applications.api.DialogV2;
    const app=new D({classes:["sd-dialogo"],window:{title:"Space Dragon · Painel do Mestre"},position:{width:660},
      content:'<div class="sd-central"><div class="sd-atalhos"></div><div class="sd-filtros"><input type="search" aria-label="Buscar ficha ou condição" placeholder="Buscar ficha ou condição"><select aria-label="Filtrar fichas"><option>Todos</option><option>Cena</option><option>Tripulação</option><option>Ameaças</option><option>Naves</option></select></div><div class="sd-lista"></div><small>Clique no nome para abrir a ficha. Tripulação mostra fichas com jogador Proprietário. Ameaças aparecem na cena atual. Testes secretos e relíquias vão para os mestres.</small></div>',
      buttons:[{action:"fechar",label:"Fechar"}]});
    await app.render({force:true});
    janela=app;
    app.addEventListener("close",()=>{if(janela===app) janela=null;},{once:true});
    const raiz=app.element.querySelector(".sd-central");
    const topo=raiz.querySelector(".sd-atalhos");
    botao(topo,"Nova nave",()=>dialogoDeNovaNave());
    botao(topo,"Relíquia",()=>abrirReliquia());
    botao(topo,"Baú da Tripulação",()=>abrirBau());
    if(suplemento()?.criar) botao(topo,"Gerar astromecânico",()=>suplemento().criar());
    botao(topo,"Diagnóstico QDV",()=>mostrarDiagnostico());
    botao(topo,"Atualizar",atualizarPainel);
    raiz.querySelector("input").addEventListener("input",atualizarPainel);
    raiz.querySelector("input").addEventListener("keydown",e=>{if(e.key==="Enter") e.preventDefault();});
    raiz.querySelector("select").addEventListener("change",atualizarPainel);
    atualizarPainel();
  }finally{abrindo=false;}
}
export function inserirPainel(html){
  if(!mestre()) return;
  const el=html?.querySelector?html:html?.[0];
  const cab=el?.querySelector?.(".directory-header,header,.header-actions");
  if(cab && !cab.querySelector(".sd-abrir-central"))
    botao(cab,"Painel do Mestre",abrirPainelMestre).className="sd-abrir-central";
}
export function ligarPainelMestre(){
  if(!mestre()) return;
  Hooks.on("renderActorDirectory",(_,html)=>inserirPainel(html));
  inserirPainel(globalThis.ui?.actors?.element);
  let timer;
  for(const evento of ["canvasReady","createActor","updateActor","deleteActor","createToken","updateToken","deleteToken","createActiveEffect","updateActiveEffect","deleteActiveEffect","createItem","updateItem","deleteItem"])
    Hooks.on(evento,()=>{
      if(!janela?.rendered) return;
      clearTimeout(timer);
      timer=setTimeout(atualizarPainel,100);
    });
}
