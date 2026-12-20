# modern 모드: 레시피 색인을 쓰는 화면

2026-12-18 · 상태: 제안(화면 3안과 구조) · 작성: home agent · 받는 쪽: 사용자, office agent

## 0. 한 줄

classic은 **장비 먼저**(장비 → class → 레시피 → 대상), modern은 **레시피 먼저**입니다. SKEWNONO가
이미 가진 색인이 "어느 장비에 어느 version이 있는지"를 알려 주므로, 사용자는 뒤처진 장비를 눈으로
보고 고릅니다. 두 모드는 같은 사전 점검과 같은 job API로 끝나고 backend는 하나입니다.

프로토타입: [`prototypes/modern-ui/index.html`](../../prototypes/modern-ui/index.html)을 브라우저로 엽니다.
아래 막대나 `←` `→`로 3안을 바꿉니다(`?variant=A|B|C`). 데이터는 지어낸 것이고 서버를 부르지
않습니다. 화면 구조를 고르기 위한 버릴 코드이며 그대로 옮겨 쓰는 코드가 아닙니다.

## 1. 원칙: 색인은 힌트, 장비가 사실

레시피는 당일 만들어져 바로 복사되므로 지연된 목록만으로는 찾을 수 없습니다(user-confirmed
2026-10-18). modern은 이 결정을 바꾸지 않고 색인을 **보여 주는 데만** 씁니다.

1. 쓰기 전 사전 점검은 언제나 장비에서 읽습니다. 색인이 "미보유"라고 해도 장비에 있으면 덮어쓰기
   확인을 받습니다. 03의 불변식과 첫 쓰기 전 재확인은 그대로입니다.
2. 색인에 없는 레시피는 classic 흐름(원본 장비에서 바로 읽기)으로 갑니다. 화면이 그 길을 항상
   보여 줍니다.
3. 색인 기준 시각을 화면에 늘 적습니다.
4. 색인의 version은 "그 장비에 그 version이 있었다"는 기록입니다. 복사되는 것은 수집할 때 원본
   장비에 실제로 있는 바이트입니다. 사전 점검이 원본 `.idp`의 수정 시각을 함께 보여 줍니다(`제안`).
5. 이 앱이 방금 검증한 복사는 색인보다 최신입니다. 장비별 표시는 색인 위에 이 앱의 job 결과
   (`verified`)를 덧씌웁니다(`제안`).

## 2. 쓸 수 있는 데이터

`skewnono_v3_nuxt`를 조사한 결과입니다(조사 에이전트의 보고, home이 다시 열어 보지는 않음).

| 무엇 | 어디 | 담긴 것 | 신선도 |
| --- | --- | --- | --- |
| 레시피 목록 | Redis hash `v3_{cdsem,hvsem}_unique_rcp_list`, field는 fab | `full_name` = `class_name/recipe_name`의 목록. mock은 fab당 5만 개 | 하루 한 번 |
| 위치 | Redis hash `v3_{cdsem,hvsem}_rcp_loc_{fab}` | `full_name` → `[idw_name, idp_name]` | 문서에 없음 |
| 보유 장비 | Redis hash `v3_{cdsem,hvsem}_tools_in_rcp_{fab}` | `full_name` → `[eqp_id, ...]`. 위치 hash와 어긋날 수 있음 | 문서에 없음 |
| **version 색인** | OpenSearch alias `cdsem_idp_ver`, `hvsem_idp_ver` | 문서 하나가 `(fab_name, full_name, version, modified)`. `eqp_id`(보유 장비들), `unknown_eqp_id`(확인 못 함), `not_found_eqp_id`, `creator`, `created_tool` | **문서에 없음(V5a)** |
| 측정 이력 | OpenSearch `meas_hist_cdsem`, `meas_hist_hvsem` | `eqp_id, class_name, full_name, idw_name, idp_name, timestamp` | 약 15분 |
| 장비 명부 | Redis parquet `sem_list` | `eqp_id, eqp_ip, fab_name, eqp_model_cd, available` | 이미 쓰는 것 |

- version은 색인의 정수 필드이고 클수록 새것입니다. 장비의 version은 그 `eqp_id`가 들어 있는 문서
  중 가장 높은 것입니다. 무엇이 이 숫자를 올리는지는 repo에 없습니다(V5b).
- SKEWNONO의 횡전개 화면은 `GET /{slug}/recipe-search/lateral`이 이 색인으로 만든 응답을 씁니다
  (`backend/ebeam/lateral_recipe/`, 운영 adapter의 본보기는 `providers/office_example.py`). 레시피
  하나, fab 하나 단위이고 장비 행마다 `recipe_version`, `recipe_ready`, `recipe_unverified`가 옵니다.
- CD-SEM과 HV-SEM은 키와 alias가 완전히 따로입니다.

## 3. 구조: seam 하나와 읽기 API 셋

**레시피 색인**이 네 번째 seam이 됩니다. 읽기 전용이고, 없어도 classic은 그대로 돕니다.

| | |
| --- | --- |
| 호출자가 아는 것 | 이름으로 찾기, 레시피 하나의 장비별 version, 최근 바뀐 레시피 |
| 안에 숨기는 것 | Redis·OpenSearch 질의, fab 여러 개 합치기, 캐시, 색인 기준 시각 |
| 운영 adapter | SKEWNONO의 `lateral_recipe`와 `recipe_search` provider를 **복사** |
| 가짜 adapter | 프로토타입과 같은 모양의 고정 데이터 |

| 메서드 | 경로 | 돌려주는 것 |
| --- | --- | --- |
| GET | `/api/index/recipes?q=&fab=` | 이름이 맞는 `full_name` 목록(개수 상한)과 색인 기준 시각 |
| GET | `/api/index/fleet?recipe=&fab=` | 최신 version, version별 생성 시각, 위치(`class`, `idw`, `idp`), 만든 장비, 장비별 `version` 또는 `미보유` 또는 `확인 불가` |
| GET | `/api/index/recent?fab=&limit=` | 최근에 version이 생긴 레시피와 각각의 보유 요약 |

- 색인에 닿지 않으면 503과 사유를 돌려주고 화면은 classic으로 안내합니다. 빈 목록으로 돌려주지
  않습니다.
- 색인에서 온 `class`, `idw`, `idp`도 요청 본문의 값과 똑같이 레시피 레이아웃의 경로 성분 검증을
  거칩니다.
- **job은 바뀌지 않습니다.** job 하나는 원본 장비 하나와 class 하나입니다(spec). modern에서 여러
  레시피를 담으면 화면이 `(원본 장비, class)`별로 묶어 `POST /api/preflight`와 `POST /api/jobs`를
  묶음마다 부릅니다. 03의 "job의 쌍"이 이미 쌍 단위라 backend는 그대로입니다. 대상 장비가 겹치는
  job들은 스케줄러가 차례로 돌립니다.
- 원본 장비의 기본값은 "최신 version을 가진 장비 중 만든 장비(`created_tool`), 그것이 꺼져 있으면
  최신을 가진 다른 장비"이고 사용자가 바꿀 수 있습니다(`제안`).
- **메모리.** 목록이 fab당 수만 개입니다. 이름 찾기는 서버에서 하고 결과 개수에 상한을 두며, 목록
  캐시는 fab 단위로 하나만 둡니다(SKEWNONO는 15분). 요청 하나와 캐시 전체의 최악 바이트를 03의
  3절 규칙대로 계산합니다(V5d).

**DB를 직접 읽을지, SKEWNONO의 API를 부를지.** 직접 읽기를 권합니다(`제안`).

| | 직접 읽기(provider 복사) | SKEWNONO `/lateral` 호출 |
| --- | --- | --- |
| SKEWNONO가 내려가 있을 때 | modern도 동작 | modern이 멈춤 |
| 인증 | 이 앱의 DB 접속 설정 | `LASTUSER` 쿠키를 서버 사이에 넘겨야 함 |
| 드는 것 | OpenSearch 클라이언트 의존성, 복사한 코드를 같이 고쳐야 함 | 요청마다 한 홉, SKEWNONO의 `harakiri`·재기동의 영향 |

`ops-261027.md` 3절이 두 앱을 묶지 않기로 한 이유와 같은 방향입니다.

## 4. 화면 3안

세 안은 시작점이 다릅니다. 확인 서랍(예상 → 장비에서 확인 → 시작)과 아래의 "담은 것" 줄은 공통입니다.

| 안 | 시작점 | 잘하는 일 | 약한 곳 |
| --- | --- | --- | --- |
| A. 레시피 한 장 | 이름으로 찾은 레시피 하나 | version별 줄에서 "v4인 6대를 전부"처럼 고르기. SKEWNONO 횡전개 화면과 같은 머릿속 그림 | 레시피 여러 개를 한 번에 보기 어려움 |
| B. 매트릭스 | 레시피 여러 개 × 장비 전부 | 빈 칸과 옛 version을 한눈에. 장비 한 대를 통째로 맞추기(열 선택) | 장비가 30대를 넘으면 옆으로 길어짐. 처음 보는 사람에게 빽빽함 |
| C. 오늘 할 일 | 최근 바뀐 레시피의 목록 | 매일 20~30개를 내보내는 일. 줄마다 "나머지 N대에 보내기" 한 번 | 색인이 늦으면 오늘 것이 비어 있음(V5a에 달림) |

**권하는 조합(`제안`).** 첫 화면은 C, 줄을 누르면 A가 열리는 구성입니다. 매일 하는 일은 "새로 생긴
레시피를 퍼뜨리기"이고 C가 그 일을 한 번의 클릭으로 줄입니다. 장비를 골라 빼야 할 때 A의 version
줄이 필요합니다. B는 여러 레시피를 장비 한 대에 맞추는 일이 실제로 잦은지 본 뒤에 넣습니다.

**그리지 않은 네 번째.** 기준 장비와 대상 장비를 골라 "대상에 없거나 옛 version인 레시피"를 뽑는
장비 맞추기 화면입니다. 새 장비를 들일 때 쓸모가 있습니다. 장비 기준으로 색인을 거꾸로 묻는
질의가 필요합니다.

## 5. 사무실에서 확인할 것

| 번호 | 질문 | 왜 필요한가 |
| --- | --- | --- |
| V5a | `idp_ver`와 `rcp_loc`·`tools_in_rcp`가 얼마나 자주, 얼마나 늦게 갱신되는가 | C안의 "오늘"이 비는지, 색인 기준 시각을 어떻게 적을지 |
| V5b | version 숫자를 무엇이 올리는가. 두 장비의 version이 같으면 파일 내용도 같은가 | "최신과 같음"을 복사 대상에서 빼도 되는지 |
| V5c | 이 앱의 클라우드 슬롯에서 OpenSearch와 그 Redis 키에 닿는가 | 직접 읽기의 전제 |
| V5d | fab별 목록 크기와 `fleet` 응답 하나의 크기 | 메모리 상한 계산 |
| V5e | 이 앱이 복사한 뒤 색인이 그 장비를 보유로 바꾸는 데 걸리는 시간 | 덧씌우기(1절 5번)를 얼마나 오래 유지할지 |
| V5f | `unknown_eqp_id`(확인 불가)의 실제 비율 | "확인 불가" 장비를 화면에서 어떻게 다룰지 |

## 6. 사용자가 정할 것

1. 화면: C + A 조합으로 갈지, 다른 안이나 섞은 안으로 갈지.
2. 색인을 직접 읽을지, SKEWNONO의 API를 부를지(3절).
3. HV-SEM도 다룰지. 색인은 CD-SEM과 따로 있고 spec은 Hitachi CD-SEM을 전제로 썼습니다.
4. classic과 modern이 같은 작업 목록·결과 화면을 쓰는지(권함), 모드마다 따로인지.

## 변경 기록

| 날짜 | 바뀐 것 | 계기 |
| --- | --- | --- |
| 2026-12-18 | 첫 판 | 사용자: classic/modern 전환, SKEWNONO DB 활용 |
