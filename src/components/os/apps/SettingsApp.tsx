import React, { useRef, useState } from 'react';
import { Download, Upload, RotateCcw } from 'lucide-react';
import { ContainerConfig, RuntimeLayerId } from '../../../types/nextdoor';
import { RUNTIME_ADAPTERS, WALLPAPERS } from '../../../data/defaults';

interface SettingsAppProps {
  config: ContainerConfig;
  onUpdateConfig: (next: ContainerConfig) => void;
  onExportSnapshot: () => void;
  onImportSnapshot: (file: File) => void;
  onResetAll: () => void;
  dark: boolean;
}

export const SettingsApp: React.FC<SettingsAppProps> = ({
  config,
  onUpdateConfig,
  onExportSnapshot,
  onImportSnapshot,
  onResetAll,
  dark,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const mutedCls = dark ? 'text-slate-400' : 'text-[#525D6D]';
  const btnCls = dark
    ? 'border-white/15 bg-white/5 text-slate-100 hover:bg-white/10'
    : 'border-[#E2E6EC] bg-white text-[#0F141C] hover:bg-[#F5F6F8]';

  const toggleRuntime = (id: RuntimeLayerId) => {
    onUpdateConfig({
      ...config,
      runtimes: { ...config.runtimes, [id]: !config.runtimes[id] },
    });
  };

  return (
    <div className="flex h-full flex-col gap-5 overflow-auto p-4 text-xs">
      {/* PC Name */}
      <section>
        <label htmlFor="os-pc-name" className="mb-1.5 block font-semibold">
          미니 PC 이름
        </label>
        <input
          id="os-pc-name"
          type="text"
          value={config.pcName}
          onChange={(e) => onUpdateConfig({ ...config, pcName: e.target.value })}
          className={`h-9 w-full rounded-md border px-3 text-xs outline-none focus:border-[#1D4ED8] ${
            dark ? 'border-white/15 bg-slate-900 text-white' : 'border-[#CBD5E1] bg-white text-[#0F141C]'
          }`}
        />
      </section>

      {/* Storage Isolation Mode */}
      <section>
        <div className="mb-1.5 font-semibold">Windows 용량 보호 (저장 격리 방식)</div>
        <div className={`inline-flex rounded-lg p-1 ${dark ? 'bg-white/5' : 'bg-[#F1F5F9]'}`}>
          {(
            [
              ['ram-only', 'RAM 전용 (디스크 0B)'],
              ['container-fixed', '컨테이너 고정 영역'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onUpdateConfig({ ...config, storageMode: mode })}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                config.storageMode === mode
                  ? dark
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-[#0F141C] shadow-xs'
                  : mutedCls
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className={`mt-1.5 text-[11px] leading-relaxed ${mutedCls}`}>
          RAM 전용 모드에서는 NextDoor 안에서 내려받거나 만든 파일이 실제 Windows 디스크에 기록되지 않고 종료 시 비워집니다.
        </p>
      </section>

      {/* Theme */}
      <section>
        <div className="mb-1.5 font-semibold">화면 테마</div>
        <div className={`inline-flex rounded-lg p-1 ${dark ? 'bg-white/5' : 'bg-[#F1F5F9]'}`}>
          {(['light', 'dark'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onUpdateConfig({ ...config, theme: mode })}
              className={`rounded-md px-4 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                config.theme === mode
                  ? dark
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-[#0F141C] shadow-xs'
                  : mutedCls
              }`}
            >
              {mode === 'light' ? '라이트 모드' : '다크 모드'}
            </button>
          ))}
        </div>
      </section>

      {/* Wallpaper */}
      <section>
        <div className="mb-1.5 font-semibold">바탕화면</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {WALLPAPERS.map((wp) => {
            const active = config.wallpaperId === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() =>
                  onUpdateConfig({
                    ...config,
                    wallpaperId: wp.id,
                    theme: wp.mode,
                  })
                }
                className={`overflow-hidden rounded-lg border text-left transition ${
                  active ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20' : borderCls
                }`}
              >
                <div className={`h-14 w-full ${wp.previewClass}`}>
                  {wp.image && (
                    <img
                      src={wp.image}
                      alt={wp.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="px-2 py-1.5 text-[11px] font-medium truncate">
                  {wp.label}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Runtime toggles */}
      <section>
        <div className="mb-1.5 font-semibold">호환 런타임 설정</div>
        <div className={`divide-y rounded-lg border ${borderCls} ${dark ? 'divide-white/10' : 'divide-[#E2E6EC]'}`}>
          {RUNTIME_ADAPTERS.map((adapter) => (
            <label
              key={adapter.id}
              className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2"
            >
              <div>
                <div className="font-medium">{adapter.name}</div>
                <div className={`text-[11px] ${mutedCls}`}>{adapter.extensions}</div>
              </div>
              <input
                type="checkbox"
                checked={config.runtimes[adapter.id]}
                onChange={() => toggleRuntime(adapter.id)}
                className="h-4 w-4 accent-[#1D4ED8]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Snapshot & reset */}
      <section className={`border-t pt-4 ${borderCls}`}>
        <div className="mb-2 font-semibold">컨테이너 스냅샷 및 초기화</div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportSnapshot}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 font-medium whitespace-nowrap ${btnCls}`}
          >
            <Download className="h-3.5 w-3.5" />
            스냅샷 저장 (.json)
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 font-medium whitespace-nowrap ${btnCls}`}
          >
            <Upload className="h-3.5 w-3.5" />
            스냅샷 불러오기
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportSnapshot(f);
              e.target.value = '';
            }}
          />
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 font-medium whitespace-nowrap text-red-600 ${borderCls}`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              공장 초기화
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="h-8 rounded-md bg-red-600 px-3 font-medium text-white whitespace-nowrap hover:bg-red-700"
              >
                초기화 확인
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className={`h-8 rounded-md border px-2.5 whitespace-nowrap ${btnCls}`}
              >
                취소
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
