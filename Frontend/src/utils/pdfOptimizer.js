'use client';

export const MAX_CHAT_FILE_BYTES = 500 * 1024; // 500 KB strict cap

/**
 * Optimizes a PDF directly in the browser using `pdf-lib` (lazy-loaded):
 * strips document metadata bloat and re-encodes with compressed object streams.
 * Returns the smaller of the original or optimized File.
 */
export async function optimizePdfForChat(file) {
  const originalBytes = file.size;
  if (!file) {
    throw new Error('Invalid PDF file.');
  }

  let optimizedBlob = file;
  try {
    const { PDFDocument } = await import('pdf-lib');
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer, {
      ignoreEncryption: false,
      updateMetadata: false,
    });

    // Remove bloated/redundant metadata fields
    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setCreator('');
    pdfDoc.setProducer('');

    const savedBytes = await pdfDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 50,
    });

    if (savedBytes.byteLength > 0 && savedBytes.byteLength < originalBytes) {
      optimizedBlob = new File([savedBytes], file.name, {
        type: 'application/pdf',
        lastModified: Date.now(),
      });
    }
  } catch (err) {
    // If PDF is encrypted or uses unsupported streams, keep original and enforce 500 KB cap below
    const msg = String(err?.message || '').toLowerCase();
    if (msg.includes('encrypt')) {
      throw new Error(
        'Encrypted/password-protected PDFs cannot be optimized. Upload an unlocked PDF under 500 KB.'
      );
    }
  }

  const finalBytes = optimizedBlob.size;
  const savedPct =
    originalBytes > 0 && finalBytes < originalBytes
      ? Math.round(((originalBytes - finalBytes) / originalBytes) * 100)
      : 0;

  if (finalBytes > MAX_CHAT_FILE_BYTES) {
    const finalKb = Math.ceil(finalBytes / 1024);
    throw new Error(
      `PDF is still ${finalKb} KB after optimization (max allowed: 500 KB). Please compress it further or share a smaller PDF.`
    );
  }

  return {
    file: optimizedBlob,
    originalBytes,
    finalBytes,
    savedPct,
  };
}
