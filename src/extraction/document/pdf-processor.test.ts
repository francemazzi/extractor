/**
 * Tests for PDF processor
 */

import { describe, it, expect } from 'vitest';
import { isPdfFile, isPdfBuffer } from './pdf-processor';

describe('isPdfFile', () => {
  it('should return true for .pdf files', () => {
    expect(isPdfFile('document.pdf')).toBe(true);
    expect(isPdfFile('/path/to/document.pdf')).toBe(true);
    expect(isPdfFile('Document.PDF')).toBe(true);
  });

  it('should return false for non-pdf files', () => {
    expect(isPdfFile('image.png')).toBe(false);
    expect(isPdfFile('document.docx')).toBe(false);
    expect(isPdfFile('file.txt')).toBe(false);
  });
});

describe('isPdfBuffer', () => {
  it('should return true for valid PDF buffer', () => {
    const pdfBuffer = Buffer.from('%PDF-1.4\n...');
    expect(isPdfBuffer(pdfBuffer)).toBe(true);
  });

  it('should return false for non-PDF buffer', () => {
    const imageBuffer = Buffer.from('\x89PNG\r\n\x1a\n');
    expect(isPdfBuffer(imageBuffer)).toBe(false);
  });

  it('should return false for empty buffer', () => {
    const emptyBuffer = Buffer.from('');
    expect(isPdfBuffer(emptyBuffer)).toBe(false);
  });

  it('should return false for text buffer', () => {
    const textBuffer = Buffer.from('Hello World');
    expect(isPdfBuffer(textBuffer)).toBe(false);
  });
});
