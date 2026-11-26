// 기기 받아쓰기 엔진의 마지막 상태를 들고, 바뀔 때마다 알린다 (T37, HW-4).
// 데몬(audiostackd)은 [backend] engine_path를 정하면 엔진 소켓이 붙거나 끊길 때(connected, disconnected)와
// 엔진의 ENGINE_STATUS가 ready, error일 때 POST {event, session_id, at[, status]}를 보낸다.
// 상태는 메모리에만 둔다. 서버를 켠 뒤 알림을 받기 전에는 null(모름)이다.
// 데몬은 서버가 꺼져 있는 동안의 알림을 연결 실패로 보고 순서대로 다시 보낸다.
import { ENGINE_STATES, type EngineState, type EngineStatus } from '@app/shared';
import type { IngestReply } from './ingest';

type EngineListener = (status: EngineStatus) => void;

interface EngineReport {
  event?: unknown;
  session_id?: unknown;
  at?: unknown;
  // 엔진이 보낸 ENGINE_STATUS 본문. error면 message에 이유가 있다.
  status?: { message?: unknown };
}

function isEngineState(value: unknown): value is EngineState {
  return ENGINE_STATES.includes(value as EngineState);
}

export class EngineMonitor {
  private status: EngineStatus | null = null;
  private readonly listeners = new Set<EngineListener>();

  // 마지막으로 받은 엔진 상태. 받은 적이 없으면 null.
  get(): EngineStatus | null {
    return this.status;
  }

  // 알고 있는 상태가 있으면 바로 한 번, 그 뒤로 바뀔 때마다 listener를 부른다. 돌려준 함수를 부르면 그만 받는다.
  watch(listener: EngineListener): () => void {
    if (this.status) listener(this.status);
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // POST /api/device/engine. 데몬은 4xx를 버리고 503은 다시 보내므로, 모르는 알림도 202로 답하고 버린다.
  report(body: unknown): IngestReply {
    const report = (body ?? {}) as EngineReport;
    if (!isEngineState(report.event)) {
      console.log(`[engine] 모르는 알림이라 버립니다: ${JSON.stringify(report.event ?? null)}`);
      return { status: 202, body: { ignored: 'unknown event' } };
    }
    const at =
      typeof report.at === 'string' && !Number.isNaN(Date.parse(report.at))
        ? new Date(report.at).toISOString()
        : new Date().toISOString();
    const status: EngineStatus = { state: report.event, at };
    this.status = status;

    // 오류 이유는 화면에 보이지 않고 서버 기록에만 남긴다.
    const where =
      typeof report.session_id === 'string' && report.session_id !== ''
        ? `기기 세션 ${report.session_id}`
        : '대기 중';
    const message = report.status?.message;
    const reason = status.state === 'error' && typeof message === 'string' ? `: ${message}` : '';
    console.log(`[engine] ${status.state} (${where})${reason}`);

    for (const listener of this.listeners) {
      try {
        listener(status);
      } catch (error) {
        console.error('[engine] 상태를 알리지 못했습니다:', error);
      }
    }
    return { status: 202, body: { engine: status } };
  }
}
