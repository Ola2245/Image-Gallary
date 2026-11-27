console.log("gallery.js is connected");

// ---------- STEP 2: CATEGORY FILTER ----------

// 1. Find the elements on the page
const chips  = document.querySelectorAll(".chip");
const photos = document.querySelectorAll(".photo");

// ---------- STEP 3: LIGHTBOX ----------

const lightbox  = document.getElementById("lightbox");
const lbImage   = document.getElementById("lb-image");
const lbCaption = document.getElementById("lb-caption");
const lbCount   = document.getElementById("lb-count");
const btnClose  = document.getElementById("lb-close");
const btnPrev   = document.getElementById("lb-prev");
const btnNext   = document.getElementById("lb-next");

let currentList  = [];
let currentIndex = 0;
let lastFocused  = null;

// Only the photos that are currently visible (respects the category filter)
function getVisiblePhotos() {
  return Array.from(photos).filter(function (photo) {
    return !photo.hidden;
  });
}

// Show the photo at a given position in the list
function showPhoto(index) {
  if (index < 0) {
    index = currentList.length - 1;
  }
  if (index >= currentList.length) {
    index = 0;
  }
  currentIndex = index;

  const img = currentList[currentIndex].querySelector("img");
  lbImage.src = img.src;
  lbImage.alt = img.alt;
  lbCaption.textContent = img.alt;
  lbCount.textContent = (currentIndex + 1) + " / " + currentList.length;
}

function openLightbox(photo) {
  currentList = getVisiblePhotos();
  lastFocused = document.activeElement;

  lightbox.hidden = false;
  document.body.style.overflow = "hidden";

  showPhoto(currentList.indexOf(photo));
  btnClose.focus();
}

function closeLightbox() {
  lightbox.hidden = true;
  lbImage.removeAttribute("src");
  document.body.style.overflow = "";

  if (lastFocused) {
    lastFocused.focus();
  }
}

// Click (or press Enter) on any photo to open it
photos.forEach(function (photo) {
  photo.setAttribute("tabindex", "0");

  photo.addEventListener("click", function () {
    openLightbox(photo);
  });

  photo.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      openLightbox(photo);
    }
  });
});

// Buttons
btnNext.addEventListener("click", function () {
  showPhoto(currentIndex + 1);
});

btnPrev.addEventListener("click", function () {
  showPhoto(currentIndex - 1);
});

btnClose.addEventListener("click", closeLightbox);

// Click on the dark background (not on the photo or buttons) closes it
lightbox.addEventListener("click", function (event) {
  if (event.target === lightbox) {
    closeLightbox();
  }
});

// Keyboard: Esc closes, arrows navigate
document.addEventListener("keydown", function (event) {
  if (lightbox.hidden) {
    return;
  }

  if (event.key === "Escape") {
    closeLightbox();
  } else if (event.key === "ArrowRight") {
    showPhoto(currentIndex + 1);
  } else if (event.key === "ArrowLeft") {
    showPhoto(currentIndex - 1);
  }
});

// ---------- STEP 2 + 4 + 5: FILTERS ----------

const grid        = document.getElementById("photo-grid");
const searchForm  = document.querySelector(".search");
const searchInput = document.getElementById("search-input");
const noResults   = document.getElementById("no-results");
const clearBtn    = document.getElementById("clear-filters");

// One place that remembers everything the visitor has chosen
const filters = {
  category: "all",
  search: "",
  license: "all",
  orientation: "all",
  sort: "relevance"
};

// Looks at ALL the choices together and shows/hides every photo
function applyFilters() {
  let shown = 0;
  const words = filters.search.toLowerCase().split(" ").filter(Boolean);

  photos.forEach(function (photo) {
    const img  = photo.querySelector("img");
    const text = (img.alt + " " + photo.dataset.category.split("-").join(" ")).toLowerCase();

    const categoryOk    = filters.category === "all" || photo.dataset.category === filters.category;
    const searchOk      = words.every(function (word) { return text.includes(word); });
    const licenseOk     = filters.license === "all" || (photo.dataset.license || "free") === filters.license;
    const orientationOk = filters.orientation === "all" || photo.dataset.orientation === filters.orientation;

    const match = categoryOk && searchOk && licenseOk && orientationOk;
    photo.hidden = !match;

    if (match) {
      shown++;
    }
  });

  noResults.hidden = shown > 0;
  console.log("Showing " + shown + " photos | category: " + filters.category +
              " | search: '" + filters.search + "' | license: " + filters.license +
              " | orientation: " + filters.orientation + " | sort: " + filters.sort);
}

// ----- Chips -----
chips.forEach(function (chip) {
  chip.addEventListener("click", function (event) {
    event.preventDefault();

    const wasActive = chip.classList.contains("active");

    chips.forEach(function (c) {
      c.classList.remove("active");
    });

    if (wasActive) {
      filters.category = "all";
    } else {
      chip.classList.add("active");
      filters.category = chip.dataset.category;
    }

    applyFilters();
  });
});

// ----- Search box -----
searchInput.addEventListener("input", function () {
  filters.search = searchInput.value.trim();
  applyFilters();
});

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  filters.search = searchInput.value.trim();
  applyFilters();
});

searchInput.addEventListener("focus", function () {
  searchInput.select();
});

// ----- Clear button: resets EVERYTHING -----
clearBtn.addEventListener("click", function () {
  filters.category = "all";
  filters.search = "";
  filters.license = "all";
  filters.orientation = "all";
  filters.sort = "relevance";
  searchInput.value = "";

  chips.forEach(function (c) {
    c.classList.remove("active");
  });

  resetDropdowns();
  applySort();
  applyFilters();
});

// ----- Safety check: every category should have exactly 5 photos -----
chips.forEach(function (chip) {
  const category = chip.dataset.category;
  const total = document.querySelectorAll('.photo[data-category="' + category + '"]').length;
  if (total !== 5) {
    console.warn("Problem: '" + category + "' has " + total + " photos, expected 5");
  }
});

// ---------- STEP 5: DROPDOWNS (License, Orientation, Sort) ----------

const dropdowns     = document.querySelectorAll(".dropdown");
const originalOrder = Array.from(photos);

// --- Orientation: measure each image once, then store the result on its <figure> ---
function detectOrientation(photo) {
  const img   = photo.querySelector("img");
  const probe = new Image();

  probe.onload = function () {
    const ratio = probe.naturalWidth / probe.naturalHeight;

    if (ratio > 1.05) {
      photo.dataset.orientation = "landscape";
    } else if (ratio < 0.95) {
      photo.dataset.orientation = "portrait";
    } else {
      photo.dataset.orientation = "square";
    }

    if (filters.orientation !== "all") {
      applyFilters();
    }
  };

  probe.src = img.src;
}

photos.forEach(detectOrientation);

// --- Sort: reorder the <figure> elements inside the grid ---
function applySort() {
  const list = originalOrder.slice();

  function titleOf(photo) {
    return photo.querySelector("img").alt;
  }

  if (filters.sort === "az") {
    list.sort(function (a, b) {
      return titleOf(a).localeCompare(titleOf(b), undefined, { numeric: true });
    });
  } else if (filters.sort === "za") {
    list.sort(function (a, b) {
      return titleOf(b).localeCompare(titleOf(a), undefined, { numeric: true });
    });
  }

  list.forEach(function (photo) {
    grid.appendChild(photo);
  });
}

// --- Dropdown menus ---
function closeAllMenus() {
  dropdowns.forEach(function (dd) {
    dd.querySelector(".menu").hidden = true;
    dd.querySelector(".filter-btn").setAttribute("aria-expanded", "false");
  });
}

function setDropdown(dd, value) {
  let chosenText = "";

  dd.querySelectorAll(".menu-item").forEach(function (item) {
    const isChosen = item.dataset.value === value;
    item.classList.toggle("selected", isChosen);
    if (isChosen) {
      chosenText = item.textContent;
    }
  });

  const isDefault = value === dd.dataset.default;
  dd.querySelector(".filter-label").textContent = isDefault ? dd.dataset.defaultLabel : dd.dataset.prefix + chosenText;
  dd.querySelector(".filter-btn").classList.toggle("is-set", !isDefault);
}

function resetDropdowns() {
  dropdowns.forEach(function (dd) {
    setDropdown(dd, dd.dataset.default);
  });
}

dropdowns.forEach(function (dd) {
  const button = dd.querySelector(".filter-btn");
  const menu   = dd.querySelector(".menu");

  button.addEventListener("click", function (event) {
    event.stopPropagation();
    const wasOpen = !menu.hidden;

    closeAllMenus();

    if (!wasOpen) {
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
    }
  });

  dd.querySelectorAll(".menu-item").forEach(function (item) {
    item.addEventListener("click", function () {
      const value = item.dataset.value;

      filters[dd.dataset.filter] = value;
      setDropdown(dd, value);
      closeAllMenus();
      button.focus();

      if (dd.dataset.filter === "sort") {
        applySort();
      }
      applyFilters();
    });
  });
});

// Click anywhere else, or press Esc, to close open menus
document.addEventListener("click", closeAllMenus);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeAllMenus();
  }
});