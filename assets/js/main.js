/* PetiteCredit — interactions */
(function () {
  "use strict";

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Header: shadow on scroll ---------------- */
  var header = document.querySelector("[data-header]");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------------- Mobile navigation ---------------- */
  var toggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("[data-nav]");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        toggle.focus();
      }
    });
  }

  /* ---------------- Reveal on scroll ---------------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length) {
    if (prefersReduced || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) {
        el.classList.add("is-visible");
      });
    } else {
      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
      );
      revealEls.forEach(function (el) {
        revealObserver.observe(el);
      });
    }
  }

  /* ---------------- Hero collage: start the drop-in once it's visible ---------------- */
  var collage = document.querySelector(".hero-collage");
  if (collage) {
    if (prefersReduced || !("IntersectionObserver" in window)) {
      collage.classList.add("is-in");
    } else {
      var collageObserver = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          collage.classList.add("is-in");
          collageObserver.disconnect();
        }
      }, { threshold: 0.25 });
      collageObserver.observe(collage);
    }
  }

  /* ---------------- Animated counters ---------------- */
  var counters = document.querySelectorAll("[data-count]");
  if (counters.length) {
    var format = function (n, el) {
      var out = String(Math.round(n));
      if (el.hasAttribute("data-comma")) {
        out = Number(out).toLocaleString("en-US");
      }
      return out;
    };

    var runCounter = function (el) {
      var target = parseFloat(el.getAttribute("data-count")) || 0;
      if (prefersReduced) {
        el.textContent = format(target, el);
        return;
      }
      var duration = 1400;
      var start = null;

      var step = function (ts) {
        if (!start) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = format(target * eased, el);
        if (progress < 1) {
          window.requestAnimationFrame(step);
        } else {
          el.textContent = format(target, el);
        }
      };
      window.requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) {
      counters.forEach(runCounter);
    } else {
      var countObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              runCounter(entry.target);
              countObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      counters.forEach(function (el) {
        countObserver.observe(el);
      });
    }
  }

  /* ---------------- Lightbox for galleries ----------------
     Links are grouped by their closest [data-gallery] (or list), so the
     arrows / arrow keys step through related documents in order. */
  var galleryLinks = document.querySelectorAll("[data-lightbox]");
  if (galleryLinks.length) {
    var arrow = function (d) {
      return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    };
    var box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Enlarged image");
    box.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="Close image">&times;</button>' +
      '<button type="button" class="lightbox-nav lightbox-prev" aria-label="Previous image">' + arrow("M15 6l-6 6 6 6") + "</button>" +
      '<figure><img alt=""><figcaption class="lightbox-caption"></figcaption></figure>' +
      '<button type="button" class="lightbox-nav lightbox-next" aria-label="Next image">' + arrow("M9 6l6 6-6 6") + "</button>";
    document.body.appendChild(box);

    var boxImg = box.querySelector("img");
    var boxCap = box.querySelector(".lightbox-caption");
    var closeBtn = box.querySelector(".lightbox-close");
    var prevBtn = box.querySelector(".lightbox-prev");
    var nextBtn = box.querySelector(".lightbox-next");
    var lastFocus = null;
    var group = [];
    var index = 0;

    var captionFor = function (link) {
      if (link.dataset.caption) return link.dataset.caption;
      var cap = link.querySelector(".cap");
      if (cap) return cap.textContent;
      var img = link.querySelector("img");
      return img ? img.alt : "";
    };

    var show = function (i) {
      index = (i + group.length) % group.length;
      var link = group[index];
      var img = link.querySelector("img");
      boxImg.src = link.getAttribute("href");
      boxImg.alt = img ? img.alt : "";
      boxCap.textContent = captionFor(link);
      if (group.length > 1) {
        var count = document.createElement("span");
        count.className = "lightbox-count";
        count.textContent = (index + 1) + " / " + group.length;
        boxCap.appendChild(count);
      }
      prevBtn.hidden = nextBtn.hidden = group.length < 2;
    };

    var openBox = function (link) {
      var scope = link.closest("[data-gallery]") || link.closest("ul, ol") || document;
      group = Array.prototype.slice.call(scope.querySelectorAll("[data-lightbox]"));
      lastFocus = document.activeElement;
      show(group.indexOf(link));
      box.classList.add("is-open");
      document.body.style.overflow = "hidden";
      if (window.petiteLenis) window.petiteLenis.stop();
      closeBtn.focus();
    };

    var closeBox = function () {
      box.classList.remove("is-open");
      boxImg.src = "";
      document.body.style.overflow = "";
      if (window.petiteLenis) window.petiteLenis.start();
      if (lastFocus) lastFocus.focus();
    };

    galleryLinks.forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        openBox(link);
      });
    });

    closeBtn.addEventListener("click", closeBox);
    prevBtn.addEventListener("click", function () { show(index - 1); });
    nextBtn.addEventListener("click", function () { show(index + 1); });
    box.addEventListener("click", function (e) {
      if (e.target === box || e.target.tagName === "FIGURE") closeBox();
    });
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("is-open")) return;
      if (e.key === "Escape") closeBox();
      else if (e.key === "ArrowLeft" && group.length > 1) show(index - 1);
      else if (e.key === "ArrowRight" && group.length > 1) show(index + 1);
      else if (e.key === "Tab") {
        // keep focus inside the dialog
        var focusables = [closeBtn, prevBtn, nextBtn].filter(function (b) { return !b.hidden; });
        var at = focusables.indexOf(document.activeElement);
        e.preventDefault();
        focusables[(at + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length].focus();
      }
    });
  }

  /* ---------------- Journey timeline ----------------
     Fills the spine as you scroll, lights up passed years, and keeps the
     sticky year bar in sync with the entry in view. */
  var journey = document.querySelector("[data-journey]");
  if (journey) {
    var items = Array.prototype.slice.call(journey.querySelectorAll(".journey-item"));
    var navLinks = Array.prototype.slice.call(document.querySelectorAll("[data-journey-nav] a"));
    var navBar = document.querySelector("[data-journey-nav]");
    var ticking = false;
    var current = null;

    var update = function () {
      ticking = false;
      var rect = journey.getBoundingClientRect();
      var focusLine = window.innerHeight * 0.55;
      var progress = Math.min(Math.max((focusLine - rect.top) / rect.height, 0), 1);
      journey.style.setProperty("--tl-progress", progress.toFixed(4));

      var active = null;
      items.forEach(function (item) {
        var dot = item.querySelector(".journey-dot").getBoundingClientRect();
        var passed = dot.top < focusLine;
        item.classList.toggle("is-passed", passed);
        if (passed) active = item;
      });
      if (!active) active = items[0];

      if (active !== current) {
        current = active;
        navLinks.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + active.id;
          a.setAttribute("aria-current", on ? "true" : "false");
          if (on && navBar) {
            // keep the active chip visible inside the scrollable bar
            var left = a.offsetLeft - navBar.clientWidth / 2 + a.clientWidth / 2;
            navBar.scrollTo({ left: left, behavior: prefersReduced ? "auto" : "smooth" });
          }
        });
      }
    };

    var requestUpdate = function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("load", requestUpdate);
    // lazy-loaded letters change the timeline's height after scrolling stops
    if ("ResizeObserver" in window) {
      new ResizeObserver(requestUpdate).observe(journey);
    }
  }

  /* ---------------- Contact form ---------------- */
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    var status = form.querySelector("[data-form-status]");
    var endpoint = form.getAttribute("data-endpoint");

    var showError = function (field, show) {
      field.classList.toggle("has-error", show);
      var input = field.querySelector("input, textarea, select");
      if (input) input.setAttribute("aria-invalid", show ? "true" : "false");
    };

    var validate = function () {
      var valid = true;
      form.querySelectorAll("[data-required]").forEach(function (input) {
        var field = input.closest(".field");
        var empty = !input.value.trim();
        var badEmail =
          input.type === "email" &&
          input.value.trim() &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
        var bad = empty || badEmail;
        showError(field, bad);
        if (bad && valid) input.focus();
        if (bad) valid = false;
      });
      return valid;
    };

    form.addEventListener("input", function (e) {
      var field = e.target.closest(".field");
      if (field && field.classList.contains("has-error")) {
        showError(field, false);
      }
    });

    form.addEventListener("submit", function (e) {
      if (!validate()) {
        e.preventDefault();
        if (status) {
          status.className = "form-status is-error";
          status.textContent = "Please fix the highlighted fields and try again.";
        }
        return;
      }

      if (endpoint) {
        return; // let the browser submit to the configured endpoint
      }

      e.preventDefault();
      var data = new FormData(form);
      var subject = "Website enquiry from " + (data.get("name") || "visitor");
      var body =
        "Name: " + (data.get("name") || "") + "\n" +
        "Email: " + (data.get("email") || "") + "\n" +
        "Topic: " + (data.get("topic") || "") + "\n\n" +
        (data.get("message") || "");
      var mailto =
        "mailto:care@petitecredit.com" +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

      if (status) {
        status.className = "form-status is-success";
        status.textContent =
          "Thanks! Your email app should open with the message ready to send. If it doesn't, email care@petitecredit.com directly.";
      }
      window.location.href = mailto;
      form.reset();
    });
  }

  /* ---------------- Horizontal story strip ----------------
     Prev / next buttons scroll one card at a time and disable at the ends. */
  document.querySelectorAll("[data-strip]").forEach(function (strip) {
    var wrap = strip.closest("[data-strip-wrap]") || document;
    var prev = wrap.querySelector("[data-strip-prev]");
    var next = wrap.querySelector("[data-strip-next]");
    if (!prev || !next) return;

    var step = function () {
      var item = strip.querySelector("li");
      var gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
      return item ? item.getBoundingClientRect().width + gap : strip.clientWidth * 0.8;
    };
    var sync = function () {
      var max = strip.scrollWidth - strip.clientWidth - 2;
      prev.disabled = strip.scrollLeft <= 2;
      next.disabled = strip.scrollLeft >= max;
    };
    var behavior = prefersReduced ? "auto" : "smooth";
    prev.addEventListener("click", function () { strip.scrollBy({ left: -step(), behavior: behavior }); });
    next.addEventListener("click", function () { strip.scrollBy({ left: step(), behavior: behavior }); });
    strip.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  });

  /* ---------------- FAQ: expand / collapse all ---------------- */
  var faqToggle = document.querySelector("[data-faq-toggle]");
  var faqList = document.querySelector("[data-faq]");
  if (faqToggle && faqList) {
    var faqItems = Array.prototype.slice.call(faqList.querySelectorAll("details"));
    var syncFaq = function () {
      var allOpen = faqItems.every(function (d) { return d.open; });
      faqToggle.textContent = allOpen ? "Collapse all" : "Expand all";
      faqToggle.setAttribute("aria-expanded", String(allOpen));
    };
    faqToggle.addEventListener("click", function () {
      var open = !faqItems.every(function (d) { return d.open; });
      faqItems.forEach(function (d) { d.open = open; });
      syncFaq();
    });
    faqItems.forEach(function (d) { d.addEventListener("toggle", syncFaq); });
    syncFaq();
  }

  /* ---------------- Where we've helped: map pins, cards and filters ---------------- */
  var mapEl = document.querySelector("[data-map]");
  if (mapEl) {
    var pins = Array.prototype.slice.call(mapEl.querySelectorAll(".map-pin"));
    var placeCards = Array.prototype.slice.call(document.querySelectorAll("[data-places] .place-card"));
    var filterBtns = Array.prototype.slice.call(document.querySelectorAll("[data-map-filters] button"));

    // on phones the map scrolls sideways: start centred on Southeast Asia, where most pins are
    var centreMap = function () {
      if (mapEl.scrollWidth > mapEl.clientWidth) {
        mapEl.scrollLeft = mapEl.scrollWidth * 0.78 - mapEl.clientWidth / 2;
      }
    };
    centreMap();

    var setActive = function (id) {
      pins.forEach(function (p) { p.classList.toggle("is-active", p.dataset.place === id); });
      placeCards.forEach(function (c) { c.classList.toggle("is-active", c.dataset.place === id); });
    };

    pins.forEach(function (pin) {
      pin.addEventListener("click", function () {
        var card = document.getElementById("place-" + pin.dataset.place);
        setActive(pin.dataset.place);
        if (card) {
          card.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "nearest" });
          card.focus({ preventScroll: true });
        }
      });
      pin.addEventListener("mouseenter", function () { setActive(pin.dataset.place); });
    });

    placeCards.forEach(function (card) {
      card.addEventListener("mouseenter", function () { setActive(card.dataset.place); });
    });

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.dataset.filter;
        filterBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        var match = function (el) { return f === "all" || el.dataset.types.split(" ").indexOf(f) > -1; };
        pins.forEach(function (p) {
          var on = match(p);
          p.classList.toggle("is-dimmed", !on);
          p.tabIndex = on ? 0 : -1;
        });
        placeCards.forEach(function (c) { c.hidden = !match(c); });
        setActive(null);
      });
    });
  }

  /* ---------------- Homepage: stacked cards + Lenis smooth scroll ----------------
     The homepage is grouped into a few cards (.stack-card), each position:
     sticky. A card taller than the screen gets a negative top, so you scroll
     through all of it before it sticks and the next card slides over it. */
  var stack = document.querySelector("[data-stack]");
  if (stack) {
    var stackSections = Array.prototype.slice.call(stack.children).filter(function (el) {
      return el.classList.contains("stack-card");
    });
    var siteHeader = document.querySelector("[data-header]");

    var layoutStack = function () {
      var headerH = siteHeader ? siteHeader.offsetHeight : 0;
      var room = window.innerHeight - headerH;
      stackSections.forEach(function (section) {
        var h = section.offsetHeight;
        section.style.top = (h > room ? window.innerHeight - h : headerH) + "px";
      });
    };

    layoutStack();
    window.addEventListener("resize", layoutStack);
    window.addEventListener("load", layoutStack);
    if ("ResizeObserver" in window) {
      var stackObserver = new ResizeObserver(layoutStack);
      stackSections.forEach(function (section) { stackObserver.observe(section); });
    }

    // smooth scrolling (skipped for reduced motion; Lenis leaves touch scrolling native)
    if (window.Lenis && !prefersReduced) {
      var lenis = new window.Lenis({
        lerp: 0.1,
        smoothWheel: true,
        anchors: { offset: -((siteHeader ? siteHeader.offsetHeight : 0) + 16) }
      });
      window.petiteLenis = lenis;
      var raf = function (time) {
        lenis.raf(time);
        window.requestAnimationFrame(raf);
      };
      window.requestAnimationFrame(raf);
    }
  }

  /* ---------------- Videos: swap the thumbnail for the player on press ---------------- */
  document.querySelectorAll("[data-video]").forEach(function (button) {
    button.addEventListener("click", function () {
      var id = button.getAttribute("data-video");
      var title = button.getAttribute("data-title") || "Video";
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
      frame.title = title;
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      frame.allowFullscreen = true;
      button.replaceWith(frame);
      frame.focus();
    });
  });

  /* ---------------- Footer year ---------------- */
  var yearEls = document.querySelectorAll("[data-year]");
  var year = new Date().getFullYear();
  yearEls.forEach(function (el) {
    el.textContent = year;
  });
})();
