import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { useT } from '../i18n';

export function Modal({
  title,
  onClose,
  children,
  width = 560,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  const t = useT();
  return (
    <div
      className="modal-overlay"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" style={{ maxWidth: width }}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="tbtn" title={t('close')} onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} className={'switch' + (on ? ' on' : '')} onClick={() => onChange(!on)}>
      <span className="knob" />
    </button>
  );
}