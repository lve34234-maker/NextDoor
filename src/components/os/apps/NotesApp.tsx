import React, { useEffect, useMemo, useState } from 'react';
import { Save, FilePlus } from 'lucide-react';
import { VFileNode } from '../../../types/nextdoor';

interface NotesAppProps {
  files: VFileNode[];
  initialPath?: string;
  onSaveFile: (path: string, content: string) => void;
  onCreateFile: (parentPath: string, name: string, content: string) => void;
  dark: boolean;
}

export const NotesApp: React.FC<NotesAppProps> = ({
  files,
  initialPath,
  onSaveFile,
  onCreateFile,
  dark,
}) => {
  const editableFiles = useMemo(
    () =>
      files.filter(
        (f) =>
          f.type === 'file' &&
          !f.readonly &&
          /\.(txt|md|json|log|csv)$/i.test(f.name)
      ),
    [files]
  );

  const [activePath, setActivePath] = useState<string>(
    initialPath || editableFiles[0]?.path || '/Documents/시작하기.txt'
  );
  const [draft, setDraft] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (initialPath) {
      setActivePath(initialPath);
    }
  }, [initialPath]);

  useEffect(() => {
    const found = files.find((f) => f.path === activePath);
    setDraft(found?.content || '');
  }, [activePath, files]);

  const handleSave = () => {
    onSaveFile(activePath, draft);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1400);
  };

  const handleNewNote = () => {
    const name = `메모_${Date.now().toString().slice(-4)}.txt`;
    onCreateFile('/Documents', name, '');
    setActivePath(`/Documents/${name}`);
  };

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const mutedCls = dark ? 'text-slate-400' : 'text-[#525D6D]';

  return (
    <div className="flex h-full flex-col">
      <div className={`flex items-center justify-between gap-2 border-b px-3 py-2 ${borderCls}`}>
        <div className="flex min-w-0 items-center gap-2">
          <select
            value={activePath}
            onChange={(e) => setActivePath(e.target.value)}
            className={`h-8 max-w-[240px] truncate rounded-md border px-2 text-xs outline-none ${
              dark
                ? 'border-white/15 bg-slate-900 text-white'
                : 'border-[#E2E6EC] bg-white text-[#0F141C]'
            }`}
          >
            {editableFiles.map((f) => (
              <option key={f.id} value={f.path}>
                {f.path}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleNewNote}
            className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs whitespace-nowrap ${borderCls} ${
              dark ? 'hover:bg-white/5' : 'hover:bg-[#F5F6F8]'
            }`}
          >
            <FilePlus className="h-3.5 w-3.5" />
            새 메모
          </button>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1E40AF]"
        >
          <Save className="h-3.5 w-3.5" />
          {savedFlag ? '저장됨' : '저장'}
        </button>
      </div>

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="여기에 내용을 작성하세요. 가상 디스크(/Documents)에만 저장됩니다."
        className={`flex-1 resize-none p-4 text-sm leading-relaxed outline-none ${
          dark ? 'bg-[#121720] text-slate-100 placeholder:text-slate-500' : 'bg-white text-[#0F141C] placeholder:text-slate-400'
        }`}
      />

      <div className={`flex items-center justify-between border-t px-3 py-1.5 text-[11px] ${borderCls} ${mutedCls}`}>
        <span className="truncate font-mono">{activePath}</span>
        <span className="tabular-nums whitespace-nowrap">{draft.length}자</span>
      </div>
    </div>
  );
};
