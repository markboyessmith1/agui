export interface DocumentData {
  content: string;           // Markdown or plain text content
  format?: 'markdown' | 'plain';  // Document format
  structure?: {              // Optional structured outline
    sections?: string[];
    headings?: string[];
  };
}
