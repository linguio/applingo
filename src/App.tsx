import { useCallback, useEffect, useRef, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { BrandLogo, Icon } from "./components/Icon";
import { PermissionGuideDialog } from "./components/PermissionGuideDialog";
import { SettingsDialog } from "./components/SettingsDialog";
import { WindowScene } from "./components/WindowScene";
import { Badge, Banner, Button, Keycap, type MessageTone, type Tone } from "./components/ui/primitives";
import { PERMISSION_KEYS, type PermissionKey, type Phase } from "./lib/i18n";
import { usePreferences } from "./lib/preferences";

type AppInfo = { name: string; version: string; os: string; arch: string };
type Runtime = {
  phase: Phase;
  shortcut: boolean;
  overlay: boolean;
  ocrChecked: boolean;
  language: string | null;
  fallback: boolean;
  permissions: Record<PermissionKey, boolean>;
};

const PLATFORMS: Record<string, string> = { windows: "Windows", macos: "macOS" };

function openSettings(kind: PermissionKey | "language") {
  return invoke<void>("open_settings", { kind });
}

export default function App() {
  const { t } = usePreferences();
  const [info, setInfo] = useState<AppInfo>();
  const [lastRuntime, setRuntime] = useState<Runtime>();
  const [infoError, setInfoError] = useState(false);
  const [runtimeError, setRuntimeError] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [previewMode, setPreviewMode] = useState(() => !isTauri());
  const runtime = runtimeError ? undefined : lastRuntime;
  const revision = useRef(0);

  const refresh = useCallback(() => {
    const request = ++revision.current;
    invoke<Runtime>("runtime_status")
      .then((value) => {
        if (request === revision.current) {
          setRuntime(value);
          setRuntimeError(false);
        }
      })
      .catch(() => {
        if (request === revision.current) setRuntimeError(true);
      });
  }, []);

  useEffect(() => {
    if (!isTauri()) {
      setPreviewMode(true);
      return;
    }
    setPreviewMode(false);
    invoke<AppInfo>("get_app_info")
      .then((value) => {
        setInfo(value);
        setInfoError(false);
      })
      .catch(() => setInfoError(true));

    refresh();
    const subscription = listen("runtime-changed", refresh);
    void subscription.catch(() => {});
    window.addEventListener("focus", refresh);
    return () => {
      ++revision.current;
      window.removeEventListener("focus", refresh);
      void subscription.then((stop) => stop()).catch(() => {});
    };
  }, [refresh]);

  const mac = info ? info.os === "macos" : /Mac/i.test(navigator.platform);
  const triggerKey = mac ? "Option" : "Alt";
  const missing = mac && runtime ? PERMISSION_KEYS.filter((k) => !runtime.permissions[k]) : [];
  const blocked = missing.some((k) => k !== "screen");
  const unavailable = Boolean(runtime && (!runtime.overlay || (!mac && !runtime.permissions.screen)));
  const ocrMissing = Boolean(!mac && runtime?.ocrChecked && !runtime.language);
  const ocrFallback = Boolean(!mac && runtime?.language && runtime.fallback);

  const openSystemSettings = (kind: PermissionKey | "language") => {
    setActionError(false);
    openSettings(kind).catch(() => setActionError(true));
  };

  const liveBadge: { text: string; tone: Tone } = previewMode
    ? { text: t.platformPreview, tone: "neutral" }
    : runtimeError
      ? { text: t.statusUnavailable, tone: "danger" }
      : !runtime
        ? { text: t.statusLoading, tone: "neutral" }
        : unavailable || ocrMissing
          ? { text: t.statusUnavailable, tone: "danger" }
          : missing.length
            ? { text: t.statusNeedsAccess, tone: "warning" }
            : !runtime.shortcut
              ? { text: t.statusShortcutStopped, tone: "danger" }
              : runtime.phase === "Idle"
                ? { text: t.statusListening, tone: "success" }
                : { text: t.phaseLabels[runtime.phase], tone: "active" };

  const serviceTone: MessageTone = previewMode
    ? "info"
    : runtimeError
      ? "danger"
      : !runtime
        ? "info"
        : unavailable || (!runtime.shortcut && !blocked) || ocrMissing
          ? "danger"
          : missing.length || ocrFallback
            ? "warning"
            : "success";

  const serviceTitle = previewMode
    ? t.statusBrowserPreview
    : runtimeError
      ? t.serviceErrorTitle
      : !runtime
        ? t.serviceCheckingTitle
        : unavailable
          ? t.serviceUnavailableTitle
          : blocked
            ? t.servicePermissionsBlockedTitle
            : missing.length
              ? t.serviceScreenMissingTitle
              : !runtime.shortcut
                ? t.serviceShortcutOffTitle
                : ocrMissing
                  ? t.serviceOcrMissingTitle
                  : t.serviceReadyTitle;

  const serviceDetail = previewMode
    ? undefined
    : runtimeError
      ? t.serviceErrorDetail
      : !runtime
        ? t.serviceCheckingDetail
        : mac
          ? missing.length
            ? t.macRestartHint
            : t.macAllGranted
          : runtime.language
            ? runtime.fallback
              ? t.winOcrFallback(runtime.language)
              : t.winOcrEnglish(runtime.language)
            : runtime.ocrChecked
              ? t.winOcrMissing
              : t.winOcrChecking;

  const metaLine = previewMode
    ? t.platformPreview
    : info
      ? `v${info.version} · ${PLATFORMS[info.os] ?? info.os} ${info.arch}`
      : infoError
        ? t.desktopInfoUnavailable
        : t.statusLoading;

  const topErrors = [
    infoError ? t.statusInfoError : null,
    runtimeError ? t.statusRuntimeError : null,
    actionError ? t.statusOpenSettingsError : null,
  ].filter(Boolean) as string[];

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand-block">
          <BrandLogo size={38} />
          <div className="brand-text">
            <div className="brand-title-row">
              <h1>{info?.name ?? "AppLingo"}</h1>
              <span className="brand-meta">{metaLine}</span>
            </div>
            <p className="brand-tagline">{t.tagline}</p>
          </div>
        </div>
        <div className="header-actions">
          <Badge tone={liveBadge.tone} dot role="status">
            {liveBadge.text}
          </Badge>
          <SettingsDialog mac={mac} />
        </div>
      </header>

      {topErrors.map((msg) => (
        <Banner key={msg} tone="danger" title={msg} />
      ))}

      <div className="workspace-grid">
        <section className="primary-column" aria-labelledby="workspace-heading">
          <div className="hero-heading">
            <h2 id="workspace-heading">{t.heroTitle}</h2>
            <p>{t.heroSubtitle}</p>
          </div>

          <WindowScene />

          <div className="shortcut-bar" aria-label={t.shortcutsSection}>
            <div className="shortcut-item">
              <div className="keycap-seq">
                <Keycap>{triggerKey}</Keycap>
                <span className="keycap-mul">× 2</span>
              </div>
              <span className="shortcut-desc">{t.triggerHint}</span>
            </div>
            <div className="shortcut-divider" aria-hidden="true" />
            <div className="shortcut-item">
              <div className="keycap-seq">
                <Keycap>Esc</Keycap>
              </div>
              <span className="shortcut-desc">{t.dismissHint}</span>
            </div>
          </div>
        </section>

        <aside className="aux-column">
          <section className="panel-card" aria-labelledby="service-heading">
            <div className="panel-head">
              <h3 id="service-heading">{t.serviceGroupTitle}</h3>
            </div>

            <Banner
              tone={serviceTone}
              title={serviceTitle}
              detail={serviceDetail}
              action={
                !mac && !previewMode ? (
                  <Button variant="subtle" size="sm" onClick={() => openSystemSettings("language")}>
                    <span>{t.winLanguageSettings}</span>
                    <Icon name="open" size={13} />
                  </Button>
                ) : undefined
              }
            />

            {mac && !previewMode && (lastRuntime || runtimeError) && (
              <PermissionGuideDialog
                hideWhenReady
                permissions={lastRuntime?.permissions}
                shortcut={lastRuntime?.shortcut ?? false}
                overlay={lastRuntime?.overlay ?? false}
                runtimeError={runtimeError}
                onRefresh={refresh}
                onRequest={openSettings}
                onReveal={() => invoke<void>("reveal_app")}
                onRestart={() => invoke<void>("relaunch_app")}
              />
            )}

            {mac && !previewMode && (
              <div className="permission-list" role="list">
                {PERMISSION_KEYS.map((perm) => {
                  const granted = runtime?.permissions[perm];
                  const permName = t.permissions[perm];
                  const openLabel = t.openPermissionSettings(permName);
                  return (
                    <div key={perm} className="permission-row" role="listitem">
                      <div className="permission-info">
                        <span className="permission-name">{permName}</span>
                        <Badge tone={!runtime ? "neutral" : granted ? "success" : "warning"}>
                          {!runtime ? "—" : granted ? t.permissionGranted : t.permissionRequired}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={openLabel}
                        title={openLabel}
                        onClick={() => openSystemSettings(perm)}
                      >
                        <Icon name="open" size={14} />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="panel-card panel-card--muted" aria-labelledby="roadmap-heading">
            <div className="panel-head">
              <h3 id="roadmap-heading">{t.roadmapGroupTitle}</h3>
              <span className="panel-tag">{t.roadmapTag}</span>
            </div>
            <ul className="roadmap-list">
              <li>
                <span className="roadmap-icon" aria-hidden="true">
                  <Icon name="sparkle" size={15} />
                </span>
                <div>
                  <strong>{t.roadmapAcpTitle}</strong>
                  <p>{t.roadmapAcpDetail}</p>
                </div>
              </li>
              <li>
                <span className="roadmap-icon" aria-hidden="true">
                  <Icon name="book" size={15} />
                </span>
                <div>
                  <strong>{t.roadmapStudyTitle}</strong>
                  <p>{t.roadmapStudyDetail}</p>
                </div>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <footer className="app-footer">
        <p>{mac ? t.footerTrayMac : t.footerTrayWindows}</p>
        {info && (
          <span className="footer-status" role="status">
            <span className="footer-status-dot" aria-hidden="true" />
            {mac ? t.footerMenuBarBadge : t.footerTrayBadge}
          </span>
        )}
      </footer>
    </main>
  );
}
