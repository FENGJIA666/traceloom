# TraceLoom

Recover a printed line as a dataset you can read, check and export. A locally trained pixel classifier and sequence model follow the selected ink across a raster chart. Each CSV row carries calibrated coordinates and its source of evidence.

[Open the workbench](https://fengjia666.github.io/traceloom/) · [Watch the narrated demo](https://fengjia666.github.io/traceloom/media/traceloom-demo.mp4) · [English captions](docs/media/traceloom-en.vtt)

## Try it in a minute

1. Open **Estuary tide ledger** and select **Recover trace**. The recorded chart image yields 448 readings. The 38 positions under the fold are drawn with a dashed line.
2. Move **Data probe** with the arrow keys or open **Browse all readings**. The probe at the initial center position reads 12.027 h and 1.638 m, marked **inferred**.
3. Choose **Crossing traces** and recover it. Select **Place anchor**, then choose the upper blue branch just to the right of the fold, around 54% across and 26% down. The model reroutes the series through that point. **Remove anchor** restores the original fit.
4. Select **Download CSV**. Each column of the plot yields an x-coordinate, y-coordinate and one evidence label: visible ink, inferred or anchored.

To read your own chart, use **Import image** for a PNG, JPEG or WebP up to 12 MB. **Axis calibration → Crop plot area** sets the plotting rectangle in two clicks. Enter the values at its left, right, bottom and top edges. **Pick ink** samples a line pixel. Then recover, inspect and export. The app scales uploads proportionally to at most 512 × 240 pixels. It supports a single-valued line, one value per x-coordinate, with linear horizontal and vertical axes.

Each point-placement tool focuses the chart. Use arrows for a one-pixel move, Shift + arrows for ten pixels, Enter to place and Escape to cancel. The recovered series is also available in a native HTML table.

## Method

- **Learn the ink match.** A four-weight logistic classifier was fitted to 12,000 procedurally labeled color pairs with seed 27011. Its three features compare RGB distance, channel-difference patterns and chroma. Training positives mix selected inks with light paper at varied opacity. Training negatives include background colors, weak ink mixtures and other pigments. The frozen observation weights ship with the app.
- **Follow the line.** Each x-column is a time step and each possible y-position is a state. Viterbi decoding finds a globally coherent path using clipped negative log observation scores and a quadratic penalty for vertical movement. A user anchor restricts its column to the selected row before the model recomputes the path.
- **Bridge and label.** The model marks supported positions by their ink score, interpolates interior gaps between observations or user anchors and extends the nearest supported position at the outer edges. Other colors or identical-ink branches can be handled by sampling a new ink or supplying an anchor. A fully hidden excursion needs a human reference to set its height.
- **Calibrate.** Axis bounds map pixel centers onto user-defined linear scales. The exported CSV labels the human anchor separately from observed and estimated positions.

## Reproduce the checks

Serve the repository's static site with Python, or any HTTP file server.

```sh
python3 -m http.server 8080 --directory docs
```

Open http://localhost:8080. The application uses native browser modules, Canvas, File and Blob APIs. There are no runtime package installs, external model endpoints or API keys.

Run from the repository root using Node.js 22 or newer.

```sh
node --test tests/model.test.mjs
node tests/benchmark.mjs
node tests/independent/check.mjs
node tests/climate/score.mjs
```

To refit the bundled weights, run `node scripts/train.mjs`. Its fixed seed and fixed training order reproduce [the model](docs/weights.mjs). Both the chart benchmark and the independent chart checks use the same inference module as the browser.

| Comparison on 24 synthetic tide charts | Columns | TraceLoom MAE (px) | Nearest-color baseline MAE (px) |
| --- | ---: | ---: | ---: |
| Entire plotting area | 5,760 | 0.558 | 10.752 |
| Fully covered intervals | 479 | 3.688 | 3.514 |

The benchmark uses 24 seeds distinct from the demo fixtures, with 240 × 112 pixels, variable wave shapes, a contrasting trace, printed marks and a masked stripe. The baseline picks the nearest RGB color independently in each column and interpolates gaps. MAE measures absolute vertical distance from the generator's continuous reference line. The generator supplies only RGBA pixels and an ink choice to inference. These values describe this synthetic test family.

An [independent raster test](tests/independent/check.mjs) supplies a new curve family, calibration range, unseen mask and hidden peak. A separate [NASA GISTEMP test](tests/climate/README.md) uses a fresh Matplotlib rendering of 21 publicly reported annual values. The saved Google Chrome CSV has a mean absolute digitization error of **0.00699 °C** at the closest x-coordinate to each year. The test directory includes the inputs, reference values, browser export and scoring code.

## Project and credits

TraceLoom was created during AI OpenBuild 2026. The workbench, original icon, fixture renderer, synthetic training data, fitted observation weights, inference engine, plots, evaluation scripts and walkthrough were produced for this entry. The application uses system fonts and built-in browser APIs. It ships without an external machine-learning library or pretrained model.

The tide ledger and crossing chart are procedurally generated illustrations. No participant or student records are used. The external climate validation uses the NASA GISTEMP Team's public data and Matplotlib to render the test input. Data attribution, the scientific source and reproduction details are [included with that fixture](tests/climate/README.md).

OpenAI Codex assisted with implementation, evaluation, writing and demo production. Devpost lists the human entrant separately from the AI assistance.
