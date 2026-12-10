"""터미널에서 바로 보는 사용량 화면: python usage_view.py [config_dir]. 현재 셸(cmd)에서 돌고 Ctrl+C 로 끝나 셸로 돌아간다.

host 와 달리 herdr pane 에 아무것도 등록하지 않는다. 읽기 전용.
"""

import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # src 루트: core, extend 패키지를 찾는다

from core import i18n
from extend import providers, render

REFRESH_SECONDS = 300  # 조회 주기 (feedbag 의 가장 긴 주기와 맞춘다)
TICK_SECONDS = 1       # 화면을 다시 그리는 주기 (애니메이션)
FRAME_TICKS = 2


def main(argv):
    config_dir = argv[1] if len(argv) > 1 else (os.environ.get("HERDR_PLUGIN_CONFIG_DIR") or None)
    i18n.set_language(i18n.detect())
    names = providers.enabled_providers(config_dir)
    usages = []
    fetched_at = 0.0
    tick = 0
    sys.stdout.write("\033[?25l")  # 커서 숨김
    try:
        while True:
            now = time.time()
            if now - fetched_at >= REFRESH_SECONDS:
                usages = [providers.fetch(name, config_dir) for name in names]
                fetched_at = now
            lines = render.detail_lines(usages, tick // FRAME_TICKS, None)
            # 같은 자리에 덮어쓴다 (화면을 지우면 스크롤백이 쌓인다)
            sys.stdout.write("\033[H" + "\n".join(line + "\033[K" for line in lines) + "\033[J")
            sys.stdout.flush()
            tick += 1
            time.sleep(TICK_SECONDS)
    except KeyboardInterrupt:
        pass
    finally:
        sys.stdout.write("\033[?25h\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
