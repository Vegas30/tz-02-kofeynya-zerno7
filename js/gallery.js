/* Добавляет фотографии класса и подпись о том, что это иллюстрации. */
function renderGallery() {
  var target = document.querySelector("[data-gallery]");
  var captions = [
    "Учебный класс школы бариста: три профессиональные кофемашины и группа учеников",
    "Преподаватель показывает ученикам, как работать с кофемашиной",
    "Руки ученика трамбуют молотый кофе в холдере",
    "Ученик взбивает молоко в питчере паровым краном кофемашины",
    "Три чашки с рисунками на молочной пене: сердце, тюльпан и розетта",
    "Ученики пробуют кофе, приготовленный воронкой и в кемексе"
  ];
  var index;

  for (index = 0; index < captions.length; index += 1) {
    var figure = document.createElement("figure");
    var button = document.createElement("button");
    var image = document.createElement("img");
    var note = document.createElement("figcaption");

    button.type = "button";
    button.className = "gallery-photo";
    button.setAttribute("data-gallery-open", "");
    button.setAttribute("data-event", "gallery_view");
    button.setAttribute("data-photo-index", String(index + 1));
    image.src = "img/class-0" + (index + 1) + ".webp";
    image.alt = captions[index];
    image.loading = "lazy";
    note.textContent = "Иллюстрация. " + captions[index];
    button.appendChild(image);
    figure.appendChild(button);
    figure.appendChild(note);
    target.appendChild(figure);
  }
}

/* Открывает выбранное фото в диалоговом окне. */
function openGalleryPhoto(event) {
  var button = event.target.closest("[data-gallery-open]");
  var dialog = document.querySelector("[data-gallery-dialog]");

  if (!button) {
    return;
  }
  var photo = dialog.querySelector("img");
  photo.src = button.querySelector("img").src;
  photo.alt = button.querySelector("img").alt;
  dialog.showModal();
}

/* Закрывает фото по кнопке и по клику на подложку. */
function setupGalleryDialog() {
  var dialog = document.querySelector("[data-gallery-dialog]");
  var closeButton = dialog.querySelector("[data-gallery-close]");

  document.querySelector("[data-gallery]").addEventListener("click", openGalleryPhoto);
  closeButton.addEventListener("click", function () {
    dialog.close();
  });
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

document.addEventListener("DOMContentLoaded", function () {
  renderGallery();
  setupGalleryDialog();
});
