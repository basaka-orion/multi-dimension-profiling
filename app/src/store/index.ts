import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TrackingEntry, GameResult, TopologyProfile, ForgeBlueprint, CATResponse } from '../types';

// ══════════════════════════════════════════════════════════════
// V2.0 Assessment Store — 拓扑识别 + 证据链
// ══════════════════════════════════════════════════════════════

interface AssessmentState {
  // ── 原始采集数据（保留） ──
  answers: Record<string, Record<string, string | number>>;
  avgChoices: Record<string, string>;
  avgProfile: Record<string, string>;
  avgCompleted: boolean;
  completedDimensions: string[];
  gameResults: GameResult[];

  // ── V2.0: CAT 原始响应（替代旧 catScores: Record<string, number>）──
  catResponses: Record<string, CATResponse[]>;

  // ── V2.0: 拓扑画像 + 锻造蓝图 ──
  topology: TopologyProfile | null;
  forgeBlueprint: ForgeBlueprint | null;

  // ── Actions ──
  setAnswer: (moduleId: string, questionId: string, value: string | number) => void;
  completeModule: (moduleId: string) => void;
  setAVGChoice: (nodeId: string, choiceId: string) => void;
  setAVGProfile: (profile: Record<string, string>) => void;
  completeAVG: () => void;
  saveGameResult: (result: GameResult) => void;
  saveCATResponses: (dimensionId: string, responses: CATResponse[]) => void;
  setTopology: (topology: TopologyProfile) => void;
  setForgeBlueprint: (blueprint: ForgeBlueprint) => void;
  resetAll: () => void;
}

export const useAssessmentStore = create<AssessmentState>()(
  persist(
    (set, get) => ({
      answers: {},
      avgChoices: {},
      avgProfile: {},
      avgCompleted: false,
      completedDimensions: [],
      gameResults: [],
      catResponses: {},
      topology: null,
      forgeBlueprint: null,

      setAnswer: (moduleId, questionId, value) =>
        set((s) => ({
          answers: {
            ...s.answers,
            [moduleId]: { ...(s.answers[moduleId] || {}), [questionId]: value },
          },
        })),

      completeModule: (moduleId) => {
        const state = get();
        // V2.0: 只标记维度完成，不再调用 scoreModule 计算分数
        // 分数计算统一由 profiling.ts 在生成拓扑时完成
        set({
          completedDimensions: state.completedDimensions.includes(moduleId)
            ? state.completedDimensions
            : [...state.completedDimensions, moduleId],
        });
      },

      setAVGChoice: (nodeId, choiceId) =>
        set((s) => ({
          avgChoices: { ...s.avgChoices, [nodeId]: choiceId },
        })),

      setAVGProfile: (profile) => set({ avgProfile: profile }),

      completeAVG: () => {
        // V2.0: 只标记完成，不再计算 AVG 分数
        // AVG 数据由 profiling.ts 在生成拓扑时作为证据源处理
        set({ avgCompleted: true });
      },

      saveGameResult: (result) =>
        set((s) => ({
          gameResults: [
            ...s.gameResults.filter(r => r.gameType !== result.gameType),
            result,
          ],
        })),

      saveCATResponses: (dimensionId, responses) =>
        set((s) => ({
          catResponses: { ...s.catResponses, [dimensionId]: responses },
          completedDimensions: s.completedDimensions.includes(dimensionId)
            ? s.completedDimensions
            : [...s.completedDimensions, dimensionId],
        })),

      setTopology: (topology) => set({ topology }),

      setForgeBlueprint: (blueprint) => set({ forgeBlueprint: blueprint }),

      resetAll: () =>
        set({
          answers: {},
          avgChoices: {},
          avgProfile: {},
          avgCompleted: false,
          completedDimensions: [],
          gameResults: [],
          catResponses: {},
          topology: null,
          forgeBlueprint: null,
        }),
    }),
    { name: 'assessment-store-v3' }
  )
);

// ══════════════════════════════════════════════════════════════
// Tracking Store（保持不变）
// ══════════════════════════════════════════════════════════════

interface TrackingState {
  entries: TrackingEntry[];
  addEntry: (entry: Omit<TrackingEntry, 'id' | 'createdAt'>) => void;
}

export const useTrackingStore = create<TrackingState>()(
  persist(
    (set) => ({
      entries: [],
      addEntry: (entry) =>
        set((s) => ({
          entries: [
            { ...entry, id: Date.now().toString(), createdAt: new Date().toISOString() },
            ...s.entries,
          ],
        })),
    }),
    { name: 'tracking-store-v2' }
  )
);
