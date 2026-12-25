import { lazy } from 'react';
import type { ToolDefinition, ToolId } from '../types/tool';

export const TOOL_REGISTRY: readonly ToolDefinition[] = [
  {
    id: 'json-formatter-diff',
    name: 'JSON Formatter & Diff',
    shortName: 'JSON Format & Diff',
    category: 'JSON & Data',
    description:
      'Format (2/4 spaces), minify, validate with line & column error diagnostics, and compare JSON side-by-side or inline.',
    keywords: ['json', 'format', 'pretty', 'minify', 'validate', 'diff', 'compare', 'lint'],
    badge: '{}',
    component: lazy(() => import('../tools/JsonTool')),
  },
  {
    id: 'regex-tester',
    name: 'Regex Tester',
    shortName: 'Regex Tester',
    category: 'Patterns',
    description:
      'Test regular expressions with real-time match highlighting, capture groups, flags (g, i, m, s), presets, and ReDoS-safe guards.',
    keywords: ['regex', 'regexp', 'pattern', 'match', 'groups', 'flags', 'redos'],
    badge: '.*',
    component: lazy(() => import('../tools/RegexTool')),
  },
  {
    id: 'base64-url-codec',
    name: 'Base64 & URL Codec',
    shortName: 'Base64 & URL',
    category: 'Encoding & Time',
    description:
      'UTF-8 safe Base64 (standard & URL-safe) and percent-encoded URL encoding & decoding.',
    keywords: ['base64', 'url', 'encode', 'decode', 'utf8', 'percent', 'codec'],
    badge: '64',
    component: lazy(() => import('../tools/CodecTool')),
  },
  {
    id: 'timestamp-converter',
    name: 'Timestamp Converter',
    shortName: 'Timestamps',
    category: 'Encoding & Time',
    description:
      'Convert Unix timestamps (seconds or milliseconds) to and from ISO 8601 UTC and local date/time.',
    keywords: ['unix', 'epoch', 'timestamp', 'date', 'iso', 'utc', 'time', 'ms'],
    badge: '⏱',
    component: lazy(() => import('../tools/TimestampTool')),
  },
  {
    id: 'jwt-decoder',
    name: 'JWT Decoder',
    shortName: 'JWT Decoder',
    category: 'Encoding & Time',
    description:
      'Inspect JWT headers, payloads, and claim timestamps 100% locally in your browser (signatures are not verified).',
    keywords: ['jwt', 'token', 'auth', 'bearer', 'claims', 'header', 'payload'],
    badge: 'JWT',
    component: lazy(() => import('../tools/JwtTool')),
  },
  {
    id: 'case-converter',
    name: 'Case & Naming Converter',
    shortName: 'Case Converter',
    category: 'Text & Utilities',
    description:
      'Convert identifiers and phrases across camelCase, snake_case, PascalCase, kebab-case, CONSTANT_CASE, and Title Case.',
    keywords: ['case', 'camel', 'snake', 'pascal', 'kebab', 'naming', 'identifier'],
    badge: 'Aa',
    component: lazy(() => import('../tools/CaseConverterTool')),
  },
  {
    id: 'text-diff-counter',
    name: 'Text Diff & Counter',
    shortName: 'Diff & Counter',
    category: 'Text & Utilities',
    description:
      'Compare two text blocks line-by-line and measure real-time word, character, line, and UTF-8 byte counts.',
    keywords: ['diff', 'compare', 'text', 'word', 'char', 'byte', 'count', 'lines'],
    badge: '±',
    component: lazy(() => import('../tools/TextDiffCounterTool')),
  },
  {
    id: 'uuid-generator',
    name: 'UUID v4 Generator',
    shortName: 'UUID Generator',
    category: 'Text & Utilities',
    description:
      'Generate cryptographically random RFC 4122 version 4 UUIDs individually or in batches.',
    keywords: ['uuid', 'guid', 'id', 'random', 'v4', 'crypto'],
    badge: 'ID',
    component: lazy(() => import('../tools/UuidGeneratorTool')),
  },
];

export function getToolById(id: ToolId): ToolDefinition {
  return TOOL_REGISTRY.find((tool) => tool.id === id) ?? TOOL_REGISTRY[0];
}
