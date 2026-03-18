import { useEffect, useRef, useCallback } from 'react';

/**
 * 全局鼠标光晕跟随效果
 * 灵感来自 elite-ui-architect 的 Spring Physics + Bento Card Mouse Glow
 *
 * 特效清单：
 * 1. 外圈光晕 — 大径、慢跟随、aurora 色渐变
 * 2. 内圈准星 — 小径、快跟随、响应灵敏
 * 3. 卡片悬停磁性光斑 — 卡片边界内跟随鼠标
 * 4. 点击涟漪 — 轻量水波纹
 */
export function useCursorGlow() {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const mouse = useRef({ x: 0, y: 0 });
  const outerPos = useRef({ x: 0, y: 0 });
  const innerPos = useRef({ x: 0, y: 0 });
  const raf = useRef<number>(0);

  const animate = useCallback(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    // Smooth spring-like interpolation
    const outerLerp = 0.08; // slow follow
    const innerLerp = 0.22; // fast follow

    outerPos.current.x += (mouse.current.x - outerPos.current.x) * outerLerp;
    outerPos.current.y += (mouse.current.y - outerPos.current.y) * outerLerp;
    innerPos.current.x += (mouse.current.x - innerPos.current.x) * innerLerp;
    innerPos.current.y += (mouse.current.y - innerPos.current.y) * innerLerp;

    outer.style.transform = `translate3d(${outerPos.current.x - 160}px, ${outerPos.current.y - 160}px, 0)`;
    inner.style.transform = `translate3d(${innerPos.current.x - 6}px, ${innerPos.current.y - 6}px, 0)`;

    raf.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    // Don't add cursor effects on touch devices
    if (window.matchMedia('(pointer: coarse)').matches) return;

    // Create elements
    const outer = document.createElement('div');
    outer.className = 'cursor-glow-outer';
    document.body.appendChild(outer);
    outerRef.current = outer;

    const inner = document.createElement('div');
    inner.className = 'cursor-glow-inner';
    document.body.appendChild(inner);
    innerRef.current = inner;

    // Mouse handlers
    const onMove = (e: MouseEvent) => {
      mouse.current.x = e.clientX;
      mouse.current.y = e.clientY;

      // Reveal after first move
      outer.style.opacity = '1';
      inner.style.opacity = '1';
    };

    const onLeave = () => {
      outer.style.opacity = '0';
      inner.style.opacity = '0';
    };

    const onClick = (e: MouseEvent) => {
      // Create ripple
      const ripple = document.createElement('div');
      ripple.className = 'cursor-ripple';
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      document.body.appendChild(ripple);
      setTimeout(() => ripple.remove(), 700);
    };

    // Card glow — set CSS custom props on glass-card and dimension-card elements
    const onCardMove = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('.glass-card, .dimension-card, [data-glow]');
      if (target instanceof HTMLElement) {
        const r = target.getBoundingClientRect();
        target.style.setProperty('--glow-x', `${e.clientX - r.left}px`);
        target.style.setProperty('--glow-y', `${e.clientY - r.top}px`);
        target.style.setProperty('--glow-opacity', '1');
      }
    };

    const onCardLeave = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('.glass-card, .dimension-card, [data-glow]');
      if (target instanceof HTMLElement) {
        target.style.setProperty('--glow-opacity', '0');
      }
    };

    document.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('click', onClick);
    document.addEventListener('mousemove', onCardMove, { passive: true });
    document.addEventListener('mouseout', onCardLeave);

    // Start loop
    outerPos.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    innerPos.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    raf.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf.current);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('click', onClick);
      document.removeEventListener('mousemove', onCardMove);
      document.removeEventListener('mouseout', onCardLeave);
      outer.remove();
      inner.remove();
    };
  }, [animate]);
}

/**
 * CursorGlow 组件 — 在 App 顶层挂载一次即可
 */
export default function CursorGlow() {
  useCursorGlow();
  return null;
}
