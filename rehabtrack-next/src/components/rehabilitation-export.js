"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const encoder = new TextEncoder();

function downloadBlob(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeName(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "patient";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function escapeHtml(value) {
  return String(value ?? "—").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function reportSections(report) {
  const planById = new Map(report.plans.map((plan) => [plan.id, plan]));
  const exerciseName = (plan) => plan?.exercise?.name || "Exercise";
  return [
    {
      name: "Summary",
      widths: [32, 28],
      rows: [
        ["Patient", report.patient.name],
        ["Patient code", report.patient.patient_code || "—"],
        ["Exported", formatDate(report.exportedAt)],
        ["Assigned plans", report.plans.length],
        ["Recorded activities", report.records.length],
        ["Completed activities", report.completed],
        ["Missed activities", report.missed],
        ["Completion percentage", `${report.rate}%`],
        ["Condition logs", report.conditions.length],
      ],
    },
    {
      name: "Plans",
      widths: [28, 34, 14, 13, 16, 13, 55],
      headers: ["Exercise", "Scheduled days", "Time", "Target reps", "Target duration (min)", "Status", "Instructions"],
      rows: report.plans.map((plan) => [exerciseName(plan), (plan.scheduled_days || []).join(", ") || "—", plan.scheduled_time?.slice(0, 5) || "—", plan.target_repetitions ?? 0, plan.target_duration ?? 0, plan.active ? "Active" : "Inactive", plan.exercise?.instructions || plan.exercise?.description || "—"]),
    },
    {
      name: "Activities",
      widths: [23, 28, 14, 14, 17, 14, 16, 44],
      headers: ["Date and time", "Exercise", "Status", "Repetitions", "Duration (min)", "Difficulty", "Recorded by", "Notes"],
      rows: report.records.map((record) => [formatDate(record.completed_at), exerciseName(planById.get(record.plan_id)), record.status || "—", record.repetitions ?? "—", record.duration ?? "—", record.difficulty || "—", record.recorded_as || "—", record.notes || "—"]),
    },
    {
      name: "Condition Logs",
      widths: [23, 22, 18, 16, 52],
      headers: ["Date and time", "Comfort level", "Pain or discomfort (0–10)", "Recorded by", "Notes"],
      rows: report.conditions.map((log) => [formatDate(log.created_at), log.feeling || "—", log.pain_score ?? "Not recorded", log.recorded_as || "—", log.notes || "—"]),
    },
  ];
}

function htmlTable(headers, rows) {
  const header = headers?.length ? `<thead><tr>${headers.map((cell) => `<th>${escapeHtml(cell)}</th>`).join("")}</tr></thead>` : "";
  const body = rows.length
    ? `<tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody>`
    : `<tbody><tr><td colspan="${headers?.length || 2}" class="empty">No records</td></tr></tbody>`;
  return `<table>${header}${body}</table>`;
}

function reportHtml(report, printable = false) {
  const sections = reportSections(report);
  const tables = sections.map((section) => `<section><h2>${escapeHtml(section.name)}</h2>${htmlTable(section.headers, section.rows)}</section>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Rehabilitation report — ${escapeHtml(report.patient.name)}</title><style>
    @page{size:landscape;margin:16mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#18324b;font-size:10pt;line-height:1.45;margin:28px}header{border-bottom:3px solid #1470b8;padding-bottom:14px;margin-bottom:22px}h1{font-size:22pt;margin:0 0 5px;color:#0b2e4f}header p{margin:2px 0;color:#49627b}h2{font-size:14pt;color:#0b2e4f;margin:20px 0 8px}table{width:100%;border-collapse:collapse;margin:0 0 20px;table-layout:auto}th,td{border:1px solid #cbd9e5;padding:7px 9px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#eaf4fd;color:#0b2e4f;font-weight:700}tbody tr:nth-child(even){background:#f6f9fc}.empty{color:#61758a;font-style:italic}.notice{font-size:8pt;color:#60758b;margin-top:24px}@media print{body{margin:0;font-size:9pt}h2{break-after:avoid}tr{break-inside:avoid}section{break-inside:auto}table{break-inside:auto}}
    </style></head><body><header><h1>Rehabilitation data report</h1><p><strong>Patient:</strong> ${escapeHtml(report.patient.name)}${report.patient.patient_code ? ` &nbsp; <strong>Patient code:</strong> ${escapeHtml(report.patient.patient_code)}` : ""}</p><p><strong>Prepared:</strong> ${escapeHtml(formatDate(report.exportedAt))}</p></header>${tables}<p class="notice">This report contains personal rehabilitation information. Share and store it securely.</p>${printable ? "<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),350));</script>" : ""}</body></html>`;
}

function xmlEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]);
}

function columnName(number) {
  let name = "";
  for (let value = number + 1; value > 0; value = Math.floor((value - 1) / 26)) name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
  return name;
}

function sheetXml(section, report) {
  const rows = [[{ value: `Rehabilitation report — ${report.patient.name}`, style: 1 }], [{ value: `Patient code: ${report.patient.patient_code || "—"}     Exported: ${formatDate(report.exportedAt)}` }], [], ...(section.headers ? [[...section.headers.map((value) => ({ value, style: 2 }))]] : []), ...section.rows.map((row) => row.map((value) => ({ value })))];
  const sheetRows = rows.map((row, rowIndex) => {
    const cells = row.map((cell, colIndex) => {
      const ref = `${columnName(colIndex)}${rowIndex + 1}`;
      const style = cell.style ? ` s="${cell.style}"` : "";
      const value = cell.value ?? "";
      if (typeof value === "number") return `<c r="${ref}"${style}><v>${value}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
    }).join("");
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join("");
  const maxColumns = Math.max(2, section.widths.length, section.headers?.length || 0);
  const cols = Array.from({ length: maxColumns }, (_, index) => `<col min="${index + 1}" max="${index + 1}" width="${section.widths[index] || 18}" customWidth="1"/>`).join("");
  const lastColumn = columnName(maxColumns - 1);
  const lastRow = rows.length;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${section.headers ? 4 : 3}" topLeftCell="A${section.headers ? 5 : 4}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${sheetRows}</sheetData>${section.headers ? `<autoFilter ref="A4:${lastColumn}${lastRow}"/>` : ""}</worksheet>`;
}

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
  }
  return (crc ^ -1) >>> 0;
}

function zipStore(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const [name, content] of files) {
    const filename = encoder.encode(name);
    const data = encoder.encode(content);
    const checksum = crc32(data);
    const local = new Uint8Array(30 + filename.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true); localView.setUint16(4, 20, true); localView.setUint16(6, 0x0800, true);
    localView.setUint32(14, checksum, true); localView.setUint32(18, data.length, true); localView.setUint32(22, data.length, true); localView.setUint16(26, filename.length, true);
    local.set(filename, 30);
    localParts.push(local, data);
    const central = new Uint8Array(46 + filename.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true); centralView.setUint16(4, 20, true); centralView.setUint16(6, 20, true); centralView.setUint16(8, 0x0800, true);
    centralView.setUint32(16, checksum, true); centralView.setUint32(20, data.length, true); centralView.setUint32(24, data.length, true); centralView.setUint16(28, filename.length, true); centralView.setUint32(42, offset, true);
    central.set(filename, 46);
    centralParts.push(central);
    offset += local.length + data.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true); endView.setUint16(8, files.length, true); endView.setUint16(10, files.length, true); endView.setUint32(12, centralSize, true); endView.setUint32(16, offset, true);
  return new Blob([...localParts, ...centralParts, end], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function downloadExcel(report) {
  const sections = reportSections(report);
  const contentTypes = `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sections.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sections.map((section, index) => `<sheet name="${xmlEscape(section.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join("")}</sheets></workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sections.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join("")}<Relationship Id="rId${sections.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const styles = `<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="16"/><color rgb="FF0B2E4F"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1470B8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" fontId="2" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`;
  const files = [["[Content_Types].xml", contentTypes], ["_rels/.rels", rootRels], ["xl/workbook.xml", workbook], ["xl/_rels/workbook.xml.rels", workbookRels], ["xl/styles.xml", styles], ...sections.map((section, index) => [`xl/worksheets/sheet${index + 1}.xml`, sheetXml(section, report)])];
  return zipStore(files);
}

export default function RehabilitationExport({ role, patient, patients = [], plans = [], records = [], conditionLogs = [] }) {
  const [patientId, setPatientId] = useState(patient?.id || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedPatient = patient || patients.find((item) => item.id === patientId);
  const summary = useMemo(() => {
    const selectedPlans = role === "therapist" ? plans.filter((plan) => plan.patient_id === patientId) : plans;
    const selectedRecords = role === "therapist" ? records.filter((record) => record.patient_id === patientId) : records;
    const selectedConditions = role === "therapist" ? conditionLogs.filter((log) => log.patient_id === patientId) : conditionLogs;
    const completed = selectedRecords.filter((record) => record.status === "completed").length;
    return { selectedPlans, selectedRecords, selectedConditions, completed, rate: selectedRecords.length ? Math.round(completed / selectedRecords.length * 100) : 0 };
  }, [conditionLogs, patientId, plans, records, role]);

  async function fetchAll(supabase, table, patientKey, patientKeyValue, select) {
    const rows = [];
    for (let start = 0; ; start += 1000) {
      const { data, error: queryError } = await supabase.from(table).select(select).eq(patientKey, patientKeyValue).range(start, start + 999);
      if (queryError) throw queryError;
      rows.push(...(data || []));
      if (!data || data.length < 1000) return rows;
    }
  }

  async function exportData(format) {
    setError("");
    if (!selectedPatient) {
      setError("Your patient record could not be found, so the export is unavailable.");
      return;
    }
    const printWindow = format === "pdf" ? window.open("", "_blank") : null;
    if (format === "pdf" && !printWindow) {
      setError("Allow pop-ups for this site to prepare the print-ready PDF report.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const [exportPlans, exportRecords, exportConditions] = await Promise.all([
        fetchAll(supabase, "rehabilitation_plans", "patient_id", selectedPatient.id, "*, exercise:exercises(name, description, instructions, image_url, video_url)"),
        fetchAll(supabase, "exercise_records", "patient_id", selectedPatient.id, "*"),
        fetchAll(supabase, "condition_logs", "patient_id", selectedPatient.id, "*"),
      ]);
      const completed = exportRecords.filter((record) => record.status === "completed").length;
      const report = {
        exportedAt: new Date().toISOString(),
        patient: { name: selectedPatient.full_name, patient_code: selectedPatient.patient_code },
        plans: exportPlans,
        records: exportRecords,
        conditions: exportConditions,
        completed,
        missed: exportRecords.filter((record) => record.status === "missed").length,
        rate: exportRecords.length ? Math.round(completed / exportRecords.length * 100) : 0,
      };
      const filename = `rehabtrack-${safeName(selectedPatient.full_name)}-${new Date().toISOString().slice(0, 10)}`;
      if (format === "word") downloadBlob(`${filename}.doc`, reportHtml(report), "application/msword;charset=utf-8");
      if (format === "excel") downloadBlob(`${filename}.xlsx`, downloadExcel(report), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      if (format === "pdf") {
        printWindow.document.open();
        printWindow.document.write(reportHtml(report, true));
        printWindow.document.close();
      }
    } catch (requestError) {
      printWindow?.close();
      setError(requestError?.message || "The export could not be prepared. Check that the latest Supabase migration has been applied.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="card export-card" aria-labelledby="export-heading">
    <div><h3 id="export-heading">Rehabilitation data export</h3><p>Download your plans, exercise records, condition logs, and progress summary in a table-based format.</p></div>
    {role === "therapist" && <label className="form-field export-patient-select">Patient<select value={patientId} onChange={(event) => setPatientId(event.target.value)}><option value="">Choose a patient</option>{patients.map((item) => <option key={item.id} value={item.id}>{item.full_name} · {item.patient_code}</option>)}</select></label>}
    {error && <p role="alert" className="workspace-feedback workspace-feedback--error">{error}</p>}
    <div className="export-summary"><span>{summary.selectedPlans.length} plans</span><span>{summary.selectedRecords.length} activities</span><span>{summary.selectedConditions.length} condition logs</span><span>{summary.rate}% completion</span></div>
    <div className="export-actions" aria-label="Choose an export format">
      <button type="button" className="btn btn--primary btn--sm" onClick={() => exportData("word")} disabled={busy || (role === "therapist" && !patientId)}>{busy ? "Preparing…" : "Word document"}</button>
      <button type="button" className="btn btn--secondary btn--sm" onClick={() => exportData("pdf")} disabled={busy || (role === "therapist" && !patientId)}>{busy ? "Preparing…" : "Print / save PDF"}</button>
      <button type="button" className="btn btn--secondary btn--sm" onClick={() => exportData("excel")} disabled={busy || (role === "therapist" && !patientId)}>{busy ? "Preparing…" : "Excel workbook"}</button>
    </div>
    <p className="export-help">The PDF option opens a print-ready report; choose “Save as PDF” in your browser’s print window.</p>
  </section>;
}
