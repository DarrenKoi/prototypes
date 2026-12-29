# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

연구소 엔지니어가 Excel로 관리하던 FOUP·WAFER 장부를 web app(`foup-manager`)으로 옮기는 **설계 폴더**다. 앱 코드는 여기에 없다.

## 업무를 이해하는 데 필요한 것

- FOUP 하나에 WAFER 25장(SLOT 1~25)이 들어간다. 엔지니어마다 `ENG`와 `COM`을 하나씩, 최대 두 개 받고, 번호는 보통 사번의 일부다.
- 25칸으로 모자라 팀·파트 사람들의 FOUP을 나눠 쓴다. 그래서 **FOUP 소유자와 WAFER의 담당자는 다른 사람일 수 있고**, 내 WAFER는
  여러 FOUP에 흩어진다. 그것을 적는 것이 장부(Excel)이고, 팀마다 열이 다르다.
- 고치려는 것: 파일을 한 사람만 고칠 수 있음, 고친 파일을 다시 나눠야 함, 옮기거나 폐기한 뒤 업데이트를 잊음, 내용이 지워짐.
- **내용이 새면 WAFER를 빼앗긴다.** 전산에서 남의 FOUP의 WAFER를 옮길 수 있기 때문이다. 장부의 멤버가 아니면 무엇이 있는지도 보이지
  않아야 한다.
- 기존 Excel은 DRM으로 잠겨 있어 파일을 읽을 수 없다. 복사해서 붙여 넣는 것이 유일한 길이고, 이것이 편해야 사람들이 넘어온다.
- 잠재 사용자는 1000~2000명이다.

사용자가 정한 것은 `docs/architecture/01-system-architecture.md` 2절에 있고 다시 열지 않는다: 장부 단위 공유, 멤버 누구나 고침, `LASTUSER`
쿠키로 충분, FOUP별 사용 SLOT 수까지만 알 수 있음(측정 이력에서 간접으로), 장부는 누구나 만들기, 같은 팀이면 누구나 서로 초대하고 다른
팀은 못 보는 것이 기본, MinIO 주기 백업, 폐기한 WAFER의 기록은 1년 보관(나간 WAFER는 지우지 않음), 팀이 바뀐 멤버는 빼지 않고 관리자에게
알림, 엔지니어 FOUP(`ENG`, `COM`)만 다루고 공정 FOUP은 대상이 아님, 백업은 암호화하지 않음, 이력에서 FOUP별·SLOT별로 들어오고 나간 WAFER를
보고 Recipe·공정 스텝·담당자 등으로 찾기, 모든 화면에서 남의 WAFER도 같은 정보, 내 WAFER와 장부의 수정 모드, 사진 붙여 넣기와 끌어다 놓기,
한 칸이라도 적힌 열은 삭제 안 됨.

## 역할 (user-confirmed 2026-12-24, `hht_file_manager`와 같은 방식)

| 누구 | 맡는 일 |
| --- | --- |
| home agent(너) | 구조, 데이터 파이프라인, 화면 디자인, 놓치면 안 되는 것. 산출물은 `docs/`의 문서와 `prototypes/`의 모형 |
| office agent | 앱의 frontend와 backend, 실제 데이터와 DB 연결, 사무실에서의 실측 |

- 앱 코드와 패치를 여기에 쓰지 않는다. 세세한 시험 조건과 실행 방안은 office agent가 정한다.
- office agent는 이 파일을 읽지 않는다. office agent에게 하는 말은 `docs/letters/`에만 쓰고, 그 파일 하나로 답할 수 있게 쓴다. 입구는
  `docs/letters/office-start-here.md`다.
- office의 회신은 사용자가 손으로 타이핑해 준다. 받으면 `docs/letters/from-office-<YYMMDD>-<n>.md`에 원문과 해석을 적고, 바뀌는 설계를
  01(11절의 표와 15절의 변경 기록), 02, 03과 시안까지 같은 때에 고친다.

## 문서

| 파일 | 담는 것 |
| --- | --- |
| `docs/architecture/01-system-architecture.md` | 구조, 결정과 이유, 데이터, **불변식(5절)**, 권한, 단계, 확인할 것(V), 정할 것(U) |
| `docs/architecture/02-data-pipeline.md` | 붙여 넣기, 저장, 동기화, 측정 이력 읽기, 이력과 찾기, 팀 명단, 백업 설정, 폐기 기록 지우기, 사진 |
| `docs/ui/03-screens.md` | 화면과 놓치면 안 되는 것 |
| `docs/letters/` | office agent의 입구와 주고받은 기록 |
| `docs/codex-review/` | Codex에 보낸 설계 검토 요청과 결과 |

- README는 만들지 않는다. 새 주제는 `docs/<주제>/`에 둔다.
- `docs/`는 한국어 `~입니다.` 체, 표는 markdownlint `MD060` `compact`다.
- 표시는 셋이다. `user-confirmed`(사용자가 정함), `OFFICE-VERIFY`(사무실에서만 알 수 있음), `제안`(home agent의 판단).
- 화면의 색과 모양은 `~/Codes/skewnono_v3_nuxt/DESIGN.md`가 원본이다. `base.css`는 그 토큰과 레시피의 사본이라 고치지 않고, 이 앱의
  모양은 `foup.css`에 둔다.

## 제안의 테두리

5절의 불변식은 화면이나 기능을 바꿔도 지킨다. 새 기능이 아래에 걸리면 01에 이유를 적고 사용자에게 묻는다.

- 어느 화면이든 장부의 모든 열을 보인다. 화면마다 열을 따로 고르지 않는다. 다른 사람의 WAFER도 내 것과 같은 만큼 보인다.
- 한 칸이라도 적힌 열은 지우지 않는다. 지난 WAFER의 기록에만 있어도 같다.
- WAFER 한 줄은 평생 한 장부에 속한다. 장부를 넘는 기능은 "이쪽은 나감, 저쪽은 새 줄"로 만든다.
- 쓰는 길은 하나다. 값과 변경 기록이 한 트랜잭션이고, 실시간 동기화·이력·되돌리기가 모두 그 기록에서 나온다. 기록을 거치지 않는
  쓰기를 만들지 않는다.
- 새 서버(작업 큐, WebSocket 서버, 별도 DB)를 들이지 않는다.
- 측정 이력의 값으로 장부를 고치지 않는다. 그 값은 읽은 시각이 아니라 측정한 시각의 것이다. 전산에 쓰지 않는다.
- 장부의 원본은 SQLite 한 곳이다. OpenSearch와 Redis는 읽기만 하고, MinIO에는 백업(암호화하지 않음)과 사진의 원본을 둔다. MinIO는 여러 앱이 함께 쓰므로 경로 없이
  지우는 호출을 만들지 않는다.

## 이 repo에 올리지 않는 것

`DarrenKoi/prototypes`는 public이다. 자격 증명, 사내 호스트명과 IP, **사번(사용자가 대화에서 예로 든 자기 사번 포함)**, 실제 FOUP ID, Lot
ID, Recipe 이름, 팀 명단과 실제 팀 이름을 문서와 시안에 쓰지 않는다. 예시는 `COM12345`처럼 지어낸 번호로 쓴다.

## 명령

빌드와 lint는 없다.

```bash
open prototypes/foup-ui/index.html          # 화면 시안
node prototypes/foup-ui/paste.test.js       # 붙여 넣기 규칙 확인
python3 prototypes/sync_bench.py            # 불변식 2~5, 15, 16과 장부 경계 확인, SQLite 지연 측정. 표준 라이브러리만, 약 3초
```
