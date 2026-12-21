# AGENTS.md

레시피 FTP 앱의 설계 폴더입니다. Hitachi CD-SEM 레시피를 장비 FTP 사이에서 복사(횡전개)하고
검증하는 MI 엔지니어용 web app이고, 백업과 레시피 보기·수정까지 같은 앱으로 넓힙니다. 코드는
여기에 없습니다. home agent와 office agent가 함께 따르는 규칙을 이 파일에 둡니다.

## 역할 (user-confirmed 2026-12-18, 2026-12-21)

| 누구 | 어디서 | 맡는 일 |
| --- | --- | --- |
| office agent | 사무실, `hitachi_cdsem_terminal` repo | frontend·backend 구현, 실장비·Redis·클라우드에서의 실측 |
| home agent | 집, 이 repo | 아키텍처, 디자인, 버그, 이슈에 대한 가이드. 설계 문서, 프로토타입, office agent의 문의와 개선 요청에 답 |

- home agent는 가이드와 프로토타입까지 냅니다. 프로토타입(`prototypes/`)은 office agent가 읽고
  자기 코드로 다시 쓰는 참고물이고, 앱 코드와 패치는 office agent가 씁니다.
- 사무실의 구현 repo는 `hitachi_cdsem_terminal`이고 새로 시작합니다. `bulk_recipe_copy`는 옛
  repo의 이름이고 사무실에서는 쓰지 않습니다.
- 집은 장비 FTP, office Redis, OpenSearch, 클라우드 호스트에 닿지 않습니다. 집에서 온 프로토타입은
  가짜 장비로만 돌려 본 것이고, 사무실에서의 동작은 office agent가 확인합니다.

## 읽는 순서 (office agent)

표의 경로는 이 폴더(`file_manager_ftp_servers/`)를 기준으로 합니다. 사무실 PC에서 이 폴더는
`hitachi_cdsem_terminal` 밖의 다른 위치에 있고, 그 경로는 사용자가 알려 줍니다
(user-confirmed 2026-12-21).

| 문서 | 언제 읽는가 |
| --- | --- |
| [`docs/architecture/03-system-architecture.md`](docs/architecture/03-system-architecture.md) | 구현을 시작하기 전에 전부. 구조, 모듈, 불변식, 단계의 기준입니다 |
| [`docs/architecture/diagrams/`](docs/architecture/diagrams/) | 데이터 파이프라인과 흐름을 그림으로 볼 때. `data-pipeline.svg`(바이트와 상태가 가는 길), `data-flow.svg`(단계별 흐름), `file-recovery.svg`(파일 상태와 복구), `system-architecture.svg`(전체). 같은 이름의 `.html`은 pull한 뒤 로컬에서 엽니다 |
| [`docs/modern-ui/05-modern-ui.md`](docs/modern-ui/05-modern-ui.md)와 [`prototypes/modern-ui/`](prototypes/modern-ui/index.html) | modern 모드 화면이나 레시피 색인을 다룰 때 |
| [`docs/spec/spec.md`](docs/spec/spec.md) | 기능 하나를 구현할 때 그 절. 행동 규칙의 원본입니다 |
| [`docs/spec/tickets/`](docs/spec/tickets/00-index.md) | 작업 순서를 잡을 때 |
| [`docs/architecture/01-technical-design.md`](docs/architecture/01-technical-design.md) | 장애 처리(4절)를 구현할 때, 결정의 이유를 알고 싶을 때 |
| [`docs/architecture/old-repo-carryover.md`](docs/architecture/old-repo-carryover.md) | SKEWNONO에서 복사해 올 것, `ftp_handler`의 `put`·`mkdir` 동작이 필요할 때 |
| [`docs/deployment/ops-261027.md`](docs/deployment/ops-261027.md) | `wsgi.ini`나 메모리 상한을 건드릴 때 |
| [`docs/letters/`](docs/letters/) | home이 보낸 질문지에 답할 때, 장비 FTP를 실측할 때(스크립트는 `to-office-261018-recipe-copy.md`) |
| [`docs/datatables/hitachi/`](docs/datatables/hitachi/) | `sem_list` 컬럼, FTP root, IDP 파서 출력이 필요할 때 |

문서끼리 어긋나면 03 → spec → 나머지 순으로 따릅니다. 사무실에서 실측한 사실은 어느 문서의
가정보다 앞섭니다.

## 문서를 두는 곳 (user-confirmed 2026-12-21)

문서는 `docs/<주제>/` 아래에 씁니다. 새 주제는 새 subfolder를 만들고, README는 만들지 않습니다.

| 폴더 | 담는 것 |
| --- | --- |
| `docs/architecture/` | 구조와 기술 설계, `diagrams/`, 옛 repo에서 가져온 것 |
| `docs/spec/` | 행동 규칙(spec), 그 출처인 handoff, 티켓 |
| `docs/modern-ui/` | modern 모드 화면과 레시피 색인 |
| `docs/deployment/` | 운영 메모, `wsgi.ini`, `env.example` |
| `docs/datatables/` | 사무실 DB·장비에 대해 확인한 사실 |
| `docs/letters/` | office agent에게 보내는 질문지(`to-office-<YYMMDD>-<주제>.md`), office의 요청 기록(`from-office-<YYMMDD>-<n>.md`) |
| `docs/codex-review/` | Codex에 보낸 검토 요청의 기록 |

- `docs/`는 한국어, `~입니다.` `~합니다.` 체로 씁니다. 표는 markdownlint `MD060` `compact`입니다.
- 문서 이름 앞의 번호(01, 03, 05)는 다른 문서가 "03의 2절"처럼 부르는 이름이라 그대로 둡니다.
- 문서 안의 표시는 셋입니다. `user-confirmed`는 사용자가 정한 것, `OFFICE-VERIFY`는 사무실에서만
  알 수 있는 가정, `제안`은 home agent의 판단이라 사용자나 office agent가 뒤집을 수 있는 것입니다.

## home과 office가 주고받는 방법

**home → office.** 이 repo에 push합니다. office는 익명 pull로 받습니다.

**office → home.** 사용자가 손으로 타이핑해서 옮겨 줍니다(user-confirmed 2026-12-21). 그래서
요청은 아래 틀로 짧게 쓰고, home이 보낸 질문지에는 `번호=값` 토큰으로만 답합니다(규칙은
[`docs/letters/to-office-261221-design-check.md`](docs/letters/to-office-261221-design-check.md) 0절).

```text
REQ <YYMMDD>-<n> | 질문 / 개선 / 프로토타입 / 실측 회신
관련: 03 §<절> 또는 V<번호>
내용: 관찰한 사실과 원하는 것을 3줄 안에
막힘: 예(무엇이 멈췄는지) / 아니오
```

home agent는 요청마다 `docs/letters/from-office-<YYMMDD>-<n>.md`에 원문, 답, 바뀐 문서를 적고,
답이 구조를 바꾸면 같은 커밋에서 `03-system-architecture.md`와 그 변경 기록을 고칩니다.
home이 office에 실측을 부탁할 때는 `docs/letters/to-office-<YYMMDD>-<주제>.md`로 쓰고, 회신은 그
파일 끝에 원문과 해석을 붙입니다. 편지는 그 파일 하나만 읽어도 답할 수 있게 씁니다. 회신 규칙과
틀, 답에 필요한 목록과 스크립트를 편지 안에 넣습니다.

**office agent가 스스로 정하는 것.** 파일·함수 이름, 테이블 DDL, JSON 필드 이름, 화면 배치,
테스트 구성.

**home에 먼저 묻는 것.** 03의 2절(고정된 결정)이나 5절(불변식)에 닿는 변경, 새 저장소·
프로세스·의존성, 장비에 쓰는 경로의 변경, spec의 "확정" 항목 변경.

**실측이 가정과 다를 때.** spec "Further Notes" 표의 "다르면" 열이 답입니다. office agent가
그대로 적용하고 `실측 회신`으로 알려 주면 home이 문서를 고칩니다.

## 이 repo에 올리지 않는 것

이 repo(`DarrenKoi/prototypes`)는 public입니다. 자격 증명, 사내 호스트명과 IP, 사번, eqp_id, 실제
레시피·class 이름은 요청과 회신 어디에도 적지 않습니다.
