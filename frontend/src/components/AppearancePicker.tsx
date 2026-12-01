import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { THEME_PRESETS, type Appearance, type ModePreference } from '../theme/themes';

export function AppearancePicker({
  value,
  onChange,
  full = false,
}: {
  value: Appearance;
  onChange: (next: Appearance) => void;
  full?: boolean;
}) {
  const modes: [ModePreference, string, typeof Sun][] = [
    ['system', '跟随系统', Monitor],
    ['light', '浅色', Sun],
    ['dark', '深色', Moon],
  ];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end' }}>
        <div className="cs-field">
          <span>明暗模式</span>
          <div className="cs-tabs" role="group" aria-label="明暗模式">
            {modes.map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={value.mode === mode}
                className={value.mode === mode ? 'active' : ''}
                onClick={() => onChange({ ...value, mode })}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {full && (
          <>
            <label className="cs-field">
              <span>显示密度</span>
              <select
                className="cs-select"
                value={value.density}
                onChange={(e) => onChange({ ...value, density: e.target.value as Appearance['density'] })}
              >
                <option value="standard">标准呼吸感</option>
                <option value="compact">高密度紧凑</option>
              </select>
            </label>
            <label className="cs-field">
              <span>材质与动效</span>
              <select
                className="cs-select"
                value={value.effects}
                onChange={(e) => onChange({ ...value, effects: e.target.value as Appearance['effects'] })}
              >
                <option value="standard">标准微玻璃</option>
                <option value="enhanced">增强液态磨砂</option>
                <option value="low">低功耗无模糊</option>
              </select>
            </label>
          </>
        )}
      </div>

      <div className="cs-field">
        <span>主题配色</span>
        <div className="cs-theme-grid">
          {THEME_PRESETS.map((preset) => {
            const selected = preset.id === value.themeId;
            return (
              <button
                key={preset.id}
                type="button"
                data-theme-id={preset.id}
                aria-pressed={selected}
                className={`cs-theme-card ${selected ? 'selected' : ''}`}
                onClick={() => onChange({ ...value, themeId: preset.id })}
              >
                <span className="cs-swatch-dots" aria-hidden="true">
                  {preset.swatches.map((hex) => (
                    <i key={hex} style={{ background: hex }} />
                  ))}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 13.5 }}>{preset.name}</strong>
                  <small style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>
                    {preset.subtitle}
                  </small>
                </div>
                {selected && <Check size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
