/**
 * V2.0 造物匹配引擎 — 锻造炉 (The Forge)
 *
 * 将用户的 TopologyProfile 与创作需求碰撞，
 * 通过 DeepSeek V3.2 生成量身定制的执行蓝图。
 */

import type { TopologyProfile, ForgeBlueprint } from '../types';
import { streamChat } from '../api/deepseek';

/** 构建锻造 System Prompt */
export function buildForgePrompt(
  topology: TopologyProfile,
  demand: string,
): { role: 'system' | 'user'; content: string }[] {
  // 提取关键特质
  const traitSummary = Object.values(topology.dimensionTopologies)
    .flatMap(dt => dt.dominantTraits)
    .filter(t => t.typology !== '待识别')
    .map(t => `• ${t.subDimensionName}: ${t.typology} — 心流区：${t.flowZone} / 高耗能区：${t.energyDrainer}`)
    .join('\n');

  // 提取跨维度反应
  const reactionSummary = topology.crossReactions
    .map(r => `• ${r.title}(${r.reactionType}): ${r.narrative}`)
    .join('\n');

  // 协作角色
  const collabRoles = Object.values(topology.dimensionTopologies)
    .map(dt => `• ${dt.name}: ${dt.collaborationRole}`)
    .join('\n');

  const systemPrompt = `你是一位极其专业的造物匹配顾问。你的任务是根据用户的客观拓扑画像和创作需求，生成一份高度定制化、可直接执行的行动蓝图。

## 用户拓扑画像

原型: ${topology.selfArchetype}

### 显性特质清单
${traitSummary}

### 跨维度化学反应
${reactionSummary || '(暂无)'}

### 协作角色画像
${collabRoles}

## 输出要求

请严格按照以下 JSON 格式输出（不要添加 markdown 代码块标记）:
{
  "flowStrategy": ["3-5条顺流区策略，说明用户在这个项目中哪些环节会如鱼得水，以及如何最大化利用"],
  "drainMitigation": ["3-5条高耗能缓解方案，说明哪些环节会极度耗能，以及如何规避或外包"],
  "collaboratorSpec": "一段话描述理想协作者/AI工具的画像——什么特质的人或工具能完美补位",
  "actionPlan": [
    {"phase": "阶段名","tasks": ["具体任务清单"], "rationale": "为什么这样安排——基于用户的具体特质"}
  ]
}

## 关键原则
1. 每条策略必须引用用户的具体特质类型名（如"基于你的【直觉驱动型】思维风格"）
2. 不使用通用建议，每条都必须是量身定制的
3. 行动计划按时间顺序分 3-5 个阶段
4. 如果用户有跨维度张力，在策略中指出如何利用这种张力而非消除它`;

  return [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: `我的创作需求是：${demand}\n\n请基于我的拓扑画像为我生成量身定制的执行蓝图。` },
  ];
}

/** 解析 AI 输出为 ForgeBlueprint */
export function parseBlueprint(
  aiResponse: string,
  demand: string,
  topologyId: string,
): ForgeBlueprint {
  try {
    // 尝试提取 JSON
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found');

    const parsed = JSON.parse(jsonMatch[0]);
    return {
      id: Date.now().toString(),
      demand,
      topologyId,
      flowStrategy: parsed.flowStrategy || [],
      drainMitigation: parsed.drainMitigation || [],
      collaboratorSpec: parsed.collaboratorSpec || '',
      actionPlan: parsed.actionPlan || [],
      createdAt: new Date().toISOString(),
    };
  } catch {
    // 降级：将全文作为 flowStrategy
    return {
      id: Date.now().toString(),
      demand,
      topologyId,
      flowStrategy: [aiResponse],
      drainMitigation: [],
      collaboratorSpec: '',
      actionPlan: [],
      createdAt: new Date().toISOString(),
    };
  }
}

/** Streaming 生成蓝图 */
export async function streamForgeBlueprint(
  topology: TopologyProfile,
  demand: string,
  onChunk: (text: string) => void,
  onComplete: (blueprint: ForgeBlueprint) => void,
  onError: (error: string) => void,
): Promise<void> {
  const messages = buildForgePrompt(topology, demand);
  let fullResponse = '';

  try {
    await streamChat(
      messages,
      {
        onToken: (chunk: string) => {
          fullResponse += chunk;
          onChunk(chunk);
        },
        onDone: () => {
          const blueprint = parseBlueprint(fullResponse, demand, topology.id);
          onComplete(blueprint);
        },
        onError: (err: Error) => {
          if (fullResponse) {
            const blueprint = parseBlueprint(fullResponse, demand, topology.id);
            onComplete(blueprint);
          } else {
            const fallback = generateLocalBlueprint(topology, demand);
            onComplete(fallback);
          }
          onError(err.message);
        },
      },
      { model: 'deepseek/deepseek-v3.2' },
    );

    // If onDone wasn't called (some implementations), parse here
    if (!fullResponse) return;
    const blueprint = parseBlueprint(fullResponse, demand, topology.id);
    onComplete(blueprint);
  } catch (err) {
    // 降级：生成一个基于本地逻辑的蓝图
    const fallback = generateLocalBlueprint(topology, demand);
    onComplete(fallback);
    onError(err instanceof Error ? err.message : 'AI 服务暂不可用，已使用本地匹配');
  }
}

/** 本地降级蓝图生成 */
function generateLocalBlueprint(
  topology: TopologyProfile,
  demand: string,
): ForgeBlueprint {
  const traits = Object.values(topology.dimensionTopologies)
    .flatMap(dt => dt.dominantTraits)
    .filter(t => t.typology !== '待识别');

  const flowTraits = traits.slice(0, 3);
  const drainTraits = traits.filter(t => t.energyDrainer !== '—' && t.energyDrainer !== '不存在').slice(0, 3);

  return {
    id: Date.now().toString(),
    demand,
    topologyId: topology.id,
    flowStrategy: flowTraits.map(t =>
      `基于你的【${t.typology}】特质，在「${demand}」中你最适合投入在：${t.flowZone}。这是你的天然顺流区。`
    ),
    drainMitigation: drainTraits.map(t =>
      `你的【${t.typology}】特质意味着「${t.energyDrainer}」会让你极度耗能。建议用 AI 工具或寻找互补协作者来分担这部分。`
    ),
    collaboratorSpec: `理想协作者画像：${traits.length > 0
      ? `一位能在${drainTraits.map(t => t.energyDrainer).join('、')}方面补位的伙伴，ta 最好是${drainTraits.map(t => {
        const opp = t.typology.includes('直觉') ? '分析主导型' : t.typology.includes('独处') ? '社交充能型' : '结构依赖型';
        return opp;
      }).join('或')}。`
      : '数据尚不足以精确匹配，建议完成更多评测后重新生成。'}`,
    actionPlan: [
      { phase: '破冰启动', tasks: [`明确「${demand}」的核心价值主张`, '用你擅长的方式做快速原型'], rationale: `利用你的顺流区快速启动` },
      { phase: '深度构建', tasks: ['投入核心逻辑开发', '识别高耗能环节并提前安排'], rationale: '在最佳状态下攻坚' },
      { phase: '收口交付', tasks: ['寻找互补协作者完成薄弱环节', '用户测试和迭代'], rationale: '借力完成高耗能的收尾工作' },
    ],
    createdAt: new Date().toISOString(),
  };
}
