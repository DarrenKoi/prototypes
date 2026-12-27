# 옛 repo `bulk_recipe_copy`에서 가져온 것

2026-12-21 · 작성: home agent

## 0. 이 문서가 하는 일

이 앱은 `bulk_recipe_copy`라는 repo로 한 번 설계·구현된 적이 있습니다(마지막 커밋 `08d74df`,
2026-12-18 삭제). 그 문서들을 보관하던 `bulk_recipe_copy/` 폴더를 2026-12-21에 없앴습니다
(사용자). 지금도 쓰는 문서는 `docs/` 아래로 옮겼고, 지운 파일에서 남길 내용은 이 문서에
모았습니다. 코드는 2026-12-18부터 없습니다.

## 1. 어디로 갔는가

| 옛 위치 (`bulk_recipe_copy/` 아래) | 지금 |
| --- | --- |
| `docs/design/spec.md` | [`docs/spec/spec.md`](../spec/spec.md) |
| `docs/design/handoff.md` | [`docs/spec/handoff.md`](../spec/handoff.md) |
| `docs/tickets/` (`README.md`) | [`docs/spec/tickets/`](../spec/tickets/00-index.md) (`00-index.md`) |
| `docs/design/ops-261027.md` | [`docs/deployment/ops-261027.md`](../deployment/ops-261027.md) |
| `wsgi.ini`, `env.example` | [`docs/deployment/`](../deployment/) |
| `docs/datatables/hitachi/` | [`docs/datatables/hitachi/`](../datatables/hitachi/) |
| `docs/office/to-office-recipe-copy-261018.md` | [`docs/letters/to-office-261018-recipe-copy.md`](../letters/to-office-261018-recipe-copy.md) |

지운 것과 그 내용이 남은 곳입니다. 지운 파일의 원문은 이 repo의 git 기록(커밋 `40105f2`까지)에
있습니다.

| 지운 파일 | 무엇이었나 | 남긴 곳 |
| --- | --- | --- |
| `repo-claude.md` | 옛 repo의 `CLAUDE.md` | 2절, 5절, 6절. 고정된 구조는 03의 2절, 작업 분담은 [`AGENTS.md`](../../AGENTS.md)가 대체 |
| `ftp_handler-VENDORED.md` | `ftp_handler` 사본의 출처와 upstream에 올라간 변경 | 3절 |
| `README.md`, `pyproject.toml` | 실행법과 의존성 목록 | 4절 |
| `docs/design/skewnono-ftp-adr-0001-proxy-batch-sizing.md` | SKEWNONO FTP proxy의 ADR | 7절(spec이 인용하는 파일 프로파일만) |
| `docs/design/review-r1.md`, `claude-r1.md`, `codex-r1.md`, `codex-r1-prompt.md` | handoff r1의 검토 기록. r1·r2의 구조는 r3에서 폐기됨 | 없음 |
| `audit-tickets-v1.tsv` | 옛 구현의 작업 일지 | 없음 |

## 2. SKEWNONO에서 복사해 올 것

공용 패키지로 빼지 않고 `skewnono_v3_nuxt`에서 **복사**합니다. 고치면 원본도 같이 고칩니다.

| 경로 | 용도 |
| --- | --- |
| `ftp_handler/` | FTP 클라이언트(3절) |
| `backend/_spa/` | 빌드된 Nuxt 서빙 |
| `backend/_auth/` | `LASTUSER` 쿠키 신원 |
| `backend/_runtime/office_redis.py` | `.env` 로딩과 office Redis 연결 |
| `backend/sem_list/providers/office_example.py` | Redis parquet에서 장비 목록 읽는 법 |
| `backend/chat/store.py` | 로컬 SQLite 저장소 선례 |
| `frontend/DESIGN.md`, `app.config.ts`, 폰트 | 시각 언어. 색은 `--sk-*` 토큰만 |

modern 모드가 더 복사하는 것(`lateral_recipe`, `recipe_search` provider)은
[`05-modern-ui.md`](../modern-ui/05-modern-ui.md) 3절에 있습니다.

## 3. `ftp_handler`

- 옛 repo의 사본은 `skewnono_v3_nuxt`의 `ftp_handler/`를 2026-10-18에 복사한 것이고, 원본
  upstream은 `flask_modules`입니다. 2026-10-29에 `flask_modules` `1ea1b6f`로 다시 맞춰 upstream과
  바이트 단위로 같았습니다. 고칠 일은 upstream에서 고치고 사본들에 그대로 복사합니다.
- `web_app/BackgroundJobs`와 `proxy/`는 이 앱에서 쓰지 않습니다(메모리 기반, 덮어쓰는 STOR).
  upstream과의 diff를 읽기 쉽게 지우지 않고 둡니다.

이 앱 때문에 upstream에 들어간 `core/client.py`의 두 가지입니다(2026-10-29, `8dc1009`, Codex 리뷰
수정 `52efc28`·`1ea1b6f`).

- **`put(..., overwrite=False)`.** `overwrite=True`는 임시 이름 STOR → 기존 대상 `DELE` →
  `RNTO`입니다. `DELE`가 끝난 뒤 rename이 거절되거나 `DELE` 응답이 유실·디코딩 실패하면 임시
  파일을 지우지 않고 `temp_path`로 알립니다(후자는 `TransferUncertain`). 그 전의 로컬 버전은 두
  경우 모두 기존 파일과 새 파일을 함께 잃을 수 있었습니다.
- **`mkdir(remote_dir, *, floor=None)`.** `mkdir -p`이고 모든 `error_perm`을 CWD로 확인합니다.
  `floor`는 `remote_dir` 자신이거나 실제 상위 폴더여야 합니다(같은 절대/상대 기준, 구성 요소 단위
  일치, `..` 금지, `.`는 무시). 아니면 MKD 전에 `ValueError`입니다. `remote_dir`가 `floor`
  자신이면 아무것도 만들지 않고 CWD로 폴더인지 확인합니다(아니면 550 `error_perm`). 레시피
  레이아웃 모듈이 절대 경로만 만들고 경로 성분에서 `..`를 거르면 이 검사를 늘 통과합니다.

이 앱은 `overwrite=True`를 쓰지 않습니다. 덮어쓰기는 2026-11-04에 들어간 `replace()`입니다(03의 D3, 2026-12-27).

## 4. 옛 구현의 의존성, 포트, 실행

새 repo의 값은 office agent가 정합니다. 옛 값은 참고입니다.

- Python 3.11 이상. `flask>=3`, `python-dotenv>=1`, `redis>=5`, `pandas>=2`, `pyarrow>=15`. 개발용은
  `pytest>=8`, `pyftpdlib`.
- 포트는 Flask 5060, Nuxt dev 3060(`/api`는 5060으로 프록시)입니다. 같은 PC의 SKEWNONO(5050,
  3000, 5000)와 겹치지 않게 골랐습니다.
- localhost는 `python index.py`이고 `LASTUSER` 쿠키가 없으면 개발용 신원 `local-dev`로
  들어갑니다. `BRC_DEV=1`이면 가짜 명부와 가짜 장비로 뜹니다. 운영은 `uwsgi --ini wsgi.ini`입니다.

## 5. 옛 `CLAUDE.md`에만 있던 것

- **recipe tuning도 같은 repo에서 합니다(user-confirmed 2026-10-27).** tuning 요청은 전송과 같은
  프로세스(`processes=1`, `harakiri` 없음)에서 돕니다. 무거운 조회·계산에는 앱 안 상한(deadline,
  행 수·바이트 상한)을 둡니다. 그 요청의 OOM이 진행 중인 전송까지 끊기 때문입니다. 상한으로
  묶이지 않는 작업이 생기면 전송과 프로세스를 나누는 것을 그때 검토합니다
  ([`ops-261027.md`](../deployment/ops-261027.md) 2절).
- **FastAPI를 쓰지 않는 이유.** 안정성은 프레임워크가 아니라 03의 2절에서 나오고, `ftp_handler`가
  동기 `ftplib`이라 async를 쓸 곳이 없습니다.
- **office Windows에서 proxy를 거치는 구성은 범위 밖입니다.**
- handoff의 "r2에서 폐기된 것" 표의 항목은 다시 제안하지 않습니다([`handoff.md`](../spec/handoff.md)).

## 6. 사무실 사실은 두 곳에

옛 repo의 규칙입니다. 사무실 장비·DB에 대해 새로 알게 된 사실은
[`docs/datatables/<source>.txt`](../datatables/hitachi/)와 그 mock 둘 다에 같은 변경으로 적습니다.
출처 표시는 `office 확인 YYYY-MM-DD`, `user-confirmed`, `OFFICE-VERIFY`(아직 가정)입니다.

지금은 mock이 사무실 repo(`hitachi_cdsem_terminal`)에 있으므로, home은 `docs/datatables/`를 고치고
office agent가 mock을 맞춥니다(`제안`).

## 7. 파일 프로파일

spec이 전송 상한의 초기값을 정할 때 기대는 숫자입니다. SKEWNONO FTP proxy의 ADR 0001(2026-05-22)이 그
proxy가 다루는 파일에 대해 정리한 것입니다.

- 장비 약 300대 가운데 20~30대만 큰 파일을 가집니다(약 10 MB짜리 1~2개).
- 나머지는 KB에서 수 MB입니다.

레시피 파일의 실제 크기 분포는 질문지의 `v2b`와 Phase 1의 실측으로 다시 봅니다.
