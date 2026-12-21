/* =========================================================
   LOKVEX Media – script.js
   Vanilla JavaScript, no dependencies.
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     CONFIGURATION: fill these in before launch.
     Nothing below is invented; empty values stay as clearly
     marked placeholders on the page.
     --------------------------------------------------------- */
  const CONFIG = {
    // URL that receives the enquiry form (JSON POST). Examples: a Formspree
    // endpoint, a Netlify/Vercel function, or your own API.
    // While this is empty, the form validates but DOES NOT send anything.
    formEndpoint: 'https://formspree.io/f/xrpkylyk',

    // WhatsApp number: country code + number, digits only.
    whatsappNumber: '8237722494',

    // Public contact email address.
    email: '',

    // Instagram username, with or without the @.
    instagramHandle: '',
  };

  document.documentElement.classList.add('js');

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Footer year ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Header: border once the page scrolls ---------- */
  const header = $('.site-header');
  const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ---------- Mobile navigation ---------- */
  const navToggle = $('.nav-toggle');
  const nav = $('#primary-nav');

  const setNav = (open) => {
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  navToggle.addEventListener('click', () => {
    setNav(navToggle.getAttribute('aria-expanded') !== 'true');
  });
  $$('a', nav).forEach((link) => link.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
      setNav(false);
      navToggle.focus();
    }
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (event) => {
    if (event.matches) setNav(false);
  });

  /* ---------- Highlight the nav link for the section in view ---------- */
  if ('IntersectionObserver' in window) {
    const navLinks = new Map($$('.nav-link').map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.removeAttribute('aria-current'));
        const active = navLinks.get(entry.target.id);
        if (active) active.setAttribute('aria-current', 'location');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('main section[id]').forEach((section) => spy.observe(section));
  }

  /* ---------- Reveal-on-scroll (subtle) ---------- */
  const revealEls = $$('[data-reveal]');
  revealEls.forEach((el) => {
    const index = Array.from(el.parentElement.children).indexOf(el);
    el.style.setProperty('--i', Math.min(index, 5));
  });

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Contact details (filled from CONFIG when provided) ---------- */
  const contactSources = {
    whatsapp: {
      value: CONFIG.whatsappNumber.replace(/\D/g, ''),
      href: (v) => `https://wa.me/${v}`,
      label: (v) => `+${v}`,
      external: true,
    },
    email: {
      value: CONFIG.email.trim(),
      href: (v) => `mailto:${v}`,
      label: (v) => v,
      external: false,
    },
    instagram: {
      value: CONFIG.instagramHandle.trim().replace(/^@/, ''),
      href: (v) => `https://www.instagram.com/${encodeURIComponent(v)}/`,
      label: (v) => `@${v}`,
      external: true,
    },
  };

  $$('[data-contact]').forEach((item) => {
    const source = contactSources[item.dataset.contact];
    const slot = $('.contact-value', item);
    if (!source || !source.value || !slot) return; // keep the placeholder

    const link = document.createElement('a');
    link.href = source.href(source.value);
    link.textContent = source.label(source.value);
    if (source.external) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    slot.replaceChildren(link);
  });

  /* ---------- Enquiry form: validation + submission ---------- */
  const form = $('#contact-form');
  const statusEl = $('#form-status');

  const validators = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Please enter your name.'),
    business: (v) => (v.trim() ? '' : 'Please enter your business name.'),
    phone: (v) => {
      const digits = v.replace(/\D/g, '');
      const looksValid = /^[+\d\s().-]+$/.test(v.trim());
      return looksValid && digits.length >= 7 && digits.length <= 15
        ? ''
        : 'Please enter a valid phone number (7 to 15 digits).';
    },
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.'),
    message: (v) => (v.trim().length >= 10 ? '' : 'Please tell us a little more (at least 10 characters).'),
  };

  const setStatus = (type, text) => {
    statusEl.className = type ? `form-status is-${type}` : 'form-status';
    statusEl.textContent = text;
  };

  const validateField = (field) => {
    const message = validators[field.name](field.value);
    const errorEl = $(`#${field.id}-error`);
    errorEl.textContent = message;
    if (message) {
      field.setAttribute('aria-invalid', 'true');
    } else {
      field.removeAttribute('aria-invalid');
    }
    return message === '';
  };

  const fields = $$('[data-validate]', form);
  fields.forEach((field) => {
    field.addEventListener('blur', () => {
      if (field.value !== '' || field.hasAttribute('aria-invalid')) validateField(field);
    });
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) validateField(field);
    });
  });

  form.addEventListener('reset', () => {
    fields.forEach((field) => {
      field.removeAttribute('aria-invalid');
      $(`#${field.id}-error`).textContent = '';
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setStatus('', '');

    // Honeypot: real visitors never see or fill this field.
    if ($('#website', form).value) return;

    const results = fields.map(validateField);
    const firstInvalid = fields.find((_, i) => !results[i]);
    if (firstInvalid) {
      firstInvalid.focus();
      setStatus('error', 'Please check the highlighted fields and try again.');
      return;
    }

    // No backend connected yet: be honest rather than pretend to send.
    if (!CONFIG.formEndpoint) {
      setStatus(
        'info',
        'Your details look good, but this enquiry form is not connected to an inbox yet, so nothing has been sent. Please use one of the contact options on this page instead.'
      );
      return;
    }

    const button = $('button[type="submit"]', form);
    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Sending…';

    try {
      const payload = Object.fromEntries(new FormData(form));
      delete payload.website;

      const response = await fetch(CONFIG.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`Request failed with status ${response.status}`);

      form.reset();
      setStatus('success', 'Thank you! Your enquiry has been sent and we will be in touch soon.');
    } catch (error) {
      setStatus('error', 'Sorry, something went wrong and your enquiry was not sent. Please try again, or use one of the other contact options.');
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  });
})();
