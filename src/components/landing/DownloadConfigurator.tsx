import React, { useState } from 'react';
import { Download, Play, FileJson, Check, Shield } from 'lucide-react';
import { ContainerConfig, RuntimeLayerId } from '../../types/nextdoor';
import { RUNTIME_ADAPTERS } from '../../data/defaults';
import { DEFAULT_WSB_OPTIONS, WsbOptions } from '../../utils/portableBuilder';

interface DownloadConfiguratorProps {
  config: ContainerConfig;
  onUpdateConfig: (next: ContainerConfig) => void;
  onDownloadPortable: () => void;
  onDownloadWsb: (options: WsbOptions) => void;
  onDownloadSpec: () => void;
  onLaunchOS: () => void;
}

export const DownloadConfigurator: React.FC<DownloadConfiguratorProps> = ({
  config,
  onUpdateConfig,
  onDownloadPortable,
  onDownloadWsb,
  onDownloadSpec,
  onLaunchOS,
}) => {
  const [downloadedLabel, setDownloadedLabel] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [wsbOptions, setWsbOptions] = useState<WsbOptions>(DEFAULT_WSB_OPTIONS);

  const activeCount = Object.values(config.runtimes).filter(Boolean).length;
  const safeFileName =
    config.pcName.trim().replace(/[^a-zA-Z0-9가-힣-_]/g, '') || 'NextDoor-PC';

  const handleToggleRuntime = (id: RuntimeLayerId) => {
    onUpdateConfig({
      ...config,
      runtimes: { ...config.runtimes, [id]: !config.runtimes[id] },
    });
  };

  const notify = (label: string) => {
    setDownloadedLabel(label);
    setTimeout(() => setDownloadedLabel(null), 3600);
  };

  const handleDownloadWsbClick = () => {
    if (!config.pcName.trim()) {
      setNameError('미니 PC 이름을 입력해 주세요.');
      return;
    }
    setNameError(null);
    onDownloadWsb(wsbOptions);
    notify(`${safeFileName}-Sandbox.wsb 다운로드 완료`);
  };

  const handleDownloadHtml = () => {
    if (!config.pcName.trim()) {
      setNameError('미니 PC 이름을 입력해 주세요.');
      return;
    }
    setNameError(null);
    onDownloadPortable();
    notify(`${safeFileName}.html 다운로드 완료`);
  };

  const handleDownloadJson = () => {
    if (!config.pcName.trim()) {
      setNameError('미니 PC 이름을 입력해 주세요.');
      return;
    }
    setNameError(null);
    onDownloadSpec();
    notify(`${safeFileName}-build-spec.json 다운로드 완료`);
  };

  return (
    <section id="download" className="mx-auto max-w-[1200px] px-6 py-20 lg:py-24">
      <div className="mb-12 max-w-2xl">
        <p className="text-sm font-medium text-[#1D4ED8]">다운로드</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F141C] text-balance sm:text-4xl">
          내 노트북에 맞는 소규모 PC 구성하기
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#525D6D]">
          실제 <code>.exe</code>를 격리 실행할 수 있는 <strong className="font-semibold text-[#0F141C]">Windows 샌드박스(.wsb)</strong> 파일과, 어떤 PC에서든 바로 여는 <strong className="font-semibold text-[#0F141C]">단일 파일 OS(.html)</strong> 중 원하는 방식으로 내려받으세요.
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

          {/* Windows Sandbox (.wsb) Real EXE Options */}
          <div className="rounded-xl border border-[#DCE2EB] bg-[#F8FAFC] p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#0F141C]">
              <Shield className="h-4 w-4 text-[#1D4ED8]" />
              Windows 샌드박스(.wsb) 실제 .exe 격리 실행 설정
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              {(
                [
                  ['networking', '인터넷 연결'],
                  ['vGpu', 'GPU 가속'],
                  ['clipboard', '클립보드 공유'],
                  ['protectedClient', '보안 격리 강화'],
                  ['audioInput', '마이크 입력'],
                  ['videoInput', '웹캠 입력'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#E2E6EC] bg-white px-3 py-2"
                >
                  <span className="font-medium text-[#0F141C] whitespace-nowrap">{label}</span>
                  <input
                    type="checkbox"
                    checked={wsbOptions[key]}
                    onChange={() =>
                      setWsbOptions((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className="h-3.5 w-3.5 shrink-0 accent-[#1D4ED8]"
                  />
                </label>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="wsb-folder" className="block text-xs font-medium text-[#525D6D]">
                  공유할 내 Windows 폴더 (선택 · .exe 가져오기용)
                </label>
                <input
                  id="wsb-folder"
                  type="text"
                  value={wsbOptions.mappedHostFolder}
                  onChange={(e) =>
                    setWsbOptions((prev) => ({ ...prev, mappedHostFolder: e.target.value }))
                  }
                  placeholder="예: C:\Users\User\Downloads\Apps"
                  className="mt-1 h-9 w-full rounded-lg border border-[#D4DAE4] bg-white px-3 font-mono text-xs text-[#0F141C] outline-none focus:border-[#1D4ED8]"
                />
                <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#525D6D]">
                  <input
                    type="checkbox"
                    checked={wsbOptions.readOnlyFolder}
                    onChange={() =>
                      setWsbOptions((prev) => ({ ...prev, readOnlyFolder: !prev.readOnlyFolder }))
                    }
                    className="h-3.5 w-3.5 accent-[#1D4ED8]"
                  />
                  읽기 전용으로 연결 (원본 드라이브 보호)
                </label>
              </div>
              <div>
                <label htmlFor="wsb-cmd" className="block text-xs font-medium text-[#525D6D]">
                  부팅 시 자동 실행 명령 (선택)
                </label>
                <input
                  id="wsb-cmd"
                  type="text"
                  value={wsbOptions.startupCommand}
                  onChange={(e) =>
                    setWsbOptions((prev) => ({ ...prev, startupCommand: e.target.value }))
                  }
                  placeholder='cmd.exe /c start "" https://www.google.com'
                  className="mt-1 h-9 w-full rounded-lg border border-[#D4DAE4] bg-white px-3 font-mono text-xs text-[#0F141C] outline-none focus:border-[#1D4ED8]"
                />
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
              <div className="mb-2 text-sm font-semibold text-[#0F141C]">웹 OS 용량 보호 방식</div>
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
                  className="flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-sm transition hover:bg-[#F8FAFC]"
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
              실제 <code>.exe</code>를 실행하려면 <strong className="font-semibold text-[#0F141C]">Windows 샌드박스(.wsb)</strong>를, 어디서나 바로 열려면 <strong className="font-semibold text-[#0F141C]">단일 파일 OS(.html)</strong>를 선택하세요.
            </p>

            <dl className="mt-6 divide-y divide-[#E2E6EC] border-y border-[#E2E6EC] text-sm">
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">실제 격리 파일</dt>
                <dd className="truncate pl-4 font-mono text-xs font-medium text-[#0F141C]">
                  {safeFileName}-Sandbox.wsb
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">할당 메모리</dt>
                <dd className="font-mono font-medium tabular-nums text-[#0F141C]">
                  {config.memoryGb} GB ({config.memoryGb * 1024} MB)
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">종료 후 Windows 잔여</dt>
                <dd className="font-mono font-medium tabular-nums text-[#1D4ED8]">
                  0 bytes (자동 삭제)
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">호환 레이어</dt>
                <dd className="font-mono font-medium tabular-nums text-[#0F141C]">
                  {activeCount} / 5종
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[#525D6D]">단일 웹 OS 파일</dt>
                <dd className="truncate pl-4 font-mono text-xs text-[#525D6D]">
                  {safeFileName}.html
                </dd>
              </div>
            </dl>

            <div className="mt-5 rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#525D6D]">
              <div className="mb-1 font-semibold text-[#0F141C]">.wsb 1회 사용 준비 (Windows 10/11 Pro 이상)</div>
              <ol className="list-decimal space-y-1 pl-4">
                <li>시작 메뉴에서 <strong>Windows 기능 켜기/끄기</strong> 검색</li>
                <li><strong>Windows 샌드박스</strong> 체크 후 재부팅 (최초 1회)</li>
                <li>다운로드한 <code>.wsb</code> 파일을 더블클릭하면 진짜 격리 Windows가 실행됩니다.</li>
              </ol>
              <p className="mt-2">
                닫는 즉시 안에서 설치·다운로드한 모든 <code>.exe</code>와 파일이 자동 삭제되어 원본 Windows 용량에 흔적이 남지 않습니다.
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={handleDownloadWsbClick}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 text-sm font-semibold text-white whitespace-nowrap transition hover:bg-[#1E40AF]"
            >
              <Shield className="h-4 w-4" />
              실제 .exe 실행용 샌드박스 받기 (.wsb)
            </button>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#D4DAE4] bg-white px-5 text-sm font-semibold text-[#0F141C] whitespace-nowrap transition hover:bg-[#F5F6F8]"
            >
              <Download className="h-4 w-4 text-[#1D4ED8]" />
              단일 파일 웹 OS 다운로드 (.html)
            </button>

            <button
              type="button"
              onClick={onLaunchOS}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] px-4 text-xs font-semibold text-[#0F141C] whitespace-nowrap transition hover:bg-[#EFF2F7]"
            >
              <Play className="h-3.5 w-3.5 text-[#1D4ED8]" />
              이 화면에서 NextDoor 실행
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-medium text-[#525D6D] whitespace-nowrap transition hover:bg-[#F5F6F8] hover:text-[#0F141C]"
            >
              <FileJson className="h-3.5 w-3.5" />
              Windows EXE 패키징 명세서 (.json)
            </button>

            {downloadedLabel && (
              <div className="flex items-center justify-center gap-1.5 pt-1 text-xs font-medium text-[#1D4ED8]">
                <Check className="h-3.5 w-3.5" />
                {downloadedLabel}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
