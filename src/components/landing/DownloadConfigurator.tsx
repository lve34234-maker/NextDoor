import React, { useState } from 'react';
import { Download, Play, FileJson, Check } from 'lucide-react';
import { ContainerConfig, RuntimeLayerId } from '../../types/nextdoor';
import { RUNTIME_ADAPTERS } from '../../data/defaults';

interface DownloadConfiguratorProps {
  config: ContainerConfig;
  onUpdateConfig: (next: ContainerConfig) => void;
  onDownloadPortable: () => void;
  onDownloadSpec: () => void;
  onLaunchOS: () => void;
}

export const DownloadConfigurator: React.FC<DownloadConfiguratorProps> = ({
  config,
  onUpdateConfig,
  onDownloadPortable,
  onDownloadSpec,
  onLaunchOS,
}) => {
  const [downloadedLabel, setDownloadedLabel] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const activeCount = Object.values(config.runtimes).filter(Boolean).length;
  const safeFileName =
    config.pcName.trim().replace(/[^a-zA-Z0-9가-힣-_]/g, '') || 'NextDoor-PC';

  const handleToggleRuntime = (id: RuntimeLayerId) => {
    onUpdateConfig({
      ...config,
      runtimes: { ...config.runtimes, [id]: !config.runtimes[id] },
    });
  };

  const handleDownloadHtml = () => {
    if (!config.pcName.trim()) {
      setNameError('미니 PC 이름을 입력해 주세요.');
      return;
    }
    setNameError(null);
    onDownloadPortable();
    setDownloadedLabel(`${safeFileName}.html 다운로드 완료`);
    setTimeout(() => setDownloadedLabel(null), 3500);
  };

  const handleDownloadJson = () => {
    if (!config.pcName.trim()) {
      setNameError('미니 PC 이름을 입력해 주세요.');
      return;
    }
    setNameError(null);
    onDownloadSpec();
    setDownloadedLabel(`${safeFileName}-build-spec.json 다운로드 완료`);
    setTimeout(() => setDownloadedLabel(null), 3500);
  };

  return (
    <section id="download" className="mx-auto max-w-[1200px] px-6 py-20 lg:py-24">
      <div className="mb-12 max-w-2xl">
        <p className="text-sm font-medium text-[#1D4ED8]">다운로드</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F141C] text-balance sm:text-4xl">
          내 노트북에 맞는 소규모 PC 구성하기
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#525D6D]">
          이름과 사양, 호환 레이어를 고른 뒤 단일 파일로 내려받으세요. 내려받은 파일 하나만 열면 설치 없이 NextDoor가 바로 실행됩니다.
        </p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* Config Panel */}
        <div className="space-y-6 rounded-2xl border border-[#E2E6EC] bg-white p-8 lg:col-span-7">
          <div>
            <label htmlFor="pc-name-input" className="block text-sm font-semibold text-[#0F141C]">
              미니 PC 이름
            </label>
            <input
              id="pc-name-input"
              type="text"
              value={config.pcName}
              onChange={(e) => {
                setNameError(null);
                onUpdateConfig({ ...config, pcName: e.target.value });
              }}
              placeholder="My-NextDoor-PC"
              className="mt-2 h-11 w-full rounded-lg border border-[#D4DAE4] bg-white px-3.5 text-sm text-[#0F141C] outline-none transition focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
            {nameError && <p className="mt-1.5 text-xs text-red-600">{nameError}</p>}
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-sm font-semibold text-[#0F141C]">가상 메모리</div>
              <div className="flex rounded-lg bg-[#F5F6F8] p-1">
                {([4, 8, 16] as const).map((gb) => (
                  <button
                    key={gb}
                    type="button"
                    onClick={() => onUpdateConfig({ ...config, memoryGb: gb })}
                    className={`flex-1 rounded-md py-2 font-mono text-xs font-medium tabular-nums whitespace-nowrap transition ${
                      config.memoryGb === gb
                        ? 'bg-white text-[#0F141C] shadow-xs'
                        : 'text-[#525D6D] hover:text-[#0F141C]'
                    }`}
                  >
                    {gb} GB
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-sm font-semibold text-[#0F141C]">내장 저장공간</div>
              <div className="flex rounded-lg bg-[#F5F6F8] p-1">
                {([16, 32, 64] as const).map((gb) => (
                  <button
                    key={gb}
                    type="button"
                    onClick={() => onUpdateConfig({ ...config, storageGb: gb })}
                    className={`flex-1 rounded-md py-2 font-mono text-xs font-medium tabular-nums whitespace-nowrap transition ${
                      config.storageGb === gb
                        ? 'bg-white text-[#0F141C] shadow-xs'
                        : 'text-[#525D6D] hover:text-[#0F141C]'
                    }`}
                  >
                    {gb} GB
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-sm font-semibold text-[#0F141C]">기본 화면 테마</div>
              <div className="flex rounded-lg bg-[#F5F6F8] p-1">
                {(['light', 'dark'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      onUpdateConfig({
                        ...config,
                        theme: mode,
                        wallpaperId: mode === 'dark' ? 'monolith-dark' : 'glass-light',
                      })
                    }
                    className={`flex-1 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition ${
                      config.theme === mode
                        ? 'bg-white text-[#0F141C] shadow-xs'
                        : 'text-[#525D6D] hover:text-[#0F141C]'
                    }`}
                  >
                    {mode === 'light' ? '라이트 모드' : '다크 모드'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-sm font-semibold text-[#0F141C]">Windows 용량 보호 방식</div>
              <div className="flex rounded-lg bg-[#F5F6F8] p-1">
                {(
                  [
                    ['ram-only', 'RAM 전용 (0B)'],
                    ['container-fixed', '컨테이너 고정'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateConfig({ ...config, storageMode: mode })}
                    className={`flex-1 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition ${
                      config.storageMode === mode
                        ? 'bg-white text-[#0F141C] shadow-xs'
                        : 'text-[#525D6D] hover:text-[#0F141C]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 text-sm font-semibold text-[#0F141C]">포함할 호환 런타임</div>
            <div className="divide-y divide-[#E2E6EC] rounded-lg border border-[#E2E6EC]">
              {RUNTIME_ADAPTERS.map((adapter) => (
                <label
                  key={adapter.id}
                  className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm transition hover:bg-[#F8FAFC]"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[#0F141C]">{adapter.name}</span>
                    <span className="ml-2 font-mono text-xs text-[#6B7687]">{adapter.extensions}</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.runtimes[adapter.id]}
                    onChange={() => handleToggleRuntime(adapter.id)}
                    className="h-4 w-4 shrink-0 accent-[#1D4ED8]"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Summary & Download Actions */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E6EC] bg-white p-8 lg:col-span-5">
          <div>
            <h3 className="font-display text-xl font-bold text-[#0F141C]">패키지 요약</h3>
            <p className="mt-1 text-sm text-[#525D6D]">
              모든 설정과 초기 파일이 단일 컨테이너 파일 안에 담깁니다.
            </p>

            <dl className="mt-6 divide-y divide-[#E2E6EC] border-y border-[#E2E6EC] text-sm">
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">파일 이름</dt>
                <dd className="truncate pl-4 font-mono text-xs font-medium text-[#0F141C]">
                  {safeFileName}.html
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">가상 메모리</dt>
                <dd className="font-mono font-medium tabular-nums text-[#0F141C]">
                  {config.memoryGb} GB
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">내장 저장공간</dt>
                <dd className="font-mono font-medium tabular-nums text-[#0F141C]">
                  {config.storageGb} GB
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">호환 레이어</dt>
                <dd className="font-mono font-medium tabular-nums text-[#0F141C]">
                  {activeCount} / 5종
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">호스트 디스크 영향</dt>
                <dd className="font-mono font-medium tabular-nums text-[#1D4ED8]">
                  {config.storageMode === 'ram-only' ? '0 bytes (RAM 전용)' : '고정 컨테이너 내부'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 text-sm font-semibold text-white whitespace-nowrap transition hover:bg-[#1E40AF]"
            >
              <Download className="h-4 w-4" />
              단일 파일 OS 다운로드 (.html)
            </button>

            <button
              type="button"
              onClick={onLaunchOS}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#D4DAE4] bg-white px-5 text-sm font-semibold text-[#0F141C] whitespace-nowrap transition hover:bg-[#F5F6F8]"
            >
              <Play className="h-4 w-4 text-[#1D4ED8]" />
              이 화면에서 NextDoor 실행
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-medium text-[#525D6D] whitespace-nowrap transition hover:bg-[#F5F6F8] hover:text-[#0F141C]"
            >
              <FileJson className="h-3.5 w-3.5" />
              Windows EXE 패키징 명세서 다운로드 (.json)
            </button>

            {downloadedLabel && (
              <div className="flex items-center justify-center gap-1.5 pt-1 text-xs font-medium text-[#1D4ED8]">
                <Check className="h-3.5 w-3.5" />
                {downloadedLabel}
              </div>
            )}

            <p className="pt-2 text-xs leading-relaxed text-[#6B7687]">
              웹 브라우저는 코드 서명된 네이티브 Windows .exe 바이너리를 직접 생성할 수 없습니다. 내려받는 단일 파일(.html)은 인터넷 없이 더블클릭만으로 독립 창에서 실행되며, 함께 제공하는 명세서(.json)로 Tauri·Electron 기반 서명된 NextDoor.exe를 패키징할 수 있습니다.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
