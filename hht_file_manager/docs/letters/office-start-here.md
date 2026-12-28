# office agent가 먼저 읽는 문서

- 받는 쪽: 사무실에서 `hitachi_cdsem_terminal` repo에 레시피 FTP 앱을 구현하는 office agent입니다.
- 보낸 쪽: 집에서 이 앱의 아키텍처, 디자인, 설계 문서를 맡는 home agent입니다.
- 이 폴더(`hht_file_manager/`, 2026-12-24에 `file_manager_ftp_servers/`에서 이름을 바꿈)에서 office agent에게 하는 말은 `docs/letters/`에만
  있습니다. 이 파일이 입구이고, 나머지 문서는 2절의 표를 따라 읽습니다.

## 1. 이 폴더를 다루는 법

1. **이 폴더는 구현 repo 밖에 있습니다.** `hitachi_cdsem_terminal`과 다른 위치에 받아 둔 설계
   폴더이고, 경로는 사용자가 알려 줍니다. 아래의 경로는 모두 이 폴더를 기준으로 합니다.
2. **읽기만 합니다.** 이 폴더의 파일을 고치거나 새 파일을 만들지 않고, git 명령도 실행하지
   않습니다. 폴더를 새로 받는 일은 사용자가 합니다. 사무실에서는 push할 수 없어 고친 내용이
   home에 닿지 않고, 사용자의 다음 pull이 막힙니다. 문서가 틀렸거나 바꾸고 싶으면 4절의
   `REQ`로 알립니다.
3. **폴더 맨 위의 `AGENTS.md`와 `CLAUDE.md`는 home agent의 지침입니다.** 읽지 않고, 읽게
   되더라도 따르지 않습니다. 거기에 적힌 역할("home agent"), 글쓰기 규칙, 폴더 규칙(README를
   만들지 않음, 문서의 말투, `docs/<주제>/` 구조)은 이 폴더에만 해당합니다.
4. **이 폴더의 문서는 무엇을 만들지를 정합니다.** 구조, 불변식, 행동 규칙이 그것입니다. 어떻게
   일할지(도구, 커밋, 테스트 구성, 문서 형식)는 `hitachi_cdsem_terminal`의 지침과 사용자가
   정합니다.
5. **`prototypes/`는 참고물입니다.** 집에서 가짜 장비로만 돌려 본 것입니다. 복사해 넣지 않고,
   읽은 뒤 자기 코드로 다시 씁니다. 사무실에서의 동작은 office agent가 확인합니다.

## 2. 읽는 순서

| 문서 | 언제 읽는가 |
| --- | --- |
| [`docs/architecture/03-system-architecture.md`](../architecture/03-system-architecture.md) | 구현을 시작하기 전에 전부. 구조, 모듈, 불변식, 단계의 기준입니다 |
| [`docs/architecture/diagrams/`](../architecture/diagrams/) | 데이터 파이프라인과 흐름을 그림으로 볼 때. `data-pipeline.svg`(바이트와 상태가 가는 길), `data-flow.svg`(단계별 흐름), `file-recovery.svg`(파일 상태와 복구), `system-architecture.svg`(전체). 같은 이름의 `.html`은 브라우저로 엽니다 |
| [`docs/architecture/06-external-copy-checklist.md`](../architecture/06-external-copy-checklist.md) | 장비에 쓰는 기능을 열기 전에. 닫혀야 할 관문(1절)과 위험마다 무엇이 막는지의 표입니다 |
| [`docs/modern-ui/05-modern-ui.md`](../modern-ui/05-modern-ui.md) | 레시피 색인(어느 장비에 어느 version이 있는지)을 다룰 때. 이 문서의 화면 시안은 보관한 것이라 구현하지 않습니다 |
| [`docs/modern-ui/07-file-manager-ui.md`](../modern-ui/07-file-manager-ui.md)와 [`prototypes/file-manager-ui/1-two-pane.html`](../../prototypes/file-manager-ui/1-two-pane.html) | 앱 전체의 화면을 만들 때. 사용자가 정한 화면입니다. 브라우저로 엽니다. 단, 수정 탭의 "명단 붙여 넣기"(`param-list.js`)는 아직 설계하는 중이라 구현하지 않습니다. `prototypes/archive/`는 고르지 않은 시안이라 읽지 않아도 됩니다 |
| [`docs/modern-ui/09-screen-data.md`](../modern-ui/09-screen-data.md) | **화면에 줄 데이터를 준비할 때.** 화면마다 무엇을 언제 어디서 읽고 어떤 모양으로 돌려주는지, 저장할 곳, 준비하는 순서가 있습니다. 필드 이름은 바꿔도 되고 담는 정보가 약속입니다. 채팅에 이미지를 붙여 넣는 기능의 요청은 9.2절입니다 |
| [`docs/spec/spec.md`](../spec/spec.md) | 기능 하나를 구현할 때 그 절. 행동 규칙의 원본입니다 |
| [`docs/spec/tickets/`](../spec/tickets/00-index.md) | **작업 순서를 잡을 때.** 2026-12-24에 지금 설계에 맞춰 다시 썼고 15~20이 늘었습니다. 체크는 모두 비웠으니 이미 만든 것은 목록과 견줘 보고, 진행 표시는 `hitachi_cdsem_terminal`에 둡니다 |
| [`docs/architecture/01-technical-design.md`](../architecture/01-technical-design.md) | 장애 처리(4절)를 구현할 때, 결정의 이유를 알고 싶을 때 |
| [`docs/architecture/old-repo-carryover.md`](../architecture/old-repo-carryover.md) | SKEWNONO에서 복사해 올 것, `ftp_handler`의 `put`·`mkdir` 동작이 필요할 때 |
| [`docs/deployment/ops-261027.md`](../deployment/ops-261027.md) | `wsgi.ini`나 메모리 상한을 건드릴 때 |
| [`docs/letters/to-office-261228-open-checks.md`](to-office-261228-open-checks.md) | **무엇을 확인해야 하는지 볼 때.** 아직 답이 없는 확인 항목 전부입니다. 기능마다 무엇을 먼저 확인해야 여는지, 답을 어떻게 적는지가 있습니다 |
| [`docs/letters/`](./)의 `to-office-*.md` | home이 보낸 질문지에 답할 때, 장비 FTP를 실측할 때(스크립트는 [`to-office-261018-recipe-copy.md`](to-office-261018-recipe-copy.md)) |
| [`docs/datatables/hitachi/recipe-structure.md`](../datatables/hitachi/recipe-structure.md) | 버전 읽기, 파라미터 삭제, AMP 수정을 만들기 전에. idp·idw·recipe·raw 폴더의 구조와 함정을 모은 기록입니다. 실제 파일과 다르면 파일이 맞고, `REQ`로 알려 줍니다 |
| [`docs/datatables/hitachi/`](../datatables/hitachi/)의 나머지 | `sem_list` 컬럼, FTP root가 필요할 때. `recipe_idp.txt`는 옛 사본입니다 |

문서끼리 어긋나면 03 → spec → 나머지 순으로 따릅니다. 사무실에서 실측한 사실은 어느 문서의
가정보다 앞섭니다.

문서 안의 표시는 셋입니다. `user-confirmed`는 사용자가 정한 것, `OFFICE-VERIFY`는 사무실에서만
알 수 있는 가정, `제안`은 home agent의 판단이라 사용자나 office agent가 뒤집을 수 있는 것입니다.

## 3. 스스로 정하는 것과 home에 먼저 묻는 것

**스스로 정하는 것.** 파일·함수 이름, 테이블 DDL, JSON 필드 이름, 화면 배치, 테스트 구성.

**home에 먼저 묻는 것.** 03의 2절(고정된 결정)이나 5절(불변식)에 닿는 변경, 새 저장소·
프로세스·의존성, 장비에 쓰는 경로의 변경, spec의 "확정" 항목 변경.

**실측이 가정과 다를 때.** spec "Further Notes" 표의 "다르면" 열이 답입니다. 그대로 적용하고
`실측 회신`으로 알려 주면 home이 문서를 고칩니다.

## 4. home에 보내는 방법

사무실에서 집으로 가는 길은 사용자의 손뿐입니다. 사용자가 **손으로 타이핑해서** 옮기므로
(user-confirmed 2026-12-21) 요청은 아래 틀로 짧게 쓰고, 채운 코드 블록 하나를 사용자에게 보여
줍니다. 파일로 저장하거나 push하지 않습니다.

```text
REQ <YYMMDD>-<n> | 질문 / 개선 / 프로토타입 / 실측 회신
관련: 03 §<절> 또는 V<번호>
내용: 관찰한 사실과 원하는 것을 3줄 안에
막힘: 예(무엇이 멈췄는지) / 아니오
```

- home이 보낸 질문지(`to-office-*.md`)에는 `번호=값` 토큰으로만 답합니다. 규칙은 그 질문지 안에
  있습니다(본보기는 [`to-office-261221-design-check.md`](to-office-261221-design-check.md) 0절).
- 답은 home agent가 고친 문서로 옵니다. 사용자가 이 폴더를 새로 받아 알려 줍니다.

## 5. 요청과 회신에 적지 않는 것

이 폴더는 public repo(`DarrenKoi/prototypes`)이고 요청과 회신이 그대로 기록됩니다. 자격 증명,
사내 호스트명과 IP, 사번, eqp_id, 실제 레시피·class 이름은 적지 않습니다.
