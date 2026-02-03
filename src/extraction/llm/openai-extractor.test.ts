/**
 * Tests for OpenAI extractor utilities
 */

import { describe, it, expect } from 'vitest';
import { parseJsonResponse } from './openai-extractor';
import { ExtractionError } from '../types';

describe('parseJsonResponse', () => {
  it('should parse plain JSON', () => {
    const json = '{"name": "John", "age": 30}';
    const result = parseJsonResponse(json);

    expect(result).toEqual({ name: 'John', age: 30 });
  });

  it('should parse JSON with markdown code block', () => {
    const json = '```json\n{"name": "John"}\n```';
    const result = parseJsonResponse(json);

    expect(result).toEqual({ name: 'John' });
  });

  it('should parse JSON with generic code block', () => {
    const json = '```\n{"name": "John"}\n```';
    const result = parseJsonResponse(json);

    expect(result).toEqual({ name: 'John' });
  });

  it('should handle whitespace', () => {
    const json = '  \n  {"name": "John"}  \n  ';
    const result = parseJsonResponse(json);

    expect(result).toEqual({ name: 'John' });
  });

  it('should throw ExtractionError for invalid JSON', () => {
    const invalidJson = 'not valid json';

    expect(() => parseJsonResponse(invalidJson)).toThrow(ExtractionError);
  });

  it('should parse nested objects', () => {
    const json = JSON.stringify({
      name: 'John',
      address: {
        city: 'Rome',
        country: 'Italy',
      },
      items: [{ id: 1 }, { id: 2 }],
    });

    const result = parseJsonResponse(json);

    expect(result).toEqual({
      name: 'John',
      address: { city: 'Rome', country: 'Italy' },
      items: [{ id: 1 }, { id: 2 }],
    });
  });

  it('should handle null values', () => {
    const json = '{"name": null, "email": "test@example.com"}';
    const result = parseJsonResponse(json);

    expect(result).toEqual({ name: null, email: 'test@example.com' });
  });

  it('should handle empty arrays', () => {
    const json = '{"items": []}';
    const result = parseJsonResponse(json);

    expect(result).toEqual({ items: [] });
  });
});
