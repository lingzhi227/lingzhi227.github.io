# Lingzhi Yang — personal website

A static academic homepage for **https://lingzhi227.github.io/**.

## Content

The introduction is followed by three switchable sections: Highlights, Research, and Software. Highlights contains the selected systems projects, with measured results only. Research contains five papers, followed by BioWorkflow-Gym, BioWorkflow-Bench, and both FPGA projects. Software lists the four existing repositories. All content is in `index.html`; visual styles are in `styles.css`. `features.js` runs the live pictures of the highlights. `site.js` handles accessible tabs, fragment navigation, and author expansion. Without JavaScript, all three sections remain visible. There is no contact-links footer.

## Light and dark

`theme.js` keeps one state for the whole site in `localStorage`. Every page loads it in its head and has a button with `data-theme-button`. A change on one page also reaches the pages that are already open.

## MIMD Dataflow documentation

`mimd-dataflow/` is written by `tools/build_docs.py` from `docs-src/mimd-dataflow/`: `nav.json` is the list of contents, `index.html` the first page, the `.md` files are the inner pages and `figures/` the drawings. Edit the sources, then build and check the links (needs `pip install markdown pygments`):

```sh
python3 tools/build_docs.py --check
```

This also writes `sitemap.xml` and the search index. `grid.js`, `page.js` and `landing.css` in `mimd-dataflow/` belong to the first page and are edited in place. `docs-assets/` is shared by all documentation pages. To show a GitHub link in the header, set `repo` in `nav.json`.

With the local server running, `tools/previews/make.sh` renders the two images that appear when a link is shared.

## GPU and wafer page

`gpu-wafer/` introduces the newest project. `scene.js` draws the handover, `answers.js` holds the recorded answers of run v2-001, and `page.js` the demo and the two charts; the comments name the runs. The page shows measured results only.

## CSL-LLM-SDK page

`csl-llm-sdk/` is one page: the table of models (newest model first), the animation, the replay, and the speeds at long contexts. `wafer.js` draws the animation, `page.js` the replay and the chart. The numbers come from the `results.md` and `README.md` files of the models; the comment above the numbers in `page.js` says which run. To render the GIF again, from `csl-llm-sdk/`:

```sh
node tools/make_gif.js 780 | ffmpeg -y -f rawvideo -pix_fmt rgb24 -s 780x504 -r 20 -i - -vf "split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none" wafer.gif
```

## Preview

From this directory, run:

```sh
python3 -m http.server 8765
```

Then open http://localhost:8765/.

## Publish

GitHub Pages serves the `main` branch from the repository root. `.nojekyll` enables direct static-file serving. Updates pushed to `main` are published automatically.

## Images and fonts

Publication thumbnails are genuine overview-figure screenshots from the five supplied manuscripts. Project thumbnails come from their repositories and documentation. Asset provenance and crop information are recorded in `assets/publication-sources.json` and `assets/project-sources.json`.

The profile image is the owner's existing public GitHub avatar. Roboto is self-hosted under the SIL Open Font License; see `assets/fonts/OFL.txt`.

Layout inspiration: [Matthew Y. C. Cheung's homepage](https://matthewyccheung.github.io/) and the Highlights / Research / Software organization of [Qiayuan Liao's homepage](https://qiayuanl.github.io/). The implementation is a lightweight static site; no Jekyll build or third-party JavaScript is required.
