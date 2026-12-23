# 01: 앱 골격과 장비 목록

**만들 것:** MI 엔지니어가 앱에 들어오면 신원이 확인되고, 허용 목록에 있으면 Hitachi 장비 목록에서 원본 장비를 고를 수
있습니다. 집과 사무실 localhost에서는 가짜 장비 명부로 같은 화면이 뜹니다. SKEWNONO에서 SPA 서빙, `LASTUSER` 인증, `.env`와
office Redis 로딩, 장비 명부 읽는 법, 시각 언어(`DESIGN.md`, `app.config.ts`, 폰트, `--sk-*` 토큰)를 **복사**해 옵니다. Flask 앱
팩토리는 장비 명부, `connect(장비)`, 저장 위치(SQLite 파일과 폴더)를 주입받습니다. 이후 모든 티켓의 시험이 이 팩토리 위에서
돕니다.

**막는 것:** 없음

- [ ] Flask가 빌드된 Nuxt 4 SPA(`ssr: false`)를 서빙함
- [ ] 상단의 탭 다섯 개(복사, 수정, 다운로드, 히스토리, 채팅). 탭마다 주소가 있어 새로고침해도 같은 탭이 열림(07의 9절)
- [ ] `LASTUSER` 쿠키가 없으면 401, 허용 목록(`.env`)에 없으면 403, SPA는 막힌 이유를 보여 줌
- [ ] `GET /api/me`가 신원과 허용 여부를 돌려줌
- [ ] `GET /api/tools`가 명부에서 Hitachi CD-SEM만(`eqp_id`, `fab_name`, 모델) 돌려줌. 명부의 HITACHI에는 HV-SEM도 있음(09의 2.1절)
- [ ] 원본은 팹을 고르고 장비를 고름. 수십 대이므로 찾기와 스크롤이 있음
- [ ] 운영 명부는 office Redis(읽기 전용), 집과 시험은 고정된 가짜 명부. `.env`는 커밋하지 않고 `.env.example`만 둠
- [ ] uWSGI: `processes=1`, `threads=4`, `enable-threads`, `lazy-apps`. `harakiri`, `max-requests`, `reload-on-rss` 없음.
  `touch-reload`는 수동 재기동에만 씀(`docs/deployment/wsgi.ini`)

**옛 구현의 기록**

- `GET /api/me`는 허용 목록 밖 사용자에게도 200(`allowed: false`)으로 답하고, 다른 `/api/*`는 403입니다. SPA가 막힌 이유를 보이려면
  신원을 알아야 하기 때문입니다.
- 명부는 접속이 확인된 부분집합(`v3_df_sem_avail`)을 읽었습니다. 새로 개통한 장비가 명부 갱신 전까지 안 보이는 한계는
  받아들이고, 전체 명부로 자동 폴백하지 않습니다. 명부에 있어도 닿지 않으면 502로 드러냅니다(2026-10-18 결정). 지금 사무실의 키
  이름은 설정값으로 둡니다(V6).
