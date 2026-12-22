"use strict";
const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const menu = $("#menu");
const nav = $("#nav");
const main = $(".hero");

function showMenu(open) {
  menu.setAttribute("aria-expanded", open);
  nav.classList.toggle("open", open);
}
menu.onclick = (event) => {
  const open = !nav.classList.contains("open");
  showMenu(open);
  if (open && !event.detail) requestAnimationFrame(() => $("a", nav).focus());
};
matchMedia("(max-width: 1100px)").onchange = () => showMenu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener("focusin", (e) => {
  if (!$(".bar").contains(e.target)) showMenu(false);
});
const sections = all("main section[id]").filter((el) => $('#nav a[href="#' + el.id + '"]'));
function onScroll() {
  $("#top").hidden = scrollY < 670;
  const current = sections.findLast((el) => {
    const link = $('#nav a[href="#' + el.id + '"]');
    return (menu.offsetWidth || link.offsetWidth) && el.getBoundingClientRect().top <= innerHeight * 0.35;
  });
  const active = $("nav [aria-current]");
  if (current && active?.hash !== "#" + current.id) {
    active?.removeAttribute("aria-current");
    $('nav a[href="#' + current.id + '"]').setAttribute("aria-current", "location");
  }
}
onScroll();
addEventListener("scroll", onScroll, { passive: true });
all("[data-book]").forEach((b) => (b.onclick = () => $("#booking").showModal()));
all("dialog").forEach((d) => {
  $(".close", d).onclick = () => d.close();
  d.onclick = (e) => {
    if (e.target === d) {
      const rect = d.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
        d.close();
    }
  };
});
function carousel(el, change) {
  $(".prev", el).onclick = () => change(-1);
  $(".next", el).onclick = () => change(1);
  el.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      change(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  let x, y;
  el.addEventListener(
    "touchstart",
    (e) => {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    },
    { passive: true },
  );
  el.addEventListener(
    "touchend",
    (e) => {
      const a = x - e.changedTouches[0].clientX,
        b = y - e.changedTouches[0].clientY;
      if (Math.abs(a) > 45 && Math.abs(a) > Math.abs(b) * 1.5) change(Math.sign(a));
    },
    { passive: true },
  );
}
function initShowcase() {
  const showcase = $(".showcase");
  const slides = all("img", showcase);
  const controls = $(".photo-nav", showcase);
  const count = $(".photo-count", controls);
  const announcement = $("[aria-live]", controls);
  let index = 0;
  controls.hidden = slides.length < 2;
  carousel(showcase, (step) => {
    index = (index + step + slides.length) % slides.length;
    slides.forEach((image, i) => image.setAttribute("aria-hidden", i !== index));
    $("span", count).textContent = String(index + 1).padStart(2, "0");
    count.style.setProperty("--progress", (index + 1) / slides.length);
    announcement.textContent = `Bild ${index + 1} von ${slides.length} – ${slides[index].alt}`;
  });
}

function initServices() {
  const choices = all(".service button");
  choices.forEach((button) => {
    button.onclick = () => {
      const top = button.getBoundingClientRect().top;
      choices.forEach((other) => {
        other.setAttribute("aria-pressed", other === button);
        document.getElementById(other.getAttribute("aria-controls")).hidden = other !== button;
      });
      // Keep the selected treatment in view when an inline mobile preview closes above it.
      if (matchMedia("(max-width: 760px)").matches) {
        const offset = button.getBoundingClientRect().top - Math.min(top, innerHeight / 3);
        window.scrollBy({ top: offset, behavior: "instant" });
      }
    };
  });
}
function initPrices() {
  // Keep the full treatment information readable even without scripting.
  function expand(row, open) {
    $(".name button", row)?.setAttribute("aria-expanded", open);
    all(".desc, .extras", row).forEach((el) => (el.hidden = !open));
  }
  all(".row").forEach((row) => {
    if (!$(".desc, .extras", row)) return;
    const name = $(".name", row);
    const button = document.createElement("button");
    button.textContent = name.textContent.trim();
    name.replaceChildren(button);
    expand(row, false);
    button.onclick = () => expand(row, button.getAttribute("aria-expanded") !== "true");
  });
  const tabs = all("[data-studio]");
  function select(id) {
    const old = $(".priceList:not([hidden])");
    const list = $("#prices-" + id);
    if (list === old) return;
    const opened = all("details[open]", old).map((d) => d.dataset.group);
    all("details", list).forEach((d) => (d.open = opened.includes(d.dataset.group)));
    tabs.forEach((b) => b.setAttribute("aria-pressed", b.dataset.studio === id));
    old.hidden = true;
    list.hidden = false;
  }
  function showGroup(group) {
    const details = $('.priceList:not([hidden]) details[data-group="' + group + '"]');
    if (!details) return;
    all(".priceList details").forEach((d) => {
      d.open = d === details;
      d.classList.toggle("selected-group", d.dataset.group === group);
    });
  }
  tabs.forEach((b) => (b.onclick = () => select(b.dataset.studio)));
  all("[data-category]").forEach((a) => (a.onclick = () => showGroup(a.dataset.category)));
  function route() {
    const hash = location.hash.slice(1);
    const row = document.getElementById(hash);
    if (hash === "preise-hof") {
      select("hof");
      $("#preise").scrollIntoView();
    }
    if (row?.classList.contains("row")) {
      select(hash.split("-")[0]);
      showGroup(row.closest("details").dataset.group);
      expand(row, true);
      row.scrollIntoView();
    }
    if (all("#prices-ffm details").some((d) => d.dataset.group === hash)) {
      showGroup(hash);
      $("#preise").scrollIntoView();
    }
  }
  route();
  addEventListener("hashchange", route);
}
function initGallery() {
  const items = all(".gallery button"),
    filters = all(".filters button"),
    more = $("#more");
  const box = $("#lightbox"),
    image = $("img", box);
  let filtered = [],
    limit = 4,
    idx = 0;
  function render() {
    items.forEach((b) => (b.hidden = true));
    filtered.slice(0, limit).forEach((b) => (b.hidden = false));
    more.hidden = filtered.length <= limit;
  }
  function filter(button) {
    const category = button.textContent;
    filters.forEach((b) => b.setAttribute("aria-pressed", b === button));
    filtered = items.filter((b) => {
      if (category === "Beispielbilder") return b.dataset.meta === "Beispielbild";
      if (category === "Alle") return b.dataset.meta !== "Beispielbild";
      return b.dataset.meta.endsWith(" · " + category);
    });
    const featured = category === "Alle";
    $(".gallery").classList.toggle("featured", featured);
    limit = featured ? 4 : 8;
    render();
  }
  more.onclick = () => {
    const next = filtered[limit];
    limit += 12;
    render();
    next?.focus({ preventScroll: true });
  };
  filters.forEach((b) => (b.onclick = () => filter(b)));
  filter(filters[0]);
  function display(i) {
    idx = (i + filtered.length) % filtered.length;
    const b = filtered[idx];
    image.src = b.dataset.src;
    image.alt = $("img", b).alt;
    $("figcaption", box).textContent =
      b.getAttribute("aria-label") + " · " + (idx + 1) + " / " + filtered.length;
    $(".arrows", box).hidden = filtered.length < 2;
  }
  items.forEach(
    (b) =>
      (b.onclick = () => {
        display(filtered.indexOf(b));
        box.showModal();
      }),
  );
  carousel(box, (dir) => display(idx + dir));
  all(".comparison input").forEach(
    (input) => (input.oninput = () => input.parentElement.style.setProperty("--pos", input.value + "%")),
  );
}
function initReviews() {
  const wrap = $(".reviews"),
    cards = all("figure", wrap),
    toggle = $(".pause");
  let idx = 0,
    paused = motion.matches,
    timer,
    manualStart = false;
  function step(dir) {
    cards[idx].hidden = true;
    idx = (idx + dir + cards.length) % cards.length;
    cards[idx].hidden = false;
  }
  function playback() {
    clearInterval(timer);
    toggle.classList.toggle("paused", paused);
    toggle.textContent = paused ? "Diashow starten" : "Diashow pausieren";
    if (
      !paused &&
      !document.hidden &&
      (manualStart || (!wrap.matches(":hover") && !wrap.contains(document.activeElement)))
    ) {
      timer = setInterval(() => {
        if (!$("dialog[open]")) step(1);
      }, 8500);
    }
  }
  toggle.onclick = () => {
    paused = !paused;
    manualStart = !paused;
    playback();
  };
  carousel(wrap, (dir) => {
    paused = true;
    step(dir);
    playback();
  });
  ["mouseenter", "mouseleave", "focusin", "focusout", "touchstart"].forEach((t) =>
    wrap.addEventListener(
      t,
      () => {
        manualStart = false;
        setTimeout(playback, 0);
      },
      { passive: true },
    ),
  );
  motion.onchange = () => {
    paused = motion.matches;
    playback();
  };
  document.addEventListener("visibilitychange", playback);
  playback();
}
function initMaps() {
  all(".map").forEach((map) => {
    const button = $("button", map),
      label = button.innerHTML;
    button.onclick = () => {
      const old = $("iframe", map);
      if (old) {
        old.remove();
        button.innerHTML = label;
      } else {
        const frame = document.createElement("iframe");
        frame.title = "Google Maps – " + map.dataset.location;
        frame.referrerPolicy = "no-referrer";
        frame.src =
          "https://www.google.com/maps?q=" +
          encodeURIComponent(map.dataset.location + ", Deutschland") +
          "&z=16&hl=de&output=embed";
        map.prepend(frame);
        button.textContent = "Karte entfernen";
      }
      $("p", map).hidden = !old;
    };
  });
}
if (main) {
  initShowcase();
  initServices();
  initPrices();
  initGallery();
  initReviews();
  initMaps();
  if (!motion.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("waiting");
            entry.target.classList.add("shown");
            observer.unobserve(entry.target);
          }
        }),
      { rootMargin: "0px 0px 45px" },
    );
    all(".reveal").forEach((el) => {
      if (el.getBoundingClientRect().top > innerHeight) {
        el.classList.add("waiting");
        observer.observe(el);
      }
    });
  }
}
