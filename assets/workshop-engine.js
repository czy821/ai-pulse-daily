/**
 * AI Pulse 07:00 — 硬核交互实战工坊引擎 (Workshop Engine 2.0)
 * 彻底告别“复制现成 Python 代码运行观察”的低效浅尝模式，构建五阶刻意练习闭环：
 *   Stage 1: 故障直击 + 盲测下注 (Predict Before Reveal)
 *   Stage 2: 实时物理/系统交互沙盒 + 通关挑战任务 (Canvas Simulator + Auto-Verified Missions)
 *   Stage 3: 故障代码排错靶场 + 5 组边界单元测试判题 (Live Code Repair + Sandboxed Judge)
 *   Stage 4: 反直觉边界压力考官 (Adversarial Edge-Case Defense)
 *   Stage 5: 费曼一句话复述 + 1/3/7 天艾宾浩斯复习队列 + Markdown 实验报告导出
 */
(function (global) {
  'use strict';

  const STORAGE_KEY_MASTERY = 'aipulse_lab_mastery_v2';

  // ==================== 5 FLAGSHIP INTERACTIVE LABS ====================
  const FLAGSHIP_LABS = [
    {
      id: 'lab-cbf-safety',
      domainId: 'sim2real-safety',
      domainLabel: '战区 A · Sim2Real与功能安全',
      badge: '战区 A · 实时物理仿真 + 排错靶场',
      toolName: '实战 01 · 符号化 CBF 安全过滤器：为什么论文证明“绝对安全”，真机却照样撞墙？',
      hook: '连续数学公式碰上 40ms 通信延迟瞬间失效——亲手把它玩撞墙，再亲手写代码救回来。',
      estimatedMin: 8,
      simType: 'cbf',
      link: 'https://arxiv.org/abs/2612.36621',
      story: '某具身仓储机器人在仿真器里跑了 10 万步零碰撞，工程师直接套用了经典的连续时间控制障碍函数（CBF）安全过滤公式 u ≤ α·(x_max − x)。上线第一天，机器人以 1.8 m/s 满速冲向货架，离墙 12 厘米时才开始降速——结果一头撞弯了铝型材护栏！事后查日志，CBF 代码一行没写错，问题出在真实底盘存在 40ms 通信与执行器延迟。',
      predictChallenge: {
        question: '【先下注再验证】假设墙在 x_max = 1.00 m，机器人正以 u_ai = 2.0 m/s 逼近，你设置了看似稳妥的 CBF 参数 α = 6.0，但系统存在 Δt = 40ms（0.04s）的执行器延迟。你预测机器人最终会怎样？',
        options: [
          'A. 绝对安全停在墙前，因为 CBF 数学定理保证了安全集前向不变',
          'B. 会在离墙很远（约 0.5m）就提前停死，效率极低',
          'C. 在 α=6.0 叠加 40ms 延迟下，机器人会冲穿 x=1.00m 红线发生碰撞'
        ],
        answerIndex: 2,
        revealTitle: '连续数学 ≠ 离散真机：这就是 Sim-to-Real 的“延迟幽灵”！',
        revealPlain: '算一笔大白话账：速度 2.0 m/s 时，40ms 延迟意味着刹车指令还没送到电机，机器人已经惯性多窜出去了 2.0 × 0.04 = 8 厘米！而当 α=6.0 时，离墙 15 厘米 CBF 仍允许 0.9 m/s 的速度——延迟叠加采样步长，瞬间把安全余量吃光直接撞墙。',
        mathCorner: '连续时间 CBF 要求 ḣ(x) + α·h(x) ≥ 0（此处 h(x) = x_max − x）。在离散采样周期与通信延迟 Δt 下，必须引入最坏前瞻漂移退缩（Margin Tightening）：h_eff = (x_max − x) − max(0, u_ai)·Δt，再用 u ≤ max(0, α·h_eff) 约束。'
      },
      simConfig: {
        defaults: { u_ai: 1.8, alpha: 6.0, delayMs: 40, noiseM: 0.0 },
        missions: [
          { id: 'm1', title: '亲手制造一次“论文安全但真机撞墙”事故', hint: '保持 u_ai ≥ 1.6、α ≥ 5.0、延迟 ≥ 35ms 运行仿真，目击碰撞红灯。' },
          { id: 'm2', title: '高延迟极限调参：不撞墙且逼近目标 ≥ 0.85m', hint: '设 u_ai ≥ 1.5、延迟 ≥ 30ms，调低 α 找到既不碰撞又能靠近目标的甜点。' },
          { id: 'm3', title: '抗传感器噪声鲁棒通关', hint: '把传感器噪声拉到 ≥ 0.02m，调整 α 使最坏最小安全余量 h_min ≥ 0.03m 且无碰撞。' }
        ]
      },
      codeChallenge: {
        title: '修复上线即撞墙的 CBF 安全过滤器（3 处典型工程 Bug）',
        brief: '请修复 `safeCbfControl(x, uAi, xMax, alpha, delaySec)` 函数：\n1) 计算考虑通信延迟后的有效安全余量 `hEff = (xMax - x) - Math.max(0, uAi) * delaySec`；\n2) 计算最大安全前向速度 `uMaxSafe = Math.max(0, alpha * hEff)`（若 `hEff <= 0` 必须立刻刹停到 `0`，绝不能输出正速度）；\n3) 当 `uAi <= uMaxSafe` 时原样放行（尤其注意：负速度倒车退避时绝不能误拦截！）；否则压低为 `uMaxSafe` 并标记 `intervened = true`。',
        fnName: 'safeCbfControl',
        starterCode: `function safeCbfControl(x, uAi, xMax, alpha, delaySec) {
  // ❌ BUG 1: 忘了扣除延迟期间的最坏前冲距离 Math.max(0, uAi) * delaySec
  const hEff = xMax - x;

  // ❌ BUG 2: 当 hEff <= 0 时未做 Math.max(0, ...) 保护，且下方把倒车负速度也错误截断了
  const uMaxSafe = alpha * hEff;

  // ❌ BUG 3: 请修复放行与拦截逻辑，确保负速度退避(uAi < 0)不被误拦截
  const uSafe = Math.min(Math.max(0, uAi), uMaxSafe);
  const intervened = uSafe !== uAi;

  return {
    uSafe: Number(uSafe.toFixed(4)),
    intervened
  };
}`,
        solutionCode: `function safeCbfControl(x, uAi, xMax, alpha, delaySec) {
  // 1. 扣除延迟期间的前冲漂移量（仅向前运动才消耗安全余量）
  const hEff = (xMax - x) - Math.max(0, uAi) * delaySec;

  // 2. 有效余量耗尽时，允许的最大前向速度强制归零
  const uMaxSafe = Math.max(0, alpha * hEff);

  // 3. 安全指令（含倒车退避 uAi < 0）原样放行，危险前向速度压低至 uMaxSafe
  const uSafe = uAi <= uMaxSafe ? uAi : uMaxSafe;
  const intervened = uSafe < uAi - 1e-9;

  return {
    uSafe: Number(uSafe.toFixed(4)),
    intervened
  };
}`,
        pythonRef: `def safe_cbf_control(x: float, u_ai: float, x_max: float = 1.0, alpha: float = 2.0, delay_sec: float = 0.04) -> tuple[float, bool]:
    # 1. 扣除延迟漂移裕度（Sim2Real 离散延迟鲁棒退缩）
    h_eff = (x_max - x) - max(0.0, u_ai) * delay_sec
    # 2. 确定性最大安全前向速度
    u_max_safe = max(0.0, alpha * h_eff)
    # 3. 放行安全前向与任意后退指令，拦截越界前向指令
    if u_ai <= u_max_safe:
        return round(u_ai, 4), False
    return round(u_max_safe, 4), True`,
        hints: [
          'Hint 1（延迟裕度）：把 `const hEff = xMax - x;` 改为 `const hEff = (xMax - x) - Math.max(0, uAi) * delaySec;`。为什么用 `Math.max(0, uAi)`？因为倒车（负速度）是在远离墙面，不会缩小安全距离。',
          'Hint 2（余量耗尽急停）：把 `const uMaxSafe = alpha * hEff;` 改为 `const uMaxSafe = Math.max(0, alpha * hEff);`，这样即使 `hEff` 变成负数，最大允许前向速度也会稳稳锁死在 `0`。',
          'Hint 3（放行倒车退避）：不要用 `Math.max(0, uAi)` 去截断用户的倒车速度！直接写 `const uSafe = uAi <= uMaxSafe ? uAi : uMaxSafe;` 即可。'
        ],
        testCases: [
          { name: '用例 1 · 远离红线安全放行', args: [0.2, 0.8, 1.0, 2.0, 0.0], expected: { uSafe: 0.8, intervened: false }, why: '安全余量充足时 CBF 必须零干扰放行 AI 策略' },
          { name: '用例 2 · 靠近红线平滑限速', args: [0.9, 0.8, 1.0, 2.0, 0.0], expected: { uSafe: 0.2, intervened: true }, why: 'h=0.1m, α=2.0 -> 最大安全速度应精准压低至 0.2m/s' },
          { name: '用例 3 · 50ms 延迟前瞻退缩', args: [0.8, 2.0, 1.0, 2.0, 0.05], expected: { uSafe: 0.2, intervened: true }, why: '扣除 2.0×0.05=0.10m 延迟漂移后 hEff=0.10m -> uSafe=0.2m/s' },
          { name: '用例 4 · 延迟穿透红线强制急停', args: [0.95, 2.0, 1.0, 2.0, 0.05], expected: { uSafe: 0, intervened: true }, why: '0.05m 余量已被 0.10m 延迟漂移吃穿，必须强制刹停输出 0' },
          { name: '用例 5 · 贴墙倒车退避不误拦截', args: [0.98, -0.5, 1.0, 2.0, 0.05], expected: { uSafe: -0.5, intervened: false }, why: '负速度是在远离危险墙面，绝不能被错误拉回 0 导致卡死！' }
        ]
      },
      edgeQuizzes: [
        {
          id: 'cbf_q1',
          question: '产线经理嫌你的机器人靠近料框时太慢影响节拍，要求你把 CBF 参数 α 从 1.5 直接翻倍到 6.0。作为功能安全工程师，你最先必须核查哪项底层硬件指标？',
          options: [
            'A. 视觉大模型的训练数据集大小是否超过 100 万张',
            'B. 执行器最大刹车减速度 a_max 与控制链路最坏通信延迟 Δt_max',
            'C. 机箱涂装是否符合工厂安全警示色标准',
            'D. 只要仿真里没撞墙，直接改成 6.0 部署真机就行'
          ],
          answerIndex: 1,
          veteranTip: 'α 越大，允许机器人在离障碍物更近的地方保持高速，对“一脚刹停的物理减速度能力 + 端到端最坏延迟（WCET）”要求呈指数级变严。盲目调大 α 是 Sim2Real 撞机头号杀手。'
        },
        {
          id: 'cbf_q2',
          question: '如果深度摄像头偶发 ±3cm 的测距噪声，仅靠调整 CBF 参数时，以下哪种做法最符合 ISO 10218 确定性安全思路？',
          options: [
            'A. 把安全红线向内收缩至少 3cm 以上的鲁棒边界（Robust CBF Margin）并叠加冗余激光雷达',
            'B. 把 100 帧测距结果做滑动平均以彻底消除噪声',
            'C. 忽略 3cm 误差，因为正负噪声长期平均等于零'
          ],
          answerIndex: 0,
          veteranTip: '做 100 帧滑动平均会引入巨大相位延迟（反而更容易撞墙！）；“长期平均为零”在安全工程里毫无意义，一次 3cm 负向误判就足以撞碎工件。必须按最坏误差上界做鲁棒裕度退缩！'
        }
      ],
      feynmanPrompt: {
        prompt: '假设你要给刚进实验室的学弟讲明白：为什么“连续时间 CBF 数学证明安全，但放到真机上照样撞墙”？怎么用 1 条核心修正救回来？请用 2–3 句大白话写下你的复述：',
        keywords: ['延迟', '离散', '余量', '刹车', 'α', 'alpha', '保守', '退缩', '倒车'],
        placeholder: '例：连续公式默认指令零延迟瞬间生效，但真机有几十毫秒通信和刹车延迟，α 太大时还没来得及刹就冲过红线了；所以必须提前扣除延迟漂移余量，并在效率与安全裕度间做权衡……'
      }
    },

    {
      id: 'lab-mixed-crit',
      domainId: 'sim2real-safety',
      domainLabel: '战区 A · Sim2Real与功能安全',
      badge: '战区 A · RTOS 实时示波器 + 状态机排错',
      toolName: '实战 02 · 混合关键级隔离（SIL-3 vs QM AI）：为什么急停与视觉大模型绝不能共用 Linux？',
      hook: '亲手在共享内核下注入一次 45ms GC 卡顿，目击安全心跳违约，再用硬件隔离 + 故障锁存拯救系统。',
      estimatedMin: 8,
      simType: 'mixed_crit',
      link: 'https://www.em-technology.co.jp/posts/machine21.html',
      story: '一家初创机器人公司为了省一块 MCU 和开发成本，把 PyTorch 视觉抓取进程和 1kHz 安全急停检测线程全部跑在同一块工业 Linux 工控机上。实验室演示时一切丝滑；直到客户现场连续运行 6 小时后，Python 触发了一次 42ms 的垃圾回收 + 显存碎片整理，安全检测线程被内核调度饿死 42ms——工人触发光栅瞬间，机械臂延迟了 42ms 才断电！这就是欧盟机械法规 2027 强制严查“混合关键级隔离”的血泪背景。',
      predictChallenge: {
        question: '【先下注再验证】假设你把一个偶发 40ms 卡顿的 AI 进程（QM级）与 1kHz 安全监测任务（SIL-3级）放进隔离架构：某瞬间传感器校验和（CRC）闪断了 1 帧（5ms 后恢复正常）。你认为 SIL-3 安全核应该怎么做？',
        options: [
          'A. 既然 5ms 后 CRC 又正常了，自动无缝切回 AI 控制继续干活，避免停线损失',
          'B. 立即切入安全停机并“故障锁存（Latch）”，哪怕传感器随后恢复正常，也必须等待人工确认并显式复位',
          'C. 把这帧坏包丢弃，用上一帧的数据继续喂给 AI 推理'
        ],
        answerIndex: 1,
        revealTitle: '功能安全第一铁律：故障可闪断，安全态绝不可“自己偷偷恢复”！',
        revealPlain: '如果线束松动导致 CRC 间歇性闪断，而你的代码一旦看到下一帧正常就“自动恢复满速运行”，机械臂就会在工人靠近检查时突然暴力抽搐重启！IEC 61508 / ISO 10218 强制要求硬故障必须 Latch（锁存），直到人工排除隐患并按复位键。',
        mathCorner: '混合关键级（Mixed-Criticality）核心三大支柱：① FFI（Freedom from Interference，免于干扰）：通过硬件核隔离/Hypervisor 保证 QM 域崩溃不影响 SIL-3 域；② WCET（Worst-Case Execution Time，最坏执行时间确定性）；③ Fail-Safe Latching（故障安全锁存状态机）。'
      },
      simConfig: {
        defaults: { isolated: false, aiAvgMs: 12, watchdogMs: 20, jitterPct: 25 },
        missions: [
          { id: 'm1', title: '目击共享 Linux 的 FFI 崩塌', hint: '在「❌ 单核共享 Linux」模式下点击「💥 注入 45ms GC 卡顿」，观察红色 WCET 违约计数 > 0。' },
          { id: 'm2', title: '切换隔离架构实现零 WCET 违约接管', hint: '切换到「✅ 混合关键级隔离」，再次注入 45ms GC 卡顿，验证 WCET 违约保持 0 且安全核瞬间接管。' },
          { id: 'm3', title: '触发硬故障并验证安全锁存（Latch）', hint: '点击「📡 注入 CRC 坏包」或「🛑 拍下急停」，观察安全核锁定停机，需点击复位才恢复。' }
        ]
      },
      codeChallenge: {
        title: '修复会“自动瞎重启”且漏检 CRC 的混合关键级仲裁器',
        brief: '请修复 `safetyArbiter(aiLatencyMs, aiCmdVel, estopOk, crcOk, prevLatchedFault)`：\n1) 若 `prevLatchedFault` 为真，必须保持锁存停机：`{ owner: "SIL-3_SAFETY_CORE", vel: 0, state: "LATCHED_SAFE_STOP", latched: true }`；\n2) 若 `!estopOk`，立即硬停并锁存：`state: "STO_HARD_STOP", latched: true`；\n3) 若 `!crcOk`，立即停机并锁存：`state: "CRC_FAULT_STOP", latched: true`；\n4) 若 `aiLatencyMs > 20.0`，触发看门狗超时降级：`state: "WATCHDOG_DEGRADED", latched: false`；\n5) 正常状态下由 `QM_AI_POLICY` 控车，但速度必须限幅在 `[-1.5, 1.5]` 区间内！',
        fnName: 'safetyArbiter',
        starterCode: `function safetyArbiter(aiLatencyMs, aiCmdVel, estopOk, crcOk, prevLatchedFault) {
  const WATCHDOG_LIMIT_MS = 20.0;
  const MAX_VEL = 1.5;

  // ❌ BUG 1: 忘了检查 prevLatchedFault（一旦之前触发硬故障，未经人工复位绝不可自动放行！）

  if (!estopOk) {
    return { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'STO_HARD_STOP', latched: true };
  }

  // ❌ BUG 2: 漏掉了传感器校验和 !crcOk 的拦截与锁存分支（state 应为 'CRC_FAULT_STOP', latched: true）

  if (aiLatencyMs > WATCHDOG_LIMIT_MS) {
    return { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'WATCHDOG_DEGRADED', latched: false };
  }

  // ❌ BUG 3: 未对负向高速倒车做下界限幅（当前仅 Math.min 限制了正向，漏了 -MAX_VEL）
  const safeVel = Math.min(aiCmdVel, MAX_VEL);
  return { owner: 'QM_AI_POLICY', vel: safeVel, state: 'NOMINAL_MONITORED', latched: false };
}`,
        solutionCode: `function safetyArbiter(aiLatencyMs, aiCmdVel, estopOk, crcOk, prevLatchedFault) {
  const WATCHDOG_LIMIT_MS = 20.0;
  const MAX_VEL = 1.5;

  // 1. 故障锁存优先：未经显式人工复位，严禁自动恢复运动
  if (prevLatchedFault) {
    return { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'LATCHED_SAFE_STOP', latched: true };
  }
  // 2. 硬件急停最高优先级
  if (!estopOk) {
    return { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'STO_HARD_STOP', latched: true };
  }
  // 3. 传感器数据 CRC 损坏拦截并锁存
  if (!crcOk) {
    return { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'CRC_FAULT_STOP', latched: true };
  }
  // 4. QM AI 推理看门狗超时降级
  if (aiLatencyMs > WATCHDOG_LIMIT_MS) {
    return { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'WATCHDOG_DEGRADED', latched: false };
  }
  // 5. 正常受监控放行（双向速度安全包线限幅 [-1.5, 1.5]）
  const safeVel = Math.max(-MAX_VEL, Math.min(MAX_VEL, aiCmdVel));
  return { owner: 'QM_AI_POLICY', vel: safeVel, state: 'NOMINAL_MONITORED', latched: false };
}`,
        pythonRef: `def safety_arbiter(ai_latency_ms: float, ai_cmd_vel: float, estop_ok: bool = True, crc_ok: bool = True, prev_latched_fault: bool = False) -> dict:
    WATCHDOG_LIMIT_MS, MAX_VEL = 20.0, 1.5
    if prev_latched_fault:
        return {"owner": "SIL-3_SAFETY_CORE", "vel": 0.0, "state": "LATCHED_SAFE_STOP", "latched": True}
    if not estop_ok:
        return {"owner": "SIL-3_SAFETY_CORE", "vel": 0.0, "state": "STO_HARD_STOP", "latched": True}
    if not crc_ok:
        return {"owner": "SIL-3_SAFETY_CORE", "vel": 0.0, "state": "CRC_FAULT_STOP", "latched": True}
    if ai_latency_ms > WATCHDOG_LIMIT_MS:
        return {"owner": "SIL-3_SAFETY_CORE", "vel": 0.0, "state": "WATCHDOG_DEGRADED", "latched": False}
    safe_vel = max(-MAX_VEL, min(MAX_VEL, ai_cmd_vel))
    return {"owner": "QM_AI_POLICY", "vel": safe_vel, "state": "NOMINAL_MONITORED", "latched": False}`,
        hints: [
          'Hint 1（故障锁存）：在函数最顶部加上 `if (prevLatchedFault) return { owner: \'SIL-3_SAFETY_CORE\', vel: 0, state: \'LATCHED_SAFE_STOP\', latched: true };`。',
          'Hint 2（CRC 坏包校验）：在 `!estopOk` 判断之后加上 `if (!crcOk) return { owner: \'SIL-3_SAFETY_CORE\', vel: 0, state: \'CRC_FAULT_STOP\', latched: true };`。',
          'Hint 3（双向限幅）：将 `Math.min(aiCmdVel, MAX_VEL)` 改为 `Math.max(-MAX_VEL, Math.min(MAX_VEL, aiCmdVel))`。'
        ],
        testCases: [
          { name: '用例 1 · 正常受监控放行', args: [8.5, 1.2, true, true, false], expected: { owner: 'QM_AI_POLICY', vel: 1.2, state: 'NOMINAL_MONITORED', latched: false }, why: '一切正常时交由 AI 策略并放行 1.2 m/s' },
          { name: '用例 2 · AI 反向超速包线限幅', args: [10.0, -2.8, true, true, false], expected: { owner: 'QM_AI_POLICY', vel: -1.5, state: 'NOMINAL_MONITORED', latched: false }, why: '反方向同样不能突破 1.5 m/s 安全速度上限' },
          { name: '用例 3 · Watchdog 推理超时接管', args: [35.0, 1.2, true, true, false], expected: { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'WATCHDOG_DEGRADED', latched: false }, why: '超过 20ms 看门狗红线，SIL-3 核立即剥夺控制权' },
          { name: '用例 4 · 传感器 CRC 损坏锁存停机', args: [9.0, 1.0, true, false, false], expected: { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'CRC_FAULT_STOP', latched: true }, why: '坏数据包必须触发停机且 latched=true' },
          { name: '用例 5 · 故障闪断后严禁偷偷自动恢复', args: [8.0, 1.0, true, true, true], expected: { owner: 'SIL-3_SAFETY_CORE', vel: 0, state: 'LATCHED_SAFE_STOP', latched: true }, why: '即便此刻传感器和延迟都恢复正常，只要 prevLatchedFault=true 就必须保持锁存停机！' }
        ]
      },
      edgeQuizzes: [
        {
          id: 'mc_q1',
          question: '有人提议：“我给 Linux 里的安全进程用 `nice -20` 设成最高优先级，再买个 32 核 CPU，不就能和 AI 大模型共存并通过 SIL-3 认证了吗？”最核心的驳斥理由是？',
          options: [
            'A. 32 核 CPU 功耗太高，工业机箱散热压不住',
            'B. 通用 Linux 内核共享内存总线、页表、中断与驱动锁，无法从硬件/架构上证明“免于干扰（FFI）”与确定性最坏执行时间（WCET）',
            'C. Linux 的 `nice` 命令不支持设为 -20'
          ],
          answerIndex: 1,
          veteranTip: '高优先级不等于免干扰！只要共享同一个通用 OS 内核与非隔离内存/中断路径，AI 进程引发的内核 OOM Killer、DMA 争抢或驱动死锁照样会把安全线程拉下水。必须使用独立安全核（如 Cortex-R52/Zephyr）或经认证的分区 Hypervisor。'
        },
        {
          id: 'mc_q2',
          question: '为什么看门狗超时（WATCHDOG_DEGRADED）通常设计为可控减速（SS1）而非立刻粗暴切电源（STO），而硬件急停拍下有时必须瞬间 STO？',
          options: [
            'A. 因为看门狗超时可能是 AI 临时算力尖峰，受控沿轨减速避免重物惯性飞出；而硬件急停代表人员面临即时物理伤害风险',
            'B. 因为看门狗程序里写不了断电代码',
            'C. 两者完全没有区别，随便选一个即可'
          ],
          answerIndex: 0,
          veteranTip: '机械臂抓着 50kg 工件高速挥动时，如果突然暴力断电（STO），惯性反而可能甩飞工件伤人！理解 STO（安全转矩关闭）与 SS1（安全停车 1：先受控刹停再断力矩）的区别，是工业安全架构师的基本功。'
        }
      ],
      feynmanPrompt: {
        prompt: '请用 2–3 句大白话讲清楚：什么是混合关键级里的“免于干扰（FFI）”，以及为什么硬件故障发生后必须“锁存（Latch）”？',
        keywords: ['隔离', '干扰', 'FFI', 'WCET', '超时', '锁存', '复位', '安全核', '看门狗'],
        placeholder: '例：FFI 就是让不靠谱的 AI 大脑（QM）就算死机卡顿，也绝不会拖垮负责保命的底层安全刹车核（SIL-3）；而故障锁存是为了防止线路闪断后机器人自己突然重启伤人……'
      }
    },

    {
      id: 'lab-hvdc-microgrid',
      domainId: 'aidc-power',
      domainLabel: '战区 B · 算力电力与微网架构',
      badge: '战区 B · 电力电子物理场 + 微网脉冲波形',
      toolName: '实战 03 · 800V HVDC 物理降维 & GPU 脉冲负荷微网储能（GFM BESS）削峰沙盒',
      hook: '把 1MW 机柜插在 48V 上亲眼看母排烧红冒烟，再亲手平抑 100MW 算力集群的毫秒级电网冲击！',
      estimatedMin: 8,
      simType: 'hvdc_microgrid',
      link: 'https://www.tdk-electronics.tdk.com/en/3671624/company/tradeshows-events/pcim/ai-data-center-solutions',
      story: '2026 年下一代液冷 AI 算力机柜单柜功率飙破 1 兆瓦（1,000 kW）——相当于把一整栋小区楼的用电塞进一个衣柜大小的空间！如果你沿用老数据中心的 48V 直流配电，母排上要跑超过 2 万安培的恐怖电流，光铜排就比机柜本身还重，铜损热得能煎牛排；更要命的是，当十万张 GPU 同时结束一轮 AllReduce 通信、功率在几十毫秒内暴涨 35MW 时，外部大电网根本来不及爬坡，直接频率跌穿跳闸！',
      predictChallenge: {
        question: '【先下注再验证】同样给 1MW（1000kW）AI 机柜供电、母排等效电阻同为 2mΩ：如果把直流母线从 48V 升级到 800V HVDC（电压提升 16.67 倍），母排铜损（发热白白浪费的功率）会降为原来的几分之一？',
        options: [
          'A. 约 1/16.7（和电压升幅成线性反比）',
          'B. 约 1/278（按电压升幅的平方断崖式暴降！）',
          'C. 基本不变，因为总功率都是 1MW'
        ],
        answerIndex: 1,
        revealTitle: '第一性物理暴力美学：P_loss = I²R = (P/V)²·R，平方级降维打击！',
        revealPlain: '算一笔吓人的账：48V 供 1MW 时，电流 I = 1,000,000 / 48 ≈ 20,833 A，铜损 = 20833² × 0.002 ≈ 868 kW（还没进芯片就先烧掉快 1 个机柜的电！）；换 800V 后电流骤降至 1,250 A，铜损仅 3.125 kW，暴降整整 277.8 倍！',
        mathCorner: '母排焦耳热损耗 P_loss = I²·R = (P_rack / V_bus)² · R_bus ∝ 1 / V_bus²。而在微网侧，集群毫秒级功率阶跃 ΔP = P_site × step_ratio 超出电网爬坡上限 P_grid_ramp 的缺口，必须由构网型储能（GFM BESS）以虚拟同步机惯量毫秒级顶上，并校核电池倍率 C-rate = P_bess / E_bess。'
      },
      simConfig: {
        defaults: { busVolt: 48, rackKw: 1000, pulseRatio: 35, bessMw: 15, gridRampMw: 10 },
        missions: [
          { id: 'm1', title: '亲眼烧红 48V 母排（理解为何必须淘汰 48V）', hint: '保持 48V 与 1000kW，观察超过 20,000A 电流与 868kW 灾难级铜损警报。' },
          { id: 'm2', title: '切至 800V HVDC 验证 278 倍物理减损', hint: '将直流母线电压调到 800V，见证铜损断崖跌至 3.13kW。' },
          { id: 'm3', title: '构网储能精准削峰（不跳闸且不盲目超配）', hint: '设 GPU 脉冲跳变 45%、电网爬坡 10MW/s，调 BESS 到 35–40MW 后点击「⚡ 触发脉冲冲击」，保持电网频率 ≥ 49.80Hz。' }
        ]
      },
      codeChallenge: {
        title: '修复算错平方铜损与电池 C-rate 的算力电力评估器',
        brief: '请修复 `evaluateAidcPower(rackKw, busVolt, busOhm, siteMw, pulseRatio, gridRampMw, bessEnergyMwh)`：\n1) `iAmp = (rackKw * 1000) / busVolt`；\n2) `copperLossKw = (iAmp * iAmp * busOhm) / 1000`（千万别漏平方！）；\n3) `requiredBessMw = Math.max(0, siteMw * pulseRatio - gridRampMw)`（电网自己扛得住时储能需求应为 0，不可为负！）；\n4) 校核储能放电倍率 `cRate = requiredBessMw / bessEnergyMwh`（若 `requiredBessMw === 0` 则 `cRate = 0`），要求 `cRate <= 4.0` 才算 `bessSafe = true`。',
        fnName: 'evaluateAidcPower',
        starterCode: `function evaluateAidcPower(rackKw, busVolt, busOhm, siteMw, pulseRatio, gridRampMw, bessEnergyMwh) {
  const iAmp = (rackKw * 1000) / busVolt;

  // ❌ BUG 1: 铜损公式忘了电流平方 (写成了 I * R 而不是 I² * R)
  const copperLossKw = (iAmp * busOhm) / 1000;

  // ❌ BUG 2: 当电网爬坡大于脉冲负荷时，会算出负数储能功率！
  const requiredBessMw = siteMw * pulseRatio - gridRampMw;

  // ❌ BUG 3: 放电倍率 C-rate = 功率(MW) / 容量(MWh)，下面写反了！
  const cRate = requiredBessMw === 0 ? 0 : bessEnergyMwh / requiredBessMw;
  const bessSafe = cRate <= 4.0;

  return {
    iAmp: Number(iAmp.toFixed(1)),
    copperLossKw: Number(copperLossKw.toFixed(2)),
    requiredBessMw: Number(requiredBessMw.toFixed(1)),
    bessSafe
  };
}`,
        solutionCode: `function evaluateAidcPower(rackKw, busVolt, busOhm, siteMw, pulseRatio, gridRampMw, bessEnergyMwh) {
  const iAmp = (rackKw * 1000) / busVolt;
  const copperLossKw = (iAmp * iAmp * busOhm) / 1000;
  const requiredBessMw = Math.max(0, siteMw * pulseRatio - gridRampMw);
  const cRate = requiredBessMw === 0 ? 0 : (bessEnergyMwh > 0 ? requiredBessMw / bessEnergyMwh : Infinity);
  const bessSafe = cRate <= 4.0;

  return {
    iAmp: Number(iAmp.toFixed(1)),
    copperLossKw: Number(copperLossKw.toFixed(2)),
    requiredBessMw: Number(requiredBessMw.toFixed(1)),
    bessSafe
  };
}`,
        pythonRef: `def evaluate_aidc_power(rack_kw, bus_volt, bus_ohm, site_mw, pulse_ratio, grid_ramp_mw, bess_energy_mwh):
    i_amp = (rack_kw * 1000.0) / bus_volt
    copper_loss_kw = (i_amp ** 2 * bus_ohm) / 1000.0
    required_bess_mw = max(0.0, site_mw * pulse_ratio - grid_ramp_mw)
    c_rate = 0.0 if required_bess_mw == 0 else (required_bess_mw / bess_energy_mwh if bess_energy_mwh > 0 else float('inf'))
    return {
        "iAmp": round(i_amp, 1),
        "copperLossKw": round(copper_loss_kw, 2),
        "requiredBessMw": round(required_bess_mw, 1),
        "bessSafe": c_rate <= 4.0,
    }`,
        hints: [
          'Hint 1（焦耳定律）：`copperLossKw` 改为 `(iAmp * iAmp * busOhm) / 1000`。',
          'Hint 2（非负储能需求）：`requiredBessMw` 用 `Math.max(0, siteMw * pulseRatio - gridRampMw)` 包裹。',
          'Hint 3（倍率 C-rate）：10MWh 电池输出 40MW 就是 4C（15分钟放完），所以公式是 `requiredBessMw / bessEnergyMwh`（还要防止 `bessEnergyMwh <= 0` 除以 0）。'
        ],
        testCases: [
          { name: '用例 1 · 800V 1MW 常规工况', args: [1000, 800, 0.002, 100, 0.35, 10, 10], expected: { iAmp: 1250, copperLossKw: 3.13, requiredBessMw: 25, bessSafe: true }, why: 'I=1250A, 铜损 3.13kW, 储能 25MW / 10MWh = 2.5C ≤ 4C' },
          { name: '用例 2 · 48V 1MW 灾难铜损验证', args: [1000, 48, 0.002, 100, 0.35, 10, 10], expected: { iAmp: 20833.3, copperLossKw: 868.06, requiredBessMw: 25, bessSafe: true }, why: '48V 下铜损暴涨到 868.06kW，是 800V 的 277.8 倍' },
          { name: '用例 3 · 小脉冲无需储能（防负数）', args: [500, 400, 0.002, 50, 0.15, 10, 5], expected: { iAmp: 1250, copperLossKw: 3.13, requiredBessMw: 0, bessSafe: true }, why: '50×0.15=7.5MW < 电网爬坡 10MW，储能需求必须为 0 而非 -2.5' },
          { name: '用例 4 · 电池容量过小触发倍率超限', args: [1000, 800, 0.002, 100, 0.50, 10, 8], expected: { iAmp: 1250, copperLossKw: 3.13, requiredBessMw: 40, bessSafe: false }, why: '40MW / 8MWh = 5.0C > 4.0C，会触发电芯过热保护跳闸！' },
          { name: '用例 5 · 刚好卡在 4.0C 临界红线', args: [1000, 800, 0.002, 100, 0.50, 10, 10], expected: { iAmp: 1250, copperLossKw: 3.13, requiredBessMw: 40, bessSafe: true }, why: '40MW / 10MWh = 4.0C 刚好过线' }
        ]
      },
      edgeQuizzes: [
        {
          id: 'hvdc_q1',
          question: '既然电压越高铜损越低，为什么 AI 数据中心目前主推 800V HVDC 而不是直接一步到位把机柜母排升到 10,000V（10kV）？',
          options: [
            'A. 因为 10kV 超过绝缘爬电距离、直流拉弧灭弧成本与 1200V SiC 功率半导体器件耐压甜点区，反而让机柜安全体积与成本爆炸',
            'B. 因为超过 800V 后焦耳定律 P=I²R 会失效',
            'C. 因为电力公司禁止数据中心使用高压电'
          ],
          answerIndex: 0,
          veteranTip: '工程永远是物理约束的平衡！1200V 碳化硅（SiC）MOSFET 成熟度极高，800V DC 刚好留出 1.5 倍耐压裕度，同时满足机柜内紧凑绝缘间距与电弧防护要求；中压 10kV 则交给固态变压器（SST）在配电室完成隔离降压。'
        },
        {
          id: 'hvdc_q2',
          question: '传统“跟网型（Grid-Following）”储能逆变器在面对弱电网 + GPU 瞬间 40MW 脉冲冲击时为何容易脱网，必须改用“构网型（Grid-Forming, GFM）”？',
          options: [
            'A. 跟网型储能容量太小，只能存 1 度电',
            'B. 跟网型依赖锁相环（PLL）追踪电网电压相位，大冲击下相位剧烈跌落会引发 PLL 失步脱网；构网型自主建立电压/频率源并提供虚拟惯量',
            'C. 构网型储能不需要电池，只用电容就能供电 10 小时'
          ],
          answerIndex: 1,
          veteranTip: '记住这个核心对比：跟网型是“跟着领舞跳”（电网一晃它先摔倒），构网型是“自己当节拍器稳住全场”，这是表后算力微网（BTM Microgrid）最核心的控制壁垒。'
        }
      ],
      feynmanPrompt: {
        prompt: '用 2–3 句大白话讲清：为什么 1MW AI 机柜必须从 48V 升级到 800V HVDC，以及为什么 GPU 训练集群离不开构网型储能（GFM BESS）？',
        keywords: ['平方', '铜损', '电流', '278', '800V', '脉冲', '爬坡', '惯量', '构网', '频率'],
        placeholder: '例：功率恒定时电压提高 16.7 倍会让电流降到 1/16.7，而铜损按电流平方暴降 278 倍；同时 GPU 集群毫秒级同步脉冲太快，大电网来不及爬坡，必须靠构网型储能瞬间顶上稳住频率……'
      }
    },

    {
      id: 'lab-robot-roi',
      domainId: 'embodied-robotics',
      domainLabel: '战区 C · 具身机器人与工业现场',
      badge: '战区 C · 机械臂空间投影 + ROI 现金流曲线',
      toolName: '实战 04 · 双臂手眼标定误差放大器 + 16 个月工业 ROI 生死线沙盒',
      hook: '拖动目标物体亲眼看 1.5° 标定误差如何把抓取偏歪 2 厘米，再算透工厂老板拍板采购的 16 个月回本生死线！',
      estimatedMin: 8,
      simType: 'robot_roi',
      link: 'https://github.com/openAMRobot',
      story: '很多实验室算法同学拿到工厂第一笔 POC 订单时，常踩两个致命大坑：技术上以为相机外参标定差 1.5°“差不多得了”，结果在 0.9m 臂展外被杠杆放大成 2.4 厘米偏差，夹爪次次抓歪；商业上算 ROI 时只拿“机器人报价 ÷ 两个工人年薪”，忘算每年维保费和 70% 实际稼动率（OEE），嘴上说 12 个月回本，老板一复核变成 24 个月，当场拒单！',
      predictChallenge: {
        question: '【先下注再验证】一台 20 万元的双臂机器人替代双班倒人工（年人工成本 18 万），年维保费 2 万，但因为产线换料与调试，实际有效稼动率 OEE = 75%。它的真实回本周期大约是多少个月？',
        options: [
          'A. 约 13.3 个月（20 ÷ 18 × 12），轻松通过 16 个月红线',
          'B. 约 15.0 个月，刚好压线达标',
          'C. 约 20.9 个月（真实年净收益仅 18×0.75 − 2 = 11.5 万），严重超期拿不到单！'
        ],
        answerIndex: 2,
        revealTitle: '不懂 OEE 和维保折损，你的技术方案在工厂老板眼里就是“亏本买卖”！',
        revealPlain: '算清真实工业账：名义人工省 18 万/年，但产线有 25% 时间在换型、缺料或卡顿（OEE=75%），实际创造的有效替代产出只有 18 × 0.75 = 13.5 万；再扣掉 2 万/年维保与耗材，净现金流仅 11.5 万/年！20 ÷ 11.5 × 12 = 20.9 个月，比拍脑袋算的 13.3 个月足足多出 7.6 个月！',
        mathCorner: '① 手眼误差杠杆：角度标定误差 Δθ（弧度）在目标距离 d 处产生线性位置偏移 Δe ≈ d · Δθ（1.5° ≈ 0.0262 rad，在 d=0.9m 处偏差达 23.6mm！）；② 真实工业回本周期 Payback(月) = Capex / (Labor_annual × OEE − Maint_annual) × 12。'
      },
      simConfig: {
        defaults: { errDeg: 1.5, targetDist: 0.72, targetAngleDeg: 18, capexWan: 20, laborWan: 18, oeePct: 75, maintWan: 2.0 },
        missions: [
          { id: 'm1', title: '目击手眼标定误差的杠杆放大', hint: '将目标距离调至 ≥ 0.75m 且外参角度误差 ≥ 1.5°，看到末端偏差突破 20mm 触发抓取失败。' },
          { id: 'm2', title: '踩中工作空间奇异死区或超臂展拦截', hint: '点击左侧画布把目标拖进内圈死区（<0.20m）或外圈外（>0.85m），观察安全包线拦截。' },
          { id: 'm3', title: '高成本方案逆转：把回本压进 ≤ 16 个月', hint: '在 Capex ≥ 22万 下，优化 OEE（≥ 88%）与双班人工替代，使右侧现金流曲线在 16 个月前冲破 0 轴！' }
        ]
      },
      codeChallenge: {
        title: '修复算反坐标轴、漏检内圈奇异区且虚报 ROI 的工业评估脚本',
        brief: '请修复 `evaluateRobotCell(pCam, capexWan, annualLaborWan, annualMaintWan, oee)`：\n1) 按外参矩阵 `T_base_cam = [[0,0,1,0.20],[-1,0,0,0.05],[0,-1,0,0.65],[0,0,0,1]]` 计算基座 3D 坐标：`xb = pCam[2] + 0.20`, `yb = -pCam[0] + 0.05`, `zb = -pCam[1] + 0.65`；\n2) 计算到基座距离 `dist = Math.hypot(xb, yb, zb)`，必须同时满足 `dist >= 0.20 && dist <= 0.85` 才算 `reachPass = true`；\n3) 计算真实年净收益 `netAnnual = annualLaborWan * oee - annualMaintWan`；若 `netAnnual <= 0` 则 `paybackMonths = Infinity` 且 `roiPass = false`，否则 `paybackMonths = Number(((capexWan / netAnnual) * 12).toFixed(1))` 且 `roiPass = paybackMonths <= 16.0`。',
        fnName: 'evaluateRobotCell',
        starterCode: `function evaluateRobotCell(pCam, capexWan, annualLaborWan, annualMaintWan, oee) {
  // ❌ BUG 1: 忘了相机->基座的旋转矩阵，直接把相机 XYZ 拿来平移了！
  const xb = pCam[0] + 0.20;
  const yb = pCam[1] + 0.05;
  const zb = pCam[2] + 0.65;

  const dist = Math.hypot(xb, yb, zb);
  // ❌ BUG 2: 只检查了最大臂展 <= 0.85，漏掉了基座内圈奇异自碰撞区 >= 0.20
  const reachPass = dist <= 0.85;

  // ❌ BUG 3: 漏乘了有效稼动率 oee，也没扣除年维保费 annualMaintWan（且未处理 <= 0）
  const netAnnual = annualLaborWan;
  const paybackMonths = Number(((capexWan / netAnnual) * 12).toFixed(1));
  const roiPass = paybackMonths <= 16.0;

  return {
    pBase: [Number(xb.toFixed(3)), Number(yb.toFixed(3)), Number(zb.toFixed(3))],
    reachPass,
    paybackMonths,
    roiPass
  };
}`,
        solutionCode: `function evaluateRobotCell(pCam, capexWan, annualLaborWan, annualMaintWan, oee) {
  const xb = pCam[2] + 0.20;
  const yb = -pCam[0] + 0.05;
  const zb = -pCam[1] + 0.65;

  const dist = Math.hypot(xb, yb, zb);
  const reachPass = dist >= 0.20 && dist <= 0.85;

  const netAnnual = annualLaborWan * oee - annualMaintWan;
  const paybackMonths = netAnnual <= 0 ? Infinity : Number(((capexWan / netAnnual) * 12).toFixed(1));
  const roiPass = netAnnual > 0 && paybackMonths <= 16.0;

  return {
    pBase: [Number(xb.toFixed(3)), Number(yb.toFixed(3)), Number(zb.toFixed(3))],
    reachPass,
    paybackMonths,
    roiPass
  };
}`,
        pythonRef: `import math

def evaluate_robot_cell(p_cam, capex_wan, annual_labor_wan, annual_maint_wan, oee):
    xb = p_cam[2] + 0.20
    yb = -p_cam[0] + 0.05
    zb = -p_cam[1] + 0.65
    dist = math.sqrt(xb**2 + yb**2 + zb**2)
    reach_pass = 0.20 <= dist <= 0.85
    net_annual = annual_labor_wan * oee - annual_maint_wan
    if net_annual <= 0:
        payback_months, roi_pass = float("inf"), False
    else:
        payback_months = round((capex_wan / net_annual) * 12.0, 1)
        roi_pass = payback_months <= 16.0
    return {"pBase": [round(xb, 3), round(yb, 3), round(zb, 3)], "reachPass": reach_pass, "paybackMonths": payback_months, "roiPass": roi_pass}`,
        hints: [
          'Hint 1（旋转对齐）：相机的 +Z 光轴对应基座 +X，相机 +X 对应基座 -Y，相机 +Y 对应基座 -Z：`xb = pCam[2] + 0.20; yb = -pCam[0] + 0.05; zb = -pCam[1] + 0.65;`。',
          'Hint 2（双边界臂展校验）：`const reachPass = dist >= 0.20 && dist <= 0.85;`。',
          'Hint 3（真实 ROI）：`const netAnnual = annualLaborWan * oee - annualMaintWan;`；当 `netAnnual <= 0` 时返回 `Infinity` 与 `roiPass = false`。'
        ],
        testCases: [
          { name: '用例 1 · 典型双班达标工位', args: [[0.15, -0.08, 0.25], 18.0, 18.0, 1.8, 0.90], expected: { pBase: [0.45, -0.1, 0.73], reachPass: false, paybackMonths: 15.0, roiPass: true }, why: '注意：dist=sqrt(0.45²+0.1²+0.73²)=0.863m > 0.85m 刚好超臂展被拦截！ROI=15.0m 达标' },
          { name: '用例 2 · 舒适工作空间 + ROI 达标', args: [[0.10, 0.25, 0.30], 18.0, 18.0, 1.8, 0.90], expected: { pBase: [0.5, -0.05, 0.4], reachPass: true, paybackMonths: 15.0, roiPass: true }, why: 'dist=0.642m 在 [0.20, 0.85] 内且 15 个月回本' },
          { name: '用例 3 · 踩中基座内圈奇异死区', args: [[0.05, 0.60, -0.15], 16.0, 16.0, 1.5, 0.90], expected: { pBase: [0.05, 0, 0.05], reachPass: false, paybackMonths: 14.9, roiPass: true }, why: 'dist=0.071m < 0.20m，落入基座自碰撞/奇异死区必须拦截' },
          { name: '用例 4 · OEE 暴跌导致回本超期', args: [[0.10, 0.25, 0.30], 20.0, 18.0, 2.0, 0.75], expected: { pBase: [0.5, -0.05, 0.4], reachPass: true, paybackMonths: 20.9, roiPass: false }, why: '净收益仅 11.5万/年，回本拉长至 20.9 个月无法拿单' },
          { name: '用例 5 · 维保吃光收益（防负数回本！）', args: [[0.10, 0.25, 0.30], 18.0, 5.0, 4.0, 0.60], expected: { pBase: [0.5, -0.05, 0.4], reachPass: true, paybackMonths: Infinity, roiPass: false }, why: '5×0.6 - 4 = -1万/年，越用越亏，回本周期必须为 Infinity 而非负月数！' }
        ]
      },
      edgeQuizzes: [
        {
          id: 'roi_q1',
          question: '为什么在产线自动化里，“把机器人本体硬件砍价 2 万元”有时反而不如“把产线 OEE（稼动率）从 72% 提升到 90%”更划算？',
          options: [
            'A. 因为 OEE 提升会每年持续放大净现金流分母，不仅大幅缩短回本周期，还减少了工厂停线缺料的隐性损失',
            'B. 因为机器人硬件价格不计入 Capex',
            'C. 因为 OEE 越高，机械臂的维保费用就自动归零'
          ],
          answerIndex: 0,
          veteranTip: '硬件降价是一次性微调，而稳定可靠的防卡料设计、快换治具与自动异常恢复带来的 OEE 提升，是每年复利放大的现金流引擎。这正是顶级工业集成商靠“稳定性”赚高毛利的秘密。'
        },
        {
          id: 'roi_q2',
          question: '为什么 2027 年工业现场落地速度最快的是“轮式底盘 + 升降双臂”而非“高难度动态双足行走人形”？',
          options: [
            'A. 工厂地面普遍平整，轮式底盘能耗低、静态零抖动（保证手眼标定精度）且故障率低，最容易在 16 个月内跑通 ROI',
            'B. 因为双足人形不能安装任何 3D 深度相机',
            'C. 因为所有国家法规都禁止双足机器人进入工厂'
          ],
          answerIndex: 0,
          veteranTip: '双足站立时的微小姿态晃动会直接叠加到相机外参误差 Δθ 上，放大末端操作失败率并消耗大量电池电量。工业现场不为“炫技”买单，只为“高 OEE + 低误差 + 16 个月回本”买单。'
        }
      ],
      feynmanPrompt: {
        prompt: '请用 2–3 句大白话总结：为什么工厂落地不能只看“实验室抓得准”或“裸机便宜”，而必须同时盯紧手眼误差放大、工作空间奇异区和 OEE 净回本周期？',
        keywords: ['误差', '杠杆', '奇异', '臂展', 'OEE', '维保', '16', '回本', 'ROI'],
        placeholder: '例：1.5° 外参误差在远端会被臂展放大成几厘米抓空，且靠近基座的奇异区也必须拦截；算商业账更不能忽略 OEE 折损和维保费，否则看似 13 个月回本的项目实际要亏 20 个月……'
      }
    },

    {
      id: 'lab-llm-memory',
      domainId: 'llm-memory',
      domainLabel: 'AI 底层 · 大模型与显存物理边界',
      badge: 'AI 底层必修 · VRAM 显存解剖 + 带宽屋顶线',
      toolName: '实战 05 · 大模型推理显存解剖台：为什么 14GB 权重的 7B 模型会在 24GB 显卡上直接 OOM？',
      hook: '彻底打破“参数 × 2 = 显存”的初学者幻觉——亲手把 24GB 显卡撑爆，再用 GQA + INT4 + FP8 KV 把 14B 塞进去！',
      estimatedMin: 8,
      simType: 'llm_memory',
      link: 'https://github.com/vllm-project/vllm',
      story: '你买了一张 24GB 的 RTX 4090，心想：“7B 模型 FP16 权重只有 7 × 2 = 14GB，还剩 10GB 显存，开 8 个并发跑 16K 长上下文肯定稳稳的！”结果服务一上线，第 1 个请求还没吐完，终端瞬间抛出刺眼的 `CUDA out of memory`！更让你困惑的是：把显卡算力换成翻倍的高端卡，单用户生成速度（tokens/s）却几乎没快多少——因为大模型推理真正的物理天花板，是显存容量与显存带宽墙！',
      predictChallenge: {
        question: '【先下注再验证】一个标准 7B 模型（32 层、32 个注意力头、每头维度 128），使用传统多头注意力（MHA）+ FP16 精度，当开启 Batch = 4、Context = 16,384（16K）时，光 KV Cache 就会吃掉多少显存？',
        options: [
          'A. 大约 1–2 GB，跟 14GB 模型权重比可以忽略不计',
          'B. 大约 6 GB，加上 14GB 权重刚好 20GB，24GB 显卡还能轻松扛住',
          'C. 高达约 34.4 GB（超过权重本身的 2.4 倍！），24GB 显卡当场炸成 CUDA OOM！'
        ],
        answerIndex: 2,
        revealTitle: 'KV Cache 才是隐藏的显存吞金兽！不懂 GQA / 量化 / 带宽墙，根本做不了大模型部署！',
        revealPlain: '算一笔吓一跳的账：每个 Token 在每一层都要存 K 和 V 两份向量（×2），32 层 × 32 头 × 128 维 × 2(K/V) × 2字节(FP16) = 524,288 字节/Token（0.52 MB/Token！）。16K 上下文 × 4 并发 = 65,536 个 Token → 光 KV Cache 就吃掉 34.4 GB！这就是现代开源模型（Llama 3 / Qwen / DeepSeek）全部抛弃 MHA、转向 GQA（8 组 KV 头，直接省 4 倍！）与 MLA 的物理原因。',
        mathCorner: '① 权重体积 W_GB = Params_B × (weight_bits / 8)；② KV Cache 体积 = 2 × L × n_kv_heads × d_head × SeqLen × Batch × (kv_bits / 8) / 10⁹；③ Decode 阶段每生成一个 Token 都要把整个权重 + KV Cache 从显存搬运一次到计算单元，因此单路理论最高吞吐受限于“显存带宽屋顶线”：TPS_max ≈ Bandwidth(GB/s) / (W_GB + KV_GB)！'
      },
      simConfig: {
        defaults: { paramsB: 7, weightBits: 16, kvBits: 16, attnMode: 'MHA', seqK: 16, batch: 4, gpuKey: '4090' },
        missions: [
          { id: 'm1', title: '亲手用 KV Cache 炸穿 24GB 显卡', hint: '选 RTX 4090 (24GB)、7B FP16 + MHA，拉高并发/上下文至总显存冲破 24GB 触发 💥 CUDA OOM。' },
          { id: 'm2', title: '极限边缘部署：24GB 显卡塞进 14B + 16K × 2 并发', hint: '在 RTX 4090 (24GB) 上选择 14B、Seq ≥ 16K、Batch ≥ 2，组合 INT4 + GQA-8/MLA + FP8 KV 使显存安全余量 ≥ 2GB！' },
          { id: 'm3', title: '亲眼验证 Decode 带宽屋顶线（INT4 提速 3×+）', hint: '对比 14B 在 FP16 vs INT4 下的理论单路吐字速度（tok/s），体会为什么量化能成倍提速。' }
        ]
      },
      codeChallenge: {
        title: '修复漏算 V 矩阵、搞混 bit/byte 且漏看带宽瓶颈的 LLM 显存评估器',
        brief: '请修复 `estimateLlmInference(paramsB, weightBits, numLayers, numKvHeads, headDim, seqLen, batchSize, kvBits, vramGb, bandwidthGbs)`：\n1) 权重显存（GB）：`weightGb = paramsB * (weightBits / 8)`；\n2) KV Cache 显存（GB，十进制 1e9）：`kvCacheGb = (2 * numLayers * numKvHeads * headDim * seqLen * batchSize * (kvBits / 8)) / 1e9`（千万别忘了乘以 2 代表 K 和 V！）；\n3) 总显存含 1.2GB CUDA 运行时开销：`totalGb = weightGb + kvCacheGb + 1.2`，判定 `oom = totalGb > vramGb`；\n4) 计算单路 Decode 带宽屋顶线速度：`maxTokPerSec = Math.round(bandwidthGbs / (weightGb + kvCacheGb))`。',
        fnName: 'estimateLlmInference',
        starterCode: `function estimateLlmInference(paramsB, weightBits, numLayers, numKvHeads, headDim, seqLen, batchSize, kvBits, vramGb, bandwidthGbs) {
  // ❌ BUG 1: 误把 bit 除以 16（把 1 byte = 8 bit 记错了！）
  const weightGb = paramsB * (weightBits / 16);

  // ❌ BUG 2: KV Cache 忘了乘以 2（K 和 V 各存一份！），少算了一半显存！
  const kvCacheGb = (numLayers * numKvHeads * headDim * seqLen * batchSize * (kvBits / 8)) / 1e9;

  // ❌ BUG 3: 忘了加上 1.2GB CUDA 运行时与激活开销，且屋顶线速度只除了 weightGb 忘了加上 kvCacheGb
  const totalGb = weightGb + kvCacheGb;
  const oom = totalGb > vramGb;
  const maxTokPerSec = Math.round(bandwidthGbs / weightGb);

  return {
    weightGb: Number(weightGb.toFixed(2)),
    kvCacheGb: Number(kvCacheGb.toFixed(2)),
    totalGb: Number(totalGb.toFixed(2)),
    oom,
    maxTokPerSec
  };
}`,
        solutionCode: `function estimateLlmInference(paramsB, weightBits, numLayers, numKvHeads, headDim, seqLen, batchSize, kvBits, vramGb, bandwidthGbs) {
  const weightGb = paramsB * (weightBits / 8);
  const kvCacheGb = (2 * numLayers * numKvHeads * headDim * seqLen * batchSize * (kvBits / 8)) / 1e9;
  const totalGb = weightGb + kvCacheGb + 1.2;
  const oom = totalGb > vramGb;
  const maxTokPerSec = Math.round(bandwidthGbs / (weightGb + kvCacheGb));

  return {
    weightGb: Number(weightGb.toFixed(2)),
    kvCacheGb: Number(kvCacheGb.toFixed(2)),
    totalGb: Number(totalGb.toFixed(2)),
    oom,
    maxTokPerSec
  };
}`,
        pythonRef: `def estimate_llm_inference(params_b, weight_bits, num_layers, num_kv_heads, head_dim, seq_len, batch_size, kv_bits, vram_gb, bandwidth_gbs):
    weight_gb = params_b * (weight_bits / 8.0)
    kv_cache_gb = (2 * num_layers * num_kv_heads * head_dim * seq_len * batch_size * (kv_bits / 8.0)) / 1e9
    total_gb = weight_gb + kv_cache_gb + 1.2
    oom = total_gb > vram_gb
    max_tok_per_sec = round(bandwidth_gbs / (weight_gb + kv_cache_gb))
    return {
        "weightGb": round(weight_gb, 2),
        "kvCacheGb": round(kv_cache_gb, 2),
        "totalGb": round(total_gb, 2),
        "oom": oom,
        "maxTokPerSec": max_tok_per_sec,
    }`,
        hints: [
          'Hint 1（bit 到 byte）：1 字节 = 8 比特，所以 `weightGb = paramsB * (weightBits / 8)`。',
          'Hint 2（K 与 V 两份张量）：KV Cache 分子最前面必须乘上 `2 *`。',
          'Hint 3（运行时开销与完整搬运量）：`totalGb = weightGb + kvCacheGb + 1.2`；Decode 每步既要读权重也要读全部 KV Cache，所以 `maxTokPerSec = Math.round(bandwidthGbs / (weightGb + kvCacheGb))`。'
        ],
        testCases: [
          { name: '用例 1 · 7B FP16 MHA 4并发16K 炸穿 24GB', args: [7, 16, 32, 32, 128, 16384, 4, 16, 24, 1008], expected: { weightGb: 14, kvCacheGb: 34.36, totalGb: 49.56, oom: true, maxTokPerSec: 21 }, why: '权重 14GB + KV 34.36GB + 1.2GB = 49.56GB -> 24GB 卡当场 OOM！' },
          { name: '用例 2 · 切换 GQA-8 + INT4 瞬间复活', args: [7, 4, 32, 8, 128, 16384, 4, 16, 24, 1008], expected: { weightGb: 3.5, kvCacheGb: 8.59, totalGb: 13.29, oom: false, maxTokPerSec: 83 }, why: '总显存暴降到 13.29GB，带宽屋顶线速度从 21 飙到 83 tok/s！' },
          { name: '用例 3 · 14B INT4 + FP8 KV 塞进 4090', args: [14, 4, 40, 8, 128, 16384, 2, 8, 24, 1008], expected: { weightGb: 7, kvCacheGb: 2.68, totalGb: 10.88, oom: false, maxTokPerSec: 104 }, why: 'FP8 KV 再砍半，14B 也能在 24GB 卡上跑出 104 tok/s 理论上限' },
          { name: '用例 4 · 刚好被 1.2GB 运行时开销压爆 OOM', args: [14, 8, 40, 8, 128, 32768, 2, 16, 24, 1008], expected: { weightGb: 14, kvCacheGb: 10.74, totalGb: 25.94, oom: true, maxTokPerSec: 41 }, why: '24.74GB+1.2GB=25.94GB > 24GB，忽略开销的估算会线上崩溃' },
          { name: '用例 5 · A100 80GB (2039 GB/s) 70B INT4', args: [70, 4, 80, 8, 128, 8192, 1, 16, 80, 2039], expected: { weightGb: 35, kvCacheGb: 2.68, totalGb: 38.88, oom: false, maxTokPerSec: 54 }, why: '70B INT4 权重 35GB，A100 2039GB/s 带宽下理论上限 54 tok/s' }
        ]
      },
      edgeQuizzes: [
        {
          id: 'llm_q1',
          question: '为什么在单用户对话（Batch = 1）的 Decode（逐字吐出）阶段，把大模型从 FP16 量化到 INT4（权重体积缩小 4 倍），生成速度往往也能飙升 2.5–3.5 倍？',
          options: [
            'A. 因为 INT4 乘法器在 GPU 上只占 1/4 面积，GPU 算力直接翻了 4 倍',
            'B. 因为单路 Decode 是“显存带宽受限（Memory-Bandwidth Bound）”，每吐 1 个字都要把整份权重从显存搬进芯片，权重变小 4 倍搬运时间就骤减',
            'C. 因为 INT4 量化会让模型自动跳过 75% 的 Transformer 层'
          ],
          answerIndex: 1,
          veteranTip: '这是区分“调包侠”和“AI 系统工程师”的分水岭！Prefill（读入长提示词）是算力受限（Compute-Bound），而 Decode（逐字生成）是显存带宽受限（Memory-Bound）。搬运数据的字节数直接决定你的吐字速度！'
        },
        {
          id: 'llm_q2',
          question: '如果要在机器人板载 Jetson Orin（64GB 统一内存、带宽仅 204 GB/s）上部署 7B 具身视觉-语言-动作（VLA）模型并要求 ≥ 15Hz 控制频率，以下哪条架构决策最关键？',
          options: [
            'A. 把模型量化到 INT4/FP8 并严格限制上下文窗口长度，因为 204GB/s 带宽跑 14GB FP16 权重每步仅搬运就要 ~68ms（最高 14 tok/s）',
            'B. 把上下文开到 128K 让机器人记住过去一周的所有画面',
            'C. 只要把 CPU 频率超频到 5GHz 就能突破显存带宽限制'
          ],
          answerIndex: 0,
          veteranTip: '看！大模型显存物理公式和具身机器人（战区 A/C）瞬间打通了！Jetson Orin 204 GB/s ÷ 14 GB ≈ 14.5 Hz，还没算视觉编码和动作头就已经撞上内存带宽墙！必须靠 INT4 量化 + 异步分层频率（慢脑 VLA + 快脑 1kHz 控制核）落地。'
        }
      ],
      feynmanPrompt: {
        prompt: '请用 2–3 句大白话讲明白：为什么大模型推理常常不是被算力卡死而是被显存/带宽卡死？GQA 和 INT4 分别救了什么？',
        keywords: ['KV', '带宽', '搬运', 'GQA', 'INT4', '量化', 'OOM', 'Decode', '权重'],
        placeholder: '例：权重之外还有随并发和上下文线性暴涨的 KV Cache，传统 MHA 极易撑爆显存，GQA 共享 KV 头直接把 KV 压小几倍；而逐字生成阶段瓶颈在于每次都要把权重从显存搬一遍，所以 INT4 压缩体积后不仅省显存还能成倍提速……'
      }
    }
  ];

  // ==================== ENGINE STATE ====================
  let engineState = {
    activeLabId: FLAGSHIP_LABS[0].id,
    activeStage: 1, // 1..5
    domainFilter: 'all', // 'all' | 'sim2real-safety' | 'aidc-power' | 'embodied-robotics' | 'llm-memory' | 'daily' | 'bookmarked' | 'due'
    simParams: {},       // per labId
    simMissionsDone: {}, // { [labId]: { [missionId]: true } }
    codeDrafts: {},      // { [labId]: string }
    codeResults: {},     // { [labId]: { allPassed, error, cases: [] } }
    hintLevel: {},       // { [labId]: 0..3 }
    showSolution: {},    // { [labId]: bool }
    showPythonRef: {},   // { [labId]: bool }
    mastery: {}          // persisted: { [labId]: { predictPick, predictDone, simDone, codePassed, quizAnswers: {}, feynmanText, completedAt, nextReviewAt, reviewCount } }
  };

  let animFrameId = null;
  let mcSimRuntime = null; // live state for mixed-criticality oscilloscope
  let hvdcSimRuntime = { pulseTime: -1, lastMinFreq: 50.0 };

  function loadMastery() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_MASTERY) || '{}');
      engineState.mastery = raw && typeof raw === 'object' ? raw : {};
    } catch (e) {
      engineState.mastery = {};
    }
  }

  function saveMastery() {
    try {
      localStorage.setItem(STORAGE_KEY_MASTERY, JSON.stringify(engineState.mastery));
    } catch (e) {}
  }

  function getLabMastery(labId) {
    if (!engineState.mastery[labId]) {
      engineState.mastery[labId] = {
        predictPick: null,
        predictDone: false,
        simMissions: {},
        simDone: false,
        codePassed: false,
        quizAnswers: {},
        feynmanText: '',
        completedAt: null,
        nextReviewAt: null,
        reviewCount: 0
      };
    }
    return engineState.mastery[labId];
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== UPGRADE DAILY JSON WORKSHOPS SEAMLESSLY ====================
  function upgradeDailyWorkshop(w, idx) {
    if (!w) return null;
    // If the daily workshop already links to one of our 5 flagship simTypes AND has full 5-stage fields, use directly!
    if (w.predictChallenge && w.codeChallenge && w.edgeQuizzes) {
      return {
        ...w,
        isDaily: true,
        domainLabel: w.domainLabel || w.tag || '今日同步微实验'
      };
    }
    // Otherwise gracefully upgrade legacy daily workshop JSON (from older daily_briefing.json) into a genuine interactive lab!
    const textBlob = `${w.toolName || ''} ${w.problem || ''} ${w.analogy || ''}`.toLowerCase();
    let inferredSim = 'generic_param';
    if (textBlob.includes('cbf') || textBlob.includes('障碍函数')) inferredSim = 'cbf';
    else if (textBlob.includes('sil-3') || textBlob.includes('混合关键') || textBlob.includes('看门狗')) inferredSim = 'mixed_crit';
    else if (textBlob.includes('800v') || textBlob.includes('hvdc') || textBlob.includes('储能')) inferredSim = 'hvdc_microgrid';
    else if (textBlob.includes('roi') || textBlob.includes('手眼') || textBlob.includes('openamrobot')) inferredSim = 'robot_roi';
    else if (textBlob.includes('kv') || textBlob.includes('显存') || textBlob.includes('vram')) inferredSim = 'llm_memory';

    // If it mirrors one of the flagship sims, inherit its rich interactive simulator + code challenge while keeping today's context!
    const matchingFlagship = FLAGSHIP_LABS.find(f => f.simType === inferredSim);
    if (matchingFlagship) {
      return {
        ...matchingFlagship,
        id: w.id || `daily_${idx + 1}`,
        toolName: w.toolName || matchingFlagship.toolName,
        tag: w.tag || matchingFlagship.badge,
        badge: `${w.tag || matchingFlagship.badge} · 今日早报同步`,
        link: w.link || matchingFlagship.link,
        isDaily: true
      };
    }

    // Pure generic upgrade for brand-new unseen daily topics
    const legacyQuiz = w.quiz && Array.isArray(w.quiz.options) ? [{
      id: `${w.id || idx}_q1`,
      question: w.quiz.question,
      options: w.quiz.options,
      answerIndex: Number(w.quiz.answerIndex || 0),
      veteranTip: w.quiz.explanation || '紧扣第一性物理约束与最坏边界条件做工程决策。'
    }] : [];

    return {
      id: w.id || `daily_${idx + 1}`,
      domainId: w.domainId || 'sim2real-safety',
      domainLabel: w.tag || '今日热点微实验',
      badge: `${w.tag || '今日同步'} · 交互升级版`,
      toolName: w.toolName || `今日微实验 ${idx + 1}`,
      hook: w.problem || '结合今日前沿动态的参数敏感度与边界验证实验。',
      estimatedMin: 6,
      simType: 'generic_param',
      link: w.link || '#',
      isDaily: true,
      story: `${w.problem || ''} ${w.analogy || ''}`,
      predictChallenge: {
        question: (legacyQuiz[0] && legacyQuiz[0].question) || '【先下注再验证】当核心控制/系统参数向激进方向翻倍时，系统通常会率先触碰哪类工程红线？',
        options: (legacyQuiz[0] && legacyQuiz[0].options) || [
          'A. 效率提升的同时，安全裕度/稳定性/成本约束迅速收紧，需寻找帕累托甜点区',
          'B. 性能无限线性增长，没有任何物理或经济约束',
          'C. 参数变化不会对系统产生任何影响'
        ],
        answerIndex: (legacyQuiz[0] && legacyQuiz[0].answerIndex) || 0,
        revealTitle: '工程系统没有免费午餐：先找边界拐点，再谈优化！',
        revealPlain: (legacyQuiz[0] && legacyQuiz[0].veteranTip) || w.analogy || '通过交互调参观察指标拐点与红线触发条件。',
        mathCorner: w.analogy || ''
      },
      simConfig: {
        defaults: { gain: 2.0, load: 60, margin: 20 },
        missions: [
          { id: 'm1', title: '触发过载/红线告警，找到系统崩溃临界点', hint: '拉高负载或激进增益，观察安全余量跌破 0。' },
          { id: 'm2', title: '找到安全且高效的帕累托工作点', hint: '将负载维持 ≥ 70% 且保持安全余量 ≥ 15%。' }
        ]
      },
      codeChallenge: {
        title: '动手改造边界护栏函数（拒绝被动复制运行）',
        brief: '编写一个通用安全限幅与裕度校验函数 `guardCheck(value, limit, marginRatio)`：计算 `safeLimit = limit * (1 - marginRatio)`；返回 `{ clamped: Number(Math.min(value, safeLimit).toFixed(3)), triggered: value > safeLimit }`。',
        fnName: 'guardCheck',
        starterCode: `function guardCheck(value, limit, marginRatio) {
  // ❌ BUG: 忘了按 marginRatio 收缩安全上限
  const safeLimit = limit;
  const clamped = Math.min(value, safeLimit);
  return { clamped: Number(clamped.toFixed(3)), triggered: value > safeLimit };
}`,
        solutionCode: `function guardCheck(value, limit, marginRatio) {
  const safeLimit = limit * (1 - marginRatio);
  const clamped = Math.min(value, safeLimit);
  return { clamped: Number(clamped.toFixed(3)), triggered: value > safeLimit };
}`,
        pythonRef: w.copyText || '# 今日原始参考脚本',
        hints: [
          'Hint 1：`safeLimit = limit * (1 - marginRatio)`。',
          'Hint 2：其余比较与截断逻辑保持不变即可通过全部 3 组测试。'
        ],
        testCases: [
          { name: '用例 1 · 安全裕度内放行', args: [70, 100, 0.2], expected: { clamped: 70, triggered: false }, why: '有效上限为 80，70 未超限' },
          { name: '用例 2 · 触发裕度保护拦截', args: [92, 100, 0.2], expected: { clamped: 80, triggered: true }, why: '92 > 80，必须压回 80 并标记 triggered=true' },
          { name: '用例 3 · 零裕度贴边放行', args: [50, 50, 0.0], expected: { clamped: 50, triggered: false }, why: '刚好等于边界不触发超限' }
        ]
      },
      edgeQuizzes: legacyQuiz.length ? legacyQuiz : [{
        id: `${w.id || idx}_edge`,
        question: '在将该前沿技术迁入真实产线前，最优先需要验证的是？',
        options: ['A. 最坏边界工况下的失败降级机制与量化 ROI', 'B. 演示 PPT 的动画特效', 'C. 只在理想实验室数据上跑通一次'],
        answerIndex: 0,
        veteranTip: '工业落地的核心永远是“最坏边界兜底 + 可算清的经济账”。'
      }],
      feynmanPrompt: {
        prompt: '用 2 句话写下你对本实验核心机制与边界权衡的理解：',
        keywords: ['边界', '安全', '效率', '成本', '延迟', '权衡', '降级'],
        placeholder: '写下核心因果链与工程红线……'
      }
    };
  }

  function getAllLabs(hostCtx) {
    const labs = [...FLAGSHIP_LABS];
    const dailyRaw = (hostCtx && Array.isArray(hostCtx.getDailyWorkshops && hostCtx.getDailyWorkshops()))
      ? hostCtx.getDailyWorkshops()
      : [];
    // Attach genuinely novel daily workshops that aren't duplicates of the 4 industrial flagship labs
    dailyRaw.forEach((w, idx) => {
      const upgraded = upgradeDailyWorkshop(w, idx);
      if (!upgraded) return;
      const isDuplicateFlagship = FLAGSHIP_LABS.some(f => f.simType === upgraded.simType && f.simType !== 'generic_param');
      if (!isDuplicateFlagship) {
        labs.push(upgraded);
      } else {
        // Attach today's fresh source link/tag onto the matching flagship lab so daily news stays tightly linked!
        const target = labs.find(f => f.simType === upgraded.simType);
        if (target && w.link) target.dailyLink = w.link;
      }
    });
    return labs;
  }

  function computeLabStageFlags(lab) {
    const m = getLabMastery(lab.id);
    const s1 = !!m.predictDone;
    const totalMissions = (lab.simConfig && lab.simConfig.missions ? lab.simConfig.missions.length : 1);
    const doneMissions = Object.values(m.simMissions || {}).filter(Boolean).length;
    const s2 = doneMissions >= Math.min(2, totalMissions); // Completing >=2 missions unlocks stage 2 badge (all 3 = perfection)
    const s3 = !!m.codePassed;
    const quizzes = lab.edgeQuizzes || [];
    const passedQuizzes = quizzes.filter(q => m.quizAnswers && Number(m.quizAnswers[q.id]) === Number(q.answerIndex)).length;
    const s4 = quizzes.length > 0 ? passedQuizzes === quizzes.length : true;
    const s5 = !!(m.feynmanText && m.feynmanText.trim().length >= 18 && m.completedAt);
    const count = [s1, s2, s3, s4, s5].filter(Boolean).length;
    let level = 'L0 未启';
    if (count === 5) level = 'L3 费曼精通';
    else if (s3) level = 'L2 排错通关';
    else if (s1 || s2) level = 'L1 建立体感';
    const isDue = !!(m.nextReviewAt && Date.now() >= m.nextReviewAt);
    return { s1, s2, s3, s4, s5, count, level, doneMissions, totalMissions, passedQuizzes, totalQuizzes: quizzes.length, isDue };
  }

  // ==================== SANDBOXED LIVE CODE JUDGE ====================
  function deepEqual(a, b) {
    if (a === b) return true;
    if (typeof a === 'number' && typeof b === 'number') {
      if (!Number.isFinite(a) && !Number.isFinite(b)) return a === b;
      return Math.abs(a - b) <= 1e-2;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      return a.every((v, i) => deepEqual(v, b[i]));
    }
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const ka = Object.keys(a);
      const kb = Object.keys(b);
      if (ka.length !== kb.length) return false;
      return ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
    }
    return false;
  }

  function runCodeJudge(lab, userCode) {
    const ch = lab.codeChallenge;
    if (!ch) return { allPassed: false, error: '无代码题目', cases: [] };
    // Basic guard against obvious unsafe browser globals inside snippet
    const forbidden = /\b(window|document|localStorage|fetch|XMLHttpRequest|eval|Function|importScripts|globalThis)\b/;
    if (forbidden.test(userCode)) {
      return { allPassed: false, error: '安全沙盒拦截：靶场代码仅允许编写纯算法与数学逻辑，请勿访问浏览器全局对象。', cases: [] };
    }
    let fn;
    try {
      const factory = new Function('"use strict";\n' + userCode + `\nreturn typeof ${ch.fnName} === "function" ? ${ch.fnName} : null;`);
      fn = factory();
      if (typeof fn !== 'function') {
        return { allPassed: false, error: `未找到函数 \`${ch.fnName}\`，请勿修改函数名。`, cases: [] };
      }
    } catch (err) {
      return { allPassed: false, error: `语法错误：${err.message}`, cases: [] };
    }

    const results = ch.testCases.map(tc => {
      try {
        const clonedArgs = JSON.parse(JSON.stringify(tc.args));
        const actual = fn(...clonedArgs);
        const passed = deepEqual(actual, tc.expected);
        return {
          name: tc.name,
          args: tc.args,
          expected: tc.expected,
          actual,
          passed,
          why: tc.why,
          err: null
        };
      } catch (err) {
        return {
          name: tc.name,
          args: tc.args,
          expected: tc.expected,
          actual: null,
          passed: false,
          why: tc.why,
          err: err.message
        };
      }
    });

    const allPassed = results.length > 0 && results.every(r => r.passed);
    return { allPassed, error: null, cases: results };
  }

  // ==================== THEME HELPER FOR CANVAS ====================
  function getCanvasPalette() {
    const isDark = document.documentElement.classList.contains('dark');
    return {
      isDark,
      bg: isDark ? '#1D1814' : '#FFFDF9',
      panel: isDark ? '#27201B' : '#F6F0E8',
      grid: isDark ? 'rgba(214,188,160,0.11)' : 'rgba(120,96,74,0.12)',
      text: isDark ? '#F4EDE4' : '#241E1A',
      muted: isDark ? '#A59586' : '#736559',
      amber: isDark ? '#FBBF24' : '#D97706',
      copper: isDark ? '#FB923C' : '#C86D3B',
      teal: isDark ? '#2DD4BF' : '#0F766E',
      danger: isDark ? '#FB7185' : '#DC2626',
      safeFill: isDark ? 'rgba(45,212,191,0.16)' : 'rgba(15,118,110,0.13)',
      dangerFill: isDark ? 'rgba(251,113,133,0.18)' : 'rgba(220,38,38,0.13)',
      amberFill: isDark ? 'rgba(251,191,36,0.18)' : 'rgba(217,119,6,0.15)'
    };
  }

  function setupHiDPICanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width || 640));
    const h = Math.max(220, Math.floor(rect.height || 300));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // ==================== SIMULATOR 1: CBF DISCRETE DELAY PHYSICS ====================
  function simulateCbfTrajectory(params) {
    const xMax = 1.0;
    const dt = 0.005; // 5ms physics step
    const totalT = 2.6;
    const steps = Math.floor(totalT / dt);
    const delaySteps = Math.round((params.delayMs / 1000) / dt);
    const cmdQueue = new Array(delaySteps + 1).fill(0);

    let x = 0.0;
    let maxPos = 0.0;
    let minH = xMax;
    let collided = false;
    let intervenedAny = false;
    const xs = [];
    const us = [];
    const ts = [];

    // Deterministic pseudo-noise so slider tweaks feel reproducible and clear
    for (let i = 0; i <= steps; i++) {
      const t = i * dt;
      const noise = params.noiseM > 0 ? Math.sin(i * 1.73) * params.noiseM : 0;
      const xMeas = x + noise;
      const hMeas = xMax - xMeas;
      const uMaxSafe = Math.max(0, params.alpha * hMeas);
      let uCmd = params.u_ai;
      if (uCmd > uMaxSafe) {
        uCmd = uMaxSafe;
        intervenedAny = true;
      }
      cmdQueue.push(uCmd);
      const uAct = cmdQueue.shift();

      if (!collided) {
        x += uAct * dt;
        if (x > maxPos) maxPos = x;
        if (xMax - x < minH) minH = xMax - x;
        if (x >= xMax) {
          collided = true;
        }
      }
      if (i % 2 === 0) {
        ts.push(t);
        xs.push(x);
        us.push(collided ? 0 : uAct);
      }
    }
    return { ts, xs, us, maxPos, minH, collided, intervenedAny, xMax };
  }

  function renderCbfSimulator(lab, canvas, telemetryEl, params) {
    const res = simulateCbfTrajectory(params);
    const m = getLabMastery(lab.id);
    // Auto-check 3 missions
    let changed = false;
    if (res.collided && !m.simMissions.m1) { m.simMissions.m1 = true; changed = true; }
    if (!res.collided && params.u_ai >= 1.5 && params.delayMs >= 30 && res.maxPos >= 0.85 && !m.simMissions.m2) { m.simMissions.m2 = true; changed = true; }
    if (!res.collided && params.noiseM >= 0.02 && res.minH >= 0.03 && !m.simMissions.m3) { m.simMissions.m3 = true; changed = true; }
    if (changed) saveMastery();

    const setup = setupHiDPICanvas(canvas);
    if (!setup) return changed;
    const { ctx, w, h } = setup;
    const p = getCanvasPalette();

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);

    // Top 36%: 1D Physical Robot Track Animation Snapshot (peak position + wall)
    const trackY = 46;
    const trackL = 36;
    const trackR = w - 42;
    const trackW = trackR - trackL;
    const wallX = trackL + trackW * 0.86;

    ctx.fillStyle = p.muted;
    ctx.font = '600 11px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText('物理导轨视图（终点状态 / 安全红线 x_max = 1.00 m）', trackL, 20);

    // Safe track vs danger zone
    ctx.fillStyle = p.panel;
    ctx.fillRect(trackL, trackY - 12, trackW, 24);
    ctx.fillStyle = p.dangerFill;
    ctx.fillRect(wallX, trackY - 12, trackR - wallX, 24);

    // Wall line
    ctx.strokeStyle = p.danger;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(wallX, trackY - 18);
    ctx.lineTo(wallX, trackY + 18);
    ctx.stroke();

    // Braking drift preview bar
    const finalXNorm = Math.min(1.12, res.maxPos / res.xMax);
    const robotPx = trackL + finalXNorm * (wallX - trackL);

    // Progress trail
    ctx.fillStyle = res.collided ? p.dangerFill : p.safeFill;
    ctx.fillRect(trackL, trackY - 8, Math.max(0, robotPx - trackL), 16);

    // Robot cart
    ctx.fillStyle = res.collided ? p.danger : p.teal;
    ctx.beginPath();
    ctx.roundRect(robotPx - 16, trackY - 13, 32, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(res.collided ? 'BOOM' : 'BOT', robotPx, trackY + 4);
    ctx.textAlign = 'left';

    // Wall label
    ctx.fillStyle = p.danger;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText('墙 1.00m', wallX - 24, trackY + 32);

    // Bottom 58%: Real-time x(t) & u(t) Dual Curve
    const chartTop = 104;
    const chartBot = h - 28;
    const chartH = chartBot - chartTop;
    const chartL = 44;
    const chartR = w - 20;
    const chartW = chartR - chartL;

    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gy = chartTop + (chartH * g) / 4;
      ctx.beginPath();
      ctx.moveTo(chartL, gy);
      ctx.lineTo(chartR, gy);
      ctx.stroke();
    }

    // x_max = 1.0m red dashed line (at y corresponding to 1.0 out of 1.2m scale)
    const yWall = chartBot - (1.0 / 1.2) * chartH;
    ctx.save();
    ctx.strokeStyle = p.danger;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(chartL, yWall);
    ctx.lineTo(chartR, yWall);
    ctx.stroke();
    ctx.restore();

    // Plot position x(t)
    ctx.strokeStyle = res.collided ? p.danger : p.teal;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    res.xs.forEach((xv, idx) => {
      const px = chartL + (idx / (res.xs.length - 1)) * chartW;
      const py = chartBot - Math.min(1.18, Math.max(0, xv)) / 1.2 * chartH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Plot velocity u(t) normalized to max 2.5 m/s
    ctx.strokeStyle = p.amber;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    res.us.forEach((uv, idx) => {
      const px = chartL + (idx / (res.us.length - 1)) * chartW;
      const py = chartBot - Math.min(2.5, Math.max(0, uv)) / 2.5 * chartH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Legend & Axes
    ctx.fillStyle = p.muted;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText('1.2m', 6, chartTop + 6);
    ctx.fillText('0.0m', 6, chartBot);
    ctx.fillText('t = 0s', chartL, h - 8);
    ctx.fillText('t = 2.6s', chartR - 46, h - 8);

    ctx.fillStyle = res.collided ? p.danger : p.teal;
    ctx.fillText('━ 位置 x(t)', chartL + 6, chartTop - 8);
    ctx.fillStyle = p.amber;
    ctx.fillText('━ 实际速度 u(t)', chartL + 84, chartTop - 8);
    ctx.fillStyle = p.danger;
    ctx.fillText('┄ 安全红线 1.00m', chartL + 186, chartTop - 8);

    if (telemetryEl) {
      const driftCm = (params.u_ai * params.delayMs / 10).toFixed(1);
      telemetryEl.innerHTML = `
        <div class="p-2.5 rounded-xl surface-soft border ${res.collided ? 'border-rose-500/60 bg-rose-500/10' : 'border-teal-600/35'}">
          <div class="text-[11px] text-body-muted">碰撞判定</div>
          <div class="text-sm font-extrabold font-mono ${res.collided ? 'text-rose-600 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400'}">${res.collided ? '💥 穿透红线撞墙！' : '✅ 全程安全零碰撞'}</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border border-stone-400/20">
          <div class="text-[11px] text-body-muted">最远到达 / 最小余量</div>
          <div class="text-sm font-bold font-mono">${res.maxPos.toFixed(3)}m / <span class="${res.minH < 0.02 ? 'text-rose-600 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400'}">${Math.max(0, res.minH).toFixed(3)}m</span></div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border border-stone-400/20">
          <div class="text-[11px] text-body-muted">延迟盲冲漂移 (u·Δt)</div>
          <div class="text-sm font-bold font-mono text-amber-700 dark:text-amber-300">${driftCm} cm</div>
        </div>
      `;
    }
    return changed;
  }

  // ==================== SIMULATOR 2: MIXED-CRITICALITY RTOS OSCILLOSCOPE ====================
  function ensureMcRuntime(params) {
    if (!mcSimRuntime) {
      mcSimRuntime = {
        tick: 0,
        wcetViolations: 0,
        latchedFault: false,
        faultReason: '',
        owner: 'QM_AI_POLICY',
        stateName: 'NOMINAL_MONITORED',
        gcRemaining: 0,
        history: [] // { silOk, silDelayed, aiBusy, aiTimeout, latched }
      };
    }
    return mcSimRuntime;
  }

  function stepMcRuntime(lab, params) {
    const rt = ensureMcRuntime(params);
    rt.tick++;
    const m = getLabMastery(lab.id);
    let changed = false;

    // Random jitter spike occasionally if jitterPct > 0
    if (rt.gcRemaining <= 0 && params.jitterPct > 0 && (rt.tick % 24 === 0)) {
      if (Math.random() * 100 < params.jitterPct) {
        rt.gcRemaining = 8; // 8 frames spike
      }
    }

    const aiLatency = rt.gcRemaining > 0 ? 45 : params.aiAvgMs;
    if (rt.gcRemaining > 0) rt.gcRemaining--;

    let silDelayed = false;
    let aiTimeout = aiLatency > params.watchdogMs;

    if (!params.isolated && aiLatency >= 35) {
      // Unisolated Linux: AI GC pause starves SIL-3 thread -> WCET VIOLATION!
      silDelayed = true;
      rt.wcetViolations++;
      rt.owner = 'BLOCKED_BY_LINUX_GC';
      rt.stateName = 'WCET_VIOLATION!';
      if (!m.simMissions.m1) { m.simMissions.m1 = true; changed = true; }
    } else if (rt.latchedFault) {
      rt.owner = 'SIL-3_SAFETY_CORE';
      rt.stateName = rt.faultReason || 'LATCHED_SAFE_STOP';
      if (!m.simMissions.m3) { m.simMissions.m3 = true; changed = true; }
    } else if (aiTimeout) {
      rt.owner = 'SIL-3_SAFETY_CORE';
      rt.stateName = `WATCHDOG_DEGRADED (${aiLatency}ms)`;
      if (params.isolated && aiLatency >= 35 && !m.simMissions.m2) {
        m.simMissions.m2 = true;
        changed = true;
      }
    } else {
      rt.owner = 'QM_AI_POLICY';
      rt.stateName = 'NOMINAL_MONITORED';
    }

    rt.history.push({ silDelayed, aiLatency, aiTimeout, latched: rt.latchedFault });
    if (rt.history.length > 60) rt.history.shift();
    if (changed) saveMastery();
    return changed;
  }

  function renderMcSimulator(lab, canvas, telemetryEl, params) {
    const rt = ensureMcRuntime(params);
    const setup = setupHiDPICanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const p = getCanvasPalette();

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);

    const padL = 22;
    const padR = 20;
    const plotW = w - padL - padR;

    // Lane 1: SIL-3 Safety Core (1kHz Heartbeat)
    ctx.fillStyle = p.text;
    ctx.font = '700 11px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText(params.isolated ? '核心 0 · SIL-3 独立安全核（硬件隔离 · 1kHz 确定性心跳）' : '共享 CPU · 安全监测线程（与 AI 同跑通用 Linux 内核！）', padL, 24);

    ctx.fillStyle = p.panel;
    ctx.fillRect(padL, 34, plotW, 64);

    // Lane 2: QM AI Vision Inference
    ctx.fillStyle = p.text;
    ctx.fillText('QM 域 · 视觉大模型推理线程（延迟 vs Watchdog 红线）', padL, 126);
    ctx.fillStyle = p.panel;
    ctx.fillRect(padL, 136, plotW, 96);

    // Watchdog line on Lane 2
    const maxLat = 55;
    const wdY = 136 + 96 - (Math.min(maxLat, params.watchdogMs) / maxLat) * 90;
    ctx.save();
    ctx.strokeStyle = p.danger;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, wdY);
    ctx.lineTo(padL + plotW, wdY);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = p.danger;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(`Watchdog=${params.watchdogMs}ms`, padL + plotW - 102, wdY - 4);

    const barW = Math.max(4, plotW / 60 - 2);
    rt.history.forEach((frame, idx) => {
      const bx = padL + (idx / 60) * plotW + 1;
      // SIL-3 pulse bar
      if (frame.silDelayed) {
        ctx.fillStyle = p.danger;
        ctx.fillRect(bx, 38, barW, 56);
      } else if (frame.latched || frame.aiTimeout) {
        ctx.fillStyle = p.amber;
        ctx.fillRect(bx, 46, barW, 48);
      } else {
        ctx.fillStyle = p.teal;
        ctx.fillRect(bx, 58, barW, 36);
      }

      // QM AI latency bar
      const lh = Math.min(90, (frame.aiLatency / maxLat) * 90);
      ctx.fillStyle = frame.aiTimeout ? p.danger : (frame.aiLatency > params.watchdogMs * 0.75 ? p.amber : p.copper);
      ctx.fillRect(bx, 232 - lh, barW, lh);
    });

    // Bottom status banner
    ctx.fillStyle = rt.owner === 'BLOCKED_BY_LINUX_GC' ? p.dangerFill : (rt.owner === 'SIL-3_SAFETY_CORE' ? p.amberFill : p.safeFill);
    ctx.fillRect(padL, h - 40, plotW, 28);
    ctx.fillStyle = rt.owner === 'BLOCKED_BY_LINUX_GC' ? p.danger : (rt.owner === 'SIL-3_SAFETY_CORE' ? p.amber : p.teal);
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText(`当前控制权: ${rt.owner}  |  状态机: ${rt.stateName}`, padL + 10, h - 22);

    if (telemetryEl) {
      telemetryEl.innerHTML = `
        <div class="p-2.5 rounded-xl surface-soft border ${rt.wcetViolations > 0 ? 'border-rose-500/60 bg-rose-500/10' : 'border-teal-600/35'}">
          <div class="text-[11px] text-body-muted">SIL-3 WCET 违约次数</div>
          <div class="text-sm font-extrabold font-mono ${rt.wcetViolations > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400'}">${rt.wcetViolations} 次 ${rt.wcetViolations > 0 ? '❌ 认证必挂' : '✅ 零违约'}</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border border-stone-400/20">
          <div class="text-[11px] text-body-muted">隔离架构</div>
          <div class="text-sm font-bold font-mono">${params.isolated ? '✅ 硬件/Hypervisor隔离' : '❌ 共享 Linux'}</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border border-stone-400/20">
          <div class="text-[11px] text-body-muted">故障锁存 (Latch)</div>
          <div class="text-sm font-bold font-mono ${rt.latchedFault ? 'text-rose-600 dark:text-rose-400' : 'text-body-secondary'}">${rt.latchedFault ? '🔒 已锁定(待复位)' : '🔓 未触发'}</div>
        </div>
      `;
    }
  }

  // ==================== SIMULATOR 3: 800V HVDC & GFM BESS MICROGRID ====================
  function renderHvdcSimulator(lab, canvas, telemetryEl, params) {
    const m = getLabMastery(lab.id);
    const busOhm = 0.002;
    const iAmp = (params.rackKw * 1000) / params.busVolt;
    const lossKw = (iAmp * iAmp * busOhm) / 1000;
    const i48 = (params.rackKw * 1000) / 48;
    const loss48 = (i48 * i48 * busOhm) / 1000;
    const dropRatio = loss48 / Math.max(0.001, lossKw);

    // Microgrid frequency dip model for 100MW site pulse step
    const pulseMw = 100 * (params.pulseRatio / 100);
    const deficitMw = Math.max(0, pulseMw - params.gridRampMw - params.bessMw);
    // Virtual inertia frequency nadir: ~0.045 Hz drop per MW uncompensated deficit
    const freqNadir = Number(Math.max(48.0, 50.0 - deficitMw * 0.045 - (deficitMw === 0 ? pulseMw * 0.002 : 0)).toFixed(2));
    const tripped = freqNadir < 49.80;

    let changed = false;
    if (params.busVolt === 48 && params.rackKw >= 1000 && !m.simMissions.m1) { m.simMissions.m1 = true; changed = true; }
    if (params.busVolt === 800 && params.rackKw >= 1000 && dropRatio > 250 && !m.simMissions.m2) { m.simMissions.m2 = true; changed = true; }
    if (hvdcSimRuntime.pulseTime >= 0 && params.pulseRatio >= 45 && params.gridRampMw <= 10 && params.bessMw <= 40 && !tripped && !m.simMissions.m3) {
      m.simMissions.m3 = true;
      changed = true;
    }
    if (changed) saveMastery();

    const setup = setupHiDPICanvas(canvas);
    if (!setup) return changed;
    const { ctx, w, h } = setup;
    const p = getCanvasPalette();

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);

    const padL = 24;
    const padR = 20;
    const plotW = w - padL - padR;

    // Top section: Busbar Thermal & Copper Loss Comparison
    ctx.fillStyle = p.text;
    ctx.font = '700 11px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText(`直流母排焦耳热损耗物理场（单柜 ${params.rackKw} kW · 母排电阻 2 mΩ）`, padL, 22);

    const heatRatio = Math.min(1, lossKw / 200);
    const barY = 34;
    ctx.fillStyle = p.panel;
    ctx.beginPath();
    ctx.roundRect(padL, barY, plotW, 38, 8);
    ctx.fill();

    // Glowing thermal fill
    const grad = ctx.createLinearGradient(padL, 0, padL + plotW, 0);
    if (lossKw > 100) {
      grad.addColorStop(0, '#EA580C');
      grad.addColorStop(1, '#DC2626');
    } else if (lossKw > 15) {
      grad.addColorStop(0, '#D97706');
      grad.addColorStop(1, '#EA580C');
    } else {
      grad.addColorStop(0, '#0F766E');
      grad.addColorStop(1, '#14B8A6');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(padL + 2, barY + 2, Math.max(18, (plotW - 4) * Math.max(0.04, heatRatio)), 34, 6);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText(`${params.busVolt}V DC  |  I = ${iAmp.toFixed(0)} A  |  铜损 = ${lossKw.toFixed(2)} kW${lossKw > 150 ? '  🔥 严重热失控！' : ''}`, padL + 12, barY + 23);

    // Bottom section: 100MW AllReduce Pulse Load & Grid Frequency Waveform
    const chartTop = 104;
    const chartBot = h - 28;
    const chartH = chartBot - chartTop;

    ctx.fillStyle = p.text;
    ctx.font = '700 11px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText(`100MW 算力微网 AllReduce 毫秒级脉冲冲击与电网频率响应（安全下限 49.80 Hz）`, padL, 92);

    ctx.fillStyle = p.panel;
    ctx.fillRect(padL, chartTop, plotW, chartH);

    // Safe frequency band 49.80 - 50.20 Hz (scale: 48.8 to 50.3 Hz)
    const fMin = 48.8;
    const fMax = 50.3;
    const fToY = f => chartBot - ((Math.max(fMin, Math.min(fMax, f)) - fMin) / (fMax - fMin)) * chartH;

    const yTrip = fToY(49.80);
    const yNom = fToY(50.0);
    ctx.fillStyle = p.dangerFill;
    ctx.fillRect(padL, yTrip, plotW, chartBot - yTrip);

    ctx.save();
    ctx.strokeStyle = p.danger;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, yTrip);
    ctx.lineTo(padL + plotW, yTrip);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = p.grid;
    ctx.beginPath();
    ctx.moveTo(padL, yNom);
    ctx.lineTo(padL + plotW, yNom);
    ctx.stroke();

    // Draw frequency response curve
    ctx.strokeStyle = tripped ? p.danger : p.teal;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const pts = 80;
    for (let i = 0; i <= pts; i++) {
      const tNorm = i / pts; // 0..1 (pulse hits at tNorm = 0.22)
      let f = 50.0;
      if (tNorm >= 0.22) {
        const dt = tNorm - 0.22;
        const envelope = Math.exp(-dt * 4.5) * Math.sin(Math.min(Math.PI, dt * 11));
        f = 50.0 - (50.0 - freqNadir) * Math.max(0, envelope);
      }
      const px = padL + tNorm * plotW;
      const py = fToY(f);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = p.muted;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText('50.0Hz', padL + 6, yNom - 4);
    ctx.fillStyle = p.danger;
    ctx.fillText('49.80Hz 保护跳闸红线', padL + 6, yTrip + 13);
    ctx.fillStyle = tripped ? p.danger : p.teal;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText(`最低频率 Nadir = ${freqNadir.toFixed(2)} Hz (${tripped ? '⚡ 微网欠频跳闸！' : '✅ 构网储能稳住频率'})`, padL + plotW - 265, chartTop + 16);

    if (telemetryEl) {
      const saveWanPerYr = Math.max(0, ((loss48 - lossKw) * 8760 * 0.7 / 10000)).toFixed(1);
      telemetryEl.innerHTML = `
        <div class="p-2.5 rounded-xl surface-soft border ${lossKw > 100 ? 'border-rose-500/60 bg-rose-500/10' : 'border-teal-600/35'}">
          <div class="text-[11px] text-body-muted">母排电流 / 铜损降幅(较48V)</div>
          <div class="text-sm font-extrabold font-mono">${iAmp.toFixed(0)} A · <span class="text-teal-700 dark:text-teal-400">↓${dropRatio.toFixed(0)}×</span></div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border border-stone-400/20">
          <div class="text-[11px] text-body-muted">单柜铜损 / 年省电费(vs48V)</div>
          <div class="text-sm font-bold font-mono text-amber-700 dark:text-amber-300">${lossKw.toFixed(2)} kW / ¥${saveWanPerYr}万</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border ${tripped ? 'border-rose-500/60 bg-rose-500/10' : 'border-teal-600/35'}">
          <div class="text-[11px] text-body-muted">100MW 脉冲缺口 / 最低频</div>
          <div class="text-sm font-bold font-mono ${tripped ? 'text-rose-600 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400'}">${deficitMw.toFixed(1)} MW / ${freqNadir} Hz</div>
        </div>
      `;
    }
    return changed;
  }

  // ==================== SIMULATOR 4: ROBOT HAND-EYE + 16M ROI ====================
  function renderRobotRoiSimulator(lab, canvas, telemetryEl, params) {
    const m = getLabMastery(lab.id);
    const errMm = params.targetDist * (params.errDeg * Math.PI / 180) * 1000;
    const inSingularity = params.targetDist < 0.20;
    const outOfReach = params.targetDist > 0.85;
    const reachOk = !inSingularity && !outOfReach;
    const graspOk = reachOk && errMm <= 12.0;

    const netAnnual = params.laborWan * (params.oeePct / 100) - params.maintWan;
    const paybackMonths = netAnnual > 0 ? (params.capexWan / netAnnual) * 12 : Infinity;
    const roiOk = paybackMonths <= 16.0;

    let changed = false;
    if (params.targetDist >= 0.75 && errMm >= 20 && !m.simMissions.m1) { m.simMissions.m1 = true; changed = true; }
    if (!reachOk && !m.simMissions.m2) { m.simMissions.m2 = true; changed = true; }
    if (params.capexWan >= 22 && params.oeePct >= 88 && roiOk && !m.simMissions.m3) { m.simMissions.m3 = true; changed = true; }
    if (changed) saveMastery();

    const setup = setupHiDPICanvas(canvas);
    if (!setup) return changed;
    const { ctx, w, h } = setup;
    const p = getCanvasPalette();

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);

    const midX = Math.floor(w * 0.48);

    // LEFT HALF: Robot Workspace & Hand-Eye Error Projection
    const cx = Math.floor(midX * 0.5);
    const cy = Math.floor(h * 0.55);
    const scale = Math.min(midX * 0.4, h * 0.38); // 1.0m -> scale px

    ctx.fillStyle = p.text;
    ctx.font = '700 11px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText('手眼空间包线（点击/拖动目标测试）', 14, 20);

    // Outer reachable circle (0.85m)
    ctx.fillStyle = p.safeFill;
    ctx.beginPath();
    ctx.arc(cx, cy, 0.85 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.teal;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner singularity dead-zone (0.20m)
    ctx.fillStyle = p.dangerFill;
    ctx.beginPath();
    ctx.arc(cx, cy, 0.20 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.danger;
    ctx.stroke();

    // Robot Base
    ctx.fillStyle = p.text;
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    // True object vs Estimated object (rotated by errDeg)
    const rad = (params.targetAngleDeg || 18) * Math.PI / 180;
    const errRad = params.errDeg * Math.PI / 180;
    const tx = cx + Math.cos(rad) * params.targetDist * scale;
    const ty = cy - Math.sin(rad) * params.targetDist * scale;
    // Visually exaggerate angular offset 4x so user clearly sees the lever arm divergence
    const ex = cx + Math.cos(rad + errRad * 4) * params.targetDist * scale;
    const ey = cy - Math.sin(rad + errRad * 4) * params.targetDist * scale;

    // Arm vector
    ctx.strokeStyle = reachOk ? p.teal : p.danger;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // True target dot
    ctx.fillStyle = p.teal;
    ctx.beginPath();
    ctx.arc(tx, ty, 6, 0, Math.PI * 2);
    ctx.fill();

    // Estimated target dot with error
    ctx.strokeStyle = p.amber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = p.muted;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText(`d=${params.targetDist.toFixed(2)}m | 末端偏差=${errMm.toFixed(1)}mm`, 14, h - 12);

    // Divider
    ctx.strokeStyle = p.grid;
    ctx.beginPath();
    ctx.moveTo(midX, 14);
    ctx.lineTo(midX, h - 14);
    ctx.stroke();

    // RIGHT HALF: 24-Month Cumulative Cashflow & 16-Month Break-Even Line
    const rL = midX + 34;
    const rR = w - 18;
    const rW = rR - rL;
    const rT = 36;
    const rB = h - 32;
    const rH = rB - rT;

    ctx.fillStyle = p.text;
    ctx.font = '700 11px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText('24 个月累计现金流与 16 个月回本生死线', midX + 14, 20);

    const minCash = -38;
    const maxCash = 26;
    const cashY = val => rB - ((Math.max(minCash, Math.min(maxCash, val)) - minCash) / (maxCash - minCash)) * rH;
    const yZero = cashY(0);
    const x16 = rL + (16 / 24) * rW;

    // 0-line (break-even)
    ctx.strokeStyle = p.muted;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rL, yZero);
    ctx.lineTo(rR, yZero);
    ctx.stroke();

    // 16-month deadline vertical dashed line
    ctx.save();
    ctx.strokeStyle = p.amber;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x16, rT);
    ctx.lineTo(x16, rB);
    ctx.stroke();
    ctx.restore();

    // Cashflow curve: cash(m) = -capex + (netAnnual/12)*m
    ctx.strokeStyle = roiOk ? p.teal : p.danger;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let mo = 0; mo <= 24; mo++) {
      const val = -params.capexWan + (netAnnual / 12) * mo;
      const px = rL + (mo / 24) * rW;
      const py = cashY(val);
      if (mo === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Break-even marker dot if <= 24
    if (paybackMonths <= 24) {
      const bx = rL + (paybackMonths / 24) * rW;
      ctx.fillStyle = roiOk ? p.teal : p.danger;
      ctx.beginPath();
      ctx.arc(bx, yZero, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = p.muted;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText('0万', midX + 8, yZero + 3);
    ctx.fillText('0m', rL, h - 12);
    ctx.fillStyle = p.amber;
    ctx.fillText('16m红线', x16 - 18, h - 12);
    ctx.fillStyle = p.muted;
    ctx.fillText('24m', rR - 20, h - 12);

    if (telemetryEl) {
      telemetryEl.innerHTML = `
        <div class="p-2.5 rounded-xl surface-soft border ${graspOk ? 'border-teal-600/35' : 'border-rose-500/60 bg-rose-500/10'}">
          <div class="text-[11px] text-body-muted">空间包线 / 末端偏差</div>
          <div class="text-sm font-extrabold font-mono ${graspOk ? 'text-teal-700 dark:text-teal-400' : 'text-rose-600 dark:text-rose-400'}">${inSingularity ? '⚠ 奇异死区' : outOfReach ? '⚠ 超出臂展' : `${errMm.toFixed(1)}mm ${errMm > 12 ? '❌ 抓歪' : '✅ 精准'}`}</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border border-stone-400/20">
          <div class="text-[11px] text-body-muted">真实年净现金流 (含OEE)</div>
          <div class="text-sm font-bold font-mono text-amber-700 dark:text-amber-300">${netAnnual.toFixed(2)} 万/年</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border ${roiOk ? 'border-teal-600/35' : 'border-rose-500/60 bg-rose-500/10'}">
          <div class="text-[11px] text-body-muted">真实回本周期 (≤16m红线)</div>
          <div class="text-sm font-extrabold font-mono ${roiOk ? 'text-teal-700 dark:text-teal-400' : 'text-rose-600 dark:text-rose-400'}">${Number.isFinite(paybackMonths) ? `${paybackMonths.toFixed(1)} 个月` : '∞ 亏损'} ${roiOk ? '✅ 可拿单' : '❌ 拒单'}</div>
        </div>
      `;
    }
    return changed;
  }

  // ==================== SIMULATOR 5: LLM VRAM & KV CACHE ANATOMY ====================
  const LLM_PRESETS = {
    7:  { layers: 32, heads: 32, dim: 128 },
    14: { layers: 40, heads: 40, dim: 128 },
    32: { layers: 64, heads: 40, dim: 128 },
    70: { layers: 80, heads: 64, dim: 128 }
  };
  const GPU_PRESETS = {
    '4090':   { name: 'RTX 4090 (24GB)', vram: 24, bw: 1008 },
    'orin':   { name: 'Jetson Orin (64GB)', vram: 64, bw: 204 },
    'a100':   { name: 'A100 SXM (80GB)', vram: 80, bw: 2039 }
  };

  function calcLlmMetrics(params, overrideSeqK, overrideAttn) {
    const spec = LLM_PRESETS[params.paramsB] || LLM_PRESETS[7];
    const gpu = GPU_PRESETS[params.gpuKey] || GPU_PRESETS['4090'];
    const attn = overrideAttn || params.attnMode;
    const seqLen = (overrideSeqK !== undefined ? overrideSeqK : params.seqK) * 1024;
    const weightGb = params.paramsB * (params.weightBits / 8);

    // Effective KV heads / compression factor
    let kvHeads = spec.heads;
    if (attn === 'GQA8') kvHeads = 8;
    else if (attn === 'MLA') kvHeads = 2; // MLA compressed latent equivalent (~1/16 to 1/32)

    const kvGb = (2 * spec.layers * kvHeads * spec.dim * seqLen * params.batch * (params.kvBits / 8)) / 1e9;
    const overheadGb = 1.2;
    const totalGb = weightGb + kvGb + overheadGb;
    const oom = totalGb > gpu.vram;
    const maxTps = Math.round(gpu.bw / Math.max(0.5, weightGb + kvGb));
    return { weightGb, kvGb, overheadGb, totalGb, oom, gpu, maxTps };
  }

  function renderLlmMemorySimulator(lab, canvas, telemetryEl, params) {
    const m = getLabMastery(lab.id);
    const cur = calcLlmMetrics(params);
    const fp16Baseline = calcLlmMetrics({ ...params, weightBits: 16 });

    let changed = false;
    if (params.gpuKey === '4090' && params.paramsB === 7 && cur.oom && cur.kvGb > cur.weightGb && !m.simMissions.m1) {
      m.simMissions.m1 = true; changed = true;
    }
    if (params.gpuKey === '4090' && params.paramsB >= 14 && params.seqK >= 16 && params.batch >= 2 && !cur.oom && (cur.gpu.vram - cur.totalGb) >= 2.0 && !m.simMissions.m2) {
      m.simMissions.m2 = true; changed = true;
    }
    if (params.weightBits === 4 && cur.maxTps >= fp16Baseline.maxTps * 2.2 && !m.simMissions.m3) {
      m.simMissions.m3 = true; changed = true;
    }
    if (changed) saveMastery();

    const setup = setupHiDPICanvas(canvas);
    if (!setup) return changed;
    const { ctx, w, h } = setup;
    const p = getCanvasPalette();

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);

    const padL = 24;
    const padR = 20;
    const plotW = w - padL - padR;

    // TOP: VRAM Stacked Anatomy Bar
    ctx.fillStyle = p.text;
    ctx.font = '700 11px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText(`GPU 显存实时解剖条 · ${cur.gpu.name}（上限 ${cur.gpu.vram} GB · 带宽 ${cur.gpu.bw} GB/s）`, padL, 22);

    const barY = 34;
    const barH = 38;
    const maxScaleGb = Math.max(cur.gpu.vram * 1.25, cur.totalGb * 1.08);
    const gbToPx = gb => (gb / maxScaleGb) * plotW;

    ctx.fillStyle = p.panel;
    ctx.beginPath();
    ctx.roundRect(padL, barY, plotW, barH, 8);
    ctx.fill();

    const wPx = gbToPx(cur.weightGb);
    const kvPx = gbToPx(cur.kvGb);
    const ovPx = gbToPx(cur.overheadGb);

    // Weights segment (teal)
    ctx.fillStyle = p.teal;
    ctx.fillRect(padL, barY + 2, wPx, barH - 4);
    // KV Cache segment (amber or danger if OOM)
    ctx.fillStyle = cur.oom ? p.danger : p.amber;
    ctx.fillRect(padL + wPx, barY + 2, kvPx, barH - 4);
    // Overhead segment (gray)
    ctx.fillStyle = p.muted;
    ctx.fillRect(padL + wPx + kvPx, barY + 2, ovPx, barH - 4);

    // VRAM Limit Red Vertical Marker
    const limX = padL + gbToPx(cur.gpu.vram);
    ctx.strokeStyle = p.danger;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(limX, barY - 6);
    ctx.lineTo(limX, barY + barH + 6);
    ctx.stroke();

    ctx.fillStyle = p.danger;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText(`${cur.gpu.vram}GB 红线`, Math.min(padL + plotW - 68, limX - 24), barY + barH + 17);

    // Legend
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = p.teal;
    ctx.fillText(`■ 权重 ${cur.weightGb.toFixed(1)}GB`, padL, barY + barH + 17);
    ctx.fillStyle = cur.oom ? p.danger : p.amber;
    ctx.fillText(`■ KV Cache ${cur.kvGb.toFixed(1)}GB`, padL + 102, barY + barH + 17);

    // BOTTOM: Context Length (2K -> 64K) OOM Cliff Comparison: MHA vs GQA-8 vs MLA
    const cTop = 122;
    const cBot = h - 26;
    const cH = cBot - cTop;

    ctx.fillStyle = p.text;
    ctx.font = '700 11px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText(`上下文长度 (2K → 64K) 显存爆炸曲线对比：MHA vs GQA-8 vs MLA`, padL, 111);

    ctx.fillStyle = p.panel;
    ctx.fillRect(padL, cTop, plotW, cH);

    const maxCurveGb = Math.max(cur.gpu.vram * 1.8, 72);
    const yGb = gb => cBot - (Math.min(maxCurveGb, gb) / maxCurveGb) * cH;

    // GPU limit dashed line
    const yVram = yGb(cur.gpu.vram);
    ctx.save();
    ctx.strokeStyle = p.danger;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, yVram);
    ctx.lineTo(padL + plotW, yVram);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = p.muted;
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.fillText(`${Math.round(maxCurveGb)}G`, padL + 4, cTop + 11);
    ctx.fillStyle = p.danger;
    ctx.fillText(`${cur.gpu.vram}G 红线`, padL + 4, yVram - 4);
    ctx.fillStyle = p.muted;
    ctx.fillText('0G', padL + 4, cBot - 4);

    const seqs = [2, 4, 8, 16, 32, 48, 64];
    const modes = [
      { key: 'MHA', color: p.danger, label: 'MHA' },
      { key: 'GQA8', color: p.amber, label: 'GQA-8' },
      { key: 'MLA', color: p.teal, label: 'MLA' }
    ];

    modes.forEach(md => {
      ctx.strokeStyle = md.color;
      ctx.lineWidth = params.attnMode === md.key ? 3.0 : 1.4;
      ctx.beginPath();
      seqs.forEach((sk, idx) => {
        const val = calcLlmMetrics(params, sk, md.key).totalGb;
        const px = padL + (idx / (seqs.length - 1)) * plotW;
        const py = yGb(val);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    // Current point marker
    const curXNorm = (Math.min(64, Math.max(2, params.seqK)) - 2) / 62;
    const curPx = padL + curXNorm * plotW;
    const curPy = yGb(cur.totalGb);
    ctx.fillStyle = cur.oom ? p.danger : p.teal;
    ctx.beginPath();
    ctx.arc(curPx, curPy, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.muted;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText('2K', padL, h - 10);
    ctx.fillText('16K', padL + plotW * 0.25, h - 10);
    ctx.fillText('32K', padL + plotW * 0.50, h - 10);
    ctx.fillText('64K', padL + plotW - 24, h - 10);
    ctx.fillStyle = p.danger;
    ctx.fillText('━ MHA', padL + plotW - 155, cTop + 14);
    ctx.fillStyle = p.amber;
    ctx.fillText('━ GQA-8', padL + plotW - 105, cTop + 14);
    ctx.fillStyle = p.teal;
    ctx.fillText('━ MLA', padL + plotW - 45, cTop + 14);

    if (telemetryEl) {
      const marginGb = cur.gpu.vram - cur.totalGb;
      telemetryEl.innerHTML = `
        <div class="p-2.5 rounded-xl surface-soft border ${cur.oom ? 'border-rose-500/60 bg-rose-500/10' : 'border-teal-600/35'}">
          <div class="text-[11px] text-body-muted">总显存 / 状态</div>
          <div class="text-sm font-extrabold font-mono ${cur.oom ? 'text-rose-600 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400'}">${cur.totalGb.toFixed(1)} GB · ${cur.oom ? '💥 CUDA OOM' : `✅ 余 ${marginGb.toFixed(1)}GB`}</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border border-stone-400/20">
          <div class="text-[11px] text-body-muted">KV Cache 占比</div>
          <div class="text-sm font-bold font-mono text-amber-700 dark:text-amber-300">${cur.kvGb.toFixed(2)} GB (${Math.round((cur.kvGb / cur.totalGb) * 100)}%)</div>
        </div>
        <div class="p-2.5 rounded-xl surface-soft border border-stone-400/20">
          <div class="text-[11px] text-body-muted">Decode 带宽屋顶线</div>
          <div class="text-sm font-extrabold font-mono text-teal-700 dark:text-teal-400">${cur.oom ? '0 (OOM)' : `${cur.maxTps} tok/s`}</div>
        </div>
      `;
    }
    return changed;
  }

  // ==================== SIMULATOR 6: GENERIC PARAMETER-SWEEP FALLBACK ====================
  function renderGenericSimulator(lab, canvas, telemetryEl, params) {
    const m = getLabMastery(lab.id);
    const effGain = params.gain || 2.0;
    const loadPct = params.load || 60;
    const marginPct = params.margin || 20;
    const headroom = 100 - loadPct - (effGain * 7) + marginPct * 0.5;
    const overload = headroom < 0;

    let changed = false;
    if (overload && !m.simMissions.m1) { m.simMissions.m1 = true; changed = true; }
    if (!overload && loadPct >= 70 && headroom >= 15 && !m.simMissions.m2) { m.simMissions.m2 = true; changed = true; }
    if (changed) saveMastery();

    const setup = setupHiDPICanvas(canvas);
    if (!setup) return changed;
    const { ctx, w, h } = setup;
    const p = getCanvasPalette();

    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = p.text;
    ctx.font = '700 12px Inter, "Noto Sans SC", sans-serif';
    ctx.fillText('通用边界扫描曲线（负载 vs 安全裕度）', 24, 24);

    const padL = 32, padR = 24, cT = 44, cB = h - 32, cW = w - padL - padR, cH = cB - cT;
    ctx.fillStyle = p.panel;
    ctx.fillRect(padL, cT, cW, cH);

    const y0 = cB - (30 / 130) * cH;
    ctx.strokeStyle = p.danger;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, y0);
    ctx.lineTo(padL + cW, y0);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = overload ? p.danger : p.teal;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let l = 10; l <= 100; l += 2) {
      const hr = 100 - l - (effGain * 7) + marginPct * 0.5;
      const px = padL + ((l - 10) / 90) * cW;
      const py = cB - ((Math.max(-30, Math.min(100, hr)) + 30) / 130) * cH;
      if (l === 10) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    if (telemetryEl) {
      telemetryEl.innerHTML = `
        <div class="p-2.5 rounded-xl surface-soft border ${overload ? 'border-rose-500/60' : 'border-teal-600/35'}">
          <div class="text-[11px] text-body-muted">当前安全裕度</div>
          <div class="text-sm font-extrabold font-mono ${overload ? 'text-rose-600 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400'}">${headroom.toFixed(1)}% ${overload ? '❌ 过载' : '✅ 稳定'}</div>
        </div>
      `;
    }
    return changed;
  }

  // ==================== BUILD SIMULATOR CONTROLS HTML ====================
  function getSimParams(lab) {
    if (!engineState.simParams[lab.id]) {
      engineState.simParams[lab.id] = { ...(lab.simConfig ? lab.simConfig.defaults : {}) };
    }
    return engineState.simParams[lab.id];
  }

  function renderSimControlsHtml(lab, params) {
    if (lab.simType === 'cbf') {
      return `
        <div class="space-y-3">
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">AI 期望速度 u_ai</span><span class="font-mono font-bold text-amber-700 dark:text-amber-300" data-val-for="u_ai">${params.u_ai.toFixed(1)} m/s</span></div>
            <input type="range" data-sim-param="u_ai" min="0.4" max="2.5" step="0.1" value="${params.u_ai}" class="w-full accent-amber-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">CBF 衰减系数 α（保守 ↔ 激进）</span><span class="font-mono font-bold text-teal-700 dark:text-teal-300" data-val-for="alpha">${params.alpha.toFixed(1)}</span></div>
            <input type="range" data-sim-param="alpha" min="0.5" max="10.0" step="0.5" value="${params.alpha}" class="w-full accent-teal-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">通信与执行器延迟 Δt</span><span class="font-mono font-bold text-rose-600 dark:text-rose-400" data-val-for="delayMs">${params.delayMs} ms</span></div>
            <input type="range" data-sim-param="delayMs" min="0" max="80" step="5" value="${params.delayMs}" class="w-full accent-rose-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">测距传感器噪声 σ</span><span class="font-mono font-bold" data-val-for="noiseM">±${(params.noiseM * 100).toFixed(1)} cm</span></div>
            <input type="range" data-sim-param="noiseM" min="0" max="0.05" step="0.005" value="${params.noiseM}" class="w-full accent-amber-600" />
          </div>
          <div class="flex flex-wrap gap-1.5 pt-1">
            <button data-sim-preset="cbf_crash" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-800 dark:text-rose-200 border border-rose-500/35 transition">💥 一键注入延迟撞墙</button>
            <button data-sim-preset="cbf_sweet" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-teal-600/15 hover:bg-teal-600/25 text-teal-800 dark:text-teal-200 border border-teal-600/35 transition">🛡 切至安全甜点区</button>
          </div>
        </div>
      `;
    }
    if (lab.simType === 'mixed_crit') {
      return `
        <div class="space-y-3">
          <div class="grid grid-cols-2 gap-1.5">
            <button data-sim-action="mc_shared" class="px-2.5 py-2 rounded-xl text-xs font-bold border transition ${!params.isolated ? 'bg-rose-500/15 border-rose-500/60 text-rose-800 dark:text-rose-200' : 'surface-soft border-stone-400/25 text-body-secondary'}">❌ 单核共享 Linux</button>
            <button data-sim-action="mc_isolated" class="px-2.5 py-2 rounded-xl text-xs font-bold border transition ${params.isolated ? 'bg-teal-600/18 border-teal-600/60 text-teal-900 dark:text-teal-200' : 'surface-soft border-stone-400/25 text-body-secondary'}">✅ 混合关键级隔离</button>
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">AI 常规推理延迟</span><span class="font-mono font-bold" data-val-for="aiAvgMs">${params.aiAvgMs} ms</span></div>
            <input type="range" data-sim-param="aiAvgMs" min="5" max="30" step="1" value="${params.aiAvgMs}" class="w-full accent-amber-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">Watchdog 超时红线</span><span class="font-mono font-bold text-rose-600 dark:text-rose-400" data-val-for="watchdogMs">${params.watchdogMs} ms</span></div>
            <input type="range" data-sim-param="watchdogMs" min="10" max="35" step="1" value="${params.watchdogMs}" class="w-full accent-rose-600" />
          </div>
          <div class="grid grid-cols-2 gap-1.5 pt-1">
            <button data-sim-action="mc_gc" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 border border-amber-500/40 transition">💥 注入 45ms GC 卡顿</button>
            <button data-sim-action="mc_crc" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-800 dark:text-rose-200 border border-rose-500/40 transition">📡 注入 CRC 坏包</button>
            <button data-sim-action="mc_estop" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-600/20 hover:bg-rose-600/30 text-rose-900 dark:text-rose-100 border border-rose-500/50 transition">🛑 拍下硬件急停</button>
            <button data-sim-action="mc_reset" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-teal-600/15 hover:bg-teal-600/25 text-teal-800 dark:text-teal-200 border border-teal-600/40 transition">🔄 人工安全复位</button>
          </div>
        </div>
      `;
    }
    if (lab.simType === 'hvdc_microgrid') {
      return `
        <div class="space-y-3">
          <div>
            <div class="text-xs font-semibold mb-1.5">直流母线电压等级</div>
            <div class="grid grid-cols-4 gap-1.5">
              ${[48, 240, 400, 800].map(v => `
                <button data-sim-set="busVolt:${v}" class="py-1.5 rounded-lg text-xs font-mono font-bold border transition ${params.busVolt === v ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200' : 'surface-soft border-stone-400/25 text-body-secondary'}">${v}V</button>
              `).join('')}
            </div>
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">单机柜算力功率</span><span class="font-mono font-bold" data-val-for="rackKw">${params.rackKw} kW</span></div>
            <input type="range" data-sim-param="rackKw" min="200" max="1500" step="100" value="${params.rackKw}" class="w-full accent-amber-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">100MW 集群脉冲跳变比例</span><span class="font-mono font-bold text-rose-600 dark:text-rose-400" data-val-for="pulseRatio">${params.pulseRatio}%</span></div>
            <input type="range" data-sim-param="pulseRatio" min="10" max="60" step="5" value="${params.pulseRatio}" class="w-full accent-rose-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">构网型储能 (GFM BESS) 功率</span><span class="font-mono font-bold text-teal-700 dark:text-teal-300" data-val-for="bessMw">${params.bessMw} MW</span></div>
            <input type="range" data-sim-param="bessMw" min="0" max="60" step="5" value="${params.bessMw}" class="w-full accent-teal-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">外部电网爬坡上限</span><span class="font-mono font-bold" data-val-for="gridRampMw">${params.gridRampMw} MW/s</span></div>
            <input type="range" data-sim-param="gridRampMw" min="5" max="20" step="1" value="${params.gridRampMw}" class="w-full accent-amber-600" />
          </div>
          <button data-sim-action="hvdc_pulse" class="w-full py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition">⚡ 触发 AllReduce 毫秒级脉冲冲击测试</button>
        </div>
      `;
    }
    if (lab.simType === 'robot_roi') {
      return `
        <div class="space-y-2.5">
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">相机外参角度标定误差 Δθ</span><span class="font-mono font-bold text-rose-600 dark:text-rose-400" data-val-for="errDeg">${params.errDeg.toFixed(1)}°</span></div>
            <input type="range" data-sim-param="errDeg" min="0.0" max="3.0" step="0.1" value="${params.errDeg}" class="w-full accent-rose-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">目标距离基座 d</span><span class="font-mono font-bold" data-val-for="targetDist">${params.targetDist.toFixed(2)} m</span></div>
            <input type="range" data-sim-param="targetDist" min="0.10" max="1.05" step="0.02" value="${params.targetDist}" class="w-full accent-teal-600" />
          </div>
          <div class="grid grid-cols-2 gap-2.5 pt-1 border-t border-stone-400/20">
            <div>
              <div class="flex justify-between text-[11px] mb-1"><span>整机+集成 Capex</span><span class="font-mono font-bold" data-val-for="capexWan">${params.capexWan}万</span></div>
              <input type="range" data-sim-param="capexWan" min="12" max="34" step="1" value="${params.capexWan}" class="w-full accent-amber-600" />
            </div>
            <div>
              <div class="flex justify-between text-[11px] mb-1"><span>替代人工年成本</span><span class="font-mono font-bold" data-val-for="laborWan">${params.laborWan}万</span></div>
              <input type="range" data-sim-param="laborWan" min="10" max="28" step="1" value="${params.laborWan}" class="w-full accent-teal-600" />
            </div>
            <div>
              <div class="flex justify-between text-[11px] mb-1"><span>产线有效 OEE</span><span class="font-mono font-bold text-teal-700 dark:text-teal-300" data-val-for="oeePct">${params.oeePct}%</span></div>
              <input type="range" data-sim-param="oeePct" min="55" max="98" step="1" value="${params.oeePct}" class="w-full accent-teal-600" />
            </div>
            <div>
              <div class="flex justify-between text-[11px] mb-1"><span>年维保费</span><span class="font-mono font-bold" data-val-for="maintWan">${params.maintWan.toFixed(1)}万</span></div>
              <input type="range" data-sim-param="maintWan" min="0.8" max="4.0" step="0.2" value="${params.maintWan}" class="w-full accent-amber-600" />
            </div>
          </div>
        </div>
      `;
    }
    if (lab.simType === 'llm_memory') {
      return `
        <div class="space-y-2.5">
          <div class="grid grid-cols-3 gap-1.5">
            ${Object.entries(GPU_PRESETS).map(([k, g]) => `
              <button data-sim-set="gpuKey:${k}" class="py-1.5 px-1.5 rounded-lg text-[11px] font-bold border transition ${params.gpuKey === k ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200' : 'surface-soft border-stone-400/25 text-body-secondary'}">${g.name.split(' ')[0]} ${g.vram}G</button>
            `).join('')}
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="text-[11px] font-semibold mb-1">模型参数量</div>
              <div class="grid grid-cols-4 gap-1">
                ${[7, 14, 32, 70].map(b => `<button data-sim-set="paramsB:${b}" class="py-1 rounded text-[11px] font-mono font-bold border ${params.paramsB === b ? 'bg-teal-600/20 border-teal-600/60 text-teal-900 dark:text-teal-200' : 'surface-soft border-stone-400/25'}">${b}B</button>`).join('')}
              </div>
            </div>
            <div>
              <div class="text-[11px] font-semibold mb-1">权重量化</div>
              <div class="grid grid-cols-3 gap-1">
                ${[16, 8, 4].map(bits => `<button data-sim-set="weightBits:${bits}" class="py-1 rounded text-[11px] font-mono font-bold border ${params.weightBits === bits ? 'bg-teal-600/20 border-teal-600/60 text-teal-900 dark:text-teal-200' : 'surface-soft border-stone-400/25'}">${bits === 16 ? 'FP16' : 'INT' + bits}</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="text-[11px] font-semibold mb-1">注意力架构</div>
              <div class="grid grid-cols-3 gap-1">
                ${[['MHA', 'MHA'], ['GQA8', 'GQA-8'], ['MLA', 'MLA']].map(([k, lbl]) => `<button data-sim-set="attnMode:${k}" class="py-1 rounded text-[11px] font-mono font-bold border ${params.attnMode === k ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200' : 'surface-soft border-stone-400/25'}">${lbl}</button>`).join('')}
              </div>
            </div>
            <div>
              <div class="text-[11px] font-semibold mb-1">KV Cache 精度</div>
              <div class="grid grid-cols-2 gap-1">
                ${[16, 8].map(bits => `<button data-sim-set="kvBits:${bits}" class="py-1 rounded text-[11px] font-mono font-bold border ${params.kvBits === bits ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200' : 'surface-soft border-stone-400/25'}">FP${bits}</button>`).join('')}
              </div>
            </div>
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">上下文长度 Context</span><span class="font-mono font-bold text-amber-700 dark:text-amber-300" data-val-for="seqK">${params.seqK}K tokens</span></div>
            <input type="range" data-sim-param="seqK" min="2" max="64" step="2" value="${params.seqK}" class="w-full accent-amber-600" />
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-semibold">并发 Batch Size</span><span class="font-mono font-bold" data-val-for="batch">${params.batch} 并发</span></div>
            <input type="range" data-sim-param="batch" min="1" max="12" step="1" value="${params.batch}" class="w-full accent-teal-600" />
          </div>
        </div>
      `;
    }
    // generic_param
    return `
      <div class="space-y-3">
        <div>
          <div class="flex justify-between text-xs mb-1"><span class="font-semibold">控制激进增益</span><span class="font-mono font-bold">${params.gain}</span></div>
          <input type="range" data-sim-param="gain" min="0.5" max="6.0" step="0.5" value="${params.gain}" class="w-full accent-amber-600" />
        </div>
        <div>
          <div class="flex justify-between text-xs mb-1"><span class="font-semibold">工况负载率</span><span class="font-mono font-bold">${params.load}%</span></div>
          <input type="range" data-sim-param="load" min="20" max="100" step="5" value="${params.load}" class="w-full accent-teal-600" />
        </div>
        <div>
          <div class="flex justify-between text-xs mb-1"><span class="font-semibold">设计冗余裕度</span><span class="font-mono font-bold">${params.margin}%</span></div>
          <input type="range" data-sim-param="margin" min="0" max="40" step="5" value="${params.margin}" class="w-full accent-teal-600" />
        </div>
      </div>
    `;
  }

  // ==================== EXPORT MARKDOWN LAB REPORT ====================
  function buildLabMarkdownReport(lab) {
    const m = getLabMastery(lab.id);
    const flags = computeLabStageFlags(lab);
    const params = getSimParams(lab);
    const code = engineState.codeDrafts[lab.id] || lab.codeChallenge.solutionCode;
    const today = new Date().toISOString().slice(0, 10);
    return `# ${lab.toolName} — 硬核实战实验报告

- **日期**：${today}
- **所属赛道**：${lab.domainLabel}
- **当前掌握度**：${flags.level}（${flags.count}/5 阶完成）
- **原始文献/工程参考**：${lab.link}

## 1. 工业故障背景与第一性原理
${lab.story}

- **认知盲点纠偏**：${lab.predictChallenge.revealTitle}
- **算术直觉**：${lab.predictChallenge.revealPlain}
- **硬核数理角**：${lab.predictChallenge.mathCorner}

## 2. 交互物理沙盒实测参数快照
\`\`\`json
${JSON.stringify(params, null, 2)}
\`\`\`
- 沙盒通关任务进度：${flags.doneMissions} / ${flags.totalMissions}

## 3. 亲手通过 5 组边界单元测试的核心实现
\`\`\`javascript
${code}
\`\`\`

### Python 等价工程实现（可直接迁入本地/真机项目）
\`\`\`python
${lab.codeChallenge.pythonRef}
\`\`\`

## 4. 我的费曼一句话复述（长期留存）
> ${m.feynmanText ? m.feynmanText.trim() : '（尚未填写费曼复述，建议用自己的大白话补充核心因果链与工程红线）'}

---
*Generated by AI Pulse 07:00 硬核交互实战工坊 2.0*
`;
  }

  // ==================== MAIN RENDERER ====================
  function stopActiveAnimations() {
    if (animFrameId) {
      clearInterval(animFrameId);
      animFrameId = null;
    }
  }

  function renderWorkbench(hostCtx) {
    stopActiveAnimations();
    const container = document.getElementById('workshopWorkbenchRoot');
    if (!container) return;

    const allLabs = getAllLabs(hostCtx);
    const savedWorkshops = (hostCtx && hostCtx.getSavedWorkshops) ? hostCtx.getSavedWorkshops() : [];
    const primaryDomain = (hostCtx && hostCtx.getPrimaryDomain) ? hostCtx.getPrimaryDomain() : 'sim2real-safety';

    // Update top KPIs
    let totalStages = 0;
    let doneStages = 0;
    let masteredLabs = 0;
    let dueCount = 0;
    allLabs.forEach(lab => {
      const f = computeLabStageFlags(lab);
      totalStages += 5;
      doneStages += f.count;
      if (f.count === 5) masteredLabs++;
      if (f.isDue) dueCount++;
    });

    const pct = totalStages > 0 ? Math.round((doneStages / totalStages) * 100) : 0;
    const progressEl = document.getElementById('workshopProgressText');
    const countEl = document.getElementById('workshopStepsCount');
    const bmCountEl = document.getElementById('workshopBookmarkCount');
    if (progressEl) progressEl.textContent = `${pct}%`;
    if (countEl) countEl.textContent = `精通 ${masteredLabs}/${allLabs.length} 靶场 · ${doneStages}/${totalStages} 阶${dueCount > 0 ? ` · ⏰ ${dueCount} 待复习` : ''}`;
    if (bmCountEl) bmCountEl.textContent = savedWorkshops.length;

    // Filter deck
    let visibleLabs = allLabs;
    if (engineState.domainFilter === 'bookmarked') {
      const bmSet = new Set(savedWorkshops.map(b => b.id || b.toolName));
      visibleLabs = allLabs.filter(l => bmSet.has(l.id) || bmSet.has(l.toolName));
    } else if (engineState.domainFilter === 'due') {
      visibleLabs = allLabs.filter(l => computeLabStageFlags(l).isDue);
    } else if (engineState.domainFilter !== 'all') {
      visibleLabs = allLabs.filter(l => l.domainId === engineState.domainFilter);
    }

    if (visibleLabs.length > 0 && !visibleLabs.some(l => l.id === engineState.activeLabId)) {
      engineState.activeLabId = visibleLabs[0].id;
    }
    const activeLab = allLabs.find(l => l.id === engineState.activeLabId) || allLabs[0];

    // Filter pills HTML
    const filters = [
      { id: 'all', label: `全部靶场 (${allLabs.length})` },
      { id: 'sim2real-safety', label: '战区 A · Sim2Real/安全' },
      { id: 'aidc-power', label: '战区 B · 算力电力/微网' },
      { id: 'embodied-robotics', label: '战区 C · 具身/产线ROI' },
      { id: 'llm-memory', label: 'AI 底层 · 大模型与显存' },
      { id: 'due', label: `⏰ 待复习 (${dueCount})` }
    ];

    const deckHtml = visibleLabs.length === 0 ? `
      <div class="glass-card rounded-2xl p-8 text-center space-y-2">
        <p class="text-sm font-bold">${engineState.domainFilter === 'due' ? '太棒了！今日艾宾浩斯队列暂无到期复习实验' : '当前筛选下暂无靶场'}</p>
        <p class="text-xs text-body-muted">完成任意靶场的第 5 阶费曼卡片后，系统会在 +1 天 / +3 天 / +7 天自动提醒你回来做 30 秒极速巩固。</p>
      </div>
    ` : `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        ${visibleLabs.map(lab => {
          const f = computeLabStageFlags(lab);
          const isActive = activeLab && lab.id === activeLab.id;
          const isPrimary = lab.domainId === primaryDomain;
          const dots = [f.s1, f.s2, f.s3, f.s4, f.s5].map(done =>
            `<span class="w-2 h-2 rounded-full ${done ? 'bg-teal-600 dark:bg-teal-400' : 'bg-stone-400/35'}"></span>`
          ).join('');
          return `
            <button data-select-lab="${lab.id}" class="text-left glass-card rounded-2xl p-3.5 transition flex flex-col justify-between gap-2.5 ${
              isActive ? 'ring-2 ring-amber-500/80 bg-amber-500/8 dark:bg-amber-500/12' : 'hover:border-amber-500/50'
            }">
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-1">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    lab.domainId === 'llm-memory'
                      ? 'bg-purple-500/15 text-purple-800 dark:text-purple-200 border border-purple-500/30'
                      : 'bg-teal-600/12 text-teal-800 dark:text-teal-300 border border-teal-600/25'
                  }">${lab.domainId === 'llm-memory' ? '大模型/显存' : lab.domainLabel.split('·')[0].trim()}</span>
                  ${f.isDue ? '<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300">⏰ 到期</span>' : (isPrimary ? '<span class="text-[10px] font-bold text-amber-700 dark:text-amber-300">★ 主攻</span>' : '')}
                </div>
                <div class="text-xs font-bold leading-snug line-clamp-2">${escapeHtml(lab.toolName.replace(/^实战 \d+ · /, ''))}</div>
                <div class="text-[11px] text-body-muted leading-relaxed line-clamp-2">${escapeHtml(lab.hook)}</div>
              </div>
              <div class="flex items-center justify-between pt-2 border-t border-stone-400/15">
                <div class="flex items-center gap-1" title="五阶通关进度">${dots}</div>
                <span class="text-[10px] font-mono font-bold ${f.count === 5 ? 'text-teal-700 dark:text-teal-400' : 'text-body-muted'}">${f.level}</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;

    // Active Lab Workbench HTML
    const activeHtml = activeLab ? renderActiveLabHtml(activeLab, hostCtx) : '';

    container.innerHTML = `
      <div class="flex flex-wrap items-center gap-1.5">
        ${filters.map(ft => `
          <button data-lab-filter="${ft.id}" class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
            engineState.domainFilter === ft.id
              ? 'bg-amber-500/20 border-amber-500/60 text-amber-900 dark:text-amber-200'
              : 'surface-soft border-stone-400/25 text-body-secondary hover:border-amber-500/45'
          }">${ft.label}</button>
        `).join('')}
      </div>
      ${deckHtml}
      ${activeHtml}
    `;

    if (global.lucide) global.lucide.createIcons();

    // Hydrate interactive Canvas if currently on Stage 2
    if (activeLab && engineState.activeStage === 2) {
      hydrateActiveSimulator(activeLab, hostCtx);
    }
  }

  function renderActiveLabHtml(lab, hostCtx) {
    const m = getLabMastery(lab.id);
    const f = computeLabStageFlags(lab);
    const stage = engineState.activeStage;
    const isBm = (hostCtx && hostCtx.isWorkshopBookmarked) ? hostCtx.isWorkshopBookmarked(lab) : false;

    const stagesMeta = [
      { n: 1, title: '1. 盲测下注', sub: '打破直觉幻觉', done: f.s1 },
      { n: 2, title: '2. 物理沙盒', sub: `玩坏再救 (${f.doneMissions}/${f.totalMissions})`, done: f.s2 },
      { n: 3, title: '3. 排错靶场', sub: '手写过 5 测', done: f.s3 },
      { n: 4, title: '4. 边界拷问', sub: `老兵压测 (${f.passedQuizzes}/${f.totalQuizzes})`, done: f.s4 },
      { n: 5, title: '5. 费曼留存', sub: '防遗忘+导出', done: f.s5 }
    ];

    let stageBody = '';
    if (stage === 1) {
      const pc = lab.predictChallenge;
      const picked = m.predictPick;
      const revealed = !!m.predictDone;
      const hit = revealed && Number(picked) === Number(pc.answerIndex);
      stageBody = `
        <div class="space-y-4">
          <div class="rounded-2xl p-4 sm:p-5 bg-amber-500/8 dark:bg-amber-500/10 border border-amber-500/30 space-y-2">
            <div class="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
              <i data-lucide="flame" class="w-4 h-4"></i>真实翻车现场（先看故事，绝不先甩公式墙）
            </div>
            <p class="text-sm leading-relaxed text-[var(--text-primary)]">${escapeHtml(lab.story)}</p>
          </div>

          <div class="rounded-2xl p-4 sm:p-5 surface-soft border border-stone-400/25 space-y-3">
            <div class="text-sm font-bold text-[var(--text-primary)]">${escapeHtml(pc.question)}</div>
            <div class="space-y-2">
              ${pc.options.map((opt, idx) => {
                let cls = 'bg-[var(--bg-card)] border-stone-400/25 hover:border-amber-500/60 text-body-secondary';
                if (revealed) {
                  if (idx === pc.answerIndex) cls = 'bg-teal-600/18 border-teal-600/60 text-teal-950 dark:text-teal-100 font-semibold';
                  else if (idx === picked) cls = 'bg-rose-500/15 border-rose-500/55 text-rose-900 dark:text-rose-200';
                }
                return `<button data-predict-opt="${idx}" class="w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition ${cls}">${escapeHtml(opt)}</button>`;
              }).join('')}
            </div>

            ${revealed ? `
              <div class="rounded-xl p-4 border space-y-2.5 ${hit ? 'bg-teal-600/12 border-teal-600/40' : 'bg-amber-500/12 border-amber-500/45'}">
                <div class="text-sm font-extrabold ${hit ? 'text-teal-800 dark:text-teal-300' : 'text-amber-900 dark:text-amber-200'}">
                  ${hit ? '🎯 工程直觉精准命中！' : '⚡ 认知冲突触发（记住这个反直觉瞬间，留存率提升 5 倍！）'} — ${escapeHtml(pc.revealTitle)}
                </div>
                <p class="text-xs sm:text-sm leading-relaxed text-[var(--text-primary)]">${escapeHtml(pc.revealPlain)}</p>
                <details class="text-xs rounded-lg p-2.5 bg-[var(--bg-card)] border border-stone-400/20">
                  <summary class="cursor-pointer font-semibold text-teal-700 dark:text-teal-300">📐 展开「硬核数理角」（可选严谨推导）</summary>
                  <p class="mt-2 font-mono text-[11px] sm:text-xs leading-relaxed text-body-secondary">${escapeHtml(pc.mathCorner)}</p>
                </details>
                <div class="pt-1 flex justify-end">
                  <button data-goto-stage="2" class="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition flex items-center gap-1.5">
                    进入第 2 阶：去交互沙盒亲手验证并把它“玩坏” <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
            ` : `<div class="text-xs text-body-muted italic">👆 请先凭直觉下注选择一项，解锁第一性物理真相与交互物理沙盒。</div>`}
          </div>
        </div>
      `;
    } else if (stage === 2) {
      const params = getSimParams(lab);
      const missions = (lab.simConfig && lab.simConfig.missions) || [];
      stageBody = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-7 space-y-3">
            <div class="rounded-2xl overflow-hidden border border-stone-400/25 bg-[var(--bg-card)] p-2">
              <canvas id="activeLabCanvas" class="w-full h-[290px] sm:h-[320px] block rounded-xl ${lab.simType === 'robot_roi' ? 'cursor-crosshair' : ''}"></canvas>
            </div>
            <div id="activeLabTelemetry" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5"></div>
          </div>

          <div class="lg:col-span-5 space-y-3.5">
            <div class="rounded-2xl p-4 surface-soft border border-stone-400/25 space-y-3">
              <div class="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between">
                <span class="flex items-center gap-1.5"><i data-lucide="sliders" class="w-3.5 h-3.5"></i>实时物理参数调校与故障注入</span>
                <button data-sim-action="reset_params" class="text-[11px] font-normal text-body-muted hover:text-amber-700 underline">恢复默认</button>
              </div>
              ${renderSimControlsHtml(lab, params)}
            </div>

            <div class="rounded-2xl p-4 surface-soft border border-teal-600/30 space-y-2.5">
              <div class="text-xs font-bold text-teal-800 dark:text-teal-300 flex items-center justify-between">
                <span>🎯 沙盒自动判定通关任务（完成 ≥ 2 项过关）</span>
                <span id="activeLabMissionsCounter" class="font-mono">${f.doneMissions}/${f.totalMissions}</span>
              </div>
              <div id="activeLabMissionsList" class="space-y-2">
                ${missions.map(ms => {
                  const ok = !!(m.simMissions && m.simMissions[ms.id]);
                  return `
                    <div class="p-2.5 rounded-xl border text-xs transition ${ok ? 'bg-teal-600/15 border-teal-600/45' : 'bg-[var(--bg-card)] border-stone-400/20'}">
                      <div class="font-bold flex items-center gap-1.5 ${ok ? 'text-teal-800 dark:text-teal-200' : ''}">
                        <span>${ok ? '✅' : '⬜'}</span><span>${escapeHtml(ms.title)}</span>
                      </div>
                      <div class="text-[11px] text-body-muted mt-0.5 pl-5">${escapeHtml(ms.hint)}</div>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="pt-1 flex justify-end">
                <button data-goto-stage="3" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition flex items-center gap-1.5">
                  进入第 3 阶：动手修复 Bug 并过 5 组单元测试 <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (stage === 3) {
      const ch = lab.codeChallenge;
      const draft = engineState.codeDrafts[lab.id] !== undefined ? engineState.codeDrafts[lab.id] : ch.starterCode;
      const res = engineState.codeResults[lab.id];
      const hLvl = engineState.hintLevel[lab.id] || 0;
      const showSol = !!engineState.showSolution[lab.id];
      const showPy = !!engineState.showPythonRef[lab.id];

      stageBody = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-7 space-y-3">
            <div class="rounded-2xl p-4 bg-amber-500/8 border border-amber-500/30 space-y-1.5">
              <div class="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <i data-lucide="wrench" class="w-4 h-4"></i>${escapeHtml(ch.title)}
              </div>
              <p class="text-xs text-body-secondary whitespace-pre-line leading-relaxed">${escapeHtml(ch.brief)}</p>
            </div>

            <div class="rounded-2xl bg-[#1D1814] border border-stone-700/70 overflow-hidden">
              <div class="px-3.5 py-2 bg-[#27201B] border-b border-stone-700/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span class="font-mono text-amber-300 font-semibold">${escapeHtml(ch.fnName)}.js · 浏览器零配置实时判题</span>
                <div class="flex items-center gap-1.5">
                  <button data-code-action="reset" class="px-2 py-1 rounded-lg bg-stone-700/60 hover:bg-stone-700 text-stone-200 text-[11px] transition">重置 Bug 代码</button>
                  <button data-code-action="hint" class="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[11px] transition">💡 提示 (${hLvl}/${ch.hints.length})</button>
                  <button data-code-action="toggle_sol" class="px-2 py-1 rounded-lg bg-stone-700/60 hover:bg-stone-700 text-stone-300 text-[11px] transition">${showSol ? '隐藏参考解' : '看参考正解'}</button>
                </div>
              </div>
              <textarea id="activeLabCodeEditor" spellcheck="false" class="w-full h-[270px] p-3.5 bg-transparent text-[#F4EDE4] font-mono text-xs leading-relaxed focus:outline-none resize-y">${escapeHtml(draft)}</textarea>
              <div class="px-3.5 py-2.5 bg-[#27201B] border-t border-stone-700/70 flex flex-wrap items-center justify-between gap-2">
                <button data-code-action="toggle_py" class="text-[11px] text-teal-300 hover:underline flex items-center gap-1">
                  🐍 ${showPy ? '收起等价 Python 工程源码' : '展开等价 Python 工程源码（可用于本地项目）'}
                </button>
                <button data-code-action="run_tests" class="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow">
                  <i data-lucide="play" class="w-3.5 h-3.5"></i>运行 ${ch.testCases.length} 组边界单元测试
                </button>
              </div>
            </div>

            ${hLvl > 0 ? `
              <div class="rounded-xl p-3.5 bg-amber-500/10 border border-amber-500/35 space-y-1.5 text-xs">
                <div class="font-bold text-amber-900 dark:text-amber-200">💡 渐进排错提示</div>
                ${ch.hints.slice(0, hLvl).map(ht => `<p class="text-body-secondary">• ${escapeHtml(ht)}</p>`).join('')}
              </div>
            ` : ''}

            ${showSol ? `
              <div class="rounded-xl bg-[#221D19] border border-teal-600/40 p-3.5 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-teal-300 font-bold">参考正解（建议先自己改通，再对比优雅写法）</span>
                  <button data-code-action="apply_sol" class="px-2 py-1 rounded bg-teal-600/30 hover:bg-teal-600/45 text-teal-100 text-[11px]">填入编辑器验证</button>
                </div>
                <pre class="text-[11px] font-mono text-[#F2EAE0] overflow-x-auto"><code>${escapeHtml(ch.solutionCode)}</code></pre>
              </div>
            ` : ''}

            ${showPy ? `
              <div class="rounded-xl bg-[#221D19] border border-stone-700/60 p-3.5 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-amber-300 font-mono font-bold">Python 等价工程实现（含全部边界护栏）</span>
                  <button data-copy-raw="${encodeURIComponent(ch.pythonRef)}" class="copy-raw-btn px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[11px]">一键复制 Python</button>
                </div>
                <pre class="text-[11px] font-mono text-[#F2EAE0] overflow-x-auto"><code>${escapeHtml(ch.pythonRef)}</code></pre>
              </div>
            ` : ''}
          </div>

          <div class="lg:col-span-5 space-y-3">
            <div class="rounded-2xl p-4 surface-soft border border-stone-400/25 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold">🧪 自动化边界测试矩阵</span>
                ${res ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${res.allPassed ? 'bg-teal-600/20 text-teal-800 dark:text-teal-200' : 'bg-rose-500/15 text-rose-800 dark:text-rose-200'}">${res.allPassed ? '✅ 全部通关！' : `${res.cases.filter(c => c.passed).length}/${res.cases.length} 通过`}</span>` : '<span class="text-[11px] text-body-muted">点击左侧「运行单元测试」</span>'}
              </div>

              ${res && res.error ? `<div class="p-3 rounded-xl bg-rose-500/15 border border-rose-500/45 text-xs text-rose-800 dark:text-rose-200 font-mono">${escapeHtml(res.error)}</div>` : ''}

              <div class="space-y-2">
                ${(res && res.cases && res.cases.length ? res.cases : ch.testCases.map(tc => ({ ...tc, pending: true }))).map(tc => `
                  <div class="p-2.5 rounded-xl border text-xs space-y-1 ${
                    tc.pending ? 'bg-[var(--bg-card)] border-stone-400/20' : (tc.passed ? 'bg-teal-600/12 border-teal-600/40' : 'bg-rose-500/12 border-rose-500/45')
                  }">
                    <div class="font-bold flex items-center justify-between gap-1">
                      <span>${tc.pending ? '⬜' : (tc.passed ? '✅' : '❌')} ${escapeHtml(tc.name)}</span>
                    </div>
                    <div class="text-[11px] text-body-muted">${escapeHtml(tc.why)}</div>
                    ${!tc.pending && !tc.passed ? `
                      <div class="font-mono text-[10px] pt-1 space-y-0.5">
                        <div class="text-teal-700 dark:text-teal-300">期望: ${escapeHtml(JSON.stringify(tc.expected))}</div>
                        <div class="text-rose-700 dark:text-rose-300">实际: ${escapeHtml(tc.err ? 'Error: ' + tc.err : JSON.stringify(tc.actual))}</div>
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </div>

              <div class="pt-1 flex justify-end">
                <button data-goto-stage="4" class="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition flex items-center gap-1.5">
                  进入第 4 阶：一线老兵边界拷问 <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (stage === 4) {
      const quizzes = lab.edgeQuizzes || [];
      stageBody = `
        <div class="space-y-4">
          <div class="text-xs text-body-secondary">拒绝“B/C 一眼假”的送分选择题！以下为真实工程评审与技术面试高频陷阱题，请逐题攻破：</div>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            ${quizzes.map((q, qIdx) => {
              const userAns = m.quizAnswers ? m.quizAnswers[q.id] : undefined;
              const answered = userAns !== undefined;
              const right = answered && Number(userAns) === Number(q.answerIndex);
              return `
                <div class="rounded-2xl p-4 sm:p-5 surface-soft border border-stone-400/25 space-y-3">
                  <div class="flex items-start justify-between gap-2">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300">压测考题 ${qIdx + 1}/${quizzes.length}</span>
                    ${answered ? `<span class="text-xs font-bold ${right ? 'text-teal-700 dark:text-teal-400' : 'text-rose-600 dark:text-rose-400'}">${right ? '✅ 攻破' : '⚠ 踩坑了'}</span>` : ''}
                  </div>
                  <div class="text-sm font-bold leading-snug">${escapeHtml(q.question)}</div>
                  <div class="space-y-2">
                    ${q.options.map((opt, oIdx) => {
                      let cls = 'bg-[var(--bg-card)] border-stone-400/25 hover:border-teal-600/55 text-body-secondary';
                      if (answered) {
                        if (oIdx === Number(q.answerIndex)) cls = 'bg-teal-600/18 border-teal-600/60 text-teal-950 dark:text-teal-100 font-semibold';
                        else if (oIdx === Number(userAns)) cls = 'bg-rose-500/15 border-rose-500/55 text-rose-900 dark:text-rose-200';
                      }
                      return `<button data-edge-quiz="${escapeHtml(q.id)}" data-edge-opt="${oIdx}" class="w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition ${cls}">${escapeHtml(opt)}</button>`;
                    }).join('')}
                  </div>
                  ${answered ? `
                    <div class="rounded-xl p-3 bg-teal-600/10 border border-teal-600/30 text-xs leading-relaxed">
                      <strong class="text-teal-800 dark:text-teal-300">🎯 一线老兵心法：</strong>${escapeHtml(q.veteranTip)}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
          <div class="flex justify-end">
            <button data-goto-stage="5" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition flex items-center gap-1.5">
              进入第 5 阶：费曼复述 + 加入 1/3/7 天防遗忘队列 <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      `;
    } else {
      // Stage 5: Feynman Recall + Spaced Repetition + Export Report
      const fp = lab.feynmanPrompt;
      const text = m.feynmanText || '';
      const lower = text.toLowerCase();
      const matchedKw = (fp.keywords || []).filter(k => lower.includes(k.toLowerCase()));
      const nextRevLabel = m.nextReviewAt
        ? (Date.now() >= m.nextReviewAt ? '⏰ 已到艾宾浩斯复习时间！重新检验一次即可升级至下一周期' : `📅 下次防遗忘提醒：${new Date(m.nextReviewAt).toLocaleDateString('zh-CN')}（已完成 ${m.reviewCount || 1} 轮）`)
        : '完成后自动加入 +1 天 → +3 天 → +7 天艾宾浩斯复习队列';

      stageBody = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-7 space-y-3">
            <div class="rounded-2xl p-4 sm:p-5 surface-soft border border-teal-600/30 space-y-3">
              <div class="text-xs font-bold text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                <i data-lucide="brain" class="w-4 h-4"></i>费曼输出检验（讲得出来，才是真学会！）
              </div>
              <p class="text-sm font-semibold">${escapeHtml(fp.prompt)}</p>
              <textarea id="activeFeynmanInput" rows="4" placeholder="${escapeHtml(fp.placeholder)}" class="w-full p-3.5 rounded-xl bg-[var(--bg-card)] border border-stone-400/30 focus:border-teal-600 focus:outline-none text-xs sm:text-sm leading-relaxed">${escapeHtml(text)}</textarea>
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-body-muted">核心因果要素启发：</span>
                  ${(fp.keywords || []).slice(0, 6).map(k => {
                    const hit = lower.includes(k.toLowerCase());
                    return `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono ${hit ? 'bg-teal-600/20 text-teal-800 dark:text-teal-200 font-bold' : 'surface-soft text-body-muted border border-stone-400/20'}">${hit ? '✓ ' : ''}${escapeHtml(k)}</span>`;
                  }).join('')}
                </div>
                <span class="text-[11px] font-mono text-body-muted">已覆盖 ${matchedKw.length} 个核心词</span>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span class="text-[11px] text-body-muted">${nextRevLabel}</span>
                <button data-feynman-action="save_complete" class="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition flex items-center gap-1.5">
                  <i data-lucide="check-circle-2" class="w-4 h-4"></i>保存费曼复述 & 登记防遗忘复习
                </button>
              </div>
            </div>
          </div>

          <div class="lg:col-span-5 space-y-3">
            <div class="rounded-2xl p-4 sm:p-5 surface-soft border border-amber-500/35 space-y-3">
              <div class="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <i data-lucide="file-text" class="w-4 h-4"></i>把本次实战沉淀为可复用工程资产
              </div>
              <p class="text-xs text-body-secondary leading-relaxed">一键打包你的<strong>预测纠偏 + 沙盒调参快照 + 通过 5 测的代码（含等价 Python 源码）+ 费曼复述</strong>，生成标准 Markdown 实验报告，直接放进你的 GitHub 学习库或简历项目附件！</p>
              <div class="grid grid-cols-2 gap-2">
                <button data-feynman-action="copy_md" class="py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/45 text-amber-900 dark:text-amber-200 text-xs font-bold transition flex items-center justify-center gap-1.5">
                  <i data-lucide="copy" class="w-3.5 h-3.5"></i>复制 Markdown
                </button>
                <button data-feynman-action="download_md" class="py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5">
                  <i data-lucide="download" class="w-3.5 h-3.5"></i>下载 .md 报告
                </button>
              </div>
              <div class="pt-2 border-t border-stone-400/20 flex items-center justify-between text-xs">
                <span class="text-body-muted">当前靶场掌握等级</span>
                <span class="font-mono font-extrabold text-teal-700 dark:text-teal-400">${f.level} (${f.count}/5 阶)</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="glass-card rounded-2xl p-4 sm:p-6 space-y-5">
        <!-- Active Lab Header -->
        <div class="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-4 border-b border-stone-400/20">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-600/12 text-teal-800 dark:text-teal-300 border border-teal-600/25">${escapeHtml(lab.badge)}</span>
              <span class="text-[11px] text-body-muted font-mono">⏱ 预计 ${lab.estimatedMin || 8} 分钟真掌握</span>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${f.count === 5 ? 'bg-teal-600/20 text-teal-800 dark:text-teal-200' : 'surface-soft text-body-secondary'}">${f.level}</span>
            </div>
            <h3 class="text-lg sm:text-xl font-extrabold leading-snug">${escapeHtml(lab.toolName)}</h3>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <a href="${escapeHtml(lab.dailyLink || lab.link)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl border border-stone-400/30 hover:border-amber-500/60 text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1 transition">
              文献/仓库 <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
            </a>
            <button data-lab-bm="${lab.id}" class="p-2 rounded-xl border transition ${isBm ? 'bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300' : 'border-stone-400/25 text-body-muted hover:border-amber-500/50'}" title="${isBm ? '取消收藏该靶场' : '永久收藏该靶场'}">
              <i data-lucide="bookmark" class="w-4 h-4"></i>
            </button>
          </div>
        </div>

        <!-- 5-Stage Mastery Stepper -->
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
          ${stagesMeta.map(st => `
            <button data-goto-stage="${st.n}" class="text-left px-3 py-2.5 rounded-xl border transition ${
              stage === st.n
                ? 'bg-amber-500/18 border-amber-500/70 text-amber-950 dark:text-amber-100 shadow-sm'
                : (st.done ? 'bg-teal-600/10 border-teal-600/35 text-teal-900 dark:text-teal-200' : 'surface-soft border-stone-400/20 text-body-secondary hover:border-amber-500/45')
            }">
              <div class="flex items-center justify-between text-xs font-bold">
                <span>${st.title}</span>
                <span>${st.done ? '✅' : (stage === st.n ? '▶' : '○')}</span>
              </div>
              <div class="text-[10px] opacity-80 mt-0.5">${st.sub}</div>
            </button>
          `).join('')}
        </div>

        <!-- Active Stage Content -->
        <div>${stageBody}</div>
      </div>
    `;
  }

  // ==================== HYDRATE LIVE CANVAS & INTERACTIONS ====================
  function hydrateActiveSimulator(lab, hostCtx) {
    const canvas = document.getElementById('activeLabCanvas');
    const telemetryEl = document.getElementById('activeLabTelemetry');
    if (!canvas) return;
    const params = getSimParams(lab);

    const redraw = () => {
      let missionUpdated = false;
      if (lab.simType === 'cbf') missionUpdated = renderCbfSimulator(lab, canvas, telemetryEl, params);
      else if (lab.simType === 'mixed_crit') renderMcSimulator(lab, canvas, telemetryEl, params);
      else if (lab.simType === 'hvdc_microgrid') missionUpdated = renderHvdcSimulator(lab, canvas, telemetryEl, params);
      else if (lab.simType === 'robot_roi') missionUpdated = renderRobotRoiSimulator(lab, canvas, telemetryEl, params);
      else if (lab.simType === 'llm_memory') missionUpdated = renderLlmMemorySimulator(lab, canvas, telemetryEl, params);
      else missionUpdated = renderGenericSimulator(lab, canvas, telemetryEl, params);

      if (missionUpdated) {
        updateMissionsOnly(lab, hostCtx);
      }
    };

    redraw();

    // Live oscilloscope ticker for Mixed-Criticality RTOS
    if (lab.simType === 'mixed_crit') {
      ensureMcRuntime(params);
      animFrameId = setInterval(() => {
        if (!document.getElementById('activeLabCanvas')) {
          stopActiveAnimations();
          return;
        }
        const changed = stepMcRuntime(lab, getSimParams(lab));
        renderMcSimulator(lab, document.getElementById('activeLabCanvas'), document.getElementById('activeLabTelemetry'), getSimParams(lab));
        if (changed) updateMissionsOnly(lab, hostCtx);
      }, 180);
    }

    // Drag/click support on Robot Workspace canvas
    if (lab.simType === 'robot_roi') {
      const handleCanvasPoint = ev => {
        const rect = canvas.getBoundingClientRect();
        const midX = rect.width * 0.48;
        const px = ev.clientX - rect.left;
        const py = ev.clientY - rect.top;
        if (px > midX) return;
        const cx = midX * 0.5;
        const cy = rect.height * 0.55;
        const scale = Math.min(midX * 0.4, rect.height * 0.38);
        const dx = (px - cx) / scale;
        const dy = -(py - cy) / scale;
        const dist = Math.min(1.05, Math.max(0.08, Math.hypot(dx, dy)));
        const angleDeg = Math.atan2(dy, dx) * 180 / Math.PI;
        params.targetDist = Number(dist.toFixed(2));
        params.targetAngleDeg = Math.round(angleDeg);
        const distSlider = document.querySelector('[data-sim-param="targetDist"]');
        const distVal = document.querySelector('[data-val-for="targetDist"]');
        if (distSlider) distSlider.value = params.targetDist;
        if (distVal) distVal.textContent = `${params.targetDist.toFixed(2)} m`;
        redraw();
      };
      let dragging = false;
      canvas.onmousedown = e => { dragging = true; handleCanvasPoint(e); };
      canvas.onmousemove = e => { if (dragging) handleCanvasPoint(e); };
      window.addEventListener('mouseup', () => { dragging = false; }, { once: false });
    }
  }

  function updateMissionsOnly(lab, hostCtx) {
    const m = getLabMastery(lab.id);
    const listEl = document.getElementById('activeLabMissionsList');
    if (listEl && lab.simConfig && lab.simConfig.missions) {
      listEl.innerHTML = lab.simConfig.missions.map(ms => {
        const ok = !!(m.simMissions && m.simMissions[ms.id]);
        return `
          <div class="p-2.5 rounded-xl border text-xs transition ${ok ? 'bg-teal-600/15 border-teal-600/45' : 'bg-[var(--bg-card)] border-stone-400/20'}">
            <div class="font-bold flex items-center gap-1.5 ${ok ? 'text-teal-800 dark:text-teal-200' : ''}">
              <span>${ok ? '✅' : '⬜'}</span><span>${escapeHtml(ms.title)}</span>
            </div>
            <div class="text-[11px] text-body-muted mt-0.5 pl-5">${escapeHtml(ms.hint)}</div>
          </div>
        `;
      }).join('');
    }
    const counterEl = document.getElementById('activeLabMissionsCounter');
    if (counterEl && lab.simConfig && lab.simConfig.missions) {
      const doneCnt = lab.simConfig.missions.filter(ms => !!(m.simMissions && m.simMissions[ms.id])).length;
      counterEl.textContent = `${doneCnt}/${lab.simConfig.missions.length}`;
    }
    // Also refresh top progress KPI without tearing down canvas
    const allLabs = getAllLabs(hostCtx);
    let totalStages = 0, doneStages = 0, masteredLabs = 0;
    allLabs.forEach(l => {
      const fl = computeLabStageFlags(l);
      totalStages += 5;
      doneStages += fl.count;
      if (fl.count === 5) masteredLabs++;
    });
    const progressEl = document.getElementById('workshopProgressText');
    const countEl = document.getElementById('workshopStepsCount');
    if (progressEl) progressEl.textContent = `${Math.round((doneStages / Math.max(1, totalStages)) * 100)}%`;
    if (countEl) countEl.textContent = `精通 ${masteredLabs}/${allLabs.length} 靶场 · ${doneStages}/${totalStages} 阶`;
    if (hostCtx && hostCtx.showToast) hostCtx.showToast('🎯 恭喜达成一个沙盒通关任务！');
  }

  // ==================== EVENT DELEGATION ====================
  let boundHostCtx = null;

  function bindWorkbenchEvents(hostCtx) {
    boundHostCtx = hostCtx;
    const root = document.getElementById('workshopWorkbenchRoot');
    if (!root || root.dataset.wbBound === '1') return;
    root.dataset.wbBound = '1';

    root.addEventListener('click', e => {
      const allLabs = getAllLabs(boundHostCtx);
      const activeLab = allLabs.find(l => l.id === engineState.activeLabId) || allLabs[0];

      const filterBtn = e.target.closest('[data-lab-filter]');
      if (filterBtn) {
        engineState.domainFilter = filterBtn.dataset.labFilter;
        renderWorkbench(boundHostCtx);
        return;
      }

      const selectLabBtn = e.target.closest('[data-select-lab]');
      if (selectLabBtn) {
        engineState.activeLabId = selectLabBtn.dataset.selectLab;
        const m = getLabMastery(engineState.activeLabId);
        // Smart resume: jump to first incomplete stage!
        const fl = computeLabStageFlags(allLabs.find(l => l.id === engineState.activeLabId));
        engineState.activeStage = !fl.s1 ? 1 : !fl.s2 ? 2 : !fl.s3 ? 3 : !fl.s4 ? 4 : 5;
        renderWorkbench(boundHostCtx);
        return;
      }

      const stageBtn = e.target.closest('[data-goto-stage]');
      if (stageBtn) {
        engineState.activeStage = Number(stageBtn.dataset.gotoStage);
        renderWorkbench(boundHostCtx);
        return;
      }

      const bmBtn = e.target.closest('[data-lab-bm]');
      if (bmBtn && boundHostCtx && boundHostCtx.toggleWorkshopBookmark) {
        boundHostCtx.toggleWorkshopBookmark(activeLab);
        renderWorkbench(boundHostCtx);
        return;
      }

      // Stage 1: Predict Bet
      const predBtn = e.target.closest('[data-predict-opt]');
      if (predBtn && activeLab) {
        const idx = Number(predBtn.dataset.predictOpt);
        const m = getLabMastery(activeLab.id);
        m.predictPick = idx;
        m.predictDone = true;
        saveMastery();
        renderWorkbench(boundHostCtx);
        return;
      }

      // Stage 2: Simulator Discrete Buttons & Fault Injectors
      const setBtn = e.target.closest('[data-sim-set]');
      if (setBtn && activeLab) {
        const [k, rawV] = setBtn.dataset.simSet.split(':');
        const params = getSimParams(activeLab);
        params[k] = isNaN(Number(rawV)) ? rawV : Number(rawV);
        renderWorkbench(boundHostCtx);
        return;
      }

      const presetBtn = e.target.closest('[data-sim-preset]');
      if (presetBtn && activeLab) {
        const params = getSimParams(activeLab);
        if (presetBtn.dataset.simPreset === 'cbf_crash') {
          Object.assign(params, { u_ai: 2.0, alpha: 6.5, delayMs: 50, noiseM: 0.0 });
        } else if (presetBtn.dataset.simPreset === 'cbf_sweet') {
          Object.assign(params, { u_ai: 1.6, alpha: 2.0, delayMs: 35, noiseM: 0.0 });
        }
        renderWorkbench(boundHostCtx);
        return;
      }

      const simAct = e.target.closest('[data-sim-action]');
      if (simAct && activeLab) {
        const act = simAct.dataset.simAction;
        const params = getSimParams(activeLab);
        if (act === 'reset_params') {
          engineState.simParams[activeLab.id] = { ...(activeLab.simConfig ? activeLab.simConfig.defaults : {}) };
          mcSimRuntime = null;
          renderWorkbench(boundHostCtx);
          return;
        }
        if (act === 'mc_shared') { params.isolated = false; renderWorkbench(boundHostCtx); return; }
        if (act === 'mc_isolated') { params.isolated = true; renderWorkbench(boundHostCtx); return; }
        if (act === 'mc_gc') {
          const rt = ensureMcRuntime(params);
          rt.gcRemaining = 10;
          if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('💥 已注入 45ms AI 显存 GC 卡顿尖峰！观察上方示波器');
          return;
        }
        if (act === 'mc_crc') {
          const rt = ensureMcRuntime(params);
          rt.latchedFault = true;
          rt.faultReason = 'CRC_FAULT_STOP (LATCHED)';
          if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('📡 已注入传感器 CRC 坏包，安全核进入故障锁存！');
          return;
        }
        if (act === 'mc_estop') {
          const rt = ensureMcRuntime(params);
          rt.latchedFault = true;
          rt.faultReason = 'STO_HARD_STOP (LATCHED)';
          if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('🛑 硬件急停已拍下并锁存！');
          return;
        }
        if (act === 'mc_reset') {
          const rt = ensureMcRuntime(params);
          rt.latchedFault = false;
          rt.faultReason = '';
          rt.gcRemaining = 0;
          rt.wcetViolations = 0;
          if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('🔄 已完成人工安全确认并复位系统');
          return;
        }
        if (act === 'hvdc_pulse') {
          hvdcSimRuntime.pulseTime = Date.now();
          hydrateActiveSimulator(activeLab, boundHostCtx);
          if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('⚡ 已触发 100MW AllReduce 脉冲冲击！请观察频率最低点');
          return;
        }
      }

      // Stage 3: Live Code Judge Actions
      const codeAct = e.target.closest('[data-code-action]');
      if (codeAct && activeLab) {
        const act = codeAct.dataset.codeAction;
        const ed = document.getElementById('activeLabCodeEditor');
        if (ed) engineState.codeDrafts[activeLab.id] = ed.value;

        if (act === 'reset') {
          engineState.codeDrafts[activeLab.id] = activeLab.codeChallenge.starterCode;
          engineState.codeResults[activeLab.id] = null;
          renderWorkbench(boundHostCtx);
          return;
        }
        if (act === 'hint') {
          const cur = engineState.hintLevel[activeLab.id] || 0;
          engineState.hintLevel[activeLab.id] = Math.min(activeLab.codeChallenge.hints.length, cur + 1);
          renderWorkbench(boundHostCtx);
          return;
        }
        if (act === 'toggle_sol') {
          engineState.showSolution[activeLab.id] = !engineState.showSolution[activeLab.id];
          renderWorkbench(boundHostCtx);
          return;
        }
        if (act === 'apply_sol') {
          engineState.codeDrafts[activeLab.id] = activeLab.codeChallenge.solutionCode;
          renderWorkbench(boundHostCtx);
          return;
        }
        if (act === 'toggle_py') {
          engineState.showPythonRef[activeLab.id] = !engineState.showPythonRef[activeLab.id];
          renderWorkbench(boundHostCtx);
          return;
        }
        if (act === 'run_tests') {
          const code = ed ? ed.value : (engineState.codeDrafts[activeLab.id] || activeLab.codeChallenge.starterCode);
          engineState.codeDrafts[activeLab.id] = code;
          const result = runCodeJudge(activeLab, code);
          engineState.codeResults[activeLab.id] = result;
          if (result.allPassed) {
            const m = getLabMastery(activeLab.id);
            m.codePassed = true;
            saveMastery();
            if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('🏆 5 组边界单元测试全部通过！第 3 阶通关！');
          } else {
            if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('❌ 还有边界用例未通过，请查看测试矩阵的期望/实际差异诊断');
          }
          renderWorkbench(boundHostCtx);
          return;
        }
      }

      // Stage 4: Adversarial Edge-Case Quizzes
      const eqBtn = e.target.closest('[data-edge-quiz]');
      if (eqBtn && activeLab) {
        const qId = eqBtn.dataset.edgeQuiz;
        const optIdx = Number(eqBtn.dataset.edgeOpt);
        const m = getLabMastery(activeLab.id);
        if (!m.quizAnswers) m.quizAnswers = {};
        m.quizAnswers[qId] = optIdx;
        saveMastery();
        renderWorkbench(boundHostCtx);
        return;
      }

      // Stage 5: Feynman Save & Markdown Export
      const feyAct = e.target.closest('[data-feynman-action]');
      if (feyAct && activeLab) {
        const act = feyAct.dataset.feynmanAction;
        const inputEl = document.getElementById('activeFeynmanInput');
        const m = getLabMastery(activeLab.id);
        if (inputEl) {
          m.feynmanText = inputEl.value;
          saveMastery();
        }
        if (act === 'save_complete') {
          if (!m.feynmanText || m.feynmanText.trim().length < 18) {
            if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('请至少用 18 个字写下你自己的因果链总结（拒绝敷衍打卡！）');
            return;
          }
          const intervalsDays = [1, 3, 7, 15];
          const nextIdx = Math.min(intervalsDays.length - 1, m.reviewCount || 0);
          const days = intervalsDays[nextIdx];
          m.completedAt = Date.now();
          m.reviewCount = (m.reviewCount || 0) + 1;
          m.nextReviewAt = Date.now() + days * 24 * 3600 * 1000;
          saveMastery();
          if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast(`🎉 费曼留存已保存！已自动安排 +${days} 天后防遗忘闪电复习`);
          renderWorkbench(boundHostCtx);
          return;
        }
        if (act === 'copy_md') {
          const md = buildLabMarkdownReport(activeLab);
          if (boundHostCtx && boundHostCtx.copyTextToClipboard) boundHostCtx.copyTextToClipboard(md);
          return;
        }
        if (act === 'download_md') {
          const md = buildLabMarkdownReport(activeLab);
          const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${activeLab.id}_lab_report_${new Date().toISOString().slice(0, 10)}.md`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          if (boundHostCtx && boundHostCtx.showToast) boundHostCtx.showToast('📄 已下载可复用 Markdown 工程实验报告！');
          return;
        }
      }
    });

    // Live slider & textarea input handlers (smooth zero-re-render Canvas update!)
    root.addEventListener('input', e => {
      const allLabs = getAllLabs(boundHostCtx);
      const activeLab = allLabs.find(l => l.id === engineState.activeLabId) || allLabs[0];
      if (!activeLab) return;

      if (e.target.matches('[data-sim-param]')) {
        const key = e.target.dataset.simParam;
        const val = Number(e.target.value);
        const params = getSimParams(activeLab);
        params[key] = val;

        // Update readout span smoothly
        const readout = root.querySelector(`[data-val-for="${key}"]`);
        if (readout) {
          if (key === 'u_ai') readout.textContent = `${val.toFixed(1)} m/s`;
          else if (key === 'alpha') readout.textContent = `${val.toFixed(1)}`;
          else if (key === 'delayMs' || key === 'aiAvgMs' || key === 'watchdogMs') readout.textContent = `${val} ms`;
          else if (key === 'noiseM') readout.textContent = `±${(val * 100).toFixed(1)} cm`;
          else if (key === 'rackKw') readout.textContent = `${val} kW`;
          else if (key === 'pulseRatio' || key === 'oeePct') readout.textContent = `${val}%`;
          else if (key === 'bessMw') readout.textContent = `${val} MW`;
          else if (key === 'gridRampMw') readout.textContent = `${val} MW/s`;
          else if (key === 'errDeg') readout.textContent = `${val.toFixed(1)}°`;
          else if (key === 'targetDist') readout.textContent = `${val.toFixed(2)} m`;
          else if (key === 'capexWan' || key === 'laborWan') readout.textContent = `${val}万`;
          else if (key === 'maintWan') readout.textContent = `${val.toFixed(1)}万`;
          else if (key === 'seqK') readout.textContent = `${val}K tokens`;
          else if (key === 'batch') readout.textContent = `${val} 并发`;
          else readout.textContent = `${val}`;
        }

        // Direct smooth redraw without losing slider focus!
        const canvas = document.getElementById('activeLabCanvas');
        const tel = document.getElementById('activeLabTelemetry');
        if (canvas) {
          let missionUpdated = false;
          if (activeLab.simType === 'cbf') missionUpdated = renderCbfSimulator(activeLab, canvas, tel, params);
          else if (activeLab.simType === 'mixed_crit') renderMcSimulator(activeLab, canvas, tel, params);
          else if (activeLab.simType === 'hvdc_microgrid') missionUpdated = renderHvdcSimulator(activeLab, canvas, tel, params);
          else if (activeLab.simType === 'robot_roi') missionUpdated = renderRobotRoiSimulator(activeLab, canvas, tel, params);
          else if (activeLab.simType === 'llm_memory') missionUpdated = renderLlmMemorySimulator(activeLab, canvas, tel, params);
          else missionUpdated = renderGenericSimulator(activeLab, canvas, tel, params);
          if (missionUpdated) updateMissionsOnly(activeLab, boundHostCtx);
        }
        return;
      }

      if (e.target.id === 'activeLabCodeEditor') {
        engineState.codeDrafts[activeLab.id] = e.target.value;
        return;
      }

      if (e.target.id === 'activeFeynmanInput') {
        const m = getLabMastery(activeLab.id);
        m.feynmanText = e.target.value;
        saveMastery();
      }
    });

    // Support Tab key indentation inside code editor
    root.addEventListener('keydown', e => {
      if (e.target.id === 'activeLabCodeEditor' && e.key === 'Tab') {
        e.preventDefault();
        const el = e.target;
        const start = el.selectionStart;
        const end = el.selectionEnd;
        el.value = el.value.substring(0, start) + '  ' + el.value.substring(end);
        el.selectionStart = el.selectionEnd = start + 2;
      }
    });
  }

  // ==================== PUBLIC API ====================
  global.WorkshopEngine = {
    init(hostCtx) {
      loadMastery();
      bindWorkbenchEvents(hostCtx);
      renderWorkbench(hostCtx);
    },
    render(hostCtx) {
      loadMastery();
      bindWorkbenchEvents(hostCtx);
      renderWorkbench(hostCtx);
    },
    setFilter(filterId, hostCtx) {
      engineState.domainFilter = filterId;
      renderWorkbench(hostCtx);
    },
    selectLabByDomainOrId(key, hostCtx) {
      const allLabs = getAllLabs(hostCtx);
      const found = allLabs.find(l => l.id === key || l.domainId === key);
      if (found) {
        engineState.activeLabId = found.id;
        engineState.domainFilter = 'all';
        renderWorkbench(hostCtx);
      }
    },
    exportMasteryBundle() {
      loadMastery();
      return {
        version: 'workshop_engine_v2',
        exportedAt: new Date().toISOString(),
        mastery: engineState.mastery
      };
    },
    importMasteryBundle(bundle) {
      if (bundle && bundle.mastery && typeof bundle.mastery === 'object') {
        loadMastery();
        Object.assign(engineState.mastery, bundle.mastery);
        saveMastery();
        return true;
      }
      return false;
    },
    getFlagshipLabs() {
      return FLAGSHIP_LABS;
    },
    redrawCanvasIfVisible(hostCtx) {
      const allLabs = getAllLabs(hostCtx);
      const activeLab = allLabs.find(l => l.id === engineState.activeLabId);
      if (activeLab && engineState.activeStage === 2 && document.getElementById('activeLabCanvas')) {
        hydrateActiveSimulator(activeLab, hostCtx);
      }
    }
  };
})(window);
