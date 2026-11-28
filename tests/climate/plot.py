"""Render a reference chart from the bundled NASA GISTEMP annual data."""
import csv
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

root = Path(__file__).parent
with (root / "reference.csv").open() as stream:
    data = list(csv.DictReader(stream))
years = [int(r["year"]) for r in data]
values = [float(r["temperature_anomaly_c"]) for r in data]
figure = plt.figure(figsize=(5.2, 2.8), dpi=100)
axis = figure.add_axes([0.13, 0.19, 0.82, 0.68])
axis.set(xlim=(2000, 2020), ylim=(0.2, 1.2), xlabel="Year", ylabel="Anomaly (°C)")
axis.set_xticks(range(2000, 2021, 5))
axis.tick_params(labelsize=8)
axis.set_title("Global annual surface temperature anomaly", fontsize=10, loc="left")
axis.grid(color="#d7dcdd", linewidth=0.5)
axis.plot(years, values, color="#167b91", linewidth=2.5, solid_capstyle="round")
figure.savefig(root / "chart.png", dpi=100)
