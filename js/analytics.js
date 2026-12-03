/*
 * analytics.js — единственное место сайта, где вызывается gtag('event', ...) (ТЗ 4.3).
 * Файл делает четыре вещи:
 *   1. создаёт заглушку gtag, пока настоящего тега GA4 нет;
 *   2. запоминает UTM-метки из адреса страницы в sessionStorage;
 *   3. даёт другим скриптам функцию Z7.track(имя, параметры);
 *   4. по клику читает атрибуты data-event и отправляет событие.
 * Имя, телефон и e-mail посетителя в события передавать нельзя.
 */
(function () {
  "use strict";

  // Общий объект сайта: сюда же common.js добавит функции форматирования Z7.fmt.
  window.Z7 = window.Z7 || {};

  // ---------- 1. Заглушка gtag ----------

  // Очередь команд для GA4. Когда на этапе 2 появится настоящий тег, он отправит всё, что накопилось.
  window.dataLayer = window.dataLayer || [];

  // Если настоящей функции gtag ещё нет, делаем простую: она кладёт вызов в очередь.
  // Кладём именно объект arguments, а не массив: так устроен gtag.js от Google.
  if (typeof window.gtag !== "function") {
    // Заглушка: складывает вызовы gtag(...) в очередь dataLayer.
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
  }

  // ---------- 2. UTM-метки ----------

  // Четыре метки, которые нужны таблице заявок (ТЗ 6.1).
  const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

  // Что считать значением, если метки нет (ТЗ 6.1).
  const UTM_DEFAULTS = {
    utm_source: "direct",
    utm_medium: "none",
    utm_campaign: "not_set",
    utm_content: "not_set"
  };

  // Читает метки из адреса и сохраняет их до конца визита.
  // Если в адресе нет ни одной метки, ничего не меняем: метки с прошлой страницы остаются.
  // Если хотя бы одна есть, сохраняем весь набор заново, чтобы старые метки не смешались с новыми.
  function saveUtmFromUrl() {
    const params = new URLSearchParams(window.location.search);
    let hasUtm = false;
    for (const key of UTM_KEYS) {
      if (params.get(key)) {
        hasUtm = true;
      }
    }
    if (!hasUtm) {
      return;
    }
    try {
      for (const key of UTM_KEYS) {
        const value = params.get(key);
        if (value) {
          sessionStorage.setItem(key, value.slice(0, 100));
        } else {
          sessionStorage.removeItem(key);
        }
      }
    } catch (error) {
      // sessionStorage может быть недоступен (например, запрещён в браузере): сайт работает и без меток.
    }
  }

  // Возвращает все четыре метки: из sessionStorage, а если там пусто, то значения по умолчанию.
  window.Z7.getUtm = function () {
    const result = {};
    for (const key of UTM_KEYS) {
      let value = null;
      try {
        value = sessionStorage.getItem(key);
      } catch (error) {
        value = null;
      }
      result[key] = value || UTM_DEFAULTS[key];
    }
    return result;
  };

  // ---------- 3. Z7.track ----------

  // Названия параметров, в которых могли бы оказаться личные данные: их в GA4 не отправляем.
  const FORBIDDEN_PARAMS = ["name", "phone", "email"];

  // Оставляет только допустимые параметры: имя не длиннее 40 символов, значение не длиннее 100 (ТЗ 4.3).
  function cleanParams(params) {
    const clean = {};
    for (const key of Object.keys(params)) {
      if (FORBIDDEN_PARAMS.indexOf(key) !== -1 || key.length > 40) {
        continue;
      }
      const value = params[key];
      clean[key] = typeof value === "string" ? value.slice(0, 100) : value;
    }
    return clean;
  }

  // Отправляет событие. Её вызывают другие скрипты, сами они gtag не трогают.
  // Пример: Z7.track("quiz_complete", { quiz_result: "latte_art" });
  window.Z7.track = function (name, params) {
    if (typeof name !== "string" || name === "" || name.length > 40) {
      return;
    }
    window.gtag("event", name, cleanParams(params || {}));
  };

  // ---------- 4. Разбор data-event ----------

  // Собирает параметры события из атрибутов элемента.
  // Все атрибуты data-*, кроме data-event, становятся параметрами,
  // а дефисы в имени превращаются в подчёркивания: data-page-section -> page_section.
  function paramsFromElement(element) {
    const params = {};
    for (const attribute of Array.from(element.attributes)) {
      if (attribute.name.indexOf("data-") !== 0 || attribute.name === "data-event") {
        continue;
      }
      const paramName = attribute.name.slice(5).replace(/-/g, "_");
      params[paramName] = attribute.value;
    }
    return params;
  }

  // Один обработчик на весь документ: находит ближайший элемент с data-event и отправляет событие.
  document.addEventListener("click", function (event) {
    const element = event.target.closest("[data-event]");
    if (!element) {
      return;
    }
    // Неактивная кнопка (например, поток без мест) событие не отправляет.
    if (element.getAttribute("aria-disabled") === "true") {
      return;
    }
    window.Z7.track(element.getAttribute("data-event"), paramsFromElement(element));
  });

  // При загрузке любой страницы запоминаем метки из адреса.
  saveUtmFromUrl();
})();
