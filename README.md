# Yilun Chen | 陈逸伦

[Personal website](https://yilunc2020.github.io/) · Robotics & Machine Learning

The site is built with HTML, CSS, and JavaScript. GitHub Pages serves the root of the main branch.

- Edit the text, links, and posts in `index.html`.
- Edit typography, responsive layouts, and color themes in `styles.css`.
- Edit navigation, the photo viewer, and post controls in `site.js`.

All images and fonts are included in `assets/`. Font licenses are in `assets/fonts/`.

To preview the site locally, run `python3 -m http.server 8000` from the repository root and open <http://localhost:8000/>.

## Visitor map

The [footer counter](https://yilunc2020.github.io/#visitors) shows page views. It records one request to [LibreCounter](https://github.com/alexfernandez/librecounter) when the production homepage becomes visible. Reloading counts again. Local previews, changing sections and opening the map do not add views. The request includes the canonical homepage URL only, with no cookies, referrer, query string or fragment. The service estimates country from the request IP and provides [public aggregate statistics](https://librecounter.org/yilunc2020.github.io/show?days=36500). This is a public, approximate counter, so blocking and automated traffic can affect totals.

The `Refresh visitor totals` workflow runs twice per hour and can also be run from the Actions tab. It requests a 100-year window to cover the site's lifetime and publishes only the total and country counts to `views.json` on the separate [visitor-stats branch](https://github.com/yilunc2020/yilunc2020.github.io/tree/visitor-stats). Failed reads leave the last good snapshot in place. The top five shares use all recorded page views as the denominator, including views with unknown locations.

The map in `assets/visitor-world.json` uses public-domain [Natural Earth](https://www.naturalearthdata.com/) admin-0 boundaries (1:110m) and country label points (1:110m and 1:50m, with supplemental island coordinates). Each country has an x and y label point and an optional SVG path in a Robinson projection. Dots indicate countries, never an individual visitor's location.
