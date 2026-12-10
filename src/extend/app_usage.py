"""herdr-app 용 사용량 출력: python app_usage.py [config_dir]. herdr 없이 JSON 을 낸다. 읽기 전용."""

import dataclasses
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # src 루트: core, extend 패키지를 찾는다

from extend import providers


def main(argv):
    config_dir = argv[1] if len(argv) > 1 else (os.environ.get("HERDR_PLUGIN_CONFIG_DIR") or None)
    out = []
    for name in providers.enabled_providers(config_dir):
        usage = providers.fetch(name, config_dir)
        out.append({
            "provider": name,
            "error": usage.error,
            "detail": usage.detail,
            "rate_limited": usage.rate_limited,
            "windows": [dataclasses.asdict(w) for w in usage.windows],
        })
    print(json.dumps(out, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
