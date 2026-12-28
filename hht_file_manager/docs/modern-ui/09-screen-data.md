# 화면이 쓰는 데이터와 구조

2026-12-24 · 첫 판 · 작성: home agent · 받는 쪽: office agent

## 0. 읽는 법

[`07`](07-file-manager-ui.md)의 화면을 채우려면 어떤 데이터가, 언제, 어디서, 어떤 모양으로 와야 하는지를 적은 문서입니다.
화면의 모양과 말은 07, 이유와 불변식은 [`03`](../architecture/03-system-architecture.md)이 원본입니다.

- **담는 정보가 약속이고 이름은 `제안`입니다.** JSON 필드 이름, 테이블 DDL, 함수 이름은 office agent가 정합니다. 필드를
  빼거나 뜻을 바꿔야 하면 `REQ`로 알려 줍니다.
- 예에 나오는 장비, class, recipe, 사람은 모두 지어낸 것입니다.
- 모든 조회 응답에서 FTP 계정, 장비 IP, 로컬 스냅샷 경로를 뺍니다(불변식 8. IP는 `제안`).

## 1. 한눈에

### 1.1 단계마다 가져오는 것

복사는 세 단계이고, **단계마다 그때 필요한 것만 장비에서 읽습니다**(user-confirmed 2026-12-24). 앞 단계에서 뒤 단계의 것을
미리 읽지 않습니다.

| 화면 | 언제 | 출처 | API | 닿는 장비 |
| --- | --- | --- | --- | --- |
| 복사 1단계: 원본 장비 | 앱을 열 때 | Redis 명부 | `GET tools` | 없음 |
| 복사 1단계: class 칸 | 원본을 고를 때 | 원본의 폴더 목록 | `GET classes` | 1대 |
| 복사 1단계: idw·idp·recipe 칸 | class를 고를 때 | 원본의 폴더 목록 | `GET recipes` | 1대 |
| 이름 붙여 넣기 | 붙여 넣을 때 | 위의 레시피 목록에서 화면이 찾음 | `GET recipes`(`class/recipe`로 적은 다른 class만 새로) | 0~1대 |
| 복사 2단계: 프리셋 | 단계를 열 때 | SQLite | `target-presets` | 없음 |
| 복사 2단계: 버전 | **단추를 누를 때만** | 원본과 그 팹 장비의 `.idp` | `version-checks` | 팹 하나 |
| 복사 3단계: 확인 | 단계를 열 때 | 원본과 고른 장비 | `preflight` | 고른 만큼 |
| 진행, 히스토리 | 열려 있는 동안 조회 | SQLite | `jobs`, `progress` | 없음(전송 엔진이 따로) |
| 수정: 파라미터 | recipe를 누를 때 | 그 장비의 `.idp`, `ENMP…` | `recipe-opens` | 1대 |
| 다운로드 | 단추를 누를 때 | 원본 장비 | `downloads` | 1대 |
| 채팅 | 탭이 열려 있을 때 3초마다 | SQLite | `chat` | 없음 |

### 1.2 어디에 두는가

| 어디 | 무엇 | 재기동하면 |
| --- | --- | --- |
| Redis(읽기만) | 장비 명부 | 그대로 |
| SQLite | 프리셋, job과 쌍과 파일 상태, 다운로드 기록, 채팅과 읽은 번호 | 남음 |
| `BRC_VAR_DIR`의 폴더 | 채팅의 이미지 파일(9.2절) | 남음 |
| 서버 메모리 | 버전 확인, 사전 점검, 연 recipe의 파라미터 | 사라짐. 화면은 404를 받으면 "다시 확인하십시오"를 보여 줌 |
| 브라우저 | 고른 원본·recipe·대상, 붙여 넣은 이름, 뺀 칸, 확인 단계의 답, 수정 탭의 보기(표, 묶음) | 해당 없음 |

**고르는 동안 서버는 아무것도 저장하지 않습니다.** 처음 저장되는 것은 "복사 시작"을 눌러 job이 생길 때입니다.

## 2. 여러 화면이 함께 쓰는 모양

### 2.1 장비

```json
{ "eqp_id": "EQP01", "fab_name": "FAB-A", "model": "CG6300" }
```

- 출처는 명부의 `eqp_id`, `fab_name`, `eqp_model_cd`입니다. 팹 칩은 `fab_name`으로 묶고, `fac_id`는 쓰지 않습니다.
- **명부의 HITACHI에는 HV-SEM(`TP…`)도 들어 있습니다.** 이 앱은 CD-SEM용이므로 모델이 `CG`나 `GT`로 시작하는 것만
  넣습니다(`제안`. 근거는 [`sem_list.txt`](../datatables/hitachi/sem_list.txt) "주의" 3·4번).

### 2.2 선택 항목

Recipe Finder에서 체크한 칸 하나입니다. 버전 확인, 사전 점검, job, 다운로드가 모두 이 모양을 씁니다.

```json
{ "kind": "recipe", "class": "CLASS_A", "idw": "GATE_SET", "idp": "GATE_CD_STD_710" }
```

| `kind` | 뜻 | `idp` |
| --- | --- | --- |
| `recipe` | `.idw`, `.idp`, raw 폴더 | 있음 |
| `idp` | `.idp` 파일 하나 | 있음 |
| `idw` | `.idw` 파일 하나 | `null` |

**항목의 키는 넷 전부(`kind`, `class`, `idw`, `idp`)입니다.** 같은 idp 이름이 다른 idw 아래에 또 있을 수 있어 이름만으로는
하나로 정해지지 않습니다.

### 2.3 버전

```json
{ "no": 12, "made_at": "2026-12-22T07:52:00" }
```

- **번호와 만든 시각의 한 쌍입니다.** 하나만 보내지 않습니다. 장비 두 대가 따로 튜닝하면 번호만 같아집니다(D9).
- "그 장비에 없음"과 "읽지 못함"은 둘 다 버전이 없지만 다른 것입니다. `version: null`만으로 뭉개지 않고 `state`로 구분합니다.
- `.idw`에는 버전이 없습니다. 있는지 없는지만 봅니다.

### 2.4 칸의 상태

"장비 한 대 × 선택 항목 하나"의 상태입니다. **판정은 서버의 함수 하나에서 합니다.** 2단계의 표와 3단계의 확인이 같은 함수를
써야 표에서 "버전 다름"이던 것이 확인에서 다른 말로 나오지 않습니다.

| `state` | 판정 | 화면의 말 |
| --- | --- | --- |
| `none` | 그 장비에 항목이 없음 | 없음 |
| `same` | 번호와 만든 시각이 모두 원본과 같음 | 버전 같음 |
| `older` | 번호가 원본보다 낮음 | 버전 다름 |
| `tuned_elsewhere` | 번호가 원본보다 높음, 또는 번호는 같은데 만든 시각이 다름 | 따로 튜닝됨 |
| `present` | `.idw`가 있음 | 있음 |
| `unknown` | 연결하지 못했거나 파일은 있는데 버전을 읽지 못함. `reason`을 함께 보냄 | 확인 불가 |

아래 넷은 장비에서 읽은 것이 아니라 화면이 덧붙입니다.

| 화면의 말 | 무엇으로 아는가 |
| --- | --- |
| 확인 전 | 버전 확인 결과에 그 칸이 없음 |
| 작업 중 | 끝나지 않은 job의 `eqp_ids`와 `items`에 들어 있음(6절) |
| 검증됨, idp 검증됨 | 끝난 job에서 그 쌍의 결과 |
| 일부 실패, 불명확 | 위와 같음 |

job의 결과와 버전 확인이 둘 다 있으면 **나중 것**을 보여 줍니다(`finished_at`과 `checked_at`을 비교). 새로고침한 뒤에 "검증됨"이
"버전 같음"으로 보이는 것은 괜찮습니다. 지난 결과를 칸마다 찾아 주는 API는 만들지 않습니다.

## 3. 복사 1단계: 고르기

### 3.1 class 목록

`GET /api/tools/{eqp}/classes`

```json
{ "classes": ["CLASS_A", "CLASS_B"] }
```

### 3.2 레시피 목록

`GET /api/tools/{eqp}/classes/{class}/recipes`. **응답 하나로 세 칸을 채웁니다.** idw를 누를 때 다시 묻지 않습니다.

```json
{ "class": "CLASS_A",
  "recipes": [
    { "idw": "GATE_SET", "idp": "GATE_CD_STD_710", "name": "GATE_CD_STD_710" },
    { "idw": "M1_SET",   "idp": "GATE_CD_STD_710", "name": "GATE_CD_STD_710" }
  ] }
```

| 칸 | 만드는 법 |
| --- | --- |
| idw | `idw`를 겹치지 않게 모음. idp가 하나도 없는 idw는 나오지 않음(`제안`) |
| idp | 고른 idw의 `idp` |
| recipe | `name`. 같은 이름이 둘 이상이면 그 줄에만 idw를 작게 적음 |

- **버전, 크기, 수정 시각, 다른 장비의 수를 넣지 않습니다**(user-confirmed 2026-12-23). recipe마다 파일을 열지 않습니다. class의 색인인
  `data.rec`은 class마다 한 번 읽습니다(아래).
- **`name`은 엔지니어가 아는 recipe 이름입니다.** recipe 이름과 idp 이름은 같은 것이 아닙니다
  ([구조 기록](../datatables/hitachi/recipe-structure.md) 2절). class의 색인 `data.rec`(`data2.rec`, `data3.rec` 포함)을 class마다
  한 번 받아 recipe 이름과 idw·idp를 얻습니다(사용자, 2026-12-24). 색인을 읽지 못하면 idp 이름을 넣습니다. recipe마다 `locate_recipe`를 부르지 않습니다.
- 장비에 닿지 않으면 502와 사유입니다. 빈 목록으로 돌려주지 않습니다.

### 3.3 이름 붙여 넣기

복사와 다운로드에서 이름 목록으로 고릅니다(user-confirmed 2026-12-24, 화면은 07의 10.1절). **새 API가 필요 없습니다.** 3.2의 응답을
화면이 뒤집니다.

- 지금 class의 목록은 이미 받아 둔 것을 씁니다. `class/recipe`로 적은 줄이 있으면 그 class의 `recipes`를 class마다 한 번만 더
  부릅니다. 이름마다 부르지 않습니다.
- 견주는 것은 `name`입니다. `name`에 idp 이름을 넣었다면(3.2절) recipe 이름으로 붙여 넣은 줄이 "없음"이 될 수 있습니다. 이 기능 때문에
  `name`에 진짜 recipe 이름을 넣는 일이 더 중요해졌습니다.
- 목록을 받지 못한 class(502)의 이름을 "없음"으로 보여 주지 않습니다. "확인하지 못함"입니다.

## 4. 복사 2단계: 대상

### 4.1 프리셋

`GET /api/target-presets`

```json
{ "presets": [
  { "id": 3, "name": "GATE 양산", "eqp_ids": ["EQP02", "EQP04", "EQP31"],
    "missing": ["EQP31"], "updated_by": "엔지니어 B", "updated_at": "2026-12-20T09:10:00" }
] }
```

| 화면에서 하는 일 | 요청 | 메모 |
| --- | --- | --- |
| 새 프리셋으로 저장 | `POST {name, eqp_ids}` | 이름이 겹치면 409 `name_taken` |
| 고쳐 저장(장비를 더하거나 뺀 뒤) | `PUT {eqp_ids, base_updated_at}` | 그사이 남이 고쳤으면 409 `changed`와 지금 내용 |
| 관리: 이름 바꾸기 | `PUT {name, base_updated_at}` | 글자마다가 아니라 입력이 끝났을 때 한 번 |
| 관리: 지우기 | `DELETE` | "되돌리기"는 화면이 들고 있던 내용으로 다시 `POST` |

- `missing`은 저장했지만 지금 명부에 없는 장비입니다. 조용히 빼지 않고 화면이 "명부에 없는 장비 1대"라고 알립니다(D8).
- `eqp_ids`에 지금의 원본이 들어 있어도 그대로 저장하고 돌려줍니다. 빼는 것은 화면입니다. 다음에 다른 원본을 쓰면 다시
  대상이 됩니다.
- `updated_by`는 요청 본문이 아니라 인증 신원에서 적습니다.
- "지난 작업"은 저장한 프리셋이 아닙니다. `GET jobs`에서 내가 한 마지막 복사의 `eqp_ids`입니다.

### 4.2 버전 확인

`POST /api/version-checks`로 시작하고 번호를 받아 `GET /api/version-checks/{id}`로 1초마다 묻습니다.

```json
{ "source": "EQP01",
  "items": [ { "kind": "recipe", "class": "CLASS_A", "idw": "GATE_SET", "idp": "GATE_CD_STD_710" } ],
  "eqp_ids": ["EQP02", "EQP04", "EQP05"] }
```

```json
{ "id": "vc-81", "done": 2, "total": 3, "finished": false, "checked_at": null,
  "source": [ { "item": 0, "version": { "no": 12, "made_at": "2026-12-22T07:52:00" } } ],
  "cells": [
    { "eqp_id": "EQP02", "item": 0, "state": "older",   "version": { "no": 11, "made_at": "2026-11-20T10:12:00" } },
    { "eqp_id": "EQP04", "item": 0, "state": "unknown", "version": null, "reason": "연결하지 못함" }
  ] }
```

- `item`은 요청한 `items`의 순번입니다. 칸 수가 장비 × 고른 것이라 항목을 칸마다 되풀이하지 않습니다.
- 단추는 팹 단위이고 `eqp_ids`는 그 팹에서 원본을 뺀 전부입니다. API는 아무 장비 목록이나 받습니다.
- **읽을 양이 커질 수 있습니다.** 이름 붙여 넣기로 recipe 수십 개를 고르면 `.idp`를 (장비 수 × recipe 수)만큼 받습니다. 40대에 30개면
  1,200개입니다. 한 번에 받을 수 있는 칸 수에 상한을 두고, 넘으면 4xx와 사유를 돌려줍니다. 상한의 값은 office agent가 정합니다.
- 닿지 않는 장비가 있어도 전체는 끝납니다. 그 장비의 칸만 `unknown`입니다.
- 화면은 `finished`가 되었을 때 표를 한 번에 채웁니다. 그 전에는 `done`과 `total`만 씁니다.
- "원본도 다른 장비와 버전이 같습니다"라는 알림은 화면이 `cells`로 만듭니다. 원본과 같은 팹에서 가장 많은 버전이 원본과 같을
  때입니다.

### 4.3 고른 결과는 곱이 아니라 쌍

장비를 빼는 것(줄의 체크)과 그 장비에서 recipe 하나만 빼는 것(칸의 "빼기")이 다릅니다. 그래서 고른 결과는 `장비 목록 × 항목
목록`이 아닙니다. **다음 단계의 요청에 뺀 칸을 `excluded`로 함께 보냅니다.** 이것을 빠뜨리면 뺐다고 믿은 recipe가 전송됩니다.

## 5. 복사 3단계: 확인

### 5.1 사전 점검

`POST /api/preflight`로 시작하고 `GET /api/preflight/{id}`로 1초마다 묻습니다. **버전 확인과 같은 틀입니다.** 고른 장비가 수십
대면 요청 하나(deadline 5초)로 끝나지 않습니다. 2단계에서 읽은 버전을 다시 쓰지 않고 장비에서 새로 읽습니다.

```json
{ "source": "EQP01", "items": [ { "kind": "recipe", "...": "2.2의 모양" } ],
  "eqp_ids": ["EQP02", "EQP04"], "excluded": [ { "eqp_id": "EQP04", "item": 0 } ] }
```

```json
{ "id": "pf-19", "done": 2, "total": 2, "finished": true,
  "items": [
    { "kind": "recipe", "class": "CLASS_A", "idw": "GATE_SET", "idp": "GATE_CD_STD_710",
      "version": { "no": 12, "made_at": "2026-12-22T07:52:00" }, "files": 137, "bytes": 3200000 },
    { "kind": "idw", "class": "CLASS_A", "idw": "GATE_SET", "idp": null, "via": [0], "files": 1, "bytes": 90000 }
  ],
  "tools": [ { "eqp_id": "EQP02", "flags": ["class_missing"] } ],
  "pairs": [
    { "eqp_id": "EQP02", "item": 0, "state": "tuned_elsewhere",
      "version": { "no": 13, "made_at": "2026-12-18T21:07:00" }, "raw_differs": { "files": 3, "bytes": 270000 } }
  ],
  "dropped": [ { "eqp_id": "EQP09", "item": 0, "reason": "unreachable" } ],
  "pinned": [ { "eqp_id": "EQP02", "by": "엔지니어 B", "at": "2026-12-11T17:20:00", "text": "덮지 말아 주세요" } ] }
```

- 응답의 `items`는 요청보다 길 수 있습니다. recipe 묶음에 딸려 가는 공유 `.idw`를 서버가 넣고 `via`에 누구에게 딸렸는지
  적습니다. 같은 `.idw`를 쓰는 recipe가 여럿이어도 한 번만 넣습니다.
- `raw_differs`는 `kind`가 `idp`일 때만 씁니다(D5). 수정에서 이어진 것이면 그 수정이 쓴 파일은 세지 않습니다(7.4절).

화면이 이것으로 만드는 것입니다.

| 화면 | 어떤 값으로 | 답이 가는 곳(5.2) |
| --- | --- | --- |
| **물음:** 따로 튜닝된 recipe를 덮을지 | `pairs[].state = tuned_elsewhere` | 덮기로 한 쌍만 `pairs`에 넣음 |
| **물음:** 다른 raw 파일도 함께 보낼지 | `pairs[].raw_differs` | 쌍의 `with_raw_diff` |
| **물음:** class 폴더를 만들지 | `tools[].flags`의 `class_missing` | `create_class`. 만들지 않으면 그 장비의 쌍을 넣지 않음 |
| 덮어쓰기 목록(켜진 채로 시작) | `state`가 `none`이 아닌 쌍 | 끈 쌍은 넣지 않음 |
| 공유 idw 덮어쓰기 | `via`가 있는 항목의 쌍 | 위와 같음 |
| 새로 만드는 것 | `state = none` | |
| 뺀 장비와 사유 | `dropped[].reason`: `unreachable`, `no_class`(idw만), `no_recipe`(idp만) | |
| 알림 | `tools[].flags`의 `class_exists_other_fab`, `model_differs` | |
| 채팅에 고정해 둔 글 | `pinned` | |
| recipe마다 몇 대에 가고 어디에 안 가는지 | 답까지 반영해 화면이 셈 | |

### 5.2 복사 시작

`POST /api/jobs`

```json
{ "source": "EQP01", "retry_of": null,
  "items": [ { "kind": "recipe", "...": "사전 점검이 돌려준 items 그대로" } ],
  "pairs": [ { "eqp_id": "EQP02", "item": 0, "overwrite": true, "with_raw_diff": false,
               "seen_version": { "no": 13, "made_at": "2026-12-18T21:07:00" } } ],
  "create_class": ["EQP02"] }
```

- **`pairs`에 있는 것만 보냅니다.** 장비와 항목의 곱으로 되살리지 않습니다(불변식 9).
- **`seen_version`은 사용자가 확인하면서 본 대상의 버전입니다**(없었으면 `null`). 장비가 겹치거나 네 대씩 차례를 기다리느라 확인하고
  한참 뒤에 쓸 수 있습니다. 첫 쓰기 전에 대상의 버전을 다시 읽어 이 값과 다르면 그 쌍은 쓰지 않고 "확인 뒤 대상이 바뀜"으로
  끝냅니다(D9, `제안`). job에 남겨 두면 나중에 "무엇을 덮었나"의 기록도 됩니다.
- job 하나는 class 하나입니다. 항목이 여러 class에 걸치면 서버가 class마다 하나씩 한 트랜잭션으로 만들고 번호를 모두
  돌려줍니다: `{ "job_ids": [41, 42] }`.
- 서버는 사전 점검을 다시 돌리지 않지만 신뢰 경계 검사(spec "사전 점검과 확인")는 그대로 합니다.

## 6. 진행과 히스토리

히스토리는 작업별입니다(user-confirmed 2026-12-24). 복사 탭 아래의 "진행 중이거나 확인할 작업"도 같은 목록에서 거른 것입니다.

`GET /api/jobs?scope=active|all&q=&before=`

```json
{ "jobs": [
    { "id": 41, "kind": "copy", "by": "엔지니어 A", "mine": true, "at": "2026-12-24T08:12:00",
      "source": "EQP01", "class": "CLASS_A", "items": [ { "...": "2.2의 모양" } ], "eqp_ids": ["EQP02", "EQP04"],
      "phase": "queued", "queue_no": 1, "blocked_by": [40], "outcome": null, "finished_at": null,
      "totals": { "files": 274, "verified": 0, "failed": 0, "uncertain": 0 },
      "backups": 0, "retry_of": null, "closed": false }
  ],
  "chat_unread": 2 }
```

| 필드 | 값 | 화면 |
| --- | --- | --- |
| `kind` | `copy`, `edit`, `download` | 히스토리는 셋을 시간순으로 한 줄에 섞음. 응답 하나에 섞어 보내야 쪽 나누기가 맞음 |
| `phase` | `queued`, `collecting`, `transferring`, `done` | 대기 n번째, 원본 수집 중, 전송 중 |
| `outcome` | 끝났을 때만: `verified`, `failed`, `uncertain`, `cancelled` | 전부 검증됨, 일부 실패, 불명확, 취소됨 |
| `blocked_by` | 같은 장비를 쓰는 앞선 job | "앞선 작업(#40)이 같은 장비를 쓰고 있어 기다립니다" |
| `edit` | `kind = edit`일 때 `{idp, removed: ["TOP_CD", "(이름 없음)"], from: 버전, to: 버전}`. `to`는 검증된 뒤에만 | "파라미터 2개 지움", "v17 → v18" |
| `chat_unread` | 안 읽은 채팅 수 | 채팅 탭의 "새 글 n"(D10) |

- `q`는 작업 번호, 사람, 원본과 대상 장비, class, recipe 이름, 지운 파라미터 이름에서 찾습니다.
- "닫기"한 작업도 `scope=all`에 나옵니다. 닫기는 기록을 지우지 않습니다.
- 카드를 펼치면 `GET /api/jobs/{id}/progress`(03의 7절)를 1초마다 묻습니다. 화면이 장비마다 한 단계를 적으므로
  `targets[]`에 `stage`(`waiting`, `backup`, `sending`, `done`)를 더합니다.
- 끝난 작업의 실패 목록과 "실패한 대상만 다시"는 `GET /api/jobs/{id}`의 결과 트리에서 만듭니다. 쌍마다 `outcome`, 실패한 파일과
  사유, 백업 이름, `seen_version`이 있어야 합니다. 다시 보내기는 실패한 쌍만 고른 채로 5.1을 부르는 것입니다.

## 7. 수정

### 7.1 recipe 열기

`POST /api/recipe-opens {source, item}`으로 시작하고 `GET /api/recipe-opens/{id}`로 묻습니다. `item`의 `kind`는 `idp`입니다.

```json
{ "id": "ro-7", "finished": true, "source": "EQP01",
  "item": { "kind": "idp", "class": "CLASS_A", "idw": "GATE_SET", "idp": "GATE_CD_STD_710" },
  "version": { "no": 12, "made_at": "2026-12-22T07:52:00" },
  "files": [ { "path": "data/GATE_SET/GATE_CD_STD_710.idp", "sha256": "…" } ],
  "params": [
    { "row": 1,  "p_no": 1,  "name": "TOP_CD", "region": 1, "mother": true,  "points": 9, "sends_data": true,  "formula": null },
    { "row": 2,  "p_no": 2,  "name": "TOP_SP", "region": 1, "mother": false, "points": 9, "sends_data": false, "formula": null },
    { "row": 15, "p_no": 17, "name": "",       "region": null, "mother": false, "points": 9, "sends_data": true,
      "formula": { "readable": true, "text": "abs($1 - $2)", "refs": [1, 2] } }
  ] }
```

| 필드 | 뜻 | 놓치면 |
| --- | --- | --- |
| `row` | **키.** 연 파일 안의 행 번호. 이름은 비거나 겹침 | 이름으로 가리키면 다른 파라미터를 지움 |
| `p_no` | 장비가 매긴 번호. **`row`와 다를 수 있음**: 장비는 지운 번호를 빈 채로 둠(V12) | `$N`을 N번째 행으로 찾아 다른 파라미터를 가리킴 |
| `region`, `mother` | 이미지 한 장을 함께 쓰는 묶음과 그 주인 | mother만 지워 son의 이미지가 사라짐 |
| `formula.refs` | 수식의 `$N`을 **행 번호로 바꾼 것** | 화면이 `$N`을 다시 풀어야 함 |
| `formula.readable` | 조건 파일을 읽지 못했으면 `false` | "수식 없음"으로 읽혀 막아야 할 삭제가 통과함 |
| `sends_data` | 값을 다른 시스템으로 보내는지 | 받는 쪽의 값이 끊기는 것을 모름 |
| `files[].sha256` | 판단에 쓴 파일(`.idp`, `ENMP…`)의 해시 | 그사이 바뀐 파일을 덮음(불변식 16) |

### 7.2 두 가지 보기

엔지니어가 표와 묶음 가운데 골라 봅니다(user-confirmed 2026-12-24). **같은 응답을 화면이 다르게 늘어놓을 뿐이고 API는 하나입니다.**

| 보기 | 만드는 법 |
| --- | --- |
| 표(기본) | `params` 한 줄이 한 행. `row` 순서 그대로, son은 들여 씀 |
| 묶음 | `region`으로 모으고 mother의 이름을 묶음의 이름으로. `region`이 없는 것은 "수식" 묶음. 왼쪽은 지금, 오른쪽은 지울 것을 뺀 나머지 |

- 지울 것으로 고른 `row`의 집합은 하나입니다. 보기를 바꿔도 그대로입니다.
- 어느 보기를 골랐는지는 브라우저에 기억합니다(`localStorage`, `제안`). 서버에 저장하지 않습니다.
- "저장한 뒤"의 목록은 화면이 만든 미리보기입니다. 남은 파라미터의 `p_no`는 그대로입니다(V12).
  화면이 번호를 다시 매기지 않습니다.

### 7.3 저장

`POST /api/edits {open_id, files, remove_rows}` → `{ "job_id": 43 }`. 화면이 막는 것을 서버가 다시 봅니다(D12). 걸리는 것이 남으면
4xx와 그 행, 장비의 파일이 바뀌었으면 409입니다. AMP 수정의 모양은 V12의 AMP 칸이 닫힌 뒤에 정합니다.

### 7.4 횡전개로 넘어가기

저장 job의 `outcome`이 `verified`가 되면 화면이 복사 2단계를 엽니다(user-confirmed 2026-12-24). **새 API가 필요 없습니다.** job의
`source`를 원본으로, 고친 항목(`kind: idp`)을 `items`로 넣고 4절부터 그대로 진행합니다. `verified`가 아니면 넘어가지 않습니다.

**`POST /api/preflight`와 `POST /api/jobs`에 `from_edit`(수정 job의 번호)를 더합니다(2026-12-28).** 파라미터를 지우면 raw 폴더의 파일도 바뀔 수 있기
때문입니다(V12). 서버가 그 수정 job이 쓴 raw 파일을 찾아 `.idp`와 함께 보내고, `raw_differs`에는 그 밖의 파일만 셉니다. 화면이 파일 목록을
들고 다니지 않습니다. 사전 점검의 쌍에는 함께 가는 파일 수를 `raw_from_edit`로 돌려줍니다.

## 8. 다운로드

고르는 방법은 복사 1단계와 같습니다(3.2절, 3.3절).

- `POST /api/downloads {source, items}` → `{ "id": 44 }`
- `GET /api/downloads/{id}` → `{ "state": "collecting", "files_done": 80, "files": 137, "bytes": 3200000 }`. `state`는 `collecting`, `ready`,
  `failed`, `expired`입니다.
- `GET /api/downloads/{id}/file` → ZIP

기록(누가, 언제, 원본, 항목, 파일 수)은 SQLite에 남아 6절의 목록에 `kind = download`로 나옵니다. ZIP 파일 자체는 얼마 뒤 지우고
`expired`로 둡니다. 기간은 office agent가 정합니다.

## 9. 채팅

### 9.1 글

`GET /api/chat?after=120`

```json
{ "messages": [ { "id": 121, "by": "엔지니어 B", "mine": false, "at": "2026-12-24T08:02:00", "text": "좋아요. 같이 보내 주세요.",
                  "ref": { "kind": "job", "value": "41" }, "pinned": false,
                  "images": [ { "id": "8f2c", "width": 1280, "height": 720 } ] } ],
  "pinned": [ { "...": "고정한 글 전부. 위와 같은 모양" } ],
  "last_read_id": 118 }
```

- `after`가 없으면 최근 1주일을 돌려줍니다. `pinned`는 늘 전부 보냅니다.
- `ref`는 없거나 하나입니다: `tool`, `recipe`, `job`. 장비를 붙여 고정한 글이 5.1의 `pinned`로 갑니다.
- `POST /api/chat {text, ref, image_ids}`(글과 이미지 가운데 하나는 있어야 함), `PATCH /api/chat/{id} {pinned}`, `DELETE /api/chat/{id}`(쓴 사람만), `POST /api/chat/read {id}`.
- **1주일이 지난 글은 DB에서도 지웁니다**(user-confirmed 2026-12-24). 화면이 "그 뒤에는 삭제됩니다"라고 약속하기 때문입니다. 고정한
  글은 풀 때까지 남습니다(`제안`).
- 다른 사람이 지운 글은 탭을 다시 열 때 사라져도 됩니다. 지운 번호를 따로 알리지 않습니다.

### 9.2 이미지 붙여 넣기 (구현 요청)

사용자의 요청입니다(2026-12-24): **채팅에 이미지를 클립보드에서 붙여 넣거나 끌어다 놓아 올릴 수 있게 해 주십시오.** 기술적으로
됩니다. 시안에 넣어 HTTPS가 아닌 주소에서 확인했습니다(붙여 넣기와 놓기 이벤트를 코드로 일으킨 것이고, 사무실 PC의 실제 캡처
도구로는 해 보지 않았습니다).

**화면.**

- **`paste` 이벤트의 `clipboardData.files`를 씁니다.** `navigator.clipboard.read()`는 HTTPS에서만 있어 사내 주소가 HTTP면 쓸 수
  없습니다([MDN paste](https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event),
  [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API)).
- **클립보드에 글(`text/plain`)도 있으면 글을 넣습니다.** 엑셀의 칸을 복사하면 글과 그림이 함께 들어 있습니다. 그림부터 보면 표를
  붙이려던 사람이 이미지를 올리게 됩니다.
- **채팅 탭 전체에서 `dragover`와 `drop`의 기본 동작을 막습니다.** 입력칸을 조금 벗어나 놓으면 브라우저가 그 이미지를 열면서 앱을
  떠납니다.
- 보내기 전에 작은 미리보기를 보여 주고 뺄 수 있게 합니다. 이미지만 보내도 됩니다. 글 하나에 네 장까지입니다(`제안`).

**주고받기.**

| 요청 | 하는 일 |
| --- | --- |
| `POST /api/chat/images` | 이미지 한 장을 `multipart/form-data`로 올리고 `{id, width, height}`를 받음. 그다음 `POST /api/chat`에 `image_ids`로 붙임 |
| `GET /api/chat/images/{id}` | 이미지. 바뀌지 않으므로 브라우저가 오래 기억하게 함(`Cache-Control: private, immutable`) |

- 3초마다 오는 `GET /api/chat`에는 번호와 크기만 싣습니다. 이미지를 base64로 JSON이나 SQLite에 넣지 않습니다.
- `width`와 `height`로 자리를 먼저 잡고 `loading="lazy"`로 보이는 것만 받습니다. 요청 스레드가 4개라 한꺼번에 받으면 다른 화면이
  느려집니다.

**놓치면 안 되는 것.**

- **크기 상한을 둡니다.** 한 장 5 MB를 제안합니다. 프로세스가 하나라 큰 본문 하나가 전송까지 위협합니다(03의 3절).
- **형식은 파일의 앞 바이트로 확인합니다.** PNG, JPEG, WebP, GIF만 받습니다. SVG는 스크립트를 담을 수 있어 받지 않습니다. 돌려줄 때는
  확인한 형식의 `Content-Type`과 `X-Content-Type-Options: nosniff`를 붙입니다.
- 파일 이름은 서버가 정한 번호로만 만듭니다. 올린 사람의 파일 이름을 경로에 쓰지 않습니다.
- 이미지도 허용 목록을 거친 사람에게만 보입니다.
- **글을 지울 때 파일도 지웁니다.** 쓴 사람이 지울 때, 1주일이 지나 지울 때 모두입니다. 올려 놓고 보내지 않은 이미지는 하루 뒤
  정리합니다. 파일이 남으면 "그 뒤에는 삭제됩니다"가 거짓이 됩니다.
- **사내 게이트웨이의 업로드 상한을 먼저 확인합니다**(03의 V14). 상한이 작으면 브라우저에서 줄여 올리는 단계를 더합니다.

## 10. 준비하는 순서

앞의 것만 있어도 그 화면이 동작합니다. 뒤의 것은 위의 예를 그대로 돌려주는 가짜 응답으로 먼저 그릴 수 있습니다.

| 순서 | 준비할 것 | 되는 화면 | 걸린 것 |
| --- | --- | --- | --- |
| 1 | `tools`, `classes`, `recipes` | 복사 1단계, 다운로드와 수정의 고르기 | V2c |
| 2 | `target-presets`, `chat` | 프리셋, 채팅. SQLite만 있으면 됨. 이미지(9.2절)는 글이 된 다음 | V10, V14 |
| 3 | `version-checks` | 복사 2단계의 표 | |
| 4 | `preflight` | 복사 3단계. 3의 읽기에 class 폴더, raw 폴더 비교를 더한 것 | |
| 5 | `POST jobs`, `jobs`, `progress` | 복사 시작, 진행, 히스토리 | 06의 관문 |
| 6 | `downloads` | 다운로드 | |
| 7 | `recipe-opens`, 그다음 `edits` | 수정. 여는 것까지는 읽기만이라 먼저 열 수 있음 | V16~V18(저장만) |

버전 확인, 사전 점검, recipe 열기는 "시작하고, 앱 안의 스레드가 장비를 읽고, 화면이 조회한다"가 똑같습니다. 틀 하나로 만들면
됩니다(03의 3절 "장비 읽기").

## 변경 기록

| 날짜 | 바뀐 것 | 계기 |
| --- | --- | --- |
| 2026-12-28 | 7.1절 `p_no`는 `row`와 다를 수 있음, 7.4절 `from_edit` | office 회신 `v12=b,y,n,?` |
| 2026-12-24 | 3.3절 이름 붙여 넣기, 4.2절의 상한, 7.4절 횡전개로 넘어가기. 다운로드의 고르는 방법을 정함(8절) | 사용자 |
| 2026-12-24 | 9.2절 채팅의 이미지 붙여 넣기 요청 | 사용자 |
| 2026-12-24 | 첫 판 | 사용자: 화면에 필요한 데이터와 구조를 적어 office agent가 거기에 맞게 준비하게 |
