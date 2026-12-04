/*
 * gallery.js — просмотр фото класса на главной странице.
 * Фото в галерее — ссылки на сами картинки: без JavaScript они просто открывают файл.
 * С JavaScript клик открывает окно <dialog> с крупным фото. Закрыть можно кнопкой, клавишей Escape
 * или щелчком по затемнённому фону. Событие gallery_view отправляет analytics.js по атрибутам data-event у ссылки.
 */
(function () {
  "use strict";

  // Подключает галерею: ищет ссылки в [data-gallery] и окно #lightbox.
  function initGallery() {
    const gallery = document.querySelector("[data-gallery]");
    const dialog = document.getElementById("lightbox");
    if (!gallery || !dialog || typeof dialog.showModal !== "function") {
      return;
    }

    // Одна картинка в окне: при каждом открытии меняем у неё src и alt.
    const image = document.createElement("img");
    image.alt = "";
    dialog.querySelector(".lightbox__stage").appendChild(image);

    // Клик по фото в сетке: открываем окно вместо перехода по ссылке.
    gallery.addEventListener("click", function (event) {
      const link = event.target.closest("a");
      if (!link) {
        return;
      }
      event.preventDefault();
      image.src = link.getAttribute("href");
      image.alt = link.querySelector("img").alt;
      dialog.showModal();
    });

    // Кнопка «Закрыть» и щелчок мимо фото (по затемнению, это сам элемент dialog) закрывают окно.
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog || event.target.closest("[data-lightbox-close]")) {
        dialog.close();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initGallery);
})();
