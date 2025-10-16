document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const navToggle = document.querySelector(".site-nav__toggle");
  const navList = document.querySelector(".site-nav__list");
  const navLinks = document.querySelectorAll(".site-nav__list a");
  const scrollButtons = document.querySelectorAll("[data-scroll-to]");
  const rotatingLabel = document.querySelector("[data-rotate]");

  const toggleNav = () => {
    if (!navList) {
      return;
    }
    const isOpen = navList.classList.toggle("is-open");
    if (navToggle) {
      navToggle.setAttribute("aria-expanded", String(isOpen));
    }
  };

  if (navToggle) {
    navToggle.addEventListener("click", toggleNav);
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (navList?.classList.contains("is-open")) {
        toggleNav();
      }
    });
  });

  scrollButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      const anchor = event.currentTarget;
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }
      const selector = anchor.getAttribute("href");
      if (!selector || !selector.startsWith("#")) {
        return;
      }
      const target = document.querySelector(selector);
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  const handleScrollProgress = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.body.scrollHeight - window.innerHeight;
    const progress = docHeight <= 0 ? 0 : Math.min(scrollTop / docHeight, 1);
    root.style.setProperty("--scroll-progress", `${Math.round(progress * 100)}%`);
  };

  handleScrollProgress();
  window.addEventListener("scroll", handleScrollProgress, { passive: true });
  window.addEventListener("resize", handleScrollProgress);

  if (rotatingLabel) {
    const phrases = [
      "Immersive onboarding",
      "Adaptive feedback",
      "Moments of delight",
      "Stories in motion"
    ];
    let index = 0;
    rotatingLabel.setAttribute("aria-live", "polite");
    const advance = () => {
      index = (index + 1) % phrases.length;
      rotatingLabel.style.opacity = "0";
      window.setTimeout(() => {
        rotatingLabel.textContent = phrases[index];
        rotatingLabel.style.opacity = "1";
      }, 220);
    };
    window.setTimeout(advance, 2000);
    window.setInterval(advance, 3800);
  }

  const form = document.querySelector(".contact-form");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const button = form.querySelector("button[type='submit']");
      if (button) {
        button.textContent = "Message sent ✓";
        button.classList.add("is-success");
        button.disabled = true;
      }
    });
  }
});
