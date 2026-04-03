# Rewrite Scope — 1.0 to 2.0

## 当前 1.0 现状
现有系统已经具备：
- React + TypeScript + Vite 前端架构
- Zustand 持久化状态
- 七维度、40 子维度、120 题
- AVG 沉浸式 5轴 + 8 场景
- 6 个认知/博弈游戏
- IRT/CAT 自适应
- DeepSeek 对话能力
- ReportPage 画像报告页面

## 1.0 中需要废除或降级的部分
以下结构不能继续作为系统核心：
- `scores: Record<dimId, number>`
- `subScores: Record<dimId, Record<subId, number>>`
- 所有以 0-100 为主输出的函数
- 雷达图与传统维度对比主页面
- “高低强弱”作为最终诊断语言

重点清理对象：
- `engine/scoring.ts`
- `engine/fusion.ts` 中以分数融合为中心的逻辑
- `store/index.ts` 中以 `scores/subScores/catScores` 为中心的状态
- `pages/ReportPage.tsx` 旧输出模式

## 可保留并重构的部分
以下内容应视为 2.0 的基础资产：
- 七维理论骨架与 40 个子维度
- AVG 动态脚本机制
- 游戏行为数据采集机制
- CAT 的“自适应”思想
- DeepSeek 生成能力
- 已有 UI 设计风格、动画语言、沉浸氛围

## 2.0 新增模块
必须新增：
- `engine/profiling.ts`
- `engine/matchmaking.ts`
- `engine/generative.ts`
- `pages/ForgePage.tsx` 或 `pages/BlueprintPage.tsx`
- `docs/` 下的规范性文档读取支持（仅作为开发依据）
- 新的 `types.ts` 拓扑模型
- 新的 evidence-based store 结构

## 开发原则
- 优先重构领域模型，再改页面
- 优先保证结果结构正确，再做 UI 美化
- 所有“类型/原型/张力/匹配”输出，都必须有证据链支持
- 任何回退到传统打分系统的实现都视为偏航