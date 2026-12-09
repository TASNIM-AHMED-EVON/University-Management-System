const XLSX = require("xlsx");

/** Collapses runs of whitespace so "CSE   2201" and "CSE 2201" compare equal. */
function squeeze(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

/**
 * Pulls { courseCode, termYear, termNumber, termCode, session, section } out of a
 * line such as:
 *   "Attendance Sheet: CSE 2201 Algorithm Analysis and Design | 2nd Year 1st Term | Session 2022 | Section A"
 * Returns null if the line doesn't look like an attendance-sheet header at all.
 */
function parseHeaderLine(line) {
  const m = /^attendance sheet\s*:\s*(.+)$/i.exec(squeeze(line));
  if (!m) return null;

  const segments = m[1].split("|").map((s) => s.trim());
  const [coursePart, termPart, sessionPart, sectionPart] = segments;

  const codeMatch = /([A-Za-z]{2,6}\s?-?\s?\d{3,4})/.exec(coursePart || "");
  const courseCode = codeMatch ? codeMatch[1].replace(/\s+/g, " ").trim() : null;
  const courseTitle = codeMatch ? coursePart.slice(codeMatch.index + codeMatch[0].length).trim() : (coursePart || "").trim();

  const termMatch = termPart ? /(\d+)\w*\s*year\D*?(\d+)\w*\s*term/i.exec(termPart) : null;
  const termYear = termMatch ? Number(termMatch[1]) : null;
  const termNumber = termMatch ? Number(termMatch[2]) : null;
  const termCode = termYear && termNumber ? `${termYear}-${termNumber}` : null;

  const sessionMatch = sessionPart ? /session\s*:?\s*([\w./-]+)/i.exec(sessionPart) : null;
  const session = sessionMatch ? sessionMatch[1].trim() : null;

  const sectionMatch = sectionPart ? /section\s*:?\s*([A-Za-z0-9]+)/i.exec(sectionPart) : null;
  const section = sectionMatch ? sectionMatch[1].trim() : null;

  return { courseCode, courseTitle, termYear, termNumber, termCode, session, section };
}

/** True if `value` is (or cleanly parses as) a calendar date — never a bare small integer like a class number. */
function toIsoDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  if (typeof value === "string") {
    const s = value.trim();
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
    if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
    const parsed = Date.parse(s);
    // Reject strings that are really just plain numbers ("1", "22") which
    // Date.parse would otherwise happily turn into a year.
    if (!Number.isNaN(parsed) && !/^\d+(\.\d+)?$/.test(s)) {
      const d = new Date(parsed);
      return toIsoDate(d);
    }
  }
  return null;
}

function markToStatus(raw) {
  const s = squeeze(raw).toUpperCase();
  if (s === "P" || s === "PRESENT") return "present";
  if (s === "A" || s === "ABSENT") return "absent";
  if (s === "D" || s === "DROP" || s === "DROPPED") return "dropped";
  return null;
}

/**
 * Parses one worksheet (as a 2D array of raw cell values) into a structured
 * attendance import. Returns null if the sheet isn't an attendance sheet at all
 * (no "Attendance Sheet: ..." line found anywhere in it).
 */
function parseSheet(rows, sheetName) {
  const warnings = [];
  let header = null;
  for (const row of rows) {
    for (const cell of row) {
      if (typeof cell === "string" && /^attendance sheet\s*:/i.test(cell.trim())) {
        header = parseHeaderLine(cell);
        break;
      }
    }
    if (header) break;
  }
  if (!header) return null; // not an attendance sheet (e.g. a "notes" tab) — silently skip

  if (!header.courseCode) warnings.push(`Sheet "${sheetName}": could not find a course code in the header line.`);
  if (!header.termCode) warnings.push(`Sheet "${sheetName}": could not read the term ("... Year ... Term") from the header line.`);
  if (!header.session) warnings.push(`Sheet "${sheetName}": could not find "Session ..." in the header line.`);

  // Find the column-header row: the one that has both a "Roll" and a "Name" cell.
  let headerRowIdx = -1;
  let rollCol = -1;
  let nameCol = -1;
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r] || [];
    const roll = row.findIndex((c) => squeeze(c).toLowerCase() === "roll");
    const name = row.findIndex((c) => squeeze(c).toLowerCase() === "name");
    if (roll >= 0 && name >= 0) {
      headerRowIdx = r;
      rollCol = roll;
      nameCol = name;
      break;
    }
  }
  if (headerRowIdx === -1) {
    warnings.push(`Sheet "${sheetName}": could not find the "Roll"/"Name" column header row — skipped.`);
    return { header, dateColumns: [], students: [], warnings };
  }

  // Class columns run from right after "Name" up to (but not including) the
  // first column whose header is NOT a real calendar date — that's how we
  // both find the end of the class columns (Present/Absent/Present % aren't
  // dates) and reject legacy "Class No." sheets (1, 2, 3 aren't dates either).
  const headerRow = rows[headerRowIdx] || [];
  const dateColumns = [];
  let skippedNonDateCols = 0;
  for (let c = nameCol + 1; c < headerRow.length; c += 1) {
    const iso = toIsoDate(headerRow[c]);
    if (iso) {
      dateColumns.push({ col: c, date: iso });
    } else if (headerRow[c] !== undefined && headerRow[c] !== null && String(headerRow[c]).trim() !== "") {
      skippedNonDateCols += 1;
      // Once we hit the first non-date header (Present/Absent/... or a legacy
      // class number), the class columns are over.
      break;
    }
  }

  if (dateColumns.length === 0) {
    warnings.push(
      `Sheet "${sheetName}": no class columns had a real date as their header (found class numbers or labels instead of dates) — nothing imported from this sheet.`
    );
  }

  const students = [];
  for (let r = headerRowIdx + 1; r < rows.length; r += 1) {
    const row = rows[r] || [];
    const roll = squeeze(row[rollCol]);
    if (!roll) continue; // blank row — stop collecting once rolls run out isn't safe (gaps happen), so just skip
    if (/^(sl|roll|total|average|present|absent)s?\b/i.test(roll)) continue; // a stray footer/summary row, not a student
    const name = squeeze(row[nameCol]);
    const marks = {};
    for (const { col, date } of dateColumns) {
      const status = markToStatus(row[col]);
      if (status) marks[date] = status;
    }
    students.push({ roll, name, marks });
  }

  return { header, dateColumns: dateColumns.map((d) => d.date), students, warnings };
}

/** Parses an uploaded .xlsx buffer into one structured result per attendance-sheet worksheet. */
function parseWorkbook(buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheets = [];
  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
    const parsed = parseSheet(rows, sheetName);
    if (parsed) sheets.push({ sheetName, ...parsed });
  }
  return sheets;
}

module.exports = { parseWorkbook, parseSheet, parseHeaderLine, toIsoDate, markToStatus, squeeze };
