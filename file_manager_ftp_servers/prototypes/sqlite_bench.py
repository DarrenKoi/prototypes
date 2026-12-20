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
