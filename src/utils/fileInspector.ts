import { RuntimeLayerId } from '../types/nextdoor';

export type FileCategory =
  | 'image'
  | 'audio'
  | 'video'
  | 'pdf'
  | 'html'
  | 'table'
  | 'text'
  | 'archive'
  | 'executable'
  | 'binary';

export interface ZipEntryInfo {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
}

export interface PeHeaderInfo {
  architecture: string;
  peFormat: string;
  subsystem: string;
  sectionCount: number;
  compiledAt: string;
  isDll: boolean;
}

export interface FileInspectionResult {
  name: string;
  ext: string;
  sizeBytes: number;
  mimeType: string;
  category: FileCategory;
  detectedFormat: string;
  magicHex: string;
  runtime: RuntimeLayerId;
  handlerLabel: string;
  textContent?: string;
  objectUrl?: string;
  hexPreview?: string;
  zipEntries?: ZipEntryInfo[];
  peInfo?: PeHeaderInfo;
  compatibilityNote: string;
}

const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.ico', '.avif', '.svg'];
const AUDIO_EXTS = ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.opus'];
const VIDEO_EXTS = ['.mp4', '.webm', '.mov', '.m4v', '.ogv', '.mkv', '.avi'];
const TABLE_EXTS = ['.csv', '.tsv'];
const HTML_EXTS = ['.html', '.htm'];
const ARCHIVE_EXTS = ['.zip', '.jar', '.docx', '.xlsx', '.pptx', '.epub', '.tar', '.gz', '.tgz', '.7z', '.rar', '.iso'];
const EXEC_EXTS = ['.exe', '.msi', '.dll', '.sys', '.bat', '.cmd', '.deb', '.rpm', '.appimage', '.elf', '.sh', '.apk', '.aab', '.dmg', '.pkg', '.app', '.wasm'];
const TEXT_EXTS = [
  '.txt', '.md', '.markdown', '.json', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.css', '.scss', '.less', '.xml', '.yaml', '.yml', '.toml', '.ini', '.conf', '.env',
  '.log', '.sql', '.py', '.rb', '.go', '.rs', '.java', '.kt', '.swift', '.c', '.h',
  '.cpp', '.hpp', '.cs', '.php', '.pl', '.r', '.lua', '.graphql', '.dockerfile',
];

function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  if (idx <= 0) return '';
  return name.slice(idx).toLowerCase();
}

export function detectMagicFormat(bytes: Uint8Array, ext: string): { label: string; runtime?: RuntimeLayerId } {
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return { label: 'Windows PE 실행 파일 (MZ)', runtime: 'windows' };
  }
  if (bytes.length >= 4 && bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
    return { label: 'Linux ELF 바이너리', runtime: 'linux' };
  }
  if (bytes.length >= 4 && bytes[0] === 0x00 && bytes[1] === 0x61 && bytes[2] === 0x73 && bytes[3] === 0x6d) {
    return { label: 'WebAssembly 모듈 (WASM)', runtime: 'web' };
  }
  if (
    bytes.length >= 4 &&
    ((bytes[0] === 0xfe && bytes[1] === 0xed && bytes[2] === 0xfa && (bytes[3] === 0xce || bytes[3] === 0xcf)) ||
      (bytes[0] === 0xcf && bytes[1] === 0xfa && bytes[2] === 0xed && bytes[3] === 0xfe) ||
      (bytes[0] === 0xce && bytes[1] === 0xfa && bytes[2] === 0xed && bytes[3] === 0xfe) ||
      (bytes[0] === 0xca && bytes[1] === 0xfe && bytes[2] === 0xba && bytes[3] === 0xbe))
  ) {
    return { label: 'macOS Mach-O / Universal 바이너리', runtime: 'macos' };
  }
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    if (ext === '.apk' || ext === '.aab') return { label: 'Android 패키지 (APK/ZIP)', runtime: 'android' };
    if (ext === '.docx' || ext === '.xlsx' || ext === '.pptx') return { label: `Office Open XML 문서 (${ext.toUpperCase()})`, runtime: 'windows' };
    if (ext === '.jar') return { label: 'Java 아카이브 (JAR/ZIP)', runtime: 'linux' };
    return { label: 'ZIP 압축 아카이브 (PK)' };
  }
  if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { label: 'PDF 문서 (%PDF)' };
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { label: 'PNG 이미지' };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { label: 'JPEG 이미지' };
  }
  if (bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return { label: 'GIF 이미지' };
  }
  if (bytes.length >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
    return { label: 'RIFF 컨테이너 (WAV/AVI/WEBP)' };
  }
  if (bytes.length >= 6 && bytes[0] === 0x37 && bytes[1] === 0x7a && bytes[2] === 0xbc && bytes[3] === 0xaf) {
    return { label: '7-Zip 압축 아카이브 (7z)' };
  }
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    return { label: 'GZIP 압축 스트림' };
  }
  if (bytes.length >= 4 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return { label: 'MP3 오디오 (ID3)' };
  }
  if (bytes.length >= 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return { label: 'MP4 / M4A / MOV 미디어 컨테이너' };
  }
  return { label: ext ? `${ext.slice(1).toUpperCase()} 파일` : '알 수 없는 바이너리 파일' };
}

export function buildHexDump(bytes: Uint8Array, maxBytes = 512): string {
  const len = Math.min(bytes.length, maxBytes);
  const lines: string[] = [];
  for (let offset = 0; offset < len; offset += 16) {
    const chunk = bytes.slice(offset, Math.min(offset + 16, len));
    const addr = offset.toString(16).padStart(6, '0').toUpperCase();
    const hexPart = Array.from(chunk)
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(' ')
      .padEnd(47, ' ');
    const asciiPart = Array.from(chunk)
      .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
      .join('');
    lines.push(`${addr}  ${hexPart}  |${asciiPart}|`);
  }
  return lines.join('\n');
}

/**
 * Parses ZIP central directory entries directly in browser memory (zero dependencies).
 */
export function parseZipEntries(buffer: ArrayBuffer): ZipEntryInfo[] {
  const view = new DataView(buffer);
  const len = buffer.byteLength;
  const searchStart = Math.max(0, len - 65557);
  let eocdOffset = -1;
  for (let i = len - 22; i >= searchStart; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return [];
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const entries: ZipEntryInfo[] = [];

  for (let i = 0; i < Math.min(totalEntries, 200); i++) {
    if (cdOffset + 46 > len) break;
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const compressedSize = view.getUint32(cdOffset + 20, true);
    const uncompressedSize = view.getUint32(cdOffset + 24, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    if (cdOffset + 46 + nameLen > len) break;
    const nameBytes = new Uint8Array(buffer, cdOffset + 46, nameLen);
    const name = decoder.decode(nameBytes);
    entries.push({ name, compressedSize, uncompressedSize });
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

export function classifyFile(ext: string, mimeType: string, magicLabel: string): {
  category: FileCategory;
  handlerLabel: string;
  runtime: RuntimeLayerId;
} {
  if (IMAGE_EXTS.includes(ext) || mimeType.startsWith('image/')) {
    return { category: 'image', handlerLabel: '이미지 뷰어', runtime: 'web' };
  }
  if (AUDIO_EXTS.includes(ext) || mimeType.startsWith('audio/')) {
    return { category: 'audio', handlerLabel: '오디오 플레이어', runtime: 'web' };
  }
  if (VIDEO_EXTS.includes(ext) || mimeType.startsWith('video/')) {
    return { category: 'video', handlerLabel: '비디오 플레이어', runtime: 'web' };
  }
  if (ext === '.pdf' || mimeType === 'application/pdf') {
    return { category: 'pdf', handlerLabel: 'PDF 문서 뷰어', runtime: 'web' };
  }
  if (HTML_EXTS.includes(ext) || mimeType === 'text/html') {
    return { category: 'html', handlerLabel: '격리 웹 샌드박스', runtime: 'web' };
  }
  if (TABLE_EXTS.includes(ext) || mimeType === 'text/csv') {
    return { category: 'table', handlerLabel: '표 데이터 뷰어', runtime: 'web' };
  }
  if (ARCHIVE_EXTS.includes(ext) || magicLabel.includes('ZIP') || magicLabel.includes('아카이브') || magicLabel.includes('GZIP')) {
    return {
      category: 'archive',
      handlerLabel: '아카이브 탐색기',
      runtime: ext === '.apk' || ext === '.aab' ? 'android' : 'linux',
    };
  }
  if (EXEC_EXTS.includes(ext) || magicLabel.includes('PE 실행') || magicLabel.includes('ELF') || magicLabel.includes('Mach-O') || magicLabel.includes('WebAssembly')) {
    let runtime: RuntimeLayerId = 'windows';
    if (['.deb', '.rpm', '.appimage', '.elf', '.sh'].includes(ext) || magicLabel.includes('ELF')) runtime = 'linux';
    else if (['.apk', '.aab'].includes(ext)) runtime = 'android';
    else if (['.dmg', '.pkg', '.app'].includes(ext) || magicLabel.includes('Mach-O')) runtime = 'macos';
    else if (ext === '.wasm' || magicLabel.includes('WebAssembly')) runtime = 'web';
    return { category: 'executable', handlerLabel: '호환 패키지 분석기', runtime };
  }
  if (TEXT_EXTS.includes(ext) || mimeType.startsWith('text/') || mimeType === 'application/json') {
    return { category: 'text', handlerLabel: '텍스트·코드 뷰어', runtime: 'web' };
  }
  return { category: 'binary', handlerLabel: '범용 헥스·헤더 뷰어', runtime: 'web' };
}

function isMostlyText(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return true;
  let controlCount = 0;
  const sampleLen = Math.min(bytes.length, 512);
  for (let i = 0; i < sampleLen; i++) {
    const b = bytes[i];
    if (b === 0) return false;
    if (b < 9 || (b > 13 && b < 32)) controlCount++;
  }
  return controlCount / sampleLen < 0.05;
}

function parsePeHeader(buffer: ArrayBuffer): PeHeaderInfo | undefined {
  if (buffer.byteLength < 64) return undefined;
  const view = new DataView(buffer);
  if (view.getUint16(0, true) !== 0x5a4d) return undefined; // 'MZ'
  const peOffset = view.getUint32(0x3c, true);
  if (peOffset + 24 > buffer.byteLength) return undefined;
  if (view.getUint32(peOffset, true) !== 0x00004550) return undefined; // 'PE\0\0'

  const machine = view.getUint16(peOffset + 4, true);
  const sectionCount = view.getUint16(peOffset + 6, true);
  const timestamp = view.getUint32(peOffset + 8, true);
  const optHeaderSize = view.getUint16(peOffset + 20, true);
  const characteristics = view.getUint16(peOffset + 22, true);
  const isDll = (characteristics & 0x2000) !== 0;

  let architecture = `0x${machine.toString(16).toUpperCase()}`;
  if (machine === 0x8664) architecture = 'x64 (64-bit AMD64)';
  else if (machine === 0x014c) architecture = 'x86 (32-bit i386)';
  else if (machine === 0xaa64) architecture = 'ARM64';
  else if (machine === 0x01c4) architecture = 'ARM Thumb-2';

  const optOffset = peOffset + 24;
  let peFormat = 'PE';
  let subsystem = '알 수 없음';
  if (optHeaderSize >= 2 && optOffset + 2 <= buffer.byteLength) {
    const magic = view.getUint16(optOffset, true);
    if (magic === 0x20b) peFormat = 'PE32+ (64-bit)';
    else if (magic === 0x10b) peFormat = 'PE32 (32-bit)';
  }
  if (optHeaderSize >= 70 && optOffset + 70 <= buffer.byteLength) {
    const sub = view.getUint16(optOffset + 68, true);
    if (sub === 2) subsystem = 'Windows GUI (창 앱)';
    else if (sub === 3) subsystem = 'Windows Console (CLI)';
    else if (sub === 1) subsystem = 'Native 드라이버/시스템';
    else subsystem = `Subsystem #${sub}`;
  }

  const compiledAt =
    timestamp > 0
      ? new Date(timestamp * 1000).toLocaleDateString('ko-KR')
      : '정보 없음';

  return { architecture, peFormat, subsystem, sectionCount, compiledAt, isDll };
}

export async function inspectRealFile(file: File): Promise<FileInspectionResult> {
  const ext = getExt(file.name);
  const headBuf = await file.slice(0, 4096).arrayBuffer();
  const headBytes = new Uint8Array(headBuf);
  const magicHex = Array.from(headBytes.slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
  const magic = detectMagicFormat(headBytes, ext);
  const cls = classifyFile(ext, file.type || '', magic.label);

  let category = cls.category;
  let handlerLabel = cls.handlerLabel;
  let runtime = magic.runtime || cls.runtime;

  // Auto-detect unknown extensions that are actually readable UTF-8 text
  if (category === 'binary' && isMostlyText(headBytes)) {
    category = 'text';
    handlerLabel = '텍스트·코드 뷰어 (자동 감지)';
  }

  const result: FileInspectionResult = {
    name: file.name,
    ext: ext || '(확장자 없음)',
    sizeBytes: file.size,
    mimeType: file.type || 'application/octet-stream',
    category,
    detectedFormat: magic.label,
    magicHex: magicHex || 'N/A',
    runtime,
    handlerLabel,
    hexPreview: buildHexDump(headBytes, 512),
    compatibilityNote: '',
  };

  if (category === 'image' || category === 'audio' || category === 'video' || category === 'pdf') {
    result.objectUrl = URL.createObjectURL(file);
    result.compatibilityNote = '컨테이너 내장 미디어·문서 엔진으로 즉시 열어볼 수 있습니다.';
  } else if (category === 'html') {
    result.textContent = file.size <= 2_000_000 ? await file.text() : '(2MB 초과 HTML 파일 — 미리보기 생략)';
    result.compatibilityNote = '격리된 샌드박스 창 안에서 스크립트 차단 상태로 안전하게 렌더링합니다.';
  } else if (category === 'table' || category === 'text') {
    result.textContent = file.size <= 2_000_000 ? await file.text() : await file.slice(0, 200_000).text();
    result.compatibilityNote = '컨테이너 내장 뷰어에서 즉시 읽고 가상 디스크에 저장할 수 있습니다.';
  } else if (category === 'archive') {
    const isZipLike = headBytes.length >= 4 && headBytes[0] === 0x50 && headBytes[1] === 0x4b;
    if (isZipLike && file.size <= 25_000_000) {
      const fullBuf = await file.arrayBuffer();
      result.zipEntries = parseZipEntries(fullBuf);
    }
    result.compatibilityNote = result.zipEntries?.length
      ? `압축 파일 내부 ${result.zipEntries.length}개 항목을 컨테이너 안에서 바로 읽었습니다.`
      : '아카이브 헤더와 바이너리 구조를 컨테이너 안에서 안전하게 확인했습니다.';
  } else if (category === 'executable') {
    const peInfo = parsePeHeader(headBuf);
    if (peInfo) {
      result.peInfo = peInfo;
    }
    if ((ext === '.apk' || ext === '.aab') && headBytes[0] === 0x50 && headBytes[1] === 0x4b && file.size <= 25_000_000) {
      const fullBuf = await file.arrayBuffer();
      result.zipEntries = parseZipEntries(fullBuf);
    }
    result.compatibilityNote = peInfo
      ? '브라우저에서는 네이티브 Windows .exe를 직접 실행할 수 없습니다. 아래 버튼으로 Windows 샌드박스(.wsb) 설정 파일을 받아 실제 격리 Windows 안에서 용량 0B로 실행해 보세요.'
      : '브라우저 샌드박스에서는 네이티브 기계어를 CPU에 직접 실행하지 않으며, 파일 헤더·내부 구조 분석과 호환 런타임 매핑을 제공합니다.';
  } else {
    result.compatibilityNote =
      '모든 알 수 없는 형식도 거부하지 않고 매직 바이트·헥스 덤프 뷰어로 안전하게 열람할 수 있습니다.';
  }

  return result;
}
