# Catálogo editorial Wave Read

`catalog.json` contém títulos de Machado de Assis com links diretos para o site Livros Domínio Público. A disponibilidade de cada arquivo e as condições da fonte para uso em outro aplicativo devem ser revistas periodicamente.

`curadoria.html` e `curadoria.js` preparam registros no navegador e exportam um JSON depois de importar o catálogo atual. Os rascunhos ficam no armazenamento local do navegador; essa ferramenta não transfere os EPUBs nem publica alterações. Ela só confere a assinatura ZIP e o hash do arquivo escolhido: ainda é necessário abrir o EPUB no Readium e revisar a edição e seus direitos.

O aplicativo aceita URLs HTTPS em `wavepromusic.github.io/books/` ou arquivos EPUB de Machado de Assis no caminho `files.livrosdominiopublico.com.br/livros/pt/machado-de-assis/`. A ferramenta de curadoria gera URLs do site Wave para novas edições, mas preserva os links externos existentes ao importar o catálogo. Inclua `id`, `title`, `author`, `language`, `format`, `url`, `size`, `sha256` e `rights`; use IDs únicos. O aplicativo rejeita redirecionamentos, arquivos acima de 30 MiB, hashes ou tamanhos divergentes e publicações que não consegue abrir.

Antes de publicar, confirme origem e autoria da obra, tradução, edição e capa, permissão para hospedar e distribuir, atribuição, disponibilidade e integridade do arquivo. Não use o status de domínio público em outro país como única evidência. Uma lista de candidatos e o procedimento estão em `docs/CURADORIA_LIVROS_WAVE_READ.md` no repositório Android.

Os quatro arquivos externos não possuem cópia no Wave. Uma atualização no servidor de origem pode alterar o hash e interromper o download até revisão e atualização do catálogo. Um backup público depende de condições de redistribuição adequadas para cada edição, capa e fontes tipográficas.

Antes de publicar, execute `python books/validar_catalogo.py` na raiz do repositório do site. A verificação consulta os arquivos remotos e confere esquema, URLs, tamanho, hash e estrutura ZIP básica; ela não comprova direitos nem substitui a abertura do EPUB no aparelho.

O `catalog-v2.json` publicado é separado do `catalog.json` anterior e aceita PDF e EPUB para a versão nova do app; em 29/11/2026 contém 143 títulos. Execute `python books/validar_catalogo.py catalog-v2.json` para verificá-lo. A verificação de PDF confere a assinatura e o hash, não a renderização nem os direitos da edição. Não insira PDFs ou URLs adicionais no catálogo versão 1, pois isso quebra o carregamento nas instalações antigas.

O campo opcional `category` organiza a busca no aplicativo; a ausência é exibida como “Outros”. Use categorias editoriais conferidas e mantenha as entradas existentes ao atualizar a lista.

A curadoria e o validador rejeitam duplicatas por ID, arquivo (SHA-256), URL e combinação normalizada de título, autor e idioma. Títulos iguais de autores diferentes ou em idiomas diferentes não são automaticamente considerados duplicados. Edições distintas da mesma obra no mesmo idioma devem passar por decisão editorial antes de serem incluídas.

Após publicação autorizada, confira o endereço final do JSON e dos EPUBs. Uma alteração no site não atualiza automaticamente a versão do aplicativo já instalada: é necessária uma versão do app que contenha a tela e o suporte ao catálogo.
