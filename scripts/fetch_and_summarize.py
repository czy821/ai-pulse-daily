"""
AI Pulse 07:00 — 三大未来工业场景垂直定制版（每日 07:00 权威多源抓取与控时分析脚本）
每战区严格精选 4–6 篇（目标每战区 5 篇，全站每日 12–18 篇高信号工业资讯）：
- sim2real-safety:   战区 A · Sim-to-Real 与混合关键级功能安全（Isaac Lab/MuJoCo、CBF、RTOS/Hypervisor、ISO 10218/IEC 61508）
- aidc-power:        战区 B · AI 算力中心电力与微网架构（800V HVDC、固态变压器SST、构网型储能BESS、算电协同、GPU脉冲负荷）
- embodied-robotics: 战区 C · 具身智能机器人与工业现场（双臂移动操作、视触觉灵巧手、ROS 2/EtherCAT、1kHz力控、16个月ROI落地）

采用「分战区独立生成 + 顶层总编聚合」架构：
- 每个战区独立调用大模型生成 4–6 篇，彻底避免单次长 JSON 截断，并确保三大战区均衡高信噪比。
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
TARGET_PER_PILLAR = 5
MIN_PER_PILLAR = 4
MAX_PER_PILLAR = 6

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/130.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, application/xml, text/html, */*",
}

PILLAR_SPECS = [
    {
        "domainId": "sim2real-safety",
        "domainLabel": "战区 A · Sim2Real与功能安全",
        "idPrefix": "a",
        "focus": (
            "Sim-to-Real 策略迁移、Isaac Lab / MuJoCo 物理仿真、控制障碍函数（CBF）、"
            "混合关键级 RTOS / Hypervisor（Zephyr / QNX / Eclipse S-CORE）隔离架构、"
            "ISO 10218-1/-2:2025、EU 机械法规 (EU) 2023/1230、IEC 61508 / SIL-3 功能安全与工业网络安全"
        ),
        "categories": "ISO 10218 / CBF安全 / Sim2Real / 混合关键级 / RTOS隔离 / 受治理动作",
    },
    {
        "domainId": "aidc-power",
        "domainLabel": "战区 B · 算力电力与微网架构",
        "idPrefix": "b",
        "focus": (
            "AI 算力中心 800V HVDC 直流母线、中压固态变压器（SST）、兆瓦级（1MW）液冷机柜供电、"
            "构网型储能（Grid-Forming BESS）、GPU 脉冲负荷抑制、表后微网（Behind-the-Meter）、"
            "变压器/开关柜交付排期、算电协同与绿电直连、PyPSA/PandaPower 潮流仿真"
        ),
        "categories": "800V HVDC / 中压SST / 构网储能BESS / 算电协同 / 电网排期 / 微网仿真",
    },
    {
        "domainId": "embodied-robotics",
        "domainLabel": "战区 C · 具身机器人与工业现场",
        "idPrefix": "c",
        "focus": (
            "双臂移动操作、视触觉灵巧手、1kHz 伺服力控、ROS 2 Jazzy / MoveIt 2 / EtherCAT / CANopen 开源栈、"
            "人形机器人工业制造/仓储/电力运维真实落地、16个月 ROI 经济账、量产良率与棕地工厂集成"
        ),
        "categories": "具身量产 / 开源机器人栈 / 工业ROI / 灵巧手 / 电力运维 / 伺服力控",
    },
]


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
    limit: int = 8,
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
            summary_clean = re.sub(r"\s+", " ", summary_clean).strip()[:450]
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


def fetch_aidc_power_microgrid(limit: int = 16) -> List[Dict[str, str]]:
    """AI 算力中心电力、800V HVDC、固态变压器与微网构网储能权威源。"""
    feeds = [
        ("https://www.utilitydive.com/feeds/news/", 6),
        ("https://www.powermag.com/feed/", 6),
        ("https://www.datacenterfrontier.com/rss", 5),
        ("https://www.energy-storage.news/feed/", 5),
        ("https://developer.nvidia.com/blog/feed/", 4),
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


def fetch_safety_rtos_sources(limit: int = 12) -> List[Dict[str, str]]:
    """混合关键级功能安全、实时操作系统（Zephyr RTOS）与 ROS 2 工程安全动态。"""
    feeds = [
        ("https://www.zephyrproject.org/feed/", 5),
        ("https://discourse.openrobotics.org/latest.rss", 6),
        ("https://www.controleng.com/feed/", 5),
        ("https://www.embedded.com/feed/", 4),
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


def fetch_robotics_authoritative(limit: int = 14) -> List[Dict[str, str]]:
    """具身智能与工业机器人全球顶媒：The Robot Report + IEEE RAS + Robotics 24/7。"""
    feeds = [
        ("https://www.therobotreport.com/feed/", 7),
        ("https://www.ieee-ras.org/news_cat/ieee-spectrum/feed/", 6),
        ("https://www.robotics247.com/rss", 5),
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


def fetch_github_industrial_pillars(limit: int = 15) -> List[Dict[str, str]]:
    """GitHub 工业开源榜：三路并行抓取三大战区高星活跃开源项目。"""
    items: List[Dict[str, str]] = []
    seen = set()
    since = (datetime.now(timezone.utc) - timedelta(days=14)).strftime("%Y-%m-%d")
    queries = [
        (f"(sim2real OR isaac-lab OR mujoco OR zephyr OR control-barrier) pushed:>={since}", 5),
        (f"(microgrid OR pypsa OR pandapower OR hvdc OR power-electronics) pushed:>={since}", 5),
        (f"(ros2 OR embodied-ai OR lerobot OR openamrobot OR moveit2) pushed:>={since}", 5),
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
                    "summary": (repo.get("description") or "Open-source industrial AI / robotics / power system project")[:380],
                    "url": url,
                    "publishedAt": str(repo.get("pushed_at", ""))[:10],
                })
        except Exception as exc:
            print(f"[WARN] GitHub API failed ({q}): {exc}", file=sys.stderr)
    return items[:limit]


def fetch_arxiv_pillars(limit: int = 18) -> List[Dict[str, str]]:
    """arXiv 精准检索 cs.RO（Sim2Real/具身/CBF）与 eess.SY（功能安全/微网控制/电力系统）。"""
    url = (
        "https://export.arxiv.org/api/query?"
        "search_query=(cat:cs.RO+OR+cat:eess.SY)"
        f"&sortBy=submittedDate&sortOrder=descending&max_results={limit}"
    )
    return fetch_rss(url, "arXiv (cs.RO / eess.SY)", limit=limit, max_age_days=14)


def fetch_cn_industrial_energy(limit: int = 10) -> List[Dict[str, str]]:
    """国内权威产经/能源电网源（筛选算电协同、800V HVDC、具身智能量产）。"""
    pool: List[Dict[str, str]] = []
    pool.extend(fetch_rss("https://www.qbitai.com/feed", "国内权威产经/能源电网", limit=6))
    pool.extend(fetch_rss("https://www.jiqizhixin.com/rss", "国内权威产经/能源电网", limit=6))
    pool.sort(key=lambda x: x.get("publishedAt", ""), reverse=True)
    return pool[:limit]


def collect_all_sources() -> List[Dict[str, str]]:
    raw: List[Dict[str, str]] = []
    raw.extend(fetch_arxiv_pillars(limit=18))
    raw.extend(fetch_aidc_power_microgrid(limit=16))
    raw.extend(fetch_safety_rtos_sources(limit=12))
    raw.extend(fetch_robotics_authoritative(limit=14))
    raw.extend(fetch_github_industrial_pillars(limit=15))
    raw.extend(fetch_cn_industrial_energy(limit=10))
    deduped: List[Dict[str, str]] = []
    seen = set()
    for item in raw:
        u = item.get("url", "").strip()
        if item.get("title") and u and u not in seen:
            seen.add(u)
            deduped.append(item)
    return deduped


def clean_json_text(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def synthesize_pillar_items(
    client: OpenAI,
    model: str,
    today_iso: str,
    pillar: Dict[str, str],
    raw_items: List[Dict[str, str]],
    used_urls: set,
) -> List[Dict[str, Any]]:
    """为单个工业战区精选 4–6 篇（目标 5 篇）高信号条目，彻底避免长 JSON 截断。"""
    available = [x for x in raw_items if x.get("url") not in used_urls]
    system_prompt = f"""你是 AI Pulse 07:00 工业垂直主编（当前日期：{today_iso}）。
请从给定的原始多源条目中，专门为【{pillar['domainLabel']}】（domainId="{pillar['domainId']}"）筛选并撰写 **{MIN_PER_PILLAR} 到 {MAX_PER_PILLAR} 篇（目标 {TARGET_PER_PILLAR} 篇）** 最高信号价值的最新硬核条目。

本战区核心边界：
{pillar['focus']}

严格要求：
1. **篇数硬指标**：必须输出 {MIN_PER_PILLAR}–{MAX_PER_PILLAR} 条（优先输出 {TARGET_PER_PILLAR} 条），**彻底剔除泛聊天大模型与消费级 Agent 噪音**；
2. **控时与速览**：每条 `readMinutes` 严格为 `2` 分钟（单战区总计约 10 分钟，全站三大战区共约 30 分钟）；其中最核心的 **3 条** 设 `"quickPick": true`（供 20m 速览模式使用），其余设 `false`；
3. **真实时效与链接**：`publishedAt` 如实保留 `YYYY-MM-DD`，`url` 严格保留原始输入链接，绝不可捏造或修改；
4. **排版与数学符号**：公式一律使用原生 Unicode（如 `ḣ(x) + α·h(x) ≥ 0`、`I²R`），禁止输出原始 LaTeX `$...$`；
5. 仅输出合法 JSON 对象，格式如下：
{{
  "items": [
    {{
      "id": "{pillar['idPrefix']}1",
      "title": "高信息密度中文标题（含关键数据或标准名）",
      "source": "原始条目中的 source 名称",
      "category": "从以下风格选简短细分标签：{pillar['categories']}",
      "domainId": "{pillar['domainId']}",
      "domainLabel": "{pillar['domainLabel']}",
      "readMinutes": 2,
      "signal": "opportunity | watch | alert",
      "signalLabel": "🟢 高潜机遇 | 🟡 重点关注 | 🔴 风险/红线预警",
      "publishedAt": "YYYY-MM-DD",
      "quickPick": true,
      "url": "原始URL",
      "summary": "100-140字中文事实摘要，突出量化数据与工程机制",
      "englishSummary": "2-3 sentences concise English executive summary covering the core engineering facts.",
      "problemSolved": "解决什么具体工业痛点",
      "anxietyFilter": "一句话反焦虑定心丸：直指最值钱的底层工程能力",
      "actionMicroTask": "今天10-15分钟知行合一微动作（仅1个具体可执行动作）",
      "beginnerAnalogy": "一句话工程直觉类比",
      "beginnerSteps": ["第1步...", "第2步...", "第3步..."],
      "industryImpact": "对该未来工业场景的长期结构性影响"
    }}
  ]
}}"""

    response = client.chat.completions.create(
        model=model,
        temperature=0.25,
        max_tokens=4096,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": f"请为 {pillar['domainLabel']} 筛选 {TARGET_PER_PILLAR} 条（允许范围 {MIN_PER_PILLAR}-{MAX_PER_PILLAR} 条）。原始候选条目：\n{json.dumps(available, ensure_ascii=False)}",
            },
        ],
    )
    parsed = json.loads(clean_json_text(response.choices[0].message.content or "{}"))
    items = parsed.get("items", [])
    cleaned_items: List[Dict[str, Any]] = []
    for idx, it in enumerate(items[:MAX_PER_PILLAR], start=1):
        u = str(it.get("url", "")).strip()
        if not u or u in used_urls:
            continue
        used_urls.add(u)
        it["id"] = f"{pillar['idPrefix']}{idx}"
        it["domainId"] = pillar["domainId"]
        it["domainLabel"] = pillar["domainLabel"]
        it["readMinutes"] = int(it.get("readMinutes", 2)) or 2
        cleaned_items.append(it)
    return cleaned_items


def synthesize_meta_and_workshops(
    client: OpenAI,
    model: str,
    today_iso: str,
    today_label: str,
    curated_items: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """基于三大战区已选定的 12–18 篇文章，生成今日总编摘要、产业前瞻与 4 个可运行微实验。"""
    compact_items = [
        {
            "domainId": it["domainId"],
            "domainLabel": it["domainLabel"],
            "title": it["title"],
            "summary": it["summary"],
            "url": it["url"],
        }
        for it in curated_items
    ]

    system_prompt = f"""你是 AI Pulse 07:00 主编（当前日期：{today_iso}）。请基于今天三大工业战区精选出的 {len(curated_items)} 篇文章，生成：
1. `dailyFocusNote`：今日反焦虑聚焦建议（50字以内，强调每天在「实战练兵工坊」做透 1 个五阶互动靶场即可）；
2. `editorialTakeaways`：2条跨战区主线研判；
3. `foresightTracks`：3条分别对应三大战区的 3–18 个月高信号产业前瞻赛道；
4. `workshops`：2–4个「五阶刻意练习互动靶场」（严禁只给一段现成 Python 代码让用户复制观察！每个必须包含：真实翻车故事 `story` + 盲测下注题 `predictChallenge` + 带真实工程 Bug 的 JavaScript 排错靶场 `codeChallenge`（含 3 组以上精确单元测试 `testCases` + 等价 `pythonRef`）+ 2 道高混淆度老兵压测题 `edgeQuizzes`（`answerIndex` 不得清一色为 0！）+ 费曼复述题 `feynmanPrompt`）。

仅输出合法 JSON：
{{
  "editionDate": "{today_label}",
  "dailyFocusNote": "50字以内反焦虑聚焦建议",
  "editorialTakeaways": [
    {{"label": "主线一（Sim2Real安全 / 具身现场）", "text": "基于今日资讯的研判说明"}},
    {{"label": "主线二（AI算力电力 / 微网与算电协同）", "text": "基于今日资讯的研判说明"}}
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
      "id": "w_daily_1",
      "domainId": "sim2real-safety | aidc-power | embodied-robotics | llm-memory",
      "simType": "cbf | mixed_crit | hvdc_microgrid | robot_roi | llm_memory | generic_param",
      "toolName": "实战 · 结合今日资讯的互动排错靶场名称",
      "tag": "战区A/B/C · 五阶刻意练习",
      "badge": "战区A/B/C · 今日同步靶场",
      "hook": "一句话直击反直觉工程故障点",
      "estimatedMin": 8,
      "story": "3-4行真实工业翻车/边界故障场景开场",
      "predictChallenge": {{
        "question": "【先下注再验证】反直觉工程定量预测题",
        "options": ["A. 常见直觉陷阱", "B. 另一干扰项", "C. 真实第一性结论"],
        "answerIndex": 2,
        "revealTitle": "一句话点破反直觉真相",
        "revealPlain": "大白话算术账解释底层因果",
        "mathCorner": "可选严谨公式（使用原生Unicode，禁止原始LaTeX）"
      }},
      "codeChallenge": {{
        "title": "修复带 2-3 个真实工程 Bug 的核心函数",
        "brief": "清晰列出函数签名、业务约束与边界条件",
        "fnName": "solveTask",
        "starterCode": "function solveTask(a, b) {{\\n  // ❌ BUG: ...\\n  return a + b;\\n}}",
        "solutionCode": "function solveTask(a, b) {{\\n  return Math.max(0, a - b);\\n}}",
        "pythonRef": "def solve_task(a, b):\\n    return max(0, a - b)",
        "hints": ["Hint 1...", "Hint 2..."],
        "testCases": [
          {{"name": "用例1 · 正常工况", "args": [10, 3], "expected": 7, "why": "说明验证什么物理/业务边界"}}
        ]
      }},
      "edgeQuizzes": [
        {{
          "id": "eq1",
          "question": "高混淆度一线工程评审/面试决策题",
          "options": ["A. 似是而非选项", "B. 正确权衡决策", "C. 另一常见误区"],
          "answerIndex": 1,
          "veteranTip": "一线老兵心法解析"
        }}
      ],
      "feynmanPrompt": {{
        "prompt": "请用2-3句大白话讲清本实验的底层因果链与工程红线：",
        "keywords": ["关键词1", "关键词2", "关键词3"],
        "placeholder": "用自己的话写下核心因果链……"
      }},
      "link": "对应今日资讯的原始URL"
    }}
  ]
}}"""

    response = client.chat.completions.create(
        model=model,
        temperature=0.3,
        max_tokens=4096,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": f"今日三大战区精选文章（共 {len(compact_items)} 篇）：\n{json.dumps(compact_items, ensure_ascii=False)}",
            },
        ],
    )
    meta = json.loads(clean_json_text(response.choices[0].message.content or "{}"))
    meta.setdefault("editionDate", today_label)
    return meta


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

    all_items: List[Dict[str, Any]] = []
    used_urls: set = set()
    for pillar in PILLAR_SPECS:
        pillar_items = synthesize_pillar_items(
            client=client,
            model=model,
            today_iso=today_iso,
            pillar=pillar,
            raw_items=raw_items,
            used_urls=used_urls,
        )
        print(f"[INFO] {pillar['domainLabel']}: curated {len(pillar_items)} items (target {MIN_PER_PILLAR}-{MAX_PER_PILLAR}).")
        all_items.extend(pillar_items)

    if not all_items:
        raise ValueError("LLM returned empty items array across all 3 pillars.")

    # Re-index sequentially n1..nN for clean frontend sorting
    for idx, it in enumerate(all_items, start=1):
        it["id"] = f"n{idx}"

    meta = synthesize_meta_and_workshops(
        client=client,
        model=model,
        today_iso=today_iso,
        today_label=today_label,
        curated_items=all_items,
    )
    meta["items"] = all_items
    return meta


def main() -> None:
    raw_items = collect_all_sources()
    print(f"[INFO] Collected {len(raw_items)} fresh raw items across the 3 industrial pillars.")
    if not raw_items:
        raise RuntimeError("No items fetched from any source.")

    briefing = synthesize_briefing(raw_items)
    counts: Dict[str, int] = {}
    for it in briefing["items"]:
        d = it.get("domainId", "unknown")
        counts[d] = counts.get(d, 0) + 1
    total_mins = sum(int(i.get("readMinutes", 2)) for i in briefing["items"])
    print(
        f"[INFO] Generated {len(briefing['items'])} curated items ({total_mins} min) "
        f"| per-pillar={counts} "
        f"| {len(briefing.get('foresightTracks', []))} foresight tracks "
        f"| {len(briefing.get('workshops', []))} workshops."
    )

    os.makedirs("data", exist_ok=True)
    with open("data/daily_briefing.json", "w", encoding="utf-8") as f:
        json.dump(briefing, f, ensure_ascii=False, indent=2)
    print("[INFO] Saved data/daily_briefing.json successfully.")


if __name__ == "__main__":
    main()
