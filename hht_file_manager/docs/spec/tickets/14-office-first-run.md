# 14: 사무실 첫 실측

**만들 것:** 사무실 클라우드 web app 슬롯에서 실제 명부와 장비 FTP로 앱을 띄우고 손 점검표를 돌립니다. Phase 1이 끝났다고 보는
기준입니다.

**막는 것:** [순서표](00-index.md)의 1~16번, 점검표의 관문 G1~G4와 G6(`docs/architecture/06-external-copy-checklist.md` 1절). 이 티켓이
G5입니다

쓰기 전에

- [ ] V3b와 V3c의 답을 03의 가정과 견주고, 다르면 `REQ`로 알림
- [ ] 슬롯의 `wsgi.ini` 사본에 `harakiri`, `max-requests`, `reload-on-rss`가 없음
- [ ] `BRC_VAR_DIR`가 번들 밖의 로컬 디스크이고 재배포 뒤에도 남음(V10)

측정 중이 아닌 장비 두 대 사이에서

- [ ] 대상에 없는 recipe 하나를 보냄. 전부 검증되고 **장비의 recipe 목록에 나타나는지**(V13), 열리고 측정되는지 봄
- [ ] 있는 recipe를 덮어씀. 날짜 이름의 백업이 대상 장비에 남고, 백업의 내용이 덮기 전과 같음. 임시 이름(`.part`)의 파일이 남지 않음
- [ ] **그 백업이 장비의 recipe 목록에 보이고 열리는지 봄**(V13). 안 보이면 장비 화면에서 복원할 수 없으므로 `REQ`로 알림
- [ ] idp만 보냄. 결과가 "idp 검증됨"으로 나옴
- [ ] class 폴더 생성, 전송 중 재기동을 각각 한 번
- [ ] `memory-report = true`로 전송 중 RSS를 봄(V4d)

결과는 `REQ`(실측 회신)로 알려 주면 home이 03의 11절과 `docs/datatables/hitachi/`에 적습니다.
