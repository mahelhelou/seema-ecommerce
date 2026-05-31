# Conversion Guide — Bootstrap/jQuery Static Site → Vite + Nunjucks + Tailwind v4 + ES6 Modules

This document is a complete, step-by-step instruction set for a GitHub Copilot agent to convert a legacy static frontend project (plain HTML/CSS/JS with Bootstrap and jQuery) into the dynamic templating workflow used in this project.

---

## Target Architecture Overview

```
src/
├── *.html                      ← Thin entry-point files (one per page)
├── data/
│   └── data.json               ← Single source of truth for all site-wide data
├── scripts/
│   ├── app.js                  ← Main JS entry point (ES6 module)
│   └── modules/
│       ├── Header.js
│       ├── Cart.js
│       ├── Search.js
│       ├── Slider.js
│       ├── Accordion.js
│       ├── Tabs.js
│       └── Theme.js
├── styles/
│   └── input.css               ← Tailwind v4 entry (replaces Bootstrap)
├── assets/
│   └── images/                 ← All project images
└── templates/
    ├── layouts/
    │   └── base.njk            ← Master layout (HTML shell)
    ├── partials/
    │   ├── header.njk
    │   └── footer.njk
    ├── macros/
    │   ├── button.njk
    │   └── ui.njk
    └── views/
        ├── index.njk
        ├── shop.njk
        ├── product.njk
        └── ... (one per page)
public/                         ← Build output (never edit manually)
```

**Build tool:** Vite  
**Templating:** Nunjucks (via `vite-plugin-nunjucks`)  
**CSS:** Tailwind CSS v4 (via `@tailwindcss/vite`)  
**JS:** Vanilla ES6 classes — no jQuery  
**Deployment:** Netlify (`public/` as publish dir)

---

## Step 1 — Scaffold the Project

### 1.1 Initialize `package.json`

Create `package.json` at the project root:

```json
{
  "name": "PROJECT_NAME",
  "version": "1.0.0",
  "description": "PROJECT_NAME — Tailwind v4 + ES6 + Nunjucks",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "view": "vite preview"
  },
  "devDependencies": {
    "@tailwindcss/nesting": "^0.0.0-insiders.565cd3e",
    "@tailwindcss/postcss": "^4.1.18",
    "@tailwindcss/vite": "^4.1.18",
    "glob": "^13.0.5",
    "nunjucks": "^3.2.4",
    "tailwindcss": "^4.1.17",
    "vite": "^7.2.7",
    "vite-plugin-nunjucks": "^0.2.0",
    "vite-plugin-static-copy": "^3.2.0"
  },
  "dependencies": {
    "swiper": "^12.1.1"
  }
}
```

Then run: `npm install`

### 1.2 Create `vite.config.js`

Create `vite.config.js` at the project root. This file wires together Nunjucks, Tailwind, static assets, and the multi-page build:

```js
import { defineConfig } from 'vite'
import nunjucksPlugin from 'vite-plugin-nunjucks'
import nunjucks from 'nunjucks'
import tailwindcss from '@tailwindcss/vite'
import { viteStaticCopy } from 'vite-plugin-static-copy'
import { resolve } from 'path'
import { glob } from 'glob'
import { readFileSync } from 'fs'

// Load all site data from JSON at build time
const siteData = JSON.parse(readFileSync(resolve(__dirname, 'src/data/data.json'), 'utf-8'))
siteData.site.year = new Date().getFullYear()

// Nunjucks environment: resolves includes/extends relative to src/
const njkEnv = new nunjucks.Environment(
  new nunjucks.FileSystemLoader(resolve(__dirname, 'src')),
  { noCache: true }
)

// Build timestamp for cache-busting filenames
const pad2 = (v) => String(v).padStart(2, '0')
const buildStamp = (() => {
  const now = new Date()
  return `${now.getFullYear()}_${pad2(now.getMonth() + 1)}_${pad2(now.getDate())}_${pad2(now.getHours())}_${pad2(now.getMinutes())}`
})()

export default defineConfig({
  server: { port: 3000, open: true },
  root: 'src',
  base: './',

  plugins: [
    nunjucksPlugin({ nunjucksEnvironment: njkEnv, variables: { '*': siteData } }),
    tailwindcss(),
    viteStaticCopy({
      targets: [{ src: 'assets/images/*', dest: 'assets/images' }],
    }),
  ],

  resolve: {
    alias: { '@': resolve(__dirname, 'src') },
  },

  build: {
    outDir: '../public',
    manifest: true,
    assetsDir: 'assets',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: `assets/app_${buildStamp}.js`,
        chunkFileNames: `assets/app_${buildStamp}.js`,
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) return `assets/main_${buildStamp}.css`
          return 'assets/[name][extname]'
        },
      },
      // Auto-discover every *.html in src/ as a separate entry point
      input: Object.fromEntries(
        glob.sync('src/*.html').map((file) => [
          file.slice(4, -5),
          resolve(__dirname, file),
        ])
      ),
    },
  },
})
```

### 1.3 Create `netlify.toml`

```toml
[build]
  base    = '/'
  publish = 'public/'
  command = 'npm run build'
```

---

## Step 2 — Set Up the CSS Layer

### 2.1 Remove Bootstrap

- Delete the Bootstrap CDN `<link>` tag from all HTML files.
- Delete any `bootstrap.css` or `bootstrap.min.css` local files.
- Do **not** use Bootstrap's JS or jQuery anymore (see Step 5).

### 2.2 Create `src/styles/input.css`

This is the **only** CSS entry point. It imports Tailwind and holds all project-specific base styles, components, and utilities using `@layer`:

```css
@import 'tailwindcss';

/* ── Design tokens ────────────────────────────────────────────────────────── */
@theme {
  --color-primary:   #1e1e1e;   /* replace with your brand colour */
  --color-footer-bg: #262626;
  --color-social-bg: #222121;

  --font-sans:    'YourBodyFont', sans-serif;
  --font-display: 'YourDisplayFont', cursive;
}

/* ── Base reset ───────────────────────────────────────────────────────────── */
@layer base {
  html, body {
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
  }
  h1, h2, h3, h4, h5, h6 { margin: 0; font-weight: 500; }
  p  { font-size: 15px; color: #7b7b7b; line-height: 1.6; margin: 0 0 15px; }
  img { max-width: 100%; }
  a { text-decoration: none; color: inherit; }
  ul { list-style: none; padding: 0; margin: 0; }
}

/* ── Component classes ────────────────────────────────────────────────────── */
@layer components {
  /* Convert every Bootstrap class you were using into a @layer component here.
     Example: .btn-primary → .primary-btn, .container → keep as Tailwind utility */
  .primary-btn {
    @apply inline-flex items-center justify-center font-medium uppercase tracking-wide
           bg-black text-white px-6 py-3 text-sm transition-colors hover:bg-gray-800;
  }
  .spad { @apply py-16; }
}
```

**Rule:** Every Bootstrap utility class in the old HTML must be replaced either with a Tailwind utility class directly on the element, or with a named `@layer components` class in `input.css`.

---

## Step 3 — Build the Data Layer

### 3.1 Create `src/data/data.json`

Extract **all** repeated or shared content from the HTML pages into this single JSON file. Typical top-level keys:

```json
{
  "site": {
    "name": "YourSiteName",
    "lang": "en",
    "description": "SEO meta description",
    "titleSuffix": " | YourSiteName",
    "year": 2026
  },
  "nav": [
    { "label": "Home",    "href": "./index.html",   "slug": "home" },
    { "label": "Shop",    "href": "./shop.html",    "slug": "shop" },
    { "label": "About",   "href": "./about.html",   "slug": "about" },
    { "label": "Contact", "href": "./contact.html", "slug": "contact" }
  ],
  "footerLinks": {
    "aboutUs": [
      { "label": "About Us", "href": "#" }
    ],
    "customerCare": [
      { "label": "Privacy Policy", "href": "#" }
    ]
  },
  "social": [
    { "label": "Instagram", "href": "#", "icon": "instagram" },
    { "label": "Facebook",  "href": "#", "icon": "facebook" }
  ]
}
```

**All data in this file is automatically available to every Nunjucks template** via the `vite-plugin-nunjucks` `variables` config in `vite.config.js` — no manual imports required.

---

## Step 4 — Build the Template Layer

### 4.1 Create the base layout — `src/templates/layouts/base.njk`

This is the HTML shell that wraps every page. It uses Nunjucks `{% block %}` tags as extension points:

```njk
<!DOCTYPE html>
<html lang="{{ site.lang | default('en') }}" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="{{ description | default(site.description) }}">
  <title>{{ pageTitle ~ site.titleSuffix | default(site.name) }}</title>

  {# Fonts — replace with your project's fonts #}
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@100..900&display=swap" rel="stylesheet">

  {# Tailwind (entry CSS) #}
  <link rel="stylesheet" href="/styles/input.css">

  {% block head %}{% endblock %}
</head>
<body class="antialiased text-gray-900 bg-white">

  {# Accessibility skip link #}
  <a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-black focus:text-white">
    Skip to main content
  </a>

  {% include "../partials/header.njk" %}

  <main id="main-content" tabindex="-1">
    {% block content %}{% endblock %}
  </main>

  {% include "../partials/footer.njk" %}

  {% block scripts %}{% endblock %}
  <script type="module" src="/scripts/app.js"></script>
</body>
</html>
```

### 4.2 Extract the header — `src/templates/partials/header.njk`

Cut the entire `<header>` HTML from the old files. Paste it into this partial. Replace every hardcoded value with Nunjucks expressions:

- Site name: `{{ site.name }}`
- Navigation links: `{% for item in nav %} ... {% endfor %}`
- Active page highlight: `{% if activePage == item.slug %}active-class{% endif %}`

```njk
{# Search overlay #}
<div class="search-model" data-search-overlay>
  <div class="search-model-inner">
    <button data-search-close aria-label="Close search">&times;</button>
    <form role="search">
      <input type="search" name="q" placeholder="Search..." autocomplete="off">
    </form>
  </div>
</div>

{# Preloader #}
<div id="preloder"><div class="loader"></div></div>
<script>
  document.addEventListener('DOMContentLoaded', function () {
    var el = document.getElementById('preloder')
    if (el) { el.style.opacity = '0'; setTimeout(() => el.style.display = 'none', 400) }
  })
</script>

<header class="site-header" data-header>
  <div class="container mx-auto px-4">
    <div class="flex items-center justify-between py-5">
      <a href="./index.html" class="brand-logo">{{ site.name }}</a>

      <nav aria-label="Main navigation">
        <ul class="flex items-center gap-10">
          {% for item in nav %}
          <li>
            <a href="{{ item.href }}"
               class="{% if activePage == item.slug %}font-bold border-b-2 border-black{% else %}text-gray-600 hover:text-black{% endif %}">
              {{ item.label }}
            </a>
          </li>
          {% endfor %}
        </ul>
      </nav>
    </div>
  </div>
</header>
```

### 4.3 Extract the footer — `src/templates/partials/footer.njk`

Cut the entire `<footer>` HTML and replace hardcoded link lists with loops:

```njk
<footer class="footer-section spad">
  <div class="container mx-auto px-4">

    {# Footer link columns — driven by data.json footerLinks #}
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-8">
      {% for key, links in footerLinks %}
      <div>
        <h4>{{ key | replace("Us", " Us") | replace("Care", " Care") }}</h4>
        <ul>
          {% for link in links %}
          <li><a href="{{ link.href }}">{{ link.label }}</a></li>
          {% endfor %}
        </ul>
      </div>
      {% endfor %}
    </div>

  </div>

  {# Social links — driven by data.json social #}
  <div class="social-links text-center">
    {% for s in social %}
    <a href="{{ s.href }}" aria-label="{{ s.label }}">
      <i class="fa fa-{{ s.icon }}" aria-hidden="true"></i>
    </a>
    {% endfor %}
  </div>

  <p class="text-center text-sm py-6">&copy; {{ site.year }} {{ site.name }}. All rights reserved.</p>
</footer>
```

### 4.4 Create view templates — `src/templates/views/*.njk`

One file per page. Each file extends the base layout and fills in the `content` block with that page's unique HTML. Hardcoded repeated HTML (feature strips, category grids, etc.) should also use Nunjucks loops where the data lives in `data.json`.

```njk
{# src/templates/views/index.njk #}
{% extends "../layouts/base.njk" %}
{% set activePage = "home" %}
{% set pageTitle  = "Home" %}

{% block content %}
  <!-- Hero Slider -->
  <section class="hero-slider">
    <div class="swiper" data-slider data-slider-loop="true" data-slider-autoplay="5000">
      <div class="swiper-wrapper">
        <div class="swiper-slide">
          <div style="background-image:url('/assets/images/slider-1.jpg')">
            <h1>{{ site.year }}</h1>
            <h2>Lookbook.</h2>
            <a href="#" class="primary-btn">See More</a>
          </div>
        </div>
        {# ... more slides #}
      </div>
      <div class="swiper-button-prev"></div>
      <div class="swiper-button-next"></div>
      <div class="swiper-pagination"></div>
    </div>
  </section>

  {# ... rest of page content #}
{% endblock %}
```

### 4.5 Create macros — `src/templates/macros/button.njk`

Extract any repeated UI patterns (buttons, badges, cards) into reusable macros:

```njk
{% macro btn(label, href="", variant="primary", size="md", attrs="", type="button") %}
  {% set variants = {
    "primary": "bg-black text-white hover:bg-gray-800",
    "outline": "border border-black text-black hover:bg-black hover:text-white",
    "ghost":   "text-black hover:underline"
  } %}
  {% set sizes = { "sm": "px-4 py-2 text-xs", "md": "px-6 py-3 text-sm", "lg": "px-8 py-4 text-base" } %}
  {% set cls = "inline-flex items-center justify-center font-medium uppercase tracking-wide transition-colors " ~ (sizes[size]) ~ " " ~ (variants[variant]) %}

  {% if href %}
    <a href="{{ href }}" class="{{ cls }}" {{ attrs | safe }}>{{ label }}</a>
  {% else %}
    <button type="{{ type }}" class="{{ cls }}" {{ attrs | safe }}>{{ label }}</button>
  {% endif %}
{% endmacro %}
```

Import macros at the top of any template that needs them:

```njk
{% from "templates/macros/button.njk" import btn %}
{{ btn("Shop Now", href="./shop.html") }}
{{ btn("Add to Cart", variant="outline", attrs='data-add-to-cart data-product-id="1"') }}
```

### 4.6 Create page entry-point HTML files — `src/*.html`

Each page needs a thin HTML file in `src/` that simply extends the matching view template. This is what Vite uses as its HTML entry point:

```html
<!-- src/index.html -->
{% extends "templates/views/index.njk" %}
```

```html
<!-- src/shop.html -->
{% extends "templates/views/shop.njk" %}
```

```html
<!-- src/product.html -->
{% extends "templates/views/product.njk" %}
```

Repeat for every page (`cart.html`, `checkout.html`, `contact.html`, `about.html`, `register.html`, `signin.html`, `search.html`, `404.html`).

---

## Step 5 — Replace jQuery with ES6 Modules

### 5.1 Remove jQuery

- Delete all `<script src="jquery...">` tags from HTML files.
- Delete all `<script src="bootstrap.bundle...">` tags.
- Do **not** use `$()` syntax anywhere.

### 5.2 Create `src/scripts/app.js`

This is the single JS entry point. It instantiates all modules after the DOM is ready:

```js
import Header    from './modules/Header.js'
import Cart      from './modules/Cart.js'
import Search    from './modules/Search.js'
import Accordion from './modules/Accordion.js'
import Tabs      from './modules/Tabs.js'
import Slider    from './modules/Slider.js'
import Theme     from './modules/Theme.js'

document.addEventListener('DOMContentLoaded', () => {
  new Header()
  new Cart()
  new Theme()
  new Search()
  document.querySelectorAll('[data-accordion]').forEach((el) => new Accordion(el))
  document.querySelectorAll('[data-tabs]').forEach((el) => new Tabs(el))
  document.querySelectorAll('[data-slider]').forEach((el) => new Slider(el))
})
```

### 5.3 Module pattern — `src/scripts/modules/*.js`

Each jQuery plugin or inline script block becomes a dedicated ES6 class. The constructor queries DOM elements and binds events. Use `data-*` attributes as the contract between HTML and JS — never CSS class names.

**Template for any module:**

```js
// src/scripts/modules/Header.js
export default class Header {
  constructor() {
    // 1. Query all needed DOM elements
    this.header      = document.querySelector('[data-header]')
    this.menuToggle  = document.querySelector('[data-menu-toggle]')
    this.mobileNav   = document.querySelector('[data-mobile-nav]')

    // 2. Bail early if required elements are missing (page doesn't have them)
    if (!this.header) return

    // 3. Bind all events
    this.#bindEvents()
    this.#initSticky()
  }

  #bindEvents() {
    this.menuToggle?.addEventListener('click', () => this.#toggleNav())
  }

  #toggleNav() {
    const open = this.mobileNav?.classList.toggle('is-open')
    this.menuToggle?.setAttribute('aria-expanded', String(open))
  }

  #initSticky() {
    window.addEventListener('scroll', () => {
      this.header.classList.toggle('is-sticky', window.scrollY > 80)
    }, { passive: true })
  }
}
```

**jQuery → Vanilla conversion cheatsheet:**

| jQuery | Vanilla ES6 |
|---|---|
| `$(selector)` | `document.querySelector(selector)` |
| `$(selector).on('click', fn)` | `el.addEventListener('click', fn)` |
| `$(selector).addClass('x')` | `el.classList.add('x')` |
| `$(selector).toggleClass('x')` | `el.classList.toggle('x')` |
| `$(selector).css('display','none')` | `el.style.display = 'none'` |
| `$(selector).text()` | `el.textContent` |
| `$(selector).html(str)` | `el.innerHTML = str` |
| `$(selector).attr('x')` | `el.getAttribute('x')` |
| `$(selector).closest('.x')` | `el.closest('.x')` |
| `$(selector).find('.x')` | `el.querySelectorAll('.x')` |
| `$.each(arr, fn)` | `arr.forEach(fn)` |
| `$(document).ready(fn)` | `document.addEventListener('DOMContentLoaded', fn)` |

### 5.4 Slider / Carousel

Replace any Bootstrap carousel or jQuery slick/owl with **Swiper.js**:

```js
// src/scripts/modules/Slider.js
import Swiper from 'swiper'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'

export default class Slider {
  constructor(el) {
    if (!el) return
    new Swiper(el, {
      modules: [Navigation, Pagination, Autoplay],
      loop:     el.dataset.sliderLoop === 'true',
      autoplay: el.dataset.sliderAutoplay
        ? { delay: Number(el.dataset.sliderAutoplay) }
        : false,
      navigation: {
        nextEl: el.querySelector('.swiper-button-next'),
        prevEl: el.querySelector('.swiper-button-prev'),
      },
      pagination: {
        el: el.querySelector('.swiper-pagination'),
        clickable: true,
      },
    })
  }
}
```

In HTML use standard Swiper markup with `data-slider` attribute:

```html
<div class="swiper" data-slider data-slider-loop="true" data-slider-autoplay="5000">
  <div class="swiper-wrapper">
    <div class="swiper-slide">...</div>
  </div>
  <div class="swiper-button-prev"></div>
  <div class="swiper-button-next"></div>
  <div class="swiper-pagination"></div>
</div>
```

### 5.5 Cart with localStorage

Replace any jQuery-based cart with a pure class that persists state in `localStorage`:

```js
// src/scripts/modules/Cart.js
export default class Cart {
  #storageKey = 'site-cart'

  constructor() {
    this.cartToggle = document.querySelector('[data-cart-toggle]')
    this.cartDrawer = document.querySelector('[data-cart-drawer]')
    this.badge      = document.querySelector('[data-cart-count]')
    this.itemsEl    = document.querySelector('[data-cart-items]')
    this.totalEl    = document.querySelector('[data-cart-total]')

    this.#render()
    this.#updateBadge()
    this.#bindEvents()
  }

  get items() {
    try { return JSON.parse(localStorage.getItem(this.#storageKey)) ?? [] }
    catch { return [] }
  }

  #save(items) { localStorage.setItem(this.#storageKey, JSON.stringify(items)) }

  #bindEvents() {
    this.cartToggle?.addEventListener('click', () => this.cartDrawer?.classList.add('is-open'))
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-cart-close]')) this.cartDrawer?.classList.remove('is-open')
      if (e.target.closest('[data-add-to-cart]')) this.#addItem(e.target.closest('[data-add-to-cart]'))
    })
  }

  #addItem(btn) {
    const { productId, productName, productPrice, productImg } = btn.dataset
    const items = this.items
    const existing = items.find((i) => i.id === productId)
    if (existing) { existing.qty++ } else {
      items.push({ id: productId, name: productName, price: Number(productPrice), img: productImg, qty: 1 })
    }
    this.#save(items)
    this.#render()
    this.#updateBadge()
  }

  #render() {
    if (!this.itemsEl) return
    const items = this.items
    this.itemsEl.innerHTML = items.length
      ? items.map((i) => `<div>${i.name} × ${i.qty}</div>`).join('')
      : '<p>Your cart is empty.</p>'
    if (this.totalEl) {
      this.totalEl.textContent = '$' + items.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2)
    }
  }

  #updateBadge() {
    const count = this.items.reduce((s, i) => s + i.qty, 0)
    if (this.badge) this.badge.textContent = count > 0 ? count : ''
  }
}
```

---

## Step 6 — HTML Migration Rules

Apply these rules to every page when moving content from old HTML into Nunjucks view templates.

### 6.1 Bootstrap class replacements

| Bootstrap class | Tailwind equivalent |
|---|---|
| `container` | `container mx-auto px-4` |
| `row` | `flex flex-wrap` or CSS Grid |
| `col-md-6` | `w-full md:w-1/2` |
| `col-lg-4` | `w-full lg:w-1/3` |
| `d-flex` | `flex` |
| `align-items-center` | `items-center` |
| `justify-content-between` | `justify-between` |
| `d-none` | `hidden` |
| `d-block` | `block` |
| `d-none d-md-block` | `hidden md:block` |
| `text-center` | `text-center` |
| `mt-3` / `mb-3` | `mt-3` / `mb-3` (same) |
| `py-5` | `py-5` (same) |
| `btn btn-primary` | `primary-btn` (custom component) |
| `img-fluid` | `max-w-full` |
| `sr-only` | `sr-only` (same) |

### 6.2 Identify repeated HTML blocks

Look for HTML that appears identically (or nearly so) across multiple pages:
- Navigation menu → move to `partials/header.njk`
- Footer → move to `partials/footer.njk`
- Product card → create a macro in `macros/ui.njk`
- Any list that grows over time → move data to `data.json`, render with a loop

### 6.3 `data-*` attribute convention

Replace jQuery selectors like `$('.search-toggle')` with `data-*` attribute hooks:

```html
<!-- Old -->
<button class="search-toggle">Search</button>

<!-- New -->
<button data-search-toggle aria-label="Open search">Search</button>
```

JS then targets `[data-search-toggle]` — decoupled from styling.

### 6.4 Page-specific variable injection

At the top of each view template, set Nunjucks variables that customize the base layout:

```njk
{% set activePage = "shop" %}   {# used for nav active-state highlighting #}
{% set pageTitle  = "Shop" %}   {# used in <title> tag #}
{% set description = "Browse our full collection." %}  {# optional meta override #}
```

---

## Step 7 — Folder and File Checklist

After conversion, verify this complete file tree exists:

```
src/
  index.html         → {% extends "templates/views/index.njk" %}
  shop.html          → {% extends "templates/views/shop.njk" %}
  product.html       → {% extends "templates/views/product.njk" %}
  cart.html          → {% extends "templates/views/cart.njk" %}
  checkout.html      → {% extends "templates/views/checkout.njk" %}
  contact.html       → {% extends "templates/views/contact.njk" %}
  about.html         → {% extends "templates/views/about.njk" %}
  register.html      → {% extends "templates/views/register.njk" %}
  signin.html        → {% extends "templates/views/signin.njk" %}
  search.html        → {% extends "templates/views/search.njk" %}
  404.html           → {% extends "templates/views/404.njk" %}

  data/data.json
  styles/input.css
  scripts/app.js
  scripts/modules/Header.js
  scripts/modules/Cart.js
  scripts/modules/Search.js
  scripts/modules/Slider.js
  scripts/modules/Accordion.js
  scripts/modules/Tabs.js
  scripts/modules/Theme.js

  assets/images/     (all images from original project)

  templates/
    layouts/base.njk
    partials/header.njk
    partials/footer.njk
    macros/button.njk
    macros/ui.njk
    views/index.njk
    views/shop.njk
    views/product.njk
    views/cart.njk
    views/checkout.njk
    views/contact.njk
    views/about.njk
    views/register.njk
    views/signin.njk
    views/search.njk
    views/404.njk

netlify.toml
vite.config.js
package.json
```

---

## Step 8 — Dev & Build Workflow

```bash
# Install dependencies
npm install

# Start dev server with hot reload at http://localhost:3000
npm run dev

# Production build → output to public/
npm run build

# Preview production build locally
npm run view
```

The build output in `public/` contains:
- Flat HTML files (one per page), fully rendered with all Nunjucks resolved.
- A timestamped CSS file: `assets/main_YYYY_MM_DD_HH_MM.css`
- A timestamped JS bundle: `assets/app_YYYY_MM_DD_HH_MM.js`
- All images copied to `assets/images/`

---

## Step 9 — Deployment (Netlify)

1. Push the repository to GitHub.
2. Connect the repository to Netlify.
3. Netlify reads `netlify.toml` automatically:
   - **Build command:** `npm run build`
   - **Publish directory:** `public/`
4. Every push to `main` triggers an automatic build and deploy.

---

## Common Pitfalls

| Problem | Fix |
|---|---|
| Nunjucks `{% extends %}` not resolving | Ensure `FileSystemLoader` root in `vite.config.js` points to `src/` |
| CSS not loading in dev | Make sure `<link rel="stylesheet" href="/styles/input.css">` is in `base.njk` and the path starts with `/` |
| Images 404 in build | Add images to `viteStaticCopy` targets in `vite.config.js` |
| `__dirname` is not defined | Add `"type": "module"` to `package.json` and use `import.meta.url` — or add `import { createRequire } from 'module'` |
| Old jQuery plugin not working | Rewrite as an ES6 class module — do not wrap in `$()` |
| Active nav item not highlighted | Check `{% set activePage %}` is set correctly in each view template |
| Bootstrap grid still in HTML | Replace `row`/`col-*` with Tailwind `grid` or `flex` utilities |
| Font not loading | Replace Bootstrap's bundled fonts with a Google Fonts `<link>` in `base.njk` and `@theme` font token in `input.css` |
