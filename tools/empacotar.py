"""Empacota o módulo em spacedragon.zip.

O Foundry exige o `module.json` na RAIZ do zip. Neste repositório ele mora em
`spacedragon-module/`, para o repo poder ter README, licença e ferramentas sem
sujar o que o Foundry carrega. O zip desfaz essa pasta.

Verifica também que todo caminho declarado no manifesto existe dentro do zip —
um pack apontando para diretório ausente faz o compêndio sumir sem erro visível.

    python tools/empacotar.py
"""

import io
import json
import os
import re
import zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGEM = os.path.join(RAIZ, "spacedragon-module")
SAIDA = os.path.join(RAIZ, "spacedragon.zip")

EXCLUIR = {".DS_Store", "Thumbs.db", "desktop.ini"}

# Do LevelDB só vai o que o Foundry lê: .ldb, .log, CURRENT e MANIFEST. O LOCK
# é o cadeado do processo que compilou; empacotado, ele chega na mesa de quem
# instala como "lock already held" na primeira abertura do compêndio. O LOG é
# o diário da compilação e não tem nada que o Foundry use.
EXCLUIR_NOS_PACKS = {"LOCK", "LOG"}

# ── CACHE DO NAVEGADOR ───────────────────────────────────────────────────────
# O servidor da mesa (atrás do Cloudflare) manda guardar os .js por 4 horas.
# Sem isto, quem atualiza o módulo continua rodando o código antigo, mesmo com
# o Foundry mostrando a versão nova (ela vem do module.json, não dos .js).
#
# Só no zip, para o repositório e os testes seguirem com os nomes normais:
#   - todo import relativo de module/*.js ganha "?v=<versão>";
#   - a entrada vira module/sd-<versão>.js, que só importa spacedragon.js com
#     a versão. A página /game não fica em cache e lista o esmodules como está
#     no manifesto, então o nome novo obriga o navegador a buscar tudo de novo.
# O Star Wars SD importa jp.js e reliquias.js com o mesmo "?v=" (versão lida
# de game.modules), para cair na mesma cópia do módulo.
ENTRADA = "module/spacedragon.js"
IMPORT_RELATIVO = re.compile(r"""((?:\bfrom|\bimport)\s*\(?\s*)(["'])(\.{1,2}/[^"'?]+\.js)\2""")


def entrada_versionada(versao):
    return "module/sd-%s.js" % versao


def versionar_imports(texto, versao):
    return IMPORT_RELATIVO.sub(lambda m: "%s%s%s?v=%s%s" % (m.group(1), m.group(2), m.group(3), versao, m.group(2)), texto)


def estilo_versionado(caminho, versao):
    """styles/nave.css -> styles/nave-1.50.3.css (mesma pasta: os url() relativos seguem valendo)."""
    base, ext = os.path.splitext(caminho)
    return "%s-%s%s" % (base, versao, ext)


def manifesto_do_zip(manifesto):
    m = dict(manifesto)
    nova = entrada_versionada(m["version"])
    m["esmodules"] = [nova if e == ENTRADA else e for e in m.get("esmodules", [])]
    # O CSS também fica 4 horas no cache: o manifesto do zip aponta para uma
    # cópia com a versão no nome, como a entrada dos scripts.
    m["styles"] = [estilo_versionado(e, m["version"]) for e in m.get("styles", [])]
    return m


def main():
    manifesto = json.load(io.open(os.path.join(ORIGEM, "module.json"), encoding="utf-8"))
    versao = manifesto["version"]
    do_zip = manifesto_do_zip(manifesto)
    versionados = 0

    dentro = {}
    with zipfile.ZipFile(SAIDA, "w", zipfile.ZIP_DEFLATED) as z:
        for pasta, _, nomes in os.walk(ORIGEM):
            for nome in sorted(nomes):
                if nome in EXCLUIR:
                    continue
                if nome in EXCLUIR_NOS_PACKS and os.sep + "packs" + os.sep in pasta + os.sep:
                    continue
                caminho = os.path.join(pasta, nome)
                interno = os.path.relpath(caminho, ORIGEM).replace("\\", "/")
                if interno == "module.json":
                    z.writestr(interno, json.dumps(do_zip, ensure_ascii=False, indent=2) + "\n")
                elif interno.startswith("module/") and interno.endswith(".js"):
                    texto = io.open(caminho, encoding="utf-8").read()
                    novo = versionar_imports(texto, versao)
                    versionados += novo != texto
                    z.writestr(interno, novo)
                else:
                    z.write(caminho, interno)
                dentro[interno] = True

        for estilo in manifesto.get("styles", []):
            copia = estilo_versionado(estilo, versao)
            z.write(os.path.join(ORIGEM, estilo.replace("/", os.sep)), copia)
            dentro[copia] = True

        z.writestr(entrada_versionada(versao), '// Entrada da %s: o nome muda a cada versão para furar o cache do navegador.\nimport "./spacedragon.js?v=%s";\n' % (versao, versao))
        dentro[entrada_versionada(versao)] = True

        # As licenças ficam na RAIZ do repositório, e o zip é montado de dentro
        # de spacedragon-module/ — sem isto elas não seriam distribuídas. A
        # cláusula 10 da OGL não deixa margem: "You MUST include a copy of this
        # License with every copy of the Open Game Content You Distribute". O zip
        # é o que as pessoas instalam, então é nele que a licença tem de ir.
        for nome in ("LICENSE.md", "OGL.txt"):
            origem = os.path.join(RAIZ, nome)
            if not os.path.exists(origem):
                raise SystemExit("%s nao existe na raiz: a OGL exige que ele va no zip" % nome)
            z.write(origem, nome)
            dentro[nome] = True

    problemas = []
    if "module.json" not in dentro:
        problemas.append("o zip não tem module.json na raiz")
    for campo in ("esmodules", "styles"):
        for e in do_zip.get(campo, []):
            if e not in dentro:
                problemas.append("%s declarado e ausente: %s" % (campo, e))
    if not versionados:
        problemas.append("nenhum import ganhou ?v= — o cache do navegador voltaria a servir o código antigo")

    # Na CI, o module.json anexado à release precisa bater com o do zip.
    if os.environ.get("CI") == "true":
        caminho = os.path.join(ORIGEM, "module.json")
        io.open(caminho, "w", encoding="utf-8", newline="\n").write(json.dumps(do_zip, ensure_ascii=False, indent=2) + "\n")
        print("  CI: module.json da release aponta para " + entrada_versionada(versao))

    for l in manifesto.get("languages", []):
        if l["path"] not in dentro:
            problemas.append("idioma declarado e ausente: " + l["path"])

    # Cada pack é um DIRETÓRIO LevelDB. Basta uma entrada sob ele existir.
    for p in manifesto.get("packs", []):
        if not any(k.startswith(p["path"] + "/") for k in dentro):
            problemas.append("pack vazio ou ausente: " + p["path"])

    print("spacedragon.zip: %d arquivos, %.1f KB" % (len(dentro), os.path.getsize(SAIDA) / 1024))
    print("  packs: %d" % len(manifesto.get("packs", [])))

    if problemas:
        print("\n  ERRO:")
        for p in problemas:
            print("    " + p)
        raise SystemExit(1)

    print("  module.json na raiz e os %d packs presentes" % len(manifesto.get("packs", [])))
    print("  cache: %d arquivos .js com ?v=%s, entrada %s, %d estilos versionados" % (versionados, versao, entrada_versionada(versao), len(do_zip.get("styles", []))))


if __name__ == "__main__":
    main()
