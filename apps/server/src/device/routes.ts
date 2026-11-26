// 기기(audiostackd)가 부르는 수신 경로. app.ts에서 /api/device/sessions와 /api/device/engine 아래에 붙인다 (T19 '수신 경로', T37).
// 데몬은 2xx면 끝내고, 503과 연결 실패만 3초 뒤 같은 요청을 맨 앞에 두고 다시 보내며, 4xx 등 나머지는 버린다
// (audio-stack 32124c7, HW-5). 그래서 받은 것은 2xx로 답하고, 잠깐 받을 수 없을 때(DB 장애)만 503으로 답한다.
import express, { type Request, type Response, type Router } from 'express';
import { isDbUnavailable } from '../db/errors';
import type { EngineMonitor } from './engine';
import type { DeviceIngest, IngestReply } from './ingest';

async function reply(res: Response, work: () => Promise<IngestReply>): Promise<void> {
  try {
    const { status, body } = await work();
    res.status(status).json(body);
  } catch (error) {
    if (isDbUnavailable(error)) {
      // 데몬이 순서를 지켜 다시 보낸다.
      res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'DB에 연결하지 못했습니다' } });
      return;
    }
    console.error('[device] 처리하지 못해 버립니다:', error);
    res.status(202).json({ ignored: error instanceof Error ? error.message : String(error) });
  }
}

export function createDeviceRouter(ingest: DeviceIngest): Router {
  const router = express.Router();
  router.post('/', (req: Request, res: Response) => reply(res, () => ingest.begin(req.body)));
  router.post('/:deviceId/transcripts', (req: Request<{ deviceId: string }>, res: Response) =>
    reply(res, () => ingest.transcript(req.params.deviceId, req.body)),
  );
  router.post('/:deviceId/end', (req: Request<{ deviceId: string }>, res: Response) =>
    reply(res, () => ingest.end(req.params.deviceId)),
  );
  return router;
}

// 엔진 상태 알림 (T37, HW-4). 데몬 설정 [backend] engine_path를 이 경로로 맞춘다. DB를 쓰지 않아 늘 202다.
export function createEngineRouter(engine: EngineMonitor): Router {
  const router = express.Router();
  router.post('/', (req: Request, res: Response) => reply(res, async () => engine.report(req.body)));
  return router;
}
