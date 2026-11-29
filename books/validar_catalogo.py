"""Confere o catálogo editorial local e os arquivos antes da publicação."""
import hashlib
import io
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

MAX_BOOK = 30 * 1024 * 1024


def normalizar(valor):
    texto = unicodedata.normalize("NFKD", valor).lower()
    return " ".join("".join(c if c.isalnum() else " " for c in texto if not unicodedata.category(c).startswith("M")).split())


def verificar_duplicatas(livros):
    ids, hashes, urls, obras = set(), set(), set(), set()
    for livro in livros:
        chave = tuple(normalizar(livro[campo]) for campo in ("title", "author", "language"))
        for valor, anteriores, tipo in ((livro["id"], ids, "identificador"), (livro["sha256"], hashes, "arquivo"), (livro["url"], urls, "URL"), (chave, obras, "título, autor e idioma")):
            if valor in anteriores:
                raise ValueError(f"{livro['id']}: duplicata por {tipo}")
            anteriores.add(valor)


class SemRedirecionamento(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def validar():
    nome = sys.argv[1] if len(sys.argv) > 1 else "catalog.json"
    if nome not in ("catalog.json", "catalog-v2.json"):
        raise ValueError("Escolha catalog.json ou catalog-v2.json")
    payload = Path(__file__).with_name(nome).read_bytes()
    if len(payload) > 512 * 1024:
        raise ValueError("Catálogo acima do limite de 512 KiB")
    catalogo = json.loads(payload)
    versao = 2 if nome == "catalog-v2.json" else 1
    if catalogo.get("version") != versao or not isinstance(catalogo.get("books"), list) or len(catalogo["books"]) > 5000:
        raise ValueError("Versão ou lista de livros inválida")
    verificar_duplicatas(catalogo["books"])
    ids = set()
    opener = urllib.request.build_opener(SemRedirecionamento())
    for livro in catalogo["books"]:
        identificador = livro["id"]
        if not isinstance(identificador, str) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", identificador) or identificador in ids:
            raise ValueError("Identificador inválido ou repetido")
        ids.add(identificador)
        if any(not isinstance(livro[campo], str) or not livro[campo].strip() for campo in ("title", "author", "language", "rights")):
            raise ValueError(f"{identificador}: metadados incompletos")
        url = urllib.parse.urlsplit(livro["url"])
        caminho_externo = r"/livros/[a-z]{2}/[a-z0-9-]+/[a-z0-9-]+\.(epub|pdf)" if versao == 2 else r"/livros/pt/machado-de-assis/[a-z0-9-]+\.epub"
        permitido = (url.netloc == "wavepromusic.github.io" and re.fullmatch(r"/books/[A-Za-z0-9._/-]+", url.path)) or (
            url.netloc == "files.livrosdominiopublico.com.br" and re.fullmatch(caminho_externo, url.path)
        )
        if url.scheme != "https" or not permitido or url.query or url.fragment or any(p in (".", "..") for p in url.path.split("/")):
            raise ValueError(f"{identificador}: URL não permitida")
        formatos = ("epub", "pdf") if versao == 2 else ("epub",)
        if livro["format"] not in formatos or not url.path.lower().endswith("." + livro["format"]) or type(livro["size"]) is not int or not 0 < livro["size"] <= MAX_BOOK or not re.fullmatch(r"[0-9a-f]{64}", livro["sha256"]):
            raise ValueError(f"{identificador}: formato, tamanho ou hash inválido")
        pedido = urllib.request.Request(livro["url"], headers={"User-Agent": "WaveReadCatalogValidation/1.0"})
        with opener.open(pedido, timeout=30) as resposta:
            dados = resposta.read(MAX_BOOK + 1)
        if len(dados) != livro["size"] or hashlib.sha256(dados).hexdigest() != livro["sha256"]:
            raise ValueError(f"{identificador}: tamanho ou hash divergente")
        if livro["format"] == "epub":
            with zipfile.ZipFile(io.BytesIO(dados)) as epub:
                if epub.testzip() or not epub.namelist() or epub.namelist()[0] != "mimetype" or epub.read("mimetype") != b"application/epub+zip" or "META-INF/container.xml" not in epub.namelist():
                    raise ValueError(f"{identificador}: EPUB inválido")
        elif not dados.startswith(b"%PDF-"):
            raise ValueError(f"{identificador}: assinatura PDF inválida")
        print(f"{identificador}: download e integridade conferidos")
    print(f"Catálogo válido: {len(ids)} livro(s). Rever direitos e testar no aparelho antes de publicar.")


if __name__ == "__main__":
    try:
        validar()
    except Exception as erro:
        print(f"Falha na validação: {erro}", file=sys.stderr)
        sys.exit(1)
