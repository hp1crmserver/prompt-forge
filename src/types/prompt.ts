export type EngineId =
  | 'openai'
  | 'claude'
  | 'gemini'
  | 'deepseek'
  | 'llama'
  | 'perplexity'
  | 'grok'
  | 'midjourney'
  | 'flux'
  | 'generic';

export type VariableType = 'text' | 'number' | 'list' | 'boolean';

export type VariableScope = 'generic' | 'engine';

export interface Variable {
  id: string;
  name: string;
  type: VariableType;
  value: string;
  defaultValue: string;
  required: boolean;
  description: string;
  scope: VariableScope;
  options?: string[];
}

export type DiagnosticIssueId =
  | 'missing_role'
  | 'missing_context'
  | 'missing_format'
  | 'missing_constraints'
  | 'missing_examples'
  | 'ambiguity'
  | 'verbosity';

export interface DiagnosticIssue {
  id: DiagnosticIssueId;
  title: string;
  detail: string;
  severity: 'high' | 'medium' | 'low';
  fixLabel: string;
  fixSnippet: string;
}

export interface DiagnosticCriterion {
  id: string;
  label: string;
  score: number;
  maxScore: number;
  status: 'ok' | 'warn' | 'fail';
  tip: string;
}

export interface DiagnosticResult {
  totalScore: number;
  criteria: DiagnosticCriterion[];
  issues: DiagnosticIssue[];
  charCount: number;
  wordCount: number;
  estimatedTokens: number;
  detectedVarNames: string[];
}

export type OptimizationMode = 'heuristic' | 'ai';

export type TranslationMode = 'local' | 'ai' | 'libretranslate';

export interface PromptState {
  original: string;
  optimized: string;
  translated: string;
  engine: EngineId;
  variables: Variable[];
  score: number;
  timestamp: number;
}

export interface PromptTemplate {
  id: string;
  category: 'Marketing' | 'Código' | 'Copy' | 'Imagen' | 'Análisis';
  title: string;
  summary: string;
  engine: EngineId;
  original: string;
  variables: Variable[];
}

export interface PromptSnapshot {
  id: string;
  title: string;
  state: PromptState;
}

export type PromptTypeId =
  | 'none'
  | 'marketing'
  | 'code'
  | 'copy'
  | 'image'
  | 'analysis'
  | 'education'
  | 'legal'
  | 'support';

export interface PromptTypePreset {
  id: PromptTypeId;
  label: string;
  description: string;
  starterPrompt: string;
  variables: Variable[];
}

