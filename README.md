# Leaf & Ledger online store

A demo shopping website for an invented shop that sells plants and desk goods, built with React, React Router and Tailwind CSS.

Live demo: https://arnavnath2003.github.io/react-ecommerce-store/

Leaf & Ledger is not a real business. Products, prices and ratings are sample data, accounts live only in your browser, and checkout takes no payment.

## Screenshots

Home page (desktop):

![Home page with the hero, the shop's promises and category tiles](docs/screenshots/home.png)

Shop with a category, a price limit, "in stock only" and a sort order applied. All of it is in the address bar:

![Shop page filtered to the Desk category, up to ₹1,500, in stock only, price low to high](docs/screenshots/shop-filters.png)

Product page:

![Product page for the Arc Desk Lamp with price, saving, stock state and quantity stepper](docs/screenshots/product.png)

Cart with the WELCOME10 coupon:

![Cart page with three products, the coupon applied and free shipping](docs/screenshots/cart.png)

Checkout, with the single demo payment step:

![Checkout page with the delivery address form, the demo payment option and the order summary](docs/screenshots/checkout.png)

Phone size, home and shop:

<p>
  <img src="docs/screenshots/phone-home.png" alt="Home page on a phone" width="300" />
  <img src="docs/screenshots/phone-shop.png" alt="Shop page on a phone with two filters applied" width="300" />
</p>

## Features

- **Catalogue**: 24 sample products in five categories. Every product picture is an SVG drawn in code from shape data (`src/data/art.json`); there are no photos.
- **Home page**: hero, the shop's promises (free shipping from ₹999, the WELCOME10 coupon, self-service cancellation, no payment details), category tiles, bestsellers and new arrivals.
- **Shop page**: debounced search, category filter, price range, "in stock only", five sort orders (newest, price low to high, price high to low, top rated, most popular) and numbered pages of 12. Filters live in the URL query string, so a filtered view can be linked, reloaded and stepped through with the back button. Removable filter chips, an empty state, and a filter panel on phones.
- **Product page**: illustration, price with compare-at price and percentage off, badge, stock state (in stock, low stock at 5 or fewer, out of stock), a quantity stepper limited by stock and by 10 per item, add to cart, wishlist toggle, features, specifications table and related products.
- **Cart**: a slide-over panel and a `/cart` page. Change quantities, remove lines, apply WELCOME10 (10% off), see the shipping rule (₹79, free when the total after the discount is ₹999 or more) and the total. A toast confirms each addition.
- **Wishlist** page. The cart and the wishlist are saved in `localStorage`.
- **Demo accounts**: register and sign in with validation. The demo customer exists from the start (see below). Passwords are stored only as a salted SHA-256 hash.
- **Protected pages**: checkout and orders send a visitor to sign in and bring them back to the page they asked for afterwards.
- **Checkout**: delivery address form with validation (10-digit phone, 6-digit pincode, Indian states), order summary, one demo payment option ("Pay on delivery (demo)"), and a confirmation page with an order number such as `LL-000001`. Placing an order reduces the stock saved in the browser.
- **Orders**: order history, an order page with a status timeline, and cancellation while the order is still placed (the items go back into stock).
- **Two data modes**: "local" (the default, used by the live demo) needs no server. "REST" talks to the companion API when the site is built with `VITE_API_URL`.
- **Also**: 404 page, loading skeletons, a page title and meta description per route, a skip link, focus moved to the page content on navigation, a cart panel that keeps keyboard focus inside and closes on Escape, an SVG favicon, layouts from 360 px phones to wide screens, and reduced animation for visitors who ask for it.

### Demo account

| Email                     | Password       |
| ------------------------- | -------------- |
| `asha@leafledger.example` | `Customer@123` |

This password is published on purpose and works only in this demo. The sign-in page also has a button that fills it in.

## Tech stack

- JavaScript (ES modules), no TypeScript
- React 19 with Context API and `useReducer` for state
- React Router 7
- Tailwind CSS 4 (through the `@tailwindcss/vite` plugin)
- Vite 8
- Vitest 4, React Testing Library and `@testing-library/user-event`, with jsdom
- ESLint 10 and Prettier 3
- GitHub Actions for CI and for deployment to GitHub Pages

## Getting started

You need Node.js 20.19 or newer and npm.

```bash
git clone https://github.com/ArnavNath2003/react-ecommerce-store.git
cd react-ecommerce-store
npm ci
```

| Command           | What it does                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `npm run dev`     | Starts the development server. Open the address it prints, which ends in `/react-ecommerce-store/`. |
| `npm test`        | Runs all tests once.                                                                                |
| `npm run lint`    | Runs ESLint; any warning fails.                                                                     |
| `npm run build`   | Builds the production site into `dist/`, including `dist/404.html`.                                 |
| `npm run preview` | Serves the built `dist/` folder locally.                                                            |
| `npm run format`  | Formats every file with Prettier (`npm run format:check` only checks).                              |

### REST mode

By default the app runs in local mode. To build it against the companion API ([ecommerce-rest-api](https://github.com/ArnavNath2003/ecommerce-rest-api)) instead, give the API's address when building or starting the dev server:

```bash
VITE_API_URL=http://localhost:4000 npm run build
```

Vite reads the variable at build time; `.env.example` shows the same setting for a `.env` file. Give the server address only: the app adds `/api` itself. The footer shows which mode a build runs in.

## Project structure

```
.github/workflows/    ci.yml (lint, test, build for pushes and pull requests to main) and deploy.yml (GitHub Pages)
docs/screenshots/     the images in this README
public/favicon.svg    the SVG favicon
index.html            the page shell: Google Fonts link, default title and meta description
vite.config.js        base path for GitHub Pages, the 404.html copy, Vitest settings
src/
  main.jsx            creates the data layer and mounts the app inside BrowserRouter
  App.jsx             the route table
  index.css           Tailwind import and the brand theme (colours, radii, font)
  data/               brand.json, catalogue.json and art.json from the shared design pack, plus the list of Indian states
  services/           the data layer: index.js picks localAdapter.js or restAdapter.js; ApiError.js, password.js
  context/            contexts and providers for the data layer, auth, cart (with cartReducer.js), wishlist and toasts
  lib/                plain functions: pricing, catalogue search and sorting, URL filters, validation, orders, storage
  hooks/              useAsync, useForm, useDebouncedCallback, usePageMeta, useCartSync, useSignOut
  pages/              one component per route
  components/         layout, product, shop, cart, orders and auth pieces, and generic UI (ui/)
  test/               user-flow tests and the helper that renders the whole app
```

Unit tests sit next to the file they test (`*.test.js`, `*.test.jsx`).

## How it works

### One data layer, two adapters

Screens never call `fetch` or `localStorage` for shop data. They get an object from `useApi()` (`src/context/ApiContext.js`) with the methods listed in the JSDoc of `src/services/index.js`: `register`, `login`, `me`, `logout`, `listCategories`, `listProducts`, `getProduct`, `placeOrder`, `listOrders`, `getOrder` and `cancelOrder`. `createApi()` in the same file decides which adapter to build:

- **Local adapter** (`src/services/localAdapter.js`), used when `VITE_API_URL` is empty. It answers from the bundled `catalogue.json` and keeps accounts, the session, orders, the order counter and changed stock levels in `localStorage` under keys that start with `leaf-ledger:`. It applies the same business rules as the API contract: it validates input with the same functions the forms use, checks stock and the 10-per-item limit, recomputes prices from its own catalogue, numbers orders `LL-000001`, `LL-000002` and so on, and puts stock back when an order is cancelled. It waits 250 ms before each answer so that the loading states are exercised as they would be with a server.
- **REST adapter** (`src/services/restAdapter.js`), used when `VITE_API_URL` is set. Each method calls one endpoint of the shared API contract with `fetch`. The token from `/api/auth/login` or `/api/auth/register` is stored in `localStorage` and sent as `Authorization: Bearer <token>` on protected calls. Error bodies become an `ApiError` with the contract's code, message, status and field details; a request that cannot reach the server becomes a `NETWORK` error. The contract builds an order from a cart kept on the server, while this shop keeps the cart in the browser so visitors can shop before signing in, so `placeOrder` first empties the server cart, copies each browser cart line with `PUT /api/cart/items/:productId`, and then calls `POST /api/orders`.

Both adapters return the same shapes and throw the same `ApiError` (`src/services/ApiError.js`), so the screens do not know which one they use. `fieldErrors()` turns an error's details into `{ field: message }` for the forms.

### State management

`src/context/AppProviders.jsx` nests the providers in dependency order: data layer, toasts, auth, cart, wishlist.

- **Cart** (`src/context/cartReducer.js`, `src/context/CartProvider.jsx`): a pure reducer handles every change (`item_added`, `quantity_set`, `item_removed`, `coupon_applied`, `cleared`, `panel_opened` and others). It caps every quantity with `purchaseLimit()` (the stock, but never more than 10), whatever a screen asks for. The provider saves `{ items, couponCode }` to `localStorage` in an effect, computes the totals with `cartTotals()` in a `useMemo`, and shows the toast when something is added.
- **Cart freshness** (`src/hooks/useCartSync.js`): the cart keeps a copy of each product, which goes stale when stock changes (for example after an order). When the app starts and when checkout opens, the products in the cart are read again; quantities are cut to the stock that is left, sold-out or removed products are dropped, and the visitor is told.
- **Auth** (`src/context/AuthProvider.jsx`): a reducer with `status` (`loading` until the saved session has been checked with `api.me()`, then `ready`) and `user`.
- **Wishlist** (`src/context/WishlistProvider.jsx`): a reducer over a list of product slugs, saved to `localStorage`. When the wishlist page finds a saved product that is no longer sold, it takes the slug off the list and tells the visitor, so the header count and the page agree.
- **Toasts** (`src/context/ToastProvider.jsx`): a queue shown in a `role="status"` live region, each toast closing itself after five seconds.

All `localStorage` access goes through `createJsonStore()` in `src/lib/storage.js`, which namespaces the keys, treats damaged JSON as missing, and falls back to in-memory storage when the browser blocks `localStorage`.

### Money rules

`src/lib/pricing.js` holds the shop's rules from `brand.json`, and the cart, the checkout summary and the local adapter all use the same `cartTotals()` function. The coupon is taken off first (10%, rounded to a whole rupee); shipping is ₹79 unless the amount after the discount is ₹999 or more; total = subtotal − discount + shipping. So a coupon can bring a cart below ₹999 and make shipping chargeable again, which is tested.

### Routing

`src/main.jsx` wraps the app in `BrowserRouter` with `basename={import.meta.env.BASE_URL}`, which Vite sets from `base: '/react-ecommerce-store/'` in `vite.config.js`. The routes are in `src/App.jsx`; all of them render inside `src/components/layout/Layout.jsx`, which scrolls to the top on a new page (but not on back and forward) and moves keyboard focus to the main content.

- **Protected pages**: `src/components/layout/RequireAuth.jsx` wraps `/checkout` and `/orders/*`. A visitor who is not signed in is redirected to `/signin?next=<the page they wanted>`, and the sign-in and register pages send them there afterwards. `safeNextPath()` in `src/lib/authRedirect.js` accepts only paths inside the app, so the parameter cannot send anyone to another site.
- **Deep links on GitHub Pages**: GitHub Pages has no server-side routing. A small Vite plugin in `vite.config.js` copies `dist/index.html` to `dist/404.html` after each build. When someone opens or reloads an address such as `/react-ecommerce-store/product/arc-desk-lamp`, GitHub Pages answers with `404.html` (with HTTP status 404), the app boots from it, and React Router renders the right page. An unknown address shows the app's own 404 page.
- **Titles**: `src/hooks/usePageMeta.js` sets `document.title` and the meta description for each route.

### Shop filters in the URL

The shop's filters are not React state. `src/pages/ShopPage.jsx` reads them from the query string on every render with `parseShopParams()` and writes changes with `buildShopParams()` (`src/lib/shopParams.js`). Default values are left out to keep links short, malformed values (an unknown category or sort order, a page number below 1, a price that is not a whole number) fall back to the defaults, and any filter change returns to page 1. `useAsync()` (`src/hooks/useAsync.js`) loads each result and ignores answers that arrive after the filters changed, so a slow old request cannot overwrite a newer one; while the next result loads, the previous one stays on screen, dimmed.

The search box in the header (`src/components/layout/SearchBox.jsx`) is an uncontrolled input. On the shop page it writes `?search=` 300 ms after typing stops (`useDebouncedCallback`) and replaces the history entry instead of adding one per keystroke; on other pages, submitting it opens the shop with the term. A term that is still waiting to be written is dropped when the visitor moves to another page, so a quick click on a product is never undone by the search a moment later. Search works like one more filter, so it keeps the category and the other filters that are set. Filtering, searching (every word must match the name, short description, tags or category name) and sorting are plain functions in `src/lib/catalogueQuery.js`, which the local adapter uses to answer `listProducts`.

### Forms and validation

Validation rules are plain functions in `src/lib/validation.js`: a phone number is exactly 10 digits, a pincode exactly 6 digits, a password at least 8 characters with a letter and a digit. The `useForm()` hook (`src/hooks/useForm.js`) shows a field's error once the field has been left or the form submitted, moves focus to the first field with a problem, and places field errors from the data layer (`ApiError` details) under the matching inputs. Inputs are linked to their hint and error text with `aria-describedby` and marked with `aria-invalid`.

### Demo accounts

Accounts are a local demo and not real security. `src/services/password.js` hashes `salt:password` with SHA-256 from the browser's Web Crypto API, with a random 16-byte salt per account, so the plain password is never written to `localStorage`. But SHA-256 is far too fast for storing passwords, and everything runs in a browser that the visitor controls. A real shop would hash passwords on a server with a slow algorithm. The demo customer from `brand.json` is created the first time the account list is read, and a session is a random token plus the user id in `localStorage`.

### Pictures, styling and accessibility

- `src/components/product/ProductArt.jsx` turns the shapes in `art.json` (rectangles, circles, ellipses, paths and lines on a 200 × 200 canvas) into SVG elements, filling the colour slots with each product's own colours.
- `src/index.css` defines the brand colours, radii and font as Tailwind theme values and removes Tailwind's default palette, so only brand colours can be used. `src/theme.test.js` fails if these values drift from `brand.json`.
- The cart, menu and phone filter panels use `src/components/ui/SlideOver.jsx`, built on the native `<dialog>` element with `showModal()`: the page behind becomes inert, Escape closes the panel, and focus returns to the button that opened it. A small key handler wraps Tab and Shift+Tab around inside the panel.
- The only movement is the panels sliding in, toasts appearing and the skeletons pulsing. All three are switched off when the visitor's system asks for reduced motion.

## Testing

```bash
npm test
```

308 tests in 19 files run with Vitest in jsdom:

- **Business logic**: cart totals, the coupon, the shipping threshold and the quantity limits (`src/lib/pricing.test.js`, `src/context/cartReducer.test.js`); search, filters, sorting and pagination (`src/lib/catalogueQuery.test.js`); reading and writing the URL filters (`src/lib/shopParams.test.js`); form validation (`src/lib/validation.test.js`); order numbers, cancellation rules and the status timeline (`src/lib/orders.test.js`).
- **Data layer**: the local adapter's rules, accounts, password hashing, orders and stock (`src/services/localAdapter.test.js`); the REST adapter with a mocked `fetch`, checking each request's path, method, body and `Authorization` header, token handling, and how error responses and network failures become `ApiError`s (`src/services/restAdapter.test.js`); the choice between adapters (`src/services/index.test.js`).
- **User flows** with React Testing Library and `user-event`, rendering the whole app in a memory router (`src/test/`): adding to the cart and checking the totals in the panel; quantity limits; coupon and shipping; the wishlist; shop filters read from and written to the URL, the debounced search and the back button; the sign-in redirect for protected pages and the return afterwards; registration; checkout form validation; placing an order, the confirmation, order history and cancellation; page titles, the 404 page and the footer.
- **Components and hooks**: `ProductArt`, `useAsync`, `useDebouncedCallback`, and a check that the Tailwind theme matches `brand.json`.

**How REST mode was tested.** The REST adapter is covered by the unit tests in `src/services/restAdapter.test.js`, which replace `fetch` with a mock. In addition, a REST-mode build (`VITE_API_URL=http://localhost:4201`) was driven in a headless browser against a small throwaway stub server that answered the categories, products, login, cart and orders endpoints. The run went through the home page, a category, a product page, sign-in, placing an order with WELCOME10 (`DELETE /api/cart`, `PUT /api/cart/items/:productId`, then `POST /api/orders`), the confirmation, a cancellation and the order history. It confirmed that the catalogue requests carried no credentials and that every cart and order request carried the bearer header. The stub is not part of this repository, and the app has not yet been run against the real [ecommerce-rest-api](https://github.com/ArnavNath2003/ecommerce-rest-api).

The production build was also checked in a headless browser, served under `/react-ecommerce-store/` by a local server that behaves like GitHub Pages (unknown paths get `404.html`). The checks covered the main flows at desktop and phone sizes with no console errors or failed requests, and confirmed that deep links and unknown addresses work.

CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm run lint`, `npm test` and `npm run build` on Node 20 for every push and pull request to `main`.

## Limitations and possible next steps

- Local mode is a demo: everything is stored in one browser, and anyone can read or change it in the developer tools. Stock changes are visible only in that browser.
- The demo password hashing is not real security (see "Demo accounts" above).
- In local mode no one packs or ships orders, so an order stays "Placed" until it is cancelled. The timeline shows the later steps for orders that the REST API has moved on.
- Opening a deep link on GitHub Pages returns HTTP status 404 even though the page works. This is a property of the `404.html` approach; a host with rewrite rules would answer 200.
- In REST mode the browser cart is copied to the server only when the order is placed, so the cart does not follow a customer to another device.
- Not built: product reviews, more than one coupon at a time, saved addresses, password reset and real payments.
- `package.json` has an `overrides` block that pins four packages deep inside ESLint's cache dependencies (`flat-cache`, `cacheable`, `@cacheable/memory`, `@cacheable/utils`). Their newest versions declare Node 22, which made `npm ci` print engine warnings on Node 20, the version CI uses. Remove the block when CI moves to Node 22.
- Possible next steps: run the REST mode against the companion API in CI, add end-to-end browser tests, and split the code by route to make the first download smaller.

## Related repositories

- [react-ecommerce-store](https://github.com/ArnavNath2003/react-ecommerce-store): this web store
- [ecommerce-admin-dashboard](https://github.com/ArnavNath2003/ecommerce-admin-dashboard): the staff dashboard
- [ecommerce-rest-api](https://github.com/ArnavNath2003/ecommerce-rest-api): the REST API
- [react-native-shop-app](https://github.com/ArnavNath2003/react-native-shop-app): the mobile app

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 Arnav Nath.
