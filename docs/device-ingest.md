# 기기 연동 시험 (보드 없이 Mac에서)

기기(audiostackd)가 보내는 결과를 이 서버가 받아 녹음 화면에 띄우는지 확인합니다. 보드 대신 audio-stack의 `tools/feed_wav.py`가 데몬처럼 WAV를 엔진에 넣고 결과를 서버로 보냅니다. 엔진은 NPU 대신 ONNX로 돌아서 받아쓴 글자와 속도는 보드와 다릅니다(연결 확인용).

```text
feed_wav.py(데몬 대신) ─AUDIO→ stt-engine(ONNX) ─RESULT→ feed_wav.py ─HTTP→ 이 서버 /api/device/sessions ─SSE→ 녹음 화면
```

## 준비 (처음 한 번)

`stt-engine`이 비공개 저장소라 모델을 받으려면 GitHub CLI가 필요합니다(`brew install gh` 뒤 `gh auth login` 한 번).

```bash
git clone https://github.com/khu-cse-capstone-26h2-transcriber/stt-engine.git
git clone https://codeberg.org/piscis_austrinus/audio-stack.git   # 하드웨어 파트의 작업 저장소 (2026-11-16 답, HW-6)
python3 -m venv stt-venv && stt-venv/bin/pip install numpy onnxruntime
mkdir onnx && gh release download v0.1 -R khu-cse-capstone-26h2-transcriber/stt-engine -p '*.onnx' -D onnx   # 약 1.1 GB
```

## 실행 (터미널 4개)

```bash
# 1. 서버와 웹 (이 저장소, README대로 DB와 .env 준비)
npm run db:migrate && npm run dev:server
npm run dev:web                     # http://localhost:5173 열기: '녹음하고 있지 않습니다'

# 2. 데몬 대신 WAV 보내기 (audio-stack)
python3 audio-stack/tools/feed_wav.py stt-engine/samples/fleurs_ko_30s.wav --socket /tmp/astk/engine.sock \
  --backend-url http://localhost:3000 --backend-prefix /api/device/sessions

# 3. 엔진 (stt-engine)
cd stt-engine && WHISPER_RUNNER="../stt-venv/bin/python fake_runner.py" ../stt-venv/bin/python board_stream.py \
  --astk /tmp/astk/engine.sock --once --bins ../onnx --cut early --partial 2
```

엔진이 모델을 불러오면(몇 초) 녹음 화면이 저절로 녹음 중으로 바뀌고, 약 26초 동안 문장이 나온 뒤 히스토리로 넘어갑니다. 정답 문장은 `stt-engine/samples/fleurs_ko_30s.txt`입니다.

## 알아 둘 것

- 녹음 중에 웹의 종료 버튼을 누르면 서버 세션만 닫히고 엔진은 계속 보냅니다. 그 뒤 결과는 서버가 버립니다(T27 전까지).
- 실제 데몬은 저장소 기본값이 이미 앱 경로(`/api/device/sessions`)라 바꿀 것이 없습니다(Codeberg `3a03c28`, HW-1).
- `--backend-prefix`는 Codeberg `main`에 들어 있습니다(`f782c22`). GitHub 조직 저장소의 [PR #2](https://github.com/khu-cse-capstone-26h2-transcriber/audio-stack/pull/2)는 열린 채입니다.
