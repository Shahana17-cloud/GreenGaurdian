const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1));
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(12 + len);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const typeAndData = chunk.subarray(4, 8 + len);
  chunk.writeUInt32BE(crc32(typeAndData), 8 + len);
  return chunk;
}

function generatePng(size, isMaskable = false) {
  const width = size;
  const height = size;

  // Raw image data with 1 filter byte (0) per row
  const rowBytes = 1 + width * 4;
  const rawData = Buffer.alloc(rowBytes * height);

  const cx = width / 2;
  const cy = height / 2;
  const radius = isMaskable ? width * 0.46 : width * 0.44;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowBytes;
    rawData[rowOffset] = 0; // Filter: None

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const dx = (x - cx) / radius;
      const dy = (y - cy) / radius;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Default background: Forest green gradient (#15803d to #14532d)
      const gradT = (x + y) / (width + height);
      let r = Math.round(21 * (1 - gradT) + 20 * gradT);
      let g = Math.round(128 * (1 - gradT) + 83 * gradT);
      let b = Math.round(61 * (1 - gradT) + 45 * gradT);
      let a = 255;

      if (!isMaskable) {
        // Rounded corners squircle for standard icons
        const cornerDist = Math.max(Math.abs(x - cx), Math.abs(y - cy));
        const maxDist = width * 0.48;
        if (cornerDist > maxDist) {
          a = 0;
        }
      }

      // Inside Shield:
      // Approximate shield math: y from -0.6 to 0.7
      const sy = (y - cy * 0.95) / (radius * 0.85);
      const sx = (x - cx) / (radius * 0.75);
      
      const inShield = (sy >= -0.7 && sy <= 0.85 && Math.abs(sx) <= (sy < 0 ? 0.9 : 0.9 * (1 - Math.pow(sy, 1.8))));

      if (a > 0 && inShield) {
        // Shield border: White
        const inInnerShield = (sy >= -0.6 && sy <= 0.75 && Math.abs(sx) <= (sy < 0 ? 0.78 : 0.78 * (1 - Math.pow(sy, 1.9))));
        if (!inInnerShield) {
          r = 255; g = 255; b = 255;
        } else {
          // Inner shield: Darker Emerald
          r = 21; g = 128; b = 61;

          // Leaf center icon
          const ly = (y - cy * 0.95) / (radius * 0.4);
          const lx = (x - cx) / (radius * 0.35);
          if (lx * lx + ly * ly < 0.4) {
            r = 255; g = 255; b = 255;
            // Leaf central vein
            if (Math.abs(lx) < 0.08) {
              r = 21; g = 128; b = 61;
            }
          }
        }
      }

      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  // Header chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrChunk = createChunk('IHDR', ihdr);
  const idatChunk = createChunk('IDAT', zlib.deflateSync(rawData));
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const publicDir = path.resolve(__dirname, '../public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), generatePng(192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), generatePng(512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), generatePng(512, true));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), generatePng(180, false));
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), generatePng(64, false));

console.log('Successfully generated all PWA icons in /public!');
