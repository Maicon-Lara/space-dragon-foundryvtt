// Modelos manuais do QdV. O efeito do botão Usar e o modelo são alternativas.
import {folderDoc,miscDoc} from "./lib.mjs";
import {AUTOMACAO_DE_ITENS as itens} from "../spacedragon-module/module/automacao-dados.js";
const qdv="old-dragon-2-qualidade-de-vida";
const atributos=[
  ["forca","Força"],["destreza","Destreza"],["constituicao","Constituição"],
  ["sabedoria","Intelecto"],["inteligencia","Ciência"],["carisma","Comunicação"]
];
export function biblioteca(sw=false){
  const docs=[],pastas=new Map();
  const titulo=sw?"Star Wars SD":"Space Dragon";
  const prefixo=sw?"sw-qdv":"sd-qdv";
  function incluir(grupo,nome,descricao,mods=[],valor=0,tipo="rounds"){
    if(!pastas.has(grupo)){
      const f=folderDoc(grupo,"Item",prefixo,{color:sw?"#42679c":"#5a3d7c",sort:pastas.size+1});
      pastas.set(grupo,f);
      docs.push(f);
    }
    const doc=miscDoc({nome,desc:descricao,img:"icons/svg/aura.svg"},pastas.get(grupo)._id,prefixo,docs.length*1000);
    doc.flags[qdv]={effectTemplate:{
      id:doc._id,name:nome,description:descricao,origin:titulo+" · "+grupo,icon:doc.img,
      enabled:true,deleteOnExpire:valor>0,
      association:{type:"",id:"",name:"",effectId:""},
      duration:{type:valor?tipo:"permanent",value:valor,remaining:valor,expiresAt:0},
      modifiers:mods.map(([key,value,mode="add"])=>({key,mode,value:String(value),resolvedValue:null}))
    }};
    docs.push(doc);
  }
  const aparato="Aparatos tecnológicos";
  const feitos="Feitos científicos";
  const especie="Espécies";
  const classe="Classes e especializações";
  const arma="Armas e condições";
  for(const [key,nome] of atributos){
    incluir(aparato,(sw?"Estimulante de combate":"Pílula de aprimoramento")+" · "+nome,
      "Aplique um minuto após a ingestão. +2 em "+nome+" por uma hora. Não acumule doses.",[[key,2]],1,"hours");
    incluir(especie,(sw?"Em ascensão":"Diversidade e Adaptabilidade")+" · "+nome,
      "A cada quatro níveis, escolha um único atributo. Use só se ainda não tiver somado o ponto na ficha.",[[key,1]]);
  }
  for(const [i,[k,n]] of atributos.entries()){
    for(const [j,[k2,n2]] of atributos.entries()){
      if(i===j || !(i===5 || (i<3 && j<3) || (i>=3 && i<=4 && j>=3 && j<=4))) continue;
      incluir(feitos,"Aprimoramento · +2 "+n+" / −2 "+n2,
        "Aprimoramento permanente de 5º NT. Aplique uma vez após concluir o tratamento.",[[k,2],[k2,-2]]);
    }
  }
  incluir(feitos,"Hibernação criogênica","Sono induzido. Encerre ao retirar da câmara. O Mestre controla a manutenção.",[["movement.normal",0,"override"]]);
  incluir(feitos,"Imunização adquirida","Registre na descrição a doença específica após a cura. A imunidade não vale para outras doenças.");
  incluir(feitos,"Rejeição biônica","Após falha na JPF, repita a cirurgia para aceitar o implante. Remova ao resolver.");
  incluir(feitos,"Recuperação do transplante","Após transplante de cérebro positrônico, −2 nos ataques e JP. Aplique −2 manualmente nos demais testes. Remova após 1d4 semanas.",["attack","jpd","jpc","jps"].map(k=>[k,-2]));
  for(const [k,n] of [["campo de forca individual","Escudo defletor pessoal"],["campo de forca coletivo","Campo de força coletivo"],["granada de fumaca","Granada de fumaça / dispersão"],["raio paralisador","Raio atordoante"],["laco de energia","Laço de energia"]]){
    const e=itens[k].efeito;
    incluir(k.includes("forca")?aparato:arma,sw?n:e.nome,e.descricao+" Não reaplique se já usou o cartão de ataque.",(e.mods??[]).map(m=>[m.key,m.value]),(e.segundos??0)/10);
  }
  incluir(aparato,sw?"Visor de varredura estrutural":"Óculos de Raio X","−2 nos ataques enquanto utiliza o visor.",[["attack",-2]]);
  incluir(aparato,sw?"Visor térmico mandaloriano":"Óculos de Visão Térmica","−4 nos ataques enquanto utiliza a visão térmica.",[["attack",-4]]);
  incluir(arma,sw?"Mira eletrônica de precisão":"Visor de Precisão","+2 em ataques à distância. Ative apenas ao disparar a arma com o visor.",[["bad",2]]);
  incluir(classe,"Alvo desarmado","Desarmar e Subjugar. Após o sucesso, o alvo precisa recuperar a arma antes de usá-la.");
  incluir(classe,"Alvo subjugado","Após o teste resistido de Força. Encerre quando o alvo se libertar.");
  incluir(classe,"Ataque adicional disponível","A partir do 7º nível, use a segunda base de ataque da tabela da classe. Não use o bônus do primeiro golpe.",[],1);
  if(sw){
    incluir(classe,"Voo de Combate · ataque de cima","Primeiro golpe da rodada vindo de cima. Desative depois do golpe.",[["attack",2]],1);
    incluir("Poderes da Força","Toque Sombrio · debilidade","−1 de Constituição até um descanso de 8 horas.",[["constituicao",-1]],1,"rest");
    incluir("Poderes da Força","Estrangular · concentração","Imobilização por uma rodada. Resolva o dano e a renovação da concentração na mesa.",[],1);
    incluir("Droides","Desativação por íons","Após crítico de íons. O Mestre decide a reinicialização. Não reaplique o dano.",[["movement.normal",0,"override"]]);
    incluir("Droides","Blindagem do astromecânico","O painel do astromecânico já inclui a blindagem. Não some novamente ao CP.");
    incluir(arma,"Surdez · Banshee","Role 1d6 rodadas ou use o prazo do cartão. Remova no fim do prazo.");
    incluir(arma,"Bloqueio mental · ESP4","Impedimento de poderes por 1d4 rodadas. Se já usou o cartão, use a duração dele.");
    incluir(especie,"Frio intenso · Trandoshano","Movimento e testes de Destreza ficam difíceis até o personagem se aquecer.");
    incluir(especie,"Dor suprimida · Zabrak","Após a JPF bem-sucedida, age cambaleando até o fim da próxima rodada. Remova no fim desse turno.");
  }
  return docs;
}

// O QdV 0.10.69 sincroniza flags.effects quando is_equipped muda.
// Não instalar no ator novamente via hook ou no armamento como bônus fixo.
export function vincularVisores(docs,sw=false){
  const nomes=sw?["Visor de varredura estrutural","Visor térmico mandaloriano"]:["Óculos de Raio X","Óculos de Visão Térmica"];
  const modelos=biblioteca(sw);
  for(const nome of nomes){
    const item=docs.find(d=>d.name===nome);
    const modelo=modelos.find(d=>d.name===nome)?.flags?.[qdv]?.effectTemplate;
    if(!item || !modelo) throw Error("Falta visor ou modelo: "+nome);
    item.flags[qdv]={...item.flags[qdv],effects:[modelo]};
  }
  return docs;
}
