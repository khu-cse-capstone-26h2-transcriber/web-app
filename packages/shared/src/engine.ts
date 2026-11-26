// 기기 받아쓰기 엔진의 상태 (T37, HW-4). 서버의 /health와 녹음 스트림이 웹에 같은 타입으로 알린다.
// 기기 데몬(audiostackd)은 엔진 소켓이 붙거나 끊길 때(connected, disconnected)와
// 엔진이 ENGINE_STATUS ready, error를 보낼 때 서버의 POST /api/device/engine으로 알린다.

// connected: 엔진이 소켓에 붙었고 아직 ready 전, ready: 받아쓸 준비가 됨,
// disconnected: 엔진 소켓이 끊김, error: 엔진이 인식 실패를 알림(곧 끊기고 다시 켜짐)
export const ENGINE_STATES = ['connected', 'ready', 'disconnected', 'error'] as const;
export type EngineState = (typeof ENGINE_STATES)[number];

export interface EngineStatus {
  state: EngineState;
  // 데몬이 알린 시각(ISO 8601, 보드 시계). 데몬이 보낸 값을 읽지 못하면 서버가 받은 시각이다.
  at: string;
}
