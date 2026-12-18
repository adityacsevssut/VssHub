/** Build a standards-compliant binary ZIP Blob in browser memory (PKZIP Store method + CRC32). */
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

export function createProjectZipBlob(files = []) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach((file) => {
    const nameBytes = encoder.encode(file.name);
    const dataBytes =
      file.content instanceof Uint8Array
        ? file.content
        : encoder.encode(String(file.content || ''));
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const localHeader = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(localHeader);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    new Uint8Array(localHeader, 30).set(nameBytes);

    localParts.push(new Uint8Array(localHeader), dataBytes);

    const centralHeader = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(centralHeader);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(centralHeader, 46).set(nameBytes);

    centralParts.push(new Uint8Array(centralHeader));
    offset += 30 + nameBytes.length + size;
  });

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], {
    type: 'application/zip',
  });
}

export function triggerProjectZipDownload(req) {
  if (typeof window === 'undefined' || !req) return;
  const safeSlug = String(req.projectTitle || 'fyvora-project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = req.zipFileName || `${safeSlug || 'fyvora-project'}.zip`;

  if (req.zipDataUrl) {
    const a = document.createElement('a');
    a.href = req.zipDataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }

  const readme = [
    `FYVORA DELIVERABLE PACKAGE`,
    `==========================`,
    `Project Title : ${req.projectTitle}`,
    `Freelancer    : ${req.freelancerName} (${req.freelancerRole})`,
    `Student       : ${req.studentName}`,
    `Total Price   : INR ${req.totalPrice}`,
    `Advance Paid  : INR ${req.advancePaid ? req.advancePaidAmount : 0}`,
    `Final Paid    : INR ${Math.max(0, req.totalPrice - (req.advancePaid ? req.advancePaidAmount : 0))}`,
    `Phases        : ${req.completedPhases}/${req.totalPhases} Completed`,
    ``,
    `Requirement Summary:`,
    req.requirement || 'Custom freelance delivery via Fyvora.',
  ].join('\n');

  const manifest = JSON.stringify(
    {
      requestId: req.id,
      projectTitle: req.projectTitle,
      freelancer: req.freelancerName,
      totalPrice: req.totalPrice,
      advancePaid: req.advancePaid ? req.advancePaidAmount : 0,
      finalPaid: req.finalPaid,
      completedPhases: req.completedPhases,
      totalPhases: req.totalPhases,
      deliveredAt: new Date().toISOString(),
    },
    null,
    2
  );

  const blob = createProjectZipBlob([
    { name: 'README.txt', content: readme },
    { name: 'project-manifest.json', content: manifest },
  ]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

/** Build and download a valid ZIP package for a free or purchased Fyvora Store product. */
export function triggerProductZipDownload(product) {
  if (typeof window === 'undefined' || !product) return;
  const safeSlug = String(product.title || 'fyvora-resource')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = `${safeSlug || 'fyvora-resource'}.zip`;
  const isFree = Number(product.price) === 0;

  const lines = [
    `FYVORA DIGITAL RESOURCE ARCHIVE`,
    `===============================`,
    `Title       : ${product.title}`,
    `Format      : ${product.format || 'Digital File'}`,
    `Source      : ${product.seller || 'Fyvora Store'}`,
    `Access      : ${isFree ? 'Free Resource' : `Verified Purchase (INR ${product.price})`}`,
    ``,
    `Description:`,
    product.description || 'Campus digital resource downloaded from Fyvora.',
  ];

  if (Array.isArray(product.techStack) && product.techStack.length > 0) {
    lines.push('', `Tech Stack: ${product.techStack.join(', ')}`);
  }
  if (product.whatYouGet) {
    lines.push(
      '',
      `Sheet Summary:`,
      `- Volume     : ${product.whatYouGet.totalQuestions}`,
      `- Categories : ${product.whatYouGet.questionCategory}`,
      `- Solutions  : ${product.whatYouGet.solutionsAvailable}`,
      `- Topics     : ${product.whatYouGet.topicsCovered}`
    );
  }
  if (product.notesDetails) {
    lines.push(
      '',
      `Notes Summary:`,
      `- Volume     : ${product.notesDetails.totalNotes}`,
      `- Category   : ${product.notesDetails.notesCategory}`,
      `- Visuals    : ${product.notesDetails.visualsIncluded}`,
      `- Topics     : ${product.notesDetails.topicsCovered}`
    );
  }

  const manifest = JSON.stringify(
    {
      id: product.id,
      title: product.title,
      categoryId: product.categoryId,
      subType: product.subType || null,
      format: product.format || 'Digital File',
      price: 0,
      techStack: product.techStack || null,
      whatYouGet: product.whatYouGet || null,
      notesDetails: product.notesDetails || null,
      downloadedAt: new Date().toISOString(),
    },
    null,
    2
  );

  const blob = createProjectZipBlob([
    { name: 'README.txt', content: lines.join('\n') },
    { name: 'resource-manifest.json', content: manifest },
  ]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

/** Build and download one combined ZIP bundle containing multiple purchased store products. */
export function triggerAllPurchasedZipDownload(items = []) {
  if (typeof window === 'undefined' || !Array.isArray(items) || items.length === 0) return;
  const files = [
    {
      name: 'README.txt',
      content: [
        'FYVORA MY PRODUCT — COMPLETE BUNDLE',
        '===================================',
        `Included Files: ${items.length}`,
        '',
        ...items.map(
          (item, idx) =>
            `${idx + 1}. ${item.title} [${item.format || 'Digital File'}] — Order ${item.orderId || 'Verified'}`
        ),
      ].join('\n'),
    },
  ];
  items.forEach((item, idx) => {
    const slug = String(item.title || `resource-${idx + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    files.push({
      name: `${String(idx + 1).padStart(2, '0')}-${slug}/resource-info.json`,
      content: JSON.stringify(
        {
          id: item.id,
          title: item.title,
          format: item.format,
          orderId: item.orderId || null,
          description: item.description,
          techStack: item.techStack || null,
          whatYouGet: item.whatYouGet || null,
          notesDetails: item.notesDetails || null,
        },
        null,
        2
      ),
    });
  });

  const blob = createProjectZipBlob(files);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'fyvora-my-products-bundle.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}
