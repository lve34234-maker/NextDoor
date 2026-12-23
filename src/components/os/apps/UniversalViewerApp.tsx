import React, { useMemo, useRef, useState } from 'react';
import { Upload, FileText, FolderArchive, TerminalSquare, Save, Download } from 'lucide-react';
import { FileInspectionResult, inspectRealFile } from '../../../utils/fileInspector';
import { formatBytes } from '../../../data/defaults';
import { DEFAULT_WSB_OPTIONS, buildWindowsSandboxWsb, triggerFileDownload } from '../../../utils/portableBuilder';

interface UniversalViewerAppProps {
  initialItem?: FileInspectionResult;
  onSaveTextToDisk?: (name: string, content: string) => void;
  dark: boolean;
}

function parseDelimitedRows(text: string, delimiter: string): string[][] {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0).slice(0, 120);
  return lines.map((line) => {
    const row: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === delimiter && !inQuotes) {
        row.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    row.push(current);
    return row;
  });
}

export const UniversalViewerApp: React.FC<UniversalViewerAppProps> = ({
  initialItem,
  onSaveTextToDisk,
  dark,
}) => {
  const [item, setItem] = useState<FileInspectionResult | null>(initialItem || null);
  const [showHex, setShowHex] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (initialItem) {
      setItem(initialItem);
      setShowHex(false);
    }
  }, [initialItem]);

  const handleFile = async (file: File) => {
    const inspected = await inspectRealFile(file);
    setItem(inspected);
    setShowHex(false);
  };

  const tableData = useMemo(() => {
    if (!item || item.category !== 'table' || !item.textContent) return null;
    const delim = item.ext === '.tsv' ? '\t' : ',';
    return parseDelimitedRows(item.textContent, delim);
  }, [item]);

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const mutedCls = dark ? 'text-slate-400' : 'text-[#525D6D]';
  const subBg = dark ? 'bg-white/[0.04]' : 'bg-[#F8FAFC]';
  const btnCls = dark
    ? 'border-white/15 bg-white/5 text-slate-100 hover:bg-white/10'
    : 'border-[#E2E6EC] bg-white text-[#0F141C] hover:bg-[#F5F6F8]';

  const handleSave = () => {
    if (!item?.textContent || !onSaveTextToDisk) return;
    onSaveTextToDisk(item.name, item.textContent);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1600);
  };

  return (
    <div
      className="flex h-full flex-col text-xs"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files?.[0];
        if (f) handleFile(f);
      }}
    >
      {/* Top Toolbar */}
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${borderCls}`}>
        <div className="min-w-0">
          <div className="truncate font-semibold">
            {item ? item.name : '만능 파일 뷰어'}
          </div>
          {item && (
            <div className={`truncate text-[11px] ${mutedCls}`}>
              {item.detectedFormat} · {formatBytes(item.sizeBytes)} · {item.handlerLabel}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {item?.textContent && onSaveTextToDisk && (
            <button
              type="button"
              onClick={handleSave}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap ${btnCls}`}
            >
              <Save className="h-3 w-3" />
              {savedNotice ? '저장됨' : '디스크 저장'}
            </button>
          )}
          {item?.hexPreview && (
            <button
              type="button"
              onClick={() => setShowHex((v) => !v)}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap ${
                showHex
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : btnCls
              }`}
            >
              <TerminalSquare className="h-3 w-3" />
              {showHex ? '기본 보기' : '헥스 보기'}
            </button>
          )}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-7 items-center gap-1 rounded-md bg-[#1D4ED8] px-2.5 text-[11px] font-medium text-white whitespace-nowrap hover:bg-[#1E40AF]"
          >
            <Upload className="h-3 w-3" />
            파일 열기
          </button>
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto p-4">
        {!item ? (
          <div className={`flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-center ${borderCls} ${subBg}`}>
            <FileText className={`h-7 w-7 ${mutedCls}`} />
            <p className="text-sm font-semibold">어떤 파일이든 이곳에 끌어다 놓으세요</p>
            <p className={`max-w-sm text-[11px] leading-relaxed ${mutedCls}`}>
              이미지, 오디오, 비디오, PDF, CSV 표, 소스 코드, HTML, ZIP/DOCX/APK 압축 내부 목록, 실행 파일(.exe, .deb, .dmg, .wasm) 및 확장자 없는 바이너리까지 모두 열어볼 수 있습니다.
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2 h-8 rounded-md bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF]"
            >
              노트북에서 파일 선택
            </button>
          </div>
        ) : showHex ? (
          <div className="flex h-full flex-col gap-3">
            <div className={`rounded-lg border p-3 font-mono text-[11px] leading-relaxed ${borderCls} ${dark ? 'bg-[#0D1117] text-[#E6EDF3]' : 'bg-[#0F141C] text-[#E6EDF3]'} overflow-auto`}>
              <div className="mb-2 text-slate-400">
                Magic Header: {item.magicHex} · MIME: {item.mimeType}
              </div>
              <pre className="whitespace-pre">{item.hexPreview}</pre>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col gap-3">
            {item.category === 'image' && item.objectUrl && (
              <div className={`flex flex-1 items-center justify-center overflow-auto rounded-lg border p-4 ${borderCls} ${subBg}`}>
                <img
                  src={item.objectUrl}
                  alt={item.name}
                  className="max-h-full max-w-full rounded object-contain"
                />
              </div>
            )}

            {item.category === 'audio' && item.objectUrl && (
              <div className={`flex flex-1 flex-col items-center justify-center gap-4 rounded-lg border p-6 ${borderCls} ${subBg}`}>
                <div className="text-sm font-semibold">{item.name}</div>
                <audio controls src={item.objectUrl} className="w-full max-w-md" />
              </div>
            )}

            {item.category === 'video' && item.objectUrl && (
              <div className={`flex flex-1 items-center justify-center overflow-hidden rounded-lg border bg-black ${borderCls}`}>
                <video controls src={item.objectUrl} className="max-h-full max-w-full" />
              </div>
            )}

            {item.category === 'pdf' && item.objectUrl && (
              <iframe
                src={item.objectUrl}
                title={item.name}
                className={`h-full min-h-[300px] w-full flex-1 rounded-lg border bg-white ${borderCls}`}
              />
            )}

            {item.category === 'html' && item.textContent !== undefined && (
              <iframe
                sandbox=""
                srcDoc={item.textContent}
                title={item.name}
                className={`h-full min-h-[300px] w-full flex-1 rounded-lg border bg-white ${borderCls}`}
              />
            )}

            {item.category === 'table' && tableData && (
              <div className={`flex-1 overflow-auto rounded-lg border ${borderCls}`}>
                <table className="w-full text-left text-xs">
                  <thead className={`sticky top-0 border-b ${borderCls} ${dark ? 'bg-[#1B2330]' : 'bg-[#F8FAFC]'}`}>
                    <tr>
                      {tableData[0]?.map((cell, ci) => (
                        <th key={ci} className="px-3 py-2 font-semibold whitespace-nowrap">
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-[#EEF1F5]'}`}>
                    {tableData.slice(1).map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci} className="px-3 py-1.5 font-mono text-[11px] tabular-nums whitespace-nowrap">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {item.category === 'text' && item.textContent !== undefined && (
              <pre
                className={`flex-1 overflow-auto rounded-lg border p-4 font-mono text-[11px] leading-relaxed whitespace-pre-wrap ${borderCls} ${
                  dark ? 'bg-[#0D1117] text-[#E6EDF3]' : 'bg-[#F8FAFC] text-[#0F141C]'
                }`}
              >
                {item.textContent}
              </pre>
            )}

            {(item.category === 'archive' || item.category === 'executable' || item.category === 'binary') && (
              <div className="flex flex-1 flex-col gap-3 overflow-auto">
                <div className={`rounded-lg border p-4 ${borderCls} ${subBg}`}>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <div className={`text-[11px] ${mutedCls}`}>감지 형식</div>
                      <div className="mt-0.5 font-semibold">{item.detectedFormat}</div>
                    </div>
                    <div>
                      <div className={`text-[11px] ${mutedCls}`}>파일 크기</div>
                      <div className="mt-0.5 font-mono tabular-nums">{formatBytes(item.sizeBytes)}</div>
                    </div>
                    <div>
                      <div className={`text-[11px] ${mutedCls}`}>매직 헤더</div>
                      <div className="mt-0.5 font-mono text-[11px]">{item.magicHex}</div>
                    </div>
                    <div>
                      <div className={`text-[11px] ${mutedCls}`}>런타임 어댑터</div>
                      <div className="mt-0.5 font-semibold uppercase">{item.runtime}</div>
                    </div>
                  </div>
                </div>

                {item.peInfo && (
                  <div className={`rounded-lg border p-4 ${borderCls} ${dark ? 'bg-[#111A2B]' : 'bg-[#F0F5FF]'}`}>
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                        Windows PE 실행 파일 분석 ({item.peInfo.isDll ? 'DLL 라이브러리' : 'EXE 실행 파일'})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const safeName = item.name.replace(/[^a-zA-Z0-9가-힣-_]/g, '_') || 'NextDoor';
                          const wsb = buildWindowsSandboxWsb(
                            {
                              pcName: safeName,
                              memoryGb: 8,
                              storageGb: 32,
                              storageMode: 'ram-only',
                              theme: dark ? 'dark' : 'light',
                              wallpaperId: dark ? 'monolith-dark' : 'glass-light',
                              runtimes: { windows: true, linux: true, android: true, macos: true, web: true },
                            },
                            DEFAULT_WSB_OPTIONS
                          );
                          triggerFileDownload(`${safeName}-Sandbox.wsb`, wsb, 'application/xml');
                        }}
                        className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 text-[11px] font-medium text-white whitespace-nowrap hover:bg-[#1E40AF]"
                      >
                        <Download className="h-3 w-3" />
                        실제 격리 실행용 .wsb 받기
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[11px] sm:grid-cols-4">
                      <div>
                        <div className={mutedCls}>아키텍처</div>
                        <div className="mt-0.5 font-mono font-medium">{item.peInfo.architecture}</div>
                      </div>
                      <div>
                        <div className={mutedCls}>포맷 / 서브시스템</div>
                        <div className="mt-0.5 font-medium">{item.peInfo.peFormat} · {item.peInfo.subsystem}</div>
                      </div>
                      <div>
                        <div className={mutedCls}>섹션 수</div>
                        <div className="mt-0.5 font-mono tabular-nums">{item.peInfo.sectionCount}개</div>
                      </div>
                      <div>
                        <div className={mutedCls}>빌드 날짜</div>
                        <div className="mt-0.5 font-mono tabular-nums">{item.peInfo.compiledAt}</div>
                      </div>
                    </div>
                  </div>
                )}

                {item.zipEntries && item.zipEntries.length > 0 && (
                  <div className={`flex flex-1 flex-col overflow-hidden rounded-lg border ${borderCls}`}>
                    <div className={`flex items-center gap-2 border-b px-3 py-2 font-semibold ${borderCls} ${subBg}`}>
                      <FolderArchive className="h-4 w-4 text-[#1D4ED8]" />
                      내부 아카이브 항목 ({item.zipEntries.length}개)
                    </div>
                    <div className="max-h-56 overflow-auto">
                      <table className="w-full text-left text-[11px]">
                        <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-[#EEF1F5]'}`}>
                          {item.zipEntries.map((entry, idx) => (
                            <tr key={idx}>
                              <td className="px-3 py-1.5 font-mono">{entry.name}</td>
                              <td className={`px-3 py-1.5 text-right font-mono tabular-nums whitespace-nowrap ${mutedCls}`}>
                                {formatBytes(entry.uncompressedSize)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {item.hexPreview && (
                  <div className={`overflow-auto rounded-lg border p-3 font-mono text-[11px] leading-relaxed ${borderCls} bg-[#0D1117] text-[#E6EDF3]`}>
                    <div className="mb-1.5 text-slate-400">초기 바이트 미리보기 (최대 512 bytes)</div>
                    <pre className="whitespace-pre">{item.hexPreview}</pre>
                  </div>
                )}
              </div>
            )}

            <p className={`text-[11px] leading-relaxed ${mutedCls}`}>{item.compatibilityNote}</p>
          </div>
        )}
      </div>
    </div>
  );
};
