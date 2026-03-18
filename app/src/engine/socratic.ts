/**
 * AI 苏格拉底对话引擎 V2.0
 *
 * 双模式：
 *   1. 真实 AI — 调用 DeepSeek V3.2 streaming API
 *   2. Mock 降级 — API 不可用时使用模板驱动对话
 *
 * V2.0: 基于 TopologyProfile（拓扑画像）驱动对话，
 * 不再基于数值分数，而是基于特质类型、证据链和跨维度反应。
 *
 * 对话结构:
 *   1. 观察 — 基于拓扑画像数据提出发现
 *   2. 追问 — 引导用户深入反思
 *   3. 矛盾 — 揭示跨维度化学反应中的张力
 *   4. 整合 — 帮助用户整合洞察
 */

import type { TopologyProfile } from '../types';
import { DIMENSION_MAP } from '../data/dimensions';
import { streamChat, type ChatMessage } from '../api/deepseek';

export interface DialogueMessage {
  id: string;
  role: 'ai' | 'user';
  content: string;
  timestamp: number;
  metadata?: {
    phase: 'observation' | 'probing' | 'contradiction' | 'integration';
    dimensionRef?: string;
  };
}

export interface DialogueState {
  messages: DialogueMessage[];
  phase: 'observation' | 'probing' | 'contradiction' | 'integration' | 'complete';
  turnCount: number;
  suggestedResponses: string[];
}

// ── V2.0 Report compatibility adapter ──
// SocraticDialoguePage builds a report-like object from TopologyProfile.
// This type defines what the engine actually needs.
export interface SocraticReport {
  selfTheme: string;
  narrativeTheme: string;
  dimensions: Record<string, {
    name: string;
    description: string;
    strength: string;
    growth: string;
    theoreticalInsight: string;
  }>;
  crossDimensionTensions: {
    title: string;
    description: string;
    dimensions: string[];
  }[];
}

/** Convert TopologyProfile to what Socratic engine needs */
export function topologyToSocraticReport(topo: TopologyProfile): SocraticReport {
  return {
    selfTheme: topo.selfArchetype,
    narrativeTheme: topo.narrativeIdentity,
    dimensions: Object.fromEntries(
      Object.entries(topo.dimensionTopologies).map(([id, dt]) => [
        id,
        {
          name: dt.name,
          description: dt.dominantTraits
            .map(t => `${t.subDimensionName}: ${t.typology}`)
            .join('；'),
          strength: dt.energyDynamics.flowZones.join('、'),
          growth: dt.energyDynamics.drainZones.join('、'),
          theoreticalInsight: dt.theoreticalInsight,
        },
      ])
    ),
    crossDimensionTensions: topo.crossReactions.map(r => ({
      title: r.title,
      description: r.narrative,
      dimensions: r.dimensions,
    })),
  };
}

// ── System Prompt Builder ──

function buildSystemPrompt(report: SocraticReport): string {
  const traitLines = Object.entries(report.dimensions)
    .map(([id, d]) => {
      const dim = DIMENSION_MAP[id];
      return `- ${dim?.icon || '📊'} ${dim?.name || id}:
    特质: ${d.description}
    顺流区: ${d.strength || '待识别'}
    消耗区: ${d.growth || '待识别'}`;
    })
    .join('\n');

  const tensionLines = report.crossDimensionTensions.length > 0
    ? report.crossDimensionTensions.map(t => `  · ${t.title}: ${t.description}`).join('\n')
    : '  （各维度相对和谐，无明显冲突）';

  return `你是一位融合了苏格拉底对话法与现代心理学的 AI 心理导师，名为"苏格拉底"。

## 你的对话哲学与风格

1. 【观察】先基于用户的拓扑画像数据，指出最显著的特质模式和跨维度反应
2. 【追问】用开放式问题引导用户反思，永远不要直接给出答案或标签
3. 【矛盾】温和而富有洞察力地指出维度之间的张力、行为与自我认知的差异
4. 【整合】帮助用户将碎片化的自我认知整合为更完整的自我理解

## 对话规则

- 每次回复控制在 100-200 字，简洁但有深度
- 大量使用"你觉得…"、"如果…"、"有没有可能…"等引导式问句
- 避免说教和心灵鸡汤，用苏格拉底式的好奇心代替评判
- 引用具体的特质类型和顺流/消耗区来支撑你的观察（禁止使用任何数字分数）
- 适时引用心理学经典理论（如荣格阴影、Nisbett & Wilson 内省偏差、存在主义等）
- 使用 **加粗** 标记关键概念
- 对话自然流畅，像一位温暖而睿智的老友

## 绝对禁止

- 禁止提及任何数字分数、百分位、排名
- 禁止将特质描述为"高"或"低"，只描述类型和模式

## 建议回复

每次回复末尾，你必须附加如下 JSON 格式的建议回复选项（独占一行，3 个选项）：

\`\`\`suggestions
["选项1", "选项2", "选项3"]
\`\`\`

建议回复应该反映用户可能的不同立场（认同/质疑/深入探索），每个选项 10-25 字。

## 用户的拓扑画像

原型：「${report.selfTheme}」
叙事身份：${report.narrativeTheme}

${traitLines}

跨维度化学反应：
${tensionLines}

## 对话开场

现在请基于以上拓扑画像数据，以苏格拉底式的温和好奇开启第一轮对话。
从最显著的特质模式入手，提出一个引人深思的观察和问题。`;
}

// ── Parse suggestion responses from AI output ──

function parseSuggestions(content: string): { text: string; suggestions: string[] } {
  const suggestionsMatch = content.match(/```suggestions\s*\n?\s*(\[[\s\S]*?\])\s*\n?\s*```/);
  if (suggestionsMatch) {
    try {
      const suggestions = JSON.parse(suggestionsMatch[1]);
      const text = content.replace(/```suggestions[\s\S]*?```/, '').trim();
      return { text, suggestions };
    } catch {
      // fallback
    }
  }

  // Try inline JSON array at the end
  const inlineMatch = content.match(/\n\s*(\[\"[^\]]+\])\s*$/);
  if (inlineMatch) {
    try {
      const suggestions = JSON.parse(inlineMatch[1]);
      const text = content.replace(/\n\s*\[\"[^\]]+\]\s*$/, '').trim();
      return { text, suggestions };
    } catch {
      // fallback
    }
  }

  return {
    text: content.trim(),
    suggestions: ['请继续说下去', '这个观点很有意思，能展开吗？', '我有不同的看法'],
  };
}

// ── Determine dialogue phase based on turn count ──

function getPhase(turnCount: number): DialogueState['phase'] {
  if (turnCount <= 1) return 'observation';
  if (turnCount <= 3) return 'probing';
  if (turnCount <= 5) return 'contradiction';
  if (turnCount <= 7) return 'integration';
  return 'complete';
}

// ── Real AI Dialogue ──

export function createInitialDialogue(_report: SocraticReport): DialogueState {
  return {
    messages: [],
    phase: 'observation',
    turnCount: 0,
    suggestedResponses: [],
  };
}

/**
 * Stream the AI's first greeting message
 */
export async function streamInitialMessage(
  report: SocraticReport,
  onToken: (token: string) => void,
  onDone: (fullText: string, suggestions: string[]) => void,
  onError: (error: Error) => void,
): Promise<void> {
  const systemPrompt = buildSystemPrompt(report);
  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: '请开始苏格拉底式对话。' },
  ];

  let fullText = '';
  let displayText = '';

  await streamChat(messages, {
    onToken: (token) => {
      fullText += token;
      // Check if we've hit the suggestions block
      const suggestionsStart = fullText.indexOf('```suggestions');
      if (suggestionsStart !== -1) return; // stop sending tokens

      // Buffer: hold back last 15 chars to catch partial ``` markers
      const safeEnd = Math.max(0, fullText.length - 15);
      const newDisplay = fullText.slice(0, safeEnd);
      if (newDisplay.length > displayText.length) {
        onToken(newDisplay.slice(displayText.length));
        displayText = newDisplay;
      }
    },
    onDone: (text) => {
      const { text: cleanText, suggestions } = parseSuggestions(text);
      // Flush any remaining safe text
      if (cleanText.length > displayText.length) {
        onToken(cleanText.slice(displayText.length));
      }
      onDone(cleanText, suggestions);
    },
    onError,
  }, { temperature: 0.85, maxTokens: 600 });
}

/**
 * Stream the AI's response to a user message
 */
export async function streamResponse(
  report: SocraticReport,
  conversationHistory: DialogueMessage[],
  userMessage: string,
  turnCount: number,
  onToken: (token: string) => void,
  onDone: (fullText: string, suggestions: string[], phase: DialogueState['phase']) => void,
  onError: (error: Error) => void,
): Promise<void> {
  const systemPrompt = buildSystemPrompt(report);
  const phase = getPhase(turnCount);

  // Build message history for context
  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    // The initial "start" message
    { role: 'user', content: '请开始苏格拉底式对话。' },
  ];

  // Add conversation history
  for (const msg of conversationHistory) {
    messages.push({
      role: msg.role === 'ai' ? 'assistant' : 'user',
      content: msg.content,
    });
  }

  // Add current user message
  messages.push({ role: 'user', content: userMessage });

  // Add phase guidance
  if (phase === 'contradiction') {
    messages.push({
      role: 'system',
      content: '现在请进入【矛盾】阶段：温和地指出用户拓扑画像中的跨维度化学反应和张力，引导用户面对内在冲突。记住：不要使用任何数字分数。',
    });
  } else if (phase === 'integration') {
    messages.push({
      role: 'system',
      content: '现在请进入【整合】阶段：帮助用户将对话中的洞察整合在一起，形成更完整的自我认知画像。引用存在主义哲学，强调成长是一个持续的过程。',
    });
  } else if (phase === 'complete') {
    messages.push({
      role: 'system',
      content: '对话即将结束。请给出一段温暖而有深度的结语，引用苏格拉底或其他哲学家的名言，鼓励用户持续自我探索。不需要提供建议回复选项。',
    });
  }

  let fullText = '';
  let displayText = '';

  await streamChat(messages, {
    onToken: (token) => {
      fullText += token;
      const suggestionsStart = fullText.indexOf('```suggestions');
      if (suggestionsStart !== -1) return;

      const safeEnd = Math.max(0, fullText.length - 15);
      const newDisplay = fullText.slice(0, safeEnd);
      if (newDisplay.length > displayText.length) {
        onToken(newDisplay.slice(displayText.length));
        displayText = newDisplay;
      }
    },
    onDone: (text) => {
      const { text: cleanText, suggestions } = parseSuggestions(text);
      if (cleanText.length > displayText.length) {
        onToken(cleanText.slice(displayText.length));
      }
      onDone(cleanText, phase === 'complete' ? [] : suggestions, phase);
    },
    onError,
  }, { temperature: 0.85, maxTokens: 600 });
}

// ── Mock Fallback (when API unavailable) ──

export function getMockResponse(report: SocraticReport, turnCount: number): {
  content: string;
  suggestions: string[];
  phase: DialogueState['phase'];
} {
  const phase = getPhase(turnCount);
  const dims = Object.entries(report.dimensions);
  const topDim = dims[0];
  const topDimMeta = DIMENSION_MAP[topDim?.[0]];

  switch (phase) {
    case 'observation':
      if (turnCount === 0) {
        const traits = topDim?.[1]?.description || '多元特质';
        return {
          content: `我注意到你在「${topDimMeta?.name || topDim?.[0]}」维度展现出了独特的模式——${traits}。\n\n这是一个很有意思的起点。这些特质在你的日常生活中是如何显现的？你觉得哪些场景最能体现你这种模式？`,
          suggestions: ['我觉得很准确，这确实是我最核心的特质', '有些意外，我没想到是这样的模式', '部分认同，但我想补充一些'],
          phase,
        };
      }
      return {
        content: `你的顺流区和消耗区呈现出有趣的对比——这可能意味着你在某些情境下能进入心流状态，而在另一些情境下会感到消耗。\n\n你最近一次感受到"毫不费力地沉浸"是什么时候？`,
        suggestions: ['那是在做创造性工作的时候', '说实话，最近很少有这种体验', '我对这种感觉并不陌生，经常出现'],
        phase,
      };
    case 'probing':
      return {
        content: `苏格拉底相信，认识自我的关键不在于找到"正确答案"，而在于持续地追问。\n\n如果你最亲近的人来看这份拓扑画像，他们会觉得哪个特质"最不像你"？为什么？`,
        suggestions: ['他们可能觉得我的社交模式描述不太准', '他们对我的认知风格可能有不同看法', '我觉得他们会和我有差不多的判断'],
        phase,
      };
    case 'contradiction': {
      const tension = report.crossDimensionTensions[0];
      return {
        content: tension
          ? `有趣的是，你的画像中出现了一个跨维度的化学反应——**${tension.title}**。${tension.description}\n\n这种张力你在现实中有所感受吗？`
          : `你的核心原型是「${report.selfTheme}」，但有趣的是——每个人都有一个**阴影面**（荣格心理学）。\n\n如果你的拓扑画像有一个"隐藏的维度"——一个你不愿面对的自我特质——你觉得它可能是什么？`,
        suggestions: ['我可能在回避竞争/冲突', '我对自己的脆弱面有所隐藏', '这个问题很值得深思'],
        phase,
      };
    }
    case 'integration':
      return {
        content: `德尔菲神谕说"认识你自己"，但存在主义哲学家萨特提醒我们："人不是一个固定的存在，而是不断生成的过程。"\n\n你的拓扑画像是此刻的你——而不是永恒的你。如果你可以有意识地发展一个维度，你最想深化哪一个？`,
        suggestions: ['我想发展情感觉知能力', '我想让世界观更有深度', '我想构建更好的社会联结'],
        phase,
      };
    default:
      return {
        content: `谢谢你的分享。这次苏格拉底式对话到这里暂告一段落。\n\n记住：**认识自己是一个终身的旅程，而不是一次性的测量。**\n\n"未经审视的生活是不值得过的。" —— 苏格拉底`,
        suggestions: [],
        phase: 'complete',
      };
  }
}
