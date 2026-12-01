/*
 * common.js — общее поведение всех страниц: мобильное меню и форматирование.
 * Запускается после DOMContentLoaded, сам находит свои элементы
 * и молча выходит, если нужного элемента на странице нет.
 * Подключается обычным скриптом (не type="module").
 */

/* --- Мобильное меню --- */

/* Кнопка-бургер открывает и закрывает панель меню. Состояние хранится в aria-expanded. */
function initMenu() {
  var toggle = document.querySelector("[data-menu-toggle]");
  var menu = document.getElementById("site-menu");
  if (!toggle || !menu) {
    return;
  }

  toggle.addEventListener("click", function () {
    var isOpen = menu.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });

  /* После перехода по пункту меню на телефоне панель закрываем. */
  menu.addEventListener("click", function (event) {
    if (event.target.closest("a")) {
      menu.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}

/* --- Форматирование: Z7.fmt --- */

/* Цена в рублях: 14900 -> "14 900 ₽". */
function formatRub(value) {
  return new Intl.NumberFormat("ru-RU").format(value) + " ₽";
}

/* Дата потока: "2026-12-02" -> "2 декабря 2026 г.". */
function formatDate(isoDate) {
  var date = new Date(isoDate + "T00:00:00");
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

/* Свободные места: 3 -> "Осталось 3 места", 0 -> "Мест нет". */
function formatSeats(count) {
  if (count <= 0) {
    return "Мест нет";
  }
  var word = "мест";
  var lastDigit = count % 10;
  var lastTwo = count % 100;
  if (lastDigit === 1 && lastTwo !== 11) {
    word = "место";
  } else if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 10 || lastTwo >= 20)) {
    word = "места";
  }
  return "Осталось " + count + " " + word;
}

/* Публикуем функции форматирования для других скриптов. */
window.Z7 = window.Z7 || {};
window.Z7.fmt = {
  rub: formatRub,
  date: formatDate,
  seats: formatSeats
};

/* Запускаем инициализацию после того, как разметка загружена. */
document.addEventListener("DOMContentLoaded", function () {
  initMenu();
});
