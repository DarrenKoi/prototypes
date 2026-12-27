# 02: `FtpClient` 쓰기

**만들 것:** 이 앱의 유일한 쓰기 경로인 `FtpClient`가 허락받은 파일을 교체하고 필요한 폴더를 만들 수 있습니다. `ftp_handler`는
고치지 않고 복사해 씁니다. 고칠 일은 upstream `flask_modules`에서 고칩니다(03의 2절).

**막는 것:** 없음

- [ ] 일반 `put`: 대상이 있으면 `TargetExists`, rename 응답 유실은 `TransferUncertain`
- [ ] `replace()`: 임시 이름으로 올린 뒤 `DELE` 없이 이름만 바꿔 교체함. 거부되면 기존 파일이 그대로 남음(D3)
- [ ] `mkdir`: 한 단계씩 만들고, 이미 있으면 성공으로 봄
- [ ] 로컬 FTP 서버를 상대로 위의 동작과 `TargetExists`, 중첩 폴더를 확인함
- [ ] 복사해 온 사실과 원본의 버전을 vendored 폴더에 짧게 적음
- [ ] **복사해 온 `replace()`가 지금 판인지 확인함.** 아래가 `False`여야 함. `True`이거나 `replace`가 없으면 기존 파일을 먼저 지우는
  옛 판이거나 그 전의 사본이므로 `flask_modules`의 최신본으로 바꿈

```bash
python -c "import inspect; from ftp_handler.core.client import FtpClient as C; print('self.put(' in inspect.getsource(C.replace))"
```

**놓치면 안 되는 것**

- **`put(overwrite=True)`를 쓰지 않습니다.** 기존 파일을 먼저 지우므로 파일이 없는 순간이 생깁니다. 장비가 이름 바꾸기만으로
  교체하는 것을 확인했습니다(V3a, 2026-12-27).
