# 설계 구체화를 위한 확인 — Home → Office (2026-12-21)

- 받는 쪽: `hitachi_cdsem_terminal` repo의 office agent입니다. 보낸 쪽은 집에서 이 앱의
  아키텍처와 설계 문서를 맡는 home agent입니다.
- 목적: 집에서는 장비와 사무실 DB에 닿지 못해 설계에 가정으로 남겨 둔 것들을 실제 값으로
  바꿉니다.
- **이 파일 하나로 답할 수 있게 썼습니다.** 다른 문서를 읽지 않아도 됩니다. 답에 필요한 목록과
  측정 스크립트는 이 파일 안에 있습니다. 장비 조사 스크립트만 같은 폴더의
  [2026-10-18 편지](to-office-261018-recipe-copy.md) 0절~2절에 있고, 그 편지 4절의 회신
  방식("출력 전체")은 이 문서가 대체합니다.
- **할 일.** 1절~6절의 질문마다 값을 고르고, 7절의 틀을 채운 코드 블록 하나를 사용자에게 보여
  줍니다. 사용자가 그 블록을 손으로 타이핑해 home에 옮깁니다. 파일로 저장하거나 push할 필요는
  없습니다.

## 0. 회신 규칙

회신은 사용자가 **손으로 타이핑해서** home에 옮깁니다(user-confirmed 2026-12-21). 그래서
답은 사람이 한 번에 칠 수 있는 길이여야 합니다.

1. 답은 전부 `번호=값` 토큰입니다. 값은 아래 표의 보기 글자, 숫자, 짧은 목록뿐입니다.
2. 스크립트 출력, 로그, 문장을 붙이지 않습니다. 출력은 office agent가 읽고 보기를 고릅니다.
3. 값에 단위를 적지 않습니다. 단위는 표에 정해 두었습니다.
4. 영문 소문자와 숫자, `=` `,` `/` `.` `?`만 씁니다. 대소문자는 구분하지 않습니다.
5. `?`는 "아직 확인 못 함"입니다. 토큰을 빼도 같은 뜻입니다. 일부만 먼저 보내도 됩니다.
6. 보기에 없으면 값을 `x`로 적고, 맨 아래에 `번호: 메모`를 10단어 안으로 한 줄 붙입니다.
7. 호스트명, IP, 사번, eqp_id, 실제 레시피·class 이름은 적지 않습니다(회신은 public repo에
   기록됩니다).
8. 마지막에 7절의 틀을 채운 **코드 블록 하나**만 사용자에게 내 주십시오. 9줄, 줄당 60자
   안쪽입니다.

회신의 모양입니다. **값은 지어낸 예입니다.**

```text
REQ 261221-1 | 실측 회신
n1=b n1b=y n2=brc n3=a n4=y
v2a=2 v2p=y v2q=0 v2b=bmp/tif/txt,n,0 v2n=340 v2x=0
v2c=p0f v2t=12,0,0.4
v5c=yy v5a=24,24,24 v5b=a,? v5d=52000,3.1,40 v5f=3
v4a=4.1,12,180,0,35 v4b=120,70,50
v3a=f v3b=1 v3c=n v3z=0 v3m=cg6300,y
c1=d c2=8,4 c3=0 c4=0 c5=4,0 c6=w c7=? c8=1,4,350 c9=n
```

## 1. 새 repo (측정 없음, 지금 바로)

| 번호 | 질문 | 값 |
| --- | --- | --- |
| n1 | `hitachi_cdsem_terminal`의 지금 상태 | `a` 비었거나 뼈대만 / `b` backend만 시작 / `c` frontend만 시작 / `d` 둘 다 시작 |
| n1b | 아래 "고정된 결정" 열한 가지 가운데 지금 구현이 다르게 간 것 | `y` 전부 따름 / 다른 것의 번호(예: `3/6`) |
| n2 | 설정 접두사 | `brc` 그대로 `BRC_` / 새 접두사의 글자(예: `hct`) / `?` 미정 |
| n3 | classic 화면의 구성 | `a` 한 화면에서 차례로 고름(원본 장비 → class → 레시피 표 → 대상 선택) / `b` 좌우 두 칸(왼쪽 원본 장비, 오른쪽 대상 장비) / `c` 장비 본체 화면을 본뜸(메모에 칸 구성) / `n` 아직 안 정함 |
| n4 | 아래 "색인 이름" 여섯 가지가 운영과 같은가 | `y` 전부 같음 / 다른 것의 번호(예: `2/4`) |

**고정된 결정** (사용자가 정한 것. n1b의 번호)

1. Flask가 빌드된 Nuxt 4 SPA(`ssr: false`)를 서빙하고 UI는 Nuxt UI
2. uWSGI `processes=1`, `threads=4`, `enable-threads`, `lazy-apps`
3. `harakiri`, `max-requests`, `reload-on-rss`, 야간 재기동 없음. `touch-reload`는 수동
4. 상태는 로컬 SQLite, 스냅샷은 로컬 폴더. Redis는 장비 명부 읽기만
5. 스케줄러는 앱 안의 스레드. Celery, RQ, spooler, mule을 쓰지 않음
6. 진행 표시는 조회(polling). SSE, WebSocket을 쓰지 않음
7. `ftp_handler`를 고치지 않고 복사해 씀
8. 쓰기는 임시 이름 업로드 뒤 rename. 성공의 근거는 재다운로드 SHA-256뿐
9. 재기동 복구는 재전송이 아니라 대조. 실패한 파일을 앱이 스스로 다시 보내지 않음
10. 선택 단위는 레시피, 쓰는 곳은 원본과 같은 경로
11. Hitachi 전용, 실행자 본인 확인이 전부, `.env` 허용 목록

n1b에 적은 번호는 home이 사용자와 정리합니다.

**색인 이름** (modern 모드가 읽으려는 SKEWNONO의 데이터. n4의 번호)

1. Redis hash `v3_{cdsem,hvsem}_unique_rcp_list` (field는 fab)
2. Redis hash `v3_{cdsem,hvsem}_rcp_loc_{fab}`
3. Redis hash `v3_{cdsem,hvsem}_tools_in_rcp_{fab}`
4. OpenSearch alias `cdsem_idp_ver`, `hvsem_idp_ver`
5. OpenSearch `meas_hist_cdsem`, `meas_hist_hvsem`
6. Redis parquet `sem_list`

## 2. 레이아웃 (읽기만. 편지 1절, 1-1절)

사무실에서 레시피 구조와 위치를 이미 분석했으므로(사용자, 2026-12-21) **아는 것은 스크립트를
다시 돌리지 않고** 그 결과로 답합니다. 분석에서 빠진 칸만 스크립트로 채웁니다.

| 번호 | 질문 | 값 | 지금의 가정 |
| --- | --- | --- | --- |
| v2a | `{IDW}.idw`가 있는 곳 | `1` L1(class 폴더) / `2` L2(`data/`) / `3` L3(`data/{idw}/`) / `0` 없음 | `2` |
| v2p | L3에 `{IDP}.idp`와 `{IDP}/`가 둘 다 있는가 | `y` / `n` | `y` |
| v2q | L3에 같은 stem의 다른 파일 | `0` 없음 / 확장자 목록(예: `bak/idpx`) | `0` |
| v2b | raw 폴더(L4). 세 칸: 확장자 목록, 하위 폴더, 복사에서 뺄 파일 | `확장자/확장자` , `y`/`n` , `0` 또는 패턴(예: `tmp`) | 하위 전체, 제외 없음 |
| v2n | L2의 entries 수 | 숫자 | 모름 |
| v2c | `R1` `R2` `R3` 순서로 세 글자 | 글자마다 `p` 됨, 어느 idw 소속인지 보임(R1은 headers 있음, R2·R3은 경로가 붙음) / `f` 됨, 파일 이름만 / `0` FAIL이거나 `idp=0` | 하나는 `p` |
| v2t | `R1` `R2` `R3`의 `sec` | 숫자 셋(초). 안 된 것은 `0` | 모름 |
| v2x | 분석 결과가 home이 가정한 레이아웃(`{class}/data/{idw}/{idp}.idp` + `{idp}/` raw 폴더 + `.idw`)과 다른 점의 수 | `0` / 숫자. 다른 점마다 `v2x: 메모` 한 줄(10단어 안) | `0` |

v2c에 `p`가 하나도 없으면 설계에서 탐색을 idw 폴더마다 LIST로 바꿉니다.

## 3. 레시피 색인 (읽기만)

| 번호 | 질문 | 값 | 재는 법 |
| --- | --- | --- | --- |
| v5c | 이 앱의 클라우드 슬롯에서 닿는가. 두 글자: OpenSearch, Redis 키 | 글자마다 `y` / `n` | 슬롯에서 접속 한 번씩 |
| v5a | 갱신 주기. 세 칸: `idp_ver`, `rcp_loc`, `tools_in_rcp` | 숫자 셋(시간. 15분은 `0.25`) | 색인을 돌리는 쪽의 설정, 없으면 `modified` 최댓값과 지금의 차 |
| v5b | 두 칸: version을 올리는 것, 두 장비의 version이 같으면 파일 내용도 같은가 | `a` 파일 수정 시각 / `b` 파일 내용(해시) / `c` 장비가 준 값 그대로 , `y`/`n`/`?` | 색인을 만드는 코드 |
| v5d | 세 칸: 가장 큰 fab의 `full_name` 수, 그 목록 값의 크기, 레시피 하나의 `idp_ver` 문서 수 최댓값 | 숫자 셋(개, MB, 개) | `unique_rcp_list`의 field 하나, 집계 질의 |
| v5f | `unknown_eqp_id`가 비어 있지 않은 문서의 비율 | 숫자(%) | 개수 질의 둘 |

v5e(복사 뒤 색인이 따라오는 시간)는 Phase 1이 돈 뒤에 묻습니다.

## 4. 호스트 (쓰지 않음)

부록 A의 스크립트를 `sqlite_bench.py`로 저장해 클라우드 호스트에서 `python sqlite_bench.py`로 한
번 돌립니다. 표준 라이브러리만 쓰고 임시 폴더에 DB를 만듭니다.

| 번호 | 질문 | 값 |
| --- | --- | --- |
| v4a | 출력에서 숫자 다섯. 유휴 집계 중앙, 쓰기 지연 p99, 쓰기 지연 최대, `SQLITE_BUSY` 건수, 쓰기 중 집계 최대 | 숫자 다섯(ms, ms, ms, 건, ms) |

## 5. 쓰기 동작 (편지 2절. 조사용 폴더 안에서만)

**유휴 장비 한 대에서, 장비 담당자가 괜찮다고 한 뒤에만** 돌립니다. 허락이 없으면 이 절은
전부 `?`로 두고 나머지를 먼저 보냅니다.

| 번호 | 질문 | 값 | 지금의 가정 |
| --- | --- | --- | --- |
| v3a | 기존 파일 위로 `RNTO`(출력의 `D`, `E`, `F`) | `r` REPLACED이고 내용이 `two` / `f` REFUSED이고 `DELE`+`RNTO`는 됨 / `x` 그 밖 | `f` |
| v3b | `MKD`(출력의 `A`, `B`) | `0` 거부 / `1` 한 단계씩만 / `2` 두 단계가 한 번에 | `1` |
| v3c | 디렉터리 위로 `RNTO`(출력의 `G`) | `n` 거부 / `y` ACCEPTED | `n` |
| v3z | `cleanup left:` 줄 | `0` 없음 / `1` 있어서 손으로 지움 / `2` 남아 있음 | `0` |
| v3m | 두 칸: 돌린 장비의 모델 코드(`eqp_model_cd`), 유휴였는가 | 모델 코드 , `y`/`n` | |

## 6. 연결 수 시험 (지금 하고 있는 시험의 결과)

배포하면 여러 사람이 같이 씁니다. 그래서 "몇 개까지 되는가"와 함께 **무엇이 먼저 막히는가**를
알아야 상한 셋(전체 연결 수, 장비 한 대당 연결 수, job 하나가 쓸 수 있는 몫)을 정할 수 있습니다. 시험이 끝나지 않았으면 지금
까지의 값으로 답하고, 바뀌면 다시 보냅니다.

| 번호 | 질문 | 값 |
| --- | --- | --- |
| c1 | 시험한 곳 | `d` 배포된 uWSGI 슬롯 / `c` 클라우드 code server / `b` 둘 다 |
| c2 | 안정적으로 돈 가장 큰 조합. 두 칸: 장비 수, 장비당 연결 수 | 숫자 둘(예: `8,4`) |
| c3 | 처음 실패한 조합. 두 칸: 장비 수, 장비당 연결 수 | 숫자 둘 / `0` 아직 실패 없음 |
| c4 | 실패의 모양 | `a` 장비가 연결·로그인을 거부 / `b` timeout이나 끊김 / `c` 호스트의 CPU·메모리 / `d` 느려지기만 함 / `0` 실패 없음 |
| c5 | 장비 한 대에만 연결을 늘렸을 때. 두 칸: 안정적이던 최대, 처음 거부된 수 | 숫자 둘. 거부가 없었으면 둘째는 `0` |
| c6 | 시험한 동작 | `r` 읽기(LIST, 다운로드)만 / `w` 쓰기(put)까지 |
| c7 | 시험 중 같은 장비에 SKEWNONO(`msr_image`, `tool_files`)도 붙어 있었는가 | `y` / `n` / `?` |
| c8 | 슬롯. 세 칸: CPU 수, 메모리, 시험 중 RSS 최대 | 숫자 셋(개, GB, MB) |
| c9 | 장비 모델에 따라 결과가 달랐는가 | `n` / `y`(메모에 모델과 차이) |
| v4b | 같은 일을 장비당 연결 1, 2, 4개로 했을 때 걸린 시간 | 숫자 셋(초). 안 잰 칸은 `0` |

c3과 c5의 둘째 칸이 `0`이면 한계를 아직 못 본 것이므로, 상한은 c2와 c5의 첫째 칸에서 여유를
빼고 잡습니다.

## 7. 회신 틀

`_`를 채워 이 블록만 내 주십시오. 모르는 칸은 `?`입니다.

```text
REQ 261221-1 | 실측 회신
n1=_ n1b=_ n2=_ n3=_ n4=_
v2a=_ v2p=_ v2q=_ v2b=_,_,_ v2n=_ v2x=_
v2c=___ v2t=_,_,_
v5c=__ v5a=_,_,_ v5b=_,_ v5d=_,_,_ v5f=_
v4a=_,_,_,_,_ v4b=_,_,_
v3a=_ v3b=_ v3c=_ v3z=_ v3m=_,_
c1=_ c2=_,_ c3=_,_ c4=_ c5=_,_ c6=_ c7=_ c8=_,_,_ c9=_
```

회신은 이 블록이 전부입니다. 나눠 보낼 때는 두 번째부터 `REQ 261221-2`처럼 번호를 올립니다.

## 부록 A. `sqlite_bench.py` (4절의 v4a)

```python
"""집계 조회와 32 쓰기 스레드의 SQLite(WAL) 지연을 재는 일회용 측정.

재는 것: 장비·상태별 건수와 바이트를 내는 GROUP BY 하나, 상태 전이 UPDATE 하나.
재지 않는 것: progress 응답 전체(전송 중 파일, 최근 실패, JSON), 취소 확인, FTP 대기.
실행: python sqlite_bench.py (표준 라이브러리만, 임시 폴더에 DB를 만듦)
"""
import os, sqlite3, statistics, tempfile, threading, time

TARGETS, FILES, WRITERS = 15, 2000, 32
path = os.path.join(tempfile.mkdtemp(), "bench.sqlite")

def conn():
    c = sqlite3.connect(path, timeout=10, isolation_level=None)
    c.execute("PRAGMA journal_mode=WAL"); c.execute("PRAGMA synchronous=NORMAL")
    return c

c = conn()
c.executescript("""
CREATE TABLE manifest(job_id INT, rel_path TEXT, size INT, sha256 TEXT, PRIMARY KEY(job_id, rel_path));
CREATE TABLE files(job_id INT, target_eqp TEXT, destination_path TEXT, rel_path TEXT,
  state TEXT, reason TEXT, temp_path TEXT, PRIMARY KEY(job_id, target_eqp, destination_path));
""")
c.execute("BEGIN")
c.executemany("INSERT INTO manifest VALUES(1,?,?,?)",
              [(f"data/IDW/IDP{i//50}/f{i}.dat", 200_000, "0"*64) for i in range(FILES)])
c.executemany("INSERT INTO files VALUES(1,?,?,?,'pending',NULL,NULL)",
              [(f"EQP{t:02d}", f"/HITACHI/DEVICE/HD/C/data/IDW/IDP{i//50}/f{i}.dat",
                f"data/IDW/IDP{i//50}/f{i}.dat") for t in range(TARGETS) for i in range(FILES)])
c.execute("COMMIT")

Q = """SELECT f.target_eqp, f.state, COUNT(*), SUM(m.size) FROM files f
JOIN manifest m ON m.job_id=f.job_id AND m.rel_path=f.rel_path
WHERE f.job_id=1 GROUP BY f.target_eqp, f.state"""

def timed_query(cx):
    t = time.perf_counter(); cx.execute(Q).fetchall(); return (time.perf_counter()-t)*1000

idle = [timed_query(c) for _ in range(20)]
print(f"집계 조회(유휴, {TARGETS*FILES}행): 중앙 {statistics.median(idle):.1f} ms, 최대 {max(idle):.1f} ms")

rows = c.execute("SELECT target_eqp, destination_path FROM files").fetchall()
lat, busy, lock = [], [0], threading.Lock()
def writer(k):
    cx = conn(); mine = rows[k::WRITERS]; local = []
    for target, dest in mine:
        # 파일 집기와 같은 모양: 앞 상태일 때만 성립하는 갱신 하나.
        for before, after in (("pending", "in_progress"), ("in_progress", "verified")):
            t = time.perf_counter()
            try:
                done = cx.execute(
                    "UPDATE files SET state=? WHERE job_id=1 AND target_eqp=? AND destination_path=? AND state=?",
                    (after, target, dest, before)).rowcount
                assert done == 1, (target, dest, before)
            except sqlite3.OperationalError as exc:  # 잠금 대기 10초 초과만 센다
                assert "locked" in str(exc) or "busy" in str(exc), exc
                with lock: busy[0] += 1
            local.append((time.perf_counter()-t)*1000)
    with lock: lat.extend(local)

busy_q, stop = [], threading.Event()
def reader():
    cx = conn()
    while not stop.is_set():
        busy_q.append(timed_query(cx)); time.sleep(0.05)

threads = [threading.Thread(target=writer, args=(k,)) for k in range(WRITERS)]
r = threading.Thread(target=reader); r.start()
t0 = time.perf_counter()
for t in threads: t.start()
for t in threads: t.join()
total = time.perf_counter()-t0
stop.set(); r.join()
lat.sort()
verified = c.execute("SELECT COUNT(*) FROM files WHERE state='verified'").fetchone()[0]
assert verified + busy[0] >= TARGETS * FILES - busy[0], verified
print(f"끝 상태: verified {verified}/{TARGETS*FILES}행")
print(f"쓰기 {len(lat)}건, 스레드 {WRITERS}개, 전체 {total:.1f} s ({len(lat)/total:.0f}건/s)")
print(f"쓰기 지연: 중앙 {lat[len(lat)//2]:.2f} ms, p99 {lat[int(len(lat)*.99)]:.1f} ms, 최대 {lat[-1]:.0f} ms, SQLITE_BUSY {busy[0]}건")
print(f"쓰기 중 집계 조회 {len(busy_q)}회: 중앙 {statistics.median(busy_q):.1f} ms, 최대 {max(busy_q):.1f} ms")
```

## 회신

### REQ 261221-1 (2026-12-21, 사용자가 타이핑)

```text
n1=d n1b=2/3/10/11 n2=? n3=c n4=6
v2a=2 v2p=y v2q=0 v2n=3 v2x=0
v2b=img3/jpeg/noext/txt/vp0/vp1/vp4/vp5/vp6,y,0
v5a=1,?,? v5b=c,n
v4b=40.37,26.75,20.34
c1=c c2=8,2 c3=0 c4=0 c5=4,0 c6=w
n3= class/idw/idp/recipe four columns, target dialog
```

| 토큰 | 해석 | 반영 |
| --- | --- | --- |
| `n1=d` | frontend와 backend를 둘 다 시작함 | 바뀌는 것 없음 |
| `n1b=2/3/10/11` | 고정된 결정 2(uWSGI 프로세스·스레드), 3(자동 재기동 없음), 10(레시피 단위, 같은 경로), 11(Hitachi 전용, 본인 확인, `.env` 허용 목록)과 구현이 다름. 어떻게 다른지는 모름 | 03의 2절에 알림, 12절 10번(사용자가 정할 것). [후속 질문지](to-office-261221-followup.md) d2, d3, d10, d11 |
| `n2=?` | 설정 접두사 미정 | 가정과 같아 바뀌는 것 없음(03의 9절, 12절 5번이 이미 "미정") |
| `n3=c` + 메모 | classic은 장비 본체 화면을 본뜸. class, idw, idp, recipe 네 칸이고 대상은 대화상자에서 고름 | 03의 8절, 05의 0절. 넷째 칸의 뜻은 후속 질문지 s1 |
| `n4=6` | 색인 이름 1~5는 운영과 같음. 6(`sem_list`)은 다름. 무엇이 다른지는 모름 | 05의 2절(1~5 확인), 03의 11절 V6. 후속 질문지 m1, m2 |
| `v2a=2` | `.idw`는 `data/` 바로 아래 | 가정과 같음. 03의 11절 V2a 확인 |
| `v2p=y` `v2q=0` `v2x=0` | L3에 `.idp`와 raw 폴더가 함께 있고, 같은 stem의 다른 파일이 없고, 가정한 레이아웃과 다른 점이 없음 | 가정과 같아 바뀌는 것 없음 |
| `v2n=3` | 본 class의 `data/` 항목이 3개 | 바뀌는 것 없음. V2c가 "한 번에 안 됨"일 때의 N+1 조회가 이 크기에서는 가벼움(class 하나만 본 값) |
| `v2b=…,y,0` | raw 폴더의 확장자는 `img3`, `jpeg`, `txt`, `vp0`, `vp1`, `vp4`, `vp5`, `vp6`과 확장자 없는 파일. 하위 폴더가 있음. 복사에서 뺄 파일은 없음 | 가정("하위 전체, 제외 없음")과 같음. 03의 11절 V2b 확인. 확장자 없는 파일이 있다는 것을 같은 칸에 적음 |
| `v5a=1,?,?` | `idp_ver`는 1시간마다 갱신. `rcp_loc`, `tools_in_rcp`는 모름 | 05의 2절(신선도), 4절(C안의 약한 곳), 5절. 프로토타입의 색인 기준 문구 |
| `v5b=c,n` | version은 장비가 준 값 그대로. 두 장비의 version이 같아도 파일 내용이 같다고 볼 수 없음 | 05의 1절 6번(새 원칙), 2절, 3절, 5절. 프로토타입: version이 같은 장비도 고를 수 있게, "이미 최신. 건너뜀"을 없앰 |
| `v4b=40.37,26.75,20.34` | 같은 일이 장비당 1, 2, 4연결에서 40.4초, 26.8초, 20.3초(1.5배, 2.0배) | 03의 10절(장비당 작업자 2 제안), 11절 V4b, 12절 1번 |
| `c1=c` | code server에서 잼. 배포된 uWSGI 슬롯이 아님 | 03의 10절과 11절 V3d에 "배포 슬롯 미확인"으로 적음 |
| `c2=8,2` `c3=0` `c4=0` | 8대 × 장비당 2연결(총 16)이 안정. 실패는 아직 없음 | 03의 10절, 11절 V3d. 총 32는 후속 질문지 c10 |
| `c5=4,0` | 장비 한 대에는 4연결까지 안정, 거부 없음 | 03의 10절(작업자 2 + 조회 1이 본 범위 안) |
| `c6=w` | 쓰기(put)까지 시험함 | 03의 11절 V3d |

회신에 없는 칸은 미확인으로 남습니다: `v2c`, `v2t`, `v5c`, `v5a`의 둘째와 셋째, `v5d`, `v5f`,
`v4a`, `v3a`~`v3m`, `c7`~`c9`. 데이터 파이프라인 그림(`docs/architecture/diagrams/data-pipeline.*`)은
이 회신으로 바뀌는 것이 없습니다. 색인은 여전히 힌트이고 바이트가 가는 길은 그대로입니다.

### 회신 2026-12-27 (사용자가 타이핑)

```text
V8. 가능함.
V3a: 이름 바꾸면 기존 파일을 남겨두고 이름 바꾼 파일로 바뀜.
```

| 답 | 해석 | 반영 |
| --- | --- | --- |
| `V3a` | `v3a=r`로 읽음: 기존 파일을 지우지 않고 임시 파일의 이름만 바꾸면 기존 파일이 새 파일로 교체됨. 시험한 모델은 모름 | 03의 D3(`replace()`로만 덮어씀), D2와 12절 6번을 닫음, 11절. 티켓 02, 14, 15. 01의 4절과 5절, 06의 G3·E4·E12 |
| `V8`(이 질문지에는 없는 번호, 03의 11절) | 장비의 `.idp` 하나에서 버전 번호와 만든 시각을 읽을 수 있음 | 가정과 같음. 03의 11절, D9. 티켓 16과 20의 막는 것에서 뺌, 09의 10절, 구조 기록 8절 |

데이터 파이프라인 그림은 바뀌지 않습니다. 이미 "업로드 → rename"으로 그려져 있습니다.
