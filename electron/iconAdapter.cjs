const zlib = require('zlib');

// CRC32 table for PNG chunk checksums
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function hexToRgb(hex) {
  const clean = String(hex).replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

const THEME_ICON_PALETTES = {
  'holiday-season': { bg: '#B91C1C', ring: '#15803D', accent: '#FFFFFF', badge: '#FBBF24' },
  'new-year': { bg: '#1E1B4B', ring: '#F59E0B', accent: '#FEF3C7', badge: '#FDE047' },
  nowruz: { bg: '#0F766E', ring: '#10B981', accent: '#F9A8D4', badge: '#FBBF24' },
  yalda: { bg: '#4C0519', ring: '#E11D48', accent: '#FDA4AF', badge: '#FBBF24' },
  'chaharshanbe-suri': { bg: '#431407', ring: '#F97316', accent: '#FDE047', badge: '#EF4444' },
  'eid-celebration': { bg: '#065F46', ring: '#10B981', accent: '#FBBF24', badge: '#FFFFFF' },
  'mourning-ashura': { bg: '#111827', ring: '#4B5563', accent: '#E5E7EB', badge: '#9F1239' },
  'iran-celebration': { bg: '#1E3A8A', ring: '#2563EB', accent: '#F59E0B', badge: '#10B981' },
  'love-day': { bg: '#9D174D', ring: '#EC4899', accent: '#FCE7F3', badge: '#FB7185' },
  'autumn-fest': { bg: '#7C2D12', ring: '#EA580C', accent: '#FCD34D', badge: '#F97316' },
  'world-cup': { bg: '#14532D', ring: '#22C55E', accent: '#FACC15', badge: '#FFFFFF' },
  olympics: { bg: '#0C4A6E', ring: '#0284C7', accent: '#FACC15', badge: '#EF4444' },
  'winter-olympics': { bg: '#0369A1', ring: '#38BDF8', accent: '#FFFFFF', badge: '#BAE6FD' },
  default: { bg: '#1E293B', ring: '#D97706', accent: '#FFFFFF', badge: '#DC2626' },
};

function generateThemeIconPngBuffer(themeId, size = 64) {
  const palette = THEME_ICON_PALETTES[themeId] || THEME_ICON_PALETTES.default;
  const bgRgb = hexToRgb(palette.bg);
  const ringRgb = hexToRgb(palette.ring);
  const accRgb = hexToRgb(palette.accent);
  const badgeRgb = hexToRgb(palette.badge);

  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const radius = size * 0.44;
  const cornerR = size * 0.22;

  const setPixel = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const idx = y * stride + 1 + x * 4;
    raw[idx] = r;
    raw[idx + 1] = g;
    raw[idx + 2] = b;
    raw[idx + 3] = a;
  };

  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0; // filter type 0
    for (let x = 0; x < size; x += 1) {
      // Rounded square mask
      const margin = 3;
      const rx = Math.max(0, Math.abs(x - cx) - (size / 2 - margin - cornerR));
      const ry = Math.max(0, Math.abs(y - cy) - (size / 2 - margin - cornerR));
      const cornerDist = Math.hypot(rx, ry);
      if (cornerDist > cornerR) {
        setPixel(x, y, 0, 0, 0, 0);
        continue;
      }

      const d = Math.hypot(x - cx, y - cy);
      // Outer theme ring
      if (d <= radius && d >= radius - size * 0.085) {
        setPixel(x, y, ringRgb[0], ringRgb[1], ringRgb[2], 255);
      } else {
        setPixel(x, y, bgRgb[0], bgRgb[1], bgRgb[2], 255);
      }

      // Clock hands inside dial
      const inVerticalHand = Math.abs(x - cx) <= 1.6 && y >= cy - size * 0.22 && y <= cy + 1.5;
      const dxDiag = x - cx;
      const dyDiag = y - cy;
      const proj = dxDiag * 0.86 + dyDiag * 0.5;
      const perp = Math.abs(-dxDiag * 0.5 + dyDiag * 0.86);
      const inMinuteHand = proj >= 0 && proj <= size * 0.2 && perp <= 1.5;

      if (inVerticalHand || inMinuteHand || d <= 2.8) {
        setPixel(x, y, accRgb[0], accRgb[1], accRgb[2], 255);
      }

      // Seasonal/event corner jewel dot at top-right
      const bx = size * 0.78;
      const by = size * 0.22;
      if (Math.hypot(x - bx, y - by) <= size * 0.11) {
        setPixel(x, y, badgeRgb[0], badgeRgb[1], badgeRgb[2], 255);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

module.exports = {
  THEME_ICON_PALETTES,
  generateThemeIconPngBuffer,
};
