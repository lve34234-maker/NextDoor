import React, { useState } from 'react';

interface CalculatorAppProps {
  dark: boolean;
}

export const CalculatorApp: React.FC<CalculatorAppProps> = ({ dark }) => {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  const inputDigit = (d: string) => {
    if (resetNext) {
      setDisplay(d === '.' ? '0.' : d);
      setResetNext(false);
      return;
    }
    if (d === '.' && display.includes('.')) return;
    setDisplay(display === '0' && d !== '.' ? d : display + d);
  };

  const applyOp = (nextOp: string) => {
    const val = parseFloat(display);
    if (prev !== null && op && !resetNext) {
      let result = prev;
      if (op === '+') result = prev + val;
      if (op === '−') result = prev - val;
      if (op === '×') result = prev * val;
      if (op === '÷') result = val === 0 ? NaN : prev / val;
      const formatted = Number.isNaN(result) ? '오류' : String(Number(result.toFixed(8)));
      setDisplay(formatted);
      setPrev(Number.isNaN(result) ? null : result);
    } else {
      setPrev(val);
    }
    setOp(nextOp === '=' ? null : nextOp);
    setResetNext(true);
  };

  const clear = () => {
    setDisplay('0');
    setPrev(null);
    setOp(null);
    setResetNext(false);
  };

  const buttons = [
    ['C', '±', '%', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '−'],
    ['1', '2', '3', '+'],
    ['0', '.', '='],
  ];

  const handlePress = (key: string) => {
    if (key === 'C') return clear();
    if (key === '±') return setDisplay(String(-parseFloat(display || '0')));
    if (key === '%') return setDisplay(String(parseFloat(display || '0') / 100));
    if (['÷', '×', '−', '+', '='].includes(key)) return applyOp(key);
    inputDigit(key);
  };

  const borderCls = dark ? 'border-white/10' : 'border-[#E2E6EC]';
  const numBtnCls = dark
    ? 'bg-white/5 text-white hover:bg-white/10 border-white/10'
    : 'bg-white text-[#0F141C] hover:bg-[#F5F6F8] border-[#E2E6EC]';
  const fnBtnCls = dark
    ? 'bg-white/10 text-slate-200 hover:bg-white/15 border-white/10'
    : 'bg-[#F1F5F9] text-[#0F141C] hover:bg-[#E2E8F0] border-[#E2E6EC]';

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div
        className={`flex flex-col items-end justify-end rounded-lg border px-4 py-3 ${borderCls} ${
          dark ? 'bg-[#0F141C]' : 'bg-[#F8FAFC]'
        }`}
      >
        <div className={`min-h-[16px] font-mono text-[11px] tabular-nums ${dark ? 'text-slate-400' : 'text-[#525D6D]'}`}>
          {prev !== null && op ? `${prev} ${op}` : ''}
        </div>
        <div className="font-mono text-2xl font-semibold tabular-nums tracking-tight">
          {display}
        </div>
      </div>

      <div className="grid flex-1 grid-rows-5 gap-2">
        {buttons.map((row, ri) => (
          <div key={ri} className="grid grid-cols-4 gap-2">
            {row.map((key) => {
              const isEquals = key === '=';
              const isOp = ['÷', '×', '−', '+'].includes(key);
              const isFn = ['C', '±', '%'].includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePress(key)}
                  className={`rounded-lg border font-mono text-sm font-medium transition active:scale-[0.98] ${
                    key === '0' ? 'col-span-2' : ''
                  } ${
                    isEquals
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                      : isOp
                      ? 'border-[#1D4ED8]/25 bg-[#1D4ED8]/10 text-[#1D4ED8] hover:bg-[#1D4ED8]/15'
                      : isFn
                      ? fnBtnCls
                      : numBtnCls
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
