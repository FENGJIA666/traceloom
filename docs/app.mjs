import { makeFixture, samples } from "./fixtures.mjs";
import {
  recoverTrace,
  pointValue,
  provenance,
  makeCSV,
  axisValue,
} from "./model.mjs";

const $ = (id) => document.getElementById(id);
const plot = $("plot"),
  ctx = plot.getContext("2d");
const state = {
  image: null,
  original: null,
  ink: [],
  axes: {},
  units: [],
  result: null,
  anchor: null,
  mode: null,
  cursor: { x: 0, y: 0 },
  cropStart: null,
  view: "source",
  probe: 0,
  name: "",
  key: "tide",
  sourceCanvas: null,
};
let uploadRevision = 0;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const fmt = (value) => Number(value.toFixed(3)).toString();
const hex = (ink) =>
  "#" +
  ink
    .map((x) => Math.round(x).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
const status = (s) => {
  $("plot-help").textContent = s;
};
function updateAxes() {
  for (const key of Object.keys(state.axes)) $(key).value = state.axes[key];
  for (const [target, axis, reverse] of [
    ["x-ticks", "x", false],
    ["y-ticks", "y", true],
  ]) {
    const children = Array.from({ length: 5 }, (_, i) => {
      const span = document.createElement("span");
      const n = reverse ? 4 - i : i;
      span.textContent = fmt(
        axisValue(n, 5, state.axes[axis + "Min"], state.axes[axis + "Max"]),
      );
      return span;
    });
    $(target).replaceChildren(...children);
  }
  const [xu, yu] = state.units;
  const tide = state.key === "tide",
    crossing = state.key === "crossing";
  $("axis-x-title").textContent =
    (tide || crossing ? "TIME" : "X") + (xu ? " (" + xu + ")" : "");
  $("axis-y-title").textContent =
    (tide ? "WATER LEVEL" : crossing ? "SIGNAL" : "Y") +
    (yu ? " (" + yu + ")" : "");
  $("x-header").textContent = "X" + (xu ? " (" + xu + ")" : "");
  $("y-header").textContent = "Y" + (yu ? " (" + yu + ")" : "");
}
function installImage(image) {
  state.image = image;
  const source = document.createElement("canvas");
  source.width = image.width;
  source.height = image.height;
  source
    .getContext("2d")
    .putImageData(
      new ImageData(
        new Uint8ClampedArray(image.data),
        image.width,
        image.height,
      ),
      0,
      0,
    );
  state.sourceCanvas = source;
  plot.width = image.width * 2;
  plot.height = image.height * 2;
  $("sheet-size").textContent = image.width + " × " + image.height + " PX";
  state.cursor = {
    x: Math.floor(image.width / 2),
    y: Math.floor(image.height / 2),
  };
  state.probe = state.cursor.x;
  $("probe").max = image.width - 1;
  $("probe").value = state.probe;
  state.mode = null;
  state.cropStart = null;
  state.result = null;
  state.anchor = null;
  state.view = "source";
  plot.classList.remove("selecting");
  updateAxes();
  updateInk();
  render();
  displayResults();
}
function updateInk() {
  $("ink-code").textContent = hex(state.ink);
  $("swatch").style.background = hex(state.ink);
  document.querySelector(".line.ink").style.borderColor = hex(state.ink);
}
function setSample(key) {
  const spec = samples[key],
    image = makeFixture(key);
  state.key = key;
  state.name = spec.title;
  state.ink = [...spec.ink];
  state.axes = { ...spec.axes };
  state.units = [spec.xUnit, spec.yUnit];
  state.original = { image, axes: { ...state.axes } };
  $("specimen-title").textContent = spec.title;
  $("caption").textContent = spec.caption;
  $("uncrop").hidden = true;
  installImage(image);
  status(
    key === "crossing"
      ? "Recover the line, then place an anchor on either branch to choose its course."
      : "Recover the selected ink across the folded strip in this chart.",
  );
}
function drawStroke(start, end, dash, color, width) {
  const path = state.result.path;
  ctx.beginPath();
  ctx.moveTo(start + 0.5, path[start] + 0.5);
  for (let x = start + 1; x <= end; x++) ctx.lineTo(x + 0.5, path[x] + 0.5);
  ctx.setLineDash(dash);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.setLineDash([]);
}
function render() {
  const { width: w, height: h } = state.image;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(state.sourceCanvas, 0, 0);
  const recovered = state.view === "recovered" && !!state.result;
  if (recovered) {
    ctx.fillStyle = "rgba(255,255,245,.61)";
    ctx.fillRect(0, 0, w, h);
    const evidence = state.result.supported;
    let start = 0;
    for (let x = 1; x <= w; x++) {
      if (x === w || evidence[x] !== evidence[start]) {
        const a = Math.max(0, start - 1),
          b = x - 1;
        drawStroke(a, b, [], "#fbfaf1", 3.6);
        drawStroke(
          a,
          b,
          evidence[start] ? [] : [3.2, 2],
          evidence[start] ? "#056457" : "#144e45",
          1.8,
        );
        start = x;
      }
    }
    const x = state.probe,
      y = state.result.path[x];
    ctx.setLineDash([2, 3]);
    ctx.strokeStyle = "#47665c";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#fff9dc";
    ctx.strokeStyle = "#164c42";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x + 0.5, y + 0.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (state.anchor) {
      const { x, y } = state.anchor;
      ctx.fillStyle = "#e8a577";
      ctx.strokeStyle = "#3a4937";
      ctx.lineWidth = 1.1;
      ctx.save();
      ctx.translate(x + 0.5, y + 0.5);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3, -3, 6, 6);
      ctx.strokeRect(-3, -3, 6, 6);
      ctx.restore();
    }
  }
  if (state.mode) {
    const { x, y } = state.cursor;
    ctx.strokeStyle = "#203b36";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
    if (state.cropStart) {
      const c = state.cropStart;
      ctx.fillStyle = "#527f7840";
      ctx.fillRect(c.x, c.y, x - c.x, y - c.y);
    }
  }
  $("source-view").setAttribute("aria-pressed", String(!recovered));
  $("recovered-view").setAttribute("aria-pressed", String(recovered));
  $("legend-extra").hidden = !recovered;
  $("legend-gap").hidden = !recovered;
}
function setProbe(x) {
  state.probe = x;
  $("probe").value = x;
  if (!state.result) return;
  const p = pointValue(x, state.result.path, state.image.height, state.axes),
    [xu, yu] = state.units;
  const label =
    fmt(p.x) +
    (xu ? " " + xu : "") +
    "  ·  " +
    fmt(p.y) +
    (yu ? " " + yu : "") +
    "  ·  " +
    provenance(state.result, x);
  $("probe-value").textContent = label;
  $("probe").setAttribute("aria-valuetext", label);
  render();
}
function displayResults() {
  const r = state.result;
  for (const id of ["recovered-view", "export", "probe", "anchor"])
    $(id).disabled = !r;
  $("clear-anchor").hidden = !state.anchor;
  $("records").hidden = !r;
  $("data-status").hidden = !!r;
  if (!r) {
    $("probe-value").textContent = "Run recovery to explore values.";
    $("probe").removeAttribute("aria-valuetext");
    $("rows").replaceChildren();
    return;
  }
  const visible =
    r.supported.reduce((a, b) => a + b, 0) -
    (state.anchor && r.supported[state.anchor.x] ? 1 : 0);
  const anchored = state.anchor ? 1 : 0;
  const metrics = [
    [r.path.length, "samples"],
    [visible, "visible ink"],
    [r.path.length - visible - anchored, "inferred"],
    ...(anchored ? [[1, "anchored"]] : []),
  ];
  $("metrics").replaceChildren(
    ...metrics.map(([n, s]) => {
      const item = document.createElement("span"),
        num = document.createElement("b");
      num.textContent = n;
      item.append(num, " " + s);
      return item;
    }),
  );
  const fragment = document.createDocumentFragment();
  for (let x = 0; x < r.path.length; x++) {
    const p = pointValue(x, r.path, state.image.height, state.axes),
      row = document.createElement("tr");
    for (const v of [fmt(p.x), fmt(p.y), provenance(r, x)]) {
      const cell = document.createElement("td");
      cell.textContent = v;
      row.append(cell);
    }
    fragment.append(row);
  }
  $("rows").replaceChildren(fragment);
  setProbe(state.probe);
}
function stopMode() {
  state.mode = null;
  state.cropStart = null;
  plot.classList.remove("selecting");
}
function recover(anchor = null) {
  stopMode();
  try {
    const result = recoverTrace(state.image, state.ink, anchor);
    state.anchor = anchor;
    state.result = result;
    state.view = "recovered";
    if (anchor) state.probe = anchor.x;
    displayResults();
    render();
    status(
      anchor
        ? "Anchor applied. The model traced a new route through your point."
        : "Trace recovered. Move the data probe to read any column.",
    );
  } catch (error) {
    state.result = null;
    state.anchor = null;
    state.view = "source";
    displayResults();
    render();
    status(error.message);
  }
}
function activate(mode) {
  if (state.mode === mode) {
    stopMode();
    render();
    status("Point selection cancelled.");
    return;
  }
  state.mode = mode;
  state.cropStart = null;
  state.view = mode === "anchor" ? "recovered" : "source";
  plot.classList.add("selecting");
  const labels = {
    anchor: "Select a point the trace should pass through.",
    ink: "Select a solid pixel on the trace.",
    crop: "Select the first corner of the plotting area.",
  };
  status(
    labels[mode] + " Use the plot or arrow keys and Enter. Escape cancels.",
  );
  plot.focus();
  render();
}
function selected() {
  const { x, y } = state.cursor,
    mode = state.mode,
    img = state.image;
  if (mode === "ink") {
    const i = (y * img.width + x) * 4;
    state.ink = Array.from(img.data.slice(i, i + 3));
    state.result = null;
    state.anchor = null;
    state.view = "source";
    stopMode();
    updateInk();
    displayResults();
    render();
    status("Ink selected. Recover the trace with this color.");
  } else if (mode === "anchor") recover({ x, y });
  else if (mode === "crop") {
    if (!state.cropStart) {
      state.cropStart = { x, y };
      status(
        "Select the opposite corner, or move with arrow keys and press Enter.",
      );
      render();
      return;
    }
    const c = state.cropStart,
      sx = Math.min(x, c.x),
      sy = Math.min(y, c.y),
      w = Math.abs(x - c.x) + 1,
      h = Math.abs(y - c.y) + 1;
    if (w < 8 || h < 8) {
      status("Choose an area at least eight pixels wide and high.");
      return;
    }
    const data = state.sourceCanvas
      .getContext("2d")
      .getImageData(sx, sy, w, h).data;
    const a = state.axes;
    state.axes = {
      xMin: axisValue(sx, img.width, a.xMin, a.xMax),
      xMax: axisValue(sx + w - 1, img.width, a.xMin, a.xMax),
      yMin: axisValue(img.height - (sy + h), img.height, a.yMin, a.yMax),
      yMax: axisValue(img.height - 1 - sy, img.height, a.yMin, a.yMax),
    };
    installImage({ width: w, height: h, data });
    $("uncrop").hidden = false;
    status(
      "Plot area cropped. Set the axis bounds to match the labels on your chart.",
    );
  } else if (state.result) setProbe(x);
}
function pointerPosition(event) {
  const rect = plot.getBoundingClientRect(),
    sx = plot.clientWidth / rect.width,
    sy = plot.clientHeight / rect.height;
  return {
    x: clamp(
      Math.floor(
        ((event.clientX - rect.left - plot.clientLeft) * state.image.width) /
          (rect.width * sx),
      ),
      0,
      state.image.width - 1,
    ),
    y: clamp(
      Math.floor(
        ((event.clientY - rect.top - plot.clientTop) * state.image.height) /
          (rect.height * sy),
      ),
      0,
      state.image.height - 1,
    ),
  };
}
plot.addEventListener("pointermove", (e) => {
  if (state.mode) {
    state.cursor = pointerPosition(e);
    render();
  }
});
plot.addEventListener("click", (e) => {
  state.cursor = pointerPosition(e);
  selected();
});
plot.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    stopMode();
    render();
    status("Point selection cancelled.");
    return;
  }
  if (
    !state.mode &&
    state.result &&
    ["ArrowLeft", "ArrowRight"].includes(e.key)
  ) {
    e.preventDefault();
    setProbe(
      clamp(
        state.probe + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 10 : 1),
        0,
        state.image.width - 1,
      ),
    );
    return;
  }
  if (!state.mode) return;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    selected();
    return;
  }
  const arrows = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  if (arrows[e.key]) {
    e.preventDefault();
    const [dx, dy] = arrows[e.key],
      step = e.shiftKey ? 10 : 1;
    state.cursor = {
      x: clamp(state.cursor.x + dx * step, 0, state.image.width - 1),
      y: clamp(state.cursor.y + dy * step, 0, state.image.height - 1),
    };
    status(
      "Cursor at column " +
        state.cursor.x +
        ", row " +
        state.cursor.y +
        ". Enter selects.",
    );
    render();
  }
});
$("recover").onclick = () => recover(state.anchor);
$("anchor").onclick = () => activate("anchor");
$("pick").onclick = () => activate("ink");
$("crop").onclick = () => activate("crop");
$("clear-anchor").onclick = () => recover();
$("probe").oninput = (e) => setProbe(Number(e.target.value));
for (const view of ["source", "recovered"])
  $(view + "-view").onclick = () => {
    stopMode();
    state.view = view;
    render();
  };
$("uncrop").onclick = () => {
  state.axes = { ...state.original.axes };
  installImage(state.original.image);
  $("uncrop").hidden = true;
  status("Restored the full image and its original axes.");
};
$("axis-form").onsubmit = (e) => {
  e.preventDefault();
  const axes = {};
  for (const id of Object.keys(state.axes)) axes[id] = $(id).valueAsNumber;
  if (
    !Object.values(axes).every(Number.isFinite) ||
    axes.xMin === axes.xMax ||
    axes.yMin === axes.yMax
  ) {
    status("Give each axis two distinct finite values.");
    return;
  }
  state.axes = axes;
  updateAxes();
  displayResults();
  status("Linear axis calibration applied.");
};
$("sample-select").onchange = (e) => {
  uploadRevision++;
  if (samples[e.target.value]) setSample(e.target.value);
  else if (savedImport) loadImport(savedImport);
};
$("export").onclick = () => {
  if (!state.result) return;
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([makeCSV(state.result, state.image.height, state.axes)], {
        type: "text/csv;charset=utf-8",
      }),
    );
  a.href = url;
  a.download =
    (state.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "trace") +
    "-readings.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status(
    "CSV exported with calibrated coordinates and evidence for each reading.",
  );
};
$("method").onclick = () => $("notes").showModal();
$("close-notes").onclick = () => $("notes").close();
$("notes").onclick = (e) => {
  if (e.target === $("notes")) {
    const r = $("notes").getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      $("notes").close();
  }
};
$("import").onclick = () => $("upload").click();
let savedImport = null;
function estimateInk(data) {
  const bins = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const rgb = [data[i], data[i + 1], data[i + 2]],
      hi = Math.max(...rgb),
      lo = Math.min(...rgb);
    if (hi - lo < 32 && hi > 130) continue;
    const key = rgb.map((v) => v >> 5).join(","),
      b = bins.get(key) || { n: 0, sum: [0, 0, 0], weight: 0 };
    b.n++;
    b.weight += 1 + (hi - lo) / 45;
    rgb.forEach((v, k) => (b.sum[k] += v));
    bins.set(key, b);
  }
  const chosen = [...bins.values()].sort((a, b) => b.weight - a.weight)[0];
  return chosen
    ? chosen.sum.map((x) => Math.round(x / chosen.n))
    : [40, 40, 40];
}
function loadImport(item) {
  const { image, title } = item;
  state.key = "custom";
  state.name = title;
  state.ink = estimateInk(image.data);
  state.axes = {
    xMin: 0,
    xMax: image.width - 1,
    yMin: 0,
    yMax: image.height - 1,
  };
  state.units = ["", ""];
  state.original = { image, axes: { ...state.axes } };
  $("specimen-title").textContent = title;
  $("caption").textContent = "Imported image";
  $("uncrop").hidden = true;
  installImage(image);
  status(
    "Check the ink color, then crop and set axis bounds for calibrated readings.",
  );
}
$("upload").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const rev = ++uploadRevision;
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 12 * 1024 * 1024
  ) {
    status("Choose a PNG, JPEG or WebP image up to 12 MB.");
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (rev !== uploadRevision) return;
    const scale = Math.min(1, 512 / img.naturalWidth, 240 / img.naturalHeight),
      c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    if (c.width < 8 || c.height < 8)
      throw Error(
        "Choose a plotting area at least eight pixels wide and high.",
      );
    const g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    savedImport = {
      title: file.name.replace(/\.[^.]+$/, "") || "Uploaded chart",
      image: g.getImageData(0, 0, c.width, c.height),
    };
    if (!$("sample-select").querySelector('[value="custom"]'))
      $("sample-select").add(new Option("Imported image", "custom"));
    $("sample-select").value = "custom";
    loadImport(savedImport);
  } catch (error) {
    if (rev === uploadRevision)
      status(
        error.message === "The source image cannot be decoded."
          ? "Choose a readable PNG, JPEG or WebP image."
          : error.message,
      );
  } finally {
    URL.revokeObjectURL(url);
  }
};
setSample("tide");
