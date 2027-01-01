declare module "pdf-parse/lib/pdf-parse.js" {
  export interface PdfTextItem {
    str: string;
    transform: number[];
  }
  export interface PdfPageData {
    getTextContent(options?: {
      normalizeWhitespace?: boolean;
      disableCombineTextItems?: boolean;
    }): Promise<{ items: PdfTextItem[] }>;
  }
  export default function pdfParse(
    dataBuffer: Buffer,
    options?: {
      pagerender?: (pageData: PdfPageData) => Promise<string>;
      max?: number;
    }
  ): Promise<{ text: string; numpages: number }>;
}
