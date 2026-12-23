import React, { useState } from 'react';

interface LayerSpec {
  id: 'boundary' | 'bridge' | 'disk';
  num: string;
  title: string;
  subtitle: string;
  detail: string;
  guarantees: string[];
}

const LAYERS: LayerSpec[] = [
  {
    id: 'boundary',
    num: '01',
    title: '단일 실행 파일 경계',
    subtitle: 'Host Isolation Boundary',
    detail:
      '실행한 파일 하나가 독립된 창 경계를 형성합니다. 노트북의 레지스트리, 시작 프로그램, 시스템 폴더를 건드리지 않고 종료 시 메모리를 깔끔하게 반환합니다.',
    guarantees: ['레지스트리 변경 0건', '관리자 권한 불필요', '설치 과정 생략'],
  },
  {
    id: 'bridge',
    num: '02',
    title: '통합 호환 런타임 브릿지',
    subtitle: 'Universal Compatibility Bridge',
    detail:
      'Windows(.exe), Linux(ELF), Android(.apk), macOS(.app), Web/WASM 앱 형식을 공통 컨테이너 인터페이스로 변환해 한 데스크톱 안에서 함께 다룹니다.',
    guarantees: ['5종 런타임 어댑터', '경로 가상화 매핑', '앱별 개별 토글'],
  },
  {
    id: 'disk',
    num: '03',
    title: '내장 가상 디스크와 스냅샷',
    subtitle: 'Embedded Virtual Storage',
    detail:
      '문서, 폴더, 앱 설정이 모두 컨테이너 내부 저장 공간에만 쌓입니다. 필요할 때 현재 미니 PC 전체 상태를 JSON 스냅샷으로 저장해 다른 노트북으로 옮길 수 있습니다.',
    guarantees: ['파일 내부 전용 저장', '스냅샷 백업 및 복원', '즉시 초기화 지원'],
  },
];

export const ArchitectureSection: React.FC = () => {
  const [activeId, setActiveId] = useState<LayerSpec['id']>('boundary');
  const active = LAYERS.find((l) => l.id === activeId) || LAYERS[0];

  return (
    <section id="architecture" className="mx-auto max-w-[1200px] px-6 py-20 lg:py-24">
      <div className="mb-12 max-w-2xl">
        <p className="text-sm font-medium text-[#1D4ED8]">아키텍처</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F141C] text-balance sm:text-4xl">
          실행 파일 하나 안에서 끝나도록 설계했습니다
        </h2>
        <p className="mt-3 text-base leading-relaxed text-[#525D6D]">
          기존 가상머신처럼 수십 기가바이트 이미지를 설치하거나 노트북 설정을 바꾸지 않습니다. 각 계층을 눌러 동작 방식을 확인하세요.
        </p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* Left: Editorial Numbered Layer Selector */}
        <div className="flex flex-col divide-y divide-[#E2E6EC] border-y border-[#E2E6EC] lg:col-span-5">
          {LAYERS.map((layer) => {
            const isSelected = layer.id === activeId;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setActiveId(layer.id)}
                className={`group flex w-full flex-col gap-1.5 py-6 text-left transition ${
                  isSelected ? 'text-[#0F141C]' : 'text-[#525D6D] hover:text-[#0F141C]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-lg font-semibold">
                    {layer.num}. {layer.title}
                  </span>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      isSelected ? 'text-[#1D4ED8]' : 'text-[#8C96A6]'
                    }`}
                  >
                    {isSelected ? '선택됨' : '보기'}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#6B7687]">{layer.subtitle}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Single-Elevation Schematic Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E6EC] bg-white p-8 lg:col-span-7">
          <div>
            {/* Minimalist nested container diagram */}
            <div className="mb-8 rounded-xl border border-[#D4DAE4] bg-[#F5F6F8] p-5">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-mono font-medium text-[#0F141C]">NextDoor.exe (호스트 노트북 위 단일 파일)</span>
                <span className="text-[#525D6D]">외부 쓰기 차단</span>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setActiveId('boundary')}
                  className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-xs transition ${
                    activeId === 'boundary'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#D8DEE8] bg-white text-[#0F141C] hover:border-[#1D4ED8]/50'
                  }`}
                >
                  <span className="font-semibold">01. 단일 파일 격리 경계</span>
                  <span className={`font-mono ${activeId === 'boundary' ? 'text-blue-100' : 'text-[#525D6D]'}`}>
                    Host Safe
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveId('bridge')}
                  className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-xs transition ${
                    activeId === 'bridge'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#D8DEE8] bg-white text-[#0F141C] hover:border-[#1D4ED8]/50'
                  }`}
                >
                  <span className="font-semibold">02. 통합 호환 런타임 브릿지</span>
                  <span className={`font-mono ${activeId === 'bridge' ? 'text-blue-100' : 'text-[#525D6D]'}`}>
                    EXE · ELF · APK · APP · WASM
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveId('disk')}
                  className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-xs transition ${
                    activeId === 'disk'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-[#D8DEE8] bg-white text-[#0F141C] hover:border-[#1D4ED8]/50'
                  }`}
                >
                  <span className="font-semibold">03. 내장 가상 디스크</span>
                  <span className={`font-mono ${activeId === 'disk' ? 'text-blue-100' : 'text-[#525D6D]'}`}>
                    /Desktop · /Documents · /Apps
                  </span>
                </button>
              </div>
            </div>

            <h3 className="font-display text-xl font-bold text-[#0F141C]">
              {active.num}. {active.title}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#525D6D]">
              {active.detail}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E2E6EC] pt-5 text-xs font-medium text-[#0F141C]">
            {active.guarantees.map((item, idx) => (
              <React.Fragment key={item}>
                {idx > 0 && (
                  <span className="text-[#94A3B8]" aria-hidden="true">
                    ·
                  </span>
                )}
                <span>{item}</span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
