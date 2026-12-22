import assert from "node:assert/strict";
import {diagnosticoDano,marcarCartao} from "../spacedragon-module/module/dano-no-alvo.js";
for(const ativo of [false,true]) for(const auto of [false,true]){
 globalThis.game={modules:{get:m=>({active:ativo && m.includes("qualidade")})},
 settings:{get:(m,k)=>m==="spacedragon" || auto},user:{targets:new Set([{document:{uuid:"A"}}])}};
 const d=diagnosticoDano();
 assert.equal(d.qdv,ativo?(auto?"automático":"manual"):"inativo");
 assert.equal(d.oca,"inativo");
 const msg={flags:{spacedragon:{rolagem:"danoIntegrado"}},rolls:[{total:4}],updateSource(o){this.resultado=o}};
 assert.equal(marcarCartao(msg),!(ativo&&auto));
 if(msg.resultado) assert.equal(msg.resultado.flags.spacedragon.danoNoAlvo.dano,4);
}
game.modules.get=()=>({active:true});
assert.equal(diagnosticoDano().automaticos,2);
