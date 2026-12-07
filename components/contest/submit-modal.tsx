export function SubmitModal({
  open,
  missing,
  pending,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  missing: string[];
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box">
        <h3 className="text-lg font-semibold">Submit</h3>
        {missing.length > 0 ? (
          <p className="py-3 text-sm">Fill in {missing.join(" and ")} before submitting.</p>
        ) : (
          <p className="py-3 text-sm">This uses one of the 5 submits for this problem.</p>
        )}
        <div className="modal-action">
          <button className="btn" type="button" onClick={onCancel} disabled={pending}>
            Cancel
          </button>
          {missing.length === 0 ? (
            <button className="btn btn-primary" type="button" onClick={onConfirm} disabled={pending}>
              {pending ? "Submitting…" : "Submit"}
            </button>
          ) : null}
        </div>
      </div>
      <button className="modal-backdrop" type="button" aria-label="Close" onClick={onCancel} disabled={pending} />
    </div>
  );
}
