import { TryModal } from "./TryModal";
import { useIsPhone } from "./useIsPhone";

type Props = { open: boolean; onCancel: () => void; onConfirm: () => void };

/** Confirms a reset, since it throws away everything the visitor has changed. */
export function ResetModal({ open, onCancel, onConfirm }: Props) {
  const cancel = (
    <button key="cancel" type="button" className="try-btn try-btn--text" onClick={onCancel}>
      Cancel
    </button>
  );
  const confirm = (
    <button key="confirm" type="button" className="try-btn" onClick={onConfirm}>
      Reset site
    </button>
  );
  // Side by side, the main button comes last; stacked on a phone, it comes first. They're
  // in that order in the page too, so the keyboard and screen readers follow what's shown.
  const actions = useIsPhone() ? [confirm, cancel] : [cancel, confirm];
  return (
    <TryModal open={open} onClose={onCancel} labelledBy="try-reset-title" className="try-reset">
      <h2 id="try-reset-title" className="try-heading try-heading--lg">
        Start <em>fresh</em>
      </h2>
      <p className="try-body">
        Proceeding resets WordPress to how it was when you arrived. Anything you&apos;ve changed, like posts, pages, or
        settings, will be gone.
      </p>
      <div className="try-modal__actions">{actions}</div>
    </TryModal>
  );
}
