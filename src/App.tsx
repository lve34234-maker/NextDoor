/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ArrowRight, Download, Play } from 'lucide-react';
import {
  ContainerConfig,
  PortableSnapshot,
  RuntimeLayerId,
  VFileNode,
} from './types/nextdoor';
import {
  ASSETS,
  DEFAULT_CONFIG,
  RUNTIME_ADAPTERS,
  STORAGE_KEY_CONFIG,
  STORAGE_KEY_FILES,
  createInitialFiles,
} from './data/defaults';
import {
  WsbOptions,
  buildExePackagingSpec,
  buildStandaloneHtmlContainer,
  buildWindowsSandboxWsb,
  triggerFileDownload,
} from './utils/portableBuilder';
import { NextDoorOS } from './components/os/NextDoorOS';
import { ArchitectureSection } from './components/landing/ArchitectureSection';
import { DownloadConfigurator } from './components/landing/DownloadConfigurator';

export default function App() {
  const [config, setConfig] = useState<ContainerConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
      return saved ? { ...DEFAULT_CONFIG, ...(JSON.parse(saved) as Partial<ContainerConfig>) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  });

  const [files, setFiles] = useState<VFileNode[]>(() => {
    try {
      const savedCfg = localStorage.getItem(STORAGE_KEY_CONFIG);
      const parsedCfg = savedCfg ? (JSON.parse(savedCfg) as Partial<ContainerConfig>) : null;
      if (!parsedCfg || (parsedCfg.storageMode ?? 'ram-only') === 'ram-only') {
        return createInitialFiles();
      }
      const saved = localStorage.getItem(STORAGE_KEY_FILES);
      return saved ? (JSON.parse(saved) as VFileNode[]) : createInitialFiles();
    } catch {
      return createInitialFiles();
    }
  });

  const [osRunning, setOsRunning] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
    } catch {
      // ignore quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      if (config.storageMode === 'ram-only') {
        localStorage.removeItem(STORAGE_KEY_FILES);
        return;
      }
      localStorage.setItem(STORAGE_KEY_FILES, JSON.stringify(files));
    } catch {
      // ignore quota errors
    }
  }, [files, config.storageMode]);

  const handleCreateFolder = (parentPath: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const fullPath = parentPath === '/' ? `/${clean}` : `${parentPath}/${clean}`;
    setFiles((prev) => {
      if (prev.some((f) => f.path === fullPath)) return prev;
      return [
        ...prev,
        {
          id: `dir-${Date.now()}`,
          name: clean,
          path: fullPath,
          parentPath,
          type: 'folder',
          sizeBytes: 0,
          updatedAt: new Date().toISOString(),
        },
      ];
    });
  };

  const handleCreateFile = (
    parentPath: string,
    name: string,
    content: string,
    mimeType = 'text/plain',
    sizeBytes?: number,
    runtimeTag?: RuntimeLayerId
  ) => {
    const clean = name.trim();
    if (!clean) return;
    const fullPath = parentPath === '/' ? `/${clean}` : `${parentPath}/${clean}`;
    setFiles((prev) => {
      const existingIdx = prev.findIndex((f) => f.path === fullPath);
      const nextNode: VFileNode = {
        id: existingIdx >= 0 ? prev[existingIdx].id : `file-${Date.now()}`,
        name: clean,
        path: fullPath,
        parentPath,
        type: 'file',
        content,
        mimeType,
        runtimeTag,
        sizeBytes: sizeBytes ?? new Blob([content]).size,
        updatedAt: new Date().toISOString(),
      };
      if (existingIdx >= 0) {
        const clone = [...prev];
        clone[existingIdx] = nextNode;
        return clone;
      }
      return [...prev, nextNode];
    });
  };

  const handleSaveFile = (path: string, content: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.path === path
          ? {
              ...f,
              content,
              sizeBytes: new Blob([content]).size,
              updatedAt: new Date().toISOString(),
            }
          : f
      )
    );
  };

  const handleDeleteNode = (targetPath: string) => {
    setFiles((prev) =>
      prev.filter(
        (f) => f.path !== targetPath && !f.path.startsWith(`${targetPath}/`)
      )
    );
  };

  const handleExportSnapshot = () => {
    const snapshot: PortableSnapshot = {
      format: 'nextdoor-container-snapshot',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      config,
      files,
    };
    const safeName = config.pcName.trim().replace(/[^a-zA-Z0-9가-힣-_]/g, '') || 'NextDoor-PC';
    triggerFileDownload(
      `${safeName}-snapshot.json`,
      JSON.stringify(snapshot, null, 2),
      'application/json'
    );
  };

  const handleImportSnapshot = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PortableSnapshot;
      if (parsed.format === 'nextdoor-container-snapshot' && parsed.config && Array.isArray(parsed.files)) {
        setConfig(parsed.config);
        setFiles(parsed.files);
      }
    } catch {
      // ignore invalid snapshot format
    }
  };

  const handleResetAll = () => {
    setConfig(DEFAULT_CONFIG);
    setFiles(createInitialFiles());
  };

  const handleDownloadPortable = () => {
    const safeName = config.pcName.trim().replace(/[^a-zA-Z0-9가-힣-_]/g, '') || 'NextDoor-PC';
    const html = buildStandaloneHtmlContainer(config, files);
    triggerFileDownload(`${safeName}.html`, html, 'text/html;charset=utf-8');
  };

  const handleDownloadWsb = (options: WsbOptions) => {
    const safeName = config.pcName.trim().replace(/[^a-zA-Z0-9가-힣-_]/g, '') || 'NextDoor-PC';
    const wsb = buildWindowsSandboxWsb(config, options);
    triggerFileDownload(`${safeName}-Sandbox.wsb`, wsb, 'application/xml;charset=utf-8');
  };

  const handleDownloadSpec = () => {
    const safeName = config.pcName.trim().replace(/[^a-zA-Z0-9가-힣-_]/g, '') || 'NextDoor-PC';
    const spec = buildExePackagingSpec(config, files);
    triggerFileDownload(`${safeName}-build-spec.json`, spec, 'application/json');
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#0F141C]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-[#E2E6EC] bg-[#F5F6F8]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#0F141C] whitespace-nowrap shrink-0"
          >
            NextDoor
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#525D6D] md:flex">
            <a href="#overview" className="whitespace-nowrap shrink-0 transition hover:text-[#0F141C]">
              개요
            </a>
            <a href="#compatibility" className="whitespace-nowrap shrink-0 transition hover:text-[#0F141C]">
              호환성
            </a>
            <a href="#architecture" className="whitespace-nowrap shrink-0 transition hover:text-[#0F141C]">
              아키텍처
            </a>
            <a href="#download" className="whitespace-nowrap shrink-0 transition hover:text-[#0F141C]">
              다운로드
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setOsRunning(true)}
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8] px-4 text-xs font-semibold text-white whitespace-nowrap transition hover:bg-[#1E40AF]"
          >
            EXE 실행하기
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section id="overview" className="mx-auto max-w-[1200px] px-6 pt-14 pb-12 lg:pt-20 lg:pb-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-sm font-medium text-[#1D4ED8]">단일 파일 포터블 OS</p>
              <h1 className="mt-3 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.12] tracking-tight text-[#0F141C] text-balance">
                노트북 안의 또 다른 PC, 넥스트도어
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-[#525D6D]">
                실행 파일 하나를 열면 노트북의 기존 운영체제를 전혀 건드리지 않고, 완전히 독립된 넥스트도어(NextDoor) 운영체제가 그 파일 안에서 바로 켜집니다.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#download"
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 text-sm font-semibold text-white whitespace-nowrap transition hover:bg-[#1E40AF]"
                >
                  <Download className="h-4 w-4" />
                  단일 파일 다운로드
                </a>
                <button
                  type="button"
                  onClick={() => setOsRunning(true)}
                  className="inline-flex h-12 items-center gap-1.5 px-2 text-sm font-semibold text-[#0F141C] underline-offset-4 whitespace-nowrap transition hover:text-[#1D4ED8] hover:underline"
                >
                  <Play className="h-4 w-4 text-[#1D4ED8]" />
                  브라우저에서 바로 실행
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#525D6D]">
                <span>모든 파일 형식 뷰어 내장</span>
                <span aria-hidden="true">·</span>
                <span>RAM 전용 모드 시 Windows 용량 0B</span>
                <span aria-hidden="true">·</span>
                <span>5종 호환 런타임</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <button
                type="button"
                onClick={() => setOsRunning(true)}
                className="group relative block h-full min-h-[300px] w-full overflow-hidden rounded-2xl border border-[#E2E6EC] bg-[#E8ECF2] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <img
                  src={ASSETS.heroLaptop}
                  alt="노트북 화면 안에서 실행되는 NextDoor 운영체제"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-6 text-white">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-white/80">NextDoor.exe 실시간 컨테이너</p>
                      <p className="mt-1 font-display text-lg font-semibold">클릭해서 바로 부팅하기</p>
                    </div>
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0F141C] transition group-hover:bg-[#1D4ED8] group-hover:text-white">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* 4-Column Full-Width Specs Row */}
          <div className="mt-12 grid grid-cols-2 divide-y divide-[#E2E6EC] border-y border-[#E2E6EC] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="py-6 sm:pr-6">
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F141C]">1개</div>
              <div className="mt-1 text-xs text-[#525D6D]">단일 실행 컨테이너 파일</div>
            </div>
            <div className="py-6 sm:px-6">
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F141C]">0 bytes</div>
              <div className="mt-1 text-xs text-[#525D6D]">호스트 시스템 폴더 변경량</div>
            </div>
            <div className="py-6 sm:px-6">
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F141C]">5종</div>
              <div className="mt-1 text-xs text-[#525D6D]">지원 호환 런타임 계층</div>
            </div>
            <div className="py-6 sm:pl-6">
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F141C]">100%</div>
              <div className="mt-1 text-xs text-[#525D6D]">컨테이너 내부 격리 실행</div>
            </div>
          </div>
        </section>

        {/* Asymmetric Bento Grid: Compatibility & Core Capabilities */}
        <section id="compatibility" className="mx-auto max-w-[1200px] px-6 py-16 lg:py-20">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-medium text-[#1D4ED8]">호환성과 격리</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F141C] text-balance sm:text-4xl">
              어떤 환경의 앱이든 하나의 데스크톱 안으로
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Wide Bento Card: Universal Compatibility Table */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E2E6EC] bg-white p-8 lg:col-span-2">
              <div>
                <h3 className="font-display text-xl font-bold text-[#0F141C]">
                  모든 파일 호환 · 5종 통합 런타임
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#525D6D]">
                  이미지, 오디오, 비디오, PDF, CSV 표, 소스 코드, HTML, ZIP/DOCX/APK 압축 내부 목록, 실행 패키지(.exe, .deb, .dmg, .wasm) 및 알 수 없는 바이너리까지 바탕화면에 끌어다 놓으면 만능 뷰어가 바로 엽니다.
                </p>

                <div className="mt-6 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E6EC] text-xs font-medium text-[#525D6D]">
                        <th className="py-2.5 pr-4">플랫폼</th>
                        <th className="py-2.5 pr-4">지원 확장자</th>
                        <th className="py-2.5">격리 방식</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF1F5]">
                      {RUNTIME_ADAPTERS.map((rt) => (
                        <tr key={rt.id}>
                          <td className="py-3 pr-4 font-medium text-[#0F141C] whitespace-nowrap">
                            {rt.name.replace(' 호환 레이어', '').replace(' 런타임', '')}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-[#525D6D] whitespace-nowrap">
                            {rt.extensions}
                          </td>
                          <td className="py-3 text-xs text-[#525D6D] whitespace-nowrap">
                            {rt.statusNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Narrow Bento Card: Container Cube Visual */}
            <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E6EC] bg-white">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECEFF4]">
                <img
                  src={ASSETS.containerCube}
                  alt="단일 캡슐 안에 격리된 NextDoor 포터블 PC 구조"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0F141C]">
                    완벽한 단일 파일 보관
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#525D6D]">
                    USB나 노트북 폴더에 파일 하나만 보관하면 됩니다. 창을 닫는 순간 노트북에는 아무런 흔적도 남지 않습니다.
                  </p>
                </div>
              </div>
            </div>

            {/* Narrow Bento Card: RAM-only Zero Windows Disk Impact */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E2E6EC] bg-white p-8">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F141C]">
                  Windows 용량 비영향 모드
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#525D6D]">
                  기본 RAM 전용 모드에서는 OS 안에서 내려받거나 만든 모든 파일이 메모리(/Downloads)에만 머물러 실제 Windows 디스크 용량을 쓰지 않고 종료 시 즉시 비워집니다.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportSnapshot}
                className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
              >
                필요할 때만 스냅샷 저장
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Wide Bento Card: Live Launch Banner */}
            <div className="relative overflow-hidden rounded-2xl border border-[#E2E6EC] bg-[#0F141C] text-white lg:col-span-2">
              <img
                src={ASSETS.wallpaperDark}
                alt="NextDoor 다크 모드 데스크톱 배경"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-80"
              />
              <div className="relative z-10 flex h-full flex-col justify-between gap-6 bg-gradient-to-r from-[#0F141C]/90 via-[#0F141C]/65 to-transparent p-8 sm:flex-row sm:items-end">
                <div className="max-w-md">
                  <h3 className="font-display text-2xl font-bold tracking-tight">
                    다운로드 전에 직접 써보세요
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    내 파일 탐색기, 호환 센터, 터미널, 메모장, 계산기, 시스템 모니터, 설정 앱이 모두 담긴 NextDoor 데스크톱을 바로 열 수 있습니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOsRunning(true)}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-[#0F141C] whitespace-nowrap transition hover:bg-slate-100"
                >
                  <Play className="h-4 w-4 text-[#1D4ED8]" />
                  NextDoor.exe 열기
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Architecture Interactive Section */}
        <ArchitectureSection />

        {/* Download Configurator Section */}
        <DownloadConfigurator
          config={config}
          onUpdateConfig={setConfig}
          onDownloadPortable={handleDownloadPortable}
          onDownloadWsb={handleDownloadWsb}
          onDownloadSpec={handleDownloadSpec}
          onLaunchOS={() => setOsRunning(true)}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E6EC] bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-6 py-10 sm:flex-row sm:items-center">
          <div>
            <span className="font-display text-base font-bold text-[#0F141C]">NextDoor</span>
            <p className="mt-1 text-xs text-[#6B7687]">
              단일 파일 포터블 OS 컨테이너 · 브라우저 실행 환경의 모든 데이터는 로컬에만 보관됩니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#525D6D]">
            <a href="#overview" className="hover:text-[#0F141C]">개요</a>
            <a href="#compatibility" className="hover:text-[#0F141C]">호환성</a>
            <a href="#architecture" className="hover:text-[#0F141C]">아키텍처</a>
            <a href="#download" className="hover:text-[#0F141C]">다운로드</a>
          </div>
        </div>
      </footer>

      {/* Live Sandboxed NextDoor.exe Container */}
      {osRunning && (
        <NextDoorOS
          config={config}
          files={files}
          onUpdateConfig={setConfig}
          onCreateFolder={handleCreateFolder}
          onCreateFile={handleCreateFile}
          onSaveFile={handleSaveFile}
          onDeleteNode={handleDeleteNode}
          onExportSnapshot={handleExportSnapshot}
          onImportSnapshot={handleImportSnapshot}
          onResetAll={handleResetAll}
          onDownloadPortable={handleDownloadPortable}
          onExit={() => setOsRunning(false)}
        />
      )}
    </div>
  );
}
