"""장부 저장과 동기화의 모형. 01의 불변식을 여러 프로세스에서 확인하고 지연을 잽니다.

확인하는 것(어긋나면 AssertionError로 멈춤)
  1. 같은 칸을 동시에 고치면 하나만 성공하고 나머지는 거절된다.
  2. 같은 SLOT에 동시에 넣으면 하나만 들어간다.
  3. 쓰는 동안 조회하는 사람은 변경을 하나도 빠뜨리지 않는다.
  4. 쓰는 도중에 장부를 연 사람도 그 뒤의 변경만 받아 마지막 상태와 같아진다.
  5. 다른 장부의 WAFER는 값이 맞아도 고쳐지지 않고 변경도 남지 않는다.
  6. 폐기한 지 1년이 지난 WAFER와 그 기록만 지워지고, 지운 번호는 다시 쓰이지 않는다.
  7. FOUP마다 들어오고 나간 WAFER가 남고, 거기 있는 동안 가졌던 값으로만 찾아진다.
  8. SLOT마다 드나든 WAFER가 차례대로 남고, 같은 FOUP 안에서 자리만 바꾼 것도 두 SLOT에 남으며, 한 SLOT의 기간은 겹치지 않는다.
재는 것: 새 변경이 없는 조회, 장부 열기, 칸 하나 저장, 5,000행 붙여 넣기, 이력 찾기, DB 사본 만들기.
재지 않는 것: Flask와 JSON, 네트워크, 게이트웨이. 클라우드 디스크의 fsync는 집과 다릅니다.
실행: python3 sync_bench.py (표준 라이브러리만, 임시 폴더에 DB를 만들고 지움)
"""
import json, multiprocessing as mp, os, sqlite3, statistics, tempfile, time

LEDGERS, FOUPS_PER, WAFERS_PER, CHANGES = 300, 14, 20, 200_000   # 사용자 2000명, FOUP 4200개, WAFER 84000장
WRITERS, WRITES = 4, 500


def connect(path):
    c = sqlite3.connect(path, timeout=10, isolation_level=None)
    c.execute("PRAGMA journal_mode=WAL")
    c.execute("PRAGMA synchronous=FULL")      # 저장했다고 답한 것은 전원이 나가도 남아야 함
    return c


def build(path):
    c = connect(path)
    c.executescript("""
    CREATE TABLE foup(id INTEGER PRIMARY KEY, ledger_id INT NOT NULL, code TEXT NOT NULL UNIQUE);
    CREATE INDEX foup_ledger ON foup(ledger_id);
    CREATE TABLE wafer(id INTEGER PRIMARY KEY AUTOINCREMENT, ledger_id INT NOT NULL, foup_id INT, slot INT CHECK(slot BETWEEN 1 AND 25),
      status TEXT NOT NULL DEFAULT 'in', lot_id TEXT, fields TEXT NOT NULL DEFAULT '{}',
      scrapped_on TEXT);
    CREATE INDEX wafer_ledger ON wafer(ledger_id);
    CREATE UNIQUE INDEX one_wafer_per_slot ON wafer(foup_id, slot) WHERE status='in' AND slot IS NOT NULL;
    CREATE TABLE change(seq INTEGER PRIMARY KEY AUTOINCREMENT, ledger_id INT NOT NULL, wafer_id INT,
      batch_id TEXT, actor TEXT, at REAL, diff TEXT);
    CREATE INDEX change_feed ON change(ledger_id, seq);
    CREATE INDEX change_wafer ON change(wafer_id, seq);
    CREATE TABLE stay(ledger_id INT NOT NULL, wafer_id INT NOT NULL, foup_id INT NOT NULL, slot INT, in_seq INT NOT NULL,
      out_seq INT, last TEXT);             -- WAFER가 한 자리에 머문 기록. last는 나갈 때의 값, 아직 있으면 NULL
    CREATE INDEX stay_foup ON stay(ledger_id, foup_id);
    CREATE UNIQUE INDEX one_open_stay ON stay(wafer_id) WHERE out_seq IS NULL;
    """)
    body = json.dumps({"step": "S120 ETCH", "purpose": "선폭 산포 확인", "recipe": "RCP_DEMO_01",
                       "note": "중앙부 두께 편차", "eval": "기준 안"}, ensure_ascii=False)
    c.execute("BEGIN")
    c.executemany("INSERT INTO foup VALUES(?,?,?)",
                  [(i + 1, i % LEDGERS + 1, f"ENG{i:05d}") for i in range(LEDGERS * FOUPS_PER)])
    c.executemany("INSERT INTO wafer(ledger_id,foup_id,slot,lot_id,fields) VALUES(?,?,?,?,?)",
                  [(f % LEDGERS + 1, f + 1, s + 1, f"LOT{f:05d}", body) for f in range(LEDGERS * FOUPS_PER) for s in range(WAFERS_PER)])
    diff = json.dumps({"step": ["S110 DEPO", "S120 ETCH"]})
    c.executemany("INSERT INTO change(ledger_id,wafer_id,batch_id,actor,at,diff) VALUES(?,?,?,?,?,?)",
                  ((i % LEDGERS + 1, i % 84000 + 1, f"b{i}", "00000", 0.0, diff) for i in range(CHANGES)))
    c.execute("COMMIT")
    return c


def set_cell(c, ledger, wafer, col, before, after):
    """이 장부에 지금 있는 WAFER이고 본 값(before)이 지금 값과 같을 때만 씁니다. 기록과 값이 한 트랜잭션입니다."""
    c.execute("BEGIN IMMEDIATE")              # 쓰기는 한 번에 하나라 seq 순서가 곧 커밋 순서
    n = c.execute("UPDATE wafer SET fields=json_set(fields, '$.'||?1, ?2) "
                  "WHERE id=?3 AND ledger_id=?5 AND status='in' AND json_extract(fields, '$.'||?1) IS ?4",
                  (col, after, wafer, before, ledger)).rowcount
    if n:
        c.execute("INSERT INTO change(ledger_id,wafer_id,actor,at,diff) VALUES(?,?,?,?,?)",
                  (ledger, wafer, "00001", time.time(), json.dumps({col: [before, after]})))
    c.execute("COMMIT")
    return n == 1


def poll(c, ledger, since):
    return c.execute("SELECT seq, wafer_id, diff FROM change WHERE ledger_id=? AND seq>? ORDER BY seq LIMIT 500",
                     (ledger, since)).fetchall()


def open_ledger(c, ledger):
    """내용과 번호를 한 읽기 트랜잭션에서 읽습니다. 따로 읽으면 그 사이의 변경을 영영 놓칩니다."""
    c.execute("BEGIN")
    rows = {w: json.loads(f)["step"] for w, f in c.execute("SELECT id, fields FROM wafer WHERE ledger_id=? AND status='in'", (ledger,))}
    seq = c.execute("SELECT COALESCE(MAX(seq),0) FROM change").fetchone()[0]
    c.execute("COMMIT")
    return rows, seq


def import_rows(c, ledger, n):
    """새 FOUP에 WAFER n장을 한 트랜잭션으로 넣습니다. 쓰기 잠금을 쥔 시간을 돌려줍니다."""
    first = c.execute("SELECT MAX(id) FROM foup").fetchone()[0] + 1
    body = json.dumps({"step": "S120 ETCH", "purpose": "두께 편차 분석", "recipe": "RCP_DEMO_02"}, ensure_ascii=False)
    t = time.perf_counter(); c.execute("BEGIN IMMEDIATE")
    for i in range(n):
        f = first + i // 25
        if i % 25 == 0:
            c.execute("INSERT INTO foup VALUES(?,?,?)", (f, ledger, f"COM{f:05d}"))
        w = c.execute("INSERT INTO wafer(ledger_id,foup_id,slot,lot_id,fields) VALUES(?,?,?,?,?)", (ledger, f, i % 25 + 1, f"LOT{f}", body)).lastrowid
        c.execute("INSERT INTO change(ledger_id,wafer_id,batch_id,actor,at,diff) VALUES(?,?,?,?,?,?)", (ledger, w, "import-1", "00001", time.time(), body))
    c.execute("COMMIT")
    return (time.perf_counter() - t) * 1000


def place(c, ledger, wafer, foup, slot):
    """WAFER를 자리에 넣거나(처음), 옮기거나, 내보냅니다(foup=None). 지금 자리와 머문 기록이 한 트랜잭션에서 함께 바뀝니다."""
    c.execute("BEGIN IMMEDIATE")
    seq = c.execute("INSERT INTO change(ledger_id,wafer_id,actor,at,diff) VALUES(?,?,'00001',0,?)", (ledger, wafer, json.dumps({"place": [foup, slot]}))).lastrowid
    c.execute("UPDATE stay SET out_seq=?1, last=(SELECT fields FROM wafer WHERE id=?2) WHERE wafer_id=?2 AND out_seq IS NULL", (seq, wafer))
    c.execute("UPDATE wafer SET foup_id=?, slot=?, status=? WHERE id=?", (foup, slot, "in" if foup else "out", wafer))
    if foup:
        c.execute("INSERT INTO stay(ledger_id,wafer_id,foup_id,slot,in_seq) VALUES(?,?,?,?,?)", (ledger, wafer, foup, slot, seq))
    c.execute("COMMIT")


def history(c, ledger, col, text, foup=None):
    """머문 기록 가운데, 거기 있는 동안 col이 한 번이라도 text를 담았던 것. LIKE는 Recipe 이름의 '_'를 아무 글자로 읽으므로 instr로 찾습니다."""
    return c.execute("""
      SELECT s.wafer_id, s.foup_id, s.slot, s.out_seq FROM stay s JOIN wafer w ON w.id=s.wafer_id
      WHERE s.ledger_id=?1 AND (?4 IS NULL OR s.foup_id=?4) AND (
        instr(lower(json_extract(COALESCE(s.last, w.fields), '$.'||?2)), lower(?3)) OR EXISTS(
          SELECT 1 FROM change h WHERE h.wafer_id=s.wafer_id AND h.seq>s.in_seq AND (s.out_seq IS NULL OR h.seq<s.out_seq)
            AND instr(lower(json_extract(h.diff, '$.'||?2||'[0]')), lower(?3))))
      ORDER BY s.in_seq""", (ledger, col, text, foup)).fetchall()


def slot_history(c, ledger, foup, slot):
    """SLOT 하나를 드나든 WAFER. 최근 것부터."""
    return c.execute("SELECT wafer_id, in_seq, out_seq FROM stay WHERE ledger_id=? AND foup_id=? AND slot=? ORDER BY in_seq DESC", (ledger, foup, slot)).fetchall()


def purge(c, today):
    """폐기한 지 1년이 지난 WAFER와 그 변경 기록을 지웁니다. 나간 WAFER와 안에 있는 WAFER는 건드리지 않습니다."""
    c.execute("BEGIN IMMEDIATE")
    old = c.execute("SELECT id, ledger_id FROM wafer WHERE status='scrap' AND date(scrapped_on,'+1 year') <= ?", (today,)).fetchall()
    c.executemany("DELETE FROM change WHERE wafer_id=?", [(w,) for w, _ in old])
    c.executemany("DELETE FROM stay WHERE wafer_id=?", [(w,) for w, _ in old])
    c.executemany("DELETE FROM wafer WHERE id=?", [(w,) for w, _ in old])
    for ledger in {l for _, l in old}:         # 지웠다는 사실은 장부에 한 줄 남깁니다. 무엇이었는지는 남기지 않습니다
        c.execute("INSERT INTO change(ledger_id,actor,at,diff) VALUES(?,'purge',?,?)", (ledger, time.time(), json.dumps({"purged": sum(l == ledger for _, l in old)})))
    c.execute("COMMIT")
    return [w for w, _ in old]


def race_cell(path, gate, out, me):
    c = connect(path); gate.wait(20)
    out.put(set_cell(c, 1, 1, "step", "S120 ETCH", f"WINNER{me}"))


def race_slot(path, gate, out, me):
    c = connect(path); gate.wait(20)
    try:
        c.execute("INSERT INTO wafer(ledger_id,foup_id,slot,lot_id) VALUES(1,1,25,?)", (f"LOT-{me}",)); out.put(True)
    except sqlite3.IntegrityError:
        out.put(False)


def writer(path, gate, out, me):
    c = connect(path); now = "S120 ETCH"; took = []
    wafer = c.execute("SELECT id FROM wafer WHERE ledger_id=7 ORDER BY id LIMIT 1 OFFSET ?", (me,)).fetchone()[0]; gate.wait(20)
    for i in range(WRITES):
        t = time.perf_counter(); assert set_cell(c, 7, wafer, "step", now, f"{me}-{i}")
        took.append((time.perf_counter() - t) * 1000); now = f"{me}-{i}"
    out.put(took)


def run(target, path, n):
    gate, out = mp.Barrier(n), mp.Queue()
    ps = [mp.Process(target=target, args=(path, gate, out, i)) for i in range(n)]
    [p.start() for p in ps]
    return ps, out, gate                      # gate를 놓으면 자식이 열기 전에 사라짐


def timed(fn, n=200):
    took = []
    for _ in range(n):
        t = time.perf_counter(); fn(); took.append((time.perf_counter() - t) * 1000)
    return f"중앙 {statistics.median(took):.3f} ms, 최대 {max(took):.3f} ms"


def main():
    with tempfile.TemporaryDirectory() as d:
        path = os.path.join(d, "foup.sqlite"); c = build(path)

        ps, out, gate = run(race_cell, path, 8); wins = [out.get(timeout=30) for _ in ps]; [p.join() for p in ps]
        assert wins.count(True) == 1, wins
        print("1. 같은 칸 동시 수정 8명: 성공 1, 거절 7")

        ps, out, gate = run(race_slot, path, 8); wins = [out.get(timeout=30) for _ in ps]; [p.join() for p in ps]
        assert wins.count(True) == 1, wins
        print("2. 같은 SLOT 동시 입력 8명: 성공 1, 거절 7")

        start = cursor = c.execute("SELECT MAX(seq) FROM change").fetchone()[0]
        ps, out, gate = run(writer, path, WRITERS); seen = []; view = None
        deadline = time.time() + 40
        while len(seen) < WRITERS * WRITES:
            assert time.time() < deadline, f"변경이 모자람: {len(seen)}"
            rows = poll(c, 7, cursor)
            if rows:
                cursor = rows[-1][0]; seen += [r[0] for r in rows]   # 받은 마지막 번호까지만 나아감
            if view is None and len(seen) > 300:
                view, at = open_ledger(c, 7); assert at < start + WRITERS * WRITES, "쓰기가 이미 끝나 확인이 되지 않음"
        took = sorted(x for _ in ps for x in out.get(timeout=30)); [p.join() for p in ps]
        real = [r[0] for r in c.execute("SELECT seq FROM change WHERE ledger_id=7 AND seq>? ORDER BY seq", (start,))]
        assert seen == real and len(real) == WRITERS * WRITES
        print(f"3. 쓰는 중에 조회: {len(real)}건 가운데 빠진 것 0")
        late = 0
        for _, wafer, diff in c.execute("SELECT seq, wafer_id, diff FROM change WHERE ledger_id=7 AND seq>? ORDER BY seq", (at,)).fetchall():
            view[wafer] = json.loads(diff)["step"][1]; late += 1
        assert late and view == open_ledger(c, 7)[0]
        print(f"4. 쓰는 도중에 연 장부: 그 뒤의 변경 {late}건을 받아 마지막 상태와 같음")
        n = c.execute("SELECT COUNT(*) FROM change").fetchone()[0]
        assert not set_cell(c, 7, 1, "purpose", "선폭 산포 확인", "남의 장부") and n == c.execute("SELECT COUNT(*) FROM change").fetchone()[0]
        print("5. 다른 장부의 WAFER 고치기: 거절, 변경도 남지 않음")
        print(f"   칸 저장({WRITERS}개 프로세스가 쉬지 않고): 중앙 {statistics.median(took):.2f} ms, "
              f"p99 {took[int(len(took) * .99)]:.2f} ms, 최대 {took[-1]:.2f} ms")

        ids = {}
        for name, status, day in [("1년 지남", "scrap", "2025-12-26"), ("하루 모자람", "scrap", "2025-12-27"), ("나감", "out", None), ("안에 있음", "in", None)]:
            ids[name] = c.execute("INSERT INTO wafer(ledger_id,status,lot_id,scrapped_on) VALUES(11,?,?,?)", (status, name, day)).lastrowid
            c.execute("INSERT INTO change(ledger_id,wafer_id,actor,at,diff) VALUES(11,?,'00001',0,'{}')", (ids[name],))
        last = c.execute("INSERT INTO wafer(ledger_id,status,scrapped_on) VALUES(11,'scrap','2025-01-01')").lastrowid   # 번호가 가장 큰 것을 지워 봄
        count = lambda table: c.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        wafers, changes = count("wafer"), count("change")
        assert sorted(purge(c, "2026-12-26")) == sorted([ids["1년 지남"], last])
        assert count("wafer") == wafers - 2 and count("change") == changes      # 기록 하나가 가고 "지웠음" 한 줄이 옴
        assert c.execute("INSERT INTO wafer(ledger_id) VALUES(11)").lastrowid > last and purge(c, "2026-12-26") == []
        print("6. 1년 지난 폐기 기록 지우기: 그 2장만 지워지고, 지운 번호는 다시 쓰이지 않음")

        A, B, L = 900001, 900002, 13         # FOUP 둘을 새로 두고 WAFER 하나를 A → B → 밖으로
        c.executemany("INSERT INTO foup VALUES(?,?,?)", [(A, L, "ENG90001"), (B, L, "COM90002")])
        w = c.execute("INSERT INTO wafer(ledger_id,status,fields) VALUES(?,'out',?)", (L, json.dumps({"step": "S110 DEPO", "recipe": "RCP_CD_01"}))).lastrowid
        place(c, L, w, A, 3); assert set_cell(c, L, w, "step", "S110 DEPO", "S120 ETCH")
        place(c, L, w, B, 7); assert set_cell(c, L, w, "step", "S120 ETCH", "S130 CLEAN")
        where = lambda text, foup=None, col="step": [x[1] for x in history(c, L, col, text, foup)]
        assert where("s110") == [A] and where("S120") == [A, B] and where("S130") == [B] and where("S130", A) == []
        assert where("RCP_CD", col="recipe") == [A, B] and where("RCP.CD", col="recipe") == [] and where("RC_CD", col="recipe") == []
        assert c.execute("SELECT wafer_id, foup_id, slot FROM stay WHERE ledger_id=? AND out_seq IS NULL", (L,)).fetchall() == c.execute("SELECT id, foup_id, slot FROM wafer WHERE id=?", (w,)).fetchall()
        place(c, L, w, None, None); assert [x[3] is None for x in history(c, L, "step", "S1")] == [False, False]
        c.execute("UPDATE wafer SET status='scrap', scrapped_on='2025-01-01' WHERE id=?", (w,)); purge(c, "2026-12-26"); assert where("S1") == []
        print("7. 들어오고 나간 이력: 지나간 값으로 찾히고, 나간 뒤에 생긴 값으로는 찾히지 않음. 기한이 지나면 함께 지워짐")

        w1, w2, w3 = [c.execute("INSERT INTO wafer(ledger_id,status) VALUES(?,'out')", (L,)).lastrowid for _ in range(3)]
        place(c, L, w1, A, 3); place(c, L, w1, A, 7); place(c, L, w2, A, 3)      # w1이 3 → 7로 비켜 주고 w2가 3에 들어옴
        place(c, L, w1, B, 1); place(c, L, w3, A, 7)                              # w1이 다른 FOUP으로 나가고 w3이 7에 들어옴
        s3, s7 = slot_history(c, L, A, 3), slot_history(c, L, A, 7)
        assert [x[0] for x in s3] == [w2, w1] and [x[0] for x in s7] == [w3, w1] and [x[2] is None for x in s3 + s7] == [True, False] * 2
        assert all(old[2] <= new[1] for h in (s3, s7) for new, old in zip(h, h[1:]))
        assert slot_history(c, 17, A, 3) == []                                    # 다른 장부에서는 보이지 않음
        print("8. SLOT별 출납: 자리만 바꾼 것까지 두 SLOT에 차례대로 남고 기간이 겹치지 않음")

        n = 20_000                           # 오래 쓴 큰 장부 하나: 머문 기록 2만, 변경 10만
        c.execute("BEGIN"); base = c.execute("SELECT MAX(id) FROM wafer").fetchone()[0]; seq = c.execute("SELECT MAX(seq) FROM change").fetchone()[0]
        body = json.dumps({"step": "S150 PHOTO", "purpose": "선폭 산포 확인", "recipe": "RCP_DEMO_01", "owner": "김하늘"}, ensure_ascii=False)
        c.executemany("INSERT INTO wafer(id,ledger_id,status,fields) VALUES(?,17,'out',?)", ((base + i, body) for i in range(1, n + 1)))
        c.executemany("INSERT INTO change(seq,ledger_id,wafer_id,actor,at,diff) VALUES(?,17,?,'1',0,?)",
                      ((seq + i * 6 + k, base + i, json.dumps({"step": [f"S1{k}0 STEP", f"S1{k + 1}0 STEP"]})) for i in range(1, n + 1) for k in range(1, 6)))
        c.executemany("INSERT INTO stay VALUES(17,?,?,1,?,?,?)", ((base + i, i % 100 + 1, seq + i * 6, seq + i * 6 + 6, body) for i in range(1, n + 1)))
        c.execute("COMMIT")
        print("   이력 찾기(머문 기록 2만, 변경 10만인 장부 전체, 없는 이름):", timed(lambda: history(c, 17, "step", "없는 이름"), 10))
        print("   이력 찾기(그 장부의 FOUP 하나):", timed(lambda: history(c, 17, "step", "없는 이름", 5), 50))
        print("   SLOT 하나의 이력(그 장부에서):", timed(lambda: slot_history(c, 17, 5, 1), 50))

        top = c.execute("SELECT MAX(seq) FROM change").fetchone()[0]
        print("   새 변경이 없는 조회:", timed(lambda: poll(c, 7, top)))
        print("   장부 열기(WAFER 280장, JSON 풀기 포함):", timed(lambda: open_ledger(c, 7)))
        print(f"   5,000행 붙여 넣기(쓰기 잠금을 쥔 시간): {import_rows(c, 9, 5000):.0f} ms")
        t = time.perf_counter(); b = sqlite3.connect(os.path.join(d, "copy.sqlite")); c.backup(b)
        took = time.perf_counter() - t
        assert b.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
        print(f"   DB 사본: {os.path.getsize(path) / 1e6:.0f} MB, {took:.2f} 초, integrity_check ok (변경 기록 {CHANGES}건 포함)")


if __name__ == "__main__":
    main()
