# Lingzhi Yang — personal website

A static academic homepage for **https://lingzhi227.github.io/**.

## Content

Four switchable sections: Highlights, Research, Software and About. Highlights is what a visitor sees first; the introduction of the person is in About. Highlights contains the selected systems projects, with measured results only. Research contains five papers, followed by BioWorkflow-Gym, BioWorkflow-Bench, and both FPGA projects. Software lists the four existing repositories. All content is in `index.html`; visual styles are in `styles.css`. `features.js` runs the live pictures of the highlights. `site.js` handles accessible tabs, fragment navigation, and author expansion. Without JavaScript, all three sections remain visible. There is no contact-links footer.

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

`gpu-wafer/` introduces the newest project in three phases, each with the design and its results. `scene.js` draws the three arrangements and the texts below them, `answers.js` holds the recorded prompt and answer. Where the numbers come from:

- Phase 1: run v2-001 on a CS-3 and the relay of 4 December 2026.
- Phase 2: GPUs, runs g1-oss-40-001 and s1-qwen-4x40-002 (vLLM 0.19); CS-3, run v2-001 for GPT-OSS-20B and int-run-001 for Qwen3.8-27B. The link is calculated with 100 Gb/s, layer by layer.
- Phase 3: run x2-run-001 (several users) and s1-oss-40-003, s1-qwen-4x40-001 (GPUs alone). The wafer is a clock with times measured on a CS-3. The table of the predictions: g4a-001, g4b-001, x4-run-001, x2-run-001.

## CSL-LLM-SDK page

`csl-llm-sdk/` is one page: the table of models (newest model first), the animation, the replay, and the speeds at long contexts. `wafer-six.js` draws the whole wafer and `layer-six.js` one layer step by step; `wafer.js` and `layer.js` draw the first layout (still used on the GPU and wafer page), `page.js` the replay and the chart. The numbers come from the `results.md` and `README.md` files of the models; the comment above the numbers in `page.js` says which run. To render the GIF again, from `csl-llm-sdk/`:

```sh
node tools/make_gif.js 780 504 | ffmpeg -y -f rawvideo -pix_fmt rgb24 -s 780x504 -r 20 -i - -vf "split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none" wafer.gif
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

## Jetson VLM page

`jetson-vlm/` is one page about the vision-language model on a Jetson Orin Nano against NVIDIA's TensorRT-Edge-LLM: the race of the two stacks, the headline table, then decode, time to first token, the nine answer checks and how it was measured. `scene.js` draws the race (also on the homepage card) and the decode step, `answers.js` holds the 64 recorded answer tokens of each stack, `charts.js` the six charts, each with its numbers in a table. Every number comes from `docs/report.md` and `results/` of https://github.com/lingzhi227/jetson-vlm (measured 9 and 10 December 2026, both stacks in the same session).

## Coral NPU page

`coral-npu/` presents int8 kernels for Google's open-source Coral NPU (repository `lingzhi227/coral-npu`). The page has four parts:

- the race of one convolution layer, official kernel against ours;
- the convolution results;
- the matrix engine: block schedule animation and charts against the hardware limits;
- the vector unit.

Files:

- `scene.js` draws `Coral.race` (also on the homepage) and `Coral.block`.
- `charts.js` reuses the drawing functions of `jetson-vlm/charts.js` with this page's data.
- Every number comes from `docs/report.md` of the coral-npu repository: cycle-accurate RTL model, commit 1a274a0.
