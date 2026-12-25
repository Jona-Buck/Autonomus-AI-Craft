/**
 * Derived terrain diagnostics: gradient magnitude and deterministic D8 flow.
 * Flow is routed only to a strictly lower neighbour; flats and pits are sinks.
 * Accumulation counts contributing cells (including the cell itself).
 */
function validateField(field) {
  if (!field || !Number.isInteger(field.width) || !Number.isInteger(field.height) ||
      field.width < 2 || field.height < 2 ||
      !(field.data instanceof Float32Array || field.data instanceof Float64Array) ||
      field.data.length !== field.width * field.height) {
    throw new TypeError("invalid heightfield");
  }
  for (const value of field.data) {
    if (!Number.isFinite(value)) throw new RangeError("heightfield values must be finite");
  }
}

function at(data, width, height, x, y) {
  const cx = Math.max(0, Math.min(width - 1, x));
  const cy = Math.max(0, Math.min(height - 1, y));
  return data[cy * width + cx];
}

export function deriveSlope(field, { cellSize = 1 } = {}) {
  validateField(field);
  if (!Number.isFinite(cellSize) || cellSize <= 0) throw new RangeError("cellSize must be positive");
  const { width, height, data } = field;
  const slope = new Float32Array(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (at(data, width, height, x + 1, y) - at(data, width, height, x - 1, y)) /
        ((x === 0 || x === width - 1) ? cellSize : 2 * cellSize);
      const dy = (at(data, width, height, x, y + 1) - at(data, width, height, x, y - 1)) /
        ((y === 0 || y === height - 1) ? cellSize : 2 * cellSize);
      slope[y * width + x] = Math.hypot(dx, dy);
    }
  }
  return { width, height, data: slope, units: "height-units per cell-unit" };
}

export function deriveFlowAccumulation(field) {
  validateField(field);
  const { width, height, data } = field;
  const size = data.length;
  const receiver = new Int32Array(size).fill(-1);
  const accumulation = new Float64Array(size).fill(1);
  const neighbours = [
    [-1, -1, Math.SQRT2], [0, -1, 1], [1, -1, Math.SQRT2],
    [-1, 0, 1], [1, 0, 1],
    [-1, 1, Math.SQRT2], [0, 1, 1], [1, 1, Math.SQRT2]
  ];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      let bestDrop = 0, bestIndex = -1;
      for (const [ox, oy, distance] of neighbours) {
        const nx = x + ox, ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const next = ny * width + nx;
        const drop = (data[index] - data[next]) / distance;
        if (drop > bestDrop) {
          bestDrop = drop;
          bestIndex = next;
        }
      }
      receiver[index] = bestIndex;
    }
  }

  // Strictly downhill edges form a DAG. Descending elevation guarantees
  // every upstream contribution is accumulated before its receiver is visited.
  const order = Array.from({ length: size }, (_, i) => i);
  order.sort((a, b) => data[b] - data[a] || a - b);
  for (const index of order) {
    const downstream = receiver[index];
    if (downstream !== -1) accumulation[downstream] += accumulation[index];
  }
  return { width, height, data: accumulation, receiver };
}
