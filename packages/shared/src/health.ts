// GET /health의 성공 응답. DB가 꺼져 있으면 서버는 503 DB_UNAVAILABLE로 답한다.
import type { EngineStatus } from './engine';

export interface Health {
  status: 'ok';
  // 기기에 물리 녹음 버튼이 있는지(서버 .env의 DEVICE_BUTTON, T43).
  // false면 웹 버튼이 녹음의 주 제어이고, true면 기기 버튼이 주 제어이고 웹 버튼은 보조다.
  deviceButton: boolean;
  // 기기 받아쓰기 엔진의 마지막 상태(T37). 서버를 켠 뒤 기기가 한 번도 알리지 않았으면 null이다(mock, 데몬 engine_path 꺼짐).
  engine: EngineStatus | null;
}
