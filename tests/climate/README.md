# Digitizing a published temperature series

This chart uses 21 January–December global annual land–ocean temperature anomalies from 2000 through 2020. The temperatures are in °C relative to the GISTEMP 1951–1980 baseline. The reference values come from the J–D column of the NASA GISTEMP v4 global monthly table, downloaded on 2026-11-28. The PNG was plotted for this check in Matplotlib. [NASA GISS dataset](https://data.giss.nasa.gov/gistemp/) · [Global data table](https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv)

1. Open TraceLoom and import [the chart](chart.png).
2. In Axis calibration, choose Crop plot area. Click the upper-left and lower-right corners of the axes. Enter X bounds 2000 and 2020, and Y bounds 0.2 and 1.2.
3. Pick ink on the blue line, recover the curve, and download the CSV. The original run sampled the line at the 2010 tick.
4. Run `node tests/climate/score.mjs path/to/your-export.csv`. To reproduce the score from the saved Chrome download, run `node tests/climate/score.mjs`.

The saved [browser export](browser-export.csv) has 366 columns. The closest exported x-coordinate to each reference year had a mean absolute digitization error of **0.00699°C** over all 21 reference points, with a maximum of **0.02472°C**. This compares the reconstructed line on this rendering with the underlying published numbers. Small changes in crop, ink choice, or rendering can change the recovered values. [Reference values](reference.csv)

## Credits

GISTEMP Team, 2026. *GISS Surface Temperature Analysis (GISTEMP), version 4.* NASA Goddard Institute for Space Studies. Accessed 2026-11-28. [Dataset and citation guidance](https://data.giss.nasa.gov/gistemp/)

Lenssen, N., G. A. Schmidt, M. Hendrickson, P. Jacobs, M. Menne, and R. Ruedy, 2024. *A GISTEMPv4 observational uncertainty ensemble.* Journal of Geophysical Research: Atmospheres, 129, e2023JD040179. [Publication](https://doi.org/10.1029/2023JD040179)

The plot is an original rendering of the cited data. To redraw it, run `python tests/climate/plot.py` with Matplotlib available. The bundled example used Matplotlib 3.11.2. [NASA open-data policy](https://pub.earthdata.nasa.gov/data_publication_guidelines)
