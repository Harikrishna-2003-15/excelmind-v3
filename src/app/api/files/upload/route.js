import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkFileQuota } from "@/lib/plans";

export const runtime = "nodejs";
export const maxDuration = 30; // seconds for parsing large files

// ──────── helpers (same logic as the client, but server-side) ────────

function detectColumnTypes(rows, columns) {
  const isNumeric = (v) => v !== null && v !== undefined && v !== "" && !isNaN(Number(v));
  const isDate = (v) => {
    if (v instanceof Date) return !isNaN(v);
    if (typeof v !== "string") return false;
    if (v.length < 6) return false;
    const d = new Date(v);
    return !isNaN(d) && /\d/.test(v);
  };
  const looksCurrency = (v) =>
    typeof v === "string" && /^[$€£¥]\s?-?[\d,]+(\.\d+)?$/.test(v.trim());

  const types = {};
  for (const col of columns) {
    const sample = rows.slice(0, 200).map((r) => r[col]).filter((v) => v !== null && v !== undefined && v !== "");
    if (sample.length === 0) { types[col] = "empty"; continue; }
    const numCount = sample.filter(isNumeric).length;
    const dateCount = sample.filter(isDate).length;
    const currencyCount = sample.filter(looksCurrency).length;
    if (currencyCount / sample.length > 0.6) types[col] = "currency";
    else if (numCount / sample.length > 0.8) types[col] = "number";
    else if (dateCount / sample.length > 0.7) types[col] = "date";
    else types[col] = "text";
  }
  return types;
}

function profileDataset(rows, columns, types) {
  const profile = {};
  for (const col of columns) {
    const values = rows.map((r) => r[col]);
    const nonNull = values.filter((v) => v !== null && v !== undefined && v !== "");
    const unique = new Set(nonNull.map(String));
    const p = {
      type: types[col],
      total: values.length,
      missing: values.length - nonNull.length,
      unique: unique.size,
      missingPct: values.length ? ((values.length - nonNull.length) / values.length) * 100 : 0,
    };
    if (types[col] === "number" || types[col] === "currency") {
      const nums = nonNull
        .map((v) => (typeof v === "string" ? Number(v.replace(/[^0-9.-]/g, "")) : Number(v)))
        .filter((n) => !isNaN(n));
      if (nums.length) {
        const sorted = [...nums].sort((a, b) => a - b);
        p.min = sorted[0]; p.max = sorted[sorted.length - 1];
        p.mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        p.median = sorted[Math.floor(sorted.length / 2)];
        p.sum = nums.reduce((a, b) => a + b, 0);
      }
    }
    profile[col] = p;
  }
  return profile;
}

function detectDomain(columns) {
  const lower = columns.map((c) => c.toLowerCase());
  const has = (...keys) => keys.some((k) => lower.some((c) => c.includes(k)));
  const score = {
    Sales: (has("revenue", "sale", "order", "customer") ? 2 : 0) + (has("product", "price") ? 1 : 0),
    HR: (has("employee", "salary", "department", "hire") ? 2 : 0) + (has("name", "role", "manager") ? 1 : 0),
    Finance: (has("invoice", "payment", "expense", "budget", "balance") ? 2 : 0) + (has("amount", "currency") ? 1 : 0),
    Inventory: (has("stock", "sku", "warehouse", "quantity") ? 2 : 0) + (has("product", "supplier") ? 1 : 0),
    Healthcare: (has("patient", "diagnosis", "hospital", "treatment") ? 3 : 0),
    Operations: (has("task", "project", "status", "deadline") ? 2 : 0),
  };
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : "General";
}

async function parseBuffer(file) {
  const arrayBuffer = await file.arrayBuffer();
  const isCSV = file.name.toLowerCase().endsWith(".csv");
  if (isCSV) {
    const text = new TextDecoder().decode(arrayBuffer);
    const result = Papa.parse(text, { header: true, skipEmptyLines: true, dynamicTyping: true });
    return { rows: result.data, columns: result.meta.fields || [] };
  } else {
    const wb = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: null });
    const columns = rows.length ? Object.keys(rows[0]) : [];
    return { rows, columns };
  }
}

// ──────── route ────────

export async function POST(req) {
  try {
    const user = await requireUser();
    try { await checkFileQuota(user); } catch (qe) {
      return NextResponse.json({ error: qe.message, code: qe.code }, { status: qe.status || 402 });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const validExt = /\.(xlsx|xls|csv)$/i.test(file.name);
    if (!validExt) {
      return NextResponse.json(
        { error: "Only .xlsx, .xls, and .csv are supported" },
        { status: 400 }
      );
    }

    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds 25MB limit" },
        { status: 400 }
      );
    }

    // Parse file (need rows for schema detection)
    const { rows, columns } = await parseBuffer(file);
    if (!rows.length) {
      return NextResponse.json({ error: "File is empty" }, { status: 400 });
    }

    // Upload to Vercel Blob (private path under user's folder)
    const blob = await put(`users/${user.id}/${Date.now()}-${file.name}`, file, {
      access: "public", // Vercel Blob's "public" still requires the unguessable URL
      addRandomSuffix: true,
    });

    // Detect schema + profile
    const types = detectColumnTypes(rows, columns);
    const profile = profileDataset(rows, columns, types);
    const domain = detectDomain(columns);

    // Build a fields[] shape (like templates use) so the same UI works for both
    const fields = columns.map((name) => ({
      id: `f_${name.replace(/[^a-zA-Z0-9_]/g, "_")}`,
      name,
      type: types[name] === "empty" ? "text" : (types[name] || "text"),
      required: false,
    }));

    // Persist file metadata + a single Sheet row holding the parsed data
    const dbFile = await prisma.file.create({
      data: {
        userId: user.id,
        filename: file.name,
        source: "UPLOAD",
        blobUrl: blob.url,
        sizeBytes: file.size,
        rowCount: rows.length,
        columnCount: columns.length,
        detectedDomain: domain,
        schema: types,
        profile,
        sheets: {
          create: {
            name: file.name.replace(/\.(xlsx|xls|csv)$/i, "") || "Sheet 1",
            position: 0,
            fields,
            rows,
            formatRules: [],
          },
        },
      },
      include: { sheets: true },
    });

    // Log usage
    await prisma.usageLog.create({
      data: {
        userId: user.id,
        event: "file_upload",
        meta: { fileId: dbFile.id, sizeBytes: file.size, rowCount: rows.length },
      },
    });

    return NextResponse.json({
      file: dbFile,
      rows,
      columns,
      types,
      profile,
      domain,
    });
  } catch (err) {
    if (err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("[/api/files/upload] error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
