/* Petite Credit — interactions */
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

  /* ---------------- Lightbox for galleries ---------------- */
  var galleryLinks = document.querySelectorAll("[data-lightbox]");
  if (galleryLinks.length) {
    var box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Enlarged image");
    box.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="Close image">&times;</button>' +
      '<img alt="">';
    document.body.appendChild(box);

    var boxImg = box.querySelector("img");
    var closeBtn = box.querySelector(".lightbox-close");
    var lastFocus = null;

    var openBox = function (src, alt) {
      lastFocus = document.activeElement;
      boxImg.src = src;
      boxImg.alt = alt || "";
      box.classList.add("is-open");
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    };

    var closeBox = function () {
      box.classList.remove("is-open");
      boxImg.src = "";
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    };

    galleryLinks.forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        var img = link.querySelector("img");
        openBox(link.getAttribute("href"), img ? img.alt : "");
      });
    });

    closeBtn.addEventListener("click", closeBox);
    box.addEventListener("click", function (e) {
      if (e.target === box) closeBox();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && box.classList.contains("is-open")) closeBox();
    });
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

  /* ---------------- Footer year ---------------- */
  var yearEls = document.querySelectorAll("[data-year]");
  var year = new Date().getFullYear();
  yearEls.forEach(function (el) {
    el.textContent = year;
  });
})();
