// ============================================================
// GNUPlot Scientific Studio - GNU Script Editor
// Real-time bidirectional sync: GUI ↔ GNU
// ============================================================
import React, { useState, useRef, useEffect } from 'react';
import { useProjectStore } from '../store/projectStore';

export const GNUScriptEditor: React.FC = () => {
  const { project, ui, setGNUScript, regenerateGNU } = useProjectStore();
  const dark = ui.darkMode;
  const [localScript, setLocalScript] = useState(project.gnuScript);
  const [isEdited, setIsEdited] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync from store → local when store changes (GUI actions)
  useEffect(() => {
    if (!isEdited) {
      setLocalScript(project.gnuScript);
    }
  }, [project.gnuScript, isEdited]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalScript(e.target.value);
    setIsEdited(true);
  };

  const handleApply = () => {
    setGNUScript(localScript);
    setIsEdited(false);
  };

  const handleRegen = () => {
    regenerateGNU();
    setIsEdited(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      handleApply();
    }
    // Tab indentation
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newVal = localScript.substring(0, start) + '    ' + localScript.substring(end);
      setLocalScript(newVal);
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = start + 4;
      }, 0);
    }
  };

  const handleExport = () => {
    const blob = new Blob([project.gnuScript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.metadata.name || 'plot'}.gnu`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.gnu,.plt,.gp,.gnuplot,.txt';
    input.onchange = async (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      setLocalScript(text);
      setGNUScript(text);
      setIsEdited(false);
    };
    input.click();
  };

  const lineCount = localScript.split('\n').length;
  const charCount = localScript.length;

  const syntaxHighlight = (code: string): string => {
    // Simple highlight: just display as plain text in textarea
    return code;
  };

  return (
    <div className={`flex flex-col h-full ${dark ? 'bg-slate-900 text-slate-200' : 'bg-gray-50 text-gray-800'}`}>
      {/* Toolbar */}
      <div className={`flex items-center gap-2 px-3 py-1.5 border-b text-xs ${dark ? 'border-slate-700' : 'border-gray-200'}`}>
        <span className={`font-bold font-mono text-blue-400`}>GNU Script</span>
        <span className={dark ? 'text-slate-600' : 'text-gray-400'}>|</span>
        <span className={dark ? 'text-slate-500' : 'text-gray-400'}>{lineCount} lines · {charCount} chars</span>
        {isEdited && <span className="text-yellow-400 text-[10px]">● Modified</span>}
        <div className="flex-1" />
        <button
          onClick={handleRegen}
          className={`px-2 py-0.5 rounded text-[11px] border transition-colors ${dark ? 'border-slate-600 hover:bg-slate-700 text-slate-300' : 'border-gray-300 hover:bg-gray-100'}`}
          title="Regenerate from GUI state"
        >
          ↺ Re-gen
        </button>
        {isEdited && (
          <button
            onClick={handleApply}
            className="px-2 py-0.5 rounded text-[11px] bg-blue-600 hover:bg-blue-500 text-white"
            title="Apply script (Ctrl+Enter)"
          >
            ✓ Apply
          </button>
        )}
        <button
          onClick={handleImport}
          className={`px-2 py-0.5 rounded text-[11px] border transition-colors ${dark ? 'border-slate-600 hover:bg-slate-700 text-slate-300' : 'border-gray-300 hover:bg-gray-100'}`}
        >
          Import .gnu
        </button>
        <button
          onClick={handleExport}
          className={`px-2 py-0.5 rounded text-[11px] border transition-colors ${dark ? 'border-slate-600 hover:bg-slate-700 text-slate-300' : 'border-gray-300 hover:bg-gray-100'}`}
        >
          Export .gnu
        </button>
      </div>

      {/* Editor */}
      <div className="flex flex-1 overflow-hidden">
        {/* Line numbers */}
        <div className={`w-10 flex-shrink-0 overflow-hidden select-none font-mono text-[11px] text-right pr-2 pt-2 leading-5 ${dark ? 'bg-slate-800/50 text-slate-600' : 'bg-gray-100 text-gray-400'}`}>
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          className={`flex-1 h-full resize-none outline-none font-mono text-[11px] leading-5 p-2 ${
            dark
              ? 'bg-slate-900 text-slate-200 caret-blue-400'
              : 'bg-white text-gray-800 caret-blue-600'
          }`}
          value={localScript}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder="# GNU Script will appear here...&#10;# Edit directly and press Ctrl+Enter to apply"
          style={{ tabSize: 4 }}
        />
      </div>

      {/* Status */}
      <div className={`px-3 py-1 border-t text-[10px] flex items-center gap-3 ${dark ? 'border-slate-700 text-slate-600' : 'border-gray-200 text-gray-400'}`}>
        <span>Ctrl+Enter to apply</span>
        <span>Tab for indent</span>
        <span className="flex-1" />
        <span>GNUPlot 5.4 syntax</span>
      </div>
    </div>
  );
};
