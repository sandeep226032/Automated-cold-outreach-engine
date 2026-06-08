import { createObjectCsvWriter } from 'csv-writer';
import path from 'path';
import fs from 'fs';

const OUTPUT_DIR = path.resolve(
  process.cwd(),
  'output'
);

function ensureOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(
      OUTPUT_DIR,
      { recursive: true }
    );
  }
}

/**
 * Saves records to a CSV file.
 *
 * @param {string} filename
 * @param {string[]} headers
 * @param {object[]} records
 * @returns {Promise<string>}
 */
async function saveCsv(
  filename,
  headers,
  records
) {
  ensureOutputDir();

  const filePath = path.join(
    OUTPUT_DIR,
    filename
  );

  const writer =
    createObjectCsvWriter({
      path: filePath,

      header: headers.map((h) => ({
        id: h,
        title: h.toUpperCase(),
      })),
    });

  await writer.writeRecords(records);

  return filePath;
}

export { saveCsv };