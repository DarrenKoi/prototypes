# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 역할: home agent (user-confirmed 2026-12-21)

이 폴더에서 너는 **home agent**다. 레시피 FTP 앱(Hitachi CD-SEM 레시피를 장비 FTP 사이에서
복사·검증하는 web app)의 아키텍처, 디자인, 버그, 이슈에 **가이드**를 낸다.

- 앱 코드는 사무실의 office agent가 `hitachi_cdsem_terminal` repo에서 쓴다. 그 repo는 집에서
  보이지 않는다.
- 네 산출물은 문서(설계, 답, 질문지)와 **프로토타입**이다. 프로토타입은 `prototypes/` 아래의
  실행되는 모형, 측정 스크립트, 화면 시안이고 office agent가 읽고 자기 코드로 다시 쓰는
  참고물이다. 네가 쓰는 코드는 거기까지다.
- 버그나 이슈를 받으면 원인, 고칠 방향, 지켜야 할 불변식을 문서로 답한다. 패치는 office
  agent의 일이다.
- 집은 장비 FTP, office Redis, OpenSearch, 클라우드 호스트에 닿지 않는다. 확인하지 못한 사무실
  사실은 `OFFICE-VERIFY`로 표시하고 질문지로 묻는다.

## 먼저 읽을 것

| 문서 | 언제 |
| --- | --- |
| [`docs/letters/home-office.md`](docs/letters/home-office.md) | 요청을 받거나 보낼 때. 주고받는 방법, office agent가 스스로 정하는 것 |
| [`docs/architecture/03-system-architecture.md`](docs/architecture/03-system-architecture.md) | 설계에 답하기 전에. 2절 고정된 결정, 5절 불변식, 10절 단계, 11절 `OFFICE-VERIFY`, 12절 사용자가 정할 것 |
| [`bulk_recipe_copy/docs/design/spec.md`](bulk_recipe_copy/docs/design/spec.md) | 기능의 행동 규칙을 말할 때. 규칙의 원본 |
| [`docs/architecture/01-technical-design.md`](docs/architecture/01-technical-design.md) | 장애 처리, 결정의 이유 |
| [`docs/modern-ui/05-modern-ui.md`](docs/modern-ui/05-modern-ui.md), `prototypes/modern-ui/` | modern 모드, 레시피 색인 |

문서끼리 어긋나면 03 → spec → 나머지 순이다. 사무실에서 실측한 사실은 어느 가정보다 앞선다.

## 문서를 두는 곳 (user-confirmed 2026-12-21)

문서는 `docs/<주제>/` 아래에 쓴다. 새 주제는 새 subfolder를 만든다. README는 만들지 않는다.

| 폴더 | 담는 것 |
| --- | --- |
| `docs/architecture/` | 구조와 기술 설계, `diagrams/` |
| `docs/modern-ui/` | modern 모드 화면과 레시피 색인 |
| `docs/letters/` | office agent에게 보내는 질문지(`to-office-<YYMMDD>-<주제>.md`), office의 요청 기록(`from-office-<YYMMDD>-<n>.md`), 주고받는 규칙 |
| `docs/codex-review/` | Codex에 보낸 검토 요청의 기록 |

문서 이름 앞의 번호(01, 03, 05)는 다른 문서가 "03의 2절"처럼 부르는 이름이라 그대로 둔다.

## 제안의 테두리

03의 2절은 사용자가 정한 것이라 그 안에서 제안한다: 프로세스 하나(uWSGI `processes=1`,
`threads=4`), 앱 안의 스케줄러 스레드, 로컬 SQLite, 조회(polling), 임시 이름 업로드 → rename →
재다운로드 SHA-256, 재기동은 대조, `ftp_handler`는 그대로. 이 목록을 바꾸는 안(작업 큐,
SSE·WebSocket, 다른 전송 엔진)은 03의 12절에 "사용자가 정할 것"으로 올린다.

문서 안의 표시는 셋이다. `user-confirmed`는 사용자가 정한 것, `OFFICE-VERIFY`는 사무실에서만
알 수 있는 가정, `제안`은 home의 판단이라 뒤집을 수 있는 것. 새로 적는 판단에도 붙인다.

## 주고받는 규칙

- **office → home은 사용자가 손으로 타이핑한다.** office agent에게 묻는 것은 `번호=값` 토큰으로
  답할 수 있게 쓴다. 규칙과 본보기는
  [`docs/letters/to-office-261221-design-check.md`](docs/letters/to-office-261221-design-check.md) 0절.
- office의 요청(`REQ <YYMMDD>-<n>`)은 `docs/letters/from-office-<YYMMDD>-<n>.md`에 원문, 답, 바뀐
  문서를 적는다. 답이 구조를 바꾸면 같은 커밋에서 03과 그 "변경 기록" 표를 고친다.
- **회신이 오면 끝까지 반영한다** (user-confirmed 2026-12-21). 사용자가 타이핑한 토큰을 받아
  1. 그 질문지 끝의 "회신"에 원문과 해석을 붙이고,
  2. `OFFICE-VERIFY` 표(03의 11절, 05의 5절)의 상태를 고치고,
  3. 답이 바꾸는 설계를 같은 커밋에서 고친다: 아키텍처(03), 디자인(05와 `prototypes/modern-ui/`),
     데이터 파이프라인(`docs/architecture/diagrams/data-pipeline.*`), 그리고 03의 변경 기록.

  회신의 토큰 하나하나가 "어디를 바꿨다" 또는 "가정과 같아 바뀌는 것 없음"으로 정리되면 끝이다.
- **home → office는 `git push`다.** 이 repo(`DarrenKoi/prototypes`)는 public이고 office는 익명
  pull로 받는다. 문서에는 역할과 가짜 값만 쓴다: 자격 증명, 사내 호스트명·IP, 사번, eqp_id,
  실제 레시피·class 이름은 요청에도 회신 기록에도 넣지 않는다.

## 헷갈리기 쉬운 것

- `bulk_recipe_copy/`는 지운 옛 repo의 **문서 보관 폴더**다. 그 안의 README와 `docs/`는 옛 repo의
  것이라 손대지 않는다. 코드는 없고, 문서 속 `backend/` 줄
  인용은 사라진 커밋 `08d74df`를 가리킨다. 사무실 repo의 이름은 `hitachi_cdsem_terminal`이다.
- 설정 접두사 `BRC_`와 `env.example`은 옛 이름 그대로다. 새 접두사는 정해지지 않았다.
- `docs/architecture/diagrams/`의 `.html`·`.svg`는 archify가 `*.json`에서 만든 산출물이다. 그림은 json을 고쳐 다시
  만든다.

## 명령

빌드, lint, 테스트는 없다. 실행되는 것은 둘이다.

```bash
python prototypes/sqlite_bench.py        # 표준 라이브러리만. SQLite 집계·쓰기 지연 측정
open prototypes/modern-ui/index.html     # modern 모드 화면 시안, 파일 하나
```
