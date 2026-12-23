import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';

interface MarkdownContentProps {
  content: string;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-blue-400/15 bg-[#050b18]">
      <div className="flex items-center justify-between border-b border-blue-400/10 px-3.5 py-2 text-xs text-slate-400">
        <span className="font-mono lowercase">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'Code copied' : 'Copy code'}
          className="flex min-h-[28px] items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-blue-500/15 hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-sky-300" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="maya-scroll overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-sky-50">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-white">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="rounded bg-blue-500/15 px-1.5 py-0.5 font-mono text-[0.88em] text-sky-200"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={`${keyPrefix}-i-${idx}`} className="italic text-slate-100">
          {raw.slice(1, -1)}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
    idx += 1;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function renderBlocks(chunk: string, baseKey: string): ReactNode[] {
  const lines = chunk.split('\n');
  const elements: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const body = headingMatch[2];
      const headingClass =
        level === 1
          ? 'mt-4 mb-1.5 font-display text-lg font-semibold text-white'
          : level === 2
            ? 'mt-3.5 mb-1 font-display text-base font-semibold text-sky-50'
            : 'mt-3 mb-1 text-[15px] font-semibold text-sky-100';
      elements.push(
        <p key={`${baseKey}-h-${i}`} className={headingClass}>
          {renderInline(body, `${baseKey}-h-${i}`)}
        </p>
      );
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      elements.push(
        <ul key={`${baseKey}-ul-${i}`} className="my-2 list-disc space-y-1.5 pl-5 text-slate-200">
          {items.map((item, idx) => (
            <li key={`${baseKey}-uli-${idx}`} className="leading-relaxed">
              {renderInline(item, `${baseKey}-uli-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      elements.push(
        <ol key={`${baseKey}-ol-${i}`} className="my-2 list-decimal space-y-1.5 pl-5 text-slate-200">
          {items.map((item, idx) => (
            <li key={`${baseKey}-oli-${idx}`} className="leading-relaxed">
              {renderInline(item, `${baseKey}-oli-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (gather consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim().length > 0 &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    elements.push(
      <p key={`${baseKey}-p-${i}`} className="my-2 leading-[1.68] text-slate-100 first:mt-0 last:mb-0">
        {paraLines.map((pl, idx) => (
          <span key={`${baseKey}-pl-${idx}`}>
            {idx > 0 && <br />}
            {renderInline(pl, `${baseKey}-pl-${idx}`)}
          </span>
        ))}
      </p>
    );
  }

  return elements;
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  const segments: ReactNode[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let blockIdx = 0;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push(...renderBlocks(content.slice(lastIndex, match.index), `seg-${blockIdx}`));
      blockIdx += 1;
    }
    segments.push(
      <CodeBlock
        key={`code-${blockIdx}`}
        language={match[1]}
        code={match[2].replace(/\n$/, '')}
      />
    );
    lastIndex = fenceRegex.lastIndex;
    blockIdx += 1;
  }

  if (lastIndex < content.length) {
    segments.push(...renderBlocks(content.slice(lastIndex), `seg-${blockIdx}`));
  }

  return <div className="break-words text-[15px]">{segments}</div>;
}
