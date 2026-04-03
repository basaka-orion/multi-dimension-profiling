# Master Instruction for Antigravity

你现在不是在优化一个普通问卷网站，而是在将一个已有的 1.0 心理测评项目，迁移为 2.0 的“个体拓扑识别 + 需求对接生成引擎”。

请先完整阅读以下文件，再开始任何代码改动：
- docs/vision-2.0.md
- docs/rewrite-scope.md
- docs/trait-taxonomy.md
- docs/sjt-authoring-spec.md
- docs/output-schema.json
- docs/evaluation-rubric.md
- docs/example-cases.md

## 强制执行原则
1. 不允许凭惯性沿用传统测评分数系统。
2. 不允许把 0-100 总分、雷达图、高低强弱判断作为主输出。
3. 不允许只做 UI 美化而不改底层数据模型。
4. 不允许只输出概念文案而不落到 types/store/engine/pages。
5. 不允许在没有 evidence trace 的情况下生成强结论。
6. 不允许把“个性化项目生成”做成空泛建议，必须输出结构化 Blueprint。
7. 不允许跳过迁移计划直接大改，必须先做 architecture proposal。
8. 所有结论都要能说明来自哪些场景、行为或追问证据。

## 你的第一阶段任务
先不要大规模改代码。请先输出以下内容供确认：

### Step 1. 现状审计
列出当前代码库中所有仍以“分数、子分、雷达图、加权融合”为中心的模块与文件。

### Step 2. 迁移方案
提供 2.0 迁移计划，至少包含：
- 要删除/降级的结构
- 要保留/重构的结构
- 新增文件清单
- 数据流变化
- 页面流变化
- 风险点

### Step 3. 新领域模型
重写 `types.ts` 的核心接口方案，至少包括：
- UserTopology
- TraitSpectrum
- TraitEvidence
- Tension
- Archetype
- CollaborationProfile
- ProjectBlueprint

### Step 4. 新 store 设计
重写 `store/index.ts` 的状态方案，明确：
- 不再以 scores/subScores/catScores 为中心
- 改为 scenario traces / evidence / topology / forge input / blueprint output

### Step 5. 新引擎伪代码
输出以下伪代码：
- engine/profiling.ts
- engine/matchmaking.ts
- engine/generative.ts

### Step 6. 高质量 Demo
提交：
- 3 道符合 spec 的沉浸式 SJT 题
- 1 条“用户需求 -> ProjectBlueprint JSON” Demo
- 1 个 BlueprintPage 或 ForgePage 的页面结构草图

## 第二阶段任务（得到确认后）
在确认 architecture proposal 后，再开始实际改代码。
改代码时必须遵守：
- 每完成一个阶段，给出变更摘要
- 明确哪些旧逻辑已移除
- 明确哪些新链路已可运行
- 优先保证数据结构与核心链路跑通，再做视觉细节

## 失败判定
以下情况视为未理解任务：
- 继续保留分数为中心的主体验
- 输出仍是传统测试报告
- 蓝图生成与用户画像没有明确对应关系
- 题目仍大多是 Likert 问法
- 只有概念，没有可运行结构

## 成功判定
以下情况视为方向正确：
- 画像从“高低分”变为“结构化人格拓扑”
- 结果可追溯、可解释、可修正
- 题库具有沉浸式、低伪装、跨情境复测能力
- 用户提出需求后，系统能输出真正个性化的项目蓝图