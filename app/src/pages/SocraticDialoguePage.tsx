import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAssessmentStore } from '../store';
import {
  createInitialDialogue,
  streamInitialMessage,
  streamResponse,
  getMockResponse,
  topologyToSocraticReport,
} from '../engine/socratic';
import type { DialogueState, DialogueMessage } from '../engine/socratic';
import { saveDialogue } from '../api/insforge';

const PHASE_LABELS: Record<string, { label: string; color: string; icon: string }> = {
  observation: { label: '观察', color: '#64FFDA', icon: '👁️' },
  probing: { label: '追问', color: '#FFD54F', icon: '🔍' },
  contradiction: { label: '矛盾', color: '#FF6B6B', icon: '⚡' },
  integration: { label: '整合', color: '#BB86FC', icon: '🌀' },
  complete: { label: '完成', color: '#64FFDA', icon: '✨' },
};

export default function SocraticDialoguePage() {
  const navigate = useNavigate();
  const topology = useAssessmentStore(s => s.topology);
  // Convert topology to SocraticReport for the engine
  const report = topology ? topologyToSocraticReport(topology) : null;
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [useMock, setUseMock] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sessionId = useRef(`session-${Date.now()}`);
  const initCalled = useRef(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dialogue?.messages.length, streamingText]);

  useEffect(() => {
    if (report && !dialogue && !initCalled.current) {
      initCalled.current = true;
      const initial = createInitialDialogue(report);
      setDialogue(initial);
      setIsStreaming(true);
      setStreamingText('');

      streamInitialMessage(
        report,
        (token) => setStreamingText(prev => prev + token),
        (fullText, suggestions) => {
          setIsStreaming(false);
          setStreamingText('');
          setDialogue(prev => prev ? {
            ...prev,
            messages: [...prev.messages, {
              id: 'ai-0', role: 'ai', content: fullText,
              timestamp: Date.now(), metadata: { phase: 'observation' },
            }],
            suggestedResponses: suggestions,
          } : prev);
        },
        (err) => {
          console.warn('AI streaming failed, falling back to mock:', err);
          setIsStreaming(false);
          setStreamingText('');
          setUseMock(true);
          const mock = getMockResponse(report, 0);
          setDialogue(prev => prev ? {
            ...prev,
            messages: [...prev.messages, {
              id: 'ai-0', role: 'ai', content: mock.content,
              timestamp: Date.now(), metadata: { phase: mock.phase as 'observation' },
            }],
            suggestedResponses: mock.suggestions,
          } : prev);
          setError('AI 服务暂不可用，已切换为预设对话模式');
        },
      );
    }
  }, [report, dialogue]);

  const saveToInsforge = useCallback((state: DialogueState) => {
    saveDialogue({
      session_id: sessionId.current, scores: {},
      messages: state.messages.map(m => ({
        role: m.role, content: m.content,
        timestamp: new Date(m.timestamp).toISOString(),
      })),
      phase: state.phase, completed: state.phase === 'complete',
    });
  }, []);

  const handleSend = useCallback((text: string) => {
    if (!text.trim() || !dialogue || !report || isStreaming || dialogue.phase === 'complete') return;
    setInputText('');
    setError(null);
    const newTurn = dialogue.turnCount + 1;
    const userMsg: DialogueMessage = {
      id: `u-${newTurn}`, role: 'user', content: text, timestamp: Date.now(),
    };
    const updatedDialogue: DialogueState = {
      ...dialogue, messages: [...dialogue.messages, userMsg],
      turnCount: newTurn, suggestedResponses: [],
    };
    setDialogue(updatedDialogue);

    if (useMock) {
      setIsStreaming(true);
      const mock = getMockResponse(report, newTurn);
      const mockText = mock.content;
      let charIndex = 0;
      const interval = setInterval(() => {
        charIndex += 2 + Math.floor(Math.random() * 3);
        if (charIndex >= mockText.length) {
          clearInterval(interval);
          setIsStreaming(false);
          setStreamingText('');
          const finalDialogue: DialogueState = {
            ...updatedDialogue,
            messages: [...updatedDialogue.messages, {
              id: `ai-${newTurn}`, role: 'ai', content: mockText,
              timestamp: Date.now(), metadata: { phase: mock.phase as 'observation' },
            }],
            phase: mock.phase, suggestedResponses: mock.suggestions,
          };
          setDialogue(finalDialogue);
          saveToInsforge(finalDialogue);
        } else {
          setStreamingText(mockText.slice(0, charIndex));
        }
      }, 30);
      return;
    }

    setIsStreaming(true);
    setStreamingText('');
    streamResponse(
      report, dialogue.messages, text, newTurn,
      (token) => setStreamingText(prev => prev + token),
      (fullText, suggestions, phase) => {
        setIsStreaming(false);
        setStreamingText('');
        const finalDialogue: DialogueState = {
          ...updatedDialogue,
          messages: [...updatedDialogue.messages, {
            id: `ai-${newTurn}`, role: 'ai', content: fullText,
            timestamp: Date.now(), metadata: { phase: phase as 'observation' },
          }],
          phase, suggestedResponses: suggestions,
        };
        setDialogue(finalDialogue);
        saveToInsforge(finalDialogue);
      },
      (err) => {
        console.error('AI response error:', err);
        setIsStreaming(false);
        setStreamingText('');
        setError('AI 回复失败，正在使用预设回复...');
        setUseMock(true);
        const mock = getMockResponse(report, newTurn);
        const finalDialogue: DialogueState = {
          ...updatedDialogue,
          messages: [...updatedDialogue.messages, {
            id: `ai-${newTurn}`, role: 'ai', content: mock.content,
            timestamp: Date.now(), metadata: { phase: mock.phase as 'observation' },
          }],
          phase: mock.phase, suggestedResponses: mock.suggestions,
        };
        setDialogue(finalDialogue);
      },
    );
  }, [dialogue, report, isStreaming, useMock, saveToInsforge]);

  // ── Render helpers ──
  const renderMarkdown = (text: string) =>
    text.split('**').map((part, i) =>
      i % 2 === 1
        ? <strong key={i} style={{ color: '#64FFDA' }}>{part}</strong>
        : <span key={i}>{part}</span>
    );

  // No report state
  if (!report) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '24px',
        textAlign: 'center',
        background: 'linear-gradient(180deg, #0a0a1a 0%, #0f0c29 50%, #1a1a2e 100%)',
      }}>
        <div style={{ fontSize: 64, marginBottom: 24 }}>🏛️</div>
        <h2 style={{
          fontSize: 28, fontWeight: 700, marginBottom: 12,
          fontFamily: 'var(--font-serif)',
          background: 'linear-gradient(135deg, #BB86FC, #64FFDA)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>苏格拉底对话</h2>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 24, maxWidth: 400 }}>
          需要先完成至少 2 个维度的测评并生成画像报告，才能开始对话。
        </p>
        <button
          onClick={() => navigate('/assessment')}
          style={{
            background: 'linear-gradient(135deg, #7C4DFF, #E040FB)',
            color: '#fff', border: 'none', borderRadius: 12,
            padding: '14px 32px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
          }}
        >前往评估 →</button>
      </div>
    );
  }

  if (!dialogue) return null;

  const phaseInfo = PHASE_LABELS[dialogue.phase] || PHASE_LABELS.observation;
  const phases = ['observation', 'probing', 'contradiction', 'integration'];
  const currentPhaseIndex = phases.indexOf(dialogue.phase);

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      maxWidth: 720, margin: '0 auto',
      background: 'linear-gradient(180deg, #0a0a1a 0%, #0f0c29 100%)',
    }}>
      {/* ── Header ── */}
      <div style={{
        padding: '16px 20px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <button
          onClick={() => navigate('/')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 13, color: 'var(--text-tertiary)',
            background: 'none', border: 'none', cursor: 'pointer',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
          主页
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>{phaseInfo.icon}</span>
          <span style={{
            fontSize: 11, padding: '4px 10px', borderRadius: 20,
            background: `${phaseInfo.color}15`, color: phaseInfo.color,
          }}>
            {phaseInfo.label}阶段 · 第{dialogue.turnCount + 1}轮
          </span>
          <span style={{
            fontSize: 10, padding: '3px 8px', borderRadius: 12,
            background: useMock ? 'rgba(255,215,0,0.1)' : 'rgba(100,255,218,0.1)',
            color: useMock ? '#FFD54F' : '#64FFDA',
          }}>
            {useMock ? '预设模式' : 'AI 驱动'}
          </span>
        </div>

        <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
          {dialogue.messages.filter(m => m.role === 'user').length} 轮
        </span>
      </div>

      {/* ── Phase progress bar ── */}
      <div style={{ display: 'flex', gap: 4, padding: '12px 20px 8px' }}>
        {phases.map((phase, i) => (
          <div key={phase} style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i <= currentPhaseIndex
              ? PHASE_LABELS[phase].color
              : 'rgba(255,255,255,0.05)',
            opacity: i <= currentPhaseIndex ? 0.8 : 1,
            transition: 'background 0.4s',
          }} />
        ))}
      </div>

      {/* ── Error banner ── */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{
              margin: '0 20px 8px', padding: '10px 14px', borderRadius: 10,
              fontSize: 12, background: 'rgba(255,215,0,0.08)',
              color: '#FFD54F', display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            ⚠️ {error}
            <button
              onClick={() => setError(null)}
              style={{
                marginLeft: 'auto', background: 'none', border: 'none',
                color: '#FFD54F', cursor: 'pointer', fontSize: 11, textDecoration: 'underline',
              }}
            >关闭</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Messages ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
        {dialogue.messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: 16,
            }}
          >
            <div style={{ maxWidth: '85%' }}>
              {/* AI avatar row */}
              {msg.role === 'ai' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{
                    width: 28, height: 28, borderRadius: 8,
                    background: 'rgba(187,134,252,0.12)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 14,
                  }}>🏛️</span>
                  <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>苏格拉底</span>
                  {msg.metadata?.phase && PHASE_LABELS[msg.metadata.phase] && (
                    <span style={{
                      fontSize: 10, padding: '2px 8px', borderRadius: 8,
                      background: `${PHASE_LABELS[msg.metadata.phase].color}12`,
                      color: PHASE_LABELS[msg.metadata.phase].color,
                    }}>
                      {PHASE_LABELS[msg.metadata.phase].label}
                    </span>
                  )}
                </div>
              )}

              {/* Message bubble */}
              <div style={{
                padding: '14px 18px', borderRadius: 16,
                fontSize: 14, lineHeight: 1.7,
                whiteSpace: 'pre-wrap',
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, rgba(100,255,218,0.12), rgba(187,134,252,0.12))'
                  : 'rgba(255,255,255,0.03)',
                border: msg.role === 'user'
                  ? '1px solid rgba(100,255,218,0.15)'
                  : '1px solid rgba(255,255,255,0.06)',
                color: msg.role === 'user' ? 'var(--text-primary)' : 'var(--text-secondary)',
                borderBottomRightRadius: msg.role === 'user' ? 4 : 16,
                borderBottomLeftRadius: msg.role === 'ai' ? 4 : 16,
              }}>
                {renderMarkdown(msg.content)}
              </div>
            </div>
          </motion.div>
        ))}

        {/* Streaming text */}
        {isStreaming && streamingText && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
            <div style={{ maxWidth: '85%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{
                  width: 28, height: 28, borderRadius: 8,
                  background: 'rgba(187,134,252,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14,
                }}>🏛️</span>
                <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>苏格拉底</span>
                <span style={{ fontSize: 10, color: '#64FFDA' }}>正在思考…</span>
              </div>
              <div style={{
                padding: '14px 18px', borderRadius: 16, borderBottomLeftRadius: 4,
                fontSize: 14, lineHeight: 1.7, whiteSpace: 'pre-wrap',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.06)',
                color: 'var(--text-secondary)',
              }}>
                {renderMarkdown(streamingText)}
                <span style={{
                  display: 'inline-block', width: 2, height: 16,
                  marginLeft: 2, background: '#64FFDA',
                  animation: 'blink 1s step-end infinite',
                }} />
              </div>
            </div>
          </motion.div>
        )}

        {/* Typing dots */}
        <AnimatePresence>
          {isStreaming && !streamingText && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0' }}
            >
              <span style={{
                width: 28, height: 28, borderRadius: 8,
                background: 'rgba(187,134,252,0.12)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14,
              }}>🏛️</span>
              <div style={{ display: 'flex', gap: 4 }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: '#64FFDA',
                    animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                  }} />
                ))}
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>AI 正在构思…</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* ── Suggested responses ── */}
      {dialogue.suggestedResponses.length > 0 && !isStreaming && (
        <div style={{ padding: '8px 20px 4px' }}>
          <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 8 }}>建议回复:</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {dialogue.suggestedResponses.map((suggestion, i) => (
              <motion.button
                key={i}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                onClick={() => handleSend(suggestion)}
                style={{
                  fontSize: 12, padding: '8px 16px', borderRadius: 20,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: 'var(--text-secondary)', cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.background = 'rgba(124,77,255,0.08)';
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(124,77,255,0.2)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)';
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)';
                }}
              >
                {suggestion}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* ── Input area ── */}
      {dialogue.phase !== 'complete' ? (
        <div style={{
          padding: '16px 20px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          background: 'rgba(0,0,0,0.2)',
        }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              type="text"
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend(inputText)}
              placeholder="说说你的想法…"
              disabled={isStreaming}
              style={{
                flex: 1, padding: '12px 18px', borderRadius: 14,
                fontSize: 14, background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: 'var(--text-primary)', outline: 'none',
              }}
            />
            <button
              onClick={() => handleSend(inputText)}
              disabled={!inputText.trim() || isStreaming}
              style={{
                padding: '12px 24px', borderRadius: 14,
                fontSize: 14, fontWeight: 600,
                background: 'linear-gradient(135deg, #7C4DFF, #E040FB)',
                color: '#fff', border: 'none', cursor: 'pointer',
                opacity: !inputText.trim() || isStreaming ? 0.4 : 1,
                transition: 'opacity 0.2s',
              }}
            >发送</button>
          </div>
          <p style={{
            fontSize: 11, marginTop: 8, textAlign: 'center',
            color: 'var(--text-tertiary)',
          }}>
            {useMock ? '📝 预设对话模式 · 点击建议回复或自由输入' : '🤖 AI 驱动 · 每次回复实时生成'}
          </p>
        </div>
      ) : (
        <div style={{
          padding: '24px 20px', textAlign: 'center',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          background: 'rgba(0,0,0,0.2)',
        }}>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>
            对话已完成。感谢你的深度参与 ✨
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button
              onClick={() => navigate('/report')}
              style={{
                padding: '10px 24px', borderRadius: 12, fontSize: 13,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: 'var(--text-secondary)', cursor: 'pointer',
              }}
            >返回画像</button>
            <button
              onClick={() => {
                initCalled.current = false;
                setDialogue(null);
                setUseMock(false);
                setError(null);
                sessionId.current = `session-${Date.now()}`;
              }}
              style={{
                padding: '10px 24px', borderRadius: 12, fontSize: 13,
                background: 'linear-gradient(135deg, #7C4DFF, #E040FB)',
                color: '#fff', border: 'none', cursor: 'pointer',
              }}
            >重新开始对话</button>
          </div>
        </div>
      )}
    </div>
  );
}
