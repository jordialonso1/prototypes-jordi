# shared-design-system

Components and global styles shared by every prototype in this repo.

- `styles/base.css`: reset, page background, default font. Import once per prototype's `main.tsx`.
- `components/`: `Button` (variants `default`, `primary`, `icon`) and `Checkbox`.
- `index.ts`: barrel export. Use `import { Button } from '@shared'`.

`@shared` is an alias for this folder (set in `vite.config.ts` and `tsconfig.app.json`).

## pintxo/ (CSS components for plain-HTML prototypes)

`pintxo/pintxo.css` holds Pintxo-styled components for prototypes that are plain HTML in an iframe (they can't import the React components above). Values come from uds-react and the tokens of the V2 boilerplate, so keep the boilerplate `<style>` in the prototype.

Link it after the boilerplate styles (adjust the `../` count to the prototype's depth):

```html
<link rel="stylesheet" href="../../shared-design-system/pintxo/pintxo.css" />
```

`vite.config.ts` copies `shared-design-system/pintxo` into `dist` (see `staticDirs`).

| Component | Classes | Notes |
|---|---|---|
| Button | `pintxo-button`, `--primary`, `--secondary`, `--s` `--m` `--l`, `--trailing-icon`, `--block` | Neutral by default; `--secondary` is the light green one; `disabled` attribute greys it |
| Icon button | `pintxo-icon-button`, `--s` (32px), `--xs` (24px), `--transparent`, `--floating` | 40px with 24px icon by default |
| Counter | `pintxo-counter`, `__button`, `__label`, `--l`, `--collapsed` | xs (32px) by default; `--l` is the 48px one; `--collapsed` is only the trailing "+" (neutral) |
| Banner | `pintxo-banner[data-style]`, `__content`, `__title`, `__description`, `__accessory`, `__blob`, `__art` | neutral, positive, critical, warning, marketing, loyalty, promotion (with illustration) |
| Icon blob | `pintxo-icon-blob[data-style]` | warning, critical (exclamation triangle, 24px) |
| Radio button | `pintxo-radio-button`, `__input`, `__label`, `data-align="right"` | Native input restyled; sync `data-checked`, `data-error`, `data-disabled` |
| Checkbox | `pintxo-checkbox`, `__input`, `__label` | Sync `data-state` (checked, unchecked, indeterminate), `data-error`, `data-disabled` |
| Tag | `pintxo-tag[data-style][data-variant]`, `pintxo-tag-group` | neutral, positive, critical, warning, contrast, promotion, loyalty, sponsored; primary or secondary. Contrast needs `data-variant="primary"`. Group joins promotion + loyalty |
| Section header | `pintxo-section-header`, `__text`, `__title`, `__description`, `__trailing` | Description and trailing slot optional; `data-state="error"` reds the description |
| Status bar | `pintxo-status-bar`, `__time`, `__levels`, `--compact` | 62px iOS bar (54px with `--compact`); icons in `pintxo/assets/status-bar-*.svg` |
| Progress indicator | `pintxo-progress-indicator[data-size][data-style][data-animated]` | Native `<progress>`; size m (4px, default) or l (8px); positive, warning, critical, persistentLight (white); optional loading shimmer. From Figma `barProgressIndicator` |
| Pin field | `pintxo-pin-field[data-state]`, `__label`, `__boxes`, `__box`, `__helper`, `__helper-icon` | Verification code boxes (64px). `data-state`: default, loading (skeleton), success (2px green + Verified), error. Only the focused box (`:focus-within`) gets the 2px green border; filled boxes keep the 1px neutral one. Used by `pin-code-verification` |
| Skeleton | `pintxo-skeleton` | Loading placeholder from Figma: pulses between #f2f2f3 and #dadbdd (0.8s each way, cubic-bezier(0.6,0,0.4,1), 1.8s cycle), not a shimmer. Set width/height yourself; other components reuse the `pintxo-skeleton-pulse` keyframes while loading (pin field `data-state="loading"`) |
| Text field | `pintxo-text-field`, `__label`, `__control` | 56px input with label; optional trailing icon; focus border green |
| Text button | `pintxo-text-button` | Borderless 14/20 secondary action, optional 16px icon |
| Button group | `pintxo-button-group` | Buttons share the row equally; also icon-only sign-in buttons |
| Home indicator | `pintxo-home-indicator` | iOS 144 x 5 bar; position it yourself |
| Chip | `pintxo-chip` | 32px pill filter, optional 24px icon |
| List item | `pintxo-list-item`, `__icon`, `__body`, `__text`, `__title`, `__description`, `__trailing`, `__value`, `--plain`, `--compact` | Hairline between rows unless `--plain`; `--compact` is the 40px row |
| Tab bar | `pintxo-tab-bar`, `__tab`, `__tab--active`, `__icon`, `__blob` | Floating glass pill; needs a positioned parent |
| Segmented control | `pintxo-segmented-control`, `__segment[aria-selected]` | Pill switch, selected segment is a white pill |
| Card | `pintxo-card`, `__main`, `__text`, `__title`, `__subtitle`, `__trailing`, `--selected`, `--row`, `--plain`, `[data-style="positive"]` | Compact outlined card; border drawn inside (inset shadow) |
| Expander | `pintxo-expander[data-open]`, `__header`, `__content`, `__title`, `__subtitle`, `__chevron`, `__body` | Header with chevron; body shown when `data-open="true"` |
| Toggle switch | `pintxo-toggle[aria-checked]` | 48 x 32; sync `aria-checked` in JS |
| Chip group | `pintxo-chip-group` + `pintxo-chip[data-variant="contrast"][aria-checked]` | Single selection, selected chip is yellow |
| Divider / curve / footer | `pintxo-divider`, `pintxo-curve`, `pintxo-footer` | Hairline, wavy sheet edge, bottom action bar |
| Modal sheet | `pintxo-modal` (scrim), `pintxo-modal-sheet`, `__header`, `__title`, `__body`, `__description`, `__footer` | Bottom sheet with title + close, description or custom content and stacked buttons; the prototype handles open/close. Scrollable variant (`__top`, `__scroll`, `__footer` + `modal-sheet.js`): the sheet rises when the list scrolls and shows elevation only where content is hidden |
| Snackbar | `pintxo-snackbar`, `__icon`, `__text` | Positive pill with check icon (`pintxo/assets/icon-check-circle-24.svg`); no position of its own, show it and remove it after 4 seconds |
| Sticky banner | `pintxo-sticky-banner`, `__text` | Strip on top of a footer (rounded top corners, divider below), e.g. "Required customizations: **3**" |

Usage examples are in the comment above each component in `pintxo.css`. When a prototype needs a new variant, add it there instead of writing local CSS. Used so far by `pna-cna-replacements`; `ai-label-prototype` and `signup-login-flow` still have their own copies.

A live gallery of everything here is at `component-library/` (`/component-library/` in dev). Update it when you add a component.
