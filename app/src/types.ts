// ══════════════════════════════════════════════════════════════
// V2.0 类型系统 — 拓扑识别 + 证据链 + 造物匹配
// ══════════════════════════════════════════════════════════════

// ── Sub-dimension definition ──
export interface SubDimension {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  scaleRef?: string;
}

// ── Question types ──
export interface Question {
  id: string;
  text: string;
  type: 'likert5' | 'single' | 'sort' | 'open' | 'raven' | 'portrait' | 'sjt';
  dimension: string;
  subDimension?: string;
  reverse?: boolean;
  options?: { value: number | string; label: string }[];
  correct?: string;
  scaleRef?: string;
}

// ── Dimension module ──
export interface DimensionModule {
  id: string;
  name: string;
  nameEn: string;
  icon: string;
  color: string;
  gradient: string;
  description: string;
  theoreticalBasis: string;
  estimatedTime: number;
  subDimensions: SubDimension[];
  questions: Question[];
}

// ══════════════════════════════════════════════════════════════
// V2.0 拓扑画像 — 核心数据契约
// ══════════════════════════════════════════════════════════════

// ── 证据来源 — 铁证链条的基本单元 ──
export interface EvidenceSource {
  sourceType: 'questionnaire' | 'avg' | 'game' | 'cat';
  itemId: string;           // 题目/场景/游戏 ID
  itemLabel: string;        // 人类可读描述
  observation: string;      // 观察到的具体行为或选择
  confidence: number;       // 0-1 置信度
}

// ── 特质判定 — 单个子维度的拓扑结论 ──
export interface TraitVerdict {
  subDimension: string;
  subDimensionName: string;
  typology: string;          // 类型名，如"直觉驱动型"、"结构依赖型"
  description: string;       // 对该类型的描述
  flowZone: string;          // 心流舒适区描述
  energyDrainer: string;     // 高耗能摩擦区描述
  evidenceSources: EvidenceSource[];
}

// ── 维度拓扑 — 单个维度的完整画像 ──
export interface DimensionTopology {
  dimension: string;
  name: string;
  icon: string;
  color: string;
  dominantTraits: TraitVerdict[];
  energyDynamics: {
    flowZones: string[];     // 心流区列表
    drainZones: string[];    // 高耗能区列表
  };
  collaborationRole: string;  // 协作中的天然角色
  theoreticalInsight: string;
}

// ── 跨维度化学反应 ──
export interface CrossDimensionReaction {
  dimensions: [string, string];
  reactionType: 'resonance' | 'friction' | 'paradox' | 'catalyst';
  title: string;
  narrative: string;
  implication: string;        // 对创作/协作的具体影响
  evidenceSources: EvidenceSource[];
}

// ── 完整拓扑画像 ──
export interface TopologyProfile {
  id: string;
  selfArchetype: string;       // 原型标题，如"深沉的系统思考者"
  narrativeIdentity: string;   // 叙事性自我描述（一段文字）
  dimensionTopologies: Record<string, DimensionTopology>;
  crossReactions: CrossDimensionReaction[];
  confidenceMap: Record<string, number>;  // 每个维度判定的置信度 0-1
  pendingVerification: string[];          // 待验证区域
  createdAt: string;
}

// ── 锻造蓝图 ──
export interface ForgeBlueprint {
  id: string;
  demand: string;              // 用户输入的创作需求
  topologyId: string;
  flowStrategy: string[];      // 顺流区策略
  drainMitigation: string[];   // 高耗能缓解方案
  collaboratorSpec: string;    // 理想协作者画像
  actionPlan: {
    phase: string;
    tasks: string[];
    rationale: string;
  }[];
  createdAt: string;
}

// ══════════════════════════════════════════════════════════════
// V1.0 兼容层 — 过渡期保留（供旧页面适配使用）
// ══════════════════════════════════════════════════════════════

/** @deprecated V1.0 — 将在页面适配后移除 */
export interface DimensionScore {
  dimension: string;
  name: string;
  score: number;
  percentile: number;
  description: string;
  strength: string;
  growth: string;
  subScores?: Record<string, number>;
  theoreticalInsight?: string;
}

/** @deprecated V1.0 — 将在页面适配后移除 */
export interface CrossDimensionTension {
  dimensions: [string, string];
  tensionType: 'conflict' | 'synergy' | 'paradox';
  title: string;
  description: string;
  suggestion: string;
}

/** @deprecated V1.0 — 将在页面适配后移除 */
export interface Report {
  id: string;
  summary: string;
  selfTheme: string;
  narrativeTheme?: string;
  dimensions: Record<string, DimensionScore>;
  crossDimensionTensions: CrossDimensionTension[];
  themes: { name: string; description: string; suggestion: string }[];
  insights: { type: string; title: string; description: string }[];
  recommendations: { action: string; reason: string; expectedOutcome: string }[];
  createdAt: string;
}

// ── AVG Interactive Script types ──
export interface AVGChoice {
  id: string;
  text: string;
  dimensionMappings: { dimension: string; subDimension: string; weight: number }[];
}

export interface AVGNode {
  id: string;
  title: string;
  narrative: string;
  backgroundGradient: string;
  backgroundEmoji?: string;
  choices: AVGChoice[];
}

// ── Tracking ──
export interface TrackingEntry {
  id: string;
  type: 'emotion' | 'decision' | 'reflection';
  emotion?: string;
  intensity?: number;
  trigger?: string;
  notes?: string;
  relatedDimension?: string;
  createdAt: string;
}

// ── Game types ──
export type GameType = 'stroop' | 'nback' | 'gonogo' | 'ultimatum' | 'trust' | 'publicgoods';

export interface StroopResult {
  congruentRT: number;
  incongruentRT: number;
  stroopEffect: number;
  accuracy: number;
  totalTrials: number;
}

export interface NBackResult {
  hitRate: number;
  falseAlarmRate: number;
  dPrime: number;
  level: number;
  totalTrials: number;
}

export interface GoNoGoResult {
  goAccuracy: number;
  noGoAccuracy: number;
  commissionErrors: number;
  omissionErrors: number;
  avgGoRT: number;
  totalTrials: number;
}

export interface UltimatumResult {
  avgOffer: number;
  minAcceptable: number;
  rejectionCount: number;
  rejectionRate: number;
  fairnessIndex: number;
  punishmentTendency: number;
  totalRounds: number;
}

export interface TrustResult {
  avgInvestment: number;
  avgReturn: number;
  trustIndex: number;
  reciprocityIndex: number;
  totalRounds: number;
}

export interface PublicGoodsResult {
  avgContribution: number;
  contributionTrend: 'increasing' | 'decreasing' | 'stable';
  freeRiderIndex: number;
  cooperationIndex: number;
  totalRounds: number;
}

export interface GameResult {
  gameType: GameType;
  data: StroopResult | NBackResult | GoNoGoResult | UltimatumResult | TrustResult | PublicGoodsResult;
  completedAt: string;
}

// ── CAT Response (V2.0 — 保留原始响应而非压成单一分数) ──
export interface CATResponse {
  itemId: string;
  response: number;
  theta: number;       // 当时的能力估计
  se: number;          // 标准误
}

// ── User state ──
export interface UserState {
  name: string;
  avatar: string;
  subscription: 'free' | 'premium';
  completedDimensions: string[];
  avgCompleted: boolean;
  avgChoices: Record<string, string>;
  assessmentLayer: 'quick' | 'deep' | 'integration';
}
