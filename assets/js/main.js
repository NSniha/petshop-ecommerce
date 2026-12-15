"use strict";

// Header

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
  } catch {}

  document.dispatchEvent(new CustomEvent("petshop:preference-change", {
    detail: { name, value: selected },
  }));
}

for (const [name, preference] of Object.entries(preferences)) {
  let savedValue = preference.fallback;

  try {
    savedValue = window.localStorage.getItem(preference.key) ?? savedValue;
  } catch {}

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

// Hero Carousel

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

// Pet Category Filters

(() => {
  const section = document.querySelector(".pet-categories");
  if (!section) return;

  const buttons = [...section.querySelectorAll("[data-pet-category]")];
  const status = section.querySelector("[data-category-status]");

  function selectCategory(category, trigger) {
    const selected = buttons.find((button) => button.dataset.petCategory === category);
    if (!selected) return false;

    const showAll = category === "all";

    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button === selected));
    }

    const catalog = document.querySelector("#shop-products");
    const products = catalog?.querySelectorAll("[data-product-category]") ?? [];
    let visibleCount = 0;

    for (const product of products) {
      const productCategory = product.dataset.productCategory.trim().toLowerCase();
      const matches = showAll || productCategory === category;

      product.toggleAttribute("data-category-filtered-out", !matches);
      if (matches) visibleCount += 1;
    }

    const label = selected.textContent.trim();

    if (products.length === 0) {
      status.textContent = showAll ? "Showing all categories." : `${label} food selected.`;
    } else if (visibleCount === 0) {
      status.textContent = `No ${label.toLowerCase()} food is available right now.`;
    } else {
      const noun = visibleCount === 1 ? "product" : "products";
      status.textContent = showAll
        ? `Showing all ${visibleCount} ${noun}.`
        : `Showing ${visibleCount} ${label.toLowerCase()} food ${noun}.`;
    }

    if (visibleCount > 0) {
      catalog.scrollIntoView({ block: "start" });
    } else if (trigger && !section.contains(trigger)) {
      section.scrollIntoView({ block: "start" });
    }

    return true;
  }

  section.addEventListener("click", (event) => {
    const button = event.target.closest("[data-pet-category]");
    if (button) selectCategory(button.dataset.petCategory, button);
  });

  document.addEventListener("petshop:header-action", (event) => {
    const { action, value, trigger } = event.detail;

    if (action !== "category" && action !== "catalog") return;

    const category = action === "catalog" ? "all" : String(value).trim().toLowerCase();

    if (selectCategory(category, trigger)) {
      event.preventDefault();
    }
  });
})();

// Hand-Picked Foods

(() => {
  const section = document.querySelector("#shop-products");
  if (!section) return;

  const products = [
    {
      id: "nekko-kitten",
      name: "Nekko Kitten Tuna Pouch",
      category: "cat",
      image: "nekko-kitten.png",
      price: 35900,
      rating: 4,
      reviews: 5,
      stock: 12,
      tags: ["Free Shipping", "Free Gift"],
      description: "Tuna wet food in a single-serve pouch for kittens.",
    },
    {
      id: "meo-delite",
      name: "Me-O Delite Chicken Wet Food",
      category: "cat",
      image: "me-o-delite.png",
      price: 57900,
      oldPrice: 61900,
      rating: 5,
      reviews: 152,
      stock: 8,
      tags: ["Free Shipping"],
      description: "Chicken wet food in an easy-to-serve pouch for cats.",
    },
    {
      id: "drools-kitten",
      name: "Drools Kitten Chicken Formula (400g)",
      category: "cat",
      image: "drools-kitten.png",
      price: 172900,
      oldPrice: 211900,
      rating: 4.5,
      reviews: 8,
      stock: 0,
      tags: ["Free Shipping"],
      description: "A 400g bag of chicken-flavored dry kitten food.",
    },
    {
      id: "spectrum-starter",
      name: "Spectrum Starter Dry Food",
      category: "dog",
      image: "spectrum-starter.png",
      price: 97900,
      maxPrice: 125900,
      availability: "preorder",
      tags: ["$2.98 Shipping"],
      description: "Starter dry food for dogs. Contact the store for available sizes and pre-order dates.",
    },
    {
      id: "pedigree-beef",
      name: "Pedigree Beef Dry Dog Food (500g)",
      category: "dog",
      image: "pedigree-beef.png",
      price: 900,
      oldPrice: 1200,
      rating: 5,
      reviews: 9,
      availability: "contact",
      tags: ["$3.98 Shipping"],
      description: "A 500g bag of beef-flavored dry dog food. Ask the store about availability.",
    },
    {
      id: "parrot-seed",
      name: "Daily Parrot Seed Mix (500g)",
      category: "parrot",
      image: "parrot-seed.png",
      price: 1590,
      rating: 4,
      reviews: 12,
      stock: 6,
      tags: ["Free Shipping"],
      description: "A blend of seeds and grains for pet parrots.",
    },
    {
      id: "fish-flakes",
      name: "Tropical Fish Flakes (100g)",
      category: "fish",
      image: "fish-flakes.png",
      price: 850,
      rating: 4.5,
      reviews: 14,
      stock: 10,
      tags: ["Free Shipping"],
      description: "Flake food for tropical aquarium fish.",
    },
  ];

  // Flash Sale Products

  const flashSaleProducts = [
    {
      id: "flash-focus-puppy",
      name: "Focus Puppy Dry Food (2kg)",
      category: "dog",
      image: "flash-focus-puppy.png",
      price: 35900,
      rating: 4,
      reviews: 5,
      stock: 12,
      tags: ["Free Shipping", "Free Gift"],
      description: "Dry puppy food in a 2kg bag.",
    },
    {
      id: "flash-pedigree-adult",
      name: "Pedigree Adult Chicken Dry Food",
      category: "dog",
      image: "flash-pedigree-adult.png",
      price: 57900,
      oldPrice: 67900,
      rating: 5,
      reviews: 152,
      stock: 8,
      tags: ["Free Shipping"],
      description: "Chicken-flavored dry food for adult dogs.",
    },
    {
      id: "flash-chicken-can",
      name: "Chicken Wet Dog Food (400g)",
      category: "dog",
      image: "flash-chicken-can.png",
      price: 172900,
      oldPrice: 211900,
      stock: 6,
      tags: ["Free Shipping"],
      description: "Chicken wet dog food in a 400g can.",
    },
    {
      id: "flash-puppy-rice",
      name: "Chicken & Rice Puppy Food",
      category: "dog",
      image: "flash-puppy-rice.png",
      price: 97900,
      maxPrice: 125900,
      availability: "preorder",
      tags: ["$2.98 Shipping"],
      description: "Contact the store for pre-order dates and available pack sizes.",
    },
    {
      id: "flash-focus-starter",
      name: "Focus Puppy Dry Food (Starter Pack)",
      category: "dog",
      image: "flash-focus-puppy.png",
      price: 1500,
      oldPrice: 2500,
      rating: 4.5,
      reviews: 18,
      stock: 7,
      tags: ["Free Shipping"],
      description: "A smaller starter pack of Focus Puppy Dry Food.",
    },
  ];

  products.push(...flashSaleProducts);

  const track = section.querySelector("#featured-product-track");
  const viewAll = section.querySelector("[data-featured-view-all]");
  const viewLabel = section.querySelector("[data-featured-view-label]");
  const emptyMessage = section.querySelector("[data-featured-empty]");
  const status = section.querySelector("[data-featured-status]");
  const arrows = [...section.querySelectorAll("[data-featured-slide]")];
  const cardTemplate = document.querySelector("#featured-product-template");
  const detailsTemplate = document.querySelector("#featured-details-template");
  const dialog = document.querySelector("#featured-shop-dialog");
  const dialogTitle = dialog.querySelector("#featured-dialog-title");
  const dialogBody = dialog.querySelector("[data-featured-dialog-body]");
  const modal = bootstrap.Modal.getOrCreateInstance(dialog);

  const productsById = new Map(products.map((product) => [product.id, product]));
  const cards = new Map();
  const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  });

  let searchQuery = "";
  let lastDialogTrigger = null;

  // Wishlist and Cart Storage

  function readStorage(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  const savedWishlist = readStorage("paw-pantry.wishlist", []);
  const savedCart = readStorage("paw-pantry.cart", {});

  const wishlist = new Set(
    Array.isArray(savedWishlist)
      ? savedWishlist.filter((id) => productsById.has(id))
      : []
  );

  const cart = new Map();

  for (const product of products) {
    const quantity = savedCart?.[product.id];

    if (product.stock > 0 && Number.isInteger(quantity) && quantity > 0) {
      cart.set(product.id, Math.min(quantity, product.stock));
    }
  }

  const money = (cents) => currency.format(cents / 100);
  const imagePath = (product) => `assets/images/products/${product.image}`;

  function productPrice(product) {
    return product.maxPrice
      ? `${money(product.price)} – ${money(product.maxPrice)}`
      : money(product.price);
  }

  function setAvailability(element, product) {
    const states = {
      available: "In stock",
      "sold-out": "Out of stock",
      preorder: "Pre-order",
      contact: "Contact",
    };

    const state = product.availability ?? (product.stock > 0 ? "available" : "sold-out");

    element.dataset.stock = state;
    element.textContent = states[state];
  }

  function updateWishlistButton(product, button) {
    const isSaved = wishlist.has(product.id);

    button.setAttribute("aria-pressed", String(isSaved));
    button.setAttribute("aria-label", `Wishlist for ${product.name}`);
  }

  function updateCartCount() {
    const count = [...cart.values()].reduce((total, quantity) => total + quantity, 0);
    const badge = document.querySelector("#cart-count");

    if (badge) {
      badge.textContent = String(count);
      badge.closest("button")?.setAttribute(
        "aria-label",
        `Cart, ${count} ${count === 1 ? "item" : "items"}`
      );
    }
  }

  function setCartQuantity(product, quantity) {
    const stock = product.stock ?? 0;
    const nextQuantity = Math.max(0, Math.min(quantity, stock));

    if (nextQuantity > 0) {
      cart.set(product.id, nextQuantity);
    } else {
      cart.delete(product.id);
    }

    writeStorage("paw-pantry.cart", Object.fromEntries(cart));
    updateCartCount();
  }

  // Product Cards

  for (const product of products) {
    const card = cardTemplate.content.firstElementChild.cloneNode(true);

    card.dataset.productId = product.id;
    card.dataset.productCategory = product.category;

    const image = card.querySelector(".featured-product__photo img");
    image.src = imagePath(product);

    card.querySelector(".featured-product__photo").setAttribute("aria-label", `View ${product.name}`);
    card.querySelector(".featured-product__title button").textContent = product.name;
    card.querySelector("[data-product-price]").textContent = productPrice(product);

    if (product.oldPrice > product.price) {
      const oldPrice = card.querySelector("[data-product-old-price]");
      const saving = card.querySelector("[data-product-saving]");

      oldPrice.textContent = money(product.oldPrice);
      oldPrice.hidden = false;
      saving.querySelector("strong").textContent = money(product.oldPrice - product.price);
      saving.hidden = false;
      card.querySelector(".featured-product__price").classList.add("is-discounted");
    }

    if (product.rating) {
      const rating = card.querySelector("[data-product-rating]");

      rating.style.setProperty("--rating-fill", `${product.rating * 20}%`);
      rating.setAttribute("aria-label", `${product.rating} out of 5 stars`);
      card.querySelector("[data-product-reviews]").textContent = `(${product.reviews})`;
    } else {
      card.querySelector("[data-rating-row]").hidden = true;
    }

    const tags = card.querySelector("[data-product-tags]");

    for (const text of product.tags) {
      const tag = document.createElement("li");
      tag.textContent = text;

      if (text === "Free Shipping") tag.dataset.tone = "green";
      if (text === "Free Gift") tag.dataset.tone = "red";

      tags.append(tag);
    }

    setAvailability(card.querySelector("[data-product-availability]"), product);
    updateWishlistButton(product, card.querySelector("[data-product-wishlist]"));

    cards.set(product.id, card);
    track.append(card);
  }

  // Carousel and Filters

  function visibleCards() {
    return [...cards.values()].filter((card) =>
      !card.hidden && !card.hasAttribute("data-category-filtered-out")
    );
  }

  function updateNavigation() {
    const expanded = track.classList.contains("is-expanded");
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);

    for (const arrow of arrows) {
      arrow.hidden = expanded || maxScroll < 2;
    }

    arrows[0].disabled = track.scrollLeft <= 1;
    arrows[1].disabled = track.scrollLeft >= maxScroll - 1;
  }

  function updateResults() {
    const hasResults = visibleCards().length > 0;

    emptyMessage.hidden = hasResults;
    emptyMessage.textContent = searchQuery
      ? `No products found for “${searchQuery}”.`
      : "No hand-picked products in this category.";

    updateNavigation();
  }

  function filterBySearch(value = "") {
    searchQuery = String(value).trim();
    const normalizedQuery = searchQuery.toLowerCase();

    for (const product of products) {
      const searchableText = `${product.name} ${product.category} ${product.description}`.toLowerCase();
      cards.get(product.id).hidden = !searchableText.includes(normalizedQuery);
    }

    track.scrollLeft = 0;
    updateResults();
  }

  for (const arrow of arrows) {
    arrow.addEventListener("click", () => {
      const firstCard = visibleCards()[0];
      if (!firstCard) return;

      const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
      const step = firstCard.getBoundingClientRect().width + gap;
      const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

      track.scrollBy({
        left: step * Number(arrow.dataset.featuredSlide),
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });
  }

  track.addEventListener("scroll", updateNavigation, { passive: true });
  new ResizeObserver(updateNavigation).observe(track);

  new MutationObserver(() => {
    track.scrollLeft = 0;
    updateResults();
  }).observe(track, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-category-filtered-out"],
  });

  viewAll.addEventListener("click", () => {
    const expanded = track.classList.toggle("is-expanded");

    viewAll.setAttribute("aria-expanded", String(expanded));
    viewLabel.textContent = expanded ? "Show Less" : "View All";

    if (expanded) {
      filterBySearch();
      document.querySelector('.pet-categories [data-pet-category="all"]')?.click();
    }

    track.scrollLeft = 0;
    updateResults();
  });

  document.querySelector(".pet-categories")?.addEventListener("click", (event) => {
    if (event.target.closest("[data-pet-category]")) filterBySearch();
  });

  // Product Details

  function showDialog(title, content, trigger) {
    dialogTitle.textContent = title;
    dialogBody.replaceChildren(content);

    if (!dialog.classList.contains("show")) {
      lastDialogTrigger = trigger;
      modal.show();
    }
  }

  dialog.addEventListener("hidden.bs.modal", () => {
    lastDialogTrigger?.focus();
  });

  function showProduct(product, trigger) {
    const details = detailsTemplate.content.firstElementChild.cloneNode(true);
    const image = details.querySelector("img");
    const addButton = details.querySelector("[data-detail-add]");
    const contact = details.querySelector("[data-detail-contact]");
    const feedback = details.querySelector("[data-detail-feedback]");

    image.src = imagePath(product);
    image.alt = product.name;
    details.querySelector("[data-detail-description]").textContent = product.description;
    details.querySelector("[data-detail-price]").textContent = productPrice(product);
    setAvailability(details.querySelector("[data-detail-availability]"), product);

    if (product.stock > 0) {
      addButton.hidden = false;
      addButton.disabled = (cart.get(product.id) ?? 0) >= product.stock;

      if (addButton.disabled) feedback.textContent = "All available stock is already in your cart.";

      addButton.addEventListener("click", () => {
        const quantity = cart.get(product.id) ?? 0;
        if (quantity >= product.stock) return;

        setCartQuantity(product, quantity + 1);
        addButton.disabled = quantity + 1 >= product.stock;
        feedback.textContent = `${product.name} added to your cart.`;
      });
    }

    if (product.availability === "contact" || product.availability === "preorder") {
      const hotline = document.querySelector(".store-hotline[href^='tel:']");

      if (hotline) {
        contact.href = hotline.href;
        contact.hidden = false;
      }
    }

    showDialog(product.name, details, trigger);
  }

  track.addEventListener("click", (event) => {
    const button = event.target.closest("[data-product-details], [data-product-wishlist]");
    if (!button) return;

    const card = button.closest("[data-product-id]");
    const product = productsById.get(card.dataset.productId);

    if (button.hasAttribute("data-product-details")) {
      showProduct(product, button);
      return;
    }

    if (wishlist.has(product.id)) {
      wishlist.delete(product.id);
      status.textContent = `${product.name} removed from your wishlist.`;
    } else {
      wishlist.add(product.id);
      status.textContent = `${product.name} added to your wishlist.`;
    }

    writeStorage("paw-pantry.wishlist", [...wishlist]);
    updateWishlistButton(product, button);
  });

  // Wishlist and Cart Dialogs

  function showShoppingList(type, trigger) {
    const isCart = type === "cart";
    const ids = isCart ? [...cart.keys()] : [...wishlist];
    const content = document.createDocumentFragment();
    const title = isCart ? "Shopping Cart" : "Wishlist";

    if (ids.length === 0) {
      const message = document.createElement("p");
      message.className = "mb-0";
      message.textContent = `Your ${isCart ? "cart" : "wishlist"} is empty.`;
      content.append(message);
      showDialog(title, content, trigger);
      return;
    }

    const list = document.createElement("ul");
    list.className = "featured-dialog-list";
    let subtotal = 0;

    for (const id of ids) {
      const product = productsById.get(id);
      const item = document.createElement("li");
      const label = document.createElement("span");
      const action = document.createElement("button");

      action.type = "button";
      action.className = "btn btn-sm btn-outline-secondary";

      if (isCart) {
        const quantity = cart.get(id);
        subtotal += quantity * product.price;
        label.textContent = `${product.name} × ${quantity} · ${money(quantity * product.price)}`;
        action.textContent = quantity > 1 ? "Remove One" : "Remove";

        action.addEventListener("click", () => {
          setCartQuantity(product, quantity - 1);
          refreshShoppingList(type);
        });
      } else {
        label.textContent = `${product.name} · ${productPrice(product)}`;
        action.textContent = "Remove";

        action.addEventListener("click", () => {
          wishlist.delete(id);
          writeStorage("paw-pantry.wishlist", [...wishlist]);
          updateWishlistButton(product, cards.get(id).querySelector("[data-product-wishlist]"));
          refreshShoppingList(type);
        });
      }

      action.setAttribute("aria-label", `${action.textContent} ${product.name}`);
      item.append(label, action);
      list.append(item);
    }

    content.append(list);

    if (isCart) {
      const total = document.createElement("p");
      total.className = "mt-3 mb-0 fw-semibold";
      total.textContent = `Subtotal: ${money(subtotal)}`;
      content.append(total);
    }

    showDialog(title, content, trigger);
  }

  function refreshShoppingList(type) {
    showShoppingList(type);
    const focusTarget = dialogBody.querySelector("button") ?? dialog.querySelector("[data-bs-dismiss]");
    focusTarget.focus();
  }

  document.addEventListener("petshop:header-action", (event) => {
    const { action, value, trigger } = event.detail;

    if (action === "wishlist" || action === "cart") {
      event.preventDefault();
      showShoppingList(action, trigger);
    }

    if (action === "search") {
      event.preventDefault();
      document.querySelector('.pet-categories [data-pet-category="all"]')?.click();
      filterBySearch(value);
      status.textContent = `${visibleCards().length} products found.`;
      section.scrollIntoView({ block: "start" });
    }

    if (action === "category" || action === "catalog") {
      filterBySearch();
    }
  });

  // Flash Sale

  const flashSection = document.querySelector(".flash-sale");

  if (flashSection) {
    const flashGrid = flashSection.querySelector("#flash-sale-products");
    const flashFilters = [...flashSection.querySelectorAll("[data-flash-filter]")];
    const flashEmpty = flashSection.querySelector("[data-flash-empty]");
    const flashStatus = flashSection.querySelector("[data-flash-status]");

    const flashGroups = {
      discount: flashSaleProducts.filter((product) =>
        product.oldPrice > product.price &&
        (product.oldPrice - product.price) * 100 >= product.oldPrice * 40
      ),
      christmas: [
        flashSaleProducts[1],
        flashSaleProducts[2],
        flashSaleProducts[4],
      ],
      featured: flashSaleProducts.slice(0, 4),
      best: [...flashSaleProducts]
        .sort((first, second) => (second.reviews ?? 0) - (first.reviews ?? 0))
        .slice(0, 4),
      recent: [...flashSaleProducts].reverse().slice(0, 4),
    };

    function renderFlashSale(filter, announce = false) {
      const saleProducts = flashGroups[filter];
      const fragment = document.createDocumentFragment();

      for (const product of saleProducts) {
        const card = cards.get(product.id).cloneNode(true);

        card.hidden = false;
        card.removeAttribute("data-category-filtered-out");
        updateWishlistButton(product, card.querySelector("[data-product-wishlist]"));
        fragment.append(card);
      }

      flashGrid.replaceChildren(fragment);
      flashEmpty.hidden = saleProducts.length > 0;

      for (const button of flashFilters) {
        button.setAttribute("aria-pressed", String(button.dataset.flashFilter === filter));
      }

      if (announce) {
        const activeButton = flashFilters.find((button) => button.dataset.flashFilter === filter);
        const count = saleProducts.length;
        flashStatus.textContent = `${activeButton.textContent.trim()}: ${count} ${count === 1 ? "product" : "products"}.`;
      }
    }

    for (const button of flashFilters) {
      button.addEventListener("click", () => {
        renderFlashSale(button.dataset.flashFilter, true);
      });
    }

    flashGrid.addEventListener("click", (event) => {
      const button = event.target.closest("[data-product-details], [data-product-wishlist]");
      if (!button) return;

      const card = button.closest("[data-product-id]");
      const product = productsById.get(card.dataset.productId);

      if (button.hasAttribute("data-product-details")) {
        showProduct(product, button);
        return;
      }

      cards.get(product.id).querySelector("[data-product-wishlist]").click();
      updateWishlistButton(product, button);

      flashStatus.textContent = wishlist.has(product.id)
        ? `${product.name} added to your wishlist.`
        : `${product.name} removed from your wishlist.`;
    });

    new MutationObserver((changes) => {
      for (const { target } of changes) {
        if (!target.hasAttribute("data-product-wishlist")) continue;

        const productId = target.closest("[data-product-id]").dataset.productId;
        const flashCard = flashGrid.querySelector(`[data-product-id="${CSS.escape(productId)}"]`);

        if (flashCard) {
          updateWishlistButton(
            productsById.get(productId),
            flashCard.querySelector("[data-product-wishlist]")
          );
        }
      }
    }).observe(track, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-pressed"],
    });

    renderFlashSale("featured");

    // Newsletter

    const newsletterForm = flashSection.querySelector("#flash-newsletter-form");
    const emailInput = newsletterForm.elements.email;
    const subscribeButton = newsletterForm.querySelector('button[type="submit"]');
    const newsletterStatus = newsletterForm.querySelector("[data-newsletter-status]");

    newsletterForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = emailInput.value.trim().toLowerCase();
      const endpoint = newsletterForm.dataset.endpoint.trim();

      subscribeButton.disabled = true;
      newsletterStatus.textContent = "";

      try {
        if (endpoint) {
          const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });

          if (!response.ok) throw new Error("Newsletter request failed.");

          newsletterStatus.textContent = "Thanks for subscribing!";
        } else {
          const key = "paw-pantry.newsletter";
          const savedEmails = readStorage(key, []);
          const emails = Array.isArray(savedEmails) ? savedEmails : [];

          if (emails.includes(email)) {
            newsletterStatus.textContent = "This email is already saved on this device.";
            return;
          }

          localStorage.setItem(key, JSON.stringify([...emails, email]));
          newsletterStatus.textContent = "Email saved on this device. Mailing list sync is pending.";
        }

        newsletterForm.reset();
      } catch {
        newsletterStatus.textContent = "We couldn't save your email. Please try again.";
      } finally {
        subscribeButton.disabled = false;
      }
    });
  }

  updateCartCount();
  updateResults();
})();