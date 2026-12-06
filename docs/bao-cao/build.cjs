// Dựng file Word báo cáo đồ án từ các tệp noidung-*.md trong thư mục này.
// Cần thư viện docx (npm i docx@9 ở đâu đó rồi trỏ NODE_PATH vào node_modules đó).
// Chạy: NODE_PATH=<đường dẫn>/node_modules node docs/bao-cao/build.cjs docs/do-an-tot-nghiep.docx
// Mở file bằng Word, bấm Ctrl+A rồi F9 để cập nhật mục lục và danh mục hình, bảng.
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, BorderStyle, ShadingType, ImageRun, Footer, PageNumber, NumberFormat, LevelFormat,
  TableOfContents, StyleLevel, VerticalAlign, PageOrientation,
} = require("docx");

const DIR = __dirname;
const FONT = "Times New Roman";
const TEXT_W = 11906 - 1701 - 1134; // A4 trừ lề trái 3 cm, phải 2 cm
const MAX_IMG_W = 600; // px, vừa bề ngang vùng chữ
const MAX_IMG_H = 820; // px

const src = fs.readdirSync(DIR).filter((f) => /^noidung-.*\.md$/.test(f)).sort()
  .flatMap((f) => fs.readFileSync(path.join(DIR, f), "utf8").split(/\r?\n/));

function runs(text, base = {}) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/).filter(Boolean).map((t) => {
    if (t.startsWith("**")) return new TextRun({ ...base, text: t.slice(2, -2), bold: true });
    if (t.startsWith("`")) return new TextRun({ ...base, text: t.slice(1, -1), font: "Consolas", size: (base.size || 26) - 4 });
    if (t.startsWith("*") && t.length > 2) return new TextRun({ ...base, text: t.slice(1, -1), italics: true });
    return new TextRun({ ...base, text: t });
  });
}

const body = (text) =>
  new Paragraph({ children: runs(text), alignment: AlignmentType.JUSTIFIED, indent: { firstLine: 567 } });

const border = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const borders = { top: border, bottom: border, left: border, right: border };

function widthsFor(head, n) {
  if (head === "Tên use case") return [2500, TEXT_W - 2500];
  if (n === 2) return head === "Nhóm" ? [2600, TEXT_W - 2600] : [3000, TEXT_W - 3000];
  if (head === "STT") return [700, 1900, TEXT_W - 2600];
  if (head === "Thư viện") return [2900, 1500, TEXT_W - 4400];
  if (head === "Lớp") return [1500, 2600, TEXT_W - 4100];
  if (head === "Cột") return [2900, 2700, TEXT_W - 5600];
  if (head === "Công cụ") return [3000, 2300, TEXT_W - 5300];
  return [2000, 3300, TEXT_W - 5300];
}

function makeTable(rows) {
  const cells = rows.map((r) => r.split("|").slice(1, -1).map((c) => c.trim()));
  const keyValue = cells[0][0] === "Tên use case"; // bảng kịch bản: cột trái là nhãn, không có hàng tiêu đề
  const widths = widthsFor(cells[0][0], cells[0].length);
  return new Table({
    width: { size: TEXT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: cells.map((row, i) => new TableRow({
      tableHeader: !keyValue && i === 0,
      cantSplit: !keyValue,
      children: row.map((c, j) => {
        const head = keyValue ? j === 0 : i === 0;
        return new TableCell({
          width: { size: widths[j], type: WidthType.DXA },
          borders,
          verticalAlign: keyValue ? VerticalAlign.TOP : VerticalAlign.CENTER,
          shading: head ? { type: ShadingType.CLEAR, fill: keyValue ? "EEF3F8" : "D9E2F3", color: "auto" } : undefined,
          margins: { top: 60, bottom: 60, left: 100, right: 100 },
          children: c.split(/\s*<br>\s*/).map((part) => new Paragraph({
            // Bảng kịch bản: giữ các hàng dính nhau để dòng "Tên use case" không nằm lẻ cuối trang
            keepNext: keyValue && i < cells.length - 1,
            spacing: { before: 0, after: 40, line: 276 },
            alignment: !keyValue && i === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
            children: runs(part, { size: 24, bold: head ? true : undefined }),
          })),
        });
      }),
    })),
  });
}

function codeBlock(lines) {
  return new Table({
    width: { size: TEXT_W, type: WidthType.DXA },
    columnWidths: [TEXT_W],
    rows: [new TableRow({
      children: [new TableCell({
        width: { size: TEXT_W, type: WidthType.DXA },
        borders: { top: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" }, bottom: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" },
          left: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" }, right: { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" } },
        shading: { type: ShadingType.CLEAR, fill: "F3F5F7", color: "auto" },
        margins: { top: 80, bottom: 80, left: 140, right: 140 },
        children: lines.map((l) => new Paragraph({
          spacing: { before: 0, after: 0, line: 240 },
          children: [new TextRun({ text: l.replace(/\t/g, "  ") || " ", font: "Consolas", size: 18 })],
        })),
      })],
    })],
  });
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), data: b };
}

let figNo = 0;
let tabNo = 0;
const caption = (style, text) => new Paragraph({ style, children: [new TextRun(text)] });

const front = [];
// Phần thân chia thành nhiều section: trang dọc, xen trang ngang cho hình lớn (!LANDFIG)
const bodySections = [{ landscape: false, children: [] }];
let out = front;
let firstFrontTitle = true;
let tableBuf = [];
let codeBuf = null;
let firstH1 = true;
let numInstance = 0;
let inNumList = false;

const flushTable = () => {
  if (tableBuf.length) { out.push(makeTable(tableBuf)); out.push(new Paragraph({ spacing: { after: 60 }, children: [] })); tableBuf = []; }
};

for (const raw of src) {
  const line = raw.trimEnd();
  if (codeBuf) {
    if (line.trim() === "```") { out.push(codeBlock(codeBuf)); out.push(new Paragraph({ spacing: { after: 60 }, children: [] })); codeBuf = null; }
    else codeBuf.push(raw);
    continue;
  }
  if (line.trim() && !/^\d+\. /.test(line)) inNumList = false;
  if (line.startsWith("|")) { tableBuf.push(line); continue; }
  flushTable();
  if (line.trim() === "```") { codeBuf = []; continue; }
  if (!line.trim()) continue;
  if (line === "!BODY") { out = bodySections[0].children; continue; }
  if (line === "!TOC") { out.push(new TableOfContents("Mục lục", { hyperlink: true, headingStyleRange: "1-4" })); continue; }
  if (line === "!LOF") { out.push(new TableOfContents("Hình", { hyperlink: true, stylesWithLevels: [new StyleLevel("HinhCaption", 1)] })); continue; }
  if (line === "!LOT") { out.push(new TableOfContents("Bảng", { hyperlink: true, stylesWithLevels: [new StyleLevel("BangCaption", 1)] })); continue; }
  let m;
  if ((m = line.match(/^!TITLE (.*)/))) {
    out.push(new Paragraph({ style: "FrontTitle", pageBreakBefore: !firstFrontTitle, children: [new TextRun(m[1])] }));
    firstFrontTitle = false;
    continue;
  }
  // Tiêu đề nối tiếp phần trước trên cùng trang (tránh trang trắng khi danh mục phía trên vừa kín trang)
  if ((m = line.match(/^!TITLE-NOBREAK (.*)/))) {
    out.push(new Paragraph({ style: "FrontTitle", spacing: { before: 480, after: 360 }, keepNext: true, children: [new TextRun(m[1])] }));
    continue;
  }
  if ((m = line.match(/^!LANDFIG (.*?)\s*\|\s*(.*)/))) {
    // Hình lớn đặt trên một trang ngang riêng, rồi quay lại trang dọc
    const { w, h, data } = pngSize(path.join(DIR, m[1]));
    const k = Math.min(1, 930 / w, 560 / h);
    bodySections.push({ landscape: true, children: [
      new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 0, after: 60, line: 240 },
        children: [new ImageRun({ type: "png", data, transformation: { width: Math.round(w * k), height: Math.round(h * k) } })] }),
      caption("HinhCaption", `Hình ${++figNo}: ${m[2]}`),
    ] });
    bodySections.push({ landscape: false, children: [] });
    out = bodySections[bodySections.length - 1].children;
    continue;
  }
  if ((m = line.match(/^!RIGHT (.*)/))) { out.push(new Paragraph({ alignment: AlignmentType.RIGHT, children: runs(m[1]) })); continue; }
  if ((m = line.match(/^!PLAIN (.*)/))) { out.push(new Paragraph({ children: runs(m[1]) })); continue; }
  if ((m = line.match(/^!TABLE (.*)/))) { out.push(caption("BangCaption", `Bảng ${++tabNo}: ${m[1]}`)); continue; }
  if ((m = line.match(/^!FIG (.*?)\s*\|\s*(.*)/))) {
    const { w, h, data } = pngSize(path.join(DIR, m[1]));
    const k = Math.min(1, MAX_IMG_W / w, MAX_IMG_H / h);
    out.push(new Paragraph({
      alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60, line: 240 },
      children: [new ImageRun({ type: "png", data, transformation: { width: Math.round(w * k), height: Math.round(h * k) } })],
    }));
    out.push(caption("HinhCaption", `Hình ${++figNo}: ${m[2]}`));
    continue;
  }
  if ((m = line.match(/^!SHOT (.*)/))) {
    // Chỗ chèn ảnh chụp màn hình cần đăng nhập mới chụp được
    const dash = { style: BorderStyle.DASHED, size: 6, color: "7F7F7F" };
    out.push(new Table({
      width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: [TEXT_W],
      rows: [new TableRow({ height: { value: 2400, rule: "atLeast" }, children: [new TableCell({
        width: { size: TEXT_W, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
        borders: { top: dash, bottom: dash, left: dash, right: dash },
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `[Chèn ảnh chụp: ${m[1]}]`, italics: true, color: "7F7F7F" })] })],
      })] })],
    }));
    out.push(caption("HinhCaption", `Hình ${++figNo}: ${m[1].replace(/\s*\(.*\)\s*$/, "")}`));
    continue;
  }
  if ((m = line.match(/^(#{1,4}) (.*)/))) {
    const level = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4][m[1].length - 1];
    const opts = { heading: level, children: [new TextRun(m[2])] };
    if (m[1].length === 1 && !firstH1) opts.pageBreakBefore = true;
    if (m[1].length === 1) firstH1 = false;
    out.push(new Paragraph(opts));
    continue;
  }
  if ((m = line.match(/^( *)- (.*)/))) {
    out.push(new Paragraph({ numbering: { reference: "bullet", level: m[1].length >= 4 ? 1 : 0 }, alignment: AlignmentType.JUSTIFIED, children: runs(m[2]) }));
    continue;
  }
  if ((m = line.match(/^\d+\. (.*)/))) {
    if (!inNumList) numInstance++; // mỗi danh sách đánh số bắt đầu lại từ 1
    inNumList = true;
    out.push(new Paragraph({ numbering: { reference: "num", level: 0, instance: numInstance }, alignment: AlignmentType.JUSTIFIED, children: runs(m[1]) }));
    continue;
  }
  out.push(body(line));
}
flushTable();

// Trang bìa
const center = (text, size, bold = true, before = 0) =>
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before, after: 60 }, children: [new TextRun({ text, size, bold })] });
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const infoRow = (a, b) => new TableRow({
  children: [[a, 3400], [":", 400], [b, 4400]].map(([t, w]) => new TableCell({
    width: { size: w, type: WidthType.DXA },
    borders: { top: none, bottom: none, left: none, right: none },
    children: t.split("\n").map((s) => new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: s, bold: true, size: 26 })] })),
  })),
});
const cover = [
  center("HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG", 28, true, 240),
  center("KHOA CÔNG NGHỆ THÔNG TIN 1", 28),
  center("----------o0o----------", 26, false),
  center("[Logo PTIT]", 24, false, 1400),
  center("ĐỒ ÁN TỐT NGHIỆP", 32, true, 1400),
  center("ĐỀ TÀI: XÂY DỰNG WEBSITE ĐẶT LỊCH KHÁM VÀ CHĂM SÓC", 28, true, 240),
  center("THÚ CƯNG PETCARE CLINIC TÍCH HỢP TRỢ LÝ ẢO,", 28),
  center("SỬ DỤNG NODEJS VÀ REACTJS", 28),
  new Paragraph({ spacing: { before: 600 }, children: [] }),
  new Table({
    width: { size: 8200, type: WidthType.DXA },
    columnWidths: [3400, 400, 4400],
    alignment: AlignmentType.CENTER,
    rows: [
      infoRow("Giảng viên hướng dẫn", "[TODO]"),
      infoRow("Nhóm sinh viên thực hiện", "Trần Văn Duy - [TODO mã SV]\n[TODO họ tên] - [TODO mã SV]\n[TODO họ tên] - [TODO mã SV]"),
      infoRow("Khoá", "[TODO]"),
      infoRow("Hệ", "Đại học chính quy"),
    ],
  }),
  center("HÀ NỘI - 2026", 28, true, 1200),
];

const footer = new Footer({
  children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT] })] })],
});
const pageOf = (extra = {}) => ({ size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1701, right: 1134 }, ...extra });
const coverBorder = { style: BorderStyle.DOUBLE, size: 12, color: "1F3864", space: 24 };

const heading = (size, extra = {}) => ({
  run: { font: FONT, size, bold: true, color: "000000", ...extra.run },
  paragraph: { spacing: { before: 240, after: 120, line: 312 }, keepNext: true, keepLines: true, ...extra.paragraph },
});
const captionStyle = (id, name) => ({
  id, name, basedOn: "Normal", next: "Normal",
  run: { font: FONT, size: 24, italics: true },
  paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 60, after: 160, line: 276 } },
});

const doc = new Document({
  creator: "Trần Văn Duy",
  title: "Đồ án tốt nghiệp PetCare Clinic",
  features: { updateFields: true },
  styles: {
    default: {
      document: { run: { font: FONT, size: 26 }, paragraph: { spacing: { after: 120, line: 360 } } },
      heading1: heading(32, { paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, outlineLevel: 0 } }),
      heading2: heading(28, { paragraph: { outlineLevel: 1 } }),
      heading3: heading(26, { paragraph: { outlineLevel: 2 } }),
      heading4: heading(26, { run: { italics: true }, paragraph: { outlineLevel: 3 } }),
    },
    paragraphStyles: [
      { id: "FrontTitle", name: "Front Title", basedOn: "Normal", next: "Normal",
        run: { font: FONT, size: 32, bold: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 } } },
      { ...captionStyle("HinhCaption", "HinhCaption") },
      { ...captionStyle("BangCaption", "BangCaption"), paragraph: { alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60, line: 276 } } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullet", levels: [
        { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
        { level: 1, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1440, hanging: 360 } } } },
      ] },
      { reference: "num", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ],
  },
  sections: [
    { properties: { page: pageOf({ borders: { pageBorderTop: coverBorder, pageBorderBottom: coverBorder, pageBorderLeft: coverBorder, pageBorderRight: coverBorder } }) }, children: cover },
    { properties: { page: pageOf({ pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN } }) }, footers: { default: footer }, children: front },
    ...bodySections.map((s, i) => ({
      properties: { page: pageOf({
        ...(i === 0 ? { pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } : {}),
        ...(s.landscape ? { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE } } : {}),
      }) },
      footers: { default: footer },
      children: s.children,
    })),
  ],
});

const outPath = process.argv[2];
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log(`Đã ghi ${outPath}: ${figNo} hình, ${tabNo} bảng, ${buf.length} byte`);
});
