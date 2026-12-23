import React, { useState } from 'react';
import { Check, Download, Play } from 'lucide-react';
import { AppId } from '../../../types/nextdoor';

interface StoreAppItem {
  id: string;
  name: string;
  category: string;
  developer: string;
  sizeLabel: string;
  description: string;
  launchAppId: AppId;
  preinstalled?: boolean;
}

const STORE_CATALOG: StoreAppItem[] = [
  {
    id: 'nd-chrome',
    name: 'NextDoor Chrome',
    category: '브라우저',
    developer: 'NextDoor Core',
    sizeLabel: '기본 설치됨',
    description: '멀티 탭, 북마크, 주소창, 내부 RAM 저장을 지원하는 기본 웹 브라우저입니다.',
    launchAppId: 'browser',
    preinstalled: true,
  },
  {
    id: 'nd-viewer',
    name: '만능 파일 뷰어',
    category: '파일·미디어',
    developer: 'NextDoor Core',
    sizeLabel: '기본 설치됨',
    description: '이미지, 오디오, 비디오, PDF, CSV, HTML, ZIP, 실행 파일, 헥스 뷰어를 통합 제공합니다.',
    launchAppId: 'viewer',
    preinstalled: true,
  },
  {
    id: 'nd-compat',
    name: '5종 호환 런타임 센터',
    category: '시스템',
    developer: 'NextDoor Compat Lab',
    sizeLabel: '기본 설치됨',
    description: 'Windows, Linux, Android, macOS, Web/WASM 패키지를 격리 관리합니다.',
    launchAppId: 'compat',
    preinstalled: true,
  },
  {
    id: 'nd-notes',
    name: 'NextDoor 메모장',
    category: '생산성',
    developer: 'NextDoor Core',
    sizeLabel: '기본 설치됨',
    description: '마크다운과 텍스트 문서를 가상 디스크(/Documents)에 바로 편집·저장합니다.',
    launchAppId: 'notes',
    preinstalled: true,
  },
  {
    id: 'nd-terminal',
    name: 'NextDoor 터미널',
    category: '개발 도구',
    developer: 'NextDoor POSIX',
    sizeLabel: '기본 설치됨',
    description: '파일 탐색, 시스템 사양 확인, 앱 실행을 키보드로 빠르게 처리하는 셸입니다.',
    launchAppId: 'terminal',
    preinstalled: true,
  },
  {
    id: 'nd-calc',
    name: '계산기',
    category: '유틸리티',
    developer: 'NextDoor Core',
    sizeLabel: '기본 설치됨',
    description: 'Windows 스타일의 깔끔하고 빠른 기본 계산기입니다.',
    launchAppId: 'calculator',
    preinstalled: true,
  },
  {
    id: 'nd-monitor',
    name: '작업 관리자',
    category: '시스템',
    developer: 'NextDoor Core',
    sizeLabel: '기본 설치됨',
    description: 'Windows 디스크 증가량(0B), RAM 사용량, 열린 창 상태를 실시간 확인합니다.',
    launchAppId: 'monitor',
    preinstalled: true,
  },
];

interface StoreAppProps {
  dark: boolean;
  onLaunchApp: (appId: AppId) => void;
  onRecordInstall: (name: string, content: string) => void;
}

export const StoreApp: React.FC<StoreAppProps> = ({
  dark,
  onLaunchApp,
  onRecordInstall,
}) => {
  const [filter, setFilter] = useState<'전체' | '브라우저' | '생산성' | '개발 도구' | '시스템'>('전체');
  const [toast, setToast] = useState<string | null>(null);

  const items =
    filter === '전체'
      ? STORE_CATALOG
      : STORE_CATALOG.filter((a) => a.category.includes(filter));

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const mutedCls = dark ? 'text-slate-400' : 'text-[#525D6D]';
  const cardBg = dark ? 'bg-white/[0.04]' : 'bg-[#F8FAFC]';

  const handleSaveShortcut = (item: StoreAppItem) => {
    onRecordInstall(
      `${item.id}.ndapp`,
      `NextDoor App Shortcut: ${item.name}\nCategory: ${item.category}\nNote: RAM 전용 저장 (Windows 디스크 0B)`
    );
    setToast(`${item.name} 바로가기를 /Downloads(RAM)에 저장했습니다.`);
    setTimeout(() => setToast(null), 2200);
  };

  return (
    <div className="flex h-full flex-col overflow-auto p-4 text-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold">NextDoor 앱 스토어</h3>
          <p className={`text-[11px] ${mutedCls}`}>
            Chrome 등 필수 앱이 기본 설치되어 있으며, 모든 작업은 Windows 용량을 건드리지 않습니다.
          </p>
        </div>

        <div className={`inline-flex rounded-lg p-1 ${dark ? 'bg-white/5' : 'bg-[#F1F5F9]'}`}>
          {(['전체', '브라우저', '생산성', '개발 도구', '시스템'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition ${
                filter === cat
                  ? dark
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-[#0F141C] shadow-xs'
                  : mutedCls
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="mb-3 rounded-lg bg-[#1D4ED8] px-3 py-2 text-center text-[11px] font-medium text-white">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.id} className={`flex flex-col justify-between rounded-xl border p-4 ${borderCls} ${cardBg}`}>
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-semibold">{item.name}</h4>
                  <p className={`mt-0.5 text-[11px] ${mutedCls}`}>
                    {item.developer} · {item.category}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] whitespace-nowrap">
                  <Check className="h-3 w-3" />
                  {item.sizeLabel}
                </span>
              </div>
              <p className={`mt-2 text-[11px] leading-relaxed ${mutedCls}`}>{item.description}</p>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleSaveShortcut(item)}
                className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap ${borderCls} hover:bg-slate-500/10`}
              >
                <Download className="h-3 w-3" />
                RAM 저장
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp(item.launchAppId)}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-[#1D4ED8] px-3 text-[11px] font-medium text-white whitespace-nowrap hover:bg-[#1E40AF]"
              >
                <Play className="h-3 w-3" />
                열기
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
