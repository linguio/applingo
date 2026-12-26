import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PERMISSION_KEYS, type PermissionKey } from "../lib/i18n";
import { usePreferences } from "../lib/preferences";
import { Icon } from "./Icon";
import { AppDialog, Button, InlineMessage } from "./ui/primitives";

interface PermissionGuideProps {
  permissions?: Record<PermissionKey, boolean>;
  hideWhenReady?: boolean;
  shortcut: boolean;
  overlay: boolean;
  runtimeError?: boolean;
  onRefresh?: () => void;
  onRequest: (key: PermissionKey) => Promise<void>;
  onReveal?: () => Promise<void>;
  onRestart: () => Promise<void>;
}

type Action = "request" | "restart" | "reveal";

export function PermissionGuideDialog({
  permissions,
  hideWhenReady,
  shortcut,
  overlay,
  runtimeError,
  onRefresh,
  onRequest,
  onReveal,
  onRestart,
}: PermissionGuideProps) {
  const { t } = usePreferences();
  const guide = t.permissionGuide;
  const missing = PERMISSION_KEYS.filter((key) => permissions?.[key] === false);
  const complete = !!permissions && missing.length === 0;
  const progress = `(${PERMISSION_KEYS.length - missing.length}/${PERMISSION_KEYS.length})`;
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<PermissionKey>("accessibility");
  const [pending, setPending] = useState<Action>();
  const [error, setError] = useState<Action>();
  const selected = useRef<HTMLButtonElement>(null);
  const previous = useRef(permissions);
  const firstMissing = missing.at(0);

  useEffect(() => {
    if (!open || !onRefresh) return;
    onRefresh();
    const timer = window.setInterval(onRefresh, 1500);
    return () => window.clearInterval(timer);
  }, [open, onRefresh]);

  useLayoutEffect(() => {
    // 仅在当前步骤刚获授权时推进，允许用户回看已完成的步骤。
    if (open && !previous.current?.[step] && permissions?.[step]) {
      if (firstMissing) setStep(firstMissing);
      setError(undefined);
    }
    previous.current = permissions;
  }, [open, step, permissions, firstMissing]);

  async function run(action: Action) {
    if (pending) return;
    setPending(action);
    setError(undefined);
    try {
      if (action === "request") await onRequest(step);
      else if (action === "reveal") await onReveal?.();
      else await onRestart();
    } catch {
      setError(action);
    } finally {
      setPending(undefined);
    }
  }

  const ready = complete && shortcut && overlay && !runtimeError;
  const showRestart = step === "screen" || complete;

  return (
    <AppDialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setStep(firstMissing ?? (complete ? "screen" : "accessibility"));
          setError(undefined);
        }
        setOpen(next);
      }}
      initialFocus={selected}
      title={guide.title}
      closeLabel={guide.close}
      trigger={hideWhenReady && ready ? undefined : (
        <Button variant={complete ? "subtle" : "primary"} size="sm">
          <Icon name="shield" size={15} />
          {complete ? guide.review : guide.title} {!runtimeError && progress}
        </Button>
      )}
      footer={
        <div className="permission-actions">
          {showRestart && (
            <Button
              onClick={() => run("restart")}
              loading={pending === "restart"}
              disabled={!!pending}
            >
              {guide.restart}
            </Button>
          )}
          {!permissions?.[step] ? (
            <Button
              variant="primary"
              onClick={() => run("request")}
              loading={pending === "request"}
              disabled={!!pending}
            >
              {guide.request}
              <Icon name="open" size={15} />
            </Button>
          ) : firstMissing ? (
            <Button variant="primary" onClick={() => setStep(firstMissing)}>
              {guide.resume}
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setOpen(false)}>
              {t.settingsDone}
            </Button>
          )}
        </div>
      }
    >
      <div className="permission-steps" role="group" aria-label={guide.title}>
        {PERMISSION_KEYS.map((key, index) => {
          const granted = !runtimeError && permissions?.[key];
          const status = runtimeError
            ? t.statusUnavailable
            : granted ? t.permissionGranted : t.permissionRequired;
          return (
            <button
              key={key}
              type="button"
              ref={step === key ? selected : undefined}
              aria-current={step === key ? "step" : undefined}
              aria-label={`${index + 1}. ${t.permissions[key]} · ${status}`}
              data-granted={granted}
              onClick={() => {
                setStep(key);
                setError(undefined);
              }}
            >
              <span aria-hidden="true">{granted ? <Icon name="check" size={15} /> : index + 1}</span>
              {t.permissions[key]}
            </button>
          );
        })}
      </div>

      <div className="permission-detail" aria-live="polite">
        <p>{guide.purpose[step]}</p>
        {runtimeError ? (
          <InlineMessage tone="danger">{t.statusRuntimeError}</InlineMessage>
        ) : complete ? (
          <InlineMessage tone={ready ? "success" : "warning"}>
            {ready ? guide.ready : !overlay ? t.serviceUnavailableTitle : t.serviceShortcutOffTitle}
          </InlineMessage>
        ) : permissions?.[step] ? (
          <InlineMessage tone="success">{t.permissionGranted}</InlineMessage>
        ) : (
          <ol>
            {guide.instructions.map((line) => <li key={line}>{line}</li>)}
          </ol>
        )}
        {firstMissing && onReveal && !runtimeError && (
          <div>
            <Button
              variant="ghost"
              size="sm"
              aria-label={guide.reveal}
              onClick={() => run("reveal")}
              loading={pending === "reveal"}
              disabled={!!pending}
            >
              <Icon name="open" size={14} />
              {guide.reveal}
            </Button>
          </div>
        )}
        {showRestart && !ready && <p className="settings-hint">{t.macRestartHint}</p>}
        {error && (
          <InlineMessage tone="danger">
            {error === "restart" ? guide.restartError
              : error === "reveal" ? guide.revealError : t.statusOpenSettingsError}
          </InlineMessage>
        )}
      </div>
    </AppDialog>
  );
}
