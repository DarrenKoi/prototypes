# AGENTS.md

레시피 FTP 앱의 설계 폴더입니다. Hitachi CD-SEM 레시피를 장비 FTP 사이에서 복사(횡전개)하고
검증하는 MI 엔지니어용 web app이고, 백업과 레시피 보기·수정까지 같은 앱으로 넓힙니다. 코드는
여기에 없습니다. 이 파일은 이 repo에서 일하는 home agent의 규칙입니다.

office agent는 이 파일을 읽지 않습니다. office agent의 입구는
[`docs/letters/office-start-here.md`](docs/letters/office-start-here.md) 하나이고, 읽는 순서,
스스로 정하는 것과 home에 먼저 묻는 것, 요청 틀의 원본이 거기에 있습니다. 그것들을 바꿀 때는 그
파일을 고칩니다.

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

## 문서를 두는 곳 (user-confirmed 2026-12-21)

문서는 `docs/<주제>/` 아래에 씁니다. 새 주제는 새 subfolder를 만들고, README는 만들지 않습니다.

| 폴더 | 담는 것 |
| --- | --- |
| `docs/architecture/` | 구조와 기술 설계, `diagrams/`, 옛 repo에서 가져온 것 |
| `docs/spec/` | 행동 규칙(spec), 그 출처인 handoff, 티켓 |
| `docs/modern-ui/` | 앱 화면 시안, modern 모드와 레시피 색인 |
| `docs/param-cleanup/` | 삭제 명단을 앱이 처리하는 기능의 지도(`map.md`)와 결정 티켓(`tickets/`). wayfinder의 트래커이고, 이슈 대신 이 파일들을 씀 |
| `docs/deployment/` | 운영 메모, `wsgi.ini`, `env.example` |
| `docs/datatables/` | 사무실 DB·장비에 대해 확인한 사실 |
| `docs/letters/` | office agent의 입구(`office-start-here.md`), office agent에게 보내는 질문지(`to-office-<YYMMDD>-<주제>.md`), office의 요청 기록(`from-office-<YYMMDD>-<n>.md`) |
| `docs/codex-review/` | Codex에 보낸 검토 요청의 기록 |

- `docs/`는 한국어, `~입니다.` `~합니다.` 체로 씁니다. 표는 markdownlint `MD060` `compact`입니다.
- 문서 이름 앞의 번호(01, 03, 05)는 다른 문서가 "03의 2절"처럼 부르는 이름이라 그대로 둡니다.
- 문서 안의 표시는 셋입니다. `user-confirmed`는 사용자가 정한 것, `OFFICE-VERIFY`는 사무실에서만
  알 수 있는 가정, `제안`은 home agent의 판단이라 사용자나 office agent가 뒤집을 수 있는 것입니다.
- 새 문서를 office agent가 읽어야 하면 `office-start-here.md` 2절의 표에 행을 넣습니다.

## home과 office가 주고받는 방법

**home → office.** 이 repo에 push합니다. office는 익명 pull로 받고, 사무실 PC에서 이 폴더는
`hitachi_cdsem_terminal` 밖의 다른 위치에 있습니다(user-confirmed 2026-12-21). office agent에게
하는 말은 `docs/letters/`에만 씁니다. 늘 읽는 안내는 `office-start-here.md`, 실측 부탁은
`to-office-<YYMMDD>-<주제>.md`입니다. 편지는 그 파일 하나만 읽어도 답할 수 있게 씁니다. 회신
규칙과 틀, 답에 필요한 목록과 스크립트를 편지 안에 넣습니다.

**office → home.** 사용자가 손으로 타이핑해서 옮겨 줍니다(user-confirmed 2026-12-21). 요청은
`office-start-here.md` 4절의 `REQ` 틀로 오고, 질문지의 회신은 `번호=값` 토큰으로 옵니다(규칙은
[`docs/letters/to-office-261221-design-check.md`](docs/letters/to-office-261221-design-check.md) 0절).

home agent는 요청마다 `docs/letters/from-office-<YYMMDD>-<n>.md`에 원문, 답, 바뀐 문서를 적고,
답이 구조를 바꾸면 같은 커밋에서 `03-system-architecture.md`와 그 변경 기록을 고칩니다. 질문지의
회신은 그 질문지 끝에 원문과 해석을 붙입니다.

## 이 repo에 올리지 않는 것

이 repo(`DarrenKoi/prototypes`)는 public입니다. 자격 증명, 사내 호스트명과 IP, 사번, eqp_id, 실제
레시피·class 이름은 요청과 회신 어디에도 적지 않습니다.
