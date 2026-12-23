import React, { useEffect, useRef, useState } from 'react';
import { AppId, ContainerConfig, VFileNode } from '../../../types/nextdoor';
import { formatBytes } from '../../../data/defaults';

interface TerminalAppProps {
  config: ContainerConfig;
  files: VFileNode[];
  onCreateFile: (parentPath: string, name: string, content: string) => void;
  onCreateFolder: (parentPath: string, name: string) => void;
  onDeleteNode: (path: string) => void;
  onLaunchApp: (appId: AppId) => void;
  onExportSnapshot: () => void;
  onExitOS: () => void;
}

export const TerminalApp: React.FC<TerminalAppProps> = ({
  config,
  files,
  onCreateFile,
  onCreateFolder,
  onDeleteNode,
  onLaunchApp,
  onExportSnapshot,
  onExitOS,
}) => {
  const [cwd, setCwd] = useState('/');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [lines, setLines] = useState<string[]>([
    `NextDoor Shell — ${config.pcName} (단일 파일 격리 컨테이너)`,
    '사용 가능한 명령을 보려면 help 를 입력하세요.',
    '',
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [lines]);

  const resolvePath = (raw: string): string => {
    if (!raw || raw === '.') return cwd;
    if (raw === '/') return '/';
    if (raw === '..') {
      if (cwd === '/') return '/';
      const segs = cwd.split('/').filter(Boolean);
      segs.pop();
      return segs.length === 0 ? '/' : `/${segs.join('/')}`;
    }
    if (raw.startsWith('/')) return raw.replace(/\/+$/, '') || '/';
    return cwd === '/' ? `/${raw}` : `${cwd}/${raw}`;
  };

  const runCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    const prompt = `nextdoor:${cwd}$ ${trimmed}`;
    if (!trimmed) {
      setLines((prev) => [...prev, prompt]);
      return;
    }

    setHistory((prev) => [trimmed, ...prev.slice(0, 40)]);
    setHistoryIdx(-1);

    const [cmd, ...args] = trimmed.split(/\s+/);
    const out: string[] = [];

    switch (cmd.toLowerCase()) {
      case 'help':
        out.push(
          'help              명령 목록 표시',
          'ls [경로]         가상 디스크 파일 목록',
          'cd <경로>         작업 디렉터리 이동',
          'pwd               현재 경로 출력',
          'cat <파일>        문서 내용 읽기',
          'mkdir <이름>      새 폴더 생성',
          'touch <이름>      새 문서 생성',
          'rm <경로>         파일/폴더 삭제',
          'specs             가상 PC 사양 및 격리 상태',
          'compat            활성화된 호환 런타임 목록',
          'open <앱>         앱 실행 (files|compat|notes|calculator|monitor|settings)',
          'date              현재 시각 출력',
          'whoami            현재 컨테이너 사용자',
          'export            스냅샷 JSON 다운로드',
          'clear             화면 지우기',
          'exit              NextDoor 컨테이너 종료'
        );
        break;
      case 'pwd':
        out.push(cwd);
        break;
      case 'whoami':
        out.push('container-user (host-isolated)');
        break;
      case 'date':
        out.push(new Date().toLocaleString('ko-KR'));
        break;
      case 'ls': {
        const target = args[0] ? resolvePath(args[0]) : cwd;
        const list = files.filter((f) => f.parentPath === target);
        if (list.length === 0) {
          out.push('(비어 있음)');
        } else {
          list.forEach((f) => {
            out.push(
              f.type === 'folder'
                ? `[DIR]  ${f.name}/`
                : `[FILE] ${f.name.padEnd(24, ' ')} ${formatBytes(f.sizeBytes)}`
            );
          });
        }
        break;
      }
      case 'cd': {
        const target = resolvePath(args[0] || '/');
        if (target === '/' || files.some((f) => f.path === target && f.type === 'folder')) {
          setCwd(target);
        } else {
          out.push(`cd: 폴더를 찾을 수 없습니다: ${target}`);
        }
        break;
      }
      case 'cat': {
        if (!args[0]) {
          out.push('사용법: cat <파일경로>');
          break;
        }
        const target = resolvePath(args[0]);
        const node = files.find((f) => f.path === target && f.type === 'file');
        if (!node) {
          out.push(`cat: 파일을 찾을 수 없습니다: ${target}`);
        } else {
          out.push(node.content || '(빈 파일)');
        }
        break;
      }
      case 'mkdir': {
        if (!args[0]) {
          out.push('사용법: mkdir <폴더명>');
          break;
        }
        onCreateFolder(cwd, args[0]);
        out.push(`폴더 생성됨: ${args[0]}`);
        break;
      }
      case 'touch': {
        if (!args[0]) {
          out.push('사용법: touch <파일명>');
          break;
        }
        onCreateFile(cwd, args[0], '');
        out.push(`문서 생성됨: ${args[0]}`);
        break;
      }
      case 'rm': {
        if (!args[0]) {
          out.push('사용법: rm <경로>');
          break;
        }
        const target = resolvePath(args[0]);
        const found = files.find((f) => f.path === target);
        if (!found) {
          out.push(`rm: 대상이 없습니다: ${target}`);
        } else if (found.readonly || found.parentPath === '/') {
          out.push(`rm: 보호된 시스템 경로입니다: ${target}`);
        } else {
          onDeleteNode(target);
          out.push(`삭제됨: ${target}`);
        }
        break;
      }
      case 'specs':
        out.push(
          `PC 이름      : ${config.pcName}`,
          `가상 메모리  : ${config.memoryGb} GB`,
          `가상 디스크  : ${config.storageGb} GB`,
          `실행 형태    : 단일 파일 격리 컨테이너`,
          `호스트 변경  : 0 bytes`
        );
        break;
      case 'compat':
        Object.entries(config.runtimes).forEach(([k, v]) => {
          out.push(`${k.padEnd(10, ' ')} : ${v ? '활성' : '비활성'}`);
        });
        break;
      case 'open': {
        const app = args[0] as AppId;
        if (['browser', 'files', 'store', 'viewer', 'compat', 'notes', 'calculator', 'monitor', 'settings'].includes(app)) {
          onLaunchApp(app);
          out.push(`앱 실행: ${app}`);
        } else {
          out.push('사용법: open browser|files|store|viewer|compat|notes|calculator|monitor|settings');
        }
        break;
      }
      case 'export':
        onExportSnapshot();
        out.push('컨테이너 스냅샷 JSON 다운로드를 시작했습니다.');
        break;
      case 'clear':
        setLines([]);
        return;
      case 'exit':
        onExitOS();
        return;
      default:
        out.push(`알 수 없는 명령: ${cmd} (help 를 입력해 확인하세요)`);
    }

    setLines((prev) => [...prev, prompt, ...out]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      runCommand(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0 && historyIdx < history.length - 1) {
        const next = historyIdx + 1;
        setHistoryIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx > 0) {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(history[next]);
      } else {
        setHistoryIdx(-1);
        setInput('');
      }
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#0D1117] p-3 font-mono text-xs text-[#E6EDF3]">
      <div className="flex-1 overflow-y-auto whitespace-pre-wrap leading-relaxed">
        {lines.map((line, i) => (
          <div key={i}>{line}</div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2">
        <span className="shrink-0 text-[#60A5FA]">nextdoor:{cwd}$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          className="flex-1 bg-transparent text-[#F8FAFC] outline-none"
          aria-label="터미널 명령 입력"
        />
      </div>
    </div>
  );
};
