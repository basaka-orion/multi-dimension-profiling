/**
 * DeepSeek AI 总结服务
 * 将用户的多维度评测数据发送给 DeepSeek V3，生成个性化的全方位自我画像叙事
 */

import type { TopologyProfile, GameResult, CATResponse } from '../types';
import { DIMENSIONS } from '../data/dimensions';

const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY;
const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

interface AISummaryInput {
  topology: TopologyProfile;
  completedDimensions: string[];
  avgCompleted: boolean;
  gameResults: GameResult[];
  catResponses: Record<string, CATResponse[]>;
}

/** 构建发送给 AI 的结构化 prompt */
function buildPrompt(input: AISummaryInput): string {
  const { topology, completedDimensions, avgCompleted, gameResults, catResponses } = input;

  // 1. 收集维度拓扑数据
  const dimensionSummaries = DIMENSIONS
    .filter(d => topology.dimensionTopologies[d.id])
    .map(d => {
      const dt = topology.dimensionTopologies[d.id];
      const traits = dt.dominantTraits
        .filter(t => t.typology !== '待识别')
        .map(t => `  - ${t.subDimensionName}: ${t.typology}（${t.description}）\n    心流区: ${t.flowZone} | 耗能区: ${t.energyDrainer}`)
        .join('\n');
      return `### ${d.icon} ${d.name}\n协作角色: ${dt.collaborationRole}\n${traits || '  （数据不足）'}`;
    })
    .join('\n\n');

  // 2. 跨维度化学反应
  const reactions = topology.crossReactions
    .map(r => `- **${r.title}**（${r.reactionType === 'resonance' ? '共振' : r.reactionType === 'friction' ? '摩擦' : r.reactionType === 'catalyst' ? '催化' : '悖论'}）: ${r.narrative}`)
    .join('\n');

  // 3. 数据完备度
  const dataCompleteness = [
    `问卷量表: ${completedDimensions.length}/8 维度`,
    `AVG 情境: ${avgCompleted ? '已完成' : '未完成'}`,
    `行为实验: ${gameResults.length}/6 个游戏`,
    `CAT 自适应: ${Object.keys(catResponses).length}/8 维度`,
  ].join(' | ');

  // 4. 置信度信息
  const confidenceInfo = Object.entries(topology.confidenceMap)
    .map(([dimId, conf]) => {
      const dim = DIMENSIONS.find(d => d.id === dimId);
      return `${dim?.icon || '📊'} ${dim?.name || dimId}: ${Math.round(conf * 100)}%`;
    })
    .join(' | ');

  return `你是一位资深的心理学研究者和个人发展顾问，擅长将复杂的心理测量数据转化为有温度、有深度、有洞察力的个人画像报告。

以下是一位用户通过多维度心理评测系统得到的拓扑画像数据。请基于这些数据，为该用户生成一份**全方位自我认知总结报告**。

## 用户的拓扑原型
**${topology.selfArchetype}**

## 叙事身份
${topology.narrativeIdentity}

## 各维度画像
${dimensionSummaries}

## 跨维度化学反应
${reactions || '暂无检测到的跨维度反应'}

## 数据完备度
${dataCompleteness}

## 各维度置信度
${confidenceInfo}

---

## 输出要求

请生成一份 중综合报告，包含以下部分（使用 Markdown 格式）：

### 1. 🌟 你的核心画像（约 200 字）
用第二人称「你」写一段温暖但精准的整体画像描述，概括此人最显著的特质组合。避免空洞的夸赞。

### 2. 🔮 独特优势 DNA（3-5 条）
列出此人最有辨识度的优势组合，每条包含一个具体的应用建议。

### 3. ⚡ 能量管理地图
分两栏：
- **心流触发器**：什么场景、任务、人际结构能让此人进入最佳状态
- **能量黑洞**：什么会快速耗尽此人的心理资源

### 4. 🧬 内在张力与成长契机（2-3 个）
指出此人性格中的内在矛盾/张力，并将其重新框定为成长机遇。

### 5. 🎯 理想工作与协作建议
基于全部数据，推荐最适合此人的：
- 工作类型和角色
- 理想协作伙伴特质
- 需要避免的工作环境

### 6. 📝 给自己的一封短信（约 100 字）
以此人的视角，写一段给自己的话，帮助他们在迷茫时重新锚定自我。

请确保报告：
- 使用中文
- 语气温暖但不浮夸，洞察力强但不评判
- 每个结论都有数据支撑（引用具体的类型名称）
- 避免通用的、谁都适用的建议`;
}

/** 调用 DeepSeek API */
export async function generateAISummary(input: AISummaryInput): Promise<string> {
  if (!DEEPSEEK_API_KEY) {
    throw new Error('DeepSeek API Key 未配置');
  }

  const prompt = buildPrompt(input);

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: '你是一位专业的心理测量数据分析师和生涯发展顾问。' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 3000,
      stream: false,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`DeepSeek API 请求失败: ${response.status} — ${err}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '生成失败，请重试。';
}

/** 流式调用 DeepSeek API（用于 UI 打字机效果） */
export async function* streamAISummary(input: AISummaryInput): AsyncGenerator<string> {
  if (!DEEPSEEK_API_KEY) {
    throw new Error('DeepSeek API Key 未配置');
  }

  const prompt = buildPrompt(input);

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: '你是一位专业的心理测量数据分析师和生涯发展顾问。' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 3000,
      stream: true,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`DeepSeek API 请求失败: ${response.status} — ${err}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('无法读取流');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed === 'data: [DONE]') continue;
      if (!trimmed.startsWith('data: ')) continue;

      try {
        const json = JSON.parse(trimmed.slice(6));
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        // 跳过解析错误
      }
    }
  }
}
