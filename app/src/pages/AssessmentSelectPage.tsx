import { Link, useNavigate } from 'react-router-dom';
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

/* ── Card Background Image ── */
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
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(135deg, rgba(10,14,26,0.88) 0%, rgba(10,14,26,0.55) 50%, rgba(10,14,26,0.82) 100%)',
      }} />
    </div>
  );
}

export default function AssessmentSelectPage() {
  const navigate = useNavigate();
  const { completedDimensions, avgCompleted } = useAssessmentStore();
  const canGenerateReport = completedDimensions.length >= 2 || avgCompleted;
  const progress = completedDimensions.length / 7;

  const handleGenerate = () => {
    navigate('/report');
  };

  return (
    <div style={{ minHeight: '100vh', padding: '40px 24px 80px', fontFamily: 'var(--font-sans)' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ marginBottom: 48 }}
        >
          <Link
            to="/"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              color: 'var(--text-tertiary)', fontSize: 13, textDecoration: 'none',
              marginBottom: 24, transition: 'color 0.2s',
            }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-tertiary)')}
          >
            ← 返回首页
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
            <div>
              <h1 style={{
                fontSize: 38, fontWeight: 700, marginBottom: 10,
                fontFamily: 'var(--font-display)',
                background: 'linear-gradient(135deg, #64FFDA, #BB86FC)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                letterSpacing: '-0.01em',
              }}>
                维度深潜
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, maxWidth: 500, lineHeight: 1.7, fontWeight: 300 }}>
                从任意维度开始探索，每个维度约 3-5 分钟。完成 2 个以上即可生成画像报告。
              </p>
            </div>

            <div style={{
              display: 'flex', alignItems: 'center', gap: 14,
              background: 'rgba(255,255,255,0.02)', borderRadius: 20, padding: '14px 24px',
              border: '1px solid rgba(255,255,255,0.06)',
              backdropFilter: 'blur(12px)',
            }}>
              <div style={{ position: 'relative', width: 52, height: 52 }}>
                <svg width="52" height="52" viewBox="0 0 52 52" style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx="26" cy="26" r="22" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3.5" />
                  <circle
                    cx="26" cy="26" r="22" fill="none"
                    stroke="url(#progressGrad)" strokeWidth="3.5"
                    strokeDasharray={`${progress * 138.2} 138.2`}
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#64FFDA" />
                      <stop offset="100%" stopColor="#BB86FC" />
                    </linearGradient>
                  </defs>
                </svg>
                <span style={{
                  position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                  fontSize: 14, fontWeight: 700, color: 'var(--text-primary)',
                  fontFamily: 'var(--font-display)',
                }}>
                  {completedDimensions.length}/7
                </span>
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>已完成</div>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                  {completedDimensions.length === 0 ? '尚未开始' :
                   completedDimensions.length === 7 ? '全部完成！' :
                   `还剩 ${7 - completedDimensions.length} 个维度`}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* AVG Status */}
        {avgCompleted && (
          <motion.div
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            style={{
              background: 'rgba(100,255,218,0.03)', borderRadius: 20, padding: '18px 24px',
              border: '1px solid rgba(100,255,218,0.1)', marginBottom: 28,
              display: 'flex', alignItems: 'center', gap: 14,
              backdropFilter: 'blur(12px)',
            }}
          >
            <div style={{
              width: 44, height: 44, borderRadius: 14,
              background: 'rgba(100,255,218,0.08)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#64FFDA" strokeWidth="1.5" strokeLinecap="round">
                <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
              </svg>
            </div>
            <div>
              <p style={{ fontWeight: 600, fontSize: 14, color: 'var(--accent-cyan)' }}>城市漫游者已完成</p>
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>AVG 行为数据已融入你的画像</p>
            </div>
          </motion.div>
        )}

        {/* CAT Smart Assessment Banner */}
        <motion.div
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{
            background: 'linear-gradient(135deg, rgba(187,134,252,0.06) 0%, rgba(100,255,218,0.03) 100%)',
            borderRadius: 20, padding: '22px 28px', marginBottom: 40,
            border: '1px solid rgba(187,134,252,0.15)',
            display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap',
            backdropFilter: 'blur(12px)',
            position: 'relative', overflow: 'hidden',
          }}
        >
          <div style={{
            position: 'absolute', top: -30, right: -30, width: 120, height: 120,
            background: 'radial-gradient(circle, rgba(187,134,252,0.08), transparent 70%)',
            pointerEvents: 'none',
          }} />
          <div style={{
            width: 52, height: 52, borderRadius: 16,
            background: 'rgba(187,134,252,0.1)',
            border: '1px solid rgba(187,134,252,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#BB86FC" strokeWidth="1.5" strokeLinecap="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <p style={{ fontWeight: 700, fontSize: 15, color: 'var(--accent-purple)', marginBottom: 4, fontFamily: 'var(--font-display)' }}>
              IRT/CAT 自适应测评
            </p>
            <p style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.6 }}>
              基于项目反应理论，用更少的题目更精确地评估。系统根据你的回答实时调整难度。
            </p>
          </div>
          <Link
            to="/cat/full"
            style={{
              background: 'linear-gradient(135deg, #BB86FC, #9C64FF)',
              color: '#fff', padding: '11px 26px', borderRadius: 14, fontSize: 13,
              fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap',
              boxShadow: '0 4px 20px rgba(187,134,252,0.2)',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 28px rgba(187,134,252,0.35)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 20px rgba(187,134,252,0.2)'; }}
          >
            智能测评 →
          </Link>
        </motion.div>

        {/* Dimension Cards Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
          gap: 22, marginBottom: 48,
        }}>
          {DIMENSIONS.map((dim, i) => {
            const isCompleted = completedDimensions.includes(dim.id);
            const IconComponent = DIMENSION_ICONS[dim.id];
            const bgImage = DIMENSION_IMAGES[dim.id];

            return (
              <motion.div
                key={dim.id}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
                whileHover={{ y: -6, transition: { duration: 0.3 } }}
                onClick={() => navigate(`/assessment/${dim.id}`)}
                style={{
                  background: 'rgba(255,255,255,0.015)',
                  border: `1px solid ${isCompleted ? `${dim.color}25` : 'rgba(255,255,255,0.05)'}`,
                  borderRadius: 22, padding: '30px 28px 26px',
                  cursor: 'pointer',
                  position: 'relative', overflow: 'hidden',
                  transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                  backdropFilter: 'blur(16px)',
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.background = 'rgba(255,255,255,0.035)';
                  el.style.borderColor = `${dim.color}35`;
                  el.style.boxShadow = `0 12px 40px rgba(0,0,0,0.3), 0 0 30px ${dim.color}08`;
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.background = 'rgba(255,255,255,0.015)';
                  el.style.borderColor = isCompleted ? `${dim.color}25` : 'rgba(255,255,255,0.05)';
                  el.style.boxShadow = '';
                }}
              >
                {/* Real Generated Background Art */}
                {bgImage && <CardImage src={bgImage} opacity={0.1} />}

                {/* Top gradient line */}
                <div style={{
                  position: 'absolute', top: 0, left: '10%', right: '10%', height: 2,
                  background: `linear-gradient(90deg, transparent, ${dim.color}, transparent)`,
                  opacity: isCompleted ? 0.7 : 0.25,
                  transition: 'opacity 0.3s',
                }} />

                {/* Completed badge */}
                {isCompleted && (
                  <div style={{
                    position: 'absolute', top: 16, right: 16, zIndex: 2,
                    background: `${dim.color}12`, color: dim.color,
                    fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 20,
                    border: `1px solid ${dim.color}18`,
                    backdropFilter: 'blur(8px)',
                    letterSpacing: '0.02em',
                  }}>
                    ✓ 已完成
                  </div>
                )}

                {/* Icon + Name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16, position: 'relative', zIndex: 1 }}>
                  <IconContainer color={dim.color} size={52}>
                    {IconComponent && <IconComponent size={28} color={dim.color} />}
                  </IconContainer>
                  <div>
                    <h3 style={{
                      fontSize: 17, fontWeight: 700, color: dim.color, marginBottom: 3,
                      letterSpacing: '0.02em', fontFamily: 'var(--font-display)',
                    }}>
                      {dim.name}
                    </h3>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)', letterSpacing: '0.03em' }}>
                      {dim.nameEn} · ~{dim.estimatedTime}min
                    </span>
                  </div>
                </div>

                {/* Description */}
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 14, position: 'relative', zIndex: 1 }}>
                  {dim.description}
                </p>

                {/* Theoretical basis */}
                <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 16, lineHeight: 1.5, position: 'relative', zIndex: 1, fontStyle: 'italic' }}>
                  {dim.theoreticalBasis}
                </p>

                {/* Sub-dimensions tags */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20, position: 'relative', zIndex: 1 }}>
                  {dim.subDimensions.slice(0, 4).map(sub => (
                    <span key={sub.id} style={{
                      fontSize: 11, padding: '4px 11px', borderRadius: 20,
                      background: `${dim.color}08`, color: `${dim.color}99`,
                      border: `1px solid ${dim.color}12`,
                    }}>
                      {sub.name}
                    </span>
                  ))}
                  {dim.subDimensions.length > 4 && (
                    <span style={{
                      fontSize: 11, padding: '4px 11px', borderRadius: 20,
                      background: 'rgba(255,255,255,0.02)', color: 'var(--text-tertiary)',
                    }}>
                      +{dim.subDimensions.length - 4}
                    </span>
                  )}
                </div>

                {/* Footer: Score or Action */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
                  {isCompleted ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <span style={{ fontSize: 24, fontWeight: 800, color: dim.color, fontFamily: 'var(--font-display)' }}>
                        ✓ 已完成
                      </span>
                      <span
                        style={{
                          fontSize: 11, padding: '6px 16px', borderRadius: 12,
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.06)',
                          color: 'var(--text-tertiary)', cursor: 'pointer',
                          fontWeight: 500, transition: 'all 0.2s',
                        }}
                        onClick={(e) => { e.stopPropagation(); navigate(`/assessment/${dim.id}`); }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; }}
                      >
                        重新作答
                      </span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <span style={{
                        fontSize: 12, padding: '7px 18px', borderRadius: 12,
                        background: `${dim.color}10`, color: dim.color,
                        fontWeight: 600, cursor: 'pointer',
                        border: `1px solid ${dim.color}15`,
                        transition: 'all 0.2s',
                      }}
                        onClick={(e) => { e.stopPropagation(); navigate(`/assessment/${dim.id}`); }}
                        onMouseEnter={e => { e.currentTarget.style.background = `${dim.color}18`; }}
                        onMouseLeave={e => { e.currentTarget.style.background = `${dim.color}10`; }}
                      >
                        量表测评
                      </span>
                      <span style={{
                        fontSize: 12, padding: '7px 18px', borderRadius: 12,
                        background: 'rgba(187,134,252,0.08)', color: 'var(--accent-purple)',
                        fontWeight: 600, cursor: 'pointer',
                        border: '1px solid rgba(187,134,252,0.12)',
                        transition: 'all 0.2s',
                      }}
                        onClick={(e) => { e.stopPropagation(); navigate(`/cat/${dim.id}`); }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(187,134,252,0.14)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(187,134,252,0.08)'; }}
                      >
                        CAT
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Generate Report */}
        {canGenerateReport && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center' }}
          >
            <button
              onClick={handleGenerate}
              style={{
                background: 'linear-gradient(135deg, #64FFDA, #00BFA5)',
                color: '#0a0a1a', border: 'none', borderRadius: 18,
                padding: '18px 52px', fontSize: 16, fontWeight: 700,
                cursor: 'pointer', width: '100%', maxWidth: 500,
                boxShadow: '0 6px 30px rgba(100,255,218,0.2)',
                transition: 'all 0.3s',
                letterSpacing: '0.03em',
                fontFamily: 'var(--font-sans)',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 10px 40px rgba(100,255,218,0.3)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 6px 30px rgba(100,255,218,0.2)'; }}
            >
              生成七维画像报告 ✦
            </button>
            <p style={{ color: 'var(--text-tertiary)', fontSize: 12, marginTop: 14 }}>
              {completedDimensions.length < 7
                ? `已完成 ${completedDimensions.length} 个维度，可先生成报告再补充其余维度`
                : '所有维度已完成！'}
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
