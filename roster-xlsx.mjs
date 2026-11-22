const rosterEncoder = new TextEncoder();

function rosterZip(entries) {
  const parts = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;
  for (const [filename, content] of entries) {
    const name = rosterEncoder.encode(filename);
    const bytes = typeof content === 'string' ? rosterEncoder.encode(content) : content;
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    const local = new Uint8Array(30 + name.length);
    const central = new Uint8Array(46 + name.length);
    const l = new DataView(local.buffer);
    const c = new DataView(central.buffer);
    l.setUint32(0, 0x04034b50, true);
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    for (const [view, at] of [[l, 4], [c, 6]]) {
      view.setUint16(at, 20, true);
      view.setUint16(at + 2, 0x800, true);
      view.setUint16(at + 8, 33, true);
      view.setUint32(at + 10, ~crc, true);
      view.setUint32(at + 14, bytes.length, true);
      view.setUint32(at + 18, bytes.length, true);
      view.setUint16(at + 22, name.length, true);
    }
    c.setUint32(42, offset, true);
    local.set(name, 30);
    central.set(name, 46);
    parts.push(local, bytes);
    directory.push(central);
    offset += local.length + bytes.length;
    directorySize += central.length;
  }
  const end = new Uint8Array(22);
  const view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(8, entries.length, true);
  view.setUint16(10, entries.length, true);
  view.setUint32(12, directorySize, true);
  view.setUint32(16, offset, true);
  const result = new Uint8Array(offset + directorySize + end.length);
  let position = 0;
  for (const part of [...parts, ...directory, end]) {
    result.set(part, position);
    position += part.length;
  }
  return result;
}

const rosterXml = value => String(value ?? '')
  .replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
  .replace(/_x[0-9a-f]{4}_/gi, match => '_x005F_' + match.slice(1))
  .replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'}[char]));
const rosterNs = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rosterRel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const rosterPkg = 'http://schemas.openxmlformats.org/package/2006/relationships';

function rosterColumn(index) {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + (n - 1) % 26) + name;
  return name;
}

function rosterWorkbook(sheets) {
  const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const overrides = sheets.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i+1) + '.xml" ContentType="' + contentType + '.worksheet+xml"/>').join('');
  const entries = [
    ['[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="' + contentType + '.sheet.main+xml"/>' + overrides + '</Types>'],
    ['_rels/.rels', '<Relationships xmlns="' + rosterPkg + '"><Relationship Id="rId1" Type="' + rosterRel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<workbook xmlns="' + rosterNs + '" xmlns:r="' + rosterRel + '"><sheets>' +
      sheets.map((sheet, i) => '<sheet name="' + rosterXml(sheet.name) + '" sheetId="' + (i+1) + '" r:id="rId' + (i+1) + '"/>').join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<Relationships xmlns="' + rosterPkg + '">' + sheets.map((_, i) =>
      '<Relationship Id="rId' + (i+1) + '" Type="' + rosterRel + '/worksheet" Target="worksheets/sheet' + (i+1) + '.xml"/>').join('') + '</Relationships>'],
  ];
  for (const [i, sheet] of sheets.entries()) {
    const widths = sheet.widths ?? sheet.rows[sheet.header ?? 0].map(() => 26);
    const columns = widths.map((width, j) => '<col min="' + (j+1) + '" max="' + (j+1) + '" width="' + width + '" customWidth="1"/>').join('');
    const rows = sheet.rows.map((row, j) => '<row r="' + (j+1) + '">' + row.map((value, k) => {
      const address = rosterColumn(k) + (j+1);
      if (typeof value === 'number' && Number.isFinite(value)) return '<c r="' + address + '"><v>' + value + '</v></c>';
      return '<c r="' + address + '" t="inlineStr"><is><t xml:space="preserve">' + rosterXml(value) + '</t></is></c>';
    }).join('') + '</row>').join('');
    entries.push(['xl/worksheets/sheet' + (i+1) + '.xml', '<worksheet xmlns="' + rosterNs + '"><sheetViews><sheetView workbookViewId="0" rightToLeft="' + Number(!!sheet.rtl) + '"><pane ySplit="' + ((sheet.header ?? 0)+1) + '" topLeftCell="A' + ((sheet.header ?? 0)+2) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + columns + '</cols><sheetData>' + rows + '</sheetData></worksheet>']);
  }
  return rosterZip(entries);
}

