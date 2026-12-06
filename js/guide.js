/*
 * Страница гида по латте-арту: копирование промокода LATTE10.
 */
function copyTextFallback(text) {
  var area = document.createElement("textarea");
  var ok = false;

  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();

  try {
    ok = document.execCommand("copy");
  } catch (err) {
    ok = false;
  }

  document.body.removeChild(area);
  return ok;
}

/* Показывает пользователю результат копирования промокода */
function showCopyStatus(statusEl, message) {
  if (statusEl) {
    statusEl.textContent = message;
  }
}

/* Подключает кнопку «Скопировать» для промокода на странице гида */
function initPromoCopy() {
  var button = document.getElementById("promo-copy-btn");
  var codeEl = document.getElementById("promo-code");
  var statusEl = document.getElementById("promo-copy-status");
  var code;

  if (!button || !codeEl) {
    return;
  }

  code = (window.ZERNO && window.ZERNO.promo && window.ZERNO.promo.latteArt && window.ZERNO.promo.latteArt.code) || codeEl.textContent.trim();

  button.addEventListener("click", function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () {
        showCopyStatus(statusEl, "Промокод " + code + " скопирован.");
      }, function () {
        if (copyTextFallback(code)) {
          showCopyStatus(statusEl, "Промокод " + code + " скопирован.");
        } else {
          showCopyStatus(statusEl, "Выделите и скопируйте код вручную: " + code);
        }
      });
      return;
    }

    if (copyTextFallback(code)) {
      showCopyStatus(statusEl, "Промокод " + code + " скопирован.");
    } else {
      showCopyStatus(statusEl, "Выделите и скопируйте код вручную: " + code);
    }
  });
}

document.addEventListener("DOMContentLoaded", initPromoCopy);
