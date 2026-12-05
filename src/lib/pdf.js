// Bina kisi library ke PDF file banata hai (A4, Helvetica font, text lines)
const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 50;

// PDF ke standard font sirf basic ASCII samajhte hain, is liye baaki characters hata dete hain
function toAscii(text) {
  return String(text ?? "").normalize("NFKD").replace(/[^\x20-\x7E]/g, "");
}

// PDF string ke andar ( ) \ ko escape karna zaroori hai
function escapePdf(text) {
  return toAscii(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

// Lines ko pages mein tod deta hai, taake page se bahar text na jaye
function paginate(lines) {
  const maxHeight = PAGE_H - MARGIN * 2;
  const pages = [];
  let current = [];
  let used = 0;

  for (const line of lines) {
    const height = line.size * 1.6;
    if (used + height > maxHeight && current.length > 0) {
      pages.push(current);
      current = [];
      used = 0;
    }
    current.push(line);
    used += height;
  }
  pages.push(current);
  return pages;
}

// Ek page ka content: har line ko neeche ki taraf likhta hai
function pageContent(lines) {
  const ops = ["BT"];
  let y = PAGE_H - MARGIN;
  for (const line of lines) {
    y -= line.size;
    ops.push(`/${line.bold ? "F2" : "F1"} ${line.size} Tf`);
    ops.push(`1 0 0 1 ${MARGIN} ${y} Tm`);
    ops.push(`(${escapePdf(line.text)}) Tj`);
    y -= line.size * 0.6;
  }
  ops.push("ET");
  return ops.join("\n");
}

// PDF ka dhancha: objects, xref table (har object ka byte offset) aur trailer
function buildPdf(pagesLines) {
  const objects = [];
  const pageIds = pagesLines.map((_, i) => 5 + i * 2);

  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";

  pagesLines.forEach((lines, i) => {
    const pageId = 5 + i * 2;
    const contentId = pageId + 1;
    const content = pageContent(lines);
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });

  let out = "%PDF-1.4\n";
  const offsets = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = out.length;
    out += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }

  const xrefStart = out.length;
  out += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) {
    out += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return out;
}

export function makeShoppingPdf({ title, subtitle, items }) {
  const lines = [
    { text: title, size: 20, bold: true },
    { text: subtitle, size: 11 },
    { text: " ", size: 10 },
  ];
  if (items.length === 0) lines.push({ text: "No items.", size: 12 });
  for (const item of items) {
    lines.push({ text: `[  ]  ${item.quantity} ${item.unit}  ${item.name}`, size: 12 });
  }
  return buildPdf(paginate(lines));
}

export function downloadPdf(filename, pdfText) {
  const blob = new Blob([pdfText], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

