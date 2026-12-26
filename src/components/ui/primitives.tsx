import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Switch } from "@base-ui/react/switch";
import { Toast } from "@base-ui/react/toast";
import type { ButtonHTMLAttributes, ReactElement, ReactNode } from "react";
import { usePreferences } from "../../lib/preferences";
import { Icon, type IconName } from "../Icon";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "active";
export type MessageTone = "info" | "success" | "warning" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "subtle" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
  loading?: boolean;
}

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`ui-btn ui-btn--${variant} ui-btn--${size} ${className}`.trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className="ui-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Keycap({ children }: { children: ReactNode }) {
  return <kbd className="ui-keycap">{children}</kbd>;
}

export function Badge({
  tone = "neutral",
  dot = false,
  role,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  role?: "status";
  children: ReactNode;
}) {
  return (
    <span className="ui-badge" data-tone={tone} role={role}>
      {dot && <span className="ui-badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

const TONE_ICONS: Record<MessageTone, IconName> = {
  info: "info",
  success: "check",
  warning: "alert",
  danger: "alert",
};

export function InlineMessage({
  tone = "info",
  children,
}: {
  tone?: MessageTone;
  children: ReactNode;
}) {
  return (
    <p className="ui-inline-msg" data-tone={tone} role={tone === "danger" ? "alert" : "status"}>
      <Icon name={TONE_ICONS[tone]} size={15} />
      <span>{children}</span>
    </p>
  );
}

export function Banner({
  tone = "info",
  title,
  detail,
  action,
}: {
  tone?: MessageTone;
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div
      className="ui-banner"
      data-tone={tone}
      role={tone === "danger" ? "alert" : "status"}
    >
      <span className="ui-banner-icon" aria-hidden="true">
        <Icon name={TONE_ICONS[tone]} size={17} />
      </span>
      <div className="ui-banner-copy">
        <strong>{title}</strong>
        {detail && <p>{detail}</p>}
      </div>
      {action && <div className="ui-banner-action">{action}</div>}
    </div>
  );
}

export function SwitchControl({
  checked,
  onCheckedChange,
  disabled,
  label,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <Switch.Root
      className="ui-switch"
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
    >
      <Switch.Thumb className="ui-switch-thumb" />
    </Switch.Root>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export function SegmentedRadio<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
}: {
  value: T;
  onValueChange: (next: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
}) {
  return (
    <RadioGroup
      className="ui-segmented"
      value={value}
      onValueChange={(next) => {
        if (typeof next === "string") onValueChange(next as T);
      }}
      aria-label={ariaLabel}
    >
      {options.map((opt) => (
        <Radio.Root key={opt.value} value={opt.value} className="ui-segmented-item">
          <span>{opt.label}</span>
          <Radio.Indicator className="ui-segmented-check" aria-hidden="true">
            <Icon name="check" size={14} />
          </Radio.Indicator>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

export function AppDialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  closeLabel,
  initialFocus,
  children,
  footer,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactElement;
  title: string;
  description?: string;
  closeLabel: string;
  initialFocus?: Dialog.Popup.Props["initialFocus"];
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger render={trigger} />}
      <Dialog.Portal>
        <Dialog.Backdrop className="ui-backdrop" />
        <Dialog.Viewport className="ui-dialog-viewport">
          <Dialog.Popup className="ui-dialog" initialFocus={initialFocus}>
            <div className="ui-dialog-head">
              <div>
                <Dialog.Title className="ui-dialog-title">{title}</Dialog.Title>
                {description && <Dialog.Description className="ui-dialog-desc">{description}</Dialog.Description>}
              </div>
              <Dialog.Close
                className="ui-btn ui-btn--ghost ui-btn--icon"
                aria-label={closeLabel}
              >
                <Icon name="close" size={18} />
              </Dialog.Close>
            </div>
            <div className="ui-dialog-body">{children}</div>
            {footer && <div className="ui-dialog-foot">{footer}</div>}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  cancelLabel,
  confirmLabel,
  danger = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="ui-backdrop" />
        <AlertDialog.Viewport className="ui-dialog-viewport">
          <AlertDialog.Popup className="ui-dialog ui-dialog--compact">
            <AlertDialog.Title className="ui-dialog-title">{title}</AlertDialog.Title>
            <AlertDialog.Description className="ui-dialog-desc">{description}</AlertDialog.Description>
            <div className="ui-dialog-foot">
              <AlertDialog.Close className="ui-btn ui-btn--secondary ui-btn--md">
                {cancelLabel}
              </AlertDialog.Close>
              <AlertDialog.Close
                className={`ui-btn ui-btn--${danger ? "danger" : "primary"} ui-btn--md`}
                onClick={onConfirm}
              >
                {confirmLabel}
              </AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

const toastManager = Toast.createToastManager();

export function useAppToast() {
  return {
    notify(opts: { title: string; description?: string; tone?: MessageTone }) {
      toastManager.add({
        title: opts.title,
        description: opts.description,
        type: opts.tone ?? "info",
        timeout: 3200,
      });
    },
  };
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  const { t } = usePreferences();
  return (
    <Toast.Portal>
      <Toast.Viewport className="ui-toast-viewport" aria-label={t.toastRegionLabel}>
        {toasts.map((item) => (
          <Toast.Root key={item.id} toast={item} className="ui-toast" data-tone={item.type ?? "info"}>
            <Toast.Content className="ui-toast-content">
              <div className="ui-toast-copy">
                {item.title && <Toast.Title className="ui-toast-title">{item.title}</Toast.Title>}
                {item.description && (
                  <Toast.Description className="ui-toast-desc">{item.description}</Toast.Description>
                )}
              </div>
              <Toast.Close
                className="ui-btn ui-btn--ghost ui-btn--icon ui-toast-close"
                aria-label={t.dismissNotification}
              >
                <Icon name="close" size={14} />
              </Toast.Close>
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

export function AppToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider toastManager={toastManager}>
      {children}
      <ToastList />
    </Toast.Provider>
  );
}
