import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAssessmentStore } from '../store';
import { streamForgeBlueprint } from '../engine/matchmaking';
import type { ForgeBlueprint } from '../types';

const PRESETS = [
  { label: '开发一款 App', icon: '📱', demand: '开发一款面向用户的数字产品（App）' },
  { label: '写一本书', icon: '📖', demand: '写一本有深度和影响力的书' },
  { label: '建一个品牌', icon: '🏷️', demand: '从零打造一个有辨识度的个人或商业品牌' },
  { label: '做一个开源项目', icon: '🌐', demand: '创建并维护一个有影响力的开源项目' },
  { label: '创作一门课程', icon: '🎓', demand: '设计一门有体系的在线课程或教学内容' },
  { label: '搭建一个社区', icon: '🏘️', demand: '建设一个有凝聚力的线上或线下社区' },
];

export default function ForgePage() {
  const navigate = useNavigate();
  const { topology, setForgeBlueprint } = useAssessmentStore();
  const [demand, setDemand] = useState('');
  const [isForging, setIsForging] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [blueprint, setBlueprint] = useState<ForgeBlueprint | null>(null);
  const [error, setError] = useState('');
  const streamRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [streamText]);

  if (!topology) {
    return (
      <div className="section-narrow text-center py-20">
        <div className="text-6xl mb-6">🔮</div>
        <h2 className="text-xl font-bold mb-4">尚无拓扑画像</h2>
        <p className="mb-8" style={{ color: 'var(--text-secondary)' }}>
          完成评测并生成你的拓扑画像后，即可进入锻造炉
        </p>
        <Link to="/assessment" className="btn-primary">去评测 →</Link>
      </div>
    );
  }

  const handleForge = async () => {
    if (!demand.trim() || isForging) return;
    setIsForging(true);
    setStreamText('');
    setBlueprint(null);
    setError('');

    await streamForgeBlueprint(
      topology,
      demand,
      (chunk) => setStreamText(prev => prev + chunk),
      (bp) => {
        setBlueprint(bp);
        setForgeBlueprint(bp);
        setIsForging(false);
      },
      (err) => {
        setError(err);
        setIsForging(false);
      },
    );
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <div className="px-6 pt-6 flex justify-between items-center">
        <button onClick={() => navigate(-1)} className="text-sm" style={{ color: 'var(--text-tertiary)' }}>← 返回</button>
        <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>锻造炉</span>
      </div>

      {/* Hero */}
      <section className="section text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-5xl mb-4">🔮</div>
          <h1 className="text-2xl md:text-3xl font-bold mb-3" style={{ fontFamily: 'var(--font-serif, serif)' }}>
            锻造你的创世蓝图
          </h1>
          <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
            基于你的拓扑画像 · <span style={{ color: 'var(--accent-cyan)' }}>{topology.selfArchetype}</span>
          </p>
          <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            告诉我你接下来想在现实中创造什么。锻造炉会将你的特质拓扑与创作需求碰撞，
            生成一份只属于你的行动蓝图。
          </p>
        </motion.div>
      </section>

      {/* Input */}
      {!blueprint && (
        <section className="section max-w-2xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            {/* Preset chips */}
            <div className="flex flex-wrap gap-2 mb-4 justify-center">
              {PRESETS.map(p => (
                <button
                  key={p.label}
                  onClick={() => setDemand(p.demand)}
                  className="px-3 py-1.5 rounded-full text-xs transition-all"
                  style={{
                    background: demand === p.demand ? 'rgba(100,255,218,0.15)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${demand === p.demand ? 'var(--accent-cyan)' : 'var(--glass-border)'}`,
                    color: demand === p.demand ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                  }}
                >
                  {p.icon} {p.label}
                </button>
              ))}
            </div>

            {/* Text input */}
            <div className="glass-card p-4">
              <textarea
                value={demand}
                onChange={e => setDemand(e.target.value)}
                placeholder="描述你想创造的东西...&#10;例如：开发一款帮助焦虑人群冥想的 App，核心是用声音引导呼吸"
                rows={4}
                className="w-full bg-transparent border-none outline-none resize-none text-sm"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div className="text-center mt-4">
              <button
                onClick={handleForge}
                disabled={!demand.trim() || isForging}
                className="btn-primary px-8 py-3 text-base"
                style={{
                  background: demand.trim() ? 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))' : 'rgba(255,255,255,0.06)',
                  opacity: demand.trim() && !isForging ? 1 : 0.5,
                }}
              >
                {isForging ? '⚡ 锻造中...' : '🔮 开始锻造'}
              </button>
            </div>
          </motion.div>
        </section>
      )}

      {/* Streaming Output */}
      {isForging && (
        <section className="section max-w-2xl mx-auto">
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: 'var(--accent-cyan)' }} />
              <span className="text-xs font-medium" style={{ color: 'var(--accent-cyan)' }}>锻造炉正在碰撞你的拓扑与需求...</span>
            </div>
            <div ref={streamRef} className="text-sm leading-relaxed max-h-80 overflow-y-auto" style={{ color: 'var(--text-secondary)' }}>
              {streamText || '正在连接 AI 引擎...'}
            </div>
          </div>
        </section>
      )}

      {/* Blueprint Result */}
      <AnimatePresence>
        {blueprint && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {/* Flow Strategies */}
            <section className="section max-w-2xl mx-auto">
              <h2 className="text-lg font-bold mb-4 text-center" style={{ color: 'var(--accent-cyan)' }}>
                ⚡ 顺流区策略
              </h2>
              <div className="flex flex-col gap-3">
                {blueprint.flowStrategy.map((s, i) => (
                  <motion.div
                    key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="glass-card p-4"
                    style={{ borderLeft: '3px solid var(--accent-cyan)' }}
                  >
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{s}</p>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Drain Mitigation */}
            {blueprint.drainMitigation.length > 0 && (
              <section className="section max-w-2xl mx-auto">
                <h2 className="text-lg font-bold mb-4 text-center" style={{ color: 'var(--accent-gold)' }}>
                  🛡️ 高耗能缓解方案
                </h2>
                <div className="flex flex-col gap-3">
                  {blueprint.drainMitigation.map((s, i) => (
                    <motion.div
                      key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.1 }}
                      className="glass-card p-4"
                      style={{ borderLeft: '3px solid var(--accent-gold)' }}
                    >
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{s}</p>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* Collaborator Spec */}
            {blueprint.collaboratorSpec && (
              <section className="section max-w-2xl mx-auto">
                <h2 className="text-lg font-bold mb-4 text-center" style={{ color: 'var(--accent-purple)' }}>
                  👥 理想协作者画像
                </h2>
                <div className="glass-card p-5" style={{ borderLeft: '3px solid var(--accent-purple)' }}>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {blueprint.collaboratorSpec}
                  </p>
                </div>
              </section>
            )}

            {/* Action Plan */}
            {blueprint.actionPlan.length > 0 && (
              <section className="section max-w-2xl mx-auto">
                <h2 className="text-lg font-bold mb-4 text-center">📋 行动路线</h2>
                <div className="flex flex-col gap-4">
                  {blueprint.actionPlan.map((phase, i) => (
                    <motion.div
                      key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + i * 0.15 }}
                      className="glass-card p-5"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(100,255,218,0.1)', color: 'var(--accent-cyan)' }}>
                          Phase {i + 1}
                        </span>
                        <span className="font-bold text-sm">{phase.phase}</span>
                      </div>
                      <ul className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>
                        {phase.tasks.map((t, j) => (
                          <li key={j} className="flex items-start gap-2 mb-1">
                            <span style={{ color: 'var(--accent-cyan)' }}>•</span> {t}
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs italic" style={{ color: 'var(--text-tertiary)' }}>
                        💡 {phase.rationale}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* Error notice */}
            {error && (
              <div className="section max-w-2xl mx-auto">
                <div className="glass-card p-3 text-center">
                  <p className="text-xs" style={{ color: 'var(--accent-gold)' }}>⚠️ {error}</p>
                </div>
              </div>
            )}

            {/* Actions */}
            <section className="section text-center">
              <div className="flex gap-4 justify-center flex-wrap">
                <button onClick={() => { setBlueprint(null); setDemand(''); }} className="btn-secondary">🔄 重新锻造</button>
                <Link to="/report" className="btn-secondary">← 查看画像</Link>
                <Link to="/" className="btn-secondary">回到首页</Link>
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
