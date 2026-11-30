/* Добавляет форматирование и управление мобильным меню. */
window.Z7 = window.Z7 || {};
window.Z7.fmt = window.Z7.fmt || {};

/* Показывает цену в рублях без десятичных знаков. */
window.Z7.fmt.rub = function (amount) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0
  }).format(amount);
};

/* Показывает дату в привычном русском формате. */
window.Z7.fmt.date = function (dateValue) {
  var date = new Date(dateValue + "T12:00:00");
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
};

/* Возвращает текст о числе свободных мест. */
window.Z7.fmt.seats = function (count) {
  var lastDigit = count % 10;
  var lastTwoDigits = count % 100;
  var word = "мест";

  if (lastTwoDigits < 11 || lastTwoDigits > 14) {
    if (lastDigit === 1) {
      word = "место";
    } else if (lastDigit >= 2 && lastDigit <= 4) {
      word = "места";
    }
  }

  return "Осталось " + count + " " + word;
};

/* Открывает и закрывает меню на узком экране. */
function setupMobileMenu() {
  var button = document.querySelector("[data-menu-toggle]");
  var menu = document.querySelector("[data-site-nav]");

  if (!button || !menu) {
    return;
  }

  button.addEventListener("click", function () {
    var isExpanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!isExpanded));
    menu.classList.toggle("is-open", !isExpanded);
  });
}

document.addEventListener("DOMContentLoaded", setupMobileMenu);
