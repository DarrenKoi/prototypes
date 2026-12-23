# 02: `FtpClient` 쓰기

**만들 것:** 이 앱의 유일한 쓰기 경로인 `FtpClient`가 허락받은 파일을 교체하고 필요한 폴더를 만들 수 있습니다. `ftp_handler`는
고치지 않고 복사해 씁니다. 고칠 일은 upstream `flask_modules`에서 고칩니다(03의 2절).

**막는 것:** 없음

- [ ] 일반 `put`: 대상이 있으면 `TargetExists`, rename 응답 유실은 `TransferUncertain`
- [ ] `put(overwrite=True)`: 임시 이름으로 올림 → 기존 파일 `DELE` → `RNTO`. 대상이 없으면 그냥 `RNTO`
- [ ] `replace()`: `DELE` 없이 `RNTO`로 바꿈. 장비가 `RNTO`로 기존 파일을 덮으면(V3a) 덮어쓰기는 이쪽을 씀(D3)
- [ ] `mkdir`: 한 단계씩 만들고, 이미 있으면 성공으로 봄
- [ ] 로컬 FTP 서버를 상대로 위의 동작과 `TargetExists`, 중첩 폴더를 확인함
- [ ] 복사해 온 사실과 원본의 버전을 vendored 폴더에 짧게 적음

**놓치면 안 되는 것**

- **예외에 붙는 `temp_path`는 뜻이 둘입니다.** `DELE` 뒤 `RNTO`가 거부된 것일 수도, 올리다 끊긴 반쪽일 수도 있습니다. upstream이 둘을
  구분해 주기 전에는 "새 사본"이라고 부르지 않습니다. 판정은 15에서 합니다(D2).
