/*
 * Общие функции сайта «Зерно 7»: форматирование и мобильное меню.
 */
window.Z7 = window.Z7 || {};

/* Названия месяцев в родительном падеже для дат потоков */
var Z7_MONTHS = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря"
];

/* Форматирует число как цену в рублях, например «14 900 ₽» */
function formatRub(amount) {
  var text;
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return "";
  }
  text = Math.round(Number(amount)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return text + "\u00A0₽";
}

/* Форматирует дату вида YYYY-MM-DD в «2 декабря 2026» */
function formatDate(isoDate) {
  var parts;
  var year;
  var monthIndex;
  var day;

  if (!isoDate || typeof isoDate !== "string") {
    return "";
  }

  parts = isoDate.split("-");
  if (parts.length !== 3) {
    return isoDate;
  }

  year = parseInt(parts[0], 10);
  monthIndex = parseInt(parts[1], 10) - 1;
  day = parseInt(parts[2], 10);

  if (isNaN(year) || isNaN(day) || monthIndex < 0 || monthIndex > 11) {
    return isoDate;
  }

  return day + " " + Z7_MONTHS[monthIndex] + " " + year;
}

/* Возвращает подпись о свободных местах с правильным склонением */
function formatSeats(count) {
  var num = parseInt(count, 10);
  var mod10;
  var mod100;
  var word;

  if (isNaN(num) || num <= 0) {
    return "Мест нет";
  }

  mod10 = num % 10;
  mod100 = num % 100;
  if (mod10 === 1 && mod100 !== 11) {
    word = "место";
  } else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    word = "места";
  } else {
    word = "мест";
  }

  return "Осталось " + num + " " + word;
}

window.Z7.fmt = {
  rub: formatRub,
  date: formatDate,
  seats: formatSeats
};

/* Управляет открытием и закрытием мобильного меню в шапке */
function initMobileMenu() {
  var button = document.querySelector(".burger-btn");
  var drawer = document.getElementById("site-nav");
  var links;
  var i;

  if (!button || !drawer) {
    return;
  }

  /* Переключает состояние меню и обновляет атрибут aria-expanded */
  function setMenuOpen(isOpen) {
    button.setAttribute("aria-expanded", isOpen ? "true" : "false");
    button.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
    if (isOpen) {
      drawer.classList.add("is-open");
    } else {
      drawer.classList.remove("is-open");
    }
  }

  button.addEventListener("click", function () {
    var expanded = button.getAttribute("aria-expanded") === "true";
    setMenuOpen(!expanded);
  });

  /* Закрываем меню при нажатии Escape */
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && drawer.classList.contains("is-open")) {
      setMenuOpen(false);
      button.focus();
    }
  });

  /* Закрываем меню при клике по ссылке внутри него */
  links = drawer.querySelectorAll("a");
  for (i = 0; i < links.length; i += 1) {
    links[i].addEventListener("click", function () {
      setMenuOpen(false);
    });
  }
}

document.addEventListener("DOMContentLoaded", initMobileMenu);
