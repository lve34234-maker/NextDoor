import React, { useMemo, useRef, useState } from 'react';
import {
  FileText,
  Folder,
  FolderPlus,
  FilePlus,
  Upload,
  Trash2,
  ArrowUp,
  Play,
} from 'lucide-react';
import { RuntimeLayerId, VFileNode } from '../../../types/nextdoor';
import { detectRuntimeFromFilename, formatBytes } from '../../../data/defaults';
import { FileInspectionResult, inspectRealFile } from '../../../utils/fileInspector';

interface FileExplorerAppProps {
  files: VFileNode[];
  onCreateFolder: (parentPath: string, name: string) => void;
  onCreateFile: (parentPath: string, name: string, content: string, mimeType?: string, sizeBytes?: number, runtimeTag?: RuntimeLayerId) => void;
  onDeleteNode: (path: string) => void;
  onOpenFileInNotes: (path: string) => void;
  onOpenInViewer: (inspected: FileInspectionResult) => void;
  onInspectInCompat: (file: { name: string; sizeBytes: number; ext: string; runtime: RuntimeLayerId; signatureHex?: string }) => void;
  dark: boolean;
}

const RUNTIME_LABELS: Record<RuntimeLayerId, string> = {
  windows: 'Windows (.exe)',
  linux: 'Linux (ELF)',
  android: 'Android (.apk)',
  macos: 'macOS (.app)',
  web: 'Web / WASM',
};

export const FileExplorerApp: React.FC<FileExplorerAppProps> = ({
  files,
  onCreateFolder,
  onCreateFile,
  onDeleteNode,
  onOpenFileInNotes,
  onOpenInViewer,
  onInspectInCompat,
  dark,
}) => {
  const [currentPath, setCurrentPath] = useState<string>('/');
  const [creatingMode, setCreatingMode] = useState<'folder' | 'file' | null>(null);
  const [newName, setNewName] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const items = useMemo(() => {
    return files
      .filter((f) => f.parentPath === currentPath)
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name, 'ko');
      });
  }, [files, currentPath]);

  const showTempMessage = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2400);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim().replace(/[/\\]/g, '');
    if (!cleaned) return;
    if (creatingMode === 'folder') {
      onCreateFolder(currentPath, cleaned);
      showTempMessage(`폴더 생성됨: ${cleaned}`);
    } else if (creatingMode === 'file') {
      const targetName = cleaned.includes('.') ? cleaned : `${cleaned}.txt`;
      onCreateFile(currentPath, targetName, '', 'text/plain', 0);
      showTempMessage(`문서 생성됨: ${targetName}`);
    }
    setNewName('');
    setCreatingMode(null);
  };

  const handleImportLaptopFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const inspected = await inspectRealFile(file);
    const storedContent =
      inspected.textContent !== undefined
        ? inspected.textContent
        : `[NextDoor 만능 호환 저장 파일]\n파일명: ${inspected.name}\n감지 형식: ${inspected.detectedFormat}\n크기: ${formatBytes(inspected.sizeBytes)}\n매직 헤더: ${inspected.magicHex}\n\n${inspected.compatibilityNote}`;
    onCreateFile(
      currentPath,
      file.name,
      storedContent,
      inspected.mimeType,
      inspected.sizeBytes,
      inspected.runtime
    );
    showTempMessage(`가져오기 완료: ${file.name} (${inspected.handlerLabel})`);
    onOpenInViewer(inspected);
    e.target.value = '';
  };

  const goUp = () => {
    if (currentPath === '/') return;
    const segments = currentPath.split('/').filter(Boolean);
    segments.pop();
    setCurrentPath(segments.length === 0 ? '/' : `/${segments.join('/')}`);
  };

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const mutedCls = dark ? 'text-slate-400' : 'text-[#525D6D]';
  const hoverCls = dark ? 'hover:bg-white/5' : 'hover:bg-[#F5F6F8]';
  const btnCls = dark
    ? 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/10'
    : 'border-[#E2E6EC] bg-white text-[#0F141C] hover:bg-[#F5F6F8]';

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${borderCls}`}>
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={goUp}
            disabled={currentPath === '/'}
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition disabled:opacity-40 ${btnCls}`}
            aria-label="상위 폴더"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <span className="truncate font-mono text-xs tabular-nums">
            nd:{currentPath}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setCreatingMode('folder'); setNewName(''); }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium whitespace-nowrap transition ${btnCls}`}
          >
            <FolderPlus className="h-3.5 w-3.5" />
            새 폴더
          </button>
          <button
            type="button"
            onClick={() => { setCreatingMode('file'); setNewName(''); }}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium whitespace-nowrap transition ${btnCls}`}
          >
            <FilePlus className="h-3.5 w-3.5" />
            새 문서
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-2.5 text-xs font-medium text-white whitespace-nowrap transition hover:bg-[#1E40AF]"
          >
            <Upload className="h-3.5 w-3.5" />
            파일 가져오기
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleImportLaptopFile}
          />
        </div>
      </div>

      {creatingMode && (
        <form
          onSubmit={handleCreateSubmit}
          className={`flex items-center gap-2 border-b px-3 py-2 ${borderCls} ${dark ? 'bg-white/[0.03]' : 'bg-[#F9FAFB]'}`}
        >
          <span className={`text-xs whitespace-nowrap ${mutedCls}`}>
            {creatingMode === 'folder' ? '폴더 이름' : '문서 이름'}:
          </span>
          <input
            type="text"
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={creatingMode === 'folder' ? 'Projects' : 'memo.txt'}
            className={`h-7 flex-1 rounded border px-2 text-xs outline-none focus:border-[#1D4ED8] ${
              dark ? 'border-white/15 bg-slate-900 text-white' : 'border-[#CBD5E1] bg-white text-[#0F141C]'
            }`}
          />
          <button
            type="submit"
            className="h-7 rounded bg-[#1D4ED8] px-3 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1E40AF]"
          >
            생성
          </button>
          <button
            type="button"
            onClick={() => setCreatingMode(null)}
            className={`h-7 rounded border px-2.5 text-xs whitespace-nowrap ${btnCls}`}
          >
            취소
          </button>
        </form>
      )}

      {/* List */}
      <div className="flex-1 overflow-auto">
        {items.length === 0 ? (
          <div className={`flex h-full flex-col items-center justify-center gap-1 p-6 text-xs ${mutedCls}`}>
            <p>이 폴더는 비어 있습니다.</p>
            <p>새 문서를 만들거나 노트북의 파일을 가져와 격리 보관하세요.</p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className={`sticky top-0 border-b ${borderCls} ${dark ? 'bg-[#161C26]' : 'bg-[#F9FAFB]'} ${mutedCls}`}>
              <tr>
                <th className="px-3 py-2 font-medium">이름</th>
                <th className="px-3 py-2 font-medium">형식</th>
                <th className="px-3 py-2 text-right font-medium">크기</th>
                <th className="px-3 py-2 text-right font-medium">동작</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-[#EEF1F5]'}`}>
              {items.map((node) => {
                const isPackage =
                  node.type === 'file' &&
                  /\.(exe|msi|deb|appimage|apk|aab|dmg|app|wasm)$/i.test(node.name);
                return (
                  <tr key={node.id} className={`transition ${hoverCls}`}>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (node.type === 'folder') {
                            setCurrentPath(node.path);
                          } else if (isPackage) {
                            onInspectInCompat({
                              name: node.name,
                              sizeBytes: node.sizeBytes,
                              ext: `.${node.name.split('.').pop()?.toLowerCase() || ''}`,
                              runtime: node.runtimeTag || detectRuntimeFromFilename(node.name),
                            });
                          } else {
                            onOpenFileInNotes(node.path);
                          }
                        }}
                        className="flex items-center gap-2 text-left font-medium hover:text-[#1D4ED8]"
                      >
                        {node.type === 'folder' ? (
                          <Folder className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                        ) : (
                          <FileText className={`h-4 w-4 shrink-0 ${mutedCls}`} />
                        )}
                        <span className="truncate">{node.name}</span>
                      </button>
                    </td>
                    <td className={`px-3 py-2 whitespace-nowrap ${mutedCls}`}>
                      {node.type === 'folder'
                        ? '폴더'
                        : node.runtimeTag
                        ? RUNTIME_LABELS[node.runtimeTag]
                        : '문서'}
                    </td>
                    <td className={`px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap ${mutedCls}`}>
                      {node.type === 'folder' ? '—' : formatBytes(node.sizeBytes)}
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {isPackage && (
                          <button
                            type="button"
                            onClick={() =>
                              onInspectInCompat({
                                name: node.name,
                                sizeBytes: node.sizeBytes,
                                ext: `.${node.name.split('.').pop()?.toLowerCase() || ''}`,
                                runtime: node.runtimeTag || detectRuntimeFromFilename(node.name),
                              })
                            }
                            className={`inline-flex h-6 items-center gap-1 rounded border px-2 text-[11px] ${btnCls}`}
                            aria-label="호환 실행"
                          >
                            <Play className="h-3 w-3" />
                            실행
                          </button>
                        )}
                        {!node.readonly && node.parentPath !== '/' && (
                          <button
                            type="button"
                            onClick={() => onDeleteNode(node.path)}
                            className={`inline-flex h-6 w-6 items-center justify-center rounded border transition hover:text-red-600 ${btnCls}`}
                            aria-label="삭제"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer info */}
      <div className={`flex items-center justify-between border-t px-3 py-1.5 text-[11px] ${borderCls} ${mutedCls}`}>
        <span className="tabular-nums">{items.length}개 항목</span>
        <span>{feedback || '가상 디스크 내부 저장 · 호스트 미수정'}</span>
      </div>
    </div>
  );
};
