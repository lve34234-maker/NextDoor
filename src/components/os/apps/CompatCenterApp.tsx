import React, { useEffect, useRef, useState } from 'react';
import { Upload, Play, Check, Eye } from 'lucide-react';
import { AppId, ContainerConfig, RuntimeLayerId } from '../../../types/nextdoor';
import {
  COMPAT_CATALOG,
  RUNTIME_ADAPTERS,
  formatBytes,
} from '../../../data/defaults';
import { FileInspectionResult, inspectRealFile } from '../../../utils/fileInspector';

interface CompatCenterAppProps {
  config: ContainerConfig;
  initialInspect?: {
    name: string;
    sizeBytes: number;
    ext: string;
    runtime: RuntimeLayerId;
    signatureHex?: string;
  };
  onLaunchApp: (appId: AppId) => void;
  onOpenInViewer?: (inspected: FileInspectionResult) => void;
  onToggleRuntime: (id: RuntimeLayerId) => void;
  dark: boolean;
}

export const CompatCenterApp: React.FC<CompatCenterAppProps> = ({
  config,
  initialInspect,
  onLaunchApp,
  onOpenInViewer,
  onToggleRuntime,
  dark,
}) => {
  const [selectedRuntime, setSelectedRuntime] = useState<'all' | RuntimeLayerId>('all');
  const [inspectTarget, setInspectTarget] = useState<{
    name: string;
    sizeBytes: number;
    ext: string;
    runtime: RuntimeLayerId;
    signatureHex?: string;
  } | null>(initialInspect || null);
  const [inspectedObj, setInspectedObj] = useState<FileInspectionResult | null>(null);
  const [runLog, setRunLog] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialInspect) {
      setInspectTarget(initialInspect);
      setInspectedObj(null);
      setRunLog([
        `대상 파일: ${initialInspect.name} (${formatBytes(initialInspect.sizeBytes)})`,
        `감지된 호환 계층: ${RUNTIME_ADAPTERS.find((r) => r.id === initialInspect.runtime)?.name || initialInspect.runtime}`,
        '실행 모드: 단일 파일 컨테이너 내부 격리 (호스트 쓰기 0건)',
      ]);
    }
  }, [initialInspect]);

  const handleDropOrPick = async (file: File) => {
    const inspected = await inspectRealFile(file);
    setInspectedObj(inspected);
    setInspectTarget({
      name: inspected.name,
      sizeBytes: inspected.sizeBytes,
      ext: inspected.ext,
      runtime: inspected.runtime,
      signatureHex: inspected.magicHex,
    });
    const enabled = config.runtimes[inspected.runtime];
    setRunLog([
      `파일 분석 완료: ${inspected.name}`,
      `감지 형식: ${inspected.detectedFormat} · 크기: ${formatBytes(inspected.sizeBytes)}`,
      `매직 헤더: ${inspected.magicHex} · 처리 앱: ${inspected.handlerLabel}`,
      ...(inspected.zipEntries?.length ? [`내부 압축 항목: ${inspected.zipEntries.length}개 확인됨`] : []),
      enabled
        ? inspected.compatibilityNote
        : '해당 호환 레이어가 꺼져 있습니다. 아래 목록에서 켜고 다시 시도하세요.',
    ]);
  };

  const filteredApps =
    selectedRuntime === 'all'
      ? COMPAT_CATALOG
      : COMPAT_CATALOG.filter((app) => app.runtime === selectedRuntime);

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const mutedCls = dark ? 'text-slate-400' : 'text-[#525D6D]';
  const subBg = dark ? 'bg-white/[0.04]' : 'bg-[#F8FAFC]';

  return (
    <div className="flex h-full flex-col overflow-auto p-4 text-xs">
      {/* Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) handleDropOrPick(f);
        }}
        className={`mb-4 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-5 text-center ${borderCls} ${subBg}`}
      >
        <Upload className={`h-5 w-5 ${mutedCls}`} />
        <p className="font-medium">모든 형식의 파일을 끌어오거나 선택하세요</p>
        <p className={`text-[11px] ${mutedCls}`}>
          실행 파일(.exe, .deb, .apk, .dmg, .wasm), 미디어, PDF, CSV, HTML, ZIP 압축, 코드 및 알 수 없는 바이너리까지 모두 지원합니다.
        </p>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="mt-1 h-8 rounded-md bg-[#1D4ED8] px-3.5 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1E40AF]"
        >
          파일 선택
        </button>
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleDropOrPick(f);
            e.target.value = '';
          }}
        />
      </div>

      {inspectTarget && (
        <div className={`mb-4 rounded-lg border p-3 ${borderCls} ${dark ? 'bg-[#0F172A]' : 'bg-[#F1F5F9]'}`}>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-semibold">만능 호환 분석 결과 · {inspectTarget.name}</span>
            <div className="flex items-center gap-2">
              {inspectedObj && onOpenInViewer && (
                <button
                  type="button"
                  onClick={() => onOpenInViewer(inspectedObj)}
                  className="inline-flex h-6 items-center gap-1 rounded bg-[#1D4ED8] px-2 text-[11px] font-medium text-white hover:bg-[#1E40AF]"
                >
                  <Eye className="h-3 w-3" />
                  만능 뷰어로 열기
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setInspectTarget(null);
                  setInspectedObj(null);
                }}
                className={`text-[11px] hover:underline ${mutedCls}`}
              >
                닫기
              </button>
            </div>
          </div>
          <div className="space-y-1 font-mono text-[11px] leading-relaxed">
            {runLog.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </div>
      )}

      {/* Runtime adapters */}
      <div className="mb-4">
        <h4 className="mb-2 font-semibold">내장 호환 런타임 레이어</h4>
        <div className={`divide-y rounded-lg border ${borderCls} ${dark ? 'divide-white/10' : 'divide-[#E2E6EC]'}`}>
          {RUNTIME_ADAPTERS.map((adapter) => {
            const enabled = config.runtimes[adapter.id];
            return (
              <div key={adapter.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{adapter.name}</span>
                    <span className={`font-mono text-[11px] ${mutedCls}`}>{adapter.extensions}</span>
                  </div>
                  <p className={`mt-0.5 text-[11px] ${mutedCls}`}>{adapter.subsystem} · {adapter.statusNote}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleRuntime(adapter.id)}
                  className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap transition ${
                    enabled
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                      : `${borderCls} ${mutedCls}`
                  }`}
                >
                  {enabled && <Check className="h-3 w-3" />}
                  {enabled ? '활성' : '비활성'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Built-in compatible catalog */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold">컨테이너 검증 앱 카탈로그</h4>
          <div className={`inline-flex items-center gap-1 rounded-md p-0.5 ${dark ? 'bg-white/5' : 'bg-[#F1F5F9]'}`}>
            {(['all', 'windows', 'linux', 'android', 'macos', 'web'] as const).map((rt) => (
              <button
                key={rt}
                type="button"
                onClick={() => setSelectedRuntime(rt)}
                className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap transition ${
                  selectedRuntime === rt
                    ? dark
                      ? 'bg-slate-800 text-white'
                      : 'bg-white text-[#0F141C] shadow-xs'
                    : mutedCls
                }`}
              >
                {rt === 'all' ? '전체' : rt.charAt(0).toUpperCase() + rt.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {filteredApps.map((app) => (
            <div key={app.id} className={`flex flex-col justify-between rounded-lg border p-3 ${borderCls}`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{app.name}</span>
                  <span className={`font-mono text-[11px] tabular-nums ${mutedCls}`}>{app.sizeMb} MB</span>
                </div>
                <p className={`mt-0.5 text-[11px] ${mutedCls}`}>
                  {app.fileName} · {app.category}
                </p>
                <p className={`mt-1.5 text-[11px] leading-relaxed ${mutedCls}`}>{app.description}</p>
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => app.launchAppId && onLaunchApp(app.launchAppId)}
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-[#1D4ED8] px-2.5 text-[11px] font-medium text-white whitespace-nowrap hover:bg-[#1E40AF]"
                >
                  <Play className="h-3 w-3" />
                  컨테이너에서 열기
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
