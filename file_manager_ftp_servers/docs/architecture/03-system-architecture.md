# 레시피 FTP 앱: 시스템 아키텍처

2026-12-18 · 상태: 구현 기준 · 작성: home agent · 받는 쪽: office agent

## 0. 이 문서가 하는 일

- **코드는 처음부터 다시 씁니다.** 예전 `bulk_recipe_copy` 코드는 남기지 않았습니다. 이
  문서가 구조, 모듈, 불변식, 구현 순서의 기준입니다.
- **행동 규칙의 원본은 [`spec.md`](../spec/spec.md)입니다.** 여기에 다시
  적지 않습니다. 이 문서는 spec에 없는 것만 적습니다: 전체 구조, 모듈 사이의 약속, spec 뒤에
  바뀐 것(6절), Phase 2 이후.
- **표시.** `user-confirmed`는 사용자가 정한 것, `OFFICE-VERIFY`는 사무실에서만 알 수 있는
  가정, `제안`은 home agent의 판단이라 사용자나 office agent가 뒤집을 수 있는 것입니다.
- 이 폴더를 어떻게 읽고 home에 어떻게 묻는지는
  [`docs/letters/office-start-here.md`](../letters/office-start-here.md)에 있습니다.

## 1. 한눈에

```mermaid
flowchart LR
  B["브라우저<br/>Nuxt SPA"] -->|"LASTUSER 쿠키"| G["사내 게이트웨이"]
  G --> R
  subgraph U["uWSGI 프로세스 1개 (Flask)"]
    R["요청 스레드 4<br/>API, SPA 서빙"]
    S["스케줄러 스레드 1"]
    W["job 스레드<br/>수집 1, 그 뒤 장비 작업자 N"]
    S -->|"시작"| W
  end
  R -->|"읽기만: 탐색, 사전 점검"| T[("장비 FTP<br/>Hitachi CD-SEM")]
  W -->|"읽기, 쓰기"| T
  R --> D[("SQLite WAL<br/>job, file 상태")]
  S --> D
  W --> D
  W --> F[("스냅샷 폴더<br/>로컬 디스크")]
  R -->|"읽기 전용"| X[("office Redis<br/>sem_list")]
```

| 바깥 시스템 | 이 앱이 하는 일 | 쓰는가 |
| --- | --- | --- |
| 장비 FTP | 원본에서 읽고, 대상의 같은 경로에 쓰고, 다시 읽어 대조 | 전송 엔진만 씀 |
| office Redis | 장비 명부(`sem_list`: eqp_id, eqp_ip, fab, 모델) | 읽기 전용 |
| 사내 게이트웨이 | `LASTUSER` 쿠키로 신원 | 해당 없음 |
| MinIO | 덮어쓰기 전 백업 보관(Phase 3) | Phase 3부터 |

색인과 MinIO까지 넣은 전체 그림은 [`diagrams/system-architecture.svg`](diagrams/system-architecture.svg),
바이트와 상태가 가는 길은 [`diagrams/data-pipeline.svg`](diagrams/data-pipeline.svg)입니다. 같은 이름의
`.html`을 열면 확대와 경로 따라가기가 됩니다.

흐름을 단계별로 본 그림은 [`diagrams/data-flow.svg`](diagrams/data-flow.svg), 파일 하나의 상태와
장애 복구는 [`diagrams/file-recovery.svg`](diagrams/file-recovery.svg)입니다.

## 2. 고정된 결정 (다시 열지 않음)

출처는 `handoff.md` r3, `spec.md`, `ops-261027.md`의 user-confirmed 항목입니다. 조회 방식
한 줄만 `threads=4`에서 따라 나온 것입니다(01의 5절). 이 목록에 닿는 변경은 home을 거쳐
사용자가 정합니다.

| 결정 | 한 줄 이유 |
| --- | --- |
| Flask가 빌드된 Nuxt 4 SPA(`ssr: false`)를 서빙, UI는 Nuxt UI | SKEWNONO와 같은 모양, 복사할 플러밍이 전부 Flask |
| uWSGI `processes=1`, `threads=4`, `enable-threads`, `lazy-apps` | 스케줄러와 전송이 한 프로세스에만 있어 같은 job을 두 번 보내지 않음 |
| `harakiri`, `max-requests`, `reload-on-rss`, 야간 재기동 없음. `touch-reload`는 수동 | 사람이 고르지 않은 시점에 모든 전송이 끊기지 않게 |
| 상태는 로컬 SQLite, 스냅샷은 로컬 폴더. Redis는 명부 읽기만 | 프로세스가 하나라 공유할 상대가 없음 |
| 스케줄러는 앱 안의 스레드. Celery, RQ, spooler, mule을 쓰지 않음 | 새 인프라 없이 재기동 대조가 복구를 맡음 |
| 진행 표시는 조회(polling). SSE, WebSocket을 쓰지 않음 | 요청 슬롯이 4개 |
| `ftp_handler`를 고치지 않고 복사해 씀. 고칠 일은 upstream `flask_modules`에서 | SKEWNONO 사본과 같게 유지 |
| 쓰기는 임시 이름 업로드 뒤 rename. 성공의 근거는 재다운로드 SHA-256뿐 | 반쪽 파일이 원래 이름으로 남지 않음 |
| 재기동 복구는 재전송이 아니라 대조. 실패한 파일을 앱이 스스로 다시 보내지 않음 | 장비에 불필요한 쓰기를 하지 않음 |
| 선택 단위는 레시피, 쓰는 곳은 원본과 같은 경로 | 사용자가 경로를 정하지 못하게 |
| Hitachi 전용, 실행자 본인 확인이 전부, `.env` 허용 목록 | spec "Out of Scope" |

## 3. 런타임: 스레드마다 만질 수 있는 것

| 스레드 | 수 | 하는 일 | 장비 FTP | SQLite |
| --- | --- | --- | --- | --- |
| 요청 | 4 (uWSGI) | API 응답, SPA 서빙 | 읽기만, deadline 5초 | 조회, job 생성·취소·닫기 |
| 스케줄러 | 1 (부팅 때) | 기동 대조가 끝난 뒤 시작 판정, 예산 예약 | 닿지 않음 | 조회, 상한을 넘는 job을 사유와 함께 종료 |
| 기동 대조 | 부팅 때 한 번 | 전송 엔진이 끊긴 file을 대상과 대조. 요청 스레드 밖에서 돌고, 끝나야 새 전송이 시작됨 | 대상 읽기만 | file 상태 재판정 |
| 수집 | job당 1 | 원본을 스냅샷 폴더로 | 원본 읽기 | manifest와 file 행 기록 |
| 장비 작업자 | 대상당 1 (Phase 2에서 세션 수만큼) | 재확인, mkdir, put, 재다운로드 대조 | 대상 읽기·쓰기 | file 상태 전이 |

- 수집과 장비 작업자의 합은 예산(`BRC_MAX_THREADS`, 기본 32) 안에 있습니다. 판정과 예약은
  스케줄러 한 곳에서 합니다(spec "스케줄러").
- `harakiri`가 없으므로 걸린 요청은 앱 안의 deadline이 끝냅니다. FTP를 쓰는 모든 호출에
  시간·크기·항목 수 상한을 둡니다. 설정 키는 [`env.example`](../deployment/env.example)에
  있습니다.
- 프로세스가 하나라 요청 하나의 메모리 폭주가 모든 전송을 끊습니다. 새 기능은 요청 하나가
  쥘 수 있는 바이트의 최악값을 계산할 수 있어야 들어옵니다(`ops-261027.md` 2절).

## 4. 모듈

모듈은 인터페이스가 작고 안이 깊게 잡습니다. 아래 이름은 역할이고, 파일 배치는 office
agent가 정합니다.

| 모듈 | 호출자가 아는 것 | 안에 숨기는 것 |
| --- | --- | --- |
| 앱 팩토리 | 장비 명부, `connect`, 저장 위치, 설정을 받아 WSGI 앱을 돌려줌. 테스트용 "큐가 빌 때까지 처리" | 스레드 기동, 배선 |
| 장비 명부 | 장비 목록, `eqp_id` → 장비 | Redis parquet 읽기, Hitachi만 거르기 |
| 장비 연결 | `connect(장비)` → `FtpClient`와 같은 메서드와 예외를 가진 객체 | 계정, 인코딩, timeout |
| 레시피 레이아웃 | 경로 성분 검증, `(class, idw, idp)` → `.idp`, raw 폴더, `.idw` 경로 | V2의 답 전부. 순수 함수 |
| 원본 탐색 | class 목록, 레시피 목록, raw 폴더 요약 | 목록 명령의 형식, deadline, 항목 상한 |
| 사전 점검 | 선택 → 확인 항목(`class_missing`, `class_exists_other_fab`, `recipe_exists`) | 대상별 읽기 |
| job 저장소 | job 생성, 수집 결과 기록, 파일 집기, 파일 종료, 진행 집계, 결과 트리, 취소, 닫기 | SQL, 트랜잭션, 집계 |
| 스케줄러 | 새 job 알림, 대기 순번 | FIFO, 장비 겹침, 예산 |
| 전송 엔진 | job 하나를 끝까지 실행, 기동 대조 | 수집, 장비 작업자, 재시도, 장애 분류, 스냅샷 수명 |
| HTTP API | 7절 | 인증, 신뢰 경계 검증 |

**seam은 셋입니다.** 장비 명부, 장비 연결, 저장 위치는 앱 팩토리가 주입받고, 각각 adapter가
둘입니다(운영, 가짜). 나머지 모듈 사이에는 추상 클래스를 두지 않습니다. 구현이 하나뿐인
곳입니다.

| seam | 운영 adapter | 가짜 adapter |
| --- | --- | --- |
| 장비 명부 | office Redis `sem_list` | 고정 목록 |
| 장비 연결 | `ftp_handler.core.client.FtpClient` | 메모리 파일 트리. 실제 `put`과 **같은 단계에서** 실패함: STOR 중단, 임시 파일 정리 실패, `DELE` 앞과 뒤, `RNTO` 거부, 응답 유실. 테스트는 대상과 임시 파일의 최종 내용까지 봄 |
| 저장 위치 | `BRC_VAR_DIR`(번들 밖 로컬 디스크) | `tmp_path` |

seam은 두 곳에서 늘어납니다. modern 모드의 **레시피 색인**(읽기 전용, [`05-modern-ui.md`](../modern-ui/05-modern-ui.md) 3절)과
Phase 3의 백업 보관소(MinIO)입니다. 둘 다 로컬 경로 주입으로 대신할 수 없습니다.

전송 엔진 안에서는 "무슨 일이 났는가 → 어떤 상태로 둘 것인가"의 판정을 FTP 호출과 떨어뜨려
둡니다. 추상 클래스 없이 함수 하나면 되고, 가짜 장비와 운영이 같은 판정을 탑니다.

**전송 엔진이 쓰는 `FtpClient` 메서드.** `list_details`, `download`, `put(overwrite=)`,
`replace`, `mkdir(floor=)`. `upload`(덮어쓰는 STOR), `remove`, `rmdir`, `web_app`, `proxy`는
쓰지 않습니다.

**의존 방향.**

- 원격 경로는 레시피 레이아웃만 조립합니다.
- 장비에 쓰는 호출은 전송 엔진에만 있습니다.
- SQL은 job 저장소에만 있습니다.
- 실행자는 인증 모듈에서만 옵니다. 요청 본문의 값은 신원으로 쓰지 않습니다.

**테스트는 HTTP API와 가짜 장비를 거칩니다.** 재기동은 같은 SQLite와 같은 가짜 장비 위에 앱을
다시 만들어 시험합니다(spec "Testing Decisions"). 같은 가짜 장비로 집과 사무실 localhost
실행도 띄웁니다.

## 5. 데이터와 불변식

논리 모델입니다. 표의 모양은 job 저장소 안의 일이고, 지킬 것은 아래 불변식입니다.

| 묶음 | 키 | 담는 것 |
| --- | --- | --- |
| job | `job_id`(SQLite가 부여, FIFO 순서) | 실행자, 확인 시각, 원본 장비, class, idw 포함 여부, 폴더 생성 허락 대상, 수집 결과와 사유, manifest 해시, 스냅샷 폴더, 취소 플래그, "전송 불가" 사유, 닫힘 |
| job의 쌍 | `(job_id, 대상 장비, idw, idp)` | **job에 실제로 남은 쌍만.** 덮어쓰기 허락 여부, 첫 쓰기 판정(`미정`, `시작함`, `거절`), 대상에만 있는 파일 수 |
| job의 대상 | `(job_id, 대상 장비)` | 쓰기 중지 사유(D2) |
| manifest | `(job_id, 상대 경로)` | 크기, SHA-256 |
| file | `(job_id, 대상 장비, 대상 경로)` | 소속 쌍, 상태, 실패 사유, 임시 파일 경로, 끝난 순번 |

상태는 file에만 있고 위는 집계합니다. file 상태는
`pending → in_progress → verified | failed | uncertain`이며, 장애별 판정은
[`01-technical-design.md`](01-technical-design.md) 4절의 표가 spec보다 최신입니다.

**불변식**

1. `verified`는 올린 파일을 다시 내려받은 SHA-256이 manifest와 같을 때만 됩니다.
2. manifest, file 행(대상 × 파일, `pending`), 수집 결과 `완료`는 한 트랜잭션으로 씁니다.
3. 파일 집기는 `pending`일 때만 성립하는 갱신 하나이고, 같은 트랜잭션에서 취소 플래그를
   봅니다. 경로 하나는 작업자 하나만 잡습니다.
4. 기록된 manifest와 기대 해시는 재수집 결과로 덮어쓰지 않습니다.
5. 알 수 없는 것은 `uncertain`으로 남기고, 출처를 모르는 임시 파일은 그대로 둡니다.
6. 스냅샷 바이트는 올리기 직전에 해시를 다시 확인하고, 확인한 그 바이트를 보냅니다.
7. 요청 스레드는 장비에서 읽기만 합니다.
8. 조회 응답에 FTP 계정과 로컬 스냅샷 경로를 넣지 않습니다.
9. file 행은 job에 남은 쌍에 대해서만 만듭니다. 사용자가 덮어쓰기를 거절한 쌍은 대상과 레시피
   목록의 곱에서 되살아나지 않습니다.
10. 쌍의 첫 쓰기 판정은 그 쌍의 첫 `mkdir` 전에 기록합니다. 재기동 뒤 `시작함`인 쌍은 재확인을
    다시 하지 않습니다. 앱이 직접 만든 raw 폴더를 "확인 뒤 대상에 생김"으로 읽지 않기
    위해서입니다.
11. 쌍의 거절과 대상의 쓰기 중지는 file 상태와 따로 기록하고, 재기동 대조로 `pending`이 된
    file에도 취소·"전송 불가"와 함께 다시 적용합니다.
12. `uncertain`은 다시 쓰기로 이어지지 않습니다. 대조에서 `verified`나 `failed`로만 바뀝니다.
    `pending`으로 돌아가는 것은 이번 재기동으로 끊긴 `in_progress`뿐입니다(D4).

## 6. spec 뒤에 바뀐 것 (Phase 1에 넣음)

spec은 2026-10-18 기준입니다. 아래 넷은 그 뒤에 나왔고, 코드를 새로 쓰므로 처음부터
넣습니다.

**D1. 가벼운 진행 조회.** 상세 화면은 전체 트리 대신 `GET /api/jobs/{id}/progress`를 1초
주기로 부릅니다. 근거와 대안은 01의 3절 "변경 B"와 5절입니다.

- 앞 응답이 끝난 뒤 1초 후에 다음 요청을 보냅니다. 숨겨진 탭에서는 멈춥니다.
- 전체 트리(`GET /api/jobs/{id}`)는 장비를 펼칠 때와 job이 끝났을 때 한 번 부릅니다.
- 수집 단계의 건수는 file 행이 아직 없으므로 프로세스 메모리의 job별 카운터에 둡니다(잠금으로
  보호, 재수집 때 초기화, 끝나면 제거).
- 속도와 남은 시간은 화면이 연속된 두 응답의 바이트 차이로 계산합니다. 파일 안의 바이트
  진행률은 넣지 않습니다.

**D2. 덮어쓰기 중 기존 파일만 사라진 경우.** `put(overwrite=True)`에서 `DELE`가 성공한 뒤
`RNTO`가 거부되면 기존 파일은 없고 새 내용은 임시 파일에만 있습니다. 근거는 01의 4절 "가장
위험한 경우"입니다.

- `FtpClient`는 이때 예외에 `temp_path`를 붙여 줍니다(`core/client.py`의 `put`, 직접 읽어
  확인). 그런데 **`temp_path`는 뜻이 둘입니다.** 업로드가 시간 초과로 끊겨 임시 파일을 치우지
  못한 경우에도 같은 속성이 붙고, 그때의 임시 파일은 반쪽일 수 있습니다. 예외만으로는 둘을
  가를 수 없고, 나중에 대상 경로를 읽어도 가를 수 없습니다(원래 없던 파일일 수 있음).
- **upstream 변경이 필요합니다.** `flask_modules`의 `put`이 "`DELE`가 성공한 뒤 `RNTO`가
  거부됨"을 예외에 따로 표시해야 합니다. home이 준비합니다(12절 6번).
- 표시가 있으면: `failed`("기존 파일 없음"), 임시 경로를 file 행에 기록, 결과 화면에 "기존
  파일 없음, 새 사본은 임시 경로"로 따로 표시.
- 표시가 없는 동안: 덮어쓰기 모드에서 `temp_path`가 붙은 실패는 삭제 여부를 단정하지 않고
  `uncertain`으로 두며 임시 경로를 기록합니다. 임시 파일을 "새 사본"이라고 부르지 않습니다.
- 어느 쪽이든 그 장비는 그 job에서 새 쓰기를 멈추고(job의 대상에 사유 기록) 남은 `pending`은
  `failed`가 됩니다.

**D3. `replace()` 우선.** `FtpClient.replace()`(2026-11-04 추가)는 `DELE` 없이 `RNTO`로 바꿔
파일이 없는 순간이 없습니다. V3a가 "덮음"이면 덮어쓰기를 `replace()`로 하고, "거부"이거나
아직 모르면 `put(overwrite=True)`로 합니다. 장비 모델마다 답이 다르면 home에 알려 주십시오.
spec "Further Notes"의 V3a 줄이 허용한 변경입니다.

**D4. 지난 job의 덮어쓰기 허락은 되살아나지 않습니다.** `제안`이며 spec "재기동 대조 복구"의
확정 문장 하나를 좁히므로 사용자 확인을 기다립니다(12절 7번). Codex가 찾았고 spec 본문으로
확인했습니다.

- 빈틈: job A의 파일이 `uncertain`으로 끝나면 A는 장비를 놓습니다(spec "스케줄러"). 사용자가
  고친 레시피를 job B로 같은 경로에 보내 검증까지 마칩니다. A를 닫지 않은 채 재기동하면 spec의
  규칙은 A의 `uncertain`을 다시 읽고, B가 쓴 내용이 A의 해시와 다르므로 `pending`으로 되돌려
  A의 허락으로 **B의 새 파일을 옛 내용으로 덮고 `verified`로 표시합니다.**
- 규칙: 재기동 대조에서 `pending`으로 돌아가는 것은 이번 재기동으로 끊긴 `in_progress`뿐입니다.
  그 job은 끊기는 순간까지 장비를 잡고 있었으므로 사이에 다른 job이 끼지 못했습니다.
- 전부터 `uncertain`이던 file은 대상의 해시가 같으면 `verified`, 다르거나 없으면
  `failed`("대상의 내용이 다름" 또는 "대상에 없음"), 읽지 못하면 `uncertain` 그대로입니다. 다시
  보내려면 사용자가 새 job을 만들어 사전 점검과 확인을 다시 거칩니다.
- 01의 4절 표에서 "프로세스 재기동" 줄과 그 아래 문단은 이 규칙으로 읽습니다.

## 7. HTTP API

spec "HTTP API"의 표에 한 줄이 늘었습니다. 전부 JSON이고 `/api` 아래입니다.

| 메서드 | 경로 | 하는 일 |
| --- | --- | --- |
| GET | `/api/me` | 신원과 허용 여부 |
| GET | `/api/tools` | Hitachi 장비 목록 |
| GET | `/api/tools/{eqp}/classes` | class 목록 |
| GET | `/api/tools/{eqp}/classes/{class}/recipes` | 레시피 목록(idw, idp, 수정 시각) |
| GET | `/api/tools/{eqp}/classes/{class}/recipes/{idw}/{idp}` | raw 폴더 파일 수와 총 크기 |
| POST | `/api/preflight` | 사전 점검 항목 |
| POST | `/api/jobs` | 선택과 허락으로 job 생성 |
| GET | `/api/jobs` | job 목록(집계, 대기 순번, 수집 결과) |
| GET | `/api/jobs/{id}/progress` | **신규(D1).** 진행 집계 |
| GET | `/api/jobs/{id}` | 장비 → 레시피 → 파일 결과 트리 |
| POST | `/api/jobs/{id}/cancel` | 취소 플래그(실행자만) |
| POST | `/api/jobs/{id}/close` | 닫기와 스냅샷 삭제(실행자만, 끝난 job만) |

| 상황 | 응답 |
| --- | --- |
| `LASTUSER` 없음 | 401 |
| 허용 목록에 없음, 실행자가 아닌 사용자의 취소·닫기 | 403 |
| 장비에 닿지 않음(탐색, 사전 점검) | 502와 사유. 빈 목록으로 돌려주지 않음 |
| 경로 성분이 유효하지 않음, 대상이 하나도 남지 않음, 상한 초과 | 4xx와 사유. job을 만들지 않음 |

`progress`가 담는 정보는 아래와 같습니다. 필드 이름은 `제안`이고 담는 정보가 약속입니다.

```json
{
  "job_id": 12,
  "phase": "transferring",
  "collect": { "result": "완료", "files_done": 2000 },
  "totals": { "files": 30000, "pending": 21000, "in_progress": 15, "verified": 8980,
              "failed": 4, "uncertain": 1, "bytes_total": 6000000000, "bytes_verified": 1796000000 },
  "targets": [
    { "eqp_id": "EQP01", "pending": 1400, "in_progress": 1, "verified": 599, "failed": 0,
      "uncertain": 0, "bytes_verified": 119800000, "current": ["data/IDW/IDP/f600.dat"],
      "stopped": null, "outcome": null }
  ],
  "recent_failures": [ { "eqp_id": "EQP07", "path": "data/IDW/IDP/f12.dat", "reason": "해시 불일치" } ]
}
```

- 처리 건수(`pending`과 `in_progress`가 아닌 것)와 검증된 바이트를 구분해 보냅니다. "처리율
  100%"와 "전체 성공"이 다른 것이기 때문입니다.
- 수집 중에는 file 행이 없습니다. `collect.files_done`만 보내고 `totals`와 처리율은 비워 둡니다.
- `current`는 목록입니다(Phase 2에서 세션마다 하나). `recent_failures`는 끝난 순번의 역순으로
  개수를 정해 자르고, 집계와 같은 읽기 트랜잭션에서 조회합니다.
- `outcome`은 그 장비의 모든 file이 끝났을 때만 값이 있습니다(불명확, 일부 실패, 전부 검증됨).
- 건수와 바이트는 file과 manifest를 묶은 `GROUP BY` 하나로 냅니다. **집에서 잰 값:** 30,000행에서
  그 조회 한 번이 11~16 ms였고, 쓰기 스레드 32개가 상태 전이 60,000건을 쉬지 않고 쓰는 동안
  `SQLITE_BUSY`는 0건, 갱신 한 건의 최대 대기는 0.8초였습니다(Apple Silicon, SQLite 3.50, WAL,
  `synchronous=NORMAL`, 연결 대기 10초).
- 이 수치는 **집계 쿼리와 상태 갱신만** 잰 것입니다. 전송 중 파일, 최근 실패, JSON 직렬화,
  취소 확인은 들어 있지 않고 클라우드는 CPU 1개입니다. V4a에서 같은 스크립트
  ([`prototypes/sqlite_bench.py`](../../prototypes/sqlite_bench.py), 표준 라이브러리만 씀)를 돌리고,
  구현 뒤에는 `progress` 응답 전체의 p95·p99를 여러 사람이 볼 때의 조건으로 잽니다.

## 8. 화면

Nuxt 4 SPA(`ssr: false`), Nuxt UI, 시각 언어는 SKEWNONO의 `DESIGN.md`와 `--sk-*` 토큰을
복사합니다. 화면 흐름은 spec "화면"과 User Stories가 원본입니다.

| 화면 | 부르는 API | 메모 |
| --- | --- | --- |
| 원본 장비 → class → 레시피 표 → 대상 선택 | `tools`, `classes`, `recipes`, `recipes/{idw}/{idp}` | 이름 거르기와 정렬은 받은 결과에서 |
| 확인 팝업 | `preflight`, `POST jobs` | 폴더 생성과 덮어쓰기를 항목별로 고름 |
| 작업 목록 | `GET jobs` | 대기 순번, 다른 사람의 job도 보임 |
| 작업 상세 | `progress`(1초), 펼칠 때 `GET jobs/{id}` | 재시도는 실패·불명확 대상을 골라 사전 점검부터 다시 |
| 막힘 안내 | `me` | 403일 때 누구에게 요청할지 |

조회 주기 규칙(D1)은 한 곳(composable 하나)에 두고 목록과 상세가 같이 씁니다.

**classic과 modern.** 화면은 두 모드를 전환합니다(사용자, 2026-12-18). classic은 장비 화면을 닮은
"장비 먼저" 흐름이고 위 표가 그것입니다. modern은 SKEWNONO의 레시피 색인으로 "어느 장비에 어느
version이 있는지"를 먼저 보여 주는 "레시피 먼저" 흐름이며 설계와 화면 3안은
[`05-modern-ui.md`](../modern-ui/05-modern-ui.md)에 있습니다. 두 모드는 같은 사전 점검, 같은 job API, 같은 작업
목록과 결과 화면으로 끝납니다.

## 9. 배포와 설정

- [`wsgi.ini`](../deployment/wsgi.ini)를 그대로 씁니다. 슬롯 사정으로 달라지는 줄(포트
  등)만 다르게 두고, 그 사본에 `harakiri`, `max-requests`, `reload-on-rss`가 들어가지 않게
  합니다.
- 설정은 `.env`이고 키는 [`env.example`](../deployment/env.example)에 있습니다. 접두사
  `BRC_`와 앱 이름은 12절 5번이 정해지면 바뀔 수 있습니다.
- `BRC_VAR_DIR`는 번들 밖의 로컬 디스크입니다. SQLite WAL은 네트워크 파일시스템에서 깨집니다.
- CPU 1개로 시작하고 `OMP_NUM_THREADS=1`을 둡니다(`ops-261027.md` "배포 전 확인").
- localhost 실행은 `python index.py`이고 uWSGI 설정을 읽지 않습니다. `BRC_DEV=1`이면 가짜
  명부와 가짜 장비로 뜹니다.

## 10. 단계

순서는 `제안`입니다. Phase 0과 1은 지금 시작할 수 있고, 2~4는 표의 조건이 풀려야 합니다.

| 단계 | 내용 | 시작 조건 | 끝난 것으로 보는 기준 |
| --- | --- | --- | --- |
| 0. 실측 | V2, V3을 편지의 스크립트로 확인 | 장비 담당자가 유휴 장비 한 대를 허락(쓰기 조사인 V3) | 11절 표의 V2, V3 칸이 채워짐 |
| 1. 횡전개 | spec 전체 + 6절의 D1~D3. [티켓 01~14](../spec/tickets/00-index.md) 순서 | 없음(0과 나란히 진행. V2 답은 레이아웃 모듈과 티켓 13에만 닿음) | 티켓 14의 손 점검표 통과 |
| M. modern 모드 | [`05-modern-ui.md`](../modern-ui/05-modern-ui.md): 레시피 색인 seam, 읽기 API 셋, 화면 | 05의 6절 1·2번, V5a, V5c. classic의 사전 점검과 job 생성이 동작 | 색인이 끊겨도 classic으로 복사가 끝까지 됨 |
| 2. 장비당 다중 세션 | 01의 3절 "변경 A" | 구현과 시험: Phase 1 완료. **운영에서 기본값을 1보다 올리는 것:** V3d, V4b, V4c, 12절 1번 | 두 세션의 거절·중지 경합 테스트 통과, 4세션에서 티켓 14 점검표 재통과 |
| 3. 덮어쓰기 전 백업 | 01의 7절. home이 설계를 먼저 냄 | 12절 2번 | 설계 때 정함 |
| 4. 레시피 보기·수정 | 설계 없음. home이 요구를 받아 설계를 먼저 냄 | 12절 3번 | 설계 때 정함 |

**Phase 0을 먼저 두는 이유.** 답에 따라 레이아웃 모듈의 경로(V2a, V2b), 탐색의 목록
명령(V2c), 덮어쓰기 경로(V3a, D3), class 폴더 확인 항목(V3b)이 바뀝니다. 바뀌는 자리는 spec
"Further Notes"의 표에 있습니다.

**Phase 2를 나누는 이유.** 기본 세션 수는 1이고 spec 44번("장비 FTP에 연결을 하나만")을 바꾸는
결정이 필요합니다. Phase 1에서 미리 잡아 둘 모양은 넷입니다. 이것이 빠지면 Phase 2에서 전송
엔진을 다시 쓰게 됩니다(Codex 지적).

- 파일 집기는 조건부 갱신(불변식 3).
- 쌍의 첫 쓰기 판정과 거절은 file 전송과 따로 기록(불변식 10, 11). 두 세션이 같은 레시피의 다른
  파일을 잡은 뒤 한쪽이 거절을 내면, 다른 쪽의 `in_progress`도 그 거절을 따라야 합니다.
- 대상의 쓰기 중지도 따로 기록(불변식 11).
- 스케줄러의 예약량을 대상 수와 다른 값으로 둘 수 있게(Phase 2에서 `대상 수 × 세션 수`).

Phase 2가 더하는 것은 장비당 작업자 N개, 레시피별 잠금, 공유 `.idw`를 관련 파일이 실제로 끝난
뒤 한 번, "대상에만 있는 파일" 집계를 실제로 마지막에 끝난 파일 직전에 하는 것입니다.

**여러 사람이 같이 쓸 때의 연결 수 (`제안`, 2026-12-21).** 배포하면 여러 사람이 같이 쓰므로
(사용자), 시험에서 나온 연결 수를 job 하나가 다 쓰게 두지 않습니다. 상한은 셋이고 지키는 것이
서로 다릅니다.

| 상한 | 지키는 것 | 지금 | 제안 |
| --- | --- | --- | --- |
| 전체 예산 | 호스트와 네트워크 | `BRC_MAX_THREADS` 32. 수집과 장비 작업자만 셈. 요청 스레드 4개의 FTP 읽기는 밖(요청 하나가 연결을 하나씩 연다고 보면 +4) | 시험에서 안정적이던 총 연결 수에서 요청 몫을 뺀 값 이하 |
| 장비당 상한 | 장비의 FTP 서버, 같은 장비를 쓰는 다른 도구 | 작업자 1. 요청 스레드가 같은 장비에 몇 개 붙는지는 세지 않음 | 장비 연결 seam 안에서 장비별로 셈: 작업자 S + 조회 1. 넘는 조회는 deadline 안에서 기다리다 "장비 사용 중"으로 끝남. S는 장비가 받는 수에서 조회 1과 다른 도구(`msr_image` 등)의 몫을 뺀 값 |
| job당 몫 | 다른 사람의 대기 시간 | 없음. Phase 2는 `대상 수 × 세션 수`를 전부 예약 | job의 장비당 세션 수를 시작할 때 `min(S, max(1, 몫 ÷ 대상 수))`로 정하고 도는 중에는 바꾸지 않음. 몫은 예산의 절반 |

- 장비가 겹치는 job은 지금도 차례로 돕니다(spec 스케줄러 규칙 1). 이 제안이 줄이는 것은 장비가
  겹치지 않는데 예산이 없어 기다리는 경우입니다.
- 예(예산 32, S 4): 대상 8대인 job은 몫 16에서 장비당 2세션, 대상 4대인 job은 4세션, 대상
  20대인 job은 1세션(예약 20)입니다.
- 숫자는 [질문지](../letters/to-office-261221-design-check.md) 6절의 회신으로 정합니다. 구현은 Phase
  2이고, Phase 1에서 미리 잡아 둘 모양(위의 넷)은 바뀌지 않습니다.

**Phase 4에 대해 지금 아는 것.** SKEWNONO의 "recipe 열어보기"가 `.idp`를 내려받아 사무실 전용
파서로 표 세 개를 만듭니다(`docs/datatables/hitachi/recipe_idp.txt`). 수정한 레시피를 장비에
되돌려 쓰는 일은 2절의 쓰기 규칙(임시 업로드 뒤 rename, 재다운로드 대조)을 그대로 따라야
하고, 요청 하나의 메모리 상한이 계산되어야 합니다(3절).

## 11. OFFICE-VERIFY 목록

회신은 `번호=값` 토큰입니다(예: `v3a=r`). 값의 보기와 회신 틀, 새 repo에 관한 질문(n1~n4)은
[질문지](../letters/to-office-261221-design-check.md)에 있고, 스크립트는
[편지](../letters/to-office-261018-recipe-copy.md)에 있습니다.

| 번호 | 질문 | 지금의 가정 | 확인 방법 | 상태 |
| --- | --- | --- | --- | --- |
| V1 | 클라우드 슬롯에서 장비 FTP, office Redis, `LASTUSER`에 닿는가 | 닿음 | | user-confirmed 2026-10-18 |
| V2a | `.idw` 파일의 위치 | `data/{idw}.idw` | 편지 1절 `L1`~`L3` | 미확인 |
| V2b | raw 폴더의 내용, 복사에서 뺄 파일 | 하위 전체, 제외 없음 | 편지 1절 `L4` | 미확인 |
| V2c | `data/*/*.idp`를 명령 한 번으로 얻는가 | 얻음(형식 모름) | 편지 1-1절 `R1`~`R3` | 미확인 |
| V3a | `RNTO`가 기존 파일을 덮는가 | 덮지 않을 수 있음 | 편지 2절 `D`, `E` | 미확인 |
| V3b | `MKD`가 되는가, 중첩이 한 번에 되는가 | 되며 한 단계씩 | 편지 2절 `A`, `B` | 미확인 |
| V3c | 디렉터리 위로 `RNTO` | 거부 | 편지 2절 `G` | 미확인 |
| V3d | 장비당 동시 세션 수 | 앱 1 + `msr_image` 1 | 장비 담당자, 모델별 시험 | 일부: 클라우드 code server에서 8대 × 4세션 동작(사용자, 2026-12-18). 사무실에서 8대 × 장비당 2~4 연결을 시험했고 배포 상태의 한계를 재는 중(사용자, 2026-12-21). 모든 모델과 `msr_image`·`tool_files` 동시 사용은 미확인. 회신은 질문지 6절(c1~c9) |
| V4a | 클라우드 호스트에서 진행 집계 시간과 SQLite 쓰기 대기 | 집 측정의 몇 배 안 | `python prototypes/sqlite_bench.py` | 미확인 |
| V4b | 1, 2, 4세션의 실제 소요 시간 | CPU 1개라 4배가 안 나올 수 있음 | Phase 1 완료 뒤 같은 job으로 | 미확인 |
| V4c | 다중 세션에 대한 장비 담당자의 동의 | 없음 | 사용자 | 미확인 |
| V4d | 전송 중 RSS 추이 | 최악 4 GB, 평소 수십 MB | `memory-report = true`(티켓 14) | 미확인 |

V5a~V5f(레시피 색인)는 [`05-modern-ui.md`](../modern-ui/05-modern-ui.md) 5절에 있습니다.

## 12. 사용자가 정할 것

modern 모드에 관한 것은 05의 6절에 따로 있습니다.

1. **장비당 세션 수의 상한.** spec 44번을 바꾸는 결정입니다. Phase 2의 조건입니다.
2. **백업의 보존 기간과 복원 범위.** 복원도 장비에 쓰는 일입니다. Phase 3의 조건입니다.
3. **"보기·수정"이 무엇을 뜻하는지.** 어떤 값을 어떤 화면에서 고치는지. Phase 4의 조건입니다.
4. **레시피 밖의 파일·폴더를 고르는 방식이 필요한지.** 필요하면 "원본과 같은 경로에만 쓴다"를
   다시 설계해야 합니다. 지금 설계는 레시피 단위만 다룹니다.
5. ~~**앱 이름.**~~ 2026-12-21에 정해졌습니다(user-confirmed). 사무실의 repo 이름은
   `hitachi_cdsem_terminal`이고 새로 시작합니다. `bulk_recipe_copy`는 옛 repo의
   이름으로만 남습니다. 설정 접두사 `BRC_`를 그대로 쓸지는 정해지지 않았습니다.

6. **upstream `flask_modules` 변경(D2).** `put`이 "`DELE` 성공 뒤 `RNTO` 거부"를 예외에 따로
   표시하게 합니다. home이 변경과 테스트를 준비해도 되는지.
7. **D4를 받아들일지.** spec의 "기존 `uncertain`도 불일치면 `pending`으로"를 "`failed`로"로
   좁힙니다. 장비에 덜 쓰는 쪽이라 03은 D4를 기준으로 적었습니다.
8. **V2c가 "한 번에 안 됨"일 때** idw 폴더마다 LIST(N+1)로 바꿀지(spec "Further Notes").
9. **job 하나가 쓸 수 있는 예산의 몫.** 10절의 제안은 절반입니다. 동시에 쓰는 사람이 몇 명쯤일지에
   달려 있습니다.

01의 8절 5번("가장 위험한 경우의 보완을 먼저 할지")은 코드를 새로 쓰면서 D2로 들어가 없어진
질문입니다.

## 13. home이 만들어 줄 수 있는 것

요청은 [`office-start-here.md`](../letters/office-start-here.md) 4절의 틀로 보냅니다. 장비 없이 집에서 확인할 수 있는 것들입니다.

- 가짜 장비(장애 주입 포함)와 그것으로 도는 전송 엔진의 참고 구현
- 스케줄러 판정, 대조 복구처럼 규칙이 얽힌 부분의 실행되는 모형과 테스트 사례
- 측정 스크립트(`prototypes/`), 실측용 편지
- Phase 3, 4의 설계 문서

## 변경 기록

| 날짜 | 바뀐 것 | 계기 |
| --- | --- | --- |
| 2026-12-18 | 첫 판. spec과 01을 하나의 구조로 묶고 D1~D3, 단계, V 번호를 정함 | 역할 분담 변경(사용자) |
| 2026-12-18 | Codex 검토 반영: D2 판정 방법 교체, D4 추가, job의 쌍·대상 기록과 불변식 9~12, 가짜 장비의 실패 단계, `progress` 예시, Phase 2 조건 분리 | 아래 "Codex 검토" |
| 2026-12-18 | classic/modern 전환과 레시피 색인 seam을 반영(4절, 8절, 10절). 상세는 05 | 사용자: modern 모드에서 SKEWNONO DB 활용 |
| 2026-12-21 | 12절 5번(앱 이름)을 닫음: 사무실 repo는 `hitachi_cdsem_terminal` | 사용자: 사무실에서 새 repo로 시작 |
| 2026-12-21 | 10절에 "여러 사람이 같이 쓸 때의 연결 수"(상한 셋) 제안을 넣고 V3d 상태를 고침 | 사용자: 사무실에서 연결 수 시험 중, 배포하면 여러 사람이 씀 |
| 2026-12-21 | 폴더 정리 2: 옛 문서 폴더 `bulk_recipe_copy/`를 없앰. spec·handoff·티켓은 `docs/spec/`, 운영 메모·`wsgi.ini`·`env.example`은 `docs/deployment/`, datatables는 `docs/datatables/`, 지운 파일에서 남길 것은 `old-repo-carryover.md`. 역할과 주고받는 방법은 `AGENTS.md`로 | 사용자: 필요한 내용만 docs로, `home-office.md`는 `AGENTS.md`로 |
| 2026-12-21 | 폴더 정리: README를 없애고 문서를 `docs/<주제>/`로 옮김(architecture, modern-ui, letters, codex-review). 내용은 그대로 | 사용자: README를 쓰지 않고 docs에 주제별로 |
| 2026-12-21 | 11절의 회신 방식을 `번호=값` 토큰으로 바꾸고 질문지(`docs/letters/to-office-261221-design-check.md`)를 냄 | 사용자: 회신을 손으로 타이핑해 옮김 |
| 2026-12-21 | office agent의 입구를 `docs/letters/office-start-here.md`로 분리. 읽는 순서, 스스로 정하는 것, 먼저 묻는 것, `REQ` 틀이 그리로 가고 `AGENTS.md`는 home agent의 규칙만 남김. 설계 내용은 그대로 | 사용자: office agent가 `AGENTS.md`를 읽으면 자기 지침으로 오해할 수 있음 |

## Codex 검토 (2026-12-18)

요청은 [`04-codex-review-request.md`](../codex-review/04-codex-review-request.md)입니다. 정적 검토였고 Codex는
프로젝트 파일을 고치지 않았습니다.

| 질문 | Codex | 반영 | home의 확인 |
| --- | --- | --- | --- |
| Q1 D2를 대상 읽기로 판정 | **반대** | D2를 upstream 표시 + 그 전에는 `uncertain`으로 교체 | `client.py`의 `put`을 읽어 확인: STOR 시간 초과에서도 `temp_path`가 붙음 |
| Q2 불변식 3이면 Phase 2가 덧붙이기인가 | **반대** | 불변식 10, 11과 10절의 "미리 잡아 둘 모양" | spec "장비 작업자"의 첫 쓰기 재확인 문장으로 확인 |
| Q3 seam 셋 | 조건부 | 가짜 장비의 실패 단계, 스케줄러의 쓰기, 기동 대조 줄, MinIO seam | 03 안의 모순(스케줄러가 조회만)을 확인 |
| Q4 진행 조회와 측정 | 조건부 | 예시 수정, `current` 목록, 측정의 범위 명시. 스크립트는 조건부 갱신과 끝 상태 확인을 넣어 다시 잼 | 다시 돌려 확인 |
| Q5 어긋남과 빠진 것 | 조건부 | job에 남은 쌍을 명시 저장(불변식 9), Phase 2 조건 분리, 12절 8번 | spec "사전 점검"과 재시도 문장으로 확인 |
| Q6 가장 위험한 한 가지 | 옛 허락의 재사용 | D4 | spec "스케줄러"와 "재기동 대조 복구" 본문으로 확인. 실행해 본 것은 아님 |
