'use client';

import React, { useState } from 'react';
import { Code2, Play, Copy, Check, X, Sparkles } from 'lucide-react';
import { SceneElement } from '@/lib/whiteboardScene';
import { exportElementsToMermaid, parseMermaidToElements } from '@/lib/whiteboardMermaid';

interface DiagramCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  elements: SceneElement[];
  onApplyElements: (generated: SceneElement[], mode: 'replace' | 'append') => void;
}

const MERMAID_PRESETS = [
  {
    name: 'Cloud Architecture',
    code: `flowchart LR
  subgraph Production VPC
    Client([Web & Mobile]) -->|HTTPS| LB[Load Balancer]
    LB --> Gateway[API Gateway]
    Gateway -->|REST| Auth[[Auth Service]]
    Gateway -->|gRPC| Core[[Core API]]
    Core --> DB[(Primary PostgreSQL)]
    Core -.->|Async Event| Queue[(Kafka Stream)]
  end`,
  },
  {
    name: 'Auth & Checkout Flow',
    code: `flowchart TD
  Start[User Checkout] --> Check{Session Valid?}
  Check -->|Yes| Pay[Process Payment]
  Check -->|No| Login[OAuth Redirect]
  Login --> Pay
  Pay --> DB[(Save Order)]`,
  },
  {
    name: 'RAG AI Pipeline',
    code: `flowchart LR
  Docs[User Docs] --> Chunk[Chunk & Embed]
  Chunk --> Vec[(Vector Store)]
  Query([User Prompt]) --> Embed[Embed Query]
  Embed --> Vec
  Vec -->|Top-K Context| LLM[[Gemini / LLM]]
  LLM --> Out([Grounded Answer])`,
  },
];

export default function DiagramCodeModal({
  isOpen,
  onClose,
  elements,
  onApplyElements,
}: DiagramCodeModalProps) {
  const [code, setCode] = useState(MERMAID_PRESETS[0].code);
  const [mode, setMode] = useState<'replace' | 'append'>('replace');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const previewCount = parseMermaidToElements(code).length;

  const handleGenerate = () => {
    const generated = parseMermaidToElements(code);
    if (generated.length === 0) return;
    onApplyElements(generated, mode);
    onClose();
  };

  const handleReadBoard = () => {
    setCode(exportElementsToMermaid(elements));
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Diagram as Code (Mermaid Importer)</h3>
              <p className="text-[11px] text-slate-500">
                Write or paste Mermaid flowcharts — generates editable wired shapes &amp; frames locally.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">Presets:</span>
              {MERMAID_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setCode(p.code)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 text-[11px] font-bold cursor-pointer"
                >
                  {p.name}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleReadBoard}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              <span>Export Board → Code</span>
            </button>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={11}
            spellCheck={false}
            className="w-full p-3.5 rounded-2xl border border-slate-200 bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="flowchart LR&#10;  A[Client] --> B[(Database)]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-500">
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                {previewCount} element{previewCount === 1 ? '' : 's'} detected
              </span>
              <span className="hidden sm:inline text-[11px]">
                Shapes: <code>[Box]</code>, <code>{'{Decision}'}</code>, <code>[(DB)]</code>, <code>[[Service]]</code>, <code>-.-&gt;</code> Dashed
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-500">Insert Mode:</span>
            <button
              type="button"
              onClick={() => setMode('replace')}
              className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                mode === 'replace'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              Replace Board
            </button>
            <button
              type="button"
              onClick={() => setMode('append')}
              className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                mode === 'append'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              Append
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={previewCount === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Generate Diagram</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
