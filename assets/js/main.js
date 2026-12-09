"use strict";

const header = document.querySelector(".store-header");
const countdown = document.querySelector(".offer-countdown");
const countdownStatus = document.querySelector("#offer-ended");
const offerButton = document.querySelector(".spring-offer__button");
const offerEndsAt = Date.parse(countdown.dataset.endsAt);

const countdownUnits = [
  { name: "days", length: 86_400 },
  { name: "hours", length: 3_600 },
  { name: "minutes", length: 60 },
  { name: "seconds", length: 1 },
].map((unit) => ({
  ...unit,
  output: countdown.querySelector(`[data-unit="${unit.name}"]`),
}));

function updateCountdown() {
  let remainingSeconds = Math.ceil((offerEndsAt - Date.now()) / 1_000);

  if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0) {
    countdown.hidden = true;
    countdownStatus.hidden = false;
    offerButton.hidden = true;
    return;
  }

  for (const { length, output } of countdownUnits) {
    const value = Math.floor(remainingSeconds / length);
    output.textContent = String(value).padStart(2, "0");
    remainingSeconds %= length;
  }

  window.setTimeout(updateCountdown, 1_000);
}

updateCountdown();

const preferences = {
  currency: {
    label: "Currency",
    key: "paw-pantry.currency",
    fallback: "USD",
    options: {
      USD: { label: "USD" },
      BDT: { label: "BDT" },
    },
  },
  language: {
    label: "Language",
    key: "paw-pantry.language",
    fallback: "en",
    options: {
      en: { label: "English", short: "Eng", flag: "flag-us.svg" },
      bn: { label: "Bangla", short: "বাংলা", flag: "flag-bd.svg" },
    },
  },
};

function setPreference(name, value, save = false) {
  const preference = preferences[name];
  if (!preference) return;

  const selected = Object.hasOwn(preference.options, value)
    ? value
    : preference.fallback;

  const option = preference.options[selected];
  const control = header.querySelector(`[data-preference-label="${name}"]`);
  const flag = control.querySelector("[data-preference-flag]");

  control.querySelector("[data-preference-value]").textContent =
    option.short ?? option.label;

  control.setAttribute("aria-label", `${preference.label}, ${option.label}`);

  if (flag) {
    flag.src = `assets/icons/${option.flag}`;
  }

  header.querySelectorAll(`[data-preference="${name}"]`).forEach((button) => {
    const isSelected = button.dataset.value === selected;
    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });

  if (!save) return;

  try {
    window.localStorage.setItem(preference.key, selected);
  } catch {
    
  }

  document.dispatchEvent(new CustomEvent("petshop:preference-change", {
    detail: { name, value: selected },
  }));
}

for (const [name, preference] of Object.entries(preferences)) {
  let savedValue = preference.fallback;

  try {
    savedValue = window.localStorage.getItem(preference.key) ?? savedValue;
  } catch {
    
  }

  setPreference(name, savedValue);
}

header.addEventListener("click", (event) => {
  const option = event.target.closest("[data-preference]");

  if (option) {
    setPreference(option.dataset.preference, option.dataset.value, true);
  }
});

const storeMenu = document.querySelector("#store-menu");
const menuButton = document.querySelector(".store-menu-button");
const dialog = document.querySelector("#header-action-dialog");
const dialogTitle = document.querySelector("#header-action-title");
const dialogText = document.querySelector("#header-action-text");
const searchForm = document.querySelector("#store-search");
const searchInput = document.querySelector("#store-search-input");

const headerActions = {
  "spring-offer": ["Spring Sale", "Spring sale products will appear when the catalog is connected."],
  sell: ["Sell on Paw Pantry", "Seller enquiries will open here when the contact section is connected."],
  "order-tracking": ["Order Tracking", "Tracking will be available when the order service is connected."],
  "recently-viewed": ["Recently Viewed", "Products you open will appear here."],
  compare: ["Compare products", "Choose products from the catalog to compare them here."],
  wishlist: ["Wishlist", "Products you save will appear here."],
  account: ["Account", "Sign in and create an account here when authentication is connected."],
  cart: ["Shopping cart", "Your cart is empty."],
  catalog: ["Products", "The product catalog is coming in the next sections."],
  blog: ["Blog", "Store articles will appear in the blog section."],
  "best-sellers": ["Best Sellers", "Best sellers will appear when the catalog is connected."],
};

let returnFocus;

dialog.addEventListener("hidden.bs.modal", () => {
  returnFocus?.focus();
});

function openHeaderAction(action, value, trigger) {
  // Catalog and account modules dialog
  const showPreview = document.dispatchEvent(new CustomEvent("petshop:header-action", {
    cancelable: true,
    detail: { action, value, trigger },
  }));

  if (!showPreview) return;

  let content = headerActions[action];

  if (action === "search") {
    content = [
      `Search for “${value}”`,
      "Results will appear when the product catalog is connected.",
    ];
  }

  if (action === "category") {
    content = [
      value,
      "Products in this category will appear when the catalog is connected.",
    ];
  }

  if (!content) return;

  const [title, message] = content;
  dialogTitle.textContent = title;
  dialogText.textContent = message;

  returnFocus = trigger;
  bootstrap.Modal.getOrCreateInstance(dialog).show();
}

function handleActionClick(event) {
  const control = event.target.closest("[data-shop-action]");
  if (!control) return;

  const { shopAction, value } = control.dataset;

  if (storeMenu.contains(control)) {
    storeMenu.addEventListener("hidden.bs.offcanvas", () => {
      openHeaderAction(shopAction, value, menuButton);
    }, { once: true });

    bootstrap.Offcanvas.getOrCreateInstance(storeMenu).hide();
    return;
  }

  const toggle = control.closest(".dropdown")?.querySelector('[data-bs-toggle="dropdown"]');
  openHeaderAction(shopAction, value, toggle ?? control);
}

header.addEventListener("click", handleActionClick);
storeMenu.addEventListener("click", handleActionClick);

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const query = searchInput.value.trim();

  if (!query) {
    searchInput.setCustomValidity("Enter a product name to search.");
    searchInput.reportValidity();
    return;
  }

  openHeaderAction("search", query, searchInput);
});

searchInput.addEventListener("input", () => {
  searchInput.setCustomValidity("");
});



// Hero Carousel and Promotion Actions 

const heroSection = document.querySelector(".shop-hero");
const heroCarousel = document.querySelector("#shop-hero-carousel");

if (heroSection && heroCarousel) {
  const slides = Array.from(heroCarousel.querySelectorAll(".carousel-item"));
  const slideCount = heroCarousel.querySelector("[data-hero-count]");

  function updateHeroSlideCount(index) {
    slideCount.textContent = `${index + 1} / ${slides.length}`;
  }

  const activeSlide = heroCarousel.querySelector(".carousel-item.active");
  updateHeroSlideCount(Math.max(0, slides.indexOf(activeSlide)));

  bootstrap.Carousel.getOrCreateInstance(heroCarousel, {
    interval: false,
    ride: false,
    touch: true,
    wrap: true,
  });

  heroCarousel.addEventListener("slid.bs.carousel", (event) => {
    updateHeroSlideCount(event.to);
  });

  heroSection.addEventListener("click", handleActionClick);
}