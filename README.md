# irisgau.github.io
Iris's Github Page

Hi there! I've built this site using Github Pages and Jekyll. Visit https://www.irisgau.com/ to see it come together. Feel free to connect to learn more.

## Updating the homepage

Everything is in the `docs` folder.

- **Add art to the homepage:** put a `.jpg` or `.png` in `docs/assets/images/table`. The first 12 files, in name order, start out on the page, and the rest come out with "add another". The number at the front of the name sets the order. Images show at half their pixel width, up to a limit, so about 450px wide works well. A `.png` with a see-through background looks like a sticker.
- **Add a mini app:** add an entry to `docs/_data/apps.yml`.
- **Change where things start out:** edit the spots list in `docs/_includes/table.html`.
- **Update The room you fill:** in the `social-viz` project, run `npx vite build --base=./` and copy what's in `dist` to `docs/the-room-you-fill`.
