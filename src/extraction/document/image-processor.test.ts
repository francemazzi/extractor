/**
 * Tests for image processor
 */

import { describe, it, expect } from 'vitest';
import { isSupportedImage, getMimeType, toDataUrl } from './image-processor';
import type { ProcessedImage } from '../types';

describe('isSupportedImage', () => {
  it('should return true for supported formats', () => {
    expect(isSupportedImage('photo.png')).toBe(true);
    expect(isSupportedImage('photo.jpg')).toBe(true);
    expect(isSupportedImage('photo.jpeg')).toBe(true);
    expect(isSupportedImage('photo.webp')).toBe(true);
    expect(isSupportedImage('/path/to/PHOTO.PNG')).toBe(true);
  });

  it('should return false for unsupported formats', () => {
    expect(isSupportedImage('document.pdf')).toBe(false);
    expect(isSupportedImage('image.gif')).toBe(false);
    expect(isSupportedImage('image.bmp')).toBe(false);
    expect(isSupportedImage('file.txt')).toBe(false);
  });
});

describe('getMimeType', () => {
  it('should return correct MIME type for supported formats', () => {
    expect(getMimeType('photo.png')).toBe('image/png');
    expect(getMimeType('photo.jpg')).toBe('image/jpeg');
    expect(getMimeType('photo.jpeg')).toBe('image/jpeg');
    expect(getMimeType('photo.webp')).toBe('image/webp');
  });

  it('should return default for unknown formats', () => {
    expect(getMimeType('file.unknown')).toBe('image/png');
  });
});

describe('toDataUrl', () => {
  it('should create valid data URL', () => {
    const image: ProcessedImage = {
      base64: 'SGVsbG8gV29ybGQ=',
      mimeType: 'image/jpeg',
      dimensions: { width: 100, height: 100 },
    };

    const result = toDataUrl(image);

    expect(result).toBe('data:image/jpeg;base64,SGVsbG8gV29ybGQ=');
  });

  it('should handle different MIME types', () => {
    const pngImage: ProcessedImage = {
      base64: 'abc123',
      mimeType: 'image/png',
      dimensions: { width: 50, height: 50 },
    };

    expect(toDataUrl(pngImage)).toBe('data:image/png;base64,abc123');
  });
});
