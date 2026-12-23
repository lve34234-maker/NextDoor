import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Globe,
  Folder,
  ShoppingBag,
  Layers,
  Terminal,
  FileText,
  Calculator,
  Activity,
  Settings,
  X,
  Minus,
  Square,
  Maximize2,
  Minimize2,
  Download,
  Power,
  Eye,
  Search,
  Wifi,
  Volume2,
  ShieldCheck,
  Sun,
  Moon,
  PanelLeft,
  PanelRight,
  HardDrive,
} from 'lucide-react';
import {
  AppId,
  ContainerConfig,
  OSWindowState,
  RuntimeLayerId,
  VFileNode,
} from '../../types/nextdoor';
import { WALLPAPERS, formatBytes } from '../../data/defaults';
import { FileInspectionResult, inspectRealFile } from '../../utils/fileInspector';
import { BrowserApp } from './apps/BrowserApp';
import { StoreApp } from './apps/StoreApp';
import { FileExplorerApp } from './apps/FileExplorerApp';
import { UniversalViewerApp } from './apps/UniversalViewerApp';
import { CompatCenterApp } from './apps/CompatCenterApp';
import { TerminalApp } from './apps/TerminalApp';
import { NotesApp } from './apps/NotesApp';
import { CalculatorApp } from './apps/CalculatorApp';
import { SystemMonitorApp } from './apps/SystemMonitorApp';
import { SettingsApp } from './apps/SettingsApp';

interface NextDoorOSProps {
  config: ContainerConfig;
  files: VFileNode[];
  onUpdateConfig: (next: ContainerConfig) => void;
  onCreateFolder: (parentPath: string, name: string) => void;
  onCreateFile: (
    parentPath: string,
    name: string,
    content: string,
    mimeType?: string,
    sizeBytes?: number,
    runtimeTag?: RuntimeLayerId
  ) => void;
  onSaveFile: (path: string, content: string) => void;
  onDeleteNode: (path: string) => void;
  onExportSnapshot: () => void;
  onImportSnapshot: (file: File) => void;
  onResetAll: () => void;
  onDownloadPortable: () => void;
  onExit: () => void;
}

const APP_META: Record<
  AppId,
  {
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    w: number;
    h: number;
  }
> = {
  browser: {
    label: 'NextDoor Chrome',
    shortLabel: 'Chrome',
    icon: Globe,
    accentClass: 'text-[#1D4ED8]',
    w: 780,
    h: 530,
  },
  files: {
    label: '파일 탐색기',
    shortLabel: '내 파일',
    icon: Folder,
    accentClass: 'text-[#D97706]',
    w: 650,
    h: 450,
  },
  store: {
    label: '앱 스토어',
    shortLabel: '스토어',
    icon: ShoppingBag,
    accentClass: 'text-[#0284C7]',
    w: 680,
    h: 480,
  },
  viewer: {
    label: '만능 파일 뷰어',
    shortLabel: '만능 뷰어',
    icon: Eye,
    accentClass: 'text-[#0F766E]',
    w: 720,
    h: 510,
  },
  compat: {
    label: '호환 센터',
    shortLabel: '호환 센터',
    icon: Layers,
    accentClass: 'text-[#1D4ED8]',
    w: 680,
    h: 490,
  },
  notes: {
    label: '메모장',
    shortLabel: '메모장',
    icon: FileText,
    accentClass: 'text-[#2563EB]',
    w: 540,
    h: 410,
  },
  terminal: {
    label: '터미널',
    shortLabel: '터미널',
    icon: Terminal,
    accentClass: 'text-[#334155]',
    w: 600,
    h: 390,
  },
  calculator: {
    label: '계산기',
    shortLabel: '계산기',
    icon: Calculator,
    accentClass: 'text-[#475569]',
    w: 320,
    h: 420,
  },
  monitor: {
    label: '작업 관리자',
    shortLabel: '작업 관리자',
    icon: Activity,
    accentClass: 'text-[#059669]',
    w: 560,
    h: 410,
  },
  settings: {
    label: '설정',
    shortLabel: '설정',
    icon: Settings,
    accentClass: 'text-[#475569]',
    w: 560,
    h: 460,
  },
};

const PINNED_TASKBAR_APPS: AppId[] = ['browser', 'files', 'store', 'viewer', 'terminal', 'settings'];

export const NextDoorOS: React.FC<NextDoorOSProps> = ({
  config,
  files,
  onUpdateConfig,
  onCreateFolder,
  onCreateFile,
  onSaveFile,
  onDeleteNode,
  onExportSnapshot,
  onImportSnapshot,
  onResetAll,
  onDownloadPortable,
  onExit,
}) => {
  const [bootProgress, setBootProgress] = useState(0);
  const [bootDone, setBootDone] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [startSearch, setStartSearch] = useState('');
  const [brightness, setBrightness] = useState(100);
  const [clockText, setClockText] = useState(() => ({
    time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    date: new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }),
  }));
  const [windows, setWindows] = useState<OSWindowState[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const zCounterRef = useRef(10);
  const desktopRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    winId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const dark = config.theme === 'dark';
  const wallpaper = useMemo(
    () => WALLPAPERS.find((w) => w.id === config.wallpaperId) || WALLPAPERS[0],
    [config.wallpaperId]
  );

  // Boot sequence — opens Chrome automatically like a ready-to-use Windows PC
  useEffect(() => {
    const t = window.setInterval(() => {
      setBootProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(t);
          window.setTimeout(() => {
            setBootDone(true);
            openApp('browser');
          }, 220);
          return 100;
        }
        return prev + 25;
      });
    }, 220);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clock
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setClockText({
        time: now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
        date: now.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }),
      });
    }, 10000);
    return () => window.clearInterval(timer);
  }, []);

  // Drag listeners
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current) return;
      const { winId, startX, startY, origX, origY } = dragRef.current;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      setWindows((prev) =>
        prev.map((w) =>
          w.id === winId
            ? {
                ...w,
                x: Math.max(0, origX + dx),
                y: Math.max(0, origY + dy),
              }
            : w
        )
      );
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const focusWindow = (winId: string) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === winId ? { ...w, zIndex: nextZ, minimized: false } : w))
    );
  };

  const openApp = (appId: AppId, payload?: OSWindowState['payload']) => {
    setStartOpen(false);
    setQuickOpen(false);
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;

    setWindows((prev) => {
      const existing = prev.find((w) => w.appId === appId);
      if (existing) {
        return prev.map((w) =>
          w.id === existing.id
            ? { ...w, minimized: false, zIndex: nextZ, payload: payload ?? w.payload }
            : w
        );
      }
      const meta = APP_META[appId];
      const offset = (prev.length % 5) * 26;
      const desktopW = desktopRef.current?.clientWidth || window.innerWidth;
      const desktopH = desktopRef.current?.clientHeight || window.innerHeight - 100;
      const width = Math.min(meta.w, Math.max(300, desktopW - 40));
      const height = Math.min(meta.h, Math.max(260, desktopH - 40));
      const startX = Math.max(16, Math.min(Math.round((desktopW - width) / 2) + offset - 20, desktopW - width - 16));
      const startY = Math.max(14, Math.min(28 + offset, desktopH - height - 16));
      return [
        ...prev,
        {
          id: `${appId}-${Date.now()}`,
          appId,
          title: meta.label,
          x: startX,
          y: startY,
          width,
          height,
          minimized: false,
          maximized: false,
          zIndex: nextZ,
          payload,
        },
      ];
    });
  };

  const closeWindow = (winId: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== winId));
  };

  const toggleMinimize = (winId: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === winId ? { ...w, minimized: !w.minimized } : w))
    );
  };

  const toggleMaximize = (winId: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === winId ? { ...w, maximized: !w.maximized } : w))
    );
    focusWindow(winId);
  };

  const snapWindow = (winId: string, side: 'left' | 'right') => {
    const desktopW = desktopRef.current?.clientWidth || window.innerWidth;
    const desktopH = desktopRef.current?.clientHeight || window.innerHeight - 100;
    const halfW = Math.floor(desktopW / 2);
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) =>
        w.id === winId
          ? {
              ...w,
              maximized: false,
              minimized: false,
              x: side === 'left' ? 0 : halfW,
              y: 0,
              width: halfW,
              height: desktopH,
              zIndex: nextZ,
            }
          : w
      )
    );
  };

  const toggleRuntime = (id: RuntimeLayerId) => {
    onUpdateConfig({
      ...config,
      runtimes: { ...config.runtimes, [id]: !config.runtimes[id] },
    });
  };

  const toggleTaskbarApp = (appId: AppId) => {
    const existing = windows.find((w) => w.appId === appId);
    if (!existing) {
      openApp(appId);
      return;
    }
    const maxZ = Math.max(...windows.map((w) => w.zIndex), 0);
    if (!existing.minimized && existing.zIndex === maxZ) {
      toggleMinimize(existing.id);
    } else {
      focusWindow(existing.id);
    }
  };

  const filteredApps = (Object.keys(APP_META) as AppId[]).filter((id) => {
    if (!startSearch.trim()) return true;
    const q = startSearch.toLowerCase();
    return (
      APP_META[id].label.toLowerCase().includes(q) ||
      APP_META[id].shortLabel.toLowerCase().includes(q) ||
      id.includes(q)
    );
  });

  const recentFiles = useMemo(
    () =>
      files
        .filter((f) => f.type === 'file' && (f.parentPath === '/Documents' || f.parentPath === '/Downloads'))
        .slice(0, 6),
    [files]
  );

  // Taskbar items: pinned + any open non-pinned apps
  const openExtraApps = windows
    .map((w) => w.appId)
    .filter((id, idx, arr) => !PINNED_TASKBAR_APPS.includes(id) && arr.indexOf(id) === idx);
  const taskbarApps = [...PINNED_TASKBAR_APPS, ...openExtraApps];

  const bootMessage =
    bootProgress < 35
      ? '단일 파일 컨테이너 영역 확보 중...'
      : bootProgress < 70
      ? 'NextDoor Chrome · 만능 뷰어 준비 중...'
      : bootProgress < 100
      ? '호환 런타임 및 RAM 격리 보호 활성화 중...'
      : '환영합니다';

  const outerPad = isFullscreen ? 'p-0' : 'p-2 sm:p-4';
  const frameRadius = isFullscreen ? 'rounded-none' : 'rounded-xl';
  const maxOpenZ = Math.max(...windows.filter((w) => !w.minimized).map((w) => w.zIndex), 0);

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-[#090D14]/90 backdrop-blur-sm ${outerPad}`}>
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden border border-white/15 bg-[#0F141C] shadow-2xl ${frameRadius} ${
          isFullscreen ? 'max-w-none' : 'max-w-[1420px] max-h-[880px]'
        }`}
      >
        {/* Host EXE Container Window Chrome */}
        <div className="flex h-9 shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-[#0F141C] px-4 text-[11px] text-slate-200">
          <div className="flex min-w-0 items-center gap-2">
            <span className="font-mono font-semibold text-white whitespace-nowrap">NextDoor.exe</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="truncate text-slate-400">
              {config.pcName} · {config.storageMode === 'ram-only' ? 'RAM 전용 (Windows 용량 0B)' : '컨테이너 고정 영역'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onDownloadPortable}
              className="hidden h-6 items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 text-[11px] font-medium text-slate-100 whitespace-nowrap transition hover:bg-white/10 sm:inline-flex"
            >
              <Download className="h-3 w-3" />
              단일 파일 다운로드
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-300 transition hover:bg-white/10 hover:text-white"
              aria-label={isFullscreen ? '창 크기 복원' : '전체 화면'}
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-slate-200 whitespace-nowrap transition hover:bg-red-600/80 hover:text-white"
              aria-label="EXE 종료"
            >
              <X className="h-3.5 w-3.5" />
              종료
            </button>
          </div>
        </div>

        {/* Boot Overlay — clean Windows 11-inspired boot */}
        {!bootDone && (
          <div className="absolute inset-x-0 top-9 bottom-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#0F141C] text-white">
            <div className="grid grid-cols-2 gap-1.5">
              <span className="h-4 w-4 rounded-[3px] bg-[#3B82F6]" />
              <span className="h-4 w-4 rounded-[3px] bg-[#2563EB]" />
              <span className="h-4 w-4 rounded-[3px] bg-[#2563EB]" />
              <span className="h-4 w-4 rounded-[3px] bg-[#1D4ED8]" />
            </div>
            <div className="font-display text-2xl font-bold tracking-tight">NextDoor</div>
            <div className="h-1 w-56 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-[#3B82F6] transition-all duration-200"
                style={{ width: `${bootProgress}%` }}
              />
            </div>
            <p className="text-xs text-slate-400">{bootMessage}</p>
            <button
              type="button"
              onClick={() => {
                setBootProgress(100);
                setBootDone(true);
                openApp('browser');
              }}
              className="mt-1 text-xs text-slate-400 underline-offset-4 hover:text-white hover:underline"
            >
              건너뛰기
            </button>
          </div>
        )}

        {/* Desktop Workspace */}
        <div
          ref={desktopRef}
          className={`relative flex-1 overflow-hidden ${wallpaper.previewClass}`}
          onClick={() => {
            setStartOpen(false);
            setQuickOpen(false);
          }}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault();
              setIsDraggingFile(true);
            }
          }}
          onDragLeave={(e) => {
            if (e.currentTarget === e.target) setIsDraggingFile(false);
          }}
          onDrop={async (e) => {
            if (!e.dataTransfer.files?.length) return;
            e.preventDefault();
            setIsDraggingFile(false);
            const dropped = e.dataTransfer.files[0];
            const inspected = await inspectRealFile(dropped);
            const storedContent =
              inspected.textContent !== undefined
                ? inspected.textContent
                : `[NextDoor 내부 저장 · Windows 디스크 비영향]\n파일명: ${inspected.name}\n감지 형식: ${inspected.detectedFormat}\n크기: ${inspected.sizeBytes} B\n매직 헤더: ${inspected.magicHex}\n\n${inspected.compatibilityNote}`;
            onCreateFile(
              '/Downloads',
              dropped.name,
              storedContent,
              inspected.mimeType,
              inspected.sizeBytes,
              inspected.runtime
            );
            openApp('viewer', { inspectedFile: inspected });
          }}
        >
          {/* Dimmer for Quick Settings Brightness Control */}
          <div
            className="pointer-events-none absolute inset-0 z-[997] bg-black transition-opacity duration-150"
            style={{ opacity: Math.max(0, (100 - brightness) * 0.0065) }}
          />

          {isDraggingFile && (
            <div className="pointer-events-none absolute inset-4 z-[998] flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#3B82F6] bg-[#0F141C]/75 text-white backdrop-blur-sm">
              <div className="font-display text-lg font-semibold">모든 파일을 이곳에 놓아 열기</div>
              <div className="mt-1 text-xs text-slate-300">
                {config.storageMode === 'ram-only'
                  ? '휘발성 RAM(/Downloads)에만 보관되어 Windows 용량을 쓰지 않습니다.'
                  : 'NextDoor 컨테이너 내부(/Downloads)에만 격리 보관됩니다.'}
              </div>
            </div>
          )}

          {wallpaper.image && (
            <img
              src={wallpaper.image}
              alt="NextDoor 바탕화면"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          )}

          <div
            className={`pointer-events-none absolute inset-0 ${
              dark ? 'bg-black/20' : 'bg-white/10'
            }`}
          />

          {/* Desktop Icons (Windows-style vertical grid) */}
          <div className="relative z-10 grid w-fit grid-flow-col grid-rows-5 gap-1.5 p-3 sm:p-4">
            {(Object.keys(APP_META) as AppId[]).map((appId) => {
              const Icon = APP_META[appId].icon;
              return (
                <button
                  key={appId}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openApp(appId);
                  }}
                  className={`flex w-[80px] flex-col items-center gap-1 rounded-lg px-1 py-2 text-center transition ${
                    dark
                      ? 'text-white hover:bg-white/12'
                      : 'text-[#0F141C] hover:bg-white/55'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-xs backdrop-blur-md ${
                      dark
                        ? 'border-white/15 bg-[#161C26]/85 text-[#60A5FA]'
                        : `border-white/70 bg-white/85 ${APP_META[appId].accentClass}`
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`text-[11px] font-medium leading-tight ${
                      dark
                        ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                        : 'drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]'
                    }`}
                  >
                    {APP_META[appId].shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Open Windows */}
          {windows.map((win) => {
            if (win.minimized) return null;
            const winStyle: React.CSSProperties = win.maximized
              ? { top: 0, left: 0, right: 0, bottom: 0, zIndex: win.zIndex }
              : {
                  top: win.y,
                  left: win.x,
                  width: win.width,
                  height: win.height,
                  zIndex: win.zIndex,
                };
            const isFocused = win.zIndex === maxOpenZ;
            const WinIcon = APP_META[win.appId].icon;
            return (
              <div
                key={win.id}
                style={winStyle}
                onMouseDown={() => focusWindow(win.id)}
                onClick={(e) => e.stopPropagation()}
                className={`absolute flex flex-col overflow-hidden border transition-shadow ${
                  win.maximized ? 'rounded-none' : 'rounded-xl'
                } ${isFocused ? 'shadow-2xl' : 'shadow-lg opacity-[0.98]'} ${
                  dark
                    ? 'border-white/15 bg-[#1A202C] text-slate-100'
                    : 'border-[#D0D7E2] bg-white text-[#0F141C]'
                }`}
              >
                {/* Windows 11-style Title Bar with 1-Click Snap Controls */}
                <div
                  onMouseDown={(e) => {
                    if (win.maximized) return;
                    if ((e.target as HTMLElement).closest('button')) return;
                    focusWindow(win.id);
                    dragRef.current = {
                      winId: win.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: win.x,
                      origY: win.y,
                    };
                  }}
                  onDoubleClick={() => toggleMaximize(win.id)}
                  className={`flex h-9 shrink-0 cursor-move items-center justify-between border-b px-3 text-xs font-medium select-none ${
                    dark
                      ? 'border-white/10 bg-[#141A24]'
                      : 'border-[#E6EAF0] bg-[#F3F5F8]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <WinIcon className={`h-3.5 w-3.5 shrink-0 ${dark ? 'text-[#60A5FA]' : APP_META[win.appId].accentClass}`} />
                    <span className="truncate">{win.title}</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => snapWindow(win.id, 'left')}
                      title="좌측 절반으로 맞춤"
                      className={`hidden h-6 w-7 items-center justify-center rounded transition sm:inline-flex ${
                        dark ? 'hover:bg-white/10 text-slate-400 hover:text-white' : 'hover:bg-slate-200/80 text-slate-500'
                      }`}
                      aria-label="좌측 분할"
                    >
                      <PanelLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => snapWindow(win.id, 'right')}
                      title="우측 절반으로 맞춤"
                      className={`hidden h-6 w-7 items-center justify-center rounded transition sm:inline-flex ${
                        dark ? 'hover:bg-white/10 text-slate-400 hover:text-white' : 'hover:bg-slate-200/80 text-slate-500'
                      }`}
                      aria-label="우측 분할"
                    >
                      <PanelRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleMinimize(win.id)}
                      className={`inline-flex h-6 w-7 items-center justify-center rounded transition ${
                        dark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-200/80 text-slate-600'
                      }`}
                      aria-label="최소화"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleMaximize(win.id)}
                      className={`inline-flex h-6 w-7 items-center justify-center rounded transition ${
                        dark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-200/80 text-slate-600'
                      }`}
                      aria-label="최대화"
                    >
                      <Square className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => closeWindow(win.id)}
                      className="inline-flex h-6 w-7 items-center justify-center rounded text-slate-500 transition hover:bg-[#C42B1C] hover:text-white"
                      aria-label="닫기"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* App Content */}
                <div className="flex-1 overflow-hidden">
                  {win.appId === 'browser' && (
                    <BrowserApp
                      dark={dark}
                      storageMode={config.storageMode}
                      onSaveInternalDownload={(name, content) =>
                        onCreateFile('/Downloads', name, content, 'text/html')
                      }
                      onLaunchApp={(appId) => openApp(appId)}
                    />
                  )}
                  {win.appId === 'store' && (
                    <StoreApp
                      dark={dark}
                      onLaunchApp={(appId) => openApp(appId)}
                      onRecordInstall={(name, content) =>
                        onCreateFile('/Downloads', name, content, 'text/plain')
                      }
                    />
                  )}
                  {win.appId === 'files' && (
                    <FileExplorerApp
                      files={files}
                      dark={dark}
                      onCreateFolder={onCreateFolder}
                      onCreateFile={onCreateFile}
                      onDeleteNode={onDeleteNode}
                      onOpenFileInNotes={(filePath) => openApp('notes', { filePath })}
                      onOpenInViewer={(inspectedFile: FileInspectionResult) =>
                        openApp('viewer', { inspectedFile })
                      }
                      onInspectInCompat={(inspectFile) => openApp('compat', { inspectFile })}
                    />
                  )}
                  {win.appId === 'viewer' && (
                    <UniversalViewerApp
                      initialItem={win.payload?.inspectedFile}
                      dark={dark}
                      onSaveTextToDisk={(name, content) =>
                        onCreateFile('/Downloads', name, content, 'text/plain')
                      }
                    />
                  )}
                  {win.appId === 'compat' && (
                    <CompatCenterApp
                      config={config}
                      dark={dark}
                      initialInspect={win.payload?.inspectFile}
                      onLaunchApp={(appId) => openApp(appId)}
                      onOpenInViewer={(inspectedFile: FileInspectionResult) =>
                        openApp('viewer', { inspectedFile })
                      }
                      onToggleRuntime={toggleRuntime}
                    />
                  )}
                  {win.appId === 'terminal' && (
                    <TerminalApp
                      config={config}
                      files={files}
                      onCreateFile={onCreateFile}
                      onCreateFolder={onCreateFolder}
                      onDeleteNode={onDeleteNode}
                      onLaunchApp={(appId) => openApp(appId)}
                      onExportSnapshot={onExportSnapshot}
                      onExitOS={onExit}
                    />
                  )}
                  {win.appId === 'notes' && (
                    <NotesApp
                      files={files}
                      dark={dark}
                      initialPath={win.payload?.filePath}
                      onSaveFile={onSaveFile}
                      onCreateFile={onCreateFile}
                    />
                  )}
                  {win.appId === 'calculator' && <CalculatorApp dark={dark} />}
                  {win.appId === 'monitor' && (
                    <SystemMonitorApp
                      config={config}
                      files={files}
                      openWindowCount={windows.length}
                      dark={dark}
                    />
                  )}
                  {win.appId === 'settings' && (
                    <SettingsApp
                      config={config}
                      dark={dark}
                      onUpdateConfig={onUpdateConfig}
                      onExportSnapshot={onExportSnapshot}
                      onImportSnapshot={onImportSnapshot}
                      onResetAll={onResetAll}
                    />
                  )}
                </div>
              </div>
            );
          })}

          {/* Centered Windows 11-style Start Menu */}
          {startOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute bottom-3 left-1/2 z-[999] flex w-[min(92vw,540px)] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-2xl ${
                dark
                  ? 'border-white/15 bg-[#1B2230]/92 text-slate-100'
                  : 'border-[#CBD5E1]/90 bg-[#F3F6FA]/92 text-[#0F141C]'
              }`}
            >
              <div className="p-5 pb-3">
                {/* Search bar */}
                <div
                  className={`flex h-10 items-center gap-2.5 rounded-full border px-4 text-xs ${
                    dark
                      ? 'border-white/15 bg-[#111621] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#0F141C]'
                  }`}
                >
                  <Search className="h-4 w-4 text-[#1D4ED8]" />
                  <input
                    type="text"
                    autoFocus
                    value={startSearch}
                    onChange={(e) => setStartSearch(e.target.value)}
                    placeholder="앱, 파일, 설정 검색..."
                    className="w-full bg-transparent outline-none"
                  />
                </div>

                {/* Pinned Grid */}
                <div className="mt-5 mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold">고정됨 (기본 설치 완료)</span>
                  <button
                    type="button"
                    onClick={() => openApp('store')}
                    className="text-[11px] font-medium text-[#1D4ED8] hover:underline"
                  >
                    스토어 열기
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {filteredApps.map((appId) => {
                    const Icon = APP_META[appId].icon;
                    return (
                      <button
                        key={appId}
                        type="button"
                        onClick={() => openApp(appId)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl px-1.5 py-2.5 text-center transition ${
                          dark ? 'hover:bg-white/10' : 'hover:bg-white/80'
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                            dark
                              ? 'border-white/10 bg-[#111621] text-[#60A5FA]'
                              : `border-[#E2E6EC] bg-white ${APP_META[appId].accentClass}`
                          }`}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </div>
                        <span className="w-full truncate text-[11px] font-medium">
                          {APP_META[appId].shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Recommended Recent Files */}
                {recentFiles.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-2 px-1 text-xs font-semibold">권장 / 최근 파일</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {recentFiles.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => openApp('notes', { filePath: f.path })}
                          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                            dark ? 'hover:bg-white/10' : 'hover:bg-white/80'
                          }`}
                        >
                          <FileText className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-medium">{f.name}</div>
                            <div className={`truncate text-[10px] ${dark ? 'text-slate-400' : 'text-[#525D6D]'}`}>
                              {f.parentPath} · {formatBytes(f.sizeBytes)}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Start Menu Footer */}
              <div
                className={`flex items-center justify-between border-t px-5 py-3 text-xs ${
                  dark ? 'border-white/10 bg-[#121822]/90' : 'border-[#DCE2EB] bg-[#E8EEF5]/80'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1D4ED8] text-[11px] font-bold text-white">
                    ND
                  </div>
                  <div>
                    <div className="font-semibold leading-tight">{config.pcName}</div>
                    <div className={`text-[10px] ${dark ? 'text-slate-400' : 'text-[#525D6D]'}`}>
                      {config.storageMode === 'ram-only' ? 'RAM 전용 · 디스크 0B' : '고정 컨테이너'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-red-600 transition hover:bg-red-500/10"
                >
                  <Power className="h-3.5 w-3.5" />
                  종료
                </button>
              </div>
            </div>
          )}

          {/* Windows 11-style Quick Settings Flyout */}
          {quickOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute right-3 bottom-3 z-[999] w-80 rounded-2xl border p-4 shadow-2xl backdrop-blur-2xl ${
                dark
                  ? 'border-white/15 bg-[#1B2230]/94 text-slate-100'
                  : 'border-[#CBD5E1]/90 bg-[#F3F6FA]/94 text-[#0F141C]'
              }`}
            >
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      ...config,
                      storageMode: config.storageMode === 'ram-only' ? 'container-fixed' : 'ram-only',
                    })
                  }
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left text-xs transition ${
                    config.storageMode === 'ram-only'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : dark
                      ? 'border-white/10 bg-white/5 text-slate-200'
                      : 'border-[#D4DAE4] bg-white text-[#0F141C]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span className="font-semibold">RAM 전용 보호</span>
                  <span className="text-[10px] opacity-80">
                    {config.storageMode === 'ram-only' ? 'Windows 디스크 0B' : '고정 컨테이너'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      ...config,
                      theme: dark ? 'light' : 'dark',
                      wallpaperId: dark ? 'glass-light' : 'monolith-dark',
                    })
                  }
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left text-xs transition ${
                    dark
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#D4DAE4] bg-white text-[#0F141C]'
                  }`}
                >
                  {dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  <span className="font-semibold">{dark ? '다크 모드' : '라이트 모드'}</span>
                  <span className="text-[10px] opacity-80">화면 테마 전환</span>
                </button>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium">화면 밝기</span>
                  <span className="font-mono tabular-nums">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8]"
                  aria-label="화면 밝기"
                />
              </div>

              <div
                className={`mt-4 flex items-center justify-between border-t pt-3 text-xs ${
                  dark ? 'border-white/10' : 'border-[#DCE2EB]'
                }`}
              >
                <button
                  type="button"
                  onClick={onExportSnapshot}
                  className="font-medium text-[#1D4ED8] hover:underline"
                >
                  스냅샷 백업
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    openApp('settings');
                  }}
                  className={`hover:underline ${dark ? 'text-slate-300' : 'text-[#525D6D]'}`}
                >
                  모든 설정
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Centered Windows 11-style Translucent Taskbar */}
        <div
          className={`relative flex h-12 shrink-0 items-center justify-between border-t px-3 backdrop-blur-xl ${
            dark
              ? 'border-white/10 bg-[#141A24]/95 text-slate-200'
              : 'border-[#DCE2EB] bg-[#EDF1F6]/95 text-[#0F141C]'
          }`}
        >
          {/* Left: Storage Protection Pill (Better than Windows) */}
          <button
            type="button"
            onClick={() => openApp('monitor')}
            className={`hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition sm:inline-flex ${
              dark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-white/70 text-[#475569]'
            }`}
          >
            <HardDrive className="h-3.5 w-3.5 text-[#1D4ED8]" />
            <span>{config.storageMode === 'ram-only' ? '디스크 0B' : '고정 컨테이너'}</span>
          </button>

          {/* Center: Windows 4-Pane Start Button + Pinned Chrome & Apps */}
          <div className="mx-auto flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setStartOpen((v) => !v);
                setQuickOpen(false);
              }}
              aria-label="시작 메뉴"
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                startOpen
                  ? dark
                    ? 'bg-white/15'
                    : 'bg-white shadow-xs'
                  : dark
                  ? 'hover:bg-white/10'
                  : 'hover:bg-white/70'
              }`}
            >
              <span className="grid grid-cols-2 gap-[2px]">
                <span className="h-[7px] w-[7px] rounded-[1px] bg-[#1D4ED8]" />
                <span className="h-[7px] w-[7px] rounded-[1px] bg-[#2563EB]" />
                <span className="h-[7px] w-[7px] rounded-[1px] bg-[#2563EB]" />
                <span className="h-[7px] w-[7px] rounded-[1px] bg-[#3B82F6]" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStartOpen(true);
                setQuickOpen(false);
              }}
              aria-label="검색"
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                dark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-white/70 text-[#475569]'
              }`}
            >
              <Search className="h-4 w-4" />
            </button>

            {taskbarApps.map((appId) => {
              const Icon = APP_META[appId].icon;
              const win = windows.find((w) => w.appId === appId);
              const isOpen = Boolean(win);
              const isActive = Boolean(win && !win.minimized && win.zIndex === maxOpenZ);
              return (
                <button
                  key={appId}
                  type="button"
                  onClick={() => toggleTaskbarApp(appId)}
                  title={APP_META[appId].label}
                  className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                    isActive
                      ? dark
                        ? 'bg-white/15'
                        : 'bg-white shadow-xs'
                      : dark
                      ? 'hover:bg-white/10'
                      : 'hover:bg-white/70'
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 ${
                      dark ? 'text-[#60A5FA]' : APP_META[appId].accentClass
                    }`}
                  />
                  {isOpen && (
                    <span
                      className={`absolute bottom-[3px] h-[3px] rounded-full transition-all ${
                        isActive ? 'w-4 bg-[#1D4ED8]' : 'w-1.5 bg-slate-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Quick Settings Tray + 2-Line Clock */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setQuickOpen((v) => !v);
                setStartOpen(false);
              }}
              aria-label="빠른 설정"
              className={`hidden h-9 items-center gap-1.5 rounded-lg px-2 transition sm:inline-flex ${
                quickOpen
                  ? dark
                    ? 'bg-white/15'
                    : 'bg-white shadow-xs'
                  : dark
                  ? 'hover:bg-white/10'
                  : 'hover:bg-white/70'
              }`}
            >
              <Wifi className="h-3.5 w-3.5" />
              <Volume2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setQuickOpen((v) => !v);
                setStartOpen(false);
              }}
              className={`flex h-9 flex-col items-end justify-center rounded-lg px-2 font-mono text-[10px] leading-tight tabular-nums transition ${
                dark ? 'hover:bg-white/10' : 'hover:bg-white/70'
              }`}
            >
              <span>{clockText.time}</span>
              <span className={dark ? 'text-slate-400' : 'text-[#525D6D]'}>{clockText.date}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
