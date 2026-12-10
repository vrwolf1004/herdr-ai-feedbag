"""사용량 데이터 모양과 서비스별 응답 해석 (화면·OS·네트워크와 무관한 순수 함수).

fetch 는 extend/providers.py 가 맡는다. 여기서는 받은 JSON 을 Usage 로 바꾸기만 한다.
"""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import List, Optional
import time


@dataclass
class Window:
    """사용량 창 하나. used_pct 는 사용한 비율(0~100), None 이면 무제한/정보 없음."""

    key: str
    label: str
    used_pct: Optional[float]
    resets_at: Optional[str] = None


@dataclass
class Usage:
    provider: str
    windows: List[Window] = field(default_factory=list)
    error: Optional[str] = None  # not_logged_in, login_expired, rate_limited, network, http, no_quota_data
    detail: str = ""
    rate_limited: bool = False


def parse_claude(data):
    windows = []
    for key, label in (("five_hour", "5h"), ("seven_day", "wk")):
        block = data.get(key) or {}
        used = block.get("utilization")
        windows.append(Window(key, label, None if used is None else float(used), block.get("resets_at")))
    return Usage("claude", windows)


def parse_copilot(data):
    snapshots = data.get("quota_snapshots") or {}
    reset = data.get("quota_reset_date_utc") or data.get("quota_reset_date")
    windows = []
    for key, label in (("premium_interactions", "premium"), ("chat", "chat"), ("completions", "inline")):
        snapshot = snapshots.get(key)
        if not snapshot:
            continue
        if snapshot.get("unlimited"):
            used = None
        else:
            remaining = snapshot.get("percent_remaining")
            used = None if remaining is None else max(0.0, 100.0 - float(remaining))
        windows.append(Window(key, label, used, reset))
    if not windows:
        return Usage("copilot", error="no_quota_data")
    return Usage("copilot", windows)


def _epoch_iso(seconds):
    return datetime.fromtimestamp(float(seconds), timezone.utc).isoformat()


def parse_codex(data, now=None):
    limits = data.get("rate_limit") or {}
    windows = []
    for key, source, label in (("five_hour", "primary_window", "5h"), ("seven_day", "secondary_window", "wk")):
        block = limits.get(source)
        if not block:
            continue
        used = block.get("used_percent")
        if block.get("reset_at") is not None:
            resets = _epoch_iso(block["reset_at"])
        elif block.get("reset_after_seconds") is not None:
            resets = _epoch_iso((time.time() if now is None else now) +float(block["reset_after_seconds"]))
        else:
            resets = None
        windows.append(Window(key, label, None if used is None else float(used), resets))
    if not windows:
        return Usage("codex", error="no_quota_data")
    return Usage("codex", windows)


def parse_gemini(data):
    """모델별 bucket 중 Pro, Flash 계열에서 가장 많이 쓴(남은 비율이 가장 낮은) 것을 고른다."""
    lowest = {}
    for bucket in data.get("buckets") or []:
        model = str(bucket.get("modelId", "")).lower()
        family = "pro" if "pro" in model else "flash" if "flash" in model else None
        remaining = bucket.get("remainingFraction")
        if family is None or remaining is None:
            continue
        if family not in lowest or float(remaining) < lowest[family][0]:
            lowest[family] = (float(remaining), bucket.get("resetTime"))
    windows = [
        Window(family, label, max(0.0, 100.0 - lowest[family][0] * 100), lowest[family][1])
        for family, label in (("pro", "pro"), ("flash", "fl"))
        if family in lowest
    ]
    if not windows:
        return Usage("gemini", error="no_quota_data")
    return Usage("gemini", windows)
