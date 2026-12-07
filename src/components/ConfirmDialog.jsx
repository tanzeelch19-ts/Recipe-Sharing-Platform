import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, X } from "lucide-react";

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const confirmBtn = useRef(null);

  // confirm("Delete ...") -> Promise<boolean>. Delete/remove wale messages red popup dikhate hain.
  const confirm = useCallback((message, opts = {}) => {
    return new Promise((resolve) => {
      const danger = opts.tone ? opts.tone === "danger" : /delete|remove/i.test(message);
      setState({
        message,
        danger,
        title: opts.title ?? (danger ? "Are you sure?" : "Please confirm"),
        confirmText: opts.confirmText ?? (danger ? "Delete" : "Confirm"),
        cancelText: opts.cancelText ?? "Cancel",
        resolve,
      });
    });
  }, []);

  function close(result) {
    if (state) state.resolve(result);
    setState(null);
  }

  useEffect(() => {
    if (!state) return undefined;
    confirmBtn.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") close(false);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="fixed inset-0 z-[60] grid place-items-center p-4">
          <div aria-hidden="true" onMouseDown={() => close(false)} className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm" />
          <div className="animate-page relative w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-start gap-4">
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
                  state.danger
                    ? "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300"
                    : "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300"
                }`}
              >
                <AlertTriangle className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <h2 id="confirm-title" className="text-lg font-bold">{state.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-stone-500 dark:text-stone-400">{state.message}</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => close(false)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-stone-300 px-5 text-sm font-semibold transition hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                <X className="h-4 w-4" />
                {state.cancelText}
              </button>
              <button
                ref={confirmBtn}
                type="button"
                onClick={() => close(true)}
                className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-sm transition ${
                  state.danger ? "bg-rose-600 hover:bg-rose-700" : "bg-teal-700 hover:bg-teal-800"
                }`}
              >
                <Check className="h-4 w-4" />
                {state.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used inside ConfirmProvider");
  return ctx;
}
