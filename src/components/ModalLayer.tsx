import { useLayoutEffect, useRef, type ReactNode } from 'react';

interface ModalLayerProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
}

// Keep the rest of the page inert, including while the dictionary chunk loads.
export function ModalLayer({ label, onClose, children }: ModalLayerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={ref} role="dialog" aria-modal="true" aria-label={label}
      className="fixed inset-0 m-0 h-full w-full max-h-none max-w-none border-0 bg-transparent p-0 text-inherit backdrop:bg-transparent"
      onCancel={event => { event.preventDefault(); onClose(); }}>
      {children}
    </dialog>
  );
}
