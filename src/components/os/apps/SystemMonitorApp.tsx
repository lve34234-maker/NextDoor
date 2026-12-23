import React from 'react';
import { ContainerConfig, VFileNode } from '../../../types/nextdoor';
import { formatBytes } from '../../../data/defaults';

interface SystemMonitorAppProps {
  config: ContainerConfig;
  files: VFileNode[];
  openWindowCount: number;
  dark: boolean;
}

export const SystemMonitorApp: React.FC<SystemMonitorAppProps> = ({
  config,
  files,
  openWindowCount,
  dark,
}) => {
  const realTextBytes = files.reduce(
    (acc, f) => acc + (f.type === 'file' ? new Blob([f.content || '']).size : 0),
    0
  );
  const declaredFileBytes = files.reduce(
    (acc, f) => acc + (f.type === 'file' ? f.sizeBytes : 0),
    0
  );
  const storageLimitBytes = config.storageGb * 1024 * 1024 * 1024;
  const activeRuntimeCount = Object.values(config.runtimes).filter(Boolean).length;
  const isRamOnly = config.storageMode === 'ram-only';
  const downloadsCount = files.filter((f) => f.parentPath === '/Downloads' && f.type === 'file').length;

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const mutedCls = dark ? 'text-slate-400' : 'text-[#525D6D]';
  const surfaceCls = dark ? 'bg-white/[0.04]' : 'bg-[#F8FAFC]';

  return (
    <div className="flex h-full flex-col gap-4 overflow-auto p-4 text-xs">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className={`rounded-lg border p-3 ${borderCls} ${surfaceCls}`}>
          <div className={`text-[11px] ${mutedCls}`}>Windows 디스크 증가</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1D4ED8]">
            {isRamOnly ? '0 B' : formatBytes(realTextBytes)}
          </div>
        </div>
        <div className={`rounded-lg border p-3 ${borderCls} ${surfaceCls}`}>
          <div className={`text-[11px] ${mutedCls}`}>세션 메모리 사용</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
            {formatBytes(realTextBytes)}
          </div>
        </div>
        <div className={`rounded-lg border p-3 ${borderCls} ${surfaceCls}`}>
          <div className={`text-[11px] ${mutedCls}`}>내부 다운로드 항목</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
            {downloadsCount}개
          </div>
        </div>
        <div className={`rounded-lg border p-3 ${borderCls} ${surfaceCls}`}>
          <div className={`text-[11px] ${mutedCls}`}>호환 런타임 / 창</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums">
            {activeRuntimeCount}종 / {openWindowCount}개
          </div>
        </div>
      </div>

      <div>
        <h4 className="mb-2 font-semibold">Windows 용량 보호 및 격리 점검</h4>
        <div className={`overflow-hidden rounded-lg border ${borderCls}`}>
          <table className="w-full text-left text-xs">
            <tbody className={`divide-y ${dark ? 'divide-white/10' : 'divide-[#E2E6EC]'}`}>
              <tr>
                <td className={`px-3 py-2.5 ${mutedCls}`}>현재 저장 격리 모드</td>
                <td className="px-3 py-2.5 text-right font-semibold">
                  {isRamOnly ? 'RAM 전용 (디스크 기록 없음)' : '컨테이너 고정 영역'}
                </td>
              </tr>
              <tr>
                <td className={`px-3 py-2.5 ${mutedCls}`}>Windows C:\ Downloads 폴더 쓰기</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">차단됨 (0건)</td>
              </tr>
              <tr>
                <td className={`px-3 py-2.5 ${mutedCls}`}>호스트 레지스트리 쓰기</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">0건 (비활성)</td>
              </tr>
              <tr>
                <td className={`px-3 py-2.5 ${mutedCls}`}>가상 디스크 총 항목</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">{files.length}개</td>
              </tr>
              <tr>
                <td className={`px-3 py-2.5 ${mutedCls}`}>참조 파일 크기 / 할당 한도</td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                  {formatBytes(declaredFileBytes)} / {formatBytes(storageLimitBytes)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
        {isRamOnly
          ? 'RAM 전용 모드에서는 NextDoor 안에서 열거나 내려받은 모든 파일이 휘발성 메모리(/Downloads)에만 유지됩니다. Windows 실제 드라이브에 저장되지 않으며, 창을 닫으면 즉시 비워집니다.'
          : '컨테이너 고정 영역 모드에서는 파일이 Windows 일반 폴더나 레지스트리가 아닌 격리된 컨테이너 영역에만 저장됩니다. 언제든 설정에서 RAM 전용 모드로 전환할 수 있습니다.'}
      </p>
    </div>
  );
};
