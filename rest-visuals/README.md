# Visuais do modo descanso

`catalog.json` descreve os visuais da galeria Android. Cada item contém identificador, título, tamanho exato em bytes e SHA-256 do MP4. Os identificadores usam letras minúsculas, números e sublinhado; os arquivos remotos seguem o padrão `<id>.mp4` e as prévias seguem `<id>.webp`.

Os quatro primeiros vídeos estão incluídos no aplicativo e seus MP4s não precisam estar no site. Os demais vídeos precisam estar nesta pasta antes de publicar o catálogo. Após qualquer mudança em um MP4, atualize tamanho e hash no catálogo e verifique o download no aparelho. O aplicativo usa a cópia incorporada do catálogo se o site estiver indisponível.

A seleção e a reprodução dos visuais são feitas no aparelho. A galeria não altera o catálogo de livros nem a reprodução musical. O recurso e o consumo de rede dependem de validação em aparelho; os arquivos preparados nesta pasta só ficam públicos após publicação do site.
