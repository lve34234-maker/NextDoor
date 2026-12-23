import type { FileInspectionResult } from '../utils/fileInspector';

export type RuntimeLayerId = 'windows' | 'linux' | 'android' | 'macos' | 'web';

export type ThemeMode = 'light' | 'dark';

export type StorageMode = 'ram-only' | 'container-fixed';

export interface ContainerConfig {
  pcName: string;
  memoryGb: 4 | 8 | 16;
  storageGb: 16 | 32 | 64;
  storageMode: StorageMode;
  theme: ThemeMode;
  wallpaperId: 'glass-light' | 'monolith-dark' | 'cobalt-field' | 'slate-grid';
  runtimes: Record<RuntimeLayerId, boolean>;
}

export interface VFileNode {
  id: string;
  name: string;
  path: string; // e.g. /Documents/readme.txt
  parentPath: string; // e.g. /Documents
  type: 'file' | 'folder';
  content?: string;
  mimeType?: string;
  sizeBytes: number;
  runtimeTag?: RuntimeLayerId;
  updatedAt: string;
  readonly?: boolean;
}

export type AppId =
  | 'browser'
  | 'files'
  | 'store'
  | 'viewer'
  | 'compat'
  | 'terminal'
  | 'notes'
  | 'calculator'
  | 'monitor'
  | 'settings';

export interface OSWindowState {
  id: string;
  appId: AppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  payload?: {
    filePath?: string;
    inspectedFile?: FileInspectionResult;
    inspectFile?: {
      name: string;
      sizeBytes: number;
      ext: string;
      runtime: RuntimeLayerId;
      signatureHex?: string;
    };
  };
}

export interface RuntimeAdapterInfo {
  id: RuntimeLayerId;
  name: string;
  extensions: string;
  subsystem: string;
  summary: string;
  statusNote: string;
}

export interface CompatCatalogApp {
  id: string;
  name: string;
  vendor: string;
  fileName: string;
  runtime: RuntimeLayerId;
  sizeMb: number;
  category: string;
  description: string;
  launchAppId?: AppId;
}

export interface PortableSnapshot {
  format: 'nextdoor-container-snapshot';
  schemaVersion: 1;
  exportedAt: string;
  config: ContainerConfig;
  files: VFileNode[];
}
