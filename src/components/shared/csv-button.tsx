"use client";

import { DownloadSimpleIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

type Row = Record<string, string | number | null | undefined>;

function toCsv(rows: Row[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const cell = (v: Row[string]) => {
    const s = v == null ? "" : String(v);
    // Quote every cell; double any quotes; stop spreadsheet formulas from running.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return [
    headers.map(cell).join(","),
    ...rows.map((r) => headers.map((h) => cell(r[h])).join(",")),
  ].join("\r\n");
}

/** Downloads the given rows as a .csv file that opens in Excel or Google Sheets. */
export function CsvButton({
  rows,
  filename,
  label = "Export to Excel (CSV)",
}: {
  rows: Row[];
  filename: string;
  label?: string;
}) {
  const download = () => {
    // The BOM makes Excel read ₱ and accented names correctly.
    const blob = new Blob(["﻿" + toCsv(rows)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={download}
      disabled={!rows.length}
    >
      <DownloadSimpleIcon /> {label}
    </Button>
  );
}
