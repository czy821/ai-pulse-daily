"""
AI Pulse 07:00 — 每日多源抓取、时效过滤、个性化路径映射、20-30分钟阅读控时与全板块同步生成脚本
信息源覆盖（6大源）：
1. 机器之心 / 量子位 (RSS)
2. RadarAI / Agents Radar (GitHub Issues API)
3. GitHub Trending AI / Agent / Embodied / Memory Infra (GitHub Search API)
4. Hugging Face Daily Papers (Official JSON API)
5. arXiv cs.AI / cs.CL / cs.LG / cs.RO (Official Atom API)
6. AI News / The Batch (AINews RSS + Latent Space + TechCrunch AI + The Verge AI，严格按发布时间倒序并过滤旧闻)

个性化定制方向（自动化/智能制造视角，不含高校升学内容、不输出繁杂行动计划）：
- domain-1: 域 I · 算力与AI内存（HBM/CXL/KV Cache/推理存储栈/存算一体/Agent Memory）
- domain-2: 域 II · 物理AI与具身（世界模型/VLA/灵巧手/视触觉/端侧控制/工业闭环）
- domain-3: 域 III · 多智能体与Harness（MCP/A2A/Agent Harness/群体协作/开源Infra）
- domain-4: 域 IV · 认知数字孪生与系统工程（AI4MBSE/数字孪生/工业控制平面/物理规划）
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
MAX_AGE_DAYS = 10  # 严格过滤超过 10 天的过时旧闻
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


def fetch_ai_news_sources(limit: int = 6) -> List[Dict[str, str]]:
    """聚合 AI News / The Batch 方向最新资讯，按发布时间倒序去重并剔除旧闻。"""
    feeds = [
        ("https://news.smol.ai/rss.xml", 4),
        ("https://www.latent.space/feed", 3),
        ("https://techcrunch.com/category/artificial-intelligence/feed/", 4),
        ("https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", 3),
    ]
    pool: List[Dict[str, str]] = []
    seen_urls = set()
    for feed_url, per_limit in feeds:
        for item in fetch_rss(feed_url, "AI News / The Batch", limit=per_limit, max_age_days=MAX_AGE_DAYS):
            u = item.get("url", "")
            if u and u not in seen_urls:
                seen_urls.add(u)
                pool.append(item)
    pool.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return pool[:limit]


def fetch_radar_ai(limit: int = 3) -> List[Dict[str, str]]:
    items: List[Dict[str, str]] = []
    try:
        resp = requests.get(
            "https://api.github.com/repos/duanyytop/agents-radar/issues",
            params={"state": "open", "sort": "created", "direction": "desc", "per_page": limit},
            headers={**HEADERS, "Accept": "application/vnd.github+json"},
            timeout=TIMEOUT,
        )
        resp.raise_for_status()
        for issue in resp.json()[:limit]:
            items.append({
                "source": "RadarAI",
                "title": issue.get("title", "").strip(),
                "summary": (issue.get("body") or "")[:500].strip(),
                "url": issue.get("html_url", "").strip(),
                "publishedAt": str(issue.get("created_at", ""))[:10]
                or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            })
    except Exception as exc:
        print(f"[WARN] RadarAI fetch failed: {exc}", file=sys.stderr)
    return items


def fetch_arxiv(limit: int = 8) -> List[Dict[str, str]]:
    """覆盖 AI/CL/LG 及具身机器人 cs.RO，兼顾算法、记忆架构与物理AI方向。"""
    url = (
        "https://export.arxiv.org/api/query?"
        "search_query=cat:cs.AI+OR+cat:cs.CL+OR+cat:cs.LG+OR+cat:cs.RO"
        f"&sortBy=submittedDate&sortOrder=descending&max_results={limit}"
    )
    return fetch_rss(url, "arXiv (cs.AI/cs.CL/cs.LG)", limit=limit, max_age_days=14)


def fetch_huggingface_papers(limit: int = 5) -> List[Dict[str, str]]:
    items: List[Dict[str, str]] = []
    try:
        resp = requests.get("https://huggingface.co/api/daily_papers", headers=HEADERS, timeout=TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        for row in data[:limit]:
            paper = row.get("paper", {})
            pid = paper.get("id", "")
            items.append({
                "source": "Hugging Face",
                "title": paper.get("title", "").strip(),
                "summary": paper.get("summary", "")[:500].strip(),
                "url": f"https://huggingface.co/papers/{pid}" if pid else "https://huggingface.co/papers",
                "publishedAt": str(row.get("publishedAt", ""))[:10]
                or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            })
    except Exception as exc:
        print(f"[WARN] Hugging Face API failed: {exc}", file=sys.stderr)
    return items


def fetch_github_trending(limit: int = 6) -> List[Dict[str, str]]:
    """兼顾 Agent Harness、AI Memory/KV Cache 与 Embodied/Robotics 开源热点。"""
    items: List[Dict[str, str]] = []
    seen = set()
    since = (datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")
    queries = [
        (f"ai-agent OR mcp OR agent-memory pushed:>={since}", 4),
        (f"kv-cache OR embodied-ai OR world-model OR robotics-vla pushed:>={since}", 3),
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
                    "source": "GitHub Trending",
                    "title": f"{repo.get('full_name')} (★{repo.get('stargazers_count', 0)})",
                    "summary": (repo.get("description") or "AI open-source repository")[:400],
                    "url": url,
                    "publishedAt": str(repo.get("pushed_at", ""))[:10],
                })
        except Exception as exc:
            print(f"[WARN] GitHub API failed ({q}): {exc}", file=sys.stderr)
    return items[:limit]


def collect_all_sources() -> List[Dict[str, str]]:
    raw: List[Dict[str, str]] = []
    raw.extend(fetch_rss("https://www.qbitai.com/feed", "机器之心/量子位", limit=6))
    raw.extend(fetch_rss("https://www.jiqizhixin.com/rss", "机器之心/量子位", limit=4))
    raw.extend(fetch_ai_news_sources(limit=6))
    raw.extend(fetch_radar_ai(limit=3))
    raw.extend(fetch_github_trending(limit=6))
    raw.extend(fetch_huggingface_papers(limit=5))
    raw.extend(fetch_arxiv(limit=8))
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
    today_label = now_cn.strftime("%Y年%m月%d日 · 早间 07:00 已完成6源聚合")

    system_prompt = f"""你是 AI Pulse 07:00 主编（当前日期：{today_iso}），服务对象是自动化与智能制造背景的在校工科生。请从原始多源资讯中去重、筛选出 9-10 条最高信号价值的**最新**条目，并与四大核心产业路径深度结合，同步生成「主编核心研判」「产业前瞻」「小白上手工坊」与「今日反焦虑定心丸」，严格满足：
1. **严格时效优先**：优先选用近 72 小时至 7 天内发布的最新资讯，严禁收录超过 14 天的过时旧闻，publishedAt 必须如实保留 YYYY-MM-DD；
2. **控时 20–30 分钟**：所有 items 的 readMinutes（每篇 2 或 3 分钟）总和必须严格控制在 22 到 28 分钟之间；
3. **6 大信息源平衡**：尽量覆盖 6 大源（机器之心/量子位、RadarAI、GitHub Trending、Hugging Face、arXiv (cs.AI/cs.CL/cs.LG)、AI News / The Batch）；
4. **四大发展路径深度映射（不涉及高校升学内容，不堆砌冗长行动计划）**：
   每条 item 必须归入最匹配的 domainId：
   - "domain-1" → "域 I · 算力与AI内存"（HBM/CXL/KV Cache/推理存储/存算一体/Agent Memory）
   - "domain-2" → "域 II · 物理AI与具身"（世界模型/VLA/灵巧手/视触觉/机器人端侧/工业闭环）
   - "domain-3" → "域 III · 多智能体与Harness"（MCP/A2A/Agent编排/编程Agent/组织智能）
   - "domain-4" → "域 IV · 认知数字孪生"（AI4MBSE/数字孪生/物理规划/工业控制平面）
5. **反焦虑 + 极简知行合一**：
   - 每条 item 必须提供 `anxietyFilter`（一句话定心丸：明确区分核心信号 vs 焦虑噪音，告诉学生“懂什么就够、不必慌什么”）；
   - 每条 item 必须提供 `actionMicroTask`（1个 10–15 分钟能立刻完成的极简微动作，避免冗长多周计划）；
   - 顶层 `dailyFocusNote` 给出一句今日反焦虑聚焦建议（例如今天只需挑哪1条动手即可）。
6. 每条 items 和 workshops 必须严格保留原始 url，不可捏造链接；
7. 仅输出合法 JSON，严格遵循以下结构：
{{
  "editionDate": "字符串",
  "dailyFocusNote": "今日反焦虑聚焦建议（50字以内：告诉学生今天只做哪1件微动作，其余当背景信号即可）",
  "editorialTakeaways": [
    {{"label": "主线一（简短主题）", "text": "基于今日资讯与4大产业路径的研判说明"}},
    {{"label": "主线二（简短主题）", "text": "基于今日资讯与4大产业路径的研判说明"}}
  ],
  "items": [
    {{
      "id": "n1",
      "title": "中文标题",
      "source": "6大源标准名称之一",
      "category": "简短领域标签",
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
      "problemSolved": "解决什么痛点",
      "anxietyFilter": "一句话反焦虑定心丸：分清信号与噪音，告诉学生不必慌什么、掌握哪一点就够",
      "actionMicroTask": "今天10-15分钟知行合一微动作（仅1个具体动作，简洁可执行）",
      "beginnerAnalogy": "通俗类比",
      "beginnerSteps": ["第1步...", "第2步...", "第3步..."],
      "industryImpact": "未来产业影响与对自动化/AI路径的启发"
    }}
  ],
  "foresightTracks": [
    {{
      "title": "01. 赛道名称",
      "horizon": "3–12 个月 / 6–18 个月",
      "heatScore": 92,
      "relatedNews": ["今日关联新闻短标题1", "今日关联新闻短标题2"],
      "coreLogic": "核心演进逻辑",
      "beneficiaries": "强相关受益产业链",
      "beginnerOpportunity": "工科生/开发者低门槛切入建议"
    }}
  ],
  "workshops": [
    {{
      "id": "w1",
      "domainId": "domain-1 | domain-2 | domain-3 | domain-4",
      "toolName": "微实验 01 · 可运行的硬核工程实验名称（拒绝空洞聊天提示词）",
      "tag": "域I/II/III/IV · 8分钟跑出直觉",
      "problem": "解决什么真实工程痛点",
      "analogy": "核心机制一句话说明",
      "promptLabel": "一键复制 · 可运行 Python 脚本 / 确定性工程模板",
      "copyText": "10-18行可直接运行的 Python 测算/仿真代码、命令或标准 Markdown 工程资产模板（禁止生成泛泛的聊天问答题）",
      "quiz": {{
        "question": "【15秒盲点快测】针对该技术底层原理的 1 道工程直觉单选题",
        "options": ["A. 选项1", "B. 选项2", "C. 选项3"],
        "answerIndex": 0,
        "explanation": "一句话硬核解析为什么选这一项"
      }},
      "steps": ["产出验证步骤1（改参数/运行验证）", "产出验证步骤2", "产出验证步骤3"],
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
    print(f"[INFO] Collected {len(raw_items)} fresh raw items from sources.")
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
