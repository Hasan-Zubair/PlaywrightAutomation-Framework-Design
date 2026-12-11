import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

// Reads test data from CSV files in src/fixtures.
// Each row becomes an object keyed by the header row, so a CSV maps straight onto a TypeScript interface.
export class CsvReader {
  private readonly fixturesDir = path.join(__dirname, "..", "fixtures");

  // Synchronous on purpose: Playwright creates tests while it loads a spec file,
  // so the data has to be ready before any test runs. An async reader would generate no tests.
  read<T>(fileName: string): T[] {
    const filePath = path.join(this.fixturesDir, fileName);

    if (!fs.existsSync(filePath)) {
      throw new Error(`CSV file not found: ${filePath}`);
    }

    const rows: T[] = parse(fs.readFileSync(filePath, "utf-8"), {
      columns: true, // use the header row as object keys
      skip_empty_lines: true, // a trailing blank line must not become an empty test
      trim: true,
      bom: true, // files saved from Excel start with a byte-order mark
    });

    // Fail loudly: an empty file would otherwise produce zero tests and a green run
    if (rows.length === 0) {
      throw new Error(`CSV file has no data rows: ${filePath}`);
    }

    return rows;
  }
}
