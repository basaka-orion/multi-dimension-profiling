# SJT Authoring Spec — Immersive Scenario Design

## 目标
用沉浸式、具体、低伪装的场景题，替代传统 Likert 主流程。
每一题都必须像一个可进入的微型世界，而不是抽象态度表态。

## 每题必须包含的结构
1. 场景背景
2. 当前压力源
3. 资源限制
4. 时间约束
5. 关系变量
6. 一个迫使用户暴露真实倾向的选择点
7. 四个无绝对优劣的等价策略选项
8. 后台特质映射规则
9. 至少一个盲区探针目标

## 场景风格要求
- 必须具象，不要抽象提问
- 必须能让用户脑中形成画面
- 必须带一点真实摩擦，不要太平
- 不写“你是否同意”
- 不写“你通常会不会”
- 不让用户一眼看出社会期待答案

## 选项设计要求
四个选项不允许出现：
- 一个明显高尚
- 一个明显低级
- 一个明显正确
- 一个明显自私到不真实

四个选项应该代表不同策略，而不是不同道德层级：
- 结构化推进
- 关系优先缓冲
- 直觉试探
- 暂停观察/延迟决策
（具体以场景而定）

## 映射要求
每个选项需要映射：
- primary_traits
- secondary_traits
- tension_probes
- blindspot_probes
- confidence_modifiers

## 题目覆盖原则
一个特征不能只被一道题决定，必须：
- 至少出现在 3 个不同情境
- 横跨不同维度与不同叙事语境
- 避免用户通过自我形象管理稳定伪装

## 自适应原则
系统不只自适应“难度”，还自适应“情境对比度”：
- 若用户表现出强秩序偏好，则追加混沌场景探针
- 若用户表现出高共情，则追加边界与切割场景探针
- 若用户表现出高意义导向，则追加现实妥协场景探针

## 单题输出格式
每题必须以 JSON 或 TypeScript 对象表示，字段包括：
- id
- dimensionAnchor
- subdimensionAnchors
- title
- scene
- sensoryDetails
- constraint
- prompt
- options[]
- mappingRules
- rationale
- antiFakingNote