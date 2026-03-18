import { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { allModules } from '../data/questions';
import { useAssessmentStore } from '../store';
import { DIMENSION_MAP } from '../data/dimensions';

export default function AssessmentPage() {
  const { dimensionId } = useParams<{ dimensionId?: string }>();
  const navigate = useNavigate();
  const { answers, setAnswer, completeModule } = useAssessmentStore();

  const mod = useMemo(() => {
    if (dimensionId) return allModules.find((m) => m.id === dimensionId);
    return allModules[0];
  }, [dimensionId]);

  const [currentQ, setCurrentQ] = useState(0);
  const [direction, setDirection] = useState(1);

  if (!mod) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: 16 }}>维度未找到</p>
        <Link to="/assessment" style={{ color: 'var(--accent-cyan)', textDecoration: 'none' }}>返回</Link>
      </div>
    );
  }

  const dimMeta = DIMENSION_MAP[mod.id];
  const questions = mod.questions;
  const q = questions[currentQ];
  const modAnswers = answers[mod.id] || {};
  const progress = ((currentQ + 1) / questions.length) * 100;
  const currentAnswer = modAnswers[q?.id];
  const isLast = currentQ === questions.length - 1;

  const handleAnswer = (value: string | number) => {
    setAnswer(mod.id, q.id, value);
    if (q.type !== 'open') {
      setTimeout(() => {
        if (currentQ < questions.length - 1) {
          setDirection(1);
          setCurrentQ((prev) => prev + 1);
        }
      }, 350);
    }
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) {
      setDirection(1);
      setCurrentQ((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentQ > 0) {
      setDirection(-1);
      setCurrentQ((prev) => prev - 1);
    }
  };

  const handleComplete = () => {
    completeModule(mod.id);
    navigate('/assessment');
  };

  const dimColor = dimMeta?.color || mod.color;

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      background: 'var(--bg-primary)',
    }}>
      {/* Header */}
      <div style={{
        maxWidth: 680, width: '100%', margin: '0 auto',
        padding: '24px 24px 16px',
      }}>
        {/* Top bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <button
            onClick={() => navigate('/')}
            style={{
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 10, padding: '8px 16px', fontSize: 13,
              color: 'var(--text-tertiary)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            主页
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>{dimMeta?.icon || mod.icon}</span>
            <span style={{ fontWeight: 600, fontSize: 15, color: dimColor }}>
              {mod.name}
            </span>
          </div>

          <div style={{
            background: 'rgba(255,255,255,0.04)', borderRadius: 20,
            padding: '6px 14px', fontSize: 12, color: 'var(--text-secondary)',
            fontWeight: 600,
          }}>
            {currentQ + 1} / {questions.length}
          </div>
        </div>

        {/* Progress bar */}
        <div style={{
          height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.06)',
          overflow: 'hidden',
        }}>
          <motion.div
            style={{
              height: '100%', borderRadius: 2,
              background: `linear-gradient(90deg, ${dimColor}, ${dimColor}88)`,
            }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Question Area */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center',
        maxWidth: 680, width: '100%', margin: '0 auto', padding: '0 24px',
      }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={q.id}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ duration: 0.3 }}
          >
            {/* Sub-dimension badge */}
            {q.subDimension && dimMeta && (
              <div style={{ marginBottom: 16, textAlign: 'center' }}>
                <span style={{
                  fontSize: 11, padding: '4px 12px', borderRadius: 20,
                  background: `${dimColor}12`, color: `${dimColor}99`,
                  border: `1px solid ${dimColor}20`,
                }}>
                  {dimMeta.subDimensions.find(s => s.id === q.subDimension)?.name || q.subDimension}
                  {q.scaleRef && ` · ${q.scaleRef}`}
                </span>
              </div>
            )}

            {/* Question text */}
            <h2 style={{
              fontSize: 22, fontWeight: 700, lineHeight: 1.6,
              fontFamily: 'var(--font-serif)', marginBottom: 32,
              color: 'var(--text-primary)', textAlign: 'center',
            }}>
              {q.text}
            </h2>

            {/* Options */}
            {q.type === 'open' ? (
              <div>
                <textarea
                  style={{
                    width: '100%', minHeight: 130, resize: 'none',
                    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 14, padding: 16, fontSize: 14,
                    color: 'var(--text-primary)', outline: 'none',
                    fontFamily: 'inherit', lineHeight: 1.6,
                  }}
                  placeholder="请在此输入你的回答…"
                  value={(currentAnswer as string) || ''}
                  onChange={(e) => setAnswer(mod.id, q.id, e.target.value)}
                />
                <button
                  onClick={isLast ? handleComplete : handleNext}
                  disabled={!currentAnswer}
                  style={{
                    width: '100%', marginTop: 16, padding: '14px 0',
                    background: currentAnswer ? `linear-gradient(135deg, ${dimColor}, ${dimColor}88)` : 'rgba(255,255,255,0.04)',
                    color: currentAnswer ? '#0a0a1a' : 'var(--text-tertiary)',
                    border: 'none', borderRadius: 14, fontSize: 15,
                    fontWeight: 700, cursor: currentAnswer ? 'pointer' : 'default',
                  }}
                >
                  {isLast ? `完成 ${mod.name} 评估 ✦` : '下一题 →'}
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {q.options?.map((opt, idx) => {
                  const isSelected = String(currentAnswer) === String(opt.value);
                  return (
                    <motion.button
                      key={String(opt.value)}
                      whileTap={{ scale: 0.98 }}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      onClick={() => handleAnswer(opt.value)}
                      style={{
                        width: '100%', textAlign: 'left',
                        padding: '14px 20px', borderRadius: 14,
                        background: isSelected
                          ? `${dimColor}15`
                          : 'rgba(255,255,255,0.02)',
                        border: `1.5px solid ${isSelected ? `${dimColor}60` : 'rgba(255,255,255,0.06)'}`,
                        color: isSelected ? dimColor : 'var(--text-secondary)',
                        fontSize: 14, fontWeight: isSelected ? 600 : 400,
                        cursor: 'pointer', transition: 'all 0.2s',
                        lineHeight: 1.5,
                      }}
                    >
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 24, height: 24, borderRadius: '50%', marginRight: 12,
                        background: isSelected ? dimColor : 'rgba(255,255,255,0.06)',
                        color: isSelected ? '#0a0a1a' : 'var(--text-tertiary)',
                        fontSize: 12, fontWeight: 700, flexShrink: 0,
                        verticalAlign: 'middle',
                      }}>
                        {String.fromCharCode(65 + idx)}
                      </span>
                      {opt.label}
                    </motion.button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer navigation */}
      <div style={{
        maxWidth: 680, width: '100%', margin: '0 auto',
        padding: '16px 24px 32px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <button
          onClick={handlePrev}
          disabled={currentQ === 0}
          style={{
            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 10, padding: '8px 20px', fontSize: 13,
            color: currentQ === 0 ? 'rgba(255,255,255,0.15)' : 'var(--text-tertiary)',
            cursor: currentQ === 0 ? 'default' : 'pointer',
          }}
        >
          ← 上一题
        </button>

        {isLast && q.type !== 'open' && currentAnswer != null && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={handleComplete}
            style={{
              background: `linear-gradient(135deg, ${dimColor}, ${dimColor}88)`,
              color: '#0a0a1a', border: 'none', borderRadius: 14,
              padding: '12px 32px', fontSize: 15, fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            完成评估 ✦
          </motion.button>
        )}

        {!isLast && q.type !== 'open' && (
          <button
            onClick={handleNext}
            disabled={currentAnswer == null}
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 10, padding: '8px 20px', fontSize: 13,
              color: currentAnswer == null ? 'rgba(255,255,255,0.15)' : 'var(--text-tertiary)',
              cursor: currentAnswer == null ? 'default' : 'pointer',
            }}
          >
            跳过 →
          </button>
        )}
      </div>
    </div>
  );
}
