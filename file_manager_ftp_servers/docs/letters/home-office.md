# 레시피 FTP 앱: home과 office의 역할, 주고받는 방법

Hitachi CD-SEM 레시피를 장비 FTP 사이에서 복사(횡전개)하고 검증하는 MI 엔지니어용 web app의
설계가 있는 곳입니다. 백업, 레시피 보기·수정까지 같은 앱으로 넓힙니다. 코드는 여기에
없습니다.

## 역할 (user-confirmed 2026-12-18)

| 누구 | 어디서 | 맡는 일 |
| --- | --- | --- |
| office agent | 사무실, `hitachi_cdsem_terminal` repo | frontend·backend 구현, 실장비·Redis·클라우드에서의 실측 |
| home agent | 집, 이 repo | 시스템 아키텍처, 설계 문서, 프로토타입, 기술 문제 해결, office agent의 문의와 개선 요청에 답 |

- 이 표가 `bulk_recipe_copy/repo-claude.md`의 "작업 분담"(2026-10-27)을 대체합니다.
- 사무실의 구현 repo는 `hitachi_cdsem_terminal`이고 새로 시작합니다(user-confirmed 2026-12-21).
  `bulk_recipe_copy`는 이 폴더 안의 옛 문서 폴더 이름일 뿐, 사무실에서는 쓰지 않습니다.
- 집은 장비 FTP, office Redis, 클라우드 호스트에 닿지 않습니다. 집에서 온 프로토타입은 가짜
  장비로만 돌려 본 것이고, 사무실에서의 동작은 office agent가 확인합니다.

## 읽는 순서 (office agent)

| 문서 | 언제 읽는가 |
| --- | --- |
| [`03-system-architecture.md`](../architecture/03-system-architecture.md) | 구현을 시작하기 전에 전부. 구조, 모듈, 불변식, 단계의 기준입니다 |
| [`05-modern-ui.md`](../modern-ui/05-modern-ui.md)와 [`prototypes/modern-ui/`](../../prototypes/modern-ui/index.html) | modern 모드 화면이나 레시피 색인을 다룰 때 |
| [`bulk_recipe_copy/docs/design/spec.md`](../../bulk_recipe_copy/docs/design/spec.md) | 기능 하나를 구현할 때 그 절. 행동 규칙의 원본입니다 |
| [`bulk_recipe_copy/docs/tickets/`](../../bulk_recipe_copy/docs/tickets/README.md) | 작업 순서를 잡을 때 |
| [`01-technical-design.md`](../architecture/01-technical-design.md) | 장애 처리(4절)를 구현할 때, 결정의 이유를 알고 싶을 때 |
| [`bulk_recipe_copy/docs/design/ops-261027.md`](../../bulk_recipe_copy/docs/design/ops-261027.md) | `wsgi.ini`나 메모리 상한을 건드릴 때 |
| [`bulk_recipe_copy/docs/office/to-office-recipe-copy-261018.md`](../../bulk_recipe_copy/docs/office/to-office-recipe-copy-261018.md) | 장비 FTP를 실측할 때. 스크립트가 들어 있습니다 |
| [`bulk_recipe_copy/docs/datatables/hitachi/`](../../bulk_recipe_copy/docs/datatables/hitachi/) | `sem_list` 컬럼, FTP root, IDP 파서 출력이 필요할 때 |

문서끼리 어긋나면 03 → spec → 나머지 순으로 따릅니다. 사무실에서 실측한 사실은 어느 문서의
가정보다 앞섭니다.

## home과 office가 주고받는 방법

**home → office.** 이 repo에 push합니다. office는 익명 pull로 받습니다.

**office → home.** 사용자가 손으로 타이핑해서 옮겨 줍니다(user-confirmed 2026-12-21). 그래서
요청은 아래 틀로 짧게 쓰고, home이 보낸 질문지에는 `번호=값` 토큰으로만 답합니다(규칙은
[`office/to-office-261221-design-check.md`](to-office-261221-design-check.md) 0절).

```text
REQ <YYMMDD>-<n> | 질문 / 개선 / 프로토타입 / 실측 회신
관련: 03 §<절> 또는 V<번호>
내용: 관찰한 사실과 원하는 것을 3줄 안에
막힘: 예(무엇이 멈췄는지) / 아니오
```

home agent는 요청마다 `docs/letters/from-office-<YYMMDD>-<n>.md`에 원문, 답, 바뀐 문서를 적고,
답이 구조를 바꾸면 같은 커밋에서 `03-system-architecture.md`와 그 변경 기록을 고칩니다.
home이 office에 실측을 부탁할 때는 `docs/letters/to-office-<YYMMDD>-<주제>.md`로 쓰고, 회신은 그
파일 끝에 원문과 해석을 붙입니다.

**office agent가 스스로 정하는 것.** 파일·함수 이름, 테이블 DDL, JSON 필드 이름, 화면 배치,
테스트 구성.

**home에 먼저 묻는 것.** 03의 2절(고정된 결정)이나 5절(불변식)에 닿는 변경, 새 저장소·
프로세스·의존성, 장비에 쓰는 경로의 변경, spec의 "확정" 항목 변경.

**실측이 가정과 다를 때.** spec "Further Notes" 표의 "다르면" 열이 답입니다. office agent가
그대로 적용하고 `실측 회신`으로 알려 주면 home이 문서를 고칩니다.

## 이 repo에 올리지 않는 것

이 repo는 public입니다. 자격 증명, 사내 호스트명과 IP, 사번, 실제 레시피 이름은 요청과 회신
어디에도 적지 않습니다.
