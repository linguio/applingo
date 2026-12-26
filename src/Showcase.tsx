import { useState } from "react";
import { BrandLogo, Icon } from "./components/Icon";
import { PermissionGuideDialog } from "./components/PermissionGuideDialog";
import { WindowScene } from "./components/WindowScene";
import {
  Badge,
  Banner,
  Button,
  ConfirmDialog,
  InlineMessage,
  Keycap,
  SegmentedRadio,
  SwitchControl,
  useAppToast,
} from "./components/ui/primitives";
import type { AppearanceMode, Locale } from "./lib/i18n";
import { usePreferences } from "./lib/preferences";

const INITIAL_PERMISSIONS = { accessibility: false, input: false, screen: false };

const SWATCHES = [
  { name: "page", css: "var(--color-page)" },
  { name: "surface", css: "var(--color-surface)" },
  { name: "container", css: "var(--color-container)" },
  { name: "primary", css: "var(--color-primary)" },
  { name: "primaryContainer", css: "var(--color-primary-container)" },
  { name: "success", css: "var(--color-success)" },
  { name: "warning", css: "var(--color-warning)" },
  { name: "danger", css: "var(--color-danger)" },
  { name: "ai-1", css: "var(--color-ai-1)" },
  { name: "ai-2", css: "var(--color-ai-2)" },
  { name: "ai-3", css: "var(--color-ai-3)" },
  { name: "ai-4", css: "var(--color-ai-4)" },
];

export default function Showcase() {
  const { appearance, setAppearance, locale, setLocale, t } = usePreferences();
  const { notify } = useAppToast();
  const [switchOn, setSwitchOn] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [permissions, setPermissions] = useState(INITIAL_PERMISSIONS);
  const s = t.showcase;

  return (
    <main className="showcase-shell">
      <header className="app-header">
        <div className="brand-block">
          <BrandLogo size={38} />
          <div className="brand-text">
            <div className="brand-title-row">
              <h1>{s.title}</h1>
              <span className="brand-meta">{s.meta}</span>
            </div>
            <p className="brand-tagline">{s.tagline}</p>
          </div>
        </div>
        <div className="header-actions">
          <SegmentedRadio<AppearanceMode>
            value={appearance}
            onValueChange={setAppearance}
            ariaLabel={t.appearanceLabel}
            options={[
              { value: "system", label: t.appearanceModes.system },
              { value: "light", label: t.appearanceModes.light },
              { value: "dark", label: t.appearanceModes.dark },
            ]}
          />
          <SegmentedRadio<Locale>
            value={locale}
            onValueChange={setLocale}
            ariaLabel={t.languageLabel}
            options={[
              { value: "en", label: t.languageNames.en },
              { value: "zh-CN", label: t.languageNames["zh-CN"] },
            ]}
          />
        </div>
      </header>

      <section className="showcase-card">
        <h2>{s.colorsTitle}</h2>
        <div className="swatch-grid">
          {SWATCHES.map((swatch) => (
            <div className="swatch" key={swatch.name}>
              <div className="swatch-chip" style={{ background: swatch.css }} />
              <span>{swatch.name}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="showcase-grid">
        <section className="showcase-card">
          <h2>{s.typographyTitle}</h2>
          <div className="showcase-stack">
            <p>
              <strong>{s.typographyMonoLabel}</strong> 0123456789 · Alt × 2 · v0.5.0
            </p>
            <p>
              <strong>{s.typographyLigatureLabel}</strong> {"-> => !== === <= >= ::"}
            </p>
            <p>
              <strong>{s.typographyCjkLabel}</strong> {s.typographyCjkSample}
            </p>
            <p style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>
              {s.typographyWrapSample}
            </p>
          </div>
        </section>

        <section className="showcase-card">
          <h2>{s.controlsTitle}</h2>
          <div className="showcase-row">
            <Button variant="primary">{s.btnPrimary}</Button>
            <Button variant="secondary">{s.btnSecondary}</Button>
            <Button variant="subtle">{s.btnSubtle}</Button>
            <Button variant="ghost">{s.btnGhost}</Button>
            <Button variant="danger">{s.btnDanger}</Button>
          </div>
          <div className="showcase-row">
            <Button variant="primary" loading>
              {s.btnLoading}
            </Button>
            <Button variant="secondary" disabled>
              {s.btnDisabled}
            </Button>
            <Button variant="subtle" size="sm">
              {s.btnSmall}
            </Button>
            <Button variant="subtle" size="icon" aria-label={s.settingsIconLabel}>
              <Icon name="settings" size={16} />
            </Button>
          </div>
          <div className="showcase-row">
            <Keycap>Alt</Keycap>
            <Keycap>Option</Keycap>
            <Keycap>Esc</Keycap>
            <SwitchControl
              checked={switchOn}
              onCheckedChange={setSwitchOn}
              label={s.sampleSwitchLabel}
            />
            <SwitchControl
              checked={false}
              onCheckedChange={() => {}}
              disabled
              label={s.disabledSwitchLabel}
            />
          </div>
        </section>

        <section className="showcase-card">
          <h2>{s.badgesTitle}</h2>
          <div className="showcase-row">
            <Badge tone="neutral" dot>
              {s.badgeNeutral}
            </Badge>
            <Badge tone="info" dot>
              {s.badgeInfo}
            </Badge>
            <Badge tone="active" dot>
              {s.badgeActive}
            </Badge>
            <Badge tone="success" dot>
              {s.badgeSuccess}
            </Badge>
            <Badge tone="warning" dot>
              {s.badgeWarning}
            </Badge>
            <Badge tone="danger" dot>
              {s.badgeDanger}
            </Badge>
          </div>
          <div className="showcase-stack">
            <InlineMessage tone="info">{s.inlineInfo}</InlineMessage>
            <InlineMessage tone="success">{s.inlineSuccess}</InlineMessage>
            <InlineMessage tone="warning">{s.inlineWarning}</InlineMessage>
            <InlineMessage tone="danger">{s.inlineDanger}</InlineMessage>
          </div>
        </section>

        <section className="showcase-card">
          <h2>{s.feedbackTitle}</h2>
          <div className="showcase-stack">
            <Banner
              tone="warning"
              title={s.bannerWarnTitle}
              detail={s.bannerWarnDetail}
              action={
                <Button variant="subtle" size="sm">
                  {s.bannerWarnAction} <Icon name="open" size={13} />
                </Button>
              }
            />
            <Banner tone="danger" title={s.bannerDangerTitle} detail={s.bannerDangerDetail} />
            <div className="showcase-row">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  notify({
                    tone: "success",
                    title: s.toastSavedTitle,
                    description: s.toastSavedDesc,
                  })
                }
              >
                {s.triggerToast}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(true)}>
                {s.openConfirm}
              </Button>
            </div>
            <div className="showcase-empty">{s.emptyState}</div>
            <PermissionGuideDialog
              permissions={permissions}
              shortcut={permissions.accessibility && permissions.input}
              overlay
              onRequest={async (key) => setPermissions((prev) => ({ ...prev, [key]: true }))}
              onRestart={async () => setPermissions(INITIAL_PERMISSIONS)}
            />
            <p className="settings-hint">{s.permissionDemo}</p>
          </div>
        </section>
      </div>

      <section className="showcase-card">
        <h2>{s.motionTitle}</h2>
        <WindowScene />
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={s.confirmTitle}
        description={s.confirmDesc}
        cancelLabel={s.confirmCancel}
        confirmLabel={s.confirmAction}
        danger
        onConfirm={() =>
          notify({
            tone: "info",
            title: s.confirmToastTitle,
            description: s.confirmToastDesc,
          })
        }
      />
    </main>
  );
}
