import React, { useEffect, useRef } from 'react';
import $ from 'jquery';

interface ModalProps {
  id: string;
  show: boolean;
  onHide: () => void;
  onShown?: () => void;
  size?: 'lg';
  children: React.ReactNode;
}

export default function Modal({ id, show, onHide, onShown, size, children }: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    const el = modalRef.current;
    if (!el) return;

    const $el = $(el);

    if (!initialized.current) {
      initialized.current = true;
      $el.on('hidden.bs.modal', () => {
        onHide();
      });
      if (onShown) {
        $el.on('shown.bs.modal', () => {
          onShown();
        });
      }
    }

    if (show) {
      ($el as JQuery).modal('show');
    } else {
      ($el as JQuery).modal('hide');
    }
  }, [show, onHide, onShown]);

  useEffect(() => {
    return () => {
      const el = modalRef.current;
      if (el) {
        $(el).modal('hide');
        $('.modal-backdrop').remove();
        $('body').removeClass('modal-open').css('padding-right', '');
      }
    };
  }, []);

  const dialogClass = size ? `modal-dialog modal-${size}` : 'modal-dialog';

  return (
    <div className="modal fade" tabIndex={-1} role="dialog" id={id} ref={modalRef}>
      <div className={dialogClass} role="document">
        <div className="modal-content">
          {children}
        </div>
      </div>
    </div>
  );
}
