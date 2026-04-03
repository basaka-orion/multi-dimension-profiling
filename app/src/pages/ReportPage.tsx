import { useState, useCallback, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from '../lib/motion-lite';
import { useAssessmentStore } from '../store';
import { DIMENSIONS } from '../data/dimensions';
import { generateTopologyProfile } from '../engine/profiling';
import { streamAISummary } from '../api/ai-summary';
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Radar, ResponsiveContainer,
} from 'recharts';
import { SAGE_DEFINITIONS } from '../data/sages';

function SageProgressRow() {
  const sageSessions = useAssessmentStore(s => s.sageSessions);
  const completedCount = Object.values(sageSessions).filter(s => s?.status === 'completed').length;
  const activeCount = Object.values(sageSessions).filter(s => s?.status === 'active').length;

  if (completedCount === 0 && activeCount === 0) return null;

  return (
    <div style={{
      marginBottom: 20, padding: '14px 20px', borderRadius: 14,
      background: 'rgba(255,255,255,0.02)',
      border: '1px solid rgba(255,255,255,0.05)',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 6, marginBottom: 10,
      }}>
        <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
          智者对话进度
        </span>
        <span style={{
          fontSize: 11, padding: '2px 8px', borderRadius: 10,
          background: 'rgba(100,255,218,0.1)', color: '#64FFDA',
        }}>
          {completedCount}/{SAGE_DEFINITIONS.length}
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
        {SAGE_DEFINITIONS.map(sage => {
          const session = sageSessions[sage.id];
          const isComplete = session?.status === 'completed';
          const isActive = session?.status === 'active';
          return (
            <div key={sage.id} style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '4px 10px', borderRadius: 12,
              background: isComplete ? `${sage.color}15` : isActive ? `${sage.color}08` : 'rgba(255,255,255,0.02)',
              border: `1px solid ${isComplete ? `${sage.color}30` : isActive ? `${sage.color}15` : 'rgba(255,255,255,0.04)'}`,
              opacity: isComplete || isActive ? 1 : 0.4,
            }}>
              <span style={{ fontSize: 12 }}>{sage.icon}</span>
              <span style={{ fontSize: 10, color: isComplete ? sage.color : 'var(--text-tertiary)' }}>
                {sage.name}
                {isComplete && ' ✓'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProductConceptCards() {
  const concepts = useAssessmentStore(s => s.productConcepts);
  const plans = useAssessmentStore(s => s.implementationPlans);

  if (concepts.length === 0) return null;

  return (
    <div style={{
      marginBottom: 20, padding: '18px 20px', borderRadius: 14,
      background: 'linear-gradient(135deg, rgba(179,136,255,0.04), rgba(100,255,218,0.02))',
      border: '1px solid rgba(179,136,255,0.1)',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        marginBottom: 14,
      }}>
        <span style={{ fontSize: 16 }}>💎</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#B388FF' }}>
          产品构想
        </span>
        <span style={{
          fontSize: 10, padding: '2px 8px', borderRadius: 10,
          background: 'rgba(179,136,255,0.1)', color: '#B388FF',
        }}>
          {concepts.length} 个方向
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {concepts.map(c => {
          const plan = plans.find(p => p.productId === c.id);
          return (
            <div key={c.id} style={{
              padding: '14px 16px', borderRadius: 12,
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.05)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{
                  fontSize: 9, padding: '2px 6px', borderRadius: 6,
                  background: 'rgba(179,136,255,0.1)', color: '#B388FF',
                }}>
                  {c.productType === 'workflow' ? '流程' : c.productType === 'digital_tool' ? '工具' : c.productType}
                </span>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{c.workingTitle}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 6px', lineHeight: 1.6 }}>
                {c.corePromise}
              </p>
              {c.keyFeatures.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {c.keyFeatures.slice(0, 3).map((f, i) => (
                    <span key={i} style={{
                      fontSize: 10, padding: '2px 8px', borderRadius: 8,
                      background: 'rgba(100,255,218,0.06)', color: 'var(--text-tertiary)',
                    }}>{f}</span>
                  ))}
                </div>
              )}
              {plan && (
                <div style={{ marginTop: 8, fontSize: 10, color: 'var(--text-tertiary)' }}>
                  ⏱️ {plan.horizonMonths} 个月 · {plan.effortEstimate === 'low' ? '低努力' : plan.effortEstimate === 'medium' ? '中等努力' : '高努力'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Shared layout constants ─── */
const OUTER: React.CSSProperties = {
  maxWidth: 860,
  margin: '0 auto',
  padding: '0 24px',
};

const SECTION_GAP = 56; // px between sections

export default function ReportPage() {
  const navigate = useNavigate();
  const {
    topology, completedDimensions, avgCompleted, gameResults,
    answers, avgChoices, avgProfile, catResponses, setTopology,
    sageSessions: allSageSessions,
  } = useAssessmentStore();
  const [expandedDim, setExpandedDim] = useState<string | null>(null);
  const [expandedTrait, setExpandedTrait] = useState<string | null>(null);

  // AI Summary state
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const handleGenerateAISummary = useCallback(async () => {
    if (!topology || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    setAiSummary('');

    try {
      const generator = streamAISummary({
        topology,
        completedDimensions,
        avgCompleted,
        gameResults,
        catResponses,
      });

      for await (const chunk of generator) {
        setAiSummary(prev => prev + chunk);
        if (summaryRef.current) {
          summaryRef.current.scrollTop = summaryRef.current.scrollHeight;
        }
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : '生成失败，请重试');
    } finally {
      setAiLoading(false);
    }
  }, [topology, completedDimensions, avgCompleted, gameResults, catResponses, aiLoading]);

  // 如果尚未生成拓扑但有足够数据，自动生成
  const canGenerate = completedDimensions.length >= 2 || avgCompleted || gameResults.length > 0;

  // ── 自动刷新：每次进入报告页时重新生成拓扑画像 ──
  useEffect(() => {
    if (canGenerate) {
      const profile = generateTopologyProfile(
        answers, avgChoices, avgProfile, gameResults, catResponses,
      );
      setTopology(profile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // 仅在 mount 时执行

  const handleGenerate = () => {
    const profile = generateTopologyProfile(
      answers, avgChoices, avgProfile, gameResults, catResponses,
    );
    setTopology(profile);
  };

  /* ═══════ Empty state ═══════ */
  if (!topology) {
    return (
      <div style={{ ...OUTER, paddingTop: 120, paddingBottom: 80, textAlign: 'center' }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ fontSize: 72, marginBottom: 24, filter: 'drop-shadow(0 0 24px rgba(100,255,218,0.3))' }}>🌌</div>
          <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>你的拓扑画像</h2>
          {canGenerate ? (
            <>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 28, lineHeight: 1.8 }}>
                你已完成 {completedDimensions.length} 个维度
                {avgCompleted ? ' + AVG' : ''}
                {gameResults.length > 0 ? ` + ${gameResults.length} 个游戏` : ''}
                ，数据已就绪。
              </p>
              <button onClick={handleGenerate}
                style={{
                  background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
                  color: '#0a0a1a', border: 'none', borderRadius: 16,
                  padding: '16px 48px', fontSize: 16, fontWeight: 700,
                  cursor: 'pointer', fontFamily: 'var(--font-sans)',
                  boxShadow: '0 8px 32px rgba(100,255,218,0.2)',
                }}>
                🌌 生成拓扑画像
              </button>
            </>
          ) : (
            <>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 28 }}>
                完成至少 2 个维度的测评后即可生成你的拓扑画像
              </p>
              <Link to="/assessment" style={{
                display: 'inline-block', background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
                color: '#0a0a1a', borderRadius: 14, padding: '14px 40px', fontWeight: 700,
                textDecoration: 'none', fontSize: 15,
              }}>
                开始评测
              </Link>
            </>
          )}
        </motion.div>
      </div>
    );
  }

  // ── Radar chart data ──
  const radarData = DIMENSIONS.map(d => ({
    dimension: d.icon + ' ' + d.name,
    value: Math.round((topology.confidenceMap[d.id] || 0) * 100),
  }));

  /* ═══════ Report view ═══════ */
  return (
    <div style={{ minHeight: '100vh', paddingBottom: 80 }}>
      {/* ── Global centered wrapper ── */}
      <div style={OUTER}>

        {/* Top nav */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '20px 0', borderBottom: '1px solid rgba(255,255,255,0.04)',
        }}>
          <button onClick={() => navigate('/')}
            style={{
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 10, padding: '8px 16px', cursor: 'pointer',
              color: 'var(--text-secondary)', fontSize: 13, fontFamily: 'var(--font-sans)',
            }}>
            ← 首页
          </button>
          <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>
            {new Date(topology.createdAt).toLocaleDateString('zh-CN')} · 拓扑画像报告
          </span>
        </div>

        {/* ═══ Hero — 原型 + 叙事身份 ═══ */}
        <section style={{ textAlign: 'center', marginTop: SECTION_GAP, marginBottom: SECTION_GAP }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ fontSize: 11, letterSpacing: 4, color: 'var(--accent-cyan)', marginBottom: 20, textTransform: 'uppercase' }}>
              ✦ 你的拓扑原型
            </div>
            <h1 style={{
              fontSize: 'clamp(28px, 5vw, 40px)', fontWeight: 800, marginBottom: 12,
              background: 'linear-gradient(135deg, #64FFDA, #BB86FC)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              fontFamily: 'var(--font-serif, serif)',
            }}>
              {topology.selfArchetype}
            </h1>
            {topology.crossReactions.length > 0 && (
              <p style={{ color: 'var(--accent-gold)', fontSize: 13, marginBottom: 16 }}>
                核心化学反应：{topology.crossReactions[0].title}
              </p>
            )}
            <p style={{
              color: 'var(--text-secondary)', fontSize: 15, lineHeight: 2,
              maxWidth: 620, margin: '0 auto',
            }}>
              {topology.narrativeIdentity}
            </p>
          </motion.div>
        </section>

        {/* ═══ 置信度概览 ═══ */}
        <section style={{ marginBottom: SECTION_GAP }}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            style={{
              background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 20, padding: '24px 28px',
            }}>
            <h2 style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 16, letterSpacing: 2, textTransform: 'uppercase', textAlign: 'center' }}>
              数据置信度
            </h2>
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '12px 20px',
            }}>
              {Object.entries(topology.confidenceMap).map(([dimId, conf]) => {
                const dim = DIMENSIONS.find(d => d.id === dimId);
                const pct = Math.round(conf * 100);
                return (
                  <div key={dimId} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 16 }}>{dim?.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.06)' }}>
                        <div style={{
                          height: '100%', borderRadius: 2,
                          width: `${pct}%`,
                          background: pct > 60 ? 'var(--accent-cyan)' : pct > 30 ? 'var(--accent-gold)' : 'var(--accent-red)',
                          transition: 'width 0.6s ease',
                        }} />
                      </div>
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)', minWidth: 30, textAlign: 'right' }}>{pct}%</span>
                  </div>
                );
              })}
            </div>
            {topology.pendingVerification.length > 0 && (
              <p style={{ color: 'var(--accent-gold)', fontSize: 12, marginTop: 14, textAlign: 'center' }}>
                ⚠ {topology.pendingVerification[0]}
              </p>
            )}
          </motion.div>
        </section>

        {/* ═══ 8 维雷达图 ═══ */}
        <section style={{ marginBottom: SECTION_GAP, textAlign: 'center' }}>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24, letterSpacing: 1 }}>维度能量谱</h2>
            <div style={{
              background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 24, padding: '32px 20px',
              maxWidth: 480, margin: '0 auto',
            }}>
              <ResponsiveContainer width="100%" height={340}>
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                  <PolarGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <PolarAngleAxis dataKey="dimension" tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 11 }} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="置信度" dataKey="value" stroke="#64FFDA" fill="#64FFDA" fillOpacity={0.12} strokeWidth={2}
                    dot={{ r: 3, fill: '#64FFDA', strokeWidth: 0 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </section>

        {/* ═══ 维度拓扑卡片 ═══ */}
        <section style={{ marginBottom: SECTION_GAP }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24, textAlign: 'center', letterSpacing: 1 }}>维度拓扑画像</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {DIMENSIONS.map((dimMeta, i) => {
              const dt = topology.dimensionTopologies[dimMeta.id];
              if (!dt) return null;
              const isExpanded = expandedDim === dimMeta.id;

              return (
                <motion.div key={dimMeta.id}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.04 }}>
                  <div style={{
                    background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 20, padding: '20px 24px', cursor: 'pointer',
                    transition: 'border-color 0.3s, background 0.3s',
                  }}
                    onClick={() => setExpandedDim(isExpanded ? null : dimMeta.id)}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = `${dimMeta.color}40`; e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                  >
                    {/* Header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                      <span style={{ fontSize: 28 }}>{dimMeta.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 15, color: dimMeta.color }}>{dt.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>{dt.collaborationRole}</div>
                      </div>
                      <span style={{ color: 'var(--text-tertiary)', fontSize: 12, transition: 'transform 0.3s', transform: isExpanded ? 'rotate(180deg)' : '' }}>▼</span>
                    </div>

                    {/* Trait chips */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                      {dt.dominantTraits.filter(t => t.typology !== '待识别').map(t => (
                        <span key={t.subDimension} style={{
                          fontSize: 12, padding: '4px 12px', borderRadius: 20,
                          background: `${dimMeta.color}12`, color: dimMeta.color,
                          border: `1px solid ${dimMeta.color}25`,
                        }}>
                          {t.typology}
                        </span>
                      ))}
                    </div>

                    {/* Energy dynamics summary */}
                    <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-tertiary)' }}>
                      <span>⚡ {dt.energyDynamics.flowZones.length} 个心流区</span>
                      <span>🔥 {dt.energyDynamics.drainZones.length} 个耗能区</span>
                    </div>

                    {/* Expanded content */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
                          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                            {dt.dominantTraits.map(trait => {
                              const traitKey = `${dimMeta.id}:${trait.subDimension}`;
                              const isTraitExpanded = expandedTrait === traitKey;
                              return (
                                <div key={trait.subDimension}
                                  style={{
                                    marginBottom: 12, padding: '14px 16px', borderRadius: 14,
                                    background: 'rgba(255,255,255,0.02)', cursor: 'pointer',
                                  }}
                                  onClick={(e) => { e.stopPropagation(); setExpandedTrait(isTraitExpanded ? null : traitKey); }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                    <span style={{ fontSize: 13, fontWeight: 600, color: dimMeta.color }}>{trait.subDimensionName}</span>
                                    <span style={{
                                      fontSize: 11, padding: '2px 8px', borderRadius: 6,
                                      background: `${dimMeta.color}12`, color: dimMeta.color,
                                    }}>
                                      {trait.typology}
                                    </span>
                                  </div>
                                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 6 }}>{trait.description}</p>
                                  <div style={{ display: 'flex', gap: 16, fontSize: 12, flexWrap: 'wrap' }}>
                                    <span style={{ color: 'var(--accent-cyan)' }}>⚡ {trait.flowZone}</span>
                                    <span style={{ color: 'var(--accent-red)' }}>🔥 {trait.energyDrainer}</span>
                                  </div>

                                  {isTraitExpanded && trait.evidenceSources.length > 0 && (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                      style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                                      <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 6 }}>🔗 证据链</p>
                                      {trait.evidenceSources.map((ev, j) => (
                                        <div key={j} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 4 }}>
                                          <span style={{
                                            fontSize: 12,
                                            color: ev.sourceType === 'game' ? 'var(--accent-purple)' : ev.sourceType === 'avg' ? 'var(--accent-gold)' : 'var(--accent-cyan)',
                                          }}>
                                            {ev.sourceType === 'questionnaire' ? '📋' : ev.sourceType === 'avg' ? '🎮' : ev.sourceType === 'game' ? '🔬' : '🎯'}
                                          </span>
                                          <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                                            {ev.observation}
                                            <span style={{ opacity: 0.5, marginLeft: 4 }}>({Math.round(ev.confidence * 100)}%)</span>
                                          </span>
                                        </div>
                                      ))}
                                    </motion.div>
                                  )}
                                </div>
                              );
                            })}

                            {/* Theoretical insight */}
                            <div style={{
                              marginTop: 8, padding: '14px 16px', borderRadius: 14,
                              background: 'rgba(255,255,255,0.015)', borderLeft: `3px solid ${dimMeta.color}40`,
                            }}>
                              <p style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.7 }}>📖 {dt.theoreticalInsight}</p>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ═══ 跨维度化学反应 ═══ */}
        {topology.crossReactions.length > 0 && (
          <section style={{ marginBottom: SECTION_GAP }}>
            <h2 style={{
              fontSize: 18, fontWeight: 700, marginBottom: 24, textAlign: 'center',
              background: 'linear-gradient(135deg, #FF9800, #FF5722)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              跨维度化学反应
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {topology.crossReactions.map((r, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  style={{
                    background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 20, padding: '20px 24px',
                  }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <span style={{
                      fontSize: 11, padding: '3px 10px', borderRadius: 20,
                      background: r.reactionType === 'resonance' ? 'rgba(100,255,218,0.1)' : r.reactionType === 'friction' ? 'rgba(255,107,107,0.1)' : r.reactionType === 'catalyst' ? 'rgba(255,215,0,0.1)' : 'rgba(187,134,252,0.1)',
                      color: r.reactionType === 'resonance' ? 'var(--accent-cyan)' : r.reactionType === 'friction' ? 'var(--accent-red)' : r.reactionType === 'catalyst' ? 'var(--accent-gold)' : 'var(--accent-purple)',
                    }}>
                      {r.reactionType === 'resonance' ? '共振' : r.reactionType === 'friction' ? '摩擦' : r.reactionType === 'catalyst' ? '催化' : '悖论'}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{r.title}</span>
                  </div>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.9, marginBottom: 10 }}>{r.narrative}</p>
                  <p style={{ fontSize: 13, color: 'var(--accent-cyan)' }}>💡 对创作的影响：{r.implication}</p>
                  {r.evidenceSources.length > 0 && (
                    <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 6 }}>
                      🔗 基于 {r.evidenceSources.length} 条证据
                    </p>
                  )}
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* ═══ AI 全方位总结 ═══ */}
        <section style={{ marginBottom: SECTION_GAP }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
            <h2 style={{
              fontSize: 18, fontWeight: 700, marginBottom: 24, textAlign: 'center',
              background: 'linear-gradient(135deg, #FFD700, #FF9800)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              ✨ AI 全方位自我画像
            </h2>

            {!aiSummary && !aiLoading && (
              <div style={{
                background: 'linear-gradient(135deg, rgba(255,215,0,0.025), rgba(255,152,0,0.025))',
                border: '1px solid rgba(255,215,0,0.1)', borderRadius: 24,
                padding: '48px 32px', textAlign: 'center',
              }}>
                <div style={{ fontSize: 48, marginBottom: 16, filter: 'drop-shadow(0 0 20px rgba(255,215,0,0.2))' }}>🧠</div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.9, marginBottom: 8, maxWidth: 440, margin: '0 auto 8px' }}>
                  基于你在所有维度的作答数据，AI 将为你生成一份
                  <strong style={{ color: '#FFD700' }}>个性化的全方位自我认知报告</strong>。
                </p>
                <p style={{ color: 'var(--text-tertiary)', fontSize: 12, marginBottom: 32 }}>
                  包含核心画像 · 优势 DNA · 能量管理地图 · 内在张力 · 工作建议 · 自我锚定短信
                </p>
                <button
                  onClick={handleGenerateAISummary}
                  disabled={aiLoading}
                  style={{
                    background: 'linear-gradient(135deg, #FFD700, #FF9800)',
                    color: '#0a0a1a', border: 'none', borderRadius: 16,
                    padding: '16px 48px', fontSize: 15, fontWeight: 700,
                    cursor: 'pointer', fontFamily: 'var(--font-sans)',
                    boxShadow: '0 8px 32px rgba(255,215,0,0.15)',
                    transition: 'all 0.3s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 40px rgba(255,215,0,0.25)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 8px 32px rgba(255,215,0,0.15)'; }}
                >
                  ✨ 生成 AI 深度总结
                </button>
                {aiError && (
                  <p style={{ color: 'var(--accent-red)', fontSize: 12, marginTop: 16 }}>⚠ {aiError}</p>
                )}
              </div>
            )}

            {(aiLoading || aiSummary) && (
              <div style={{
                background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 24, overflow: 'hidden',
              }}>
                {/* Header */}
                <div style={{
                  padding: '16px 24px',
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: 'rgba(255,215,0,0.015)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18 }}>🧠</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#FFD700' }}>DeepSeek AI 深度分析</span>
                  </div>
                  {aiLoading && (
                    <motion.span
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      style={{ fontSize: 12, color: 'var(--accent-cyan)' }}
                    >
                      ● 正在生成...
                    </motion.span>
                  )}
                  {!aiLoading && aiSummary && (
                    <button onClick={handleGenerateAISummary}
                      style={{
                        color: 'var(--text-tertiary)', background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8,
                        padding: '5px 14px', cursor: 'pointer', fontSize: 12,
                        fontFamily: 'var(--font-sans)',
                      }}>
                      🔄 重新生成
                    </button>
                  )}
                </div>

                {/* Content */}
                <div
                  ref={summaryRef}
                  style={{
                    padding: '28px 32px',
                    maxHeight: 640,
                    overflowY: 'auto',
                    fontSize: 14,
                    lineHeight: 2,
                    color: 'var(--text-secondary)',
                  }}
                >
                  {aiSummary.split('\n').map((line, i) => {
                    if (line.startsWith('### ')) {
                      return <h3 key={i} style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: '28px 0 14px', fontFamily: 'var(--font-serif, serif)' }}>{line.replace('### ', '')}</h3>;
                    }
                    if (line.startsWith('## ')) {
                      return <h2 key={i} style={{ fontSize: 18, fontWeight: 700, color: '#FFD700', margin: '32px 0 16px', fontFamily: 'var(--font-serif, serif)' }}>{line.replace('## ', '')}</h2>;
                    }
                    if (line.startsWith('- **')) {
                      const match = line.match(/- \*\*(.+?)\*\*[:：]?\s*(.*)/);
                      if (match) {
                        return (
                          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 10, paddingLeft: 8 }}>
                            <span style={{ color: 'var(--accent-cyan)', flexShrink: 0, lineHeight: '28px' }}>▸</span>
                            <span><strong style={{ color: 'var(--text-primary)' }}>{match[1]}</strong> {match[2]}</span>
                          </div>
                        );
                      }
                    }
                    if (line.startsWith('- ')) {
                      return (
                        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, paddingLeft: 8 }}>
                          <span style={{ color: 'var(--text-tertiary)', flexShrink: 0, lineHeight: '28px' }}>•</span>
                          <span>{line.slice(2)}</span>
                        </div>
                      );
                    }
                    if (line.startsWith('> ')) {
                      return (
                        <blockquote key={i} style={{
                          borderLeft: '3px solid #FFD700', paddingLeft: 16,
                          margin: '20px 0', fontStyle: 'italic',
                          color: 'var(--text-secondary)', background: 'rgba(255,215,0,0.02)',
                          padding: '14px 20px', borderRadius: '0 12px 12px 0',
                        }}>
                          {line.slice(2)}
                        </blockquote>
                      );
                    }
                    if (line.trim() === '') return <div key={i} style={{ height: 10 }} />;
                    const parts = line.split(/\*\*(.+?)\*\*/g);
                    return (
                      <p key={i} style={{ marginBottom: 10 }}>
                        {parts.map((part, j) =>
                          j % 2 === 1
                            ? <strong key={j} style={{ color: 'var(--text-primary)' }}>{part}</strong>
                            : <span key={j}>{part}</span>
                        )}
                      </p>
                    );
                  })}
                  {aiLoading && (
                    <motion.span
                      animate={{ opacity: [0, 1, 0] }}
                      transition={{ duration: 0.8, repeat: Infinity }}
                      style={{ display: 'inline-block', width: 8, height: 18, background: '#FFD700', borderRadius: 2, marginLeft: 2, verticalAlign: 'text-bottom' }}
                    />
                  )}
                </div>

                {aiError && (
                  <div style={{ padding: '12px 24px', borderTop: '1px solid rgba(255,107,107,0.15)' }}>
                    <p style={{ color: 'var(--accent-red)', fontSize: 12 }}>⚠ {aiError}</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </section>

        {/* ═══ CTA — 智者对话 ═══ */}
        <section style={{ marginBottom: SECTION_GAP }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            style={{
              background: 'linear-gradient(135deg, rgba(187,134,252,0.05), rgba(100,255,218,0.03))',
              border: '1px solid rgba(187,134,252,0.1)', borderRadius: 24,
              padding: '40px 32px', textAlign: 'center',
              position: 'relative', overflow: 'hidden',
            }}>
            {/* Subtle animated ring */}
            <div style={{
              position: 'absolute', top: -60, right: -60,
              width: 200, height: 200, borderRadius: '50%',
              border: '1px solid rgba(187,134,252,0.06)',
              animation: 'sage-ring-pulse 4s ease-in-out infinite',
            }} />
            <div style={{ fontSize: 44, marginBottom: 12 }}>🏛️</div>
            <h3 style={{
              fontSize: 20, fontWeight: 700, marginBottom: 8,
              fontFamily: 'var(--font-serif, serif)',
              background: 'linear-gradient(135deg, #BB86FC, #64FFDA)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              与智者对话
            </h3>
            <p style={{
              color: 'var(--text-secondary)', fontSize: 14,
              marginBottom: 20, maxWidth: 420, margin: '0 auto 20px', lineHeight: 1.8,
            }}>
              7 位智者将从不同维度深入解读你的画像——认知模式、价值信念、内在张力、关系模式、创作审美、行动系统，直到帮你设计属于自己的产品。
            </p>

            {/* Sage icon row */}
            <div style={{
              display: 'flex', justifyContent: 'center', gap: 10,
              flexWrap: 'wrap', marginBottom: 24,
            }}>
              {SAGE_DEFINITIONS.map(sage => {
                const session = allSageSessions[sage.id];
                const isComplete = session?.status === 'completed';
                const isActive = session?.status === 'active';
                return (
                  <div key={sage.id} style={{
                    display: 'flex', alignItems: 'center', gap: 4,
                    padding: '5px 12px', borderRadius: 14,
                    background: isComplete ? `${sage.color}12` : isActive ? `${sage.color}08` : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${isComplete ? `${sage.color}25` : 'rgba(255,255,255,0.05)'}`,
                    transition: 'all 0.3s',
                  }}>
                    <span style={{ fontSize: 14 }}>{sage.icon}</span>
                    <span style={{
                      fontSize: 11, fontWeight: 500,
                      color: isComplete ? sage.color : isActive ? sage.color : 'var(--text-tertiary)',
                    }}>
                      {sage.name}
                      {isComplete && ' ✓'}
                    </span>
                  </div>
                );
              })}
            </div>

            <Link to="/dialogue" style={{
              display: 'inline-block',
              background: 'linear-gradient(135deg, #7C4DFF, #BB86FC)',
              color: '#fff', borderRadius: 16, padding: '14px 40px',
              fontWeight: 700, fontSize: 15, textDecoration: 'none',
              boxShadow: '0 8px 32px rgba(124,77,255,0.2)',
              transition: 'all 0.3s',
            }}>
              开始对话 →
            </Link>
          </motion.div>
          <style>{`
            @keyframes sage-ring-pulse {
              0%, 100% { transform: scale(1); opacity: 0.3; }
              50% { transform: scale(1.15); opacity: 0.6; }
            }
          `}</style>
        </section>

        {/* ═══ CTA — 进入锻造炉 ═══ */}
        <section style={{ marginBottom: SECTION_GAP }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
            style={{
              background: 'linear-gradient(135deg, rgba(100,255,218,0.03), rgba(187,134,252,0.03))',
              border: '1px solid rgba(100,255,218,0.08)', borderRadius: 24,
              padding: '40px 32px', textAlign: 'center',
            }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔮</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 10, fontFamily: 'var(--font-serif, serif)' }}>
              进入锻造炉
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24, maxWidth: 400, margin: '0 auto 24px', lineHeight: 1.8 }}>
              告诉我你想在现实中创造什么——锻造炉会将你的拓扑画像与需求碰撞，生成一份只属于你的行动蓝图。
            </p>
            <Link to="/forge" style={{
              display: 'inline-block',
              background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
              color: '#0a0a1a', borderRadius: 16, padding: '14px 40px',
              fontWeight: 700, fontSize: 15, textDecoration: 'none',
              boxShadow: '0 8px 32px rgba(100,255,218,0.15)',
              transition: 'all 0.3s',
            }}>
              开始锻造 →
            </Link>
          </motion.div>
        </section>

        {/* ═══ Footer actions ═══ */}
        <section style={{ textAlign: 'center', paddingBottom: 40 }}>
          {/* Sage dialogue progress */}
          <SageProgressRow />

          {/* Product concept cards */}
          <ProductConceptCards />

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/dialogue" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'linear-gradient(135deg, rgba(187,134,252,0.1), rgba(100,255,218,0.1))',
              border: '1px solid rgba(187,134,252,0.15)',
              borderRadius: 14, padding: '12px 24px', color: 'var(--text-primary)',
              textDecoration: 'none', fontSize: 14, fontWeight: 600,
              transition: 'all 0.3s', fontFamily: 'var(--font-sans)',
            }}>
              🏛️ 智者对话
            </Link>
            <Link to="/poster" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'linear-gradient(135deg, rgba(187,134,252,0.1), rgba(255,107,157,0.1))',
              border: '1px solid rgba(187,134,252,0.15)',
              borderRadius: 14, padding: '12px 24px', color: 'var(--accent-purple)',
              textDecoration: 'none', fontSize: 14, fontWeight: 600,
              transition: 'all 0.3s', fontFamily: 'var(--font-sans)',
            }}>
              🖼️ 生成海报
            </Link>
            <Link to="/tracking" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 14, padding: '12px 24px', color: 'var(--text-secondary)',
              textDecoration: 'none', fontSize: 14, fontWeight: 600,
              transition: 'all 0.3s', fontFamily: 'var(--font-sans)',
            }}>
              进入追踪 →
            </Link>
          </div>
        </section>

      </div>{/* end OUTER wrapper */}
    </div>
  );
}
