import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAssessmentStore } from '../store';
import { DIMENSIONS } from '../data/dimensions';
import { generateTopologyProfile } from '../engine/profiling';

export default function ReportPage() {
  const navigate = useNavigate();
  const {
    topology, completedDimensions, avgCompleted, gameResults,
    answers, avgChoices, avgProfile, catResponses, setTopology,
  } = useAssessmentStore();
  const [expandedDim, setExpandedDim] = useState<string | null>(null);
  const [expandedTrait, setExpandedTrait] = useState<string | null>(null);

  // 如果尚未生成拓扑但有足够数据，自动生成
  const canGenerate = completedDimensions.length >= 2 || avgCompleted || gameResults.length > 0;

  const handleGenerate = () => {
    const profile = generateTopologyProfile(
      answers, avgChoices, avgProfile, gameResults, catResponses,
    );
    setTopology(profile);
  };

  if (!topology) {
    return (
      <div className="section-narrow text-center py-20">
        <div className="text-6xl mb-6">🌌</div>
        <h2 className="text-xl font-bold mb-4">你的拓扑画像</h2>
        {canGenerate ? (
          <>
            <p className="mb-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
              你已完成 {completedDimensions.length} 个维度
              {avgCompleted ? ' + AVG' : ''}
              {gameResults.length > 0 ? ` + ${gameResults.length} 个游戏` : ''}
              。数据已就绪。
            </p>
            <button onClick={handleGenerate} className="btn-primary px-8 py-3 text-base"
              style={{ background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))' }}>
              🌌 生成拓扑画像
            </button>
          </>
        ) : (
          <>
            <p className="mb-8" style={{ color: 'var(--text-secondary)' }}>
              完成至少 2 个维度的测评后即可生成你的拓扑画像
            </p>
            <Link to="/assessment" className="btn-primary">开始评测</Link>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <div className="px-6 pt-6 flex justify-between items-center">
        <button onClick={() => navigate('/')} className="text-sm" style={{ color: 'var(--text-tertiary)' }}>← 首页</button>
        <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
          {new Date(topology.createdAt).toLocaleDateString('zh-CN')}
        </span>
      </div>

      {/* Hero — 原型 + 叙事身份 */}
      <section className="section text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl md:text-4xl font-bold mb-3 text-gradient">{topology.selfArchetype}</h1>
          {topology.crossReactions.length > 0 && (
            <p className="text-sm mb-4" style={{ color: 'var(--accent-gold)' }}>
              核心化学反应：{topology.crossReactions[0].title}
            </p>
          )}
          <p className="text-base leading-relaxed" style={{ color: 'var(--text-secondary)', maxWidth: '650px', margin: '0 auto' }}>
            {topology.narrativeIdentity}
          </p>
        </motion.div>
      </section>

      {/* 置信度概览 */}
      <section className="section">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="glass-card p-5 max-w-2xl mx-auto">
          <h2 className="text-sm font-bold mb-3" style={{ color: 'var(--text-tertiary)' }}>数据置信度</h2>
          <div className="flex flex-wrap gap-3">
            {Object.entries(topology.confidenceMap).map(([dimId, conf]) => {
              const dim = DIMENSIONS.find(d => d.id === dimId);
              const pct = Math.round(conf * 100);
              return (
                <div key={dimId} className="flex items-center gap-2">
                  <span>{dim?.icon}</span>
                  <div className="w-16 h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <div className="h-full rounded-full" style={{
                      width: `${pct}%`,
                      background: pct > 60 ? 'var(--accent-cyan)' : pct > 30 ? 'var(--accent-gold)' : 'var(--accent-red)',
                    }} />
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{pct}%</span>
                </div>
              );
            })}
          </div>
          {topology.pendingVerification.length > 0 && (
            <p className="text-xs mt-3" style={{ color: 'var(--accent-gold)' }}>
              ⚠ {topology.pendingVerification[0]}
            </p>
          )}
        </motion.div>
      </section>

      {/* 维度拓扑卡片 */}
      <section className="section">
        <h2 className="text-xl font-bold mb-6 text-center">维度拓扑画像</h2>
        <div className="flex flex-col gap-4 max-w-3xl mx-auto">
          {DIMENSIONS.map((dimMeta, i) => {
            const dt = topology.dimensionTopologies[dimMeta.id];
            if (!dt) return null;
            const isExpanded = expandedDim === dimMeta.id;

            return (
              <motion.div key={dimMeta.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}>
                <div className="glass-card p-5 cursor-pointer"
                  onClick={() => setExpandedDim(isExpanded ? null : dimMeta.id)}>
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-2xl">{dimMeta.icon}</span>
                    <div className="flex-1">
                      <span className="font-bold" style={{ color: dimMeta.color }}>{dt.name}</span>
                      <span className="text-xs ml-2" style={{ color: 'var(--text-tertiary)' }}>
                        {dt.collaborationRole}
                      </span>
                    </div>
                    <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                      {isExpanded ? '▲' : '▼'}
                    </span>
                  </div>

                  {/* Trait chips */}
                  <div className="flex flex-wrap gap-2 mb-2">
                    {dt.dominantTraits.filter(t => t.typology !== '待识别').map(t => (
                      <span key={t.subDimension} className="text-xs px-2 py-1 rounded-full"
                        style={{ background: `${dimMeta.color}15`, color: dimMeta.color, border: `1px solid ${dimMeta.color}30` }}>
                        {t.typology}
                      </span>
                    ))}
                  </div>

                  {/* Energy dynamics summary */}
                  <div className="flex gap-4 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                    <span>⚡ {dt.energyDynamics.flowZones.length} 个心流区</span>
                    <span>🔥 {dt.energyDynamics.drainZones.length} 个耗能区</span>
                  </div>

                  {/* Expanded */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-4 pt-4" style={{ borderTop: '1px solid var(--glass-border)' }}>

                        {/* Trait details */}
                        {dt.dominantTraits.map(trait => {
                          const isTraitExpanded = expandedTrait === `${dimMeta.id}:${trait.subDimension}`;
                          return (
                            <div key={trait.subDimension} className="mb-3 p-3 rounded-lg cursor-pointer"
                              style={{ background: 'rgba(255,255,255,0.02)' }}
                              onClick={(e) => { e.stopPropagation(); setExpandedTrait(isTraitExpanded ? null : `${dimMeta.id}:${trait.subDimension}`); }}>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-medium" style={{ color: dimMeta.color }}>{trait.subDimensionName}</span>
                                <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: `${dimMeta.color}15`, color: dimMeta.color }}>
                                  {trait.typology}
                                </span>
                              </div>
                              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{trait.description}</p>
                              <div className="flex gap-4 mt-1 text-xs">
                                <span style={{ color: 'var(--accent-cyan)' }}>⚡ {trait.flowZone}</span>
                                <span style={{ color: 'var(--accent-red)' }}>🔥 {trait.energyDrainer}</span>
                              </div>

                              {/* Evidence chain */}
                              {isTraitExpanded && trait.evidenceSources.length > 0 && (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                  className="mt-2 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                  <p className="text-xs mb-1" style={{ color: 'var(--text-tertiary)' }}>🔗 证据链</p>
                                  {trait.evidenceSources.map((ev, j) => (
                                    <div key={j} className="flex items-start gap-2 mb-1">
                                      <span className="text-xs" style={{ color: ev.sourceType === 'game' ? 'var(--accent-purple)' : ev.sourceType === 'avg' ? 'var(--accent-gold)' : 'var(--accent-cyan)' }}>
                                        {ev.sourceType === 'questionnaire' ? '📋' : ev.sourceType === 'avg' ? '🎮' : ev.sourceType === 'game' ? '🔬' : '🎯'}
                                      </span>
                                      <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                                        {ev.observation}
                                        <span className="ml-1" style={{ opacity: 0.5 }}>({Math.round(ev.confidence * 100)}%)</span>
                                      </span>
                                    </div>
                                  ))}
                                </motion.div>
                              )}
                            </div>
                          );
                        })}

                        {/* Theoretical insight */}
                        <div className="mt-2 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)' }}>
                          <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>📖 {dt.theoreticalInsight}</p>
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

      {/* 跨维度化学反应 */}
      {topology.crossReactions.length > 0 && (
        <section className="section">
          <h2 className="text-xl font-bold mb-6 text-center text-gradient-warm">跨维度化学反应</h2>
          <div className="flex flex-col gap-4 max-w-3xl mx-auto">
            {topology.crossReactions.map((r, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.1 }} className="glass-card p-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{
                    background: r.reactionType === 'resonance' ? 'rgba(100,255,218,0.1)' : r.reactionType === 'friction' ? 'rgba(255,107,107,0.1)' : r.reactionType === 'catalyst' ? 'rgba(255,215,0,0.1)' : 'rgba(187,134,252,0.1)',
                    color: r.reactionType === 'resonance' ? 'var(--accent-cyan)' : r.reactionType === 'friction' ? 'var(--accent-red)' : r.reactionType === 'catalyst' ? 'var(--accent-gold)' : 'var(--accent-purple)',
                  }}>
                    {r.reactionType === 'resonance' ? '共振' : r.reactionType === 'friction' ? '摩擦' : r.reactionType === 'catalyst' ? '催化' : '悖论'}
                  </span>
                  <span className="font-bold text-sm">{r.title}</span>
                </div>
                <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>{r.narrative}</p>
                <p className="text-xs" style={{ color: 'var(--accent-cyan)' }}>💡 对创作的影响：{r.implication}</p>
                {r.evidenceSources.length > 0 && (
                  <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                    🔗 基于 {r.evidenceSources.length} 条证据
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* CTA — 进入锻造炉 */}
      <section className="section">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
          className="glass-card p-6 max-w-2xl mx-auto text-center"
          style={{ background: 'linear-gradient(135deg, rgba(100,255,218,0.04), rgba(187,134,252,0.04))' }}>
          <div className="text-3xl mb-3">🔮</div>
          <h3 className="text-lg font-bold mb-2" style={{ fontFamily: 'var(--font-serif, serif)' }}>
            进入锻造炉
          </h3>
          <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            告诉我你想在现实中创造什么——锻造炉会将你的拓扑画像与需求碰撞，生成一份只属于你的行动蓝图。
          </p>
          <Link to="/forge" className="btn-primary px-8 py-3"
            style={{ background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))' }}>
            开始锻造 →
          </Link>
        </motion.div>
      </section>

      {/* Footer actions */}
      <section className="section text-center">
        <div className="flex gap-4 justify-center flex-wrap">
          <Link to="/dialogue" className="btn-primary">🏛️ 苏格拉底对话</Link>
          <Link to="/poster" className="btn-primary" style={{ background: 'linear-gradient(135deg, var(--accent-purple), var(--accent-pink))' }}>🖼️ 生成海报</Link>
          <Link to="/tracking" className="btn-secondary">进入追踪 →</Link>
        </div>
      </section>
    </div>
  );
}
