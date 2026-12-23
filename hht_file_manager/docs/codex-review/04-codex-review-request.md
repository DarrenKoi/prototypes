# Codex 검토 요청 2 (2026-12-18): 시스템 아키텍처

읽기 전용 검토입니다. 어떤 파일도 고치지 말고, 답은 터미널에 출력만 해 주세요.

> 2026-12-18에 보낸 요청의 기록입니다. 아래의 경로는 그 뒤 옮겨졌습니다. `README.md`는
> `AGENTS.md`로, `bulk_recipe_copy/docs/design/`은 `docs/spec/`와 `docs/deployment/`로 갔습니다.

## 배경

frontend·backend는 이제 사무실의 office agent가 **코드 없이 처음부터** 구현합니다. home
agent(Claude)는 구조와 문서를 맡습니다. `03-system-architecture.md`가 office agent의 구현
기준이고 `README.md`가 역할과 주고받는 방법입니다. 둘 다 오늘 새로 썼습니다.

## 먼저 읽을 것

- `file_manager_ftp_servers/README.md`, `03-system-architecture.md`, `01-technical-design.md`
- `file_manager_ftp_servers/bulk_recipe_copy/docs/design/spec.md`, `handoff.md`, `ops-261027.md`
- `~/Codes/skewnono_v3_nuxt/ftp_handler/core/client.py`의 `put`, `replace`, `mkdir`

## 물어볼 것

각 항목에 **동의 / 반대 / 조건부**를 먼저 쓰고 근거를 파일 위치와 함께 3~6줄로 적어 주세요.
틀린 곳을 찾는 것이 목적입니다.

**Q1. D2의 판정 방법(03의 6절).** `put(overwrite=True)`의 실패 예외에 붙는 `temp_path`는
"치우지 못한 임시 파일"과 "DELE 뒤의 유일한 사본" 두 뜻이라, 작업자가 대상 경로를 읽어
가르자고 했습니다. 이 방법에 빈틈이 있습니까(예: 원래 대상에 없던 파일)? upstream
`flask_modules`에서 예외에 구분 표시를 넣는 쪽이 맞습니까?

**Q2. 단계 나누기(03의 10절).** Phase 1을 장비당 연결 1개로 만들고 Phase 2에서 다중 세션을
얹습니다. 불변식 3(파일 집기는 `pending`일 때만 성립하는 갱신 하나 + 같은 트랜잭션에서 취소
확인)만 지켜 두면 Phase 2가 덧붙이는 일이 됩니까? Phase 1에서 미리 모양을 잡아 두지 않으면
다시 써야 하는 곳이 있습니까?

**Q3. 모듈과 seam(03의 4절).** 주입 seam을 장비 명부, 장비 연결, 저장 위치 셋으로만 두고
나머지 모듈 사이에는 추상을 두지 않았습니다. 빠진 seam이나 얕은 모듈, 잘못 묶인 책임이
있습니까?

**Q4. 진행 조회 계약(03의 7절).** `progress` 응답이 담는 정보와, 집에서 잰 SQLite 수치
(`prototypes/sqlite_bench.py`)를 근거로 "GROUP BY 하나면 된다"고 본 것이 타당합니까? 측정
방법에 결과를 믿기 어렵게 하는 점이 있습니까?

**Q5. 어긋남과 빠진 것.** 03이 spec·handoff·ops의 확정 사항과 어긋나는 곳이 있습니까? 코드
없이 시작하는 agent가 03 + spec만으로는 정할 수 없어 멈출 곳이 있습니까?

**Q6. 가장 위험한 한 가지.** 이 문서대로 구현했을 때 장비의 레시피를 잃거나 잘못 덮을 수
있는 경로가 남아 있다면 무엇입니까?
