/*
 * Общие скрипты сайта «Зерно 7»: мобильное меню и функции форматирования.
 * Подключается на всех страницах после data.js и analytics.js.
 */

// Общий объект проекта. Создаётся и в analytics.js, здесь на случай, если порядок подключения изменится.
window.Z7 = window.Z7 || {};

// Названия месяцев в родительном падеже: «2 декабря», а не «2 декабрь».
var MONTHS_GENITIVE = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря"
];

// ---------- Мобильное меню ----------

// Открывает и закрывает панель меню на телефоне по нажатию на бургер.
function setupMobileMenu() {
  // Кнопка-бургер и панель меню. Если их нет на странице, ничего не делаем.
  var toggle = document.querySelector(".nav-toggle");
  var panel = document.getElementById("site-nav");
  if (!toggle || !panel) {
    return;
  }

  // При каждом нажатии переключаем класс is-open и сообщаем программам чтения состояние кнопки.
  toggle.addEventListener("click", function onToggleClick() {
    var isOpen = panel.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });

  // Клавиша Escape закрывает меню, чтобы его можно было закрыть с клавиатуры.
  document.addEventListener("keydown", function onKeyDown(event) {
    if (event.key === "Escape" && panel.classList.contains("is-open")) {
      panel.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.focus();
    }
  });
}

// ---------- Форматирование ----------

// Цена в рублях: 14900 → «14 900 ₽». Разделитель тысяч берётся из языка браузера (ru-RU).
function formatRub(amount) {
  // Если передано не число, возвращаем пустую строку, чтобы не вывести «NaN ₽».
  if (typeof amount !== "number" || isNaN(amount)) {
    return "";
  }
  return amount.toLocaleString("ru-RU") + " ₽";
}

// Дата из формата «2026-12-02» в вид «2 декабря 2026». Если строка не подходит, возвращаем её как есть.
function formatDate(isoDate) {
  var parts = String(isoDate).split("-");
  if (parts.length !== 3) {
    return String(isoDate);
  }
  var year = parts[0];
  var monthIndex = parseInt(parts[1], 10) - 1;
  var day = parseInt(parts[2], 10);
  if (monthIndex < 0 || monthIndex > 11) {
    return String(isoDate);
  }
  return day + " " + MONTHS_GENITIVE[monthIndex] + " " + year;
}

// Число свободных мест с правильным окончанием: «1 место», «2 места», «5 мест».
function formatSeats(count) {
  // Если мест нет, пишем прямо об этом.
  if (count === 0) {
    return "Мест нет";
  }
  // Последняя цифра и две последние цифры определяют окончание: 21 место, 22 места, но 11 мест.
  var lastDigit = count % 10;
  var lastTwo = count % 100;
  var word = "мест";
  if (lastDigit === 1 && lastTwo !== 11) {
    word = "место";
  } else if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    word = "места";
  }
  return "Осталось " + count + " " + word;
}

// Делаем функции форматирования доступными на всех страницах как Z7.fmt.rub, Z7.fmt.date, Z7.fmt.seats.
window.Z7.fmt = {
  rub: formatRub,
  date: formatDate,
  seats: formatSeats
};

// Запускаем меню, когда документ готов. Скрипт подключён с defer, поэтому разметка уже на месте.
setupMobileMenu();
