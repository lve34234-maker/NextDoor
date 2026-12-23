import {
  CompatCatalogApp,
  ContainerConfig,
  RuntimeAdapterInfo,
  VFileNode,
} from '../types/nextdoor';
import heroLaptopImg from '../assets/images/nextdoor_hero_laptop_1798015347308.jpg';
import wallpaperLightImg from '../assets/images/nextdoor_wallpaper_light_1798015347152.jpg';
import wallpaperDarkImg from '../assets/images/nextdoor_wallpaper_dark_1798015350177.jpg';
import containerCubeImg from '../assets/images/nextdoor_container_cube_1798015349671.jpg';

export const ASSETS = {
  heroLaptop: heroLaptopImg,
  wallpaperLight: wallpaperLightImg,
  wallpaperDark: wallpaperDarkImg,
  containerCube: containerCubeImg,
} as const;

export const WALLPAPERS = [
  {
    id: 'glass-light' as const,
    label: '글래스 라이트',
    image: ASSETS.wallpaperLight,
    previewClass: 'bg-gradient-to-br from-[#EDF1F7] via-[#DFE6F0] to-[#C8D4E6]',
    mode: 'light' as const,
  },
  {
    id: 'monolith-dark' as const,
    label: '모놀리스 다크',
    image: ASSETS.wallpaperDark,
    previewClass: 'bg-gradient-to-br from-[#121821] via-[#1B2432] to-[#0E131B]',
    mode: 'dark' as const,
  },
  {
    id: 'cobalt-field' as const,
    label: '코발트 필드',
    image: '',
    previewClass: 'bg-gradient-to-br from-[#102145] via-[#1B3A7A] to-[#0F1B33]',
    mode: 'dark' as const,
  },
  {
    id: 'slate-grid' as const,
    label: '슬레이트 페이퍼',
    image: '',
    previewClass: 'bg-gradient-to-br from-[#F4F5F7] via-[#E9ECF1] to-[#DCE2EC]',
    mode: 'light' as const,
  },
];

export const DEFAULT_CONFIG: ContainerConfig = {
  pcName: 'My-NextDoor-PC',
  memoryGb: 8,
  storageGb: 32,
  storageMode: 'ram-only',
  theme: 'light',
  wallpaperId: 'glass-light',
  runtimes: {
    windows: true,
    linux: true,
    android: true,
    macos: true,
    web: true,
  },
};

export const RUNTIME_ADAPTERS: RuntimeAdapterInfo[] = [
  {
    id: 'windows',
    name: 'Windows 호환 레이어',
    extensions: '.exe / .msi',
    subsystem: 'Win32·PE64 번역 브릿지',
    summary: 'Win32 시스템 호출과 파일 경로를 컨테이너 내부 가상 드라이브로 변환합니다.',
    statusNote: '호스트 레지스트리 비접근',
  },
  {
    id: 'linux',
    name: 'Linux 호환 레이어',
    extensions: '.deb / .AppImage / .sh',
    subsystem: 'POSIX·ELF 샌드박스',
    summary: '표준 셸 유틸리티와 ELF 바이너리를 격리된 네임스페이스에서 실행합니다.',
    statusNote: '호스트 루트 파일시스템 분리',
  },
  {
    id: 'android',
    name: 'Android 호환 레이어',
    extensions: '.apk / .aab',
    subsystem: 'ART·모바일 창 컨테이너',
    summary: '모바일 앱 화면 비율과 터치 입력을 데스크톱 창 안으로 매핑합니다.',
    statusNote: '가상 샌드박스 저장소 사용',
  },
  {
    id: 'macos',
    name: 'macOS 호환 레이어',
    extensions: '.dmg / .app',
    subsystem: 'Cocoa·Mach-O 어댑터',
    summary: '번들 구조와 단축키 체계(Cmd→Ctrl)를 컨테이너 창 규격에 맞게 해석합니다.',
    statusNote: '격리된 번들 마운트',
  },
  {
    id: 'web',
    name: 'Web & WASM 런타임',
    extensions: '.wasm / .html / .js',
    subsystem: 'WebAssembly 샌드박스',
    summary: '오프라인 웹 앱과 WebAssembly 모듈을 별도 브라우저 없이 바로 구동합니다.',
    statusNote: '로컬 메모리 전용 실행',
  },
];

export const COMPAT_CATALOG: CompatCatalogApp[] = [
  {
    id: 'notepad-win',
    name: '문서 편집기 (Win32)',
    vendor: 'NextDoor Compat Lab',
    fileName: 'QuickNote.exe',
    runtime: 'windows',
    sizeMb: 12.4,
    category: '생산성',
    description: '단일 실행 파일 내부의 가상 문서 폴더(/Documents)에 저장되는 텍스트 편집기입니다.',
    launchAppId: 'notes',
  },
  {
    id: 'shell-linux',
    name: 'GNU 셸 터미널 (ELF)',
    vendor: 'NextDoor POSIX',
    fileName: 'nd-shell.AppImage',
    runtime: 'linux',
    sizeMb: 8.2,
    category: '개발 도구',
    description: '컨테이너 가상 파일시스템을 탐색하고 명령을 실행하는 통합 셸입니다.',
    launchAppId: 'terminal',
  },
  {
    id: 'calc-android',
    name: '공학 계산기 (APK)',
    vendor: 'Field Tools',
    fileName: 'PocketCalc.apk',
    runtime: 'android',
    sizeMb: 6.7,
    category: '유틸리티',
    description: '모바일 창 레이아웃으로 매핑되어 즉시 계산할 수 있는 경량 유틸리티입니다.',
    launchAppId: 'calculator',
  },
  {
    id: 'monitor-macos',
    name: '리소스 뷰어 (Mach-O)',
    vendor: 'Core Instruments',
    fileName: 'ContainerActivity.app',
    runtime: 'macos',
    sizeMb: 18.9,
    category: '시스템',
    description: '가상 메모리·저장공간 사용량과 호스트 분리 상태를 점검하는 도구입니다.',
    launchAppId: 'monitor',
  },
  {
    id: 'files-web',
    name: '만능 파일 뷰어 (WASM)',
    vendor: 'NextDoor Core',
    fileName: 'UniversalViewer.wasm',
    runtime: 'web',
    sizeMb: 4.1,
    category: '파일 관리',
    description: '이미지, 미디어, PDF, CSV, HTML, ZIP, 실행 파일, 바이너리를 모두 여는 통합 뷰어입니다.',
    launchAppId: 'viewer',
  },
];

export function createInitialFiles(): VFileNode[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'dir-desktop',
      name: 'Desktop',
      path: '/Desktop',
      parentPath: '/',
      type: 'folder',
      sizeBytes: 0,
      updatedAt: now,
    },
    {
      id: 'dir-documents',
      name: 'Documents',
      path: '/Documents',
      parentPath: '/',
      type: 'folder',
      sizeBytes: 0,
      updatedAt: now,
    },
    {
      id: 'dir-downloads',
      name: 'Downloads',
      path: '/Downloads',
      parentPath: '/',
      type: 'folder',
      sizeBytes: 0,
      updatedAt: now,
    },
    {
      id: 'dir-apps',
      name: 'Apps',
      path: '/Apps',
      parentPath: '/',
      type: 'folder',
      sizeBytes: 0,
      updatedAt: now,
    },
    {
      id: 'dir-compat',
      name: 'Compatibility',
      path: '/Compatibility',
      parentPath: '/',
      type: 'folder',
      sizeBytes: 0,
      updatedAt: now,
    },
    {
      id: 'dir-system',
      name: 'System',
      path: '/System',
      parentPath: '/',
      type: 'folder',
      sizeBytes: 0,
      updatedAt: now,
    },
    {
      id: 'file-welcome',
      name: '시작하기.txt',
      path: '/Documents/시작하기.txt',
      parentPath: '/Documents',
      type: 'file',
      mimeType: 'text/plain',
      content: [
        'NextDoor 단일 파일 컨테이너에 오신 것을 환영합니다.',
        '',
        '1. 이 안의 모든 파일과 설정은 노트북의 기본 운영체제(Windows/macOS)를 변경하지 않습니다.',
        '2. 내 파일 앱에서 직접 새 문서를 만들거나 노트북의 파일을 끌어와 격리 보관할 수 있습니다.',
        '3. 호환 센터에서 .exe, .deb, .apk, .dmg, .wasm 파일을 올려 형식 분석과 샌드박스 실행 흐름을 확인할 수 있습니다.',
        '4. 설정 앱에서 현재 미니 PC 상태를 JSON 스냅샷으로 저장하거나 복원할 수 있습니다.',
      ].join('\n'),
      sizeBytes: 512,
      updatedAt: now,
    },
    {
      id: 'file-isolation',
      name: '격리_정책.md',
      path: '/Documents/격리_정책.md',
      parentPath: '/Documents',
      type: 'file',
      mimeType: 'text/markdown',
      content: [
        '# NextDoor 컨테이너 격리 원칙',
        '',
        '- 호스트 레지스트리 쓰기: 0건 (비활성)',
        '- 호스트 시스템 폴더 접근: 차단됨',
        '- 가상 디스크 저장 위치: 단일 컨테이너 파일 내부 (브라우저 실행 시 localStorage)',
        '- 종료 시 잔여 백그라운드 프로세스: 없음',
      ].join('\n'),
      sizeBytes: 318,
      updatedAt: now,
    },
    {
      id: 'file-runtime-manifest',
      name: 'runtimes.json',
      path: '/System/runtimes.json',
      parentPath: '/System',
      type: 'file',
      mimeType: 'application/json',
      readonly: true,
      content: JSON.stringify(
        {
          container: 'NextDoor-Portable',
          isolation: 'strict-single-file',
          adapters: ['win32-pe64', 'linux-elf', 'android-art', 'macos-macho', 'web-wasm'],
        },
        null,
        2
      ),
      sizeBytes: 184,
      updatedAt: now,
    },
    {
      id: 'file-app-sample-win',
      name: 'QuickNote.exe',
      path: '/Apps/QuickNote.exe',
      parentPath: '/Apps',
      type: 'file',
      mimeType: 'application/x-msdownload',
      runtimeTag: 'windows',
      content: 'NextDoor Virtual Package Reference -> Launch Notes editor inside container.',
      sizeBytes: 12400000,
      updatedAt: now,
    },
    {
      id: 'file-app-sample-linux',
      name: 'nd-shell.AppImage',
      path: '/Apps/nd-shell.AppImage',
      parentPath: '/Apps',
      type: 'file',
      mimeType: 'application/x-executable',
      runtimeTag: 'linux',
      content: 'NextDoor Virtual Package Reference -> Launch POSIX shell inside container.',
      sizeBytes: 8200000,
      updatedAt: now,
    },
    {
      id: 'file-app-sample-apk',
      name: 'PocketCalc.apk',
      path: '/Apps/PocketCalc.apk',
      parentPath: '/Apps',
      type: 'file',
      mimeType: 'application/vnd.android.package-archive',
      runtimeTag: 'android',
      content: 'NextDoor Virtual Package Reference -> Launch Calculator inside container.',
      sizeBytes: 6700000,
      updatedAt: now,
    },
    {
      id: 'file-compat-note',
      name: 'README.txt',
      path: '/Compatibility/README.txt',
      parentPath: '/Compatibility',
      type: 'file',
      mimeType: 'text/plain',
      content:
        '호환 센터에서 외부 실행 파일(.exe, .apk, .dmg, .deb, .wasm)을 선택하면 컨테이너가 파일 헤더를 읽고 적합한 어댑터 프로필로 격리 실행합니다.',
      sizeBytes: 245,
      updatedAt: now,
    },
  ];
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function detectRuntimeFromFilename(filename: string): 'windows' | 'linux' | 'android' | 'macos' | 'web' {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.exe') || lower.endsWith('.msi') || lower.endsWith('.bat') || lower.endsWith('.dll')) {
    return 'windows';
  }
  if (lower.endsWith('.deb') || lower.endsWith('.appimage') || lower.endsWith('.rpm') || lower.endsWith('.sh') || lower.endsWith('.elf')) {
    return 'linux';
  }
  if (lower.endsWith('.apk') || lower.endsWith('.aab')) {
    return 'android';
  }
  if (lower.endsWith('.dmg') || lower.endsWith('.pkg') || lower.endsWith('.app')) {
    return 'macos';
  }
  return 'web';
}

export const STORAGE_KEY_CONFIG = 'nextdoor_os_config_v1';
export const STORAGE_KEY_FILES = 'nextdoor_os_files_v1';
