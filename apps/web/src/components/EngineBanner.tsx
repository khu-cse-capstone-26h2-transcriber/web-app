// 녹음 중 기기 받아쓰기 엔진 배너(T37). 엔진이 끊기거나 오류가 나거나 준비 중이면 노란 띠로 알리고,
// 그 뒤 다시 준비(ready)되면 초록 띠를 잠깐 보인 뒤 숨는다. 모양과 시간은 실시간 연결 배너(T15)와 같다.
// 녹음은 끊기지 않는다. 데몬이 세션을 유지하고, 엔진이 다시 붙으면 최근 10초부터 이어서 받아쓴다.
// 녹음(세션)마다 새로 그린다(key). 엔진 상태를 모르면(mock 등) 아무것도 보이지 않는다.
import type { EngineState, EngineStatus } from '@app/shared';
import { useEffect, useRef, useState } from 'react';
import { BANNER_CLASS, RECOVERED_NOTICE_MS } from './ConnectionBanner';
import { CheckIcon, WarningIcon } from './icons';

// 준비되지 않은 상태의 문구. ready면 null이다.
function notReadyText(state: EngineState): string | null {
  switch (state) {
    case 'disconnected':
      return '받아쓰기 엔진 연결이 끊겼습니다. 녹음은 계속되고, 엔진이 다시 연결되면 이어서 받아씁니다';
    case 'error':
      return '받아쓰기 엔진에 오류가 났습니다. 엔진이 다시 켜지면 이어서 받아씁니다';
    case 'connected':
      return '받아쓰기 엔진을 준비하는 중…';
    case 'ready':
      return null;
  }
}

export function EngineBanner({ engine }: { engine: EngineStatus | null }) {
  const state = engine?.state ?? null;
  // 준비되지 않은 상태를 본 뒤 아직 ready가 오지 않았는지. ready가 오면 회복 문구를 보인다.
  const wasDownRef = useRef(false);
  const [showRecovered, setShowRecovered] = useState(false);

  useEffect(() => {
    if (state === null) return;
    if (state !== 'ready') {
      wasDownRef.current = true;
      setShowRecovered(false);
      return;
    }
    if (!wasDownRef.current) return;
    wasDownRef.current = false;
    setShowRecovered(true);
    const timer = setTimeout(() => setShowRecovered(false), RECOVERED_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const text = state === null ? null : notReadyText(state);
  if (text) {
    return (
      <div
        role={state === 'connected' ? 'status' : 'alert'}
        className={`${BANNER_CLASS} border-warn-line bg-warn-bg text-warn-text`}
      >
        <WarningIcon className="size-[18px] flex-none" />
        <span className="min-w-0 flex-1">{text}</span>
      </div>
    );
  }

  if (showRecovered) {
    return (
      <div role="status" className={`${BANNER_CLASS} border-ok-line bg-ok-bg text-ok-text`}>
        <CheckIcon className="size-[18px] flex-none" />
        받아쓰기 엔진이 다시 연결되었습니다
      </div>
    );
  }

  return null;
}
