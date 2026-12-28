"""
AI Pulse 07:00 — 三大未来工业场景垂直定制版（每日 07:00 权威多源抓取与控时分析脚本）
彻底打破泛大模型/泛Agent分类，100% 聚焦三大硬核工业战区：
- sim2real-safety:   战区 A · Sim-to-Real 与混合关键级功能安全（Isaac Lab/MuJoCo、CBF、RTOS/Hypervisor、ISO 10218/IEC 61508）
- aidc-power:        战区 B · AI 算力中心电力与微网架构（800V HVDC、固态变压器SST、构网型储能BESS、算电协同、GPU脉冲负荷）
- embodied-robotics: 战区 C · 具身智能机器人与工业现场（双臂移动操作、视触觉灵巧手、ROS 2/EtherCAT、1kHz力控、16个月ROI落地）

6大垂直权威信息渠道：
1. arXiv (cs.RO / eess.SY)              — 机器人仿真迁移、控制障碍函数、微网电力控制与安全系统
2. AI算力电力与微网权威                  — Utility Dive / Microgrid Knowledge / Power Mag / NVIDIA Energy & Robotics
3. 工业功能安全与标准前沿                — Zephyr RTOS / Open Robotics / IEC 61508 & ISO 10218 工程安全动态
4. IEEE Spectrum / The Robot Report     — 全球机器人量产、投资与工业现场权威报道
5. GitHub 工业开源榜                    — isaac-lab / sim2real / pypsa / microgrid / zephyr / ros2 / openAMRobot
6. 国内权威产经/能源电网                 — 算电协同、800V HVDC、具身智能量产与工信智库动态
"""

import calendar
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import feedparser
import requests
from openai import OpenAI

TIMEOUT = 20
MAX_AGE_DAYS = 14
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/130.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, application/xml, text/html, */*",
}


def parse_entry_datetime(entry: Any) -> Optional[datetime]:
    for attr in ("published_parsed", "updated_parsed", "created_parsed"):
        tp = getattr(entry, attr, None) or (entry.get(attr) if isinstance(entry, dict) else None)
        if tp:
            try:
                return datetime.fromtimestamp(calendar.timegm(tp), tz=timezone.utc)
            except Exception:
                continue
    return None


def fetch_rss(
    url: str,
    source_name: str,
    limit: int = 5,
    max_age_days: int = MAX_AGE_DAYS,
) -> List[Dict[str, str]]:
    items: List[Dict[str, Any]] = []
    cutoff = datetime.now(timezone.utc) - timedelta(days=max_age_days)
    try:
        resp = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
        resp.raise_for_status()
        feed = feedparser.parse(resp.content)
        for entry in feed.entries:
            dt = parse_entry_datetime(entry)
            if dt is not None and dt < cutoff:
                continue
            summary_raw = entry.get("summary", "") or entry.get("description", "")
            summary_clean = re.sub(r"<[^>]+>", " ", summary_raw)
            summary_clean = re.sub(r"\s+", " ", summary_clean).strip()[:500]
            published_str = (
                dt.strftime("%Y-%m-%d")
                if dt is not None
                else datetime.now(timezone.utc).strftime("%Y-%m-%d")
            )
            items.append({
                "_ts": dt.timestamp() if dt is not None else 0.0,
                "source": source_name,
                "title": entry.get("title", "").strip(),
                "summary": summary_clean,
                "url": entry.get("link", "").strip(),
                "publishedAt": published_str,
            })
        items.sort(key=lambda x: x["_ts"], reverse=True)
        for it in items:
            it.pop("_ts", None)
    except Exception as exc:
        print(f"[WARN] RSS fetch failed for {source_name} ({url}): {exc}", file=sys.stderr)
    return items[:limit]


def fetch_aidc_power_microgrid(limit: int = 7) -> List[Dict[str, str]]:
    """AI 算力中心电力、800V HVDC、固态变压器与微网构网储能权威源。"""
    feeds = [
        ("https://www.utilitydive.com/feeds/news/", 4),
        ("https://www.powermag.com/feed/", 4),
        ("https://www.datacenterfrontier.com/rss", 3),
        ("https://developer.nvidia.com/blog/feed/", 3),
    ]
    pool: List[Dict[str, str]] = []
    seen = set()
    for url, per_limit in feeds:
        for item in fetch_rss(url, "AI算力电力与微网权威", limit=per_limit):
            if item["url"] and item["url"] not in seen:
                seen.add(item["url"])
                pool.append(item)
    pool.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return pool[:limit]


def fetch_safety_rtos_sources(limit: int = 5) -> List[Dict[str, str]]:
    """混合关键级功能安全、实时操作系统（Zephyr RTOS）与 ROS 2 工程安全动态。"""
    feeds = [
        ("https://www.zephyrproject.org/feed/", 3),
        ("https://discourse.openrobotics.org/latest.rss", 4),
        ("https://www.controleng.com/feed/", 3),
    ]
    pool: List[Dict[str, str]] = []
    seen = set()
    for url, per_limit in feeds:
        for item in fetch_rss(url, "工业功能安全与标准前沿", limit=per_limit):
            if item["url"] and item["url"] not in seen:
                seen.add(item["url"])
                pool.append(item)
    pool.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return pool[:limit]


def fetch_robotics_authoritative(limit: int = 6) -> List[Dict[str, str]]:
    """具身智能与工业机器人全球顶媒：The Robot Report + IEEE RAS。"""
    feeds = [
        ("https://www.therobotreport.com/feed/", 4),
        ("https://www.ieee-ras.org/news_cat/ieee-spectrum/feed/", 4),
    ]
    pool: List[Dict[str, str]] = []
    seen = set()
    for url, per_limit in feeds:
        for item in fetch_rss(url, "IEEE Spectrum / The Robot Report", limit=per_limit):
            if item["url"] and item["url"] not in seen:
                seen.add(item["url"])
                pool.append(item)
    pool.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return pool[:limit]


def fetch_github_industrial_pillars(limit: int = 8) -> List[Dict[str, str]]:
    """GitHub 工业开源榜：三路并行抓取 Sim2Real/安全RTOS、微网电力仿真、具身ROS2开源项目。"""
    items: List[Dict[str, str]] = []
    seen = set()
    since = (datetime.now(timezone.utc) - timedelta(days=12)).strftime("%Y-%m-%d")
    queries = [
        (f"(sim2real OR isaac-lab OR mujoco OR zephyr OR control-barrier) pushed:>={since}", 3),
        (f"(microgrid OR pypsa OR pandapower OR hvdc OR power-electronics) pushed:>={since}", 3),
        (f"(ros2 OR embodied-ai OR lerobot OR openamrobot OR moveit2) pushed:>={since}", 3),
    ]
    for q, per_page in queries:
        try:
            resp = requests.get(
                "https://api.github.com/search/repositories",
                params={"q": q, "sort": "stars", "order": "desc", "per_page": per_page},
                headers={**HEADERS, "Accept": "application/vnd.github+json"},
                timeout=TIMEOUT,
            )
            resp.raise_for_status()
            for repo in resp.json().get("items", [])[:per_page]:
                url = repo.get("html_url", "")
                if not url or url in seen:
                    continue
                seen.add(url)
                items.append({
                    "source": "GitHub 工业开源榜",
                    "title": f"{repo.get('full_name')} (★{repo.get('stargazers_count', 0)})",
                    "summary": (repo.get("description") or "Open-source industrial AI / robotics / power system project")[:400],
                    "url": url,
                    "publishedAt": str(repo.get("pushed_at", ""))[:10],
                })
        except Exception as exc:
            print(f"[WARN] GitHub API failed ({q}): {exc}", file=sys.stderr)
    return items[:limit]


def fetch_arxiv_pillars(limit: int = 10) -> List[Dict[str, str]]:
    """arXiv 精准检索 cs.RO（Sim2Real/具身/CBF）与 eess.SY（功能安全/微网控制/电力系统）。"""
    url = (
        "https://export.arxiv.org/api/query?"
        "search_query=(cat:cs.RO+OR+cat:eess.SY)"
        f"&sortBy=submittedDate&sortOrder=descending&max_results={limit}"
    )
    return fetch_rss(url, "arXiv (cs.RO / eess.SY)", limit=limit, max_age_days=14)


def fetch_cn_industrial_energy(limit: int = 6) -> List[Dict[str, str]]:
    """国内权威产经/能源电网源（筛选算电协同、800V HVDC、具身智能量产）。"""
    pool: List[Dict[str, str]] = []
    pool.extend(fetch_rss("https://www.qbitai.com/feed", "国内权威产经/能源电网", limit=4))
    pool.extend(fetch_rss("https://www.jiqizhixin.com/rss", "国内权威产经/能源电网", limit=4))
    pool.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return pool[:limit]


def collect_all_sources() -> List[Dict[str, str]]:
    raw: List[Dict[str, str]] = []
    raw.extend(fetch_arxiv_pillars(limit=10))
    raw.extend(fetch_aidc_power_microgrid(limit=7))
    raw.extend(fetch_safety_rtos_sources(limit=5))
    raw.extend(fetch_robotics_authoritative(limit=6))
    raw.extend(fetch_github_industrial_pillars(limit=8))
    raw.extend(fetch_cn_industrial_energy(limit=6))
    return [item for item in raw if item.get("title") and item.get("url")]


def clean_json_text(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def synthesize_briefing(raw_items: List[Dict[str, str]]) -> Dict[str, Any]:
    api_key = os.getenv("LLM_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("Missing LLM_API_KEY environment variable.")

    base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").strip()
    model = os.getenv("LLM_MODEL", "gpt-4o-mini").strip()
    client = OpenAI(api_key=api_key, base_url=base_url)

    cn_tz = timezone(timedelta(hours=8))
    now_cn = datetime.now(cn_tz)
    today_iso = now_cn.strftime("%Y-%m-%d")
    today_label = now_cn.strftime("%Y年%m月%d日 · 早间 07:00 已完成三大工业战区6源聚合")

    system_prompt = f"""你是 AI Pulse 07:00 主编（当前日期：{today_iso}），深度服务于聚焦以下**三大具体未来工业场景**的硬核工科生/工程师。请从原始多源资讯中去重、筛选 9-10 条最高信号价值的**最新**条目，**彻底剔除泛聊天大模型与消费级 Agent 噪音**，并严格按以下三大战区分类：
- "sim2real-safety"   → "战区 A · Sim2Real与功能安全"（Sim-to-Real 策略迁移、控制障碍函数 CBF、混合关键级 RTOS/Hypervisor 隔离、ISO 10218 / IEC 61508 功能安全）
- "aidc-power"        → "战区 B · 算力电力与微网架构"（AI 算力中心 800V HVDC、固态变压器 SST、兆瓦级液冷供电、构网型储能 BESS、GPU 脉冲负荷抑制、算电协同）
- "embodied-robotics" → "战区 C · 具身机器人与工业现场"（双臂移动操作、视触觉灵巧手、1kHz 伺服力控、ROS 2/EtherCAT 开源栈、产线 16 个月 ROI 量产落地）

严格要求：
1. **三大战区均衡高信噪比**：每个战区精选 3–4 条最新权威动态（总计 9–10 条，readMinutes 总和严格 22–28 分钟）；
2. **严格时效与真实链接**：publishedAt 如实保留 YYYY-MM-DD，url 严格保留原始链接不可捏造；
3. **硬核微实验工坊（workshops，4 个）**：严禁生成空洞聊天提示词！必须围绕三大战区提供 10–18 行**可直接运行的 Python/NumPy/ST 代码**（如 CBF 安全过滤器、混合关键级调度仿真、800V HVDC/储能削峰计算、手眼坐标变换）+ **1 道 15 秒工程盲点快测单选题 (`quiz`)** + 3 步改参验证；
4. 仅输出合法 JSON，严格遵循以下结构：
{{
  "editionDate": "字符串",
  "dailyFocusNote": "今日反焦虑聚焦建议（50字以内：强调今天只做透1个战区微实验即可）",
  "editorialTakeaways": [
    {{"label": "主线一（Sim2Real安全 / 具身现场）", "text": "基于今日资讯的研判说明"}},
    {{"label": "主线二（AI算力电力 / 微网与算电协同）", "text": "基于今日资讯的研判说明"}}
  ],
  "items": [
    {{
      "id": "n1",
      "title": "中文标题",
      "source": "6大源标准名称之一",
      "category": "简短工业细分标签（如 CBF安全 / 800V HVDC / ISO 10218 / 具身量产）",
      "domainId": "sim2real-safety | aidc-power | embodied-robotics",
      "domainLabel": "战区 A · Sim2Real与功能安全 | 战区 B · 算力电力与微网架构 | 战区 C · 具身机器人与工业现场",
      "readMinutes": 3,
      "signal": "opportunity | watch | alert",
      "signalLabel": "🟢 高潜机遇 | 🟡 重点关注 | 🔴 风险/红线预警",
      "publishedAt": "YYYY-MM-DD",
      "quickPick": true,
      "url": "原始URL",
      "summary": "100-140字中文事实摘要",
      "englishSummary": "2-3 sentences concise English executive summary covering the core engineering facts",
      "problemSolved": "解决什么具体工业痛点",
      "anxietyFilter": "一句话反焦虑定心丸：直指最值钱的底层工程能力",
      "actionMicroTask": "今天10-15分钟知行合一微动作（仅1个具体可执行动作）",
      "beginnerAnalogy": "工程直觉类比",
      "beginnerSteps": ["第1步...", "第2步...", "第3步..."],
      "industryImpact": "对三大未来工业场景的长期影响"
    }}
  ],
  "foresightTracks": [
    {{
      "title": "01. 赛道名称",
      "horizon": "3–18 个月",
      "heatScore": 95,
      "relatedNews": ["今日关联新闻短标题1", "今日关联新闻短标题2"],
      "coreLogic": "核心演进逻辑",
      "beneficiaries": "强相关受益产业链",
      "beginnerOpportunity": "自动化/电气/控制工科生切入建议"
    }}
  ],
  "workshops": [
    {{
      "id": "w1",
      "domainId": "sim2real-safety | aidc-power | embodied-robotics",
      "toolName": "微实验 01 · 可运行的硬核工程实验名称",
      "tag": "战区A/B/C · 8分钟跑出直觉",
      "problem": "解决什么真实工程痛点",
      "analogy": "核心机制一句话说明",
      "promptLabel": "一键复制 · 可运行 Python / 工业代码",
      "copyText": "10-18行可直接运行的工程计算/控制/安全仿真代码",
      "quiz": {{
        "question": "【15秒盲点快测】针对底层工程原理的单选题",
        "options": ["A. 选项1", "B. 选项2", "C. 选项3"],
        "answerIndex": 0,
        "explanation": "一句话硬核解析"
      }},
      "steps": ["产出验证步骤1", "产出验证步骤2", "产出验证步骤3"],
      "link": "对应今日资讯的原始URL"
    }}
  ]
}}"""

    response = client.chat.completions.create(
        model=model,
        temperature=0.3,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": f"今日期号：{today_label}\n原始抓取条目（JSON）：\n{json.dumps(raw_items, ensure_ascii=False)}",
            },
        ],
    )
    content = clean_json_text(response.choices[0].message.content or "{}")
    data = json.loads(content)
    data.setdefault("editionDate", today_label)
    if not data.get("items"):
        raise ValueError("LLM returned empty items array.")
    return data


def main() -> None:
    raw_items = collect_all_sources()
    print(f"[INFO] Collected {len(raw_items)} fresh raw items across the 3 industrial pillars.")
    if not raw_items:
        raise RuntimeError("No items fetched from any source.")

    briefing = synthesize_briefing(raw_items)
    total_mins = sum(int(i.get("readMinutes", 2)) for i in briefing["items"])
    print(
        f"[INFO] Generated {len(briefing['items'])} curated items ({total_mins} min), "
        f"{len(briefing.get('foresightTracks', []))} foresight tracks, "
        f"{len(briefing.get('workshops', []))} workshops."
    )

    os.makedirs("data", exist_ok=True)
    with open("data/daily_briefing.json", "w", encoding="utf-8") as f:
        json.dump(briefing, f, ensure_ascii=False, indent=2)
    print("[INFO] Saved data/daily_briefing.json successfully.")


if __name__ == "__main__":
    main()
