/**
 * Client-side ZIP compressor using browser-native DEFLATE (CompressionStream).
 * - If given a .zip file: safely compresses uncompressed (Stored) entries with DEFLATE
 *   and returns the smaller archive (preserves the original untouched if already optimal or complex).
 * - If given non-ZIP files (PDF, PPTX, Figma, etc.): packs & DEFLATE-compresses them into one .zip.
 */

export const MAX_UPLOAD_ZIP_BYTES = 25 * 1024 * 1024; // 25 MB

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

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function formatBytes(bytes) {
  const num = Number(bytes || 0);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(num < 10 * 1024 ? 1 : 0)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function hasZipMagicBytes(bytes) {
  if (!bytes || bytes.length < 4) return false;
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06))
  );
}

function sanitizeZipName(rawName) {
  const base = String(rawName || 'fyvora-resource.zip')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
  const stem = base.replace(/\.zip$/i, '') || 'fyvora-resource';
  return `${stem}.zip`;
}

async function deflateRawBytes(inputBytes) {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    await writer.write(inputBytes);
    await writer.close();
    const outBuffer = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(outBuffer);
  } catch {
    return null;
  }
}

function buildZipBlob(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = entry.nameBytes;
    const dataBytes = entry.compressedBytes;
    const method = entry.method;
    const flags = entry.flags ?? 0x0800; // UTF-8 filename flag
    const modTime = entry.modTime ?? 0;
    const modDate = entry.modDate ?? 0;
    const crc = entry.crc;
    const compSize = dataBytes.length;
    const uncompSize = entry.uncompressedSize;
    const externalAttrs = entry.externalAttrs ?? 0;

    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, flags, true);
    lv.setUint16(8, method, true);
    lv.setUint16(10, modTime, true);
    lv.setUint16(12, modDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, compSize, true);
    lv.setUint32(22, uncompSize, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    new Uint8Array(localHeader, 30).set(nameBytes);

    localParts.push(new Uint8Array(localHeader), dataBytes);

    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(centralHeader);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, flags, true);
    cv.setUint16(10, method, true);
    cv.setUint16(12, modTime, true);
    cv.setUint16(14, modDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, compSize, true);
    cv.setUint32(24, uncompSize, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, externalAttrs, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(centralHeader, 46).set(nameBytes);

    centralParts.push(new Uint8Array(centralHeader));
    offset += 30 + nameBytes.length + compSize;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], {
    type: 'application/zip',
  });
}

function findEocdOffset(bytes) {
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      return i;
    }
  }
  return -1;
}

async function tryRecompressExistingZip(rawBytes) {
  const view = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
  const eocdOffset = findEocdOffset(rawBytes);
  if (eocdOffset < 0) return null;

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdSize = view.getUint32(eocdOffset + 12, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset === 0xffffffff || cdSize === 0xffffffff || entryCount === 0xffff) {
    return null; // ZIP64 — keep original untouched
  }
  if (cdOffset + cdSize > rawBytes.length) return null;

  const entries = [];
  let cursor = cdOffset;
  let recompressedAny = false;

  for (let i = 0; i < entryCount; i += 1) {
    if (cursor + 46 > rawBytes.length) return null;
    if (view.getUint32(cursor, true) !== 0x02014b50) return null;

    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const modTime = view.getUint16(cursor + 12, true);
    const modDate = view.getUint16(cursor + 14, true);
    const crc = view.getUint32(cursor + 16, true);
    const compSize = view.getUint32(cursor + 20, true);
    const uncompSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const externalAttrs = view.getUint32(cursor + 38, true);
    const localOffset = view.getUint32(cursor + 42, true);

    if (flags & 0x01 || compSize === 0xffffffff || uncompSize === 0xffffffff || localOffset === 0xffffffff) {
      return null; // Encrypted or ZIP64 — keep original untouched
    }

    const nameBytes = rawBytes.slice(cursor + 46, cursor + 46 + nameLen);
    cursor += 46 + nameLen + extraLen + commentLen;

    if (localOffset + 30 > rawBytes.length) return null;
    if (view.getUint32(localOffset, true) !== 0x04034b50) return null;

    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > rawBytes.length) return null;

    let entryData = rawBytes.slice(dataStart, dataEnd);
    let entryMethod = method;
    // Strip data-descriptor flag when writing clean headers
    const cleanFlags = flags & ~0x0008;

    if (method === 0 && entryData.length > 128) {
      const deflated = await deflateRawBytes(entryData);
      if (deflated && deflated.length < entryData.length) {
        entryData = deflated;
        entryMethod = 8;
        recompressedAny = true;
      }
    }

    entries.push({
      nameBytes,
      compressedBytes: entryData,
      method: entryMethod,
      flags: cleanFlags,
      modTime,
      modDate,
      crc,
      uncompressedSize: uncompSize,
      externalAttrs,
    });
  }

  if (!recompressedAny) return null;
  const rebuilt = buildZipBlob(entries);
  return rebuilt.size < rawBytes.byteLength ? rebuilt : null;
}

/**
 * Compresses a single .zip file (re-compresses any uncompressed entries with DEFLATE)
 * OR packs & compresses multiple non-ZIP files into one valid .zip archive.
 */
export async function compressToZipPackage(fileList) {
  const files = Array.from(fileList || []).filter(Boolean);
  if (files.length === 0) {
    throw new Error('Please choose a ZIP archive or resource file to upload.');
  }

  // Case 1: Single .zip file selected
  if (files.length === 1 && /\.zip$/i.test(files[0].name)) {
    const file = files[0];
    const rawBuffer = await file.arrayBuffer();
    const rawBytes = new Uint8Array(rawBuffer);
    if (!hasZipMagicBytes(rawBytes)) {
      throw new Error('The selected file is not a valid ZIP archive.');
    }

    const originalSize = rawBytes.byteLength;
    let finalBlob = new Blob([rawBytes], { type: 'application/zip' });
    let wasCompressed = false;

    const recompressed = await tryRecompressExistingZip(rawBytes);
    if (recompressed && recompressed.size < originalSize) {
      finalBlob = recompressed;
      wasCompressed = true;
    }

    if (finalBlob.size > MAX_UPLOAD_ZIP_BYTES) {
      throw new Error(
        `Compressed ZIP is ${formatBytes(finalBlob.size)}. Maximum allowed size is ${formatBytes(MAX_UPLOAD_ZIP_BYTES)}.`
      );
    }

    const savedPct =
      originalSize > 0
        ? Math.max(0, Math.round(((originalSize - finalBlob.size) / originalSize) * 100))
        : 0;

    return {
      blob: finalBlob,
      fileName: sanitizeZipName(file.name),
      originalSize,
      compressedSize: finalBlob.size,
      savedPct,
      wasCompressed,
    };
  }

  // Case 2: One or more non-ZIP files (auto-pack + DEFLATE into a single .zip)
  const encoder = new TextEncoder();
  const entries = [];
  let originalSize = 0;

  for (const file of files) {
    const rawBytes = new Uint8Array(await file.arrayBuffer());
    originalSize += rawBytes.byteLength;
    const crc = crc32(rawBytes);
    let compressedBytes = rawBytes;
    let method = 0;

    if (rawBytes.byteLength > 64) {
      const deflated = await deflateRawBytes(rawBytes);
      if (deflated && deflated.length < rawBytes.byteLength) {
        compressedBytes = deflated;
        method = 8;
      }
    }

    entries.push({
      nameBytes: encoder.encode(file.name),
      compressedBytes,
      method,
      flags: 0x0800,
      crc,
      uncompressedSize: rawBytes.byteLength,
    });
  }

  const zipBlob = buildZipBlob(entries);
  if (zipBlob.size > MAX_UPLOAD_ZIP_BYTES) {
    throw new Error(
      `Compressed ZIP is ${formatBytes(zipBlob.size)}. Maximum allowed size is ${formatBytes(MAX_UPLOAD_ZIP_BYTES)}.`
    );
  }

  const stem =
    files.length === 1
      ? files[0].name.replace(/\.[^.]+$/, '')
      : 'fyvora-bundle';
  const savedPct =
    originalSize > 0
      ? Math.max(0, Math.round(((originalSize - zipBlob.size) / originalSize) * 100))
      : 0;

  return {
    blob: zipBlob,
    fileName: sanitizeZipName(`${stem}.zip`),
    originalSize,
    compressedSize: zipBlob.size,
    savedPct,
    wasCompressed: zipBlob.size < originalSize,
  };
}
