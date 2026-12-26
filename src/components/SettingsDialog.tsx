import { useState } from "react";
import { usePreferences } from "../lib/preferences";
import type { AppearanceMode, Locale } from "../lib/i18n";
import { Icon } from "./Icon";
import { AppDialog, Button, InlineMessage, Keycap, SegmentedRadio } from "./ui/primitives";

export function SettingsDialog({ mac }: { mac: boolean }) {
  const [open, setOpen] = useState(false);
  const { appearance, setAppearance, locale, setLocale, t, preferenceError } = usePreferences();

  const appearanceOptions: { value: AppearanceMode; label: string }[] = [
    { value: "system", label: t.appearanceModes.system },
    { value: "light", label: t.appearanceModes.light },
    { value: "dark", label: t.appearanceModes.dark },
  ];

  const localeOptions: { value: Locale; label: string }[] = [
    { value: "en", label: t.languageNames.en },
    { value: "zh-CN", label: t.languageNames["zh-CN"] },
  ];

  const triggerKey = mac ? "Option" : "Alt";

  return (
    <AppDialog
      open={open}
      onOpenChange={setOpen}
      title={t.settingsTitle}
      description={t.settingsSubtitle}
      closeLabel={t.settingsClose}
      trigger={
        <Button
          variant="subtle"
          size="icon"
          aria-label={t.settingsLabel}
          title={t.settingsLabel}
        >
          <Icon name="settings" size={18} />
        </Button>
      }
      footer={
        <Button variant="primary" size="md" onClick={() => setOpen(false)}>
          {t.settingsDone}
        </Button>
      }
    >
      <div className="settings-group">
        <div className="settings-label-row">
          <span className="settings-label">{t.appearanceLabel}</span>
        </div>
        <SegmentedRadio
          value={appearance}
          onValueChange={setAppearance}
          options={appearanceOptions}
          ariaLabel={t.appearanceLabel}
        />
      </div>

      <div className="settings-group">
        <div className="settings-label-row">
          <span className="settings-label">{t.languageLabel}</span>
          <span className="settings-hint">{t.languageHint}</span>
        </div>
        <SegmentedRadio
          value={locale}
          onValueChange={setLocale}
          options={localeOptions}
          ariaLabel={t.languageLabel}
        />
      </div>

      <div className="settings-group settings-group--shortcuts">
        <div className="settings-label-row">
          <span className="settings-label">{t.shortcutsSection}</span>
        </div>
        <div className="shortcut-ref-list">
          <div className="shortcut-ref-row">
            <span>{t.shortcutTriggerLabel}</span>
            <span className="keycap-seq">
              <Keycap>{triggerKey}</Keycap>
              <span className="keycap-mul">× 2</span>
            </span>
          </div>
          <div className="shortcut-ref-row">
            <span>{t.shortcutDismissLabel}</span>
            <span className="keycap-seq">
              <Keycap>Esc</Keycap>
            </span>
          </div>
        </div>
        <p className="settings-hint">{t.shortcutFixedHint}</p>
      </div>

      {preferenceError && <InlineMessage tone="danger">{preferenceError}</InlineMessage>}
    </AppDialog>
  );
}
