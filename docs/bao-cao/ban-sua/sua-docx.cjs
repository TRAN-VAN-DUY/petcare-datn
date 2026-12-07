// Thay phần từ "CHƯƠNG 2" trở về cuối của file Word đồ án bằng nội dung trong các tệp noidung-*.md của thư mục này,
// giữ nguyên trang bìa, lời cảm ơn, Chương 1 và định dạng sẵn có (kiểu Title/Heading, cỡ chữ, mẫu bảng, mẫu ảnh).
// Cần jszip (npm i jszip ở đâu đó rồi trỏ NODE_PATH vào node_modules đó).
// Chạy: NODE_PATH=<...>/node_modules node docs/bao-cao/ban-sua/sua-docx.cjs "<file gốc>.docx" "<file ra>.docx"
const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

const DIR = __dirname;
const [SRC, OUT] = process.argv.slice(2);

const TNR = '<w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/>';
const RIGHT_IND = 'w:right="4.133858267717301"';
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rPr = ({ b, i, sz = 26, font, color } = {}) =>
  `<w:rPr>${font ? `<w:rFonts w:ascii="${font}" w:cs="${font}" w:eastAsia="${font}" w:hAnsi="${font}"/>` : TNR}` +
  `${b ? '<w:b w:val="1"/><w:bCs w:val="1"/>' : ""}${i ? '<w:i w:val="1"/><w:iCs w:val="1"/>' : ""}` +
  `${color ? `<w:color w:val="${color}"/>` : ""}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>`;
const run = (text, o) => `<w:r>${rPr(o)}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
const para = (pPr, runs) => `<w:p><w:pPr>${pPr}</w:pPr>${runs}</w:p>`;

// ---------- Mẫu đoạn văn (lấy theo file gốc) ----------
const NUM_CH = { next: 201 };            // numId mới cho mỗi chương (đánh số 1. / 1.1. như Chương 1)
let chapterNum = null;
let firstTitle = true;
const title = (t) => {
  const pb = firstTitle ? "" : '<w:pageBreakBefore w:val="1"/>';
  firstTitle = false;
  return para(`<w:pStyle w:val="Title"/>${pb}<w:spacing w:after="120" w:lineRule="auto"/><w:ind w:left="0" ${RIGHT_IND} w:firstLine="0"/><w:jc w:val="center"/>`, run(t, { b: true, sz: 32 }));
};
const heading1 = (t) => para(`<w:pStyle w:val="Heading1"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${chapterNum}"/></w:numPr><w:spacing w:before="240" w:after="120" w:lineRule="auto"/><w:ind w:right="5.669291338582678"/><w:jc w:val="left"/>`, run(t, { b: true }));
const heading2 = (t) => para(`<w:pStyle w:val="Heading2"/><w:numPr><w:ilvl w:val="1"/><w:numId w:val="${chapterNum}"/></w:numPr><w:spacing w:before="200" w:after="120" w:lineRule="auto"/><w:ind w:left="283.46456692913375" w:firstLine="0"/>`, run(t, { b: true }));
const group = (t) => para(`<w:keepNext w:val="1"/><w:spacing w:before="240" w:after="120" w:lineRule="auto"/><w:ind w:left="0" ${RIGHT_IND} w:firstLine="0"/>`, run(t, { b: true }));
const body = (t) => para(`<w:spacing w:after="120" w:before="120" w:lineRule="auto"/><w:ind w:left="0" w:firstLine="720"/><w:jc w:val="both"/>`, inline(t));
const plain = (t) => para(`<w:spacing w:after="120" w:before="0" w:lineRule="auto"/><w:ind w:left="0" ${RIGHT_IND} w:firstLine="0"/><w:jc w:val="left"/>`, inline(t));
const desc = (t) => para(`<w:spacing w:after="120" w:before="120" w:lineRule="auto"/><w:ind w:left="0" ${RIGHT_IND} w:firstLine="0"/><w:jc w:val="both"/>`,
  `<w:r>${rPr({ b: true })}<w:tab/></w:r>${run("Mô tả chức năng: ", { b: true })}${inline(t)}`);
const bullet = (t) => para(`<w:numPr><w:ilvl w:val="0"/><w:numId w:val="42"/></w:numPr><w:spacing w:after="60" w:before="60" w:lineRule="auto"/><w:ind w:left="720" ${RIGHT_IND} w:hanging="360"/><w:jc w:val="both"/>`, inline(t));
const caption = (t) => para(`<w:keepNext w:val="1"/><w:spacing w:before="120" w:after="120" w:lineRule="auto"/><w:ind w:left="0" ${RIGHT_IND} w:firstLine="0"/><w:jc w:val="center"/>`, run(t, { i: true }));

// "**đậm**" trong nội dung
function inline(t, o = {}) {
  return t.split(/(\*\*[^*]+\*\*)/).filter(Boolean)
    .map((s) => (s.startsWith("**") ? run(s.slice(2, -2), { ...o, b: true }) : run(s, o))).join("");
}

// ---------- Bảng ----------
const border = (v = "single", sz = 8, c = "000000") =>
  `<w:top w:color="${c}" w:space="0" w:sz="${sz}" w:val="${v}"/><w:left w:color="${c}" w:space="0" w:sz="${sz}" w:val="${v}"/>` +
  `<w:bottom w:color="${c}" w:space="0" w:sz="${sz}" w:val="${v}"/><w:right w:color="${c}" w:space="0" w:sz="${sz}" w:val="${v}"/>`;
const tblPr = (w, borders) =>
  `<w:tblPr><w:tblW w:w="${w}" w:type="dxa"/><w:jc w:val="left"/>${borders ? `<w:tblBorders>${borders}<w:insideH w:color="000000" w:space="0" w:sz="8" w:val="single"/><w:insideV w:color="000000" w:space="0" w:sz="8" w:val="single"/></w:tblBorders>` : ""}<w:tblLayout w:type="fixed"/><w:tblLook w:val="0600"/></w:tblPr>`;
const grid = (ws) => `<w:tblGrid>${ws.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>`;
const cellPara = (t, { b, center, keep } = {}) => {
  const bul = t.startsWith("• ");
  const text = bul ? t.slice(2) : t;
  const pPr = bul
    ? `${keep ? '<w:keepNext w:val="1"/>' : ""}<w:widowControl w:val="0"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="12"/></w:numPr><w:spacing w:line="240" w:lineRule="auto"/><w:ind w:left="360" ${RIGHT_IND} w:hanging="360"/>`
    : `${keep ? '<w:keepNext w:val="1"/>' : ""}<w:widowControl w:val="0"/><w:spacing w:line="240" w:lineRule="auto"/><w:ind w:left="0" ${RIGHT_IND} w:firstLine="0"/>${center ? '<w:jc w:val="center"/>' : ""}`;
  return para(pPr, inline(text, { b }));
};
const cell = (w, paras, { shade, valign = "top" } = {}) =>
  `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:shd w:fill="${shade || "auto"}" w:val="clear"/><w:tcMar><w:top w:w="100.0" w:type="dxa"/><w:left w:w="100.0" w:type="dxa"/><w:bottom w:w="100.0" w:type="dxa"/><w:right w:w="100.0" w:type="dxa"/></w:tcMar><w:vAlign w:val="${valign}"/></w:tcPr>${paras}</w:tc>`;

function widths(head, n) {
  if (head === "Tên usecase") return [2565, 6435];
  if (head === "STT") return [760, 1500, 3640, 3100];
  if (head === "Cột") return [2900, 2500, 3600];
  if (head === "Bước") return [800, 2000, 6200];
  if (head === "Thành phần") return [2200, 2600, 4200];
  if (head === "Nhóm" && n === 3) return [1500, 3700, 3800];
  if (head === "Hạng mục") return [1700, 3800, 3500];
  const w = Math.floor(9000 / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? 9000 - w * (n - 1) : w));
}
function table(rows) {
  const cells = rows.map((r) => r.split("|").slice(1, -1).map((c) => c.trim()));
  const kv = cells[0][0] === "Tên usecase";
  const ws = widths(cells[0][0], cells[0].length);
  const trs = cells.map((row, i) => {
    const header = !kv && i === 0;
    const tds = row.map((c, j) => {
      const label = kv && j === 0;
      const ps = c.split(/\s*<br>\s*/).map((p) => cellPara(p, { keep: kv && i < cells.length - 1, b: header || label, center: header || (cells[0][0] === "STT" && j === 0) || (cells[0][0] === "Bước" && j === 0) })).join("");
      return cell(ws[j], ps);
    }).join("");
    return `<w:tr><w:trPr><w:cantSplit w:val="0"/>${header ? '<w:tblHeader w:val="1"/>' : ""}</w:trPr>${tds}</w:tr>`;
  }).join("");
  return `<w:tbl>${tblPr(9000, border())}${grid(ws)}${trs}</w:tbl>`;
}
function codeBlock(lines) {
  const ps = lines.map((l) => para(`<w:widowControl w:val="0"/><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:firstLine="0"/>`,
    `<w:r>${rPr({ font: "Consolas", sz: 18 })}<w:t xml:space="preserve">${esc(l.replace(/\t/g, "  ") || " ")}</w:t></w:r>`)).join("");
  return `<w:tbl>${tblPr(9000, border("single", 4, "BFBFBF"))}${grid([9000])}<w:tr>${cell(9000, ps, { shade: "F3F5F7" })}</w:tr></w:tbl>`;
}
const spacer = () => para(`<w:spacing w:before="0" w:after="0" w:lineRule="auto"/>`, "");

// ---------- Ảnh ----------
const media = [];             // { name, data, rId }
let nextRid = 900, nextDocPr = 900;
const MAX_W = 5753100, MAX_H = 8000000;   // EMU (rộng như ảnh use case trong file gốc)
function drawing(rId, cx, cy) {
  const id = nextDocPr++;
  return `<w:r>${rPr({})}<w:drawing><wp:inline distB="114300" distT="114300" distL="114300" distR="114300"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent b="0" l="0" r="0" t="0"/><wp:docPr id="${id}" name="Hinh ${id}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="Hinh ${id}"/><pic:cNvPicPr preferRelativeResize="0"/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:srcRect b="0" l="0" r="0" t="0"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"/><a:ln/></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}
// Ảnh đặt trong bảng một cột, dòng dưới là chú thích (giống "Hình 2: Usecase tổng quát" của file gốc)
function figureTable(contentPara, cap, placeholder) {
  const capPara = para(`<w:widowControl w:val="0"/><w:spacing w:after="0" w:before="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" ${RIGHT_IND} w:firstLine="0"/><w:jc w:val="center"/>`, run(cap, { i: true }));
  const imgCell = `<w:tc><w:tcPr><w:tcW w:w="9076" w:type="dxa"/>${placeholder ? `<w:tcBorders>${border("dashed", 6, "7F7F7F")}</w:tcBorders>` : ""}<w:shd w:fill="auto" w:val="clear"/><w:tcMar><w:top w:w="${placeholder ? 600 : 0}" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="${placeholder ? 600 : 0}" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar><w:vAlign w:val="center"/></w:tcPr>${contentPara}</w:tc>`;
  return `<w:tbl>${tblPr(9076, null)}${grid([9076])}<w:tr><w:trPr><w:cantSplit w:val="1"/></w:trPr>${imgCell}</w:tr><w:tr><w:trPr><w:cantSplit w:val="1"/></w:trPr>${cell(9076, capPara)}</w:tr></w:tbl>` + spacer();
}
const imgPara = (r) => para(`<w:keepNext w:val="1"/><w:widowControl w:val="0"/><w:spacing w:after="0" w:before="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:firstLine="0"/><w:jc w:val="center"/>`, r);
function pngSize(file) { const b = fs.readFileSync(file); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), data: b }; }

// ---------- Chuyển nội dung ----------
let tabNo = 7, figNo = 1;     // Chương 1 của file gốc đã dùng Bảng 1–7 và Hình 1
function convert(lines, baseDir) {
  const out = [];
  let tbl = [], code = null;
  const flush = () => { if (tbl.length) { out.push(table(tbl), spacer()); tbl = []; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (code) {
      if (line.trim() === "```") { out.push(codeBlock(code), spacer()); code = null; } else code.push(raw);
      continue;
    }
    if (line.startsWith("|")) { tbl.push(line); continue; }
    flush();
    if (line.trim() === "```") { code = []; continue; }
    if (!line.trim()) continue;
    let m;
    if ((m = line.match(/^# (.*)/))) {
      const numbered = !/TÀI LIỆU THAM KHẢO/.test(m[1]);
      if (numbered) chapterNum = NUM_CH.next++;
      out.push(title(m[1]));
      continue;
    }
    if ((m = line.match(/^## (.*)/))) { out.push(heading1(m[1])); continue; }
    if ((m = line.match(/^### (.*)/))) { out.push(heading2(m[1])); continue; }
    if ((m = line.match(/^!GROUP (.*)/))) { out.push(group(m[1])); continue; }
    if ((m = line.match(/^!DESC (.*)/))) { out.push(desc(m[1])); continue; }
    if ((m = line.match(/^!PLAIN (.*)/))) { out.push(plain(m[1])); continue; }
    if ((m = line.match(/^!TABLE (.*)/))) { out.push(caption(`Bảng ${++tabNo}: ${m[1]}`)); continue; }
    if ((m = line.match(/^!FIGREL (\S+) (\d+) (\d+) \| (.*)/))) {
      out.push(figureTable(imgPara(drawing(m[1], m[2], m[3])), `Hình ${++figNo}: ${m[4]}`));
      continue;
    }
    if ((m = line.match(/^!FIG (.*?)\s*\|\s*(.*)/))) {
      const { w, h, data } = pngSize(path.resolve(baseDir, m[1]));
      const k = Math.min(1, MAX_W / (w * 9525), MAX_H / (h * 9525));
      const rId = `rId${nextRid++}`;
      media.push({ name: `petcare_${rId}.png`, data, rId });
      out.push(figureTable(imgPara(drawing(rId, Math.round(w * 9525 * k), Math.round(h * 9525 * k))), `Hình ${++figNo}: ${m[2]}`));
      continue;
    }
    if ((m = line.match(/^!SHOT (.*)/))) {
      const p = para(`<w:widowControl w:val="0"/><w:spacing w:after="0" w:before="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:firstLine="0"/><w:jc w:val="center"/>`,
        run(`[Chèn ảnh: ${m[1]}]`, { i: true, color: "7F7F7F" }));
      out.push(figureTable(p, `Hình ${++figNo}: ${m[1].replace(/\s*\(.*\)\s*$/, "")}`, true));
      continue;
    }
    if ((m = line.match(/^- (.*)/))) { out.push(bullet(m[1])); continue; }
    out.push(body(line));
  }
  flush();
  return out.join("");
}

// ---------- Mục lục, danh mục hình, danh mục bảng ----------
// Mục lục lấy các đoạn kiểu Title (chương), Heading 1–3; danh mục hình/bảng lấy các đoạn chú thích được gắn kiểu
// ChuThichHinh / ChuThichBang. Mở file bằng Word/WPS rồi cập nhật trường (F9) để điền số trang.
const tocField = (instr, hint) =>
  `<w:p><w:pPr><w:pStyle w:val="TOC1"/></w:pPr><w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r>` +
  `<w:r><w:instrText xml:space="preserve"> ${esc(instr)} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>` +
  `${run(hint, { i: true })}<w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>`;
const TOC_HINT = "Nhấn chuột phải vào đây, chọn Cập nhật trường (Update Field) để hiện nội dung.";
const textOf = (p) => [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
function setStyle(p, id) {
  if (/<w:pStyle w:val="[^"]*"\/>/.test(p)) return p.replace(/<w:pStyle w:val="[^"]*"\/>/, `<w:pStyle w:val="${id}"/>`);
  if (p.includes("<w:pPr>")) return p.replace("<w:pPr>", `<w:pPr><w:pStyle w:val="${id}"/>`);
  return p.replace(/^<w:p\b[^>]*>/, (m) => `${m}<w:pPr><w:pStyle w:val="${id}"/></w:pPr>`);
}
const pageBreakBefore = (p) => p.replace(/(<w:pStyle w:val="[^"]*"\/>)/, '$1<w:pageBreakBefore w:val="1"/>');
const dropPageBreak = (p) => p.replace(/<w:r\b[^>]*><w:br w:type="page"\/><\/w:r>/g, "");
function addTables(doc) {
  return doc.replace(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g, (p) => {
    const t = textOf(p).trim();
    const style = (p.match(/<w:pStyle w:val="([^"]+)"\/>/) || [])[1];
    if (style === "Title") {
      if (t === "MỤC LỤC") return setStyle(dropPageBreak(p), "TieuDeKhac") +
        tocField('TOC \\o "1-4" \\h \\z', TOC_HINT);
      if (t === "DANH MỤC HÌNH ẢNH") return pageBreakBefore(dropPageBreak(p)) + tocField('TOC \\h \\z \\t "ChuThichHinh,1"', TOC_HINT);
      if (t === "DANH MỤC BẢNG") return pageBreakBefore(dropPageBreak(p)) + tocField('TOC \\h \\z \\t "ChuThichBang,1"', TOC_HINT);
      if (t === "PHẦN MỞ ĐẦU") return pageBreakBefore(p);
      if (!t || /^(NHẬN XÉT|\(CỦA|LỜI CẢM ƠN)/.test(t)) return setStyle(p, "TieuDeKhac");
      if (p.includes("<w:numPr>")) return setStyle(p, "Heading1");   // mục 1–6 của Phần mở đầu
      return p;
    }
    if (t.length < 250 && /^Hình\s*\d+\s*:/.test(t)) return setStyle(p, "ChuThichHinh");
    if (t.length < 250 && /^Bảng\s*\d+\s*:/.test(t)) return setStyle(p, "ChuThichBang");
    return p;
  });
}
function addTocStyles(styles) {
  const tocStyle = (lvl, left) =>
    `<w:style w:type="paragraph" w:styleId="TOC${lvl}"><w:name w:val="toc ${lvl}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="39"/>` +
    `<w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9060"/></w:tabs><w:spacing w:before="0" w:after="80" w:line="276" w:lineRule="auto"/><w:ind w:left="${left}" w:right="0" w:firstLine="0"/></w:pPr>` +
    `<w:rPr>${TNR}<w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>`;
  const add = [
    `<w:style w:type="paragraph" w:styleId="TieuDeKhac"><w:name w:val="Tieu de khac"/><w:basedOn w:val="Title"/><w:next w:val="Normal"/><w:pPr><w:outlineLvl w:val="9"/></w:pPr></w:style>`,
    `<w:style w:type="paragraph" w:styleId="ChuThichHinh"><w:name w:val="ChuThichHinh"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/></w:style>`,
    `<w:style w:type="paragraph" w:styleId="ChuThichBang"><w:name w:val="ChuThichBang"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/></w:style>`,
    tocStyle(1, 0), tocStyle(2, 283), tocStyle(3, 567), tocStyle(4, 850),
  ].filter((s) => !styles.includes(`w:styleId="${s.match(/w:styleId="([^"]+)"/)[1]}"`)).join("");
  styles = styles.replace(/<w:style w:type="paragraph" w:styleId="TableofFigures">[\s\S]*?<\/w:style>/,
    `<w:style w:type="paragraph" w:styleId="TableofFigures"><w:name w:val="table of figures"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>` +
    `<w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9060"/></w:tabs><w:spacing w:before="0" w:after="80" w:line="276" w:lineRule="auto"/></w:pPr>` +
    `<w:rPr>${TNR}<w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>`);
  // Cấp đề mục cho mục lục: tiêu đề chương (Title) cấp 1, Heading 1/2/3 cấp 2/3/4
  [["Title", 0], ["Heading1", 1], ["Heading2", 2], ["Heading3", 3]].forEach(([id, lvl]) => {
    styles = styles.replace(new RegExp(`(<w:style [^>]*w:styleId="${id}"[^>]*>[\\s\\S]*?)</w:pPr>`),
      (m, head) => `${head.replace(/<w:outlineLvl[^>]*\/>/, "")}<w:outlineLvl w:val="${lvl}"/></w:pPr>`);
  });
  return styles.replace("</w:styles>", add + "</w:styles>");
}

// ---------- Ghép vào file gốc ----------
(async () => {
  const zip = await JSZip.loadAsync(fs.readFileSync(SRC));
  let doc = await zip.file("word/document.xml").async("string");
  const files = fs.readdirSync(DIR).filter((f) => /^noidung-.*\.md$/.test(f)).sort((a, b) => (a.includes("chuong-2") ? -1 : b.includes("chuong-2") ? 1 : 0));
  const newXml = files.map((f) => convert(fs.readFileSync(path.join(DIR, f), "utf8").split(/\r?\n/), DIR)).join("");

  // Tìm đoạn tiêu đề "CHƯƠNG 2" và phần sectPr cuối thân văn bản
  const ch2 = doc.search(/<w:p\b(?:(?!<\/w:p>)[\s\S])*?CHƯƠNG 2:(?:(?!<\/w:p>)[\s\S])*?<\/w:p>/);
  if (ch2 < 0) throw new Error("Không tìm thấy đoạn CHƯƠNG 2");
  const bodyEnd = doc.lastIndexOf("<w:sectPr");
  doc = doc.slice(0, ch2) + newXml + doc.slice(bodyEnd);
  doc = addTables(doc);
  zip.file("word/document.xml", doc);
  let styles = await zip.file("word/styles.xml").async("string");
  zip.file("word/styles.xml", addTocStyles(styles));

  // Đánh số tiêu đề cho từng chương mới: dùng lại kiểu đánh số nhiều cấp của Chương 1 (abstractNum 36), bắt đầu lại từ 1
  let numbering = await zip.file("word/numbering.xml").async("string");
  const nums = [];
  for (let id = 201; id < NUM_CH.next; id++) {
    nums.push(`<w:num w:numId="${id}"><w:abstractNumId w:val="36"/>` +
      [0, 1, 2].map((l) => `<w:lvlOverride w:ilvl="${l}"><w:startOverride w:val="1"/></w:lvlOverride>`).join("") + `</w:num>`);
  }
  numbering = numbering.replace("</w:numbering>", nums.join("") + "</w:numbering>");
  zip.file("word/numbering.xml", numbering);

  // Ảnh mới
  let rels = await zip.file("word/_rels/document.xml.rels").async("string");
  const relXml = media.map((m) => `<Relationship Id="${m.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join("");
  rels = rels.replace("</Relationships>", relXml + "</Relationships>");
  zip.file("word/_rels/document.xml.rels", rels);
  media.forEach((m) => zip.file(`word/media/${m.name}`, m.data));

  const buf = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  fs.writeFileSync(OUT, buf);
  console.log(`Đã ghi ${OUT}: ${tabNo - 7} bảng mới (đến Bảng ${tabNo}), ${figNo - 1} hình (đến Hình ${figNo}), ${media.length} ảnh nhúng mới`);
})();
