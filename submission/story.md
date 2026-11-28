## A tide chart worth measuring

A printed tide chart can show the shape of a whole day. A student comparing water levels needs something more specific. What height does the curve reach at a given hour? Which readings come directly from visible ink? TraceLoom turns that picture into a table and keeps each reading connected to its place on the chart.

## Follow the ink

Open **Estuary tide ledger**, a fictional 24-hour record drawn for this project. Sample the trace color and recover the curve. Sweep through the readings to follow the shape of the tide. Near 3 hours, the curve reads 2.57 metres on visible ink. Just past noon, it reads 1.64 metres inside the paper fold. The exported CSV carries those coordinates and their evidence labels into a spreadsheet.

Try **Crossing traces** for a different challenge. Two routes share the same ink. Place an anchor on the branch you want to follow and compare the new path with the source. The reader supplies one piece of context. The model carries that decision across the picture.

## What the model sees

A compact logistic model, trained on 12,000 labeled synthetic color pairs, scores each pixel against the selected ink. A dynamic-programming search weighs those scores against the distance a path travels between adjacent columns. A stray fleck can match the ink perfectly. Looking both ways along the chart helps the search follow the continuous curve past that fleck.

A fold in the tide ledger hides the printed line for 38 columns. TraceLoom interpolates across the fold, labels those readings **inferred**, and preserves that label in the CSV. Of the 448 readings in this example, 410 have visible ink. On two branches drawn in the same color, an anchor identifies the branch the reader means.

## Testing against known curves

The event-built benchmark compares each recovered height with the curve used to draw 24 fresh synthetic charts. Across 5,760 columns, TraceLoom averaged **0.558 pixels of vertical error**. Over the same 5,760 columns, choosing the closest ink color in each column and interpolating gaps averaged 10.752 pixels of error. Across 479 fully hidden columns, TraceLoom’s interpolated heights averaged 3.688 pixels of error. The CSV identifies these estimates for anyone using the data downstream.

We also plotted 21 published NASA GISTEMP annual temperature anomalies from 2000 through 2020 with Matplotlib. We imported the resulting image, calibrated its axes, and matched the exported values to the 21 source observations. On that chart, mean absolute digitization error was **0.007 °C**. [Reproduce the chart reading](https://github.com/FENGJIA666/traceloom/tree/main/tests/climate) · [NASA GISTEMP data](https://data.giss.nasa.gov/gistemp/)

## Built during AI OpenBuild

**FENGJIA666** entered solo and directed the project. OpenAI Codex agents helped design, implement and test the browser app, develop the training and benchmark scripts, and produce the article and video. The two interactive sample charts, synthetic training data, model and interaction design were created for this event. NASA supplied the published observations for the separate climate-chart check. The app uses JavaScript, HTML Canvas and CSS. Training and benchmark runs use Node.js.

The walkthrough uses captures of the running app, edited with Playwright, Pillow and FFmpeg. Its English narration uses Bryce Beattie's Piper model trained on the public-domain LJ Speech dataset. [Narration model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD)
