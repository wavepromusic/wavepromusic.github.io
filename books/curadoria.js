(() => {
  'use strict';
  const key = 'wave-read-curadoria-v1';
  const max = 30 * 1024 * 1024;
  const byId = (id) => document.getElementById(id);
  let books = [];
  let baseline = null;
  let baselineVersion = null;
  let processing = false;
  const normalizeText = (value) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const workKey = (book) => [book.title, book.author, book.language].map(normalizeText).join('|');
  function duplicateReason(book, existing) {
    if (existing.some((item) => item.id === book.id)) return 'identificador';
    if (existing.some((item) => item.sha256 === book.sha256)) return 'arquivo';
    if (book.url && existing.some((item) => item.url === book.url)) return 'endereço do arquivo';
    if (existing.some((item) => workKey(item) === workKey(book))) return 'título, autor e idioma';
    return null;
  }
  function validCatalogBook(book, version) {
    try {
      const url = new URL(book.url);
      return /^[a-zA-Z0-9_-]{1,80}$/.test(book.id) && ['title','author','language','rights'].every((field) => typeof book[field] === 'string' && book[field].trim()) &&
        (book.format === 'epub' || (version === 2 && book.format === 'pdf')) && Number.isSafeInteger(book.size) && book.size > 0 && book.size <= max && /^[0-9a-f]{64}$/.test(book.sha256) &&
        url.href === book.url && url.protocol === 'https:' && !url.port && !url.username && !url.password && !url.search && !url.hash &&
        ((url.hostname === 'wavepromusic.github.io' && /^\/books\/[A-Za-z0-9._/-]+$/.test(url.pathname)) ||
         (url.hostname === 'files.livrosdominiopublico.com.br' && (version === 2 ? /^\/livros\/[a-z]{2}\/[a-z0-9-]+\/[a-z0-9-]+\.(epub|pdf)$/ : /^\/livros\/pt\/machado-de-assis\/[a-z0-9-]+\.epub$/).test(url.pathname))) &&
        url.pathname.toLowerCase().endsWith('.' + book.format) &&
        !url.pathname.split('/').some((part) => part === '.' || part === '..');
    } catch (_) { return false; }
  }
  try { const saved = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(saved)) books = saved; } catch (_) { /* Sem dados locais utilizáveis. */ }
  const text = (tag, value, className) => { const node = document.createElement(tag); node.textContent = value; if (className) node.className = className; return node; };
  function persist() { localStorage.setItem(key, JSON.stringify(books)); }
  function render() {
    const list = byId('list'); list.replaceChildren();
    byId('empty').hidden = books.length > 0; byId('export').disabled = books.length === 0 || baseline === null;
    books.forEach((book) => {
      const item = document.createElement('article'); item.className = 'entry';
      const format = book.format || 'epub';
      item.append(text('h3', book.title), text('span', book.language + ' · ' + format.toUpperCase(), 'pill'), text('p', book.author),
        text('p', 'Licença e créditos: ' + book.rights), text('p', 'Fonte: ' + book.source),
        text('p', 'Arquivo no site: books/' + book.id + '.' + format), text('p', 'SHA-256: ' + book.sha256, 'muted'),
        text('p', 'Revisão: ' + book.notes, 'muted'));
      const remove = text('button', 'Remover da revisão', 'secondary'); remove.type = 'button';
      remove.addEventListener('click', () => { if (!confirm('Remover este registro local?')) return; books = books.filter((entry) => entry.id !== book.id); persist(); render(); });
      item.append(remove); list.append(item);
    });
  }
  byId('baseline').addEventListener('change', async (event) => {
    baseline = null;
    baselineVersion = null;
    try {
      const file = event.target.files[0];
      if (!file || file.size > 512 * 1024) throw new Error('Selecione um catálogo JSON de até 512 KiB.');
      const data = JSON.parse(await file.text());
      if (![1, 2].includes(data.version) || !Array.isArray(data.books) || data.books.length > 5000 || !data.books.every((book) => validCatalogBook(book, data.version))) throw new Error('O catálogo contém registros incompatíveis com o aplicativo.');
      if (data.version === 1 && books.some((book) => book.format === 'pdf')) throw new Error('PDF exige um catálogo versão 2.');
      const ids = data.books.map((book) => book.id);
      if (ids.some((id) => typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) || new Set(ids).size !== ids.length) throw new Error('O catálogo atual contém identificadores inválidos ou repetidos.');
      const seen = [];
      for (const book of data.books.concat(books)) {
        const reason = duplicateReason(book, seen);
        if (reason) throw new Error('Há livro duplicado por ' + reason + ': ' + book.title + '.');
        seen.push(book);
      }
      baseline = data.books;
      baselineVersion = data.version;
      byId('baselineStatus').textContent = 'Catálogo importado: ' + baseline.length + ' livro(s) existente(s).';
    } catch (error) { byId('baselineStatus').textContent = error.message || 'Não foi possível ler o catálogo.'; }
    render();
  });
  byId('form').addEventListener('submit', async (event) => {
    event.preventDefault(); const status = byId('formStatus'); status.textContent = ''; status.className = 'status';
    if (processing) return;
    processing = true;
    const submit = byId('form').querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const id = byId('id').value.trim(); const file = byId('file').files[0]; const source = new URL(byId('source').value);
      if ((baseline?.length || 0) + books.length >= 5000) throw new Error('O catálogo atingiu o limite de 5.000 livros.');
      if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id) || books.some((book) => book.id === id) || (baseline && baseline.some((book) => book.id === id))) throw new Error('Use um identificador válido e que ainda não esteja nas listas.');
      if (source.protocol !== 'https:') throw new Error('Informe uma fonte HTTPS.');
      const format = file?.name.toLowerCase().endsWith('.epub') ? 'epub' : file?.name.toLowerCase().endsWith('.pdf') ? 'pdf' : null;
      if (!file || !format || file.size < 5 || file.size > max) throw new Error('Escolha um EPUB ou PDF de até 30 MiB.');
      if (format === 'pdf' && baselineVersion === 1) throw new Error('PDF exige um catálogo versão 2.');
      const data = await file.arrayBuffer(); const magic = new Uint8Array(data, 0, 4);
      if (format === 'epub' && (magic[0] !== 0x50 || magic[1] !== 0x4b || magic[2] !== 0x03 || magic[3] !== 0x04)) throw new Error('O arquivo não possui uma assinatura ZIP válida.');
      if (format === 'pdf' && new TextDecoder().decode(data.slice(0, 5)) !== '%PDF-') throw new Error('O arquivo não possui uma assinatura PDF válida.');
      const digest = await crypto.subtle.digest('SHA-256', data);
      const sha256 = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
      const book = { id, title: byId('title').value.trim(), author: byId('author').value.trim(), language: byId('language').value.trim(), source: source.href, rights: byId('rights').value.trim(), notes: byId('notes').value.trim(), size: file.size, sha256, format };
      if (!book.title || !book.author || !book.language || !book.rights || !book.notes || !byId('checked').checked) throw new Error('Preencha os dados e confirme a revisão.');
      const reason = duplicateReason(book, [...(baseline || []), ...books]);
      if (reason) throw new Error('Livro já cadastrado por ' + reason + '. Revise a edição antes de continuar.');
      books.push(book); try { persist(); } catch (error) { books.pop(); throw error; }
      render(); byId('form').reset(); status.textContent = 'Registro salvo neste navegador. O arquivo ainda precisa ser colocado no site.';
    } catch (error) { status.className = 'status danger'; status.textContent = error.message || 'Não foi possível registrar a edição.'; }
    finally { processing = false; submit.disabled = false; }
  });
  byId('export').addEventListener('click', () => {
    const entries = books.map(({id,title,author,language,rights,size,sha256,format}) => ({id,title,author,language,format:format || 'epub',url:'https://wavepromusic.github.io/books/' + id + '.' + (format || 'epub'),size,sha256,rights}));
    if (baseline === null || !entries.length) return;
    const blob = new Blob([JSON.stringify({version:baselineVersion,books:baseline.concat(entries)}, null, 2) + '\n'], {type:'application/json'});
    if (blob.size > 512 * 1024) { byId('exportStatus').textContent = 'O catálogo ultrapassa 512 KiB e não pode ser usado pelo aplicativo.'; return; }
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = baselineVersion === 2 ? 'catalog-v2.json' : 'catalog.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    byId('exportStatus').textContent = 'Catálogo exportado. Confirme os EPUBs e revise o arquivo antes da publicação.';
  });
  render();
})();
