# 개선 문서

- 작성 기준: 2026-10-22, 커밋 `327a8ca` (`git log -1 --format=%h`). 상태 갱신: 2026-12-11 (코드 직접 확인)
- 공용 도크 모듈: 복사본을 없앴다. `feedbag.py` 의 `_grid_src()`가 링크된 herdr-dock-grid 의 `src/` 를 찾아 `dock_layout`, `herdr_api` 를 가져온다.
- 할 일 목록: [todo.md](todo.md). 이미 적힌 항목은 옮기지 않고 거기서 관리한다.
- 표기: "확인됨" = 현재 코드에서 직접 본 내용. "확인 필요" = 코드로 추정만 했고 실행해 보지 않음.

## 개선 항목

- **[중간] 공용 herdr CLI 호출에 시간 제한이 없음** (확인 필요)
  - 근거: herdr-dock-grid `src/herdr_api.py:42`(`cli()`), `:140`(`installed_plugin_path()`)
  - herdr 가 응답하지 않으면 host 루프가 멈출 수 있다. 고칠 때는 herdr-dock-grid 원본만 바꾼다.

- **[완료] `foreign_tokens()` 는 쓰이지 않던 함수** (확인됨, 2026-12-11)
  - 코드에 `foreign_tokens` 가 없다. 자리 재사용은 공용 `herdr-dock-grid` 의 `ensure_dock_pane` 이 맡는다. [todo.md](todo.md) 의 "dock pane 재사용" 설명을 고쳤다.

- **[완료] 저장소에 CI가 없었음** (2026-12-11)
  - `.github/workflows/test.yml` 을 herdr-stockpulse 것을 참고해 추가했다. 실행 명령은 `python -m unittest discover -s tests -v` 로 맞췄다.
  - 확인 필요: GitHub Actions 에서 실제로 도는지는 push 후에 확인한다. Python 3.8 에서 통과하는지도 아직 확인하지 못했다(로컬은 3.12 만 있음).

## 관련 기존 항목 (todo.md)

- 2x2 배치 공용화, `ensure_intro` 중복: [todo.md](todo.md) 의 "공용 dock" 절
- 끈 뒤 소개 칸 생성 확인: [todo.md](todo.md) 의 "실행 확인에서 찾은 개선점" 절
- Linux Copilot 계정 선택, Gemini 탐색 확인: [todo.md](todo.md) 의 "확인 필요" 절

## 개선 제안 (2026-10-23)

### 1. 예상하지 못한 오류가 번역 키 이름으로 화면에 나옴 (대부분 완료)

- **현상(예전)**: 제공자 조회 중 처리하지 않은 예외의 클래스 이름이 `Usage.error` 에 들어가고, 화면은 `error.<이름>` 키를 찾았다. 없는 키라서 `error.KeyError` 같은 문자열이 그대로 나왔다.
- **완료 확인 (2026-12-11)**:
  - `render.error_text()` 가 번역 키가 없으면 `error.unexpected` 를 쓴다 (`src/extend/render.py:67-72`).
  - 모든 언어 파일(`src/locales/*.json`)에 `error.unexpected` 가 있다.
  - `tests/test_error_text.py` 가 `KeyError` 입력 시 일반 문구가 나오는지 검증한다.
- **남은 일**: 원래 예외 이름은 `Usage.error` 에는 들어가지만 `error_text()` 에서 버려져 화면과 로그 어디에도 남지 않는다. 디버깅을 위해 로그나 `detail` 에 원래 이름을 남기는 것은 아직 안 했다.

### 2. 사용량 조회 실패 뒤 재시도 간격이 실패 종류와 무관하게 같음 (완료)

- **현상(예전)**: 숫자가 없는 실패는 `RETRY_SECONDS`(30초) 뒤에 다시 시도해서, 로그인 만료 같은 실패도 30초마다 같은 조회를 보냈다.
- **완료 확인 (2026-12-11)**: `feedbag.py` 의 `fetch_due()` 가 `LOGIN_REQUIRED_ERRORS`(`not_logged_in`, `login_expired`)면 평소 주기(`FETCH_SECONDS`)로, 일시적인 실패만 `RETRY_SECONDS` 로 다시 본다. 재시도 간격은 `tests/test_host.py` 에서 검증한다.
- **확인 필요**: 로그인 파일이 없는 상태에서 실제 조회 호출 횟수를 세어 보지는 않았다.

### 3. 조회 스레드 분리 (완료, 위 "안정성" 절과 같은 항목)

- `feedbag.py` 의 `fetch_forever()` 가 별도 스레드에서 조회하고, 루프는 결과만 읽는다.
