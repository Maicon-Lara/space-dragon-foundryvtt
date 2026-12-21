import assert from "node:assert/strict";
import {biblioteca} from "./efeitos-qdv.mjs";
import {automacaoDe, efeitoPronto, aplicarNoAlvo} from "../spacedragon-module/module/automacao.js";
import {opcoesQdv} from "../spacedragon-module/module/automacao-dados.js";
const api="old-dragon-2-qualidade-de-vida";
for(const sw of [false,true]){
 const docs=biblioteca(sw);
 const modelos=docs.filter(d=>d.type==="misc");
 assert.equal(modelos.length,sw?49:40);
 assert.equal(new Set(docs.map(x=>x._id)).size,docs.length);
 for(const doc of modelos){
   const ef=doc.flags[api].effectTemplate;
   assert(ef.description && ef.name);
   assert(ef.modifiers.every(m=>Number.isFinite(Number(m.value))));
   assert(["permanent","hours","rounds","rest"].includes(ef.duration.type));
 }
}
assert.equal(opcoesQdv(true).length,13);
assert.equal(opcoesQdv(false).length,6);
for(const m of opcoesQdv(true)){
 const [a,b]=m.efeito.mods;
 assert.notEqual(a.key,b.key);
 assert.equal(a.value+b.value,0);
}
const ator={type:"character",isOwner:true,system:{level:8},update:async()=>{}};
const raca={type:"race_ability",name:"Em ascensão"};
assert.equal(automacaoDe(raca,ator).modos.length,12);
assert.equal(automacaoDe(raca,{system:{level:3}}),null);
assert.equal(automacaoDe({type:"class_ability",name:"Ataques Múltiplos"},ator).efeito.segundos,10);
let lista=[{name:"Outro efeito"}];
globalThis.game={time:{worldTime:120},od2Qdv:{effects:{get:()=>lista,set:async(_,v)=>{lista=v;}}}};
globalThis.fromUuid=async()=>ator;
assert.equal(efeitoPronto(opcoesQdv(false)[0].efeito).duration.expiresAt,3720);
for(const n of [0,1,6]){
 const efeito=automacaoDe(raca,ator).modos[n].efeito;
 await aplicarNoAlvo("teste"+n,0,{alvos:[{uuid:"Actor.x",nome:"x"}],nomeItem:raca.name,efeito,dano:0});
}
assert.equal(lista.length,3);
assert.equal(lista[1].modifiers[0].key,"destreza");
console.log("QdV · modelos, duração, classes, espécies e substituição por nível conferidos.");
