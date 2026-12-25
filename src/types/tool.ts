import type { ComponentType, LazyExoticComponent } from 'react';

export type ToolId =
  | 'json-formatter-diff'
  | 'regex-tester'
  | 'base64-url-codec'
  | 'timestamp-converter'
  | 'jwt-decoder'
  | 'case-converter'
  | 'text-diff-counter'
  | 'uuid-generator';

export type ToolCategory =
  | 'JSON & Data'
  | 'Patterns'
  | 'Encoding & Time'
  | 'Text & Utilities';

export type ThemeMode = 'light' | 'dark';

export interface ToolProps {
  onAnnounce: (message: string) => void;
  isPinned: boolean;
  onTogglePin: () => void;
}

export interface ToolDefinition {
  id: ToolId;
  name: string;
  shortName: string;
  category: ToolCategory;
  description: string;
  keywords: readonly string[];
  badge: string;
  component: LazyExoticComponent<ComponentType<ToolProps>>;
}
