/*
 * menu.js — фильтр на странице «Меню».
 * Позиции лежат в разметке menu.html: у каждой есть data-category (coffee, tea, dessert) и data-lactose-free (true или false).
 * Кнопка фильтра хранит своё значение в data-filter-value. Событие menu_filter отправляет analytics.js по атрибутам
 * data-event у кнопки, поэтому здесь gtag и Z7.track не вызываются.
 */
(function () {
  "use strict";

  // Подходит ли позиция под фильтр: all — любая, lactose-free — только без лактозы, иначе совпадает категория.
  function itemMatches(item, value) {
    if (value === "all") {
      return true;
    }
    if (value === "lactose-free") {
      return item.getAttribute("data-lactose-free") === "true";
    }
    return item.getAttribute("data-category") === value;
  }

  // Прячет лишние позиции и группы без позиций, а под фильтром пишет, сколько позиций показано.
  // Если не осталось ни одной, пишет понятное сообщение. Атрибут hidden скрывает элемент и от экранного диктора.
  function applyFilter(value, status) {
    const items = document.querySelectorAll(".menu-item");
    let shown = 0;
    for (const item of items) {
      item.hidden = !itemMatches(item, value);
      if (!item.hidden) {
        shown = shown + 1;
      }
    }
    for (const group of document.querySelectorAll(".menu-group")) {
      group.hidden = group.querySelector(".menu-item:not([hidden])") === null;
    }
    if (shown === 0) {
      status.textContent = "В этой категории пока нет позиций. Выберите другой фильтр или нажмите «Все».";
    } else {
      status.textContent = "Показано позиций: " + shown + " из " + items.length;
    }
  }

  // Подключает кнопки фильтра: одна выбрана (aria-pressed="true"), остальные нет.
  function initMenu() {
    const filter = document.querySelector(".menu-filter");
    const status = document.querySelector(".menu-status");
    if (!filter || !status) {
      return;
    }
    const buttons = filter.querySelectorAll("button[data-filter-value]");

    // Один обработчик на весь блок фильтра: находит нажатую кнопку, отмечает её и применяет фильтр.
    filter.addEventListener("click", function (event) {
      const button = event.target.closest("button[data-filter-value]");
      if (!button) {
        return;
      }
      // Кнопка уже выбрана: фильтр не изменился, поэтому события menu_filter не нужно.
      // Останавливаем всплытие клика, и analytics.js, который слушает весь документ, его не увидит.
      if (button.getAttribute("aria-pressed") === "true") {
        event.stopPropagation();
        return;
      }
      for (const other of buttons) {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      }
      applyFilter(button.getAttribute("data-filter-value"), status);
    });

    // Сразу после загрузки показан весь список.
    applyFilter("all", status);
  }

  document.addEventListener("DOMContentLoaded", initMenu);
})();
