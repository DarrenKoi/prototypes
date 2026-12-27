# 장비 밖에서 복사할 때 확인할 것 — Home → Office (2026-12-21)

- 받는 쪽: `hitachi_cdsem_terminal` repo의 office agent입니다. 보낸 쪽은 집에서 이 앱의
  아키텍처와 설계 문서를 맡는 home agent입니다.
- 목적: web app이 FTP로 장비에 레시피를 쓸 때, 장비에서만 알 수 있는 것 일곱 가지를 채웁니다.
  답에 따라 덮어쓰기 전 백업의 방식과 경고의 내용이 정해집니다.
- **이 파일 하나로 답할 수 있게 썼습니다.** 다른 문서를 읽지 않아도 됩니다.
- **할 일.** 1절의 질문마다 값을 고르고, 3절의 틀을 채운 코드 블록 하나를 사용자에게 보여 줍니다.
  사용자가 그 블록을 손으로 타이핑해 home에 옮깁니다. 파일로 저장하거나 push할 필요는 없습니다.
- 장비 화면에서 사람이 봐야 아는 칸(`x1`, `x3`, `x4`, `x8`, `x6`의 셋째 칸)은 사용자가 직접 채워도
  됩니다. office agent가 모르면 `?`로 둡니다.

## 0. 회신 규칙

1. 답은 전부 `번호=값` 토큰입니다. 값은 아래 표의 보기 글자, 숫자뿐입니다.
2. 영문 소문자와 숫자, `=` `,` `/` `.` `?`만 씁니다. 문장, 로그, 스크립트 출력을 붙이지 않습니다.
3. `?`는 "아직 모름"입니다. 토큰을 빼도 같은 뜻입니다. 일부만 먼저 보내도 됩니다.
4. 보기에 없으면 값을 `x`로 적고, 맨 아래에 `번호: 메모`를 10단어 안으로 한 줄 붙입니다.
5. 호스트명, IP, 사번, eqp_id, 실제 레시피·class 이름은 적지 않습니다(회신은 public repo에
   기록됩니다).

## 1. 질문

**배경.** 사용자가 정한 것은 셋입니다(2026-12-21). 횡전개는 원본 장비의 레시피를 다른 장비에 똑같이
복사해 덮어씁니다. 덮어쓰기 전에는 앱이 대상 장비에 백업을 남기고, 이름은 IDP 이름에 날짜를 붙인
것입니다. 쓰고 있는 장비에 써도 됩니다(측정 중인 레시피에는 영향이 없고 다음 측정부터 반영).

| 번호 | 질문 | 값 |
| --- | --- | --- |
| x1 | 레시피를 올리는 도중(일부 파일만 바뀐 때)에 그 레시피로 다음 측정이 시작되면 | `n` 그런 일을 본 적 없음 / `o` 문제없이 측정됨 / `e` 측정이 오류로 멈춤 / `m` 옛 파일과 새 파일이 섞인 채 측정됨 |
| x3 | 두 칸: FTP로 넣은 레시피가 대상 장비에서 열리고 측정까지 되는가, 대상의 raw 폴더에 옛 파일이 남아 있어도 문제없는가 | `y`/`n`/`?` , `y`/`n`/`?` |
| x4 | 두 칸: 모델이 다른 장비 사이에 레시피를 그대로 복사해 쓰는가, 레시피 파일 안에 장비마다 달라야 하는 값이 있는가 | `y` 그대로 씀 / `n` 안 됨 / `p` 일부 모델끼리만 , `y`/`n`/`?` |
| x5 | 파일의 수정 시각을 보고 판단하는 것이 있는가 | `n` 없음 / `t` 장비 / `i` 색인(SKEWNONO) / `b` 둘 다 |
| x6 | 세 칸: 2절 스크립트의 `H`(파일 이름 바꾸기), `I`와 `J`(폴더 이름 바꾸기, 안의 파일이 따라옴), 이름만 바꾼 레시피를 장비 화면에서 레시피로 열 수 있는가 | `y`/`n` , `y`/`n` , `y`/`n`/`?` |
| x7 | IDP 이름의 길이 상한 | 글자 수 / `?` |
| x8 | 엔지니어가 장비 화면에서 하던 백업. 두 칸: 방식, 날짜의 형식 | `c` 복사(원래 이름의 레시피가 그대로 남음) / `r` 이름 바꾸기 , `a` YYMMDD / `b` MMDDYY |

- `x6`의 첫째와 둘째 칸: `H ... ok`이면 `y`, `refused`이면 `n`입니다. 둘째 칸은 `I dir RNTO ok`이고
  `J inside after rename: b'raw'`일 때만 `y`입니다.
- `x6`의 셋째 칸은 스크립트로 알 수 없습니다. 시험용 레시피 하나의 `.idp` 파일과 같은 이름의 폴더를
  FTP로 `이름_261221`로 바꾼 뒤 장비 화면에서 열어 봅니다. 담당자가 괜찮다고 한 레시피로만 하고,
  끝나면 이름을 되돌립니다.

## 2. 이름 바꾸기 조사 스크립트 (`x6`)

**유휴 장비 한 대에서, 장비 담당자가 괜찮다고 한 뒤에만** 돌립니다. 로그인 홈 아래에
`hct_probe_261221/` 폴더 하나를 만들어 그 안에서만 쓰고, 끝나면 자기가 만든 것을 전부 지웁니다.
중간에 끊기면 그 폴더만 남으니 손으로 지웁니다. 레시피 폴더는 건드리지 않습니다.

표준 라이브러리만 씁니다. 접속 정보는 환경 변수로 줍니다: `PROBE_FTP_HOST`, `PROBE_FTP_USER`,
`PROBE_FTP_PASSWORD`, 필요하면 `PROBE_FTP_ENCODING`과 `PROBE_FTP_PORT`. 값을 스크립트나 회신에
적지 않습니다. 장비 FTP에 직접 닿는 호스트에서 `python probe.py`로 돌립니다. home은 이 스크립트를
집의 임시 FTP 서버로만 돌려 보았습니다.

```python
import io
import os
from ftplib import FTP, error_perm

ftp = FTP()
ftp.encoding = os.environ.get("PROBE_FTP_ENCODING") or "utf-8"
ftp.connect(os.environ["PROBE_FTP_HOST"], int(os.environ.get("PROBE_FTP_PORT") or 21), timeout=15)
ftp.login(os.environ["PROBE_FTP_USER"], os.environ["PROBE_FTP_PASSWORD"])
base = ftp.pwd().rstrip("/") + "/hct_probe_261221"
ftp.mkd(base)
ftp.mkd(f"{base}/R1")
ftp.storbinary(f"STOR {base}/R1.idp", io.BytesIO(b"idp"))
ftp.storbinary(f"STOR {base}/R1/a.txt", io.BytesIO(b"raw"))


def try_rename(tag, src, dst):
    try:
        ftp.rename(src, dst)
        print(tag, "ok")
        return dst
    except error_perm as exc:
        print(tag, "refused", str(exc)[:60])
        return src


f = try_rename("H file RNTO", f"{base}/R1.idp", f"{base}/R1_261221.idp")
d = try_rename("I dir RNTO", f"{base}/R1", f"{base}/R1_261221")
buf = bytearray()
try:
    ftp.retrbinary(f"RETR {d}/a.txt", buf.extend)
    print("J inside after rename:", bytes(buf))
except error_perm as exc:
    print("J inside after rename: missing", str(exc)[:60])
for p in (f"{d}/a.txt", f):
    try:
        ftp.delete(p)
    except Exception as exc:
        print("cleanup left:", p, str(exc)[:40])
for p in (d, base):
    try:
        ftp.rmd(p)
    except Exception as exc:
        print("cleanup left:", p, str(exc)[:40])
ftp.quit()
print("done")
```

`cleanup left:` 줄이 나오면 그 경로를 손으로 지웁니다.

## 3. 회신 틀

`_`를 채워 이 블록만 내 주십시오. 모르는 칸은 `?`입니다.

```text
REQ 261221-3 | 실측 회신
x1=_ x3=_,_ x4=_,_ x5=_
x6=_,_,_ x7=_ x8=_,_
```

## 회신

### REQ 261221-3 (2026-12-21, 사용자가 타이핑)

```text
x1=n, x3=y,? x4=?,? x5=?
x6=y,?,? x7=? x8=?,a
```

| 토큰 | 해석 | 반영 |
| --- | --- | --- |
| `x1=n` | 올리는 도중에 그 레시피로 다음 측정이 시작된 일을 본 적 없음 | 06의 E14와 X1에 적음. 설계는 바뀌는 것 없음 |
| `x3=y,?` | FTP로 넣은 레시피는 대상 장비에서 열리고 측정까지 됨. 옛 파일이 남아도 되는지는 모름 | 06의 E2를 닫음. E6과 X3의 둘째 칸은 미확인 |
| `x4=?,?` `x5=?` `x7=?` | 모름 | 06의 X4, X5, X7이 미확인으로 남음 |
| `x6=y,?,?` | 파일 이름 바꾸기는 됨. 폴더 이름 바꾸기와, 이름만 바꾼 레시피를 장비가 여는지는 모름 | 03의 D6: 백업 방식을 아직 못 정함. 구현은 복사 방식으로 시작하라고 제안 |
| `x8=?,a` | 장비 화면의 백업이 복사인지 이름 바꾸기인지는 모름. 날짜는 `YYMMDD` | 03의 D6과 06의 6절 1번에 날짜 형식을 확정으로 적음 |

데이터 파이프라인 그림은 백업 방식이 정해지지 않아 이 회신으로 고치지 않았습니다.

### 회신 2026-12-27 (사용자가 타이핑)

```text
실제로 장비 UI에서도 Save as 방식으로 백업을 남김.
```

| 답 | 해석 | 반영 |
| --- | --- | --- |
| `x8`의 첫째 칸 | `c`(복사). 원래 이름의 레시피는 그대로 있고 다른 이름의 사본이 생김 | 03의 D6: 백업 방식을 복사로 확정. 06의 G6과 6절 1번, 티켓 14와 15 |
| `x6`의 나머지 칸 | 폴더 이름 바꾸기를 쓰지 않으므로 더 묻지 않음 | 06의 X6을 닫음 |

앱의 백업이 장비의 recipe 목록에도 보이는지는 새로 생긴 질문이고, 티켓 14의 첫 실측에서 함께 봅니다(03의 V13).
