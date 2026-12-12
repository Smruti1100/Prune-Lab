import { useEffect, useMemo, useState } from 'react';
import { Bug, Check, Code, Copy, FlaskConical } from 'lucide-react';
import { Card, CardSkeleton, EmptyState } from './Card.jsx';
import FlagChecker from './FlagChecker.jsx';

/* ---------- Language labels ---------- */
const LANGUAGE_LABELS = {
  javascript: 'JavaScript',
  js: 'JavaScript',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  python: 'Python',
  py: 'Python',
  c: 'C',
  cpp: 'C++',
  'c++': 'C++',
  java: 'Java',
  php: 'PHP',
  sql: 'SQL',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  html: 'HTML',
  go: 'Go',
  ruby: 'Ruby',
  rust: 'Rust',
  text: 'Plain text',
};

function languageLabel(language) {
  const key = (language || 'text').toLowerCase();
  return LANGUAGE_LABELS[key] ?? language;
}

/* ---------- Lightweight syntax highlighter (no dependencies) ---------- */
const HASH_COMMENT_LANGS = new Set(['python', 'py', 'bash', 'sh', 'shell', 'ruby', 'yaml']);

function commentPattern(language) {
  if (HASH_COMMENT_LANGS.has(language)) return /#[^\n]*/;
  if (language === 'sql') return /--[^\n]*|\/\*[\s\S]*?\*\//;
  return /\/\/[^\n]*|\/\*[\s\S]*?\*\//;
}

const TOKEN_TYPES = ['comment', 'string', 'keyword', 'type', 'literal', 'number', 'function'];

const tokenizerCache = new Map();

// Order matters: when two patterns match at the same position, the earlier one wins.
function getTokenizer(language) {
  if (tokenizerCache.has(language)) return tokenizerCache.get(language);

  const patterns = {
    comment: commentPattern(language),
    string: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/,
    keyword:
      /#\s*(?:include|define|ifdef|ifndef|endif|pragma)\b|\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|import|from|export|default|class|extends|new|this|await|async|try|catch|finally|throw|typeof|in|of|def|elif|lambda|with|as|pass|raise|struct|typedef|static|void|SELECT|FROM|WHERE|INSERT|INTO|UPDATE|DELETE|VALUES|AND|OR|JOIN|ORDER|BY|LIMIT)\b/,
    type: /\b(?:int|char|long|short|unsigned|float|double|size_t|bool|string|String|Number|Boolean)\b/,
    literal: /\b(?:true|false|null|undefined|None|True|False|NULL)\b/,
    number: /\b(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)\b/,
    function: /\b[A-Za-z_$][\w$]*(?=\s*\()/,
  };

  const source = TOKEN_TYPES.map((t) => `(?<${t}>${patterns[t].source})`).join('|');
  const regex = new RegExp(source, 'g');
  tokenizerCache.set(language, regex);
  return regex;
}

function tokenize(code, language) {
  const tokens = [];
  let last = 0;

  for (const m of code.matchAll(getTokenizer(language))) {
    if (m.index > last) tokens.push({ type: 'plain', text: code.slice(last, m.index) });
    const type = TOKEN_TYPES.find((t) => m.groups[t] !== undefined);
    tokens.push({ type, text: m[0] });
    last = m.index + m[0].length;
  }
  if (last < code.length) tokens.push({ type: 'plain', text: code.slice(last) });
  return tokens;
}

// Split tokens into lines so multi-line comments/strings still get line numbers.
function toLines(tokens) {
  const lines = [[]];
  for (const token of tokens) {
    token.text.split('\n').forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ type: token.type, text: part });
    });
  }
  return lines;
}

/* ---------- Formatting helpers ---------- */
// Whitespace-only cleanup: normalise line endings, trim blank edges,
// and remove indentation shared by every line. Code content is unchanged.
function normalizeCode(code) {
  const text = (code ?? '').replace(/\r\n?/g, '\n').replace(/^\n+/, '').replace(/\s+$/, '');
  const lines = text.split('\n');
  const indents = lines
    .filter((l) => l.trim())
    .map((l) => l.match(/^[ \t]*/)[0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return min ? lines.map((l) => l.slice(min)).join('\n') : text;
}

/* ---------- Code editor view ---------- */
function CodeEditor({ code, language }) {
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied' | 'failed'

  const lines = useMemo(() => {
    const lang = (language || 'text').toLowerCase();
    return toLines(tokenize(normalizeCode(code), lang));
  }, [code, language]);

  useEffect(() => {
    if (copyState === 'idle') return undefined;
    const timer = setTimeout(() => setCopyState('idle'), 1800);
    return () => clearTimeout(timer);
  }, [copyState]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  };

  return (
    <div className="editor">
      <div className="editor__bar">
        <div className="editor__meta">
          <Code size={14} />
          <span className="editor__lang">{languageLabel(language)}</span>
          <span className="editor__count">{lines.length} lines</span>
        </div>

        <button
          type="button"
          className={`editor__copy ${
            copyState === 'copied' ? 'editor__copy--done' : ''
          } ${copyState === 'failed' ? 'editor__copy--failed' : ''}`}
          onClick={handleCopy}
          aria-label="Copy code to clipboard"
        >
          {copyState === 'copied' ? (
            <>
              <Check size={14} /> Copied
            </>
          ) : (
            <>
              <Copy size={14} /> {copyState === 'failed' ? 'Copy failed' : 'Copy code'}
            </>
          )}
        </button>
      </div>

      <pre
        className="editor__scroll"
        tabIndex={0}
        aria-label={`Vulnerable code, ${lines.length} lines`}
      >
        <code className="editor__code">
          {lines.map((tokens, i) => (
            <span className="editor__line" key={i}>
              <span className="editor__ln" aria-hidden="true">
                {i + 1}
              </span>
              <span className="editor__text">
                {tokens.length > 0
                  ? tokens.map((t, j) => (
                      <span
                        key={j}
                        className={t.type === 'plain' ? undefined : `tok-${t.type}`}
                      >
                        {t.text}
                      </span>
                    ))
                  : ' '}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/* ---------- Card ---------- */
export default function VulnerableLab({ lab, labId, loading, onError }) {
  return (
    <Card icon={Bug} title="Vulnerable Lab">
      {loading ? (
        <CardSkeleton lines={8} />
      ) : !lab ? (
        <EmptyState
          icon={FlaskConical}
          text="Your vulnerable code sample will appear here."
        />
      ) : (
        <>
          <CodeEditor code={lab.code} language={lab.language} />
          <FlagChecker labId={labId} onError={onError} />
        </>
      )}
    </Card>
  );
}