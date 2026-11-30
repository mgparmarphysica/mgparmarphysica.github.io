# Site rules (from the site owner)

- When asked to update anything, make the change and push it to `main` straight away. Do not ask for permission first.
- Keep the red-and-white theme (accent `#b0172f` on white). Fonts: Space Grotesk headings, IBM Plex Sans body, STIX Two Text italic for kets/math.
- Name: "Manakkumar G. Parmar" everywhere (headings, titles, meta, footer, share image); "M. G. Parmar" only as the short brand in the top-left. Never the full middle name. "Manak Parmar" (the name he goes by) appears on the home page title, description, About text and JSON-LD for search. Publication author lists keep "M. Parmar" as published. Describe him as a PhD student (HRI, Quantum Information and Computation group), never as "physicist".
- Profile links order: Google Scholar, ORCID, INSPIRE-HEP, then the rest. Include YouTube (https://www.youtube.com/@manak.parmar).
- Do not show citation counts anywhere.
- Publications list follows INSPIRE-HEP: https://inspirehep.net/authors/3098321
- No "Beyond research" content: no languages, skills, coursework, outreach or service sections.
- One HTML page per section; shared styles in `style.css`.
- SEO is set up and submitted: never rename pages or other files, and don't change SEO files or tags (`<head>` meta/canonical/Open Graph/JSON-LD, `sitemap.xml`, `robots.txt`, favicons, `og-image.png`, `404.html`, the Google verification file) unless asked. Edit page bodies directly.
- The site must work at every screen size (320px phones to wide desktops); check narrow and wide layouts after changes.
- Home page shows the portrait (`profile.jpg`). Research page has the interactive figures in `qic.js`: Bloch sphere (state on the surface, gates, measurement), Bell-pair circuit, quantum Otto engine.
- Every page loads `bg.js`: an interactive spin-bath background (pointer aligns spins, click measures). Footer carries a one-line hint about it.
- Projects page: no report links. The branching-fractions project is the M.Sc. dissertation.
- All link buttons look alike: red background (`#b0172f`), white text. Home has a "Contact me" button linking to `contact.html#message`.
- Contact form (name and message required, email optional) posts to Web3Forms when `W3F_KEY` in contact.html is set, otherwise to FormSubmit AJAX; both deliver to the GitHub account email mgparmar.physica@gmail.com.
- Logo: bold white "MGP" (Inter Black outlines) on a red gradient rounded square. Browser-tab icon only, never in the page header. `favicon.svg`/`favicon.ico` use the tall, heavy small-size version; `apple-touch-icon.png`/`favicon-192.png` use the roomier version. Icon links carry `?v=N`; bump N when the icon changes.
- Footer reads "Manakkumar G. Parmar · PhD student, Harish-Chandra Research Institute · Last updated <Month Year>". Never use the full middle name. Update the month and year on every page whenever the site changes.
- Home links point to `./` (the canonical root), not `index.html`.
