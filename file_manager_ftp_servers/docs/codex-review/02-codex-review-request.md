# Codex 검토 요청 (2026-12-18)

읽기 전용 검토입니다. 어떤 파일도 고치지 말고, 답은 터미널에 출력만 해 주세요.

> 2026-12-18에 보낸 요청의 기록입니다. 아래의 `~/Codes/bulk_recipe_copy` 경로는 그 뒤 삭제된
> repo를 가리킵니다. 문서는 [`bulk_recipe_copy/`](../../bulk_recipe_copy/)에 있고 코드는 없습니다.

## 배경

`~/Codes/bulk_recipe_copy`는 Hitachi CD-SEM 레시피를 장비 FTP에서 다른 장비 FTP로 복사하는
Flask + Nuxt 앱입니다(uWSGI `processes=1`, `threads=4`, SQLite, vendored `ftp_handler`).
사용자가 오늘 세 가지를 새로 말했습니다.

1. 클라우드 code server에서 `ftp_handler` direct 모드로 장비 8대 동시 + 장비당 세션 4개 전송을
   시험했고 문제없이 동작했다.
2. 파일 수백~수천 개의 전송 진행 상황을 웹에서 실시간으로 보여 주고 싶다.
3. 레시피 보기·수정·백업도 같은 앱에 넣는다.

내(Claude) 변경 제안은 `~/Codes/prototypes/file_manager_ftp_servers/01-technical-design.md`의
4절(장비당 다중 세션)과 5절(진행 표시)에 있습니다.

## 먼저 읽을 것

- `~/Codes/prototypes/file_manager_ftp_servers/01-technical-design.md`
- `~/Codes/bulk_recipe_copy/CLAUDE.md`, `docs/design/spec.md`, `docs/design/ops-261027.md`, `wsgi.ini`
- `~/Codes/bulk_recipe_copy/backend/transfer.py`, `jobs.py`, `scheduler.py`, `store.py`, `results.py`
- `~/Codes/bulk_recipe_copy/ftp_handler/core/client.py` (`put`, `replace`, `mkdir`)

## 물어볼 것

각 항목에 **동의 / 반대 / 조건부**를 먼저 쓰고, 근거를 코드 위치(file:line)와 함께 3~6줄로 적어
주세요. 내 제안이 틀렸다고 보면 그렇게 말해 주세요. 그게 이 요청의 목적입니다.

**Q1. 상태 저장소.** 사무실에서 쓸 수 있는 것은 SQLite(로컬 파일), Redis, OpenSearch, MinIO입니다.
job·file 상태를 지금처럼 SQLite(WAL)에 두는 것이 맞습니까, 아니면 Redis로 옮겨야 할 이유가
있습니까? 장비당 세션을 4개로 늘리면 쓰기 스레드가 최대 32개가 됩니다.

**Q2. 장비당 다중 세션의 3단계 작업자.** 1단계(연결 1개: 재확인 + mkdir 전부) → 2단계(연결 N개:
put → 재다운로드 → SHA-256) → 3단계(연결 1개: 대상에만 있는 파일 수). 현재 `_Worker`
(`transfer.py`)의 불변식 중 이 구조에서 깨지는 것이 있습니까? 특히 덮어쓰기 모드의
`DELE → RNTO` 사이 구간, 공유 `.idw`, 취소, 재연결, `TransferUncertain`.

**Q3. 세션 수 기본값.** `min(SESSIONS_PER_TOOL, 스레드 예산 ÷ 대상 수)`, 기본 1로 두고 사무실 확인
뒤 올리자는 제안입니다. 스케줄러의 예약 규칙(`scheduler.py`, spec "스케줄러")과 충돌합니까?

**Q4. 진행 표시.** SSE·WebSocket 없이, 집계 쿼리만 쓰는 가벼운 `GET /api/jobs/{id}/progress`를
1초 주기로 부르고 전체 트리는 펼칠 때만 받자는 제안입니다. `threads=4`에서 이것이 맞습니까?
수집 단계 건수를 프로세스 메모리 카운터에 두는 것은 괜찮습니까?

**Q5. 프로세스 분리.** 보기·수정·백업 요청이 전송과 같은 프로세스(`processes=1`)에서 돕니다.
`ops-261027.md` 2절은 "상한으로 묶이지 않는 작업이 생기면 그때 분리를 검토"라고 했습니다.
세션 수가 늘고 백업이 들어오는 지금이 그 시점입니까? 분리한다면 uWSGI 안에서 가장 작은 방법은
무엇입니까?

**Q6. 장애 복구 흐름.** 아래 분류에서 빠졌거나 잘못 분류된 것이 있습니까?

| 장애 | 처리 |
| --- | --- |
| 연결 끊김·시간 초과 | 재연결 후 같은 파일부터, 횟수 초과 시 남은 파일 `failed` |
| 올린 뒤 해시 불일치 | `failed`("해시 불일치") |
| rename 응답 유실 | `uncertain`, 임시 경로 기록, 지우지 않음 |
| 확인 뒤 대상에 레시피가 생김 | 그 (대상, 레시피) 쌍 전체 `failed` |
| 원본이 수집 중 바뀜 | 한 번 재수집, 또 바뀌면 job 차단 |
| 스냅샷 손상·유실 | 원본 재수집, manifest 해시가 같을 때만 이어 감 |
| 프로세스 재기동 | `in_progress` → 대상과 대조 → `verified` / `pending` / `uncertain` |
| 사용자 취소 | 진행 중 파일까지 마치고 남은 `pending` → `failed`("취소") |

**Q7. 백업.** 덮어쓰기 직전에 대상의 기존 레시피를 자동으로 백업하는 기능을 넣는다면, 저장 위치는
클라우드 로컬 디스크와 MinIO 중 어디가 맞습니까? 지금의 스냅샷 수집 코드를 대상 쪽에 재사용할
수 있습니까?

마지막에 "Claude 제안에서 가장 위험한 한 가지"를 한 문단으로 적어 주세요.
