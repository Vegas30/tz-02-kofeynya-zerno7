/*
 * gallery.js — открытие фото галереи класса в окне просмотра.
 * Само событие gallery_view отправляет analytics.js по атрибуту data-event на кнопке фото,
 * здесь только показываем увеличенную картинку. Запускается после DOMContentLoaded.
 */

function initGallery() {
  var items = document.querySelectorAll(".gallery__item");
  var dialog = document.getElementById("gallery-dialog");
  if (!items.length || !dialog) {
    return;
  }

  var dialogImage = dialog.querySelector(".lightbox__image");
  var i;

  /* На каждую кнопку-фото вешаем открытие окна просмотра. */
  for (i = 0; i < items.length; i += 1) {
    items[i].addEventListener("click", function () {
      var image = this.querySelector("img");
      if (!image) {
        return;
      }
      dialogImage.src = image.getAttribute("src");
      dialogImage.alt = image.getAttribute("alt") || "";
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", initGallery);
