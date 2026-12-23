/*
 * Локальная регрессия GA4 и событий мессенджеров.
 * Запуск: node --test tools/test_analytics.js
 * Тесты не загружают Google и не отправляют события в настоящий ресурс.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const ID = "G-LTMC08YED3";
const PAGES = [
  "index.html", "courses.html", "menu.html", "beans.html", "latte-guide.html",
  "contacts.html", "thanks.html", "privacy.html", "404.html"
];
const ANALYTICS = fs.readFileSync(path.join(ROOT, "js/analytics.js"), "utf8");

/* Читает настоящую страницу проекта, а не отдельный тестовый образец. */
function readPage(name) {
  return fs.readFileSync(path.join(ROOT, name), "utf8");
}

/* Извлекает атрибуты из используемой в проекте разметки ссылок. */
function getLinks(html) {
  const links = [];
  const pattern = /<a\b([^>]*)>/gi;
  let match;

  while ((match = pattern.exec(html)) !== null) {
    const attrs = {};
    const attrPattern = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let attr;
    while ((attr = attrPattern.exec(match[1])) !== null) {
      attrs[attr[1]] = attr[2] === undefined ? attr[3] : attr[2];
    }
    links.push(attrs);
  }
  return links;
}

/* Создаёт ссылку и дочернюю цель клика для настоящего делегата analytics.js. */
function makeTarget(attrs, nested) {
  const link = {
    tagName: "A",
    attributes: Object.keys(attrs).map(function toAttribute(name) {
      return { name: name, value: attrs[name] };
    }),
    getAttribute: function getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
    },
    closest: function closest(selector) {
      return selector === "[data-event]" && attrs["data-event"] ? link : null;
    }
  };
  if (nested) {
    return { closest: link.closest };
  }
  return link;
}

/* Выполняет реальный тег страницы и analytics.js в изолированном браузерном окружении. */
function loadAnalytics(html, blockedStorage) {
  const storage = {};
  const listeners = {};
  const context = {
    URLSearchParams: URLSearchParams,
    location: { search: "?utm_source=qa&utm_medium=test&utm_campaign=local&utm_content=messenger" },
    sessionStorage: {
      setItem: function setItem(key, value) {
        if (blockedStorage) {
          throw new Error("Хранилище недоступно");
        }
        storage[key] = value;
      }
    },
    document: {
      addEventListener: function addEventListener(name, handler) {
        assert.equal(listeners[name], undefined, "Повторный обработчик " + name);
        listeners[name] = handler;
      }
    }
  };
  context.window = context;
  vm.createContext(context);
  const slot = html.match(/<!-- ga4:start -->([\s\S]*?)<!-- ga4:end -->/);
  assert.ok(slot, "Отсутствует слот GA4");
  const scripts = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let script;
  while ((script = scripts.exec(slot[1])) !== null) {
    if (!/\bsrc\s*=/i.test(script[1])) {
      vm.runInContext(script[2], context);
    }
  }
  vm.runInContext(ANALYTICS, context);
  return { context: context, listeners: listeners, storage: storage };
}

/* Преобразует arguments и объекты из VM в обычные структуры для сравнения. */
function getCommands(context) {
  return JSON.parse(JSON.stringify(Array.from(context.dataLayer, function toArray(item) {
    return Array.from(item);
  })));
}

test("Все 9 страниц содержат один прямой тег GA4 и одну конфигурацию", function checkTags() {
  for (const page of PAGES) {
    const html = readPage(page);
    const head = html.match(/<head>([\s\S]*?)<\/head>/i)[1];
    const sources = Array.from(head.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi));
    const googleTags = sources.filter(function isGoogleTag(item) {
      return item[1].includes("googletagmanager.com/");
    });
    assert.equal(googleTags.length, 1, page + ": число загрузчиков");
    assert.equal(googleTags[0][1], "https://www.googletagmanager.com/gtag/js?id=" + ID, page);
    assert.match(googleTags[0][0], /\basync\b/, page);
    assert.equal(Array.from(html.matchAll(/gtag\(\s*['"]config['"]/g)).length, 1, page);
    assert.equal(html.includes("googletagmanager.com/gtm.js"), false, page);
    assert.doesNotMatch(html, /gtag\(\s*['"]event['"]\s*,\s*['"]page_view['"]/, page);
    const runtime = loadAnalytics(html, false);
    const commands = getCommands(runtime.context);
    assert.equal(commands.length, 2, page + ": только js, затем config до кликов");
    assert.equal(commands[0][0], "js", page);
    assert.deepEqual(commands[1], ["config", ID], page);
  }
});

test("Все Telegram/WhatsApp-ссылки отправляют ровно один messenger_click", function checkMessengers() {
  let telegram = 0;
  let whatsapp = 0;
  for (const page of PAGES) {
    const html = readPage(page);
    for (const attrs of getLinks(html)) {
      const url = attrs.href || "";
      if (!url.startsWith("https://t.me/") && !url.startsWith("https://wa.me/")) {
        continue;
      }
      const messenger = url.startsWith("https://t.me/") ? "telegram" : "whatsapp";
      assert.equal(attrs["data-event"], "messenger_click", page + ": " + url);
      assert.equal(attrs["data-messenger"], messenger, page);
      assert.equal(attrs["data-network"], undefined, page);
      for (const nested of [false, true]) {
        const runtime = loadAnalytics(html, false);
        const before = runtime.context.dataLayer.length;
        runtime.listeners.click({ target: makeTarget(attrs, nested) });
        const added = getCommands(runtime.context).slice(before);
        assert.deepEqual(added, [["event", "messenger_click", { messenger: messenger }]], page);
      }
      if (messenger === "telegram") {
        telegram += 1;
      } else {
        whatsapp += 1;
      }
    }
  }
  assert.equal(telegram, 11, "9 подвалов, thanks и контакты");
  assert.equal(whatsapp, 1, "Кнопка WhatsApp на странице контактов");
});

test("Instagram и VK сохраняют social_click и его параметры", function checkSocials() {
  let total = 0;
  for (const page of PAGES) {
    const html = readPage(page);
    for (const attrs of getLinks(html)) {
      if (!/^https:\/\/(?:www\.instagram\.com|vk\.com)\//.test(attrs.href || "")) {
        continue;
      }
      assert.equal(attrs["data-event"], "social_click", page);
      const runtime = loadAnalytics(html, false);
      const before = runtime.context.dataLayer.length;
      runtime.listeners.click({ target: makeTarget(attrs, true) });
      assert.deepEqual(getCommands(runtime.context).slice(before), [["event", "social_click", {
        network: attrs["data-network"], page_section: attrs["data-page-section"]
      }]], page);
      total += 1;
    }
  }
  assert.equal(total, 20, "По 2 ссылки в 9 подвалах и 2 на thanks");
});

test("Мессенджеры работают без sessionStorage и не передают лишние поля", function checkPrivacyAndStorage() {
  const runtime = loadAnalytics(readPage("contacts.html"), true);
  const before = runtime.context.dataLayer.length;
  const target = makeTarget({
    href: "https://t.me/zerno7_school",
    "data-event": "messenger_click",
    "data-messenger": "telegram",
    "data-network": "telegram",
    "data-page-section": "footer",
    "data-name": "TEST_ONLY",
    "data-phone": "TEST_ONLY",
    "data-email": "TEST_ONLY"
  }, true);
  runtime.listeners.click({ target: target });
  assert.deepEqual(getCommands(runtime.context).slice(before), [["event", "messenger_click", {
    messenger: "telegram"
  }]]);
  assert.deepEqual(runtime.storage, {});
});

test("Сбор 4 UTM и обычные клики не регрессировали", function checkUtmAndPlainClick() {
  const runtime = loadAnalytics(readPage("index.html"), false);
  assert.deepEqual(runtime.storage, {
    utm_source: "qa", utm_medium: "test", utm_campaign: "local", utm_content: "messenger"
  });
  const before = runtime.context.dataLayer.length;
  runtime.listeners.click({ target: makeTarget({ href: "index.html" }, false) });
  runtime.listeners.click({ target: null });
  assert.equal(runtime.context.dataLayer.length, before);
});

test("Прикладные вызовы событий находятся только в js/analytics.js", function checkSingleDispatcher() {
  const files = PAGES.map(function pagePath(name) { return path.join(ROOT, name); });
  for (const name of fs.readdirSync(path.join(ROOT, "js"))) {
    if (name.endsWith(".js") && name !== "analytics.js") {
      files.push(path.join(ROOT, "js", name));
    }
  }
  for (const filename of files) {
    assert.doesNotMatch(fs.readFileSync(filename, "utf8"), /gtag\(\s*['"]event['"]/, filename);
  }
});
