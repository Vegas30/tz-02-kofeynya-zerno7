/*
 * common.js — то, что нужно на каждой странице:
 *   1. функции форматирования: Z7.fmt.rub (цена), Z7.fmt.date (дата), Z7.fmt.seats (свободные места);
 *   2. мобильное меню (кнопка-бургер в шапке).
 * Подключается после analytics.js, который создаёт общий объект Z7.
 */
(function () {
  "use strict";

  window.Z7 = window.Z7 || {};
  window.Z7.fmt = window.Z7.fmt || {};

  // ---------- 1. Форматирование ----------

  // Неразрывный пробел: число и знак рубля не окажутся на разных строках.
  const NBSP = "\u00A0";

  // Делит число на тысячи: 14900 -> "14 900", 690 -> "690".
  function groupThousands(number) {
    let text = String(Math.round(number));
    let result = "";
    // Идём с конца: отрезаем по три цифры и ставим перед ними пробел.
    while (text.length > 3) {
      result = NBSP + text.slice(-3) + result;
      text = text.slice(0, -3);
    }
    return text + result;
  }

  // Цену превращает в строку: 14900 -> "14 900 ₽". Если пришло не число, возвращает пустую строку.
  window.Z7.fmt.rub = function (amount) {
    if (typeof amount !== "number" || isNaN(amount)) {
      return "";
    }
    return groupThousands(amount) + NBSP + "₽";
  };

  // Названия месяцев в родительном падеже: "16 декабря".
  const MONTHS = [
    "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря"
  ];

  // Дату в формате ГГГГ-ММ-ДД превращает в текст: "2026-12-16" -> "16 декабря 2026".
  // Разбираем строку вручную, чтобы часовой пояс браузера не сдвинул день.
  window.Z7.fmt.date = function (isoDate) {
    const parts = String(isoDate).split("-");
    if (parts.length !== 3) {
      return "";
    }
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    if (isNaN(year) || isNaN(month) || isNaN(day) || month < 1 || month > 12 || day < 1 || day > 31) {
      return "";
    }
    return day + " " + MONTHS[month - 1] + " " + year;
  };

  // Выбирает форму слова по числу: 1 место, 2 места, 5 мест, 21 место, 11 мест.
  function pickWord(count, one, few, many) {
    const lastTwo = count % 100;
    const last = count % 10;
    if (lastTwo >= 11 && lastTwo <= 14) {
      return many;
    }
    if (last === 1) {
      return one;
    }
    if (last >= 2 && last <= 4) {
      return few;
    }
    return many;
  }

  // Свободные места превращает в подпись: 3 -> "Осталось 3 места", 0 -> "Мест нет".
  window.Z7.fmt.seats = function (count) {
    if (typeof count !== "number" || isNaN(count) || count < 0) {
      return "";
    }
    if (count === 0) {
      return "Мест нет";
    }
    return "Осталось " + count + " " + pickWord(count, "место", "места", "мест");
  };

  // ---------- 2. Мобильное меню ----------

  // Показ и скрытие меню делает CSS по атрибуту aria-expanded у кнопки.
  // Здесь только переключаем этот атрибут.
  function initMenu() {
    const toggle = document.querySelector(".nav-toggle");
    const menu = document.getElementById("site-menu");
    if (!toggle || !menu) {
      return;
    }

    // Ставит атрибут aria-expanded: "true" значит меню открыто, "false" значит закрыто.
    function setOpen(isOpen) {
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }

    // Отвечает, открыто ли меню сейчас.
    function isOpen() {
      return toggle.getAttribute("aria-expanded") === "true";
    }

    // Нажатие на бургер открывает меню, если оно закрыто, и закрывает, если открыто.
    toggle.addEventListener("click", function () {
      setOpen(!isOpen());
    });

    // Клавиша Escape закрывает меню и возвращает фокус на кнопку.
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    // После выбора пункта меню закрываем: пригодится, когда пункт ведёт на якорь этой же страницы.
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });
  }

  // Скрипт подключён с defer, поэтому к этому моменту разметка уже есть; ждём DOMContentLoaded для порядка.
  document.addEventListener("DOMContentLoaded", initMenu);
})();
