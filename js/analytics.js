/*
 * Аналитика сайта «Зерно 7». Единственный файл, в котором вызывается gtag('event', …).
 * Здесь четыре вещи:
 *   1. заглушка gtag (пока тега GA4 нет, события копятся в dataLayer);
 *   2. сбор UTM-меток из адреса в sessionStorage;
 *   3. функция Z7.track(name, params) для событий из других скриптов;
 *   4. разбор атрибутов data-event при клике.
 * Правила: имя события и параметров в snake_case, имя не длиннее 40 символов,
 * значение не длиннее 100 символов. Имя, телефон и e-mail посетителя сюда не передаются.
 */

// Общий объект проекта. Если его ещё нет, создаём пустой (common.js тоже может его создать).
window.Z7 = window.Z7 || {};

// 1. Заглушка gtag: складывает аргументы в dataLayer. Когда появится настоящий тег GA4, он заберёт их оттуда.
window.dataLayer = window.dataLayer || [];
window.gtag = function gtag() {
  // Объект arguments нужен GA4 именно такой, поэтому кладём его целиком.
  window.dataLayer.push(arguments);
};

// Ключи UTM-меток, которые сохраняем в sessionStorage (ТЗ 6.3).
var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

// 2. Сохраняет UTM-метки из адреса страницы. Если метки в адресе нет, старое значение не трогаем.
function saveUtmFromUrl() {
  // Берём параметры из строки адреса, например ?utm_source=vk
  var params = new URLSearchParams(window.location.search);
  for (var i = 0; i < UTM_KEYS.length; i++) {
    var key = UTM_KEYS[i];
    var value = params.get(key);
    if (value) {
      // sessionStorage может быть недоступен (например, в режиме приватного окна), поэтому ловим ошибку.
      try {
        window.sessionStorage.setItem(key, value.slice(0, 100));
      } catch (error) {
        // Метки не сохранились, сайт при этом работает как обычно.
      }
    }
  }
}

// 3. Отправляет событие в gtag. Все остальные скрипты вызывают эту функцию, а не gtag напрямую.
function track(name, params) {
  // Имя события не должно быть длиннее 40 символов (правило ТЗ 4.3).
  if (typeof name !== "string" || name.length === 0 || name.length > 40) {
    console.warn("Событие не отправлено: некорректное имя", name);
    return;
  }
  // Копируем параметры, чтобы не менять объект, который передал вызывающий код.
  var clean = {};
  var source = params || {};
  for (var key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      var value = source[key];
      // Значения обрезаем до 100 символов (правило ТЗ 4.3).
      clean[key] = typeof value === "string" ? value.slice(0, 100) : value;
    }
  }
  window.gtag("event", name, clean);
}

// Переводит имя атрибута из camelCase в snake_case: pageSection → page_section.
function toSnakeCase(name) {
  return name.replace(/[A-Z]/g, function addUnderscore(letter) {
    return "_" + letter.toLowerCase();
  });
}

// 4. Обработчик клика: ищет ближайший элемент с атрибутом data-event и отправляет событие.
function handleClick(event) {
  // Клик мог прийти не от элемента (например, от текстового узла), такие случаи пропускаем.
  if (!(event.target instanceof Element)) {
    return;
  }
  // Ищем сам элемент или его родителя с data-event.
  var element = event.target.closest("[data-event]");
  if (!element) {
    return;
  }
  // Имя события берём из data-event, остальные data-* становятся параметрами.
  var eventName = element.getAttribute("data-event");
  var params = {};
  for (var key in element.dataset) {
    // Атрибут event сам является именем события, в параметры его не кладём.
    if (key !== "event") {
      params[toSnakeCase(key)] = element.dataset[key];
    }
  }
  track(eventName, params);
}

// Делаем функцию track доступной другим скриптам через Z7.track.
window.Z7.track = track;

// Сохраняем UTM сразу при загрузке страницы и подключаем обработчик клика ко всему документу.
saveUtmFromUrl();
document.addEventListener("click", handleClick);
