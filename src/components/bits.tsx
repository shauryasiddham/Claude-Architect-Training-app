import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { bridge } from '../lib/bridge';
import { domainById } from '../data/syllabus';

export function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} onClick={(e) => { e.preventDefault(); if (href) bridge.openExternal(href); }}>{children}</a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** Keystone mark: a round arch with the keystone highlighted. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M5 28V17a11 11 0 0 1 22 0v11" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M13 4.6h6l-1.2 6.2h-3.6z" fill="currentColor" />
      <path d="M3 28h26" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Ring({ value, size = 64, stroke = 6, color = 'var(--accent)', label, sub }: { value: number; size?: number; stroke?: number; color?: string; label?: string; sub?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.22,1,.36,1)' }} />
      </svg>
      {label != null && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', lineHeight: 1 }}>
          <div>
            <div className="num" style={{ fontSize: size * 0.27, fontWeight: 600 }}>{label}</div>
            {sub && <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>{sub}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export function DomainChip({ domain }: { domain: number }) {
  const d = domainById(domain);
  return (
    <span className="chip"><span className="dot" style={{ background: d.color }} />D{d.id} · {d.short}</span>
  );
}

export function Bar({ value, color = 'var(--accent)', height = 8 }: { value: number; color?: string; height?: number }) {
  return (
    <div className="bar" style={{ height }}>
      <i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }} />
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button className={`toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} style={{ padding: 0 }} />
  );
}
