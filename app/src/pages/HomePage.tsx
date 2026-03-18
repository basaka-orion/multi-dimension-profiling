import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { DIMENSIONS } from '../data/dimensions';
import { useAssessmentStore } from '../store';
import { DIMENSION_ICONS, IconContainer } from '../components/DimensionIcons';

/* ── Image Mappings ── */
const DIMENSION_IMAGES: Record<string, string> = {
  cognitive: '/images/dim-cognitive.png',
  personality: '/images/dim-personality.png',
  emotion: '/images/dim-emotion.png',
  motivation: '/images/dim-motivation.png',
  social: '/images/dim-social.png',
  aesthetic: '/images/dim-aesthetic.png',
  worldview: '/images/dim-worldview.png',
};

const PATH_IMAGES: Record<string, string> = {
  avg: '/images/path-immersive.png',
  assessment: '/images/path-assessment.png',
  games: '/images/path-games.png',
  cat: '/images/path-ai.png',
};

/* ── Animation Variants ── */
const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6 },
};

const staggerContainer = {
  animate: { transition: { staggerChildren: 0.1 } },
};

const staggerItem = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

/* ── Card Background Image Component ── */
function CardImage({ src, opacity = 0.12 }: { src: string; opacity?: number }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, overflow: 'hidden',
      borderRadius: 'inherit', pointerEvents: 'none',
    }}>
      <img
        src={src} alt="" loading="lazy"
        style={{
          width: '100%', height: '100%', objectFit: 'cover',
          opacity, filter: 'blur(1px) saturate(1.3)',
          mixBlendMode: 'screen',
        }}
      />
      {/* Gradient overlay for text readability */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(135deg, rgba(10,14,26,0.85) 0%, rgba(10,14,26,0.6) 50%, rgba(10,14,26,0.8) 100%)',
      }} />
    </div>
  );
}

export default function HomePage() {
  const completedDimensions = useAssessmentStore((s) => s.completedDimensions);
  const avgCompleted = useAssessmentStore((s) => s.avgCompleted);
  const gameResults = useAssessmentStore((s) => s.gameResults);
  const catResponses = useAssessmentStore((s) => s.catResponses);

  const paths = [
    {
      to: '/avg/intro', key: 'avg', title: '城市漫游者', sub: '沉浸式互动叙事 · 约 10 分钟',
      desc: '在一个周六的生活情境中做出真实的行为选择，绕开社会赞许性偏差。',
      badges: ['SJT', 'IPIP-NEO', 'PVQ-RR'],
      done: avgCompleted, color: '#E040FB',
    },
    {
      to: '/assessment', key: 'assessment', title: '维度深潜', sub: '7 个维度 · 每维度 3-5 分钟',
      desc: '基于 35+ 专业心理量表的精选题目，深度评估每个维度的子层级。',
      badges: [`${completedDimensions.length}/7 已完成`, 'WLEIS', 'ECR-R'],
      done: completedDimensions.length >= 7, color: '#FFD700',
    },
    {
      to: '/games', key: 'games', title: '行为实验室', sub: '6 款认知 + 博弈游戏 · 各 1-2 分钟',
      desc: 'Stroop、N-back、Go/No-Go + 最后通牒、信任、公共品博弈。',
      badges: [`${gameResults.length}/6 已完成`, 'Stroop', 'Game Theory'],
      done: gameResults.length >= 6, color: '#BB86FC',
    },
    {
      to: '/cat/full', key: 'cat', title: 'CAT 自适应', sub: '智能测评 · 8-20 题 · 约 3 分钟',
      desc: '基于 IRT 项目反应理论，系统根据回答实时调整难度，精确定位能力。',
      badges: [`${Object.keys(catResponses).length}/7 已完成`, 'IRT/GRM', 'EAP'],
      done: Object.keys(catResponses).length >= 7, color: '#FF80AB',
    },
  ];

  const hasProgress = completedDimensions.length > 0 || avgCompleted || gameResults.length > 0;

  return (
    <div style={{ minHeight: '100vh', fontFamily: 'var(--font-sans)' }}>
      {/* ═══ Hero ═══ */}
      <section style={{
        minHeight: '92vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', padding: '2rem 1.5rem', position: 'relative', overflow: 'hidden',
      }}>
        {/* Hero background image */}
        <div style={{
          position: 'absolute', inset: 0, zIndex: 0,
        }}>
          <img
            src="/images/hero-banner.png" alt=""
            style={{
              width: '100%', height: '100%', objectFit: 'cover',
              opacity: 0.15, filter: 'blur(2px) saturate(1.2)',
            }}
          />
          <div style={{
            position: 'absolute', inset: 0,
            background: 'radial-gradient(ellipse at center, rgba(10,14,26,0.4) 0%, rgba(10,14,26,0.95) 70%)',
          }} />
        </div>

        {/* Decorative orbs */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
          <div style={{
            position: 'absolute', top: '15%', left: '15%', width: '380px', height: '380px',
            background: 'var(--accent-cyan)', borderRadius: '50%', opacity: 0.04, filter: 'blur(120px)',
          }} />
          <div style={{
            position: 'absolute', bottom: '25%', right: '15%', width: '320px', height: '320px',
            background: 'var(--accent-purple)', borderRadius: '50%', opacity: 0.05, filter: 'blur(100px)',
          }} />
        </div>

        <motion.div {...fadeUp} style={{ position: 'relative', zIndex: 1, maxWidth: '720px', width: '100%' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            padding: '8px 20px', borderRadius: '999px', fontSize: '0.78rem',
            background: 'rgba(100, 255, 218, 0.06)', border: '1px solid rgba(100, 255, 218, 0.12)',
            color: 'var(--accent-cyan)', marginBottom: '2.5rem',
            letterSpacing: '0.06em', fontWeight: 500,
          }}>
            ✦ 7 维 × 35+ 专业量表 × AI 深度解读
          </div>

          <h1 style={{
            fontSize: 'clamp(2.6rem, 5.5vw, 4.2rem)',
            fontWeight: 700, lineHeight: 1.1, marginBottom: '2rem',
            fontFamily: 'var(--font-display)',
            letterSpacing: '-0.02em',
          }}>
            <span style={{
              background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>全方位</span>
            <br />
            <span style={{ color: 'var(--text-primary)' }}>了解自己</span>
          </h1>

          <p style={{
            fontSize: 'clamp(0.9rem, 2vw, 1.08rem)', lineHeight: 1.8,
            color: 'var(--text-secondary)', maxWidth: '560px', margin: '0 auto 3rem',
            fontWeight: 300,
          }}>
            基于 CHC 智力理论、Big Five 人格模型、Schwartz 价值环、依恋理论等心理学前沿框架，构建你独一无二的七维心理画像。
          </p>

          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/avg/intro" className="btn-avg" style={{
              padding: '16px 34px', fontSize: '0.95rem',
              fontFamily: 'var(--font-sans)', fontWeight: 600,
            }}>
              开始沉浸式旅程
            </Link>
            <Link to="/assessment" className="btn-secondary" style={{
              padding: '16px 30px', fontSize: '0.95rem',
              fontFamily: 'var(--font-sans)', fontWeight: 500,
            }}>
              传统量表测评
            </Link>
          </div>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          style={{ position: 'absolute', bottom: '28px', color: 'var(--text-tertiary)', zIndex: 1 }}
          initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} transition={{ delay: 2 }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', fontSize: '0.72rem', letterSpacing: '3px' }}>
            <span>探索七维</span>
            <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>↓</motion.span>
          </div>
        </motion.div>
      </section>

      {/* ═══ Four Paths ═══ */}
      <section style={{ maxWidth: '1120px', margin: '0 auto', padding: '3rem 1.5rem 4rem' }}>
        <motion.div {...fadeUp} style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
          <h2 style={{
            fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 700, marginBottom: '0.8rem',
            fontFamily: 'var(--font-display)', letterSpacing: '-0.01em',
          }}>四种探索路径</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 300 }}>选择你偏好的测评方式</p>
        </motion.div>

        <motion.div
          variants={staggerContainer} initial="initial" whileInView="animate" viewport={{ once: true }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '22px' }}
        >
          {paths.map((p) => (
            <motion.div key={p.to} variants={staggerItem}>
              <Link to={p.to} style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%' }}>
                <motion.div
                  className="glass-card"
                  whileHover={{ y: -6, transition: { duration: 0.3 } }}
                  style={{
                    padding: '32px 26px', height: '100%',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    borderColor: p.done ? `${p.color}35` : undefined,
                    position: 'relative', overflow: 'hidden',
                    cursor: 'pointer',
                  }}
                >
                  {/* Real generated background image */}
                  <CardImage src={PATH_IMAGES[p.key]} opacity={0.14} />

                  {/* Top glow line */}
                  <div style={{
                    position: 'absolute', top: 0, left: '10%', right: '10%', height: 2,
                    background: `linear-gradient(90deg, transparent, ${p.color}, transparent)`,
                    opacity: p.done ? 0.7 : 0.3,
                  }} />

                  <div style={{ position: 'relative', zIndex: 1 }}>
                    {/* Icon + title */}
                    <div style={{
                      width: 52, height: 52, borderRadius: 16,
                      background: `${p.color}0D`, border: `1px solid ${p.color}18`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      marginBottom: '18px',
                      boxShadow: `0 0 24px ${p.color}10`,
                    }}>
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={p.color} strokeWidth="1.5" strokeLinecap="round">
                        {p.key === 'avg' && <><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></>}
                        {p.key === 'assessment' && <><rect x="4" y="3" width="16" height="18" rx="2"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></>}
                        {p.key === 'games' && <><circle cx="12" cy="12" r="3"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/></>}
                        {p.key === 'cat' && <><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></>}
                      </svg>
                    </div>

                    <h3 style={{
                      fontSize: '1.1rem', fontWeight: 700, marginBottom: '6px',
                      fontFamily: 'var(--font-display)',
                    }}>
                      {p.title}
                      {p.done && <span style={{ color: p.color, fontSize: '0.75rem', marginLeft: '8px' }}>✓</span>}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', marginBottom: '12px', fontWeight: 400 }}>{p.sub}</p>
                    <p style={{ color: 'var(--text-tertiary)', fontSize: '0.82rem', lineHeight: 1.7, marginBottom: '16px' }}>{p.desc}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {p.badges.map((b) => (
                        <span key={b} className="badge" style={{ fontSize: '0.64rem' }}>{b}</span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ═══ Progress Bar ═══ */}
      {hasProgress && (
        <section style={{ maxWidth: '760px', margin: '0 auto 3rem', padding: '0 1.5rem' }}>
          <motion.div {...fadeUp} className="glass-card" style={{ padding: '26px 32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontWeight: 700, fontSize: '1rem', fontFamily: 'var(--font-display)' }}>探索进度</h3>
              {completedDimensions.length >= 2 && (
                <Link to="/report" className="btn-primary" style={{ fontSize: '0.75rem', padding: '8px 18px' }}>
                  生成画像报告 ✦
                </Link>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', textAlign: 'center' }}>
              {[
                { label: '问卷量表', value: `${completedDimensions.length}/7`, color: 'var(--accent-cyan)', active: completedDimensions.length > 0 },
                { label: '城市漫游者', value: avgCompleted ? '✓' : '—', color: 'var(--accent-gold)', active: avgCompleted },
                { label: '行为实验', value: `${gameResults.length}/6`, color: 'var(--accent-purple)', active: gameResults.length > 0 },
                { label: 'CAT 自适应', value: `${Object.keys(catResponses).length}/7`, color: '#FF80AB', active: Object.keys(catResponses).length > 0 },
              ].map((s) => (
                <div key={s.label}>
                  <p style={{ fontSize: '1.3rem', fontWeight: 700, color: s.active ? s.color : 'var(--text-tertiary)', fontFamily: 'var(--font-display)' }}>{s.value}</p>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginTop: '4px' }}>{s.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </section>
      )}

      {/* ═══ Seven Dimensions Grid ═══ */}
      <section style={{ maxWidth: '1120px', margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>
        <motion.div {...fadeUp} style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
          <h2 style={{
            fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 700, marginBottom: '0.8rem',
            fontFamily: 'var(--font-display)', letterSpacing: '-0.01em',
          }}>七维评估框架</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 300 }}>每一个维度都基于经典心理学理论，配备多个专业评估量表</p>
        </motion.div>

        <motion.div
          variants={staggerContainer} initial="initial" whileInView="animate" viewport={{ once: true }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: '22px',
          }}
        >
          {DIMENSIONS.map((dim) => {
            const isCompleted = completedDimensions.includes(dim.id);
            const IconComponent = DIMENSION_ICONS[dim.id];
            const bgImage = DIMENSION_IMAGES[dim.id];
            return (
              <motion.div key={dim.id} variants={staggerItem}>
                <Link to={`/assessment/${dim.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                  <motion.div
                    className="dimension-card"
                    whileHover={{ y: -6, transition: { duration: 0.3 } }}
                    style={{
                      '--dim-color': dim.color,
                      height: '100%',
                      position: 'relative',
                      overflow: 'hidden',
                      padding: '30px 26px',
                      cursor: 'pointer',
                    } as React.CSSProperties}
                  >
                    {/* Real generated background image */}
                    {bgImage && <CardImage src={bgImage} opacity={0.1} />}

                    {isCompleted && (
                      <div style={{
                        position: 'absolute', top: '16px', right: '16px', zIndex: 2,
                        fontSize: '0.68rem', padding: '4px 12px', borderRadius: '999px',
                        background: `${dim.color}12`, color: dim.color,
                        border: `1px solid ${dim.color}18`,
                        backdropFilter: 'blur(8px)',
                      }}>✓ 已完成</div>
                    )}

                    <div style={{ position: 'relative', zIndex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: '16px' }}>
                        <IconContainer color={dim.color} size={48}>
                          {IconComponent && <IconComponent size={24} color={dim.color} />}
                        </IconContainer>
                        <div>
                          <h3 style={{
                            fontSize: '1.05rem', fontWeight: 700, color: dim.color, marginBottom: '3px',
                            fontFamily: 'var(--font-display)',
                          }}>{dim.name}</h3>
                          <p style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', letterSpacing: '0.03em' }}>{dim.nameEn}</p>
                        </div>
                      </div>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '14px' }}>{dim.description}</p>
                      <p style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)', marginBottom: '14px', fontStyle: 'italic' }}>{dim.theoreticalBasis}</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {dim.subDimensions.slice(0, 3).map(sub => (
                          <span key={sub.id} style={{
                            fontSize: '0.62rem', padding: '3px 10px', borderRadius: 20,
                            background: `${dim.color}08`, color: `${dim.color}99`,
                            border: `1px solid ${dim.color}12`,
                          }}>{sub.name}</span>
                        ))}
                        {dim.subDimensions.length > 3 && (
                          <span style={{
                            fontSize: '0.62rem', padding: '3px 10px', borderRadius: 20,
                            background: 'rgba(255,255,255,0.02)', color: 'var(--text-tertiary)',
                          }}>+{dim.subDimensions.length - 3}</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* ═══ CTA ═══ */}
      <section style={{ textAlign: 'center', padding: '5rem 1.5rem 4rem' }}>
        <motion.div {...fadeUp}>
          <h2 style={{
            fontSize: 'clamp(1.4rem, 3vw, 1.8rem)', fontWeight: 700, marginBottom: '1.4rem',
            fontFamily: 'var(--font-display)',
            background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>
            准备好了解真实的自己吗？
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem', fontSize: '0.92rem', fontWeight: 300 }}>
            10 分钟的沉浸式旅程，换一份终身受用的自我认知
          </p>
          <Link to="/avg/intro" className="btn-primary" style={{
            fontSize: '1rem', padding: '16px 40px',
            fontFamily: 'var(--font-sans)', fontWeight: 600,
          }}>
            开始探索 →
          </Link>
        </motion.div>
      </section>

      {/* ═══ Footer ═══ */}
      <footer style={{
        textAlign: 'center', padding: '3rem 1.5rem', fontSize: '0.72rem',
        color: 'var(--text-tertiary)', borderTop: '1px solid rgba(255,255,255,0.04)',
      }}>
        <p style={{ fontFamily: 'var(--font-sans)' }}>Multi-Dimension Profiling · 基于 CHC · Big Five · SDT · 依恋理论 · Frankl 意义治疗</p>
        <p style={{ marginTop: '6px' }}>所有评估工具引用公开版本量表 · 仅供自我探索参考</p>
      </footer>
    </div>
  );
}
