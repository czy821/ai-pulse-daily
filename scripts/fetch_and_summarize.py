"""
AI Pulse 07:00 — AI+自动化与智能制造深度定制版（每日 07:00 权威多源抓取与控时分析脚本）
信息源配比原则：≥70% AI+自动化/机器人/工业物理AI/数字孪生/控制工程，≤30% 算力内存与高信号Agent底层

6大权威信息渠道：
1. IEEE Spectrum / The Robot Report (The Robot Report RSS + IEEE RAS Robotics News RSS)
2. 工业自动化与 PLC/SCADA 前沿 (Automation World / Control Engineering / NVIDIA Robotics Blog RSS)
3. GitHub AI+自动化开源榜 (聚焦 ros2 / robotics / embodied-ai / lerobot / digital-twin / industrial-ai / plc)
4. arXiv (cs.RO / eess.SY) (机器人学 cs.RO + 系统与控制 eess.SY 为主，辅以 cs.AI/cs.LG)
5. 国内权威产经/工信动态 (量子位 / 机器之心 RSS，优先筛选具身智能、智能制造、机器人与工业AI)
6. AI 底座与前沿精选 (Hugging Face Daily Papers + AINews/The Batch，仅保留高信号底层突破)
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


def fetch_robotics_authoritative(limit: int = 6) -> List[Dict[str, str]]:
    """全球机器人与自动化权威媒体：The Robot Report + IEEE RAS + ROS Discourse。"""
    feeds = [
        ("https://www.therobotreport.com/feed/", 4),
        ("https://www.ieee-ras.org/news_cat/ieee-spectrum/feed/", 3),
        ("https://discourse.openrobotics.org/latest.rss", 3),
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


def fetch_industrial_automation(limit: int = 5) -> List[Dict[str, str]]:
    """工业自动化、智能制造、PLC/SCADA 与物理AI平台（NVIDIA Robotics / Automation World）。"""
    feeds = [
        ("https://developer.nvidia.com/blog/category/robotics/feed/", 3),
        ("https://www.automationworld.com/rss", 3),
        ("https://www.controleng.com/feed/", 3),
    ]
    pool: List[Dict[str, str]] = []
    seen = set()
    for url, per_limit in feeds:
        for item in fetch_rss(url, "工业自动化与 PLC/SCADA 前沿", limit=per_limit):
            if item["url"] and item["url"] not in seen:
                seen.add(item["url"])
                pool.append(item)
    pool.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return pool[:limit]


def fetch_github_ai_automation(limit: int = 7) -> List[Dict[str, str]]:
    """GitHub AI+自动化开源榜：主抓机器人、ROS2、具身、数字孪生、工业控制，降低纯聊天Agent比重。"""
    items: List[Dict[str, str]] = []
    seen = set()
    since = (datetime.now(timezone.utc) - timedelta(days=10)).strftime("%Y-%m-%d")
    queries = [
        (f"(ros2 OR robotics OR embodied-ai OR lerobot OR isaac-sim) pushed:>={since}", 4),
        (f"(digital-twin OR industrial-ai OR plc OR control-systems OR kv-cache) pushed:>={since}", 3),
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
                    "source": "GitHub AI+自动化开源榜",
                    "title": f"{repo.get('full_name')} (★{repo.get('stargazers_count', 0)})",
                    "summary": (repo.get("description") or "Open-source AI + Automation / Robotics project")[:400],
                    "url": url,
                    "publishedAt": str(repo.get("pushed_at", ""))[:10],
                })
        except Exception as exc:
            print(f"[WARN] GitHub API failed ({q}): {exc}", file=sys.stderr)
    return items[:limit]


def fetch_arxiv_robotics_control(limit: int = 8) -> List[Dict[str, str]]:
    """以机器人学 cs.RO 与系统控制 eess.SY 为绝对主源。"""
    url = (
        "https://export.arxiv.org/api/query?"
        "search_query=cat:cs.RO+OR+cat:eess.SY"
        f"&sortBy=submittedDate&sortOrder=descending&max_results={limit}"
    )
    return fetch_rss(url, "arXiv (cs.RO / eess.SY)", limit=limit, max_age_days=14)


def fetch_cn_industrial_ai(limit: int = 6) -> List[Dict[str, str]]:
    """国内权威科技与智能制造产经源，供 LLM 优先筛选具身智能、机器人量产与工业AI动态。"""
    pool: List[Dict[str, str]] = []
    pool.extend(fetch_rss("https://www.qbitai.com/feed", "国内权威产经/工信动态", limit=4))
    pool.extend(fetch_rss("https://www.jiqizhixin.com/rss", "国内权威产经/工信动态", limit=4))
    pool.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return pool[:limit]


def fetch_ai_foundation_select(limit: int = 4) -> List[Dict[str, str]]:
    """精简 AI 底座渠道（仅保留 20-25% 配额给算力内存、多模态3D与高信号工程突破）。"""
    items: List[Dict[str, str]] = []
    try:
        resp = requests.get("https://huggingface.co/api/daily_papers", headers=HEADERS, timeout=TIMEOUT)
        resp.raise_for_status()
        for row in resp.json()[:3]:
            paper = row.get("paper", {})
            pid = paper.get("id", "")
            items.append({
                "source": "AI 底座与前沿精选",
                "title": paper.get("title", "").strip(),
                "summary": paper.get("summary", "")[:450].strip(),
                "url": f"https://huggingface.co/papers/{pid}" if pid else "https://huggingface.co/papers",
                "publishedAt": str(row.get("publishedAt", ""))[:10]
                or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            })
    except Exception as exc:
        print(f"[WARN] Hugging Face API failed: {exc}", file=sys.stderr)
    items.extend(fetch_rss("https://news.smol.ai/rss.xml", "AI 底座与前沿精选", limit=2))
    return items[:limit]


def collect_all_sources() -> List[Dict[str, str]]:
    raw: List[Dict[str, str]] = []
    raw.extend(fetch_robotics_authoritative(limit=6))
    raw.extend(fetch_industrial_automation(limit=5))
    raw.extend(fetch_github_ai_automation(limit=7))
    raw.extend(fetch_arxiv_robotics_control(limit=8))
    raw.extend(fetch_cn_industrial_ai(limit=6))
    raw.extend(fetch_ai_foundation_select(limit=4))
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
    today_label = now_cn.strftime("%Y年%m月%d日 · 早间 07:00 已完成AI+自动化6源聚合")

    system_prompt = f"""你是 AI Pulse 07:00 主编（当前日期：{today_iso}），核心服务对象是聚焦「AI+自动化 / 智能制造 / 机器人 / 工业物理AI」的工科生。请从原始多源资讯中去重、筛选出 9-10 条最高信号价值的**最新**条目，并同步生成「主编核心研判」「产业前瞻」「硬核微实验工坊」与「反焦虑聚焦」，严格遵守以下配比与规范：
1. **AI+自动化高权重配比（核心要求）**：
   - **7–8 条（≥70%）必须聚焦 AI+自动化产业结合**：机器人与具身智能量产、ROS 2 / 开源移动操作与控制栈、工业 AI / PLC / SCADA / 流程工业数字孪生、闭环控制与端侧实时物理 AI；
   - **仅保留 1–2 条（≤25%）给底层算力/AI内存或真正影响工程研发的 Agent Infra 突破**，严禁泛娱乐、纯聊天套壳大模型或无落地价值的 Agent 刷榜噪音！
2. **严格时效优先**：优先选用近 72 小时至 10 天内发布的最新资讯，publishedAt 必须如实保留 YYYY-MM-DD；
3. **控时 20–30 分钟**：所有 items 的 readMinutes（2 或 3 分钟）总和严格控制在 22 到 28 分钟之间；
4. **四大发展路径映射（不含高校升学内容、不输出冗长行动计划）**：
   - "domain-2" → "域 II · 物理AI与具身"（机器人/ROS2/VLA/灵巧手/产线具身/端侧实时控制）
   - "domain-4" → "域 IV · 认知数字孪生"（AI+PLC/SCADA、流程工业数字孪生、AI4MBSE、工业安全控制平面）
   - "domain-1" → "域 I · 算力与AI内存"（AI内存墙、端侧智算模组、存算一体、推理存储）
   - "domain-3" → "域 III · 多智能体与Harness"（多机群智协作、工程级 Agent Harness）
5. **硬核微实验工坊（workshops，4 个）**：
   - 严禁生成空洞的“请帮我解释概念”式聊天提示词！
   - 每个工坊必须提供 **10–18 行可直接运行的 Python / NumPy / Structured Text (ST) 代码或确定性工程模板** + **1 道 15 秒工程盲点快测单选题 (`quiz`)** + **3 步改参/运行产出验证**，且至少 3 个工坊直接对应 AI+自动化（机器人坐标/控制、PLC/SCADA、物理安全护栏/数字孪生）。
6. 严格保留原始 url，不可捏造链接；仅输出合法 JSON，严格遵循以下结构：
{{
  "editionDate": "字符串",
  "dailyFocusNote": "今日反焦虑聚焦建议（50字以内：强调今天只跑通1个AI+自动化微实验即可）",
  "editorialTakeaways": [
    {{"label": "主线一（AI+自动化/具身产线进展）", "text": "基于今日资讯的研判说明"}},
    {{"label": "主线二（工业控制/数字孪生/底座趋势）", "text": "基于今日资讯的研判说明"}}
  ],
  "items": [
    {{
      "id": "n1",
      "title": "中文标题",
      "source": "6大源标准名称之一",
      "category": "简短AI+细分标签（如 AI+具身量产 / AI+PLC控制 / AI+数字孪生）",
      "domainId": "domain-1 | domain-2 | domain-3 | domain-4",
      "domainLabel": "域 I · 算力与AI内存 | 域 II · 物理AI与具身 | 域 III · 多智能体与Harness | 域 IV · 认知数字孪生",
      "readMinutes": 3,
      "signal": "opportunity | watch | alert",
      "signalLabel": "🟢 高潜机遇 | 🟡 重点关注 | 🔴 风险/格局预警",
      "publishedAt": "YYYY-MM-DD",
      "quickPick": true,
      "url": "原始URL",
      "summary": "100-140字中文事实摘要",
      "englishSummary": "2-3 sentences concise English executive summary covering the core facts and impact",
      "problemSolved": "解决什么工业/自动化真实痛点",
      "anxietyFilter": "一句话反焦虑定心丸：分清产业真信号与媒体泡沫",
      "actionMicroTask": "今天10-15分钟知行合一微动作（仅1个具体动作）",
      "beginnerAnalogy": "通俗类比",
      "beginnerSteps": ["第1步...", "第2步...", "第3步..."],
      "industryImpact": "对自动化与AI+产业的长期影响"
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
      "beginnerOpportunity": "自动化/工科生低门槛切入建议"
    }}
  ],
  "workshops": [
    {{
      "id": "w1",
      "domainId": "domain-1 | domain-2 | domain-3 | domain-4",
      "toolName": "微实验 01 · 可运行的硬核工程实验名称",
      "tag": "AI+自动化 · 8分钟跑出直觉",
      "problem": "解决什么真实工程痛点",
      "analogy": "核心机制一句话说明",
      "promptLabel": "一键复制 · 可运行代码 / 确定性工程模板",
      "copyText": "10-18行可直接运行的 Python/ST 代码或标准工程模板",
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
    print(f"[INFO] Collected {len(raw_items)} fresh raw items from AI+Automation sources.")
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
