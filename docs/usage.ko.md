# 사용법

## 1. 설치

### GitHub에서 설치

```sh
herdr plugin install vrwolf1004/herdr-ai-feedbag
```

### 로컬 폴더 연결 (개발용)

```sh
git clone https://github.com/vrwolf1004/herdr-ai-feedbag.git
herdr plugin link ./herdr-ai-feedbag
herdr plugin link ./herdr-dock-grid
```

도크 배치 코드는 링크된 `herdr-dock-grid`에서 가져오므로 함께 링크해야 합니다. 링크되어 있지 않으면 링크하라는 안내와 함께 종료합니다.

### 플러그인 관리

```sh
herdr plugin list
herdr plugin update herdr-ai-feedbag
herdr plugin uninstall herdr-ai-feedbag
```

## 2. 사이드바 줄 추가

herdr는 사이드바 레이아웃에 들어 있는 토큰만 그립니다. herdr `config.toml`의 `[ui.sidebar.agents]`에 아래 줄을 넣고 `herdr server reload-config`를 실행하세요.

```toml
[ui.sidebar.agents]
rows = [
  ["state_icon", "machine", { token = "workspace", rules = [{ equals = "herdr-dock", hide = true }] }, "tab"],
  ["agent"],
  [{ token = "$fb_claude", fg = "#d97757", rules = [{ starts_with = "!", fg = "#ff5f5f", bold = true }] }],
  [{ token = "$fb_copilot", fg = "#a371f7", rules = [{ starts_with = "!", fg = "#ff5f5f", bold = true }] }],
  [{ token = "$fb_codex", fg = "#10a37f", rules = [{ starts_with = "!", fg = "#ff5f5f", bold = true }] }],
  [{ token = "$fb_gemini", fg = "#4285f4", rules = [{ starts_with = "!", fg = "#ff5f5f", bold = true }] }],
]
```

- 쓰는 서비스의 줄만 남겨도 되고 네 줄을 모두 넣어도 됩니다. 꺼진 서비스의 줄은 비어 있어 보이지 않습니다([5장](#5-서비스-선택)). 빠진 줄은 `rows` 액션으로 확인할 수 있습니다.
- `$fb_*` 토큰은 feedbag 블록에만 보고되므로 다른 agent에서는 이 줄이 사라집니다.
- `workspace` rule은 블록 첫 줄에 dock workspace 이름(`herdr-dock`)이 나오지 않게 숨깁니다.
- `!` rule은 경고 기준을 넘은 줄을 빨간색으로 바꿉니다. 색은 원하는 대로 바꿔도 됩니다.
- `ui.agent_panel_sort`는 기본값 `"spaces"`로 두세요. `"priority"`에서는 맨 아래에 고정되지 않습니다.

## 3. 액션

herdr 서버가 시작될 때와 workspace가 만들어질 때 자동으로 시작됩니다. 직접 제어하려면:

| 액션 | 설명 |
| --- | --- |
| `start` | 블록이 없으면 만들고 host를 시작 |
| `refresh` | 지금 바로 다시 조회 |
| `stop` | host를 멈추고 feedbag pane을 닫음 (dock에 다른 블록이 없으면 workspace도 닫음) |
| `services` | 서비스 선택 화면 열기 ([5장](#5-서비스-선택)) |
| `rows` | herdr `config.toml`에 빠진 `$fb_*` 사이드바 줄을 출력 (`herdr plugin log list --plugin herdr-ai-feedbag`로 확인). 파일은 고치지 않음 |

Windows에서는 액션 id 뒤에 `-windows`가 붙습니다.
`start`는 heartbeat가 최근인지뿐 아니라 저장된 pane이 herdr에 실제로 있는지도 확인합니다. pane을 닫아 heartbeat가 아직 남아 있어도 블록을 다시 만듭니다.

```sh
herdr plugin action invoke start-windows --plugin herdr-ai-feedbag   # windows
herdr plugin action invoke start --plugin herdr-ai-feedbag           # linux / macos
```

feedbag pane을 Ctrl+Q로 닫았으면 herdr 명령 팔레트에서 "feedbag: show usage block"을 실행하거나, 위 명령을 실행하거나, workspace를 하나 만들면 다시 뜹니다. 셸에 `start`만 치면 PowerShell의 `Start-Process`가 실행되니 주의하세요.

## 4. 표시 내용

| 줄 | 막대 | 막대 뒤 |
| --- | --- | --- |
| `cld` | Claude 5시간 세션 한도 | `wk` = 7일 한도 |
| `cop` | Copilot 월간 premium request | `rst` = 리셋 날짜 |
| `cdx` | Codex 5시간 한도 (ChatGPT 로그인) | `wk` = 주간 한도 |
| `gem` | Gemini CLI 일일 Pro 모델 한도 | `fl` = Flash 모델 |

- 막대는 **사용한** 비율입니다. 채워진 부분을 따라 반짝임이 2초에 한 칸씩 흘러갑니다.
- 어느 창이든 80% 이상이면 앞의 `●`가 깜빡이는 `!`로 바뀝니다. 앞 표시는 항상 한 칸이라 줄이 밀리지 않습니다.
- 이모지 없이 클래식 박스 문자(`█▓▒░►`)만 씁니다.
- `feedbag` pane에는 Copilot chat, inline을 포함한 모든 창과 리셋 시각이 보입니다.

조회 주기: Claude·Codex 5분, Copilot·Gemini 10분. 아직 숫자가 없을 때 일시적인 실패(네트워크, HTTP, 예상하지 못한 오류)는 30초 뒤 다시 시도합니다. 로그인이 없거나 만료된 경우(`not logged in`, `login expired`)는 30초마다 다시 보지 않고 일반 주기에 맞춰 봅니다. 로그인한 뒤 `refresh` 액션을 실행하면 바로 확인합니다. rate limit에 걸리면 주기의 3배로 늦춥니다.

## 5. 서비스 선택

기본으로 Claude, Copilot은 항상 보이고, Codex와 Gemini는 로그인 파일(`~/.codex/auth.json`, `~/.gemini/oauth_creds.json`)이 있을 때만 보입니다.

### 선택 화면

herdr 명령 팔레트에서 **feedbag: choose services**를 실행합니다(또는 `herdr plugin action invoke services-windows --plugin herdr-ai-feedbag`, Linux/macOS는 `services`). overlay 화면이 뜹니다.

```text
 feedbag  서비스 선택

 [x] Claude Code      로그인됨
 [x] GitHub Copilot   로그인됨
 [ ] OpenAI Codex     로그인 필요
 [ ] Gemini CLI       로그인 필요

 ↑↓ 이동 · Space 켜기/끄기 · Enter 저장 · Ctrl+Q 종료 (y 확인)
```

- Enter를 누르면 `config.json`에 저장되고 1초 안에 블록에 반영됩니다. 다시 시작할 필요가 없습니다. 서비스는 하나 이상 켜 두어야 합니다. 서비스를 끄면 토큰 TTL을 기다리지 않고 해당 `$fb_<이름>` 사이드바 토큰을 바로 지웁니다.
- 고른 서비스의 `$fb_<이름>` 줄이 herdr `config.toml`에 없으면 넣을 줄을 보여 줍니다. `config.toml`은 다른 설정이 섞인 파일이라 직접 고치지 않습니다. [2장](#2-사이드바-줄-추가)의 네 줄을 한 번 모두 넣어 두면 꺼진 서비스 줄은 비어서 보이지 않으니 편합니다.

### 직접 설정

선택 화면은 플러그인 config 폴더의 `config.json`에 `providers`를 씁니다. 다른 값은 그대로 둡니다.

```json
{ "providers": ["claude", "codex", "gemini"], "copilot_account": "octocat" }
```

- `providers`: `claude`, `copilot`, `codex`, `gemini` 중에서 사이드바 순서대로 적습니다. 모르는 이름은 무시합니다. 바꾸면 1초 안에 반영됩니다.
- `copilot_account`: Copilot CLI에 GitHub 계정이 여러 개 로그인돼 있을 때 이 계정만 씁니다(Windows, macOS. Linux는 지원이 확실하지 않음). 없으면 처음 응답한 계정을 씁니다.

## 6. 로그인 정보

읽기만 하고 로그인 파일을 고쳐 쓰지 않습니다. 로그인이 만료됐으면 해당 CLI를 한 번 쓰면 다음 조회부터 새 토큰을 씁니다.

| 서비스 | 위치 (먼저 찾은 것 사용) |
| --- | --- |
| Claude Code | `~/.claude/.credentials.json` (`CLAUDE_CONFIG_DIR` 지원) |
| GitHub Copilot | `FEEDBAG_COPILOT_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN` → 플러그인 config 폴더의 `copilot-token` 파일 → Copilot CLI 로그인 (Windows 자격 증명 관리자, macOS 키체인, Linux `secret-tool`) |
| OpenAI Codex | `$CODEX_HOME/auth.json` 또는 `~/.codex/auth.json`. ChatGPT 로그인만 해당하고 API 키 로그인은 한도 정보가 없습니다 |
| Gemini CLI | `~/.gemini/oauth_creds.json` (Google 로그인). access token은 1시간쯤 유효합니다. 만료되면 refresh token으로 새 토큰을 받아 **메모리에만** 둡니다. 파일은 건드리지 않고 Google은 refresh token을 바꾸지 않으므로 Gemini CLI 로그인은 그대로입니다. 이때 Gemini CLI의 OAuth client가 필요해 설치된 `@google/gemini-cli` 패키지에서 읽습니다(또는 `FEEDBAG_GEMINI_CLIENT_ID` / `FEEDBAG_GEMINI_CLIENT_SECRET`). 찾지 못하면 `gemini`를 다시 실행할 때까지 `로그인 만료`로 보입니다 |

Codex, Gemini 숫자는 공개 문서가 없는 내부 엔드포인트(`chatgpt.com/backend-api/wham/usage`, `cloudcode-pa.googleapis.com/v1internal:retrieveUserQuota`)에서 가져오므로 서비스 쪽이 바뀌면 깨질 수 있습니다.

플러그인 config 폴더는 `herdr plugin config-dir herdr-ai-feedbag`로 확인합니다.

## 7. 표시 언어

대시보드와 오류 문구는 `en`, `ko`, `ru`, `fr`, `es`, `de`, `ja`를 지원합니다. 언어는 다음 순서로 정합니다.

1. 환경 변수 `HERDR_FEEDBAG_LANG`
2. 플러그인 config 폴더의 `config.json`에 있는 `"lang"` (예: `{"lang": "ko"}`)
3. OS 언어 (Windows는 표시 언어, Linux/macOS는 `LC_ALL`, `LC_MESSAGES`, `LANG` 순)
4. 지원하지 않거나 알 수 없으면 영어(`en`)

사이드바의 짧은 표시(`cld`, `cop`, `wk`, `rst`)는 줄 폭이 바뀌지 않도록 모든 언어에서 그대로 둡니다. 번역이 없는 문구는 영어로 나옵니다.

### 대시보드 키

feedbag pane은 Windows에서 키를 바로 읽습니다. Enter는 필요 없습니다.

| 키 | 기능 |
| --- | --- |
| `Ctrl+H` | 도움말 팝업을 엽니다. Backspace도 같은 키 코드라 함께 열립니다 |
| `Esc` | 도움말 팝업을 닫습니다 |
| `t` | 다음 테마: 형광 녹색 → 호박색 → 터미널 기본색. 상태 폴더(`theme`)에 저장됩니다 |
| `l` | 다음 언어: 시스템 → `en` → `ko` → `ru` → `fr` → `es` → `de` → `ja` → 시스템. 상태 폴더(`lang`)에 저장됩니다 |
| `Ctrl+Q` | `y` 확인 후 대시보드를 멈춥니다 |

`l`로 고른 언어는 대시보드에서 위 순서보다 우선합니다. `시스템`을 고르면 저장값을 지웁니다. 테마는 기본 글자색만 바꾸고, 사용량 막대의 녹색·노란색·빨간색 단계는 그대로입니다.

대시보드 하단 줄은 왼쪽에 마지막 갱신 시각, 오른쪽에 `Ctrl+H 도움말`을 보여 줍니다.

## 8. herdr-sidebar와 함께 쓸 때

[herdr-sidebar](https://github.com/alexarthurs/herdr-sidebar)는 포커스된 모든 탭에 탐색기를 띄우므로 `herdr-dock` workspace에도 뜹니다. feedbag이 이를 발견하면 1초 뒤 그 사이드바의 숨기기 키(`b`)를 보냅니다. herdr-sidebar가 그 탭을 기억하고 다시 열지 않습니다.

## 문서

- [Usage (English)](usage.md)
- [문제 해결](troubleshooting.md): 증상별 확인 방법
- [구조 및 동작 방식](architecture.md): 블록이 동작하는 방식
- [개발](development.md): 코드 구조, 테스트, 서비스 추가
- [할 일](todo.md): 개선 목록

## 운영체제별 차이

- **실행 명령**: Windows 는 `python`, Linux·macOS 는 `python3` 를 쓴다. `herdr-plugin.toml` 에 OS마다 명령이 따로 있다.
- **대시보드 키**: Windows 에서만 읽는다. 키 읽기 쓰레드는 `os.name == "nt"` 일 때만 시작한다 (`src/extend/feedbag.py` 의 `read_keys`). Linux·macOS 에서는 `Ctrl+H`, `Ctrl+Q`, `t`, `l` 이 동작하지 않는다 (코드 확인, 그 OS 에서는 미구현).
- **서비스 선택 키**: Linux·macOS 에서도 키를 읽는다 (`src/extend/services.py` 의 `read_key`, raw 터미널). 실제 Linux·macOS 터미널에서는 확인하지 않았다 (미검증).
- **macOS Command 키**: 쓰지 않는다. 코드에 `cmd-` 키 바인딩이 없다. macOS 에서 창의 Ctrl+Q 가 모드까지 전달되는지는 미검증.
- **스크립트**: `scripts/open-plugin.bat` 은 Windows 에서만 실행된다.
