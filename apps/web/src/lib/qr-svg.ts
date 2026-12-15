// Codificador QR ISO/IEC 18004 en TypeScript puro (Byte mode UTF-8, ECC Level M, V1-V25)

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255] ?? 0;
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  const logSum = (GF_LOG[a] ?? 0) + (GF_LOG[b] ?? 0);
  return GF_EXP[logSum] ?? 0;
}

function rsGeneratorPoly(ecLen: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecLen; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i] ?? 0;
    for (let j = 0; j < poly.length; j++) {
      const p = poly[j] ?? 0;
      next[j] = (next[j] ?? 0) ^ p;
      next[j + 1] = (next[j + 1] ?? 0) ^ gfMul(p, factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i] ?? 0;
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] = (res[i + j] ?? 0) ^ gfMul(gen[j] ?? 0, coef);
      }
    }
  }
  return res.slice(data.length);
}

interface VersionSpec {
  version: number;
  dataCodewords: number;
  ecPerBlock: number;
  g1Blocks: number;
  g1Data: number;
  g2Blocks: number;
  g2Data: number;
  align: number[];
}

const VERSION_SPECS: VersionSpec[] = [
  { version: 1, dataCodewords: 16, ecPerBlock: 10, g1Blocks: 1, g1Data: 16, g2Blocks: 0, g2Data: 0, align: [] },
  { version: 2, dataCodewords: 28, ecPerBlock: 16, g1Blocks: 1, g1Data: 28, g2Blocks: 0, g2Data: 0, align: [6, 18] },
  { version: 3, dataCodewords: 44, ecPerBlock: 26, g1Blocks: 1, g1Data: 44, g2Blocks: 0, g2Data: 0, align: [6, 22] },
  { version: 4, dataCodewords: 64, ecPerBlock: 18, g1Blocks: 2, g1Data: 32, g2Blocks: 0, g2Data: 0, align: [6, 26] },
  { version: 5, dataCodewords: 86, ecPerBlock: 24, g1Blocks: 2, g1Data: 43, g2Blocks: 0, g2Data: 0, align: [6, 30] },
  { version: 6, dataCodewords: 108, ecPerBlock: 16, g1Blocks: 4, g1Data: 27, g2Blocks: 0, g2Data: 0, align: [6, 34] },
  { version: 7, dataCodewords: 124, ecPerBlock: 18, g1Blocks: 4, g1Data: 31, g2Blocks: 0, g2Data: 0, align: [6, 22, 38] },
  { version: 8, dataCodewords: 154, ecPerBlock: 22, g1Blocks: 2, g1Data: 38, g2Blocks: 2, g2Data: 39, align: [6, 24, 42] },
  { version: 9, dataCodewords: 182, ecPerBlock: 22, g1Blocks: 3, g1Data: 36, g2Blocks: 2, g2Data: 37, align: [6, 26, 46] },
  { version: 10, dataCodewords: 216, ecPerBlock: 26, g1Blocks: 4, g1Data: 43, g2Blocks: 1, g2Data: 44, align: [6, 28, 50] },
  { version: 11, dataCodewords: 254, ecPerBlock: 30, g1Blocks: 1, g1Data: 50, g2Blocks: 4, g2Data: 51, align: [6, 30, 54] },
  { version: 12, dataCodewords: 290, ecPerBlock: 22, g1Blocks: 6, g1Data: 36, g2Blocks: 2, g2Data: 37, align: [6, 32, 58] },
  { version: 13, dataCodewords: 334, ecPerBlock: 22, g1Blocks: 8, g1Data: 37, g2Blocks: 1, g2Data: 38, align: [6, 34, 62] },
  { version: 14, dataCodewords: 365, ecPerBlock: 24, g1Blocks: 4, g1Data: 40, g2Blocks: 5, g2Data: 41, align: [6, 26, 46, 66] },
  { version: 15, dataCodewords: 415, ecPerBlock: 24, g1Blocks: 5, g1Data: 41, g2Blocks: 5, g2Data: 42, align: [6, 26, 48, 70] },
  { version: 16, dataCodewords: 453, ecPerBlock: 28, g1Blocks: 7, g1Data: 45, g2Blocks: 3, g2Data: 46, align: [6, 26, 50, 74] },
  { version: 17, dataCodewords: 507, ecPerBlock: 28, g1Blocks: 10, g1Data: 46, g2Blocks: 1, g2Data: 47, align: [6, 30, 54, 78] },
  { version: 18, dataCodewords: 563, ecPerBlock: 26, g1Blocks: 9, g1Data: 43, g2Blocks: 4, g2Data: 44, align: [6, 30, 56, 82] },
  { version: 19, dataCodewords: 627, ecPerBlock: 26, g1Blocks: 3, g1Data: 44, g2Blocks: 11, g2Data: 45, align: [6, 30, 58, 86] },
  { version: 20, dataCodewords: 669, ecPerBlock: 26, g1Blocks: 3, g1Data: 41, g2Blocks: 13, g2Data: 42, align: [6, 34, 62, 90] },
  { version: 21, dataCodewords: 714, ecPerBlock: 26, g1Blocks: 17, g1Data: 42, g2Blocks: 0, g2Data: 0, align: [6, 28, 50, 72, 94] },
  { version: 22, dataCodewords: 782, ecPerBlock: 28, g1Blocks: 17, g1Data: 46, g2Blocks: 0, g2Data: 0, align: [6, 26, 50, 74, 98] },
  { version: 23, dataCodewords: 860, ecPerBlock: 28, g1Blocks: 4, g1Data: 47, g2Blocks: 14, g2Data: 48, align: [6, 30, 54, 78, 102] },
  { version: 24, dataCodewords: 914, ecPerBlock: 28, g1Blocks: 6, g1Data: 45, g2Blocks: 14, g2Data: 46, align: [6, 28, 54, 80, 106] },
  { version: 25, dataCodewords: 1000, ecPerBlock: 28, g1Blocks: 8, g1Data: 47, g2Blocks: 13, g2Data: 48, align: [6, 32, 58, 84, 110] },
];

function selectVersion(byteLen: number): VersionSpec | null {
  for (const spec of VERSION_SPECS) {
    const headerBits = spec.version <= 9 ? 12 : 20;
    const capacityBits = spec.dataCodewords * 8;
    if (headerBits + byteLen * 8 <= capacityBits) {
      return spec;
    }
  }
  return null;
}

function buildCodewords(bytes: Uint8Array, spec: VersionSpec): number[] {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  pushBits(bytes.length, spec.version <= 9 ? 8 : 16);
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const maxBits = spec.dataCodewords * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | (bits[i + j] ?? 0);
    data.push(byte);
  }

  let padToggle = 0;
  while (data.length < spec.dataCodewords) {
    data.push(padToggle === 0 ? 0xec : 0x11);
    padToggle ^= 1;
  }

  const blocksData: Uint8Array[] = [];
  const blocksEc: Uint8Array[] = [];
  let offset = 0;

  for (let i = 0; i < spec.g1Blocks; i++) {
    const slice = Uint8Array.from(data.slice(offset, offset + spec.g1Data));
    offset += spec.g1Data;
    blocksData.push(slice);
    blocksEc.push(rsComputeEc(slice, spec.ecPerBlock));
  }
  for (let i = 0; i < spec.g2Blocks; i++) {
    const slice = Uint8Array.from(data.slice(offset, offset + spec.g2Data));
    offset += spec.g2Data;
    blocksData.push(slice);
    blocksEc.push(rsComputeEc(slice, spec.ecPerBlock));
  }

  const interleaved: number[] = [];
  const maxDataLen = Math.max(spec.g1Data, spec.g2Data);
  for (let col = 0; col < maxDataLen; col++) {
    for (const blk of blocksData) {
      if (col < blk.length) interleaved.push(blk[col] ?? 0);
    }
  }
  for (let col = 0; col < spec.ecPerBlock; col++) {
    for (const ec of blocksEc) {
      interleaved.push(ec[col] ?? 0);
    }
  }
  return interleaved;
}

function getBchFormatInfo(mask: number): number {
  const data = mask;
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function getBchVersionInfo(version: number): number {
  let rem = version << 12;
  const poly = 0x1f25;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 12);
  }
  return (version << 12) | rem;
}

function createMatrix(spec: VersionSpec): {
  size: number;
  modules: Uint8Array;
  isFunction: Uint8Array;
} {
  const size = spec.version * 4 + 17;
  const modules = new Uint8Array(size * size);
  const isFunction = new Uint8Array(size * size);

  const setFn = (r: number, c: number, dark: boolean) => {
    const idx = r * size + c;
    modules[idx] = dark ? 1 : 0;
    isFunction[idx] = 1;
  };

  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onRing =
          inOuter &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(r, c, onRing);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  const lastAlign = spec.align[spec.align.length - 1];
  for (const r of spec.align) {
    for (const c of spec.align) {
      if (
        (r === 6 && c === 6) ||
        (r === 6 && c === lastAlign) ||
        (r === lastAlign && c === 6)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFn(r + dr, c + dc, dark);
        }
      }
    }
  }

  setFn(size - 8, 8, true);

  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFn(8, i, false);
      setFn(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, false);
    setFn(size - 1 - i, 8, false);
  }

  if (spec.version >= 7) {
    const vInfo = getBchVersionInfo(spec.version);
    for (let i = 0; i < 18; i++) {
      const dark = ((vInfo >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFn(a, b, dark);
      setFn(b, a, dark);
    }
  }

  return { size, modules, isFunction };
}

function drawFormatInfo(
  modules: Uint8Array,
  size: number,
  mask: number,
): void {
  const bits = getBchFormatInfo(mask);
  for (let i = 0; i < 15; i++) {
    const dark = ((bits >>> i) & 1) === 1;
    if (i < 6) modules[i * size + 8] = dark ? 1 : 0;
    else if (i < 8) modules[(i + 1) * size + 8] = dark ? 1 : 0;
    else if (i === 8) modules[8 * size + 7] = dark ? 1 : 0;
    else modules[8 * size + (14 - i)] = dark ? 1 : 0;

    if (i < 8) modules[8 * size + (size - 1 - i)] = dark ? 1 : 0;
    else modules[(size - 15 + i) * size + 8] = dark ? 1 : 0;
  }
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function penaltyScore(modules: Uint8Array, size: number): number {
  let score = 0;

  for (let r = 0; r < size; r++) {
    let runColor = modules[r * size] ?? 0;
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      const color = modules[r * size + c] ?? 0;
      if (color === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = color;
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = modules[c] ?? 0;
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      const color = modules[r * size + c] ?? 0;
      if (color === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = color;
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r * size + c] ?? 0;
      if (
        v === (modules[r * size + c + 1] ?? 0) &&
        v === (modules[(r + 1) * size + c] ?? 0) &&
        v === (modules[(r + 1) * size + c + 1] ?? 0)
      ) {
        score += 3;
      }
    }
  }

  let darkCount = 0;
  for (let i = 0; i < modules.length; i++) darkCount += modules[i] ?? 0;
  const pct = (darkCount * 100) / modules.length;
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;

  return score;
}

export interface QrMatrixSvgData {
  size: number;
  path: string;
}

/** Genera la matriz QR y su trazado SVG `<path d="...">` determinista sin dependencias. */
export function buildQrSvgData(payload: string): QrMatrixSvgData | null {
  if (!payload) return null;
  const bytes = new TextEncoder().encode(payload);
  const spec = selectVersion(bytes.length);
  if (!spec) return null;

  const codewords = buildCodewords(bytes, spec);
  const { size, modules: baseModules, isFunction } = createMatrix(spec);

  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const upward = ((right + 1) & 2) === 0;
      const r = upward ? size - 1 - vert : vert;
      for (let lr = 0; lr < 2; lr++) {
        const c = right - lr;
        if (isFunction[r * size + c]) continue;
        let bit = 0;
        if (bitIndex < totalBits) {
          const cw = codewords[bitIndex >>> 3] ?? 0;
          bit = (cw >>> (7 - (bitIndex & 7))) & 1;
          bitIndex++;
        }
        baseModules[r * size + c] = bit;
      }
    }
  }

  let bestScore = Infinity;
  let bestModules = baseModules;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = new Uint8Array(baseModules);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunction[r * size + c] && maskCondition(mask, r, c)) {
          candidate[r * size + c] = (candidate[r * size + c] ?? 0) ^ 1;
        }
      }
    }
    drawFormatInfo(candidate, size, mask);
    const score = penaltyScore(candidate, size);
    if (score < bestScore) {
      bestScore = score;
      bestModules = candidate;
    }
  }

  const parts: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (bestModules[r * size + c] === 1) {
        parts.push(`M${c},${r}h1v1h-1z`);
      }
    }
  }

  return { size, path: parts.join("") };
}
