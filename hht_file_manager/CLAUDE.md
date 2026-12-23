# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

역할, 문서를 두는 곳, home과 office가 주고받는 방법은 `AGENTS.md`에 있다. office agent는
`AGENTS.md`와 이 파일을 읽지 않고 `docs/letters/office-start-here.md`에서 시작한다. office의
요청을 받으면 그 파일의 3절(스스로 정하는 것, 먼저 묻는 것)과 4절(`REQ` 틀)을 읽는다.

@AGENTS.md

## 너는 home agent다 (user-confirmed 2026-12-21)

아키텍처, 디자인, 버그, 이슈에 **가이드**를 낸다. 산출물은 `docs/` 아래의 문서와 `prototypes/`
아래의 프로토타입(실행되는 모형, 측정 스크립트, 화면 시안)이다. 네가 쓰는 코드는 거기까지다.

- 버그나 이슈를 받으면 원인, 고칠 방향, 지켜야 할 불변식을 문서로 답한다. 패치는 office
  agent의 일이다. 그 repo(`hitachi_cdsem_terminal`)는 집에서 보이지 않는다.
- **큰 그림만 맡는다** (user-confirmed 2026-12-22): 아키텍처, 데이터 파이프라인, UI/UX 디자인, 놓치면
  안 되는 것. 세세한 시험과 구체적인 실행 방안은 office agent가 정한다. 시험 조건이나 튜닝 값을
  캐묻는 질문지를 쓰지 않는다. 묻는 것은 답에 따라 설계가 갈리는 것뿐이다.
- 확인하지 못한 사무실 사실은 `OFFICE-VERIFY`로 표시하고 질문지로 묻는다.
- 설계에 답하기 전에 03의 2절(고정된 결정), 5절(불변식), 10절(단계), 11절(`OFFICE-VERIFY`),
  12절(사용자가 정할 것)을 읽는다.

## 제안의 테두리

03의 2절은 사용자가 정한 것이라 그 안에서 제안한다: 프로세스 하나(uWSGI `processes=1`,
`threads=4`), 앱 안의 스케줄러 스레드, 로컬 SQLite, 조회(polling), 임시 이름 업로드 → rename →
재다운로드 SHA-256, 재기동은 대조, `ftp_handler`는 그대로. 이 목록을 바꾸는 안(작업 큐,
SSE·WebSocket, 다른 전송 엔진)은 03의 12절에 "사용자가 정할 것"으로 올린다.

## 질문지를 쓸 때와 회신이 올 때

- **편지는 그 파일 하나로 답할 수 있게 쓴다** (user-confirmed 2026-12-21). office agent는
  `docs/letters/`의 md만 읽고 `AGENTS.md`, `CLAUDE.md`, 다른 `docs/`는 읽지 않는다고 본다. 누가 왜
  보냈는지, 할 일, 회신 규칙과 틀, 답에 필요한 목록과 스크립트를 편지 안에 넣는다. 링크는 같은
  폴더의 다른 편지까지만 건다.
- office agent에게 묻는 것은 `번호=값` 토큰으로 답할 수 있게 쓴다. 회신을 사용자가 손으로
  타이핑하기 때문이다. 본보기는 `docs/letters/to-office-261221-design-check.md`.
- **회신이 오면 끝까지 반영한다** (user-confirmed 2026-12-21). 사용자가 타이핑한 토큰을 받아
  1. 그 질문지 끝의 "회신"에 원문과 해석을 붙이고,
  2. `OFFICE-VERIFY` 표(03의 11절, 05의 5절)의 상태를 고치고,
  3. 답이 바꾸는 설계를 같은 커밋에서 고친다: 아키텍처(03), 디자인(07과 `prototypes/file-manager-ui/`),
     데이터 파이프라인(`docs/architecture/diagrams/data-pipeline.*`), 그리고 03의 변경 기록.

  회신의 토큰 하나하나가 "어디를 바꿨다" 또는 "가정과 같아 바뀌는 것 없음"으로 정리되면 끝이다.

## 헷갈리기 쉬운 것

- 이 폴더의 옛 이름은 `file_manager_ftp_servers`입니다(2026-12-24에 바꿈). `docs/codex-review/`의 옛 요청문에는 그때 이름이
  그대로 있습니다.
- `bulk_recipe_copy`는 2026-12-18에 지운 옛 repo의 이름이다. 그 문서 가운데 지금도 쓰는 것은
  `docs/spec/`, `docs/deployment/`, `docs/datatables/`에 있고, 지운 것과 남긴 내용의 지도는
  `docs/architecture/old-repo-carryover.md`다. 문서 속 `backend/` 줄 인용은 사라진 커밋
  `08d74df`를 가리킨다.
- 설정 접두사 `BRC_`와 `docs/deployment/env.example`은 옛 이름 그대로다. 새 접두사는 정해지지
  않았다.
- `docs/architecture/diagrams/`의 `.html`·`.svg`는 archify가 `*.json`에서 만든 산출물이다. 그림은
  json을 고쳐 다시 만든다.

## 명령

빌드, lint, 테스트는 없다. 실행되는 것은 둘이다.

```bash
python prototypes/sqlite_bench.py        # 표준 라이브러리만. SQLite 집계·쓰기 지연 측정
open prototypes/file-manager-ui/1-two-pane.html   # 앱 화면 시안. 고르지 않은 시안은 prototypes/archive/
```
