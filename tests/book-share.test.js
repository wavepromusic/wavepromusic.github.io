const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "../assets/book-share.js"), "utf8");

async function openPage(search, books, userAgent = "Android") {
  const nodes = {
    "open-book": { href: "store" },
    "book-description": {},
    "book-title": {},
    "book-author": {},
  };
  let requests = 0;
  vm.runInNewContext(script, {
    URLSearchParams, encodeURIComponent, navigator: { userAgent },
    window: { location: { search } },
    document: { getElementById: id => nodes[id] },
    fetch: async () => { requests++; return { ok: true, json: async () => ({ books }) }; },
  });
  await new Promise(resolve => setImmediate(resolve));
  return { nodes, requests };
}

test("livro válido mostra dados do catálogo e link Android com fallback", async () => {
  const { nodes } = await openPage("?id=livro-1", [{ id: "livro-1", title: "Livro", author: "Autora" }]);
  assert.equal(nodes["book-title"].textContent, "Livro");
  assert.equal(nodes["book-author"].textContent, "Autora");
  assert.match(nodes["open-book"].href, /^intent:\/\/wavepromusic\.github\.io\/book\.html\?id=livro-1/);
  assert.match(nodes["open-book"].href, /browser_fallback_url=/);
});

test("identificador inválido não consulta o catálogo nem altera o destino da loja", async () => {
  const { nodes, requests } = await openPage("?id=%3Cscript%3E", []);
  assert.equal(requests, 0);
  assert.equal(nodes["open-book"].href, "store");
});

test("livro ausente informa indisponibilidade e mantém fallback", async () => {
  const { nodes } = await openPage("?id=ausente", []);
  assert.match(nodes["book-description"].textContent, /catálogo/);
  assert.match(nodes["open-book"].href, /browser_fallback_url=/);
});

test("em outros sistemas o botão permanece na loja", async () => {
  const { nodes } = await openPage("?id=livro-1", [{ id: "livro-1" }], "Desktop");
  assert.equal(nodes["open-book"].href, "store");
});
