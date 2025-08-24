const srcCanvas = document.getElementById("source");
const outCanvas = document.getElementById("output");
const sctx = srcCanvas.getContext("2d");
const octx = outCanvas.getContext("2d");

const kernelEl = document.getElementById("kernel");
const matrixEl = document.getElementById("matrixPreset");
const blendEl = document.getElementById("blend");
const satEl = document.getElementById("sat");
const metaEl = document.getElementById("meta");

const kernels = {
  identity: [0,0,0,0,1,0,0,0,0],
  sharpen: [0,-1,0,-1,5,-1,0,-1,0],
  edge: [-1,-1,-1,-1,8,-1,-1,-1,-1],
  emboss: [-2,-1,0,-1,1,1,0,1,2],
  gaussian: [1,2,1,2,4,2,1,2,1]
};

const matrices = {
  cinema: [
    [0.95, 0.05, 0.05],
    [0.0, 0.82, 0.18],
    [0.12, 0.08, 0.78]
  ],
  warm: [
    [1.1, 0.08, 0.0],
    [0.03, 1.02, 0.02],
    [0.0, 0.05, 0.85]
  ],
  mono: [
    [0.3, 0.59, 0.11],
    [0.3, 0.59, 0.11],
    [0.3, 0.59, 0.11]
  ],
  cyber: [
    [0.4, 0.2, 0.9],
    [0.1, 1.2, 0.25],
    [1.0, 0.05, 0.6]
  ],
  neutral: [
    [1,0,0],
    [0,1,0],
    [0,0,1]
  ]
};

function generateSource() {
  const g = sctx.createLinearGradient(0, 0, srcCanvas.width, srcCanvas.height);
  g.addColorStop(0, `hsl(${Math.random() * 360} 70% 55%)`);
  g.addColorStop(1, `hsl(${Math.random() * 360} 70% 45%)`);
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, srcCanvas.width, srcCanvas.height);

  for (let i = 0; i < 40; i += 1) {
    sctx.fillStyle = `hsla(${Math.random() * 360} 80% ${35 + Math.random() * 30}% / 0.55)`;
    sctx.beginPath();
    sctx.arc(
      Math.random() * srcCanvas.width,
      Math.random() * srcCanvas.height,
      15 + Math.random() * 70,
      0,
      Math.PI * 2
    );
    sctx.fill();
  }
}

function convolve(image, kernel) {
  const { width, height, data } = image;
  const out = new Uint8ClampedArray(data.length);

  const k = kernel;
  const norm = kernelEl.value === "gaussian" ? 16 : 1;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      let r = 0, g = 0, b = 0;
      let ki = 0;

      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const idx = ((y + oy) * width + (x + ox)) * 4;
          const w = k[ki++] / norm;
          r += data[idx] * w;
          g += data[idx + 1] * w;
          b += data[idx + 2] * w;
        }
      }

      const i = (y * width + x) * 4;
      out[i] = clamp(r);
      out[i + 1] = clamp(g);
      out[i + 2] = clamp(b);
      out[i + 3] = 255;
    }
  }

  return new ImageData(out, width, height);
}

function applyMatrix(image, matrix, blend, satBoost) {
  const { width, height, data } = image;
  const out = new Uint8ClampedArray(data.length);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const nr = matrix[0][0] * r + matrix[0][1] * g + matrix[0][2] * b;
    const ng = matrix[1][0] * r + matrix[1][1] * g + matrix[1][2] * b;
    const nb = matrix[2][0] * r + matrix[2][1] * g + matrix[2][2] * b;

    const srgb = saturate(nr, ng, nb, satBoost);

    out[i] = clamp(r * (1 - blend) + srgb[0] * blend);
    out[i + 1] = clamp(g * (1 - blend) + srgb[1] * blend);
    out[i + 2] = clamp(b * (1 - blend) + srgb[2] * blend);
    out[i + 3] = 255;
  }

  return new ImageData(out, width, height);
}

function saturate(r, g, b, amount) {
  const gray = 0.299 * r + 0.587 * g + 0.114 * b;
  return [
    gray + (r - gray) * amount,
    gray + (g - gray) * amount,
    gray + (b - gray) * amount
  ];
}

function clamp(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function applyStyle() {
  const src = sctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
  const blurred = convolve(src, kernels[kernelEl.value]);
  const matrix = matrices[matrixEl.value];
  const blend = Number(blendEl.value) / 100;
  const sat = Number(satEl.value) / 100;

  const styled = applyMatrix(blurred, matrix, blend, sat);
  octx.putImageData(styled, 0, 0);

  metaEl.textContent = `Kernel=${kernelEl.value}, Matrix=${matrixEl.value}, Blend=${blendEl.value}%, Sat=${satEl.value}%`;
}

document.getElementById("regenerate").addEventListener("click", () => {
  generateSource();
  applyStyle();
});
document.getElementById("apply").addEventListener("click", applyStyle);

[kernelEl, matrixEl, blendEl, satEl].forEach((el) => el.addEventListener("input", applyStyle));

generateSource();
applyStyle();
