/*
 * Страница благодарности: показ номера заявки из ?request_id=
 * или понятного сообщения, если параметр не передан.
 */

/* Извлекает и очищает номер заявки из строки параметров адреса */
function getRequestIdFromUrl() {
  var params = new URLSearchParams(window.location.search);
  var rawId = params.get("request_id");
  var cleanId;

  if (!rawId) {
    return "";
  }

  cleanId = rawId.trim().slice(0, 64);
  return cleanId;
}

/* Показывает номер заявки либо предупреждение со ссылкой на форму */
function initThanksPage() {
  var idBox = document.getElementById("thanks-id-box");
  var idValue = document.getElementById("thanks-request-id");
  var missingBox = document.getElementById("thanks-missing");
  var requestId;

  if (!idBox || !idValue || !missingBox) {
    return;
  }

  requestId = getRequestIdFromUrl();
  if (requestId) {
    idValue.textContent = requestId;
    idBox.hidden = false;
    missingBox.hidden = true;
  } else {
    idValue.textContent = "";
    idBox.hidden = true;
    missingBox.hidden = false;
  }
}

document.addEventListener("DOMContentLoaded", initThanksPage);
