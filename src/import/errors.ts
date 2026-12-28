export type ImportProblem =
  | "none"
  | "zip"
  | "type"
  | "old"
  | "group"
  | "dates"
  | "html"
  | "broken"
  | "backup"
  | "storage";

export class ImportError extends Error {
  constructor(readonly problem: ImportProblem) {
    super(problem);
    this.name = "ImportError";
  }
}
