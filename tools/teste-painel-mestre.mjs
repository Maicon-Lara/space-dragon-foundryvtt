import assert from "node:assert/strict";
import {resumo,abrirPainelMestre,ligarPainelMestre,cpDe,normalizar} from "../spacedragon-module/module/painel-mestre.js";
import {api,rolar} from "../spacedragon-module/module/testes.js";
globalThis.game={user:{isGM:false}};
ligarPainelMestre();
await abrirPainelMestre();
const usuarios=new Map([["GM",{isGM:true}],["J1",{isGM:false}],["J2",{isGM:false}]]);
globalThis.game.users=usuarios;
const piloto={name:"Lia",uuid:"A",type:"character",ownership:{default:0,GM:3,J1:3},system:{hp:{value:0,max:10},ac_total:14},effects:[{name:"Ferido",isTemporary:true},{name:"Oculto",disabled:true,isTemporary:true}]};
const nave={...piloto,uuid:"N",ownership:{default:0},flags:{spacedragon:{nave:{tipo:"X"}}}};
const inimigo={...piloto,uuid:"M",type:"monster"};
// Fora da Tripulação: PNJ só do Mestre, ajudante sem dono, observador e padrão aberto.
const pnj={...piloto,uuid:"P",ownership:{default:0,GM:3}};
const ajudante={...piloto,uuid:"R",type:"retainer",ownership:{default:0}};
const observado={...piloto,uuid:"O",ownership:{default:0,J2:2}};
const aberto={...piloto,uuid:"D",ownership:{default:3}};
const companheiro={...piloto,uuid:"C",type:"retainer",ownership:{default:0,J2:3}};
const lista=resumo([piloto,nave,inimigo,pnj,ajudante,observado,aberto,companheiro],[{actor:piloto},{actor:inimigo,name:"Soldado"},{actor:{...inimigo,uuid:"M2"}},{actor:pnj}]);
assert.deepEqual(lista.filter(l=>l.grupo==="Tripulação").map(l=>l.ator.uuid).sort(),["A","C"]);
assert.equal(lista.length,5);
assert.equal(resumo([inimigo],[]).length,0);
// O Baú da Tripulação tem jogadores como donos, mas não é tripulante.
const bau={...piloto,uuid:"BAU",ownership:{default:3,J1:3},flags:{spacedragon:{bau:true}}};
assert.equal(resumo([bau],[]).filter(l=>l.grupo==="Tripulação").length,0);
assert.equal(lista.filter(l=>l.grupo==="Ameaças").length,2);
assert.equal(lista.find(l=>l.ator===nave).grupo,"Naves");
const l=lista.find(l=>l.ator===piloto);
assert.deepEqual(l.condicoes,["Ferido"]);
assert.equal(l.cp,14);
assert.ok(l.caido);
globalThis.CONFIG={sounds:{}};
globalThis.Roll=class{async evaluate(){return {total:22}}};
let enviado;
globalThis.ChatMessage={getSpeaker:o=>o,getWhisperRecipients:id=>[id],create:d=>{enviado=d}};
await rolar(api.TESTES[0].chave,{nivel:1,valores:{}},{ator:piloto,publico:false});
assert.deepEqual(enviado.whisper,["GM"]);
assert.equal(enviado.speaker.actor,piloto);
// Diálogo: o texto cobre 1d100 e a faixa em 1d6, e o formulário usa o FormDataExtended novo.
let conteudo,colhido;
globalThis.foundry={applications:{
  ux:{FormDataExtended:class{constructor(f){this.object={chave:f.chave}}}},
  api:{DialogV2:{wait:async o=>{conteudo=o.content;colhido=o.buttons[0].callback(null,{form:{chave:"percepcao"}});return null;}}}}};
globalThis.canvas={tokens:{controlled:[]}};
await api.abrirTeste(null,{...piloto,isOwner:true,items:[]},{secreto:true});
assert.match(conteudo,/1d100/);
assert.match(conteudo,/Percepção rola <strong>1d6<\/strong>/);
assert.deepEqual(colhido,{chave:"percepcao"});
// CP de monstro vem como texto no OD2; a ficha de personagem traz ac_total numérico.
assert.equal(cpDe({ca:"15"}),15);
assert.equal(cpDe({ca:"15 (CORPO ROBÓTICO +4)"}),15);
assert.equal(cpDe({ac_total:13,ca:"9"}),13);
assert.equal(cpDe({ca:""}),"–");
assert.equal(cpDe({}),"–");
assert.equal(resumo([],[{actor:{...inimigo,uuid:"M3",system:{hp:{value:5,max:5},ca:"14 (VESTES LEVES)"}}}])[0].cp,14);
// Busca ignora espaço, hífen e acento.
for(const q of ["r2 k9","r2-k9","R2K9"]) assert.ok(normalizar("R2-K9 Stunned").includes(normalizar(q)));
assert.ok(normalizar("Humanoide robótico").includes(normalizar("robotico")));
console.log("Painel, permissões, cena, condições e sussurro OK");
