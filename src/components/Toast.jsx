import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { FiCheck, FiX } from "react-icons/fi";

const ToastContext = createContext(() => {});

export const useToast = () => useContext(ToastContext);

/** Small, polite notifications for actions the person just took. */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef();

  const show = useCallback((message, { action } = {}) => {
    clearTimeout(timer.current);
    setToast({ message, action, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <div className="toast" key={toast.id}>
            <FiCheck aria-hidden="true" className="toast__icon" />
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="toast__action"
                onClick={() => {
                  toast.action.onClick();
                  setToast(null);
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              className="icon-button icon-button--small toast__close"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
            >
              <FiX aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
