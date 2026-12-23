# 티켓: 레시피 FTP 앱

2026-12-24 · 지금 설계(03의 D1~D12, 07, 09)에 맞춤 · 작성: home agent · 받는 쪽: office agent

티켓마다 API와 화면까지 관통하는 얇은 조각입니다. 행동 규칙은 [`spec.md`](../spec.md), 그 뒤에 바뀐 것은
[`03`](../../architecture/03-system-architecture.md)의 6절, 화면은 [`07`](../../modern-ui/07-file-manager-ui.md), 데이터의 모양은
[`09`](../../modern-ui/09-screen-data.md)입니다. 어긋나면 03을 따릅니다.

## 읽는 법

- **체크는 모두 비웠습니다.** 전에 있던 표시는 삭제한 옛 repo에서 끝난 것이었습니다. `hitachi_cdsem_terminal`에 이미 만든 것이
  있으면 이 목록과 견줘 보고, 진행 표시는 그 repo에 둡니다. 이 폴더는 사무실에서 고칠 수 없습니다.
- 체크 줄은 지켜야 할 행동입니다. 시험을 어떻게 짤지, 파일과 함수의 이름, 상한의 값은 office agent가 정합니다.
- "옛 구현의 기록"은 옛 repo에서 얻은 것 가운데 지금도 맞는 것입니다. 함수나 테이블 이름은 사라진 코드의 것입니다.
- 번호는 다른 문서가 부르는 이름이라 그대로 두었습니다. 만드는 순서는 번호가 아니라 아래 표입니다.

## 순서

| 순서 | 티켓 | 막는 것 | 설계 |
| --- | --- | --- | --- |
| 1 | [01 앱 골격과 장비 목록](01-app-skeleton.md) | 없음 | V6 |
| 2 | [02 `FtpClient` 쓰기](02-ftpclient-overwrite-mkdir.md) | 없음 | D2, D3 |
| 3 | [03 원본 탐색과 Recipe Finder](03-source-browse.md) | 01 | D5, D9 |
| 4 | [13 실제 레시피 목록 명령](13-recipe-list-command.md) | 03, V2c | |
| 5 | [16 장비 읽기와 버전 확인](16-version-check.md) | 03, V8 | D9 |
| 6 | [17 대상 단계와 프리셋](17-targets-presets.md) | 01(프리셋), 16(버전 표) | D8 |
| 7 | [04 job 생성과 스냅샷 수집](04-job-snapshot.md) | 01, 03 | D5, D9 |
| 8 | [11 원본 변경 탐지](11-source-change-detect.md) | 04 | |
| 9 | [05 전송과 검증](05-transfer-verify.md) | 02, 04 | D7 |
| 10 | [10 스케줄러](10-scheduler.md) | 05 | D7 |
| 11 | **[15 덮어쓰기와 그 전의 백업](15-overwrite-backup.md)** | 02, 05 | D2, D3, D6 |
| 12 | [06 사전 점검과 확인 단계](06-preflight-confirm.md) | 15, 16, 17 | D5, D9 |
| 13 | [07 공유 `.idw`](07-idw-option.md) | 06 | D5, D6 |
| 14 | [08 진행, 결과, 히스토리](08-results-view.md) | 05 | D1 |
| 15 | [09 취소·닫기·재시도](09-cancel-close-retry.md) | 06, 08 | D7 |
| 16 | [12 재기동 대조 복구](12-restart-recovery.md) | 07, 09, 10, 11, 15 | D4, D6 |
| 17 | [14 사무실 첫 실측](14-office-first-run.md) | 위의 전부, 점검표의 관문 | |
| 18 | [20 수정: 파라미터 삭제](20-edit-delete-params.md) | 14, V8, V12 | D12 |
| 아무 때나 | [18 다운로드](18-downloads.md) | 03 | D11 |
| 아무 때나 | [19 채팅](19-chat.md) | 01 | D10 |

- **15가 끝나기 전에는 덮어쓰지 않습니다.** 덮어쓰기는 백업이 확인된 뒤에만 합니다(불변식 14).
- **14의 관문이 닫히기 전에는 운영 장비에 쓰지 않습니다.** 관문은
  [`06-external-copy-checklist.md`](../../architecture/06-external-copy-checklist.md)의 1절입니다. 읽기만 하는 03, 16, 17, 18은 먼저 열어도
  됩니다.
- 18과 19는 장비에 쓰지 않으므로 순서에 매이지 않습니다(`제안`).
- AMP 수정(4b)과 장비당 다중 세션(Phase 2)은 조건이 풀린 뒤에 티켓으로 만듭니다(03의 10절).

## 다른 저장소의 일

- ~~`put` 덮어쓰기 모드와 `mkdir`을 upstream `flask_modules`와 SKEWNONO의 vendored 사본에도 넣고 검증합니다.~~ 2026-10-29
  완료(`flask_modules` `1ea1b6f`, `docs/architecture/old-repo-carryover.md` 3절).
- "`DELE` 성공 뒤 `RNTO` 거부"를 예외에 따로 표시하는 upstream 변경(D2). 사용자가 정할 것입니다(03의 12절 6번).
- SKEWNONO 상단 메뉴에 "레시피 복사" 외부 링크를 넣습니다.
