import assert from "node:assert/strict";
import {resumo,abrirPainelMestre,ligarPainelMestre} from "../spacedragon-module/module/painel-mestre.js";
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
console.log("Painel, permissões, cena, condições e sussurro OK");
