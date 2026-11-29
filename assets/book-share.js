(function () {
  "use strict";
  var store = "https://play.google.com/store/apps/details?id=com.wavepro.app";
  var id = new URLSearchParams(window.location.search).get("id");
  var button = document.getElementById("open-book");
  var description = document.getElementById("book-description");
  if (!id || !/^[A-Za-z0-9_-]{1,80}$/.test(id)) {
    description.textContent = "Este link não identifica um livro disponível.";
    return;
  }
  if (/Android/i.test(navigator.userAgent)) {
    button.href = "intent://wavepromusic.github.io/book.html?id=" + encodeURIComponent(id) + "#Intent;scheme=https;package=com.wavepro.app;S.browser_fallback_url=" + encodeURIComponent(store) + ";end";
  }
  fetch("/books/catalog-v2.json").then(function (response) {
    if (!response.ok) throw new Error("catalog unavailable");
    return response.json();
  }).then(function (catalog) {
    var book = Array.isArray(catalog.books) && catalog.books.find(function (item) { return item.id === id; });
    if (!book) { description.textContent = "Este livro pode não estar mais disponível no catálogo."; return; }
    document.getElementById("book-title").textContent = String(book.title || "Livro compartilhado").slice(0, 200);
    document.getElementById("book-author").textContent = String(book.author || "Wave Read").slice(0, 200);
  }).catch(function () { description.textContent = "Abra o Wave Pro para consultar esta leitura."; });
}());
