# dpubuiltz.github.io

My portfolio, made with HTML, CSS, JavaScript and AI-assisted development. Live at https://dpubuiltz.github.io

- `content.json` holds every word, link and picture on the page
- `admin/` is the panel that edits it, with a live preview. Publishing needs a GitHub key that only the owner has
- `page.js` turns the content into the page, and `icons.js` holds the icons ([Lucide](https://lucide.dev), ISC, and [Simple Icons](https://simpleicons.org), CC0)
- `scripts/refresh.mjs` runs on GitHub every six hours and saves live GitHub and LeetCode numbers in `live.json`
- `resume.html` is the printable résumé, from the same content
- `fx.js` is the WebGL2 particle engine behind the page
- Smooth scrolling by Lenis, scroll motion by GSAP
- `visualiser/` is the [algorithm visualiser](https://dpubuiltz.github.io/visualiser/), with its own README
