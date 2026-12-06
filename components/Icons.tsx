const base = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
export const DownloadIcon = () => <svg {...base}><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" /></svg>;
export const SaveIcon = () => <svg {...base}><path d="M7 4h10v16l-5-3.5L7 20z" /></svg>;
export const LockIcon = () => <svg {...base}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
export const CheckIcon = () => <svg {...base} strokeWidth={2.4}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
export const ChevronLeft = () => <svg {...base}><path d="m15 5-7 7 7 7" /></svg>;
export const ChevronRight = () => <svg {...base}><path d="m9 5 7 7-7 7" /></svg>;
export const CloseIcon = () => <svg {...base}><path d="M6 6l12 12M18 6 6 18" /></svg>;
