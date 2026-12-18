import { LAKES, UPGRADES, type LakeId, type MissionId, type UpgradeId } from '../game/logic/config.ts'
import {
  isLakeUnlocked,
  missionTarget,
  upgradeCost,
  type Progress,
  type RunOutcome,
  type RunSummary,
  type Settings,
} from '../game/logic/progress.ts'
import { t, type StringKey } from '../i18n/strings.ts'
import { ICONS, type IconName } from './icons.ts'

type Child = Node | string | null | false

function el(tag: string, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  for (const child of children) if (child) node.append(child)
  return node
}

function icon(name: IconName): HTMLElement {
  const span = el('span', { class: 'icon', 'aria-hidden': 'true' })
  span.innerHTML = ICONS[name]
  return span
}

function button(className: string, label: Child[], onClick: () => void, attrs: Record<string, string> = {}): HTMLButtonElement {
  const b = el('button', { class: className, type: 'button', ...attrs }, ...label) as HTMLButtonElement
  b.addEventListener('click', onClick)
  return b
}

function closeButton(onClose: () => void): HTMLButtonElement {
  return button('icon-btn', [icon('x')], onClose, { 'aria-label': t('close'), 'data-testid': 'close' })
}

function coinDot(): HTMLElement {
  return el('span', { class: 'coin-dot', 'aria-hidden': 'true' })
}

export interface TitleActions {
  play: () => void
  shop: () => void
  lakes: () => void
  settings: () => void
  toggleMusic: () => void
}

export function titleScreen(progress: Progress, actions: TitleActions): HTMLElement {
  const lakeName = t(`lake.${progress.lake}` as StringKey)
  return el(
    'div',
    { class: 'title-screen', style: 'position:absolute;inset:0;display:flex;align-items:center;padding:inherit' },
    el(
      'div',
      { class: 'title-top' },
      el('span', { class: 'pill', 'data-testid': 'title-coins' }, coinDot(), String(progress.coins)),
      el(
        'div',
        { class: 'row' },
        button('icon-btn', [icon(progress.settings.music ? 'music' : 'volumeX')], actions.toggleMusic, {
          'aria-label': t('musicToggle'),
          'aria-pressed': String(progress.settings.music),
          'data-testid': 'music-toggle',
        }),
        button('icon-btn', [icon('settings')], actions.settings, { 'aria-label': t('settings') }),
      ),
    ),
    el('div', { class: 'logo' }, el('h1', {}, t('title')), el('p', {}, t('tagline'))),
    el(
      'div',
      { class: 'title-actions' },
      button('btn btn-primary', [icon('play'), `${t('play')} · ${lakeName}`], actions.play, { 'data-testid': 'play' }),
      el(
        'div',
        { class: 'row' },
        button('btn btn-secondary', [t('upgrades')], actions.shop, { 'data-testid': 'open-shop' }),
        button('btn btn-secondary', [t('lakes')], actions.lakes, { 'data-testid': 'open-lakes' }),
      ),
    ),
  )
}

function missionRow(id: MissionId, done: boolean, value: number | null): HTMLElement {
  const target = missionTarget(id)
  const progressText = done ? '' : value === null ? `0/${target}` : `${Math.min(value, target)}/${target}`
  return el(
    'div',
    { class: `mission${done ? ' done' : ''}` },
    icon(done ? 'check' : 'circle'),
    el('span', {}, t(`mission.${id}` as StringKey)),
    el('span', { class: 'muted' }, progressText),
  )
}

/** Blocks the result buttons briefly so taps still landing from the run cannot skip the results. */
export const RESULTS_TAP_GUARD_MS = 700

export interface ResultActions {
  again: () => void
  shop: () => void
  home: () => void
}

export function resultsScreen(
  summary: RunSummary,
  outcome: RunOutcome,
  missionValues: Record<MissionId, number>,
  actions: ResultActions,
): HTMLElement {
  const lake = LAKES.find((l) => l.id === summary.lake)
  const nextLake = outcome.unlocked[outcome.unlocked.length - 1]
  // Short label (lake name with a play icon) so it fits one line on a phone.
  const againLabel = nextLake ? t(`lake.${nextLake}` as StringKey) : t('again')
  const counter = el('span', { 'data-testid': 'earned' }, '0')
  const panel = el(
    'div',
    { class: 'panel', role: 'dialog', 'aria-label': t('runComplete') },
    el('div', { class: 'panel-head' }, el('h2', {}, t('runComplete')), closeButton(actions.home)),
    el('div', { class: 'big-number' }, coinDot(), counter),
    el('div', { class: 'muted center' }, t('coinsEarned')),
    el(
      'div',
      { class: 'stats' },
      el('div', { class: 'stat' }, el('b', {}, String(summary.loops)), el('span', {}, t('loops'))),
      el('div', { class: 'stat' }, el('b', {}, String(summary.bestLoop)), el('span', {}, t('bestLoop'))),
      el('div', { class: 'stat' }, el('b', {}, String(summary.breaks)), el('span', {}, t('breaks'))),
    ),
    ...outcome.unlocked.map((id) => el('div', { class: 'banner' }, `${t('newLake')}: ${t(`lake.${id}` as StringKey)}`)),
    el('div', { class: 'muted' }, t('missions')),
    el(
      'div',
      { class: 'list' },
      ...(lake?.missions ?? []).map((id) => missionRow(id, outcome.progress.missions.includes(id), missionValues[id])),
    ),
    el(
      'div',
      { class: 'row lead' },
      button('btn btn-secondary', [t('upgrades')], actions.shop, { 'data-testid': 'results-shop' }),
      button('btn btn-primary', nextLake ? [icon('play'), againLabel] : [againLabel], actions.again, { 'data-testid': 'again' }),
    ),
  )
  const guarded = [...panel.querySelectorAll('button')]
  for (const b of guarded) b.disabled = true
  setTimeout(() => {
    for (const b of guarded) b.disabled = false
  }, RESULTS_TAP_GUARD_MS)
  // Count up so the reward lands with some weight.
  const start = performance.now()
  const duration = Math.min(1200, 300 + summary.coins * 8)
  const tick = (now: number) => {
    const k = Math.min(1, (now - start) / duration)
    counter.textContent = String(Math.round(summary.coins * (1 - (1 - k) ** 3)))
    if (k < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  return el('div', { class: 'scrim', style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px' }, panel)
}

const UPGRADE_ICON: Record<UpgradeId, IconName> = { blade: 'ruler', speed: 'gauge', stamina: 'hourglass' }

export function shopScreen(progress: Progress, buy: (id: UpgradeId) => void, close: () => void): HTMLElement {
  return el(
    'div',
    { class: 'scrim', style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px' },
    el(
      'div',
      { class: 'panel', role: 'dialog', 'aria-label': t('upgrades') },
      el(
        'div',
        { class: 'panel-head' },
        el('h2', {}, t('upgrades')),
        el('span', { class: 'pill', 'data-testid': 'shop-coins' }, coinDot(), String(progress.coins)),
        closeButton(close),
      ),
      el(
        'div',
        { class: 'list' },
        ...UPGRADES.map((upgrade) => {
          const level = progress.upgrades[upgrade.id]
          const cost = upgradeCost(progress, upgrade.id)
          const pips = el('div', { class: 'pips' }, ...upgrade.costs.map((_, i) => el('i', { class: i < level ? 'on' : '' })))
          const buyButton =
            cost === null
              ? el('span', { class: 'muted' }, t('max'))
              : button('buy', [coinDot(), String(cost)], () => buy(upgrade.id), {
                  'data-testid': `buy-${upgrade.id}`,
                  ...(progress.coins < cost ? { disabled: '' } : {}),
                })
          return el(
            'div',
            { class: 'card' },
            icon(UPGRADE_ICON[upgrade.id]),
            el('div', {}, el('h3', {}, t(`upgrade.${upgrade.id}` as StringKey)), el('div', { class: 'muted' }, t(`upgrade.${upgrade.id}.desc` as StringKey)), pips),
            buyButton,
          )
        }),
      ),
    ),
  )
}

export function lakesScreen(progress: Progress, pick: (id: LakeId) => void, close: () => void): HTMLElement {
  return el(
    'div',
    { class: 'scrim', style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px' },
    el(
      'div',
      { class: 'panel', role: 'dialog', 'aria-label': t('lakes') },
      el('div', { class: 'panel-head' }, el('h2', {}, t('lakes')), closeButton(close)),
      el(
        'div',
        { class: 'list' },
        ...LAKES.map((lake) => {
          const unlocked = isLakeUnlocked(progress, lake.id)
          const classes = ['lake-card', progress.lake === lake.id ? 'selected' : '', unlocked ? '' : 'locked'].join(' ')
          return button(
            classes,
            [
              el('h3', {}, unlocked ? icon('snowflake') : icon('lock'), t(`lake.${lake.id}` as StringKey)),
              unlocked
                ? el('div', { class: 'list' }, ...lake.missions.map((id) => missionRow(id, progress.missions.includes(id), null)))
                : el('div', { class: 'muted' }, t('completeToUnlock')),
            ],
            () => unlocked && pick(lake.id),
            { 'data-testid': `lake-${lake.id}`, ...(unlocked ? {} : { 'aria-disabled': 'true' }) },
          )
        }),
      ),
    ),
  )
}

export function settingsScreen(settings: Settings, change: (next: Settings) => void, close: () => void): HTMLElement {
  const segmented = <T extends string>(value: T, options: [T, string][], onPick: (v: T) => void) =>
    el(
      'div',
      { class: 'segmented', role: 'group' },
      ...options.map(([v, label]) => button('', [label], () => onPick(v), { 'aria-pressed': String(v === value), 'data-testid': `opt-${v}` })),
    )
  const shake = el('input', { type: 'range', min: '0', max: '100', value: String(Math.round(settings.shake * 100)), 'aria-label': t('shake') }) as HTMLInputElement
  shake.addEventListener('change', () => change({ ...settings, shake: Number(shake.value) / 100 }))
  return el(
    'div',
    { class: 'scrim', style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px' },
    el(
      'div',
      { class: 'panel', role: 'dialog', 'aria-label': t('settings') },
      el('div', { class: 'panel-head' }, el('h2', {}, t('settings')), closeButton(close)),
      el(
        'div',
        { class: 'setting' },
        el('span', {}, t('control')),
        segmented(settings.control, [
          ['one-button', t('controlOne')],
          ['two-halves', t('controlHalves')],
        ], (control) => change({ ...settings, control })),
      ),
      el('div', { class: 'setting' }, el('span', {}, t('shake')), shake),
      el(
        'div',
        { class: 'setting' },
        el('span', {}, t('music')),
        segmented(settings.music ? 'on' : 'off', [
          ['on', t('on')],
          ['off', t('off')],
        ], (v) => change({ ...settings, music: v === 'on' })),
      ),
      el(
        'div',
        { class: 'setting' },
        el('span', {}, t('sound')),
        segmented(settings.sound ? 'on' : 'off', [
          ['on', t('on')],
          ['off', t('off')],
        ], (v) => change({ ...settings, sound: v === 'on' })),
      ),
      el(
        'div',
        { class: 'setting' },
        el('span', {}, t('reduceFlash')),
        segmented(settings.reduceFlash ? 'on' : 'off', [
          ['on', t('on')],
          ['off', t('off')],
        ], (v) => change({ ...settings, reduceFlash: v === 'on' })),
      ),
    ),
  )
}

export function pauseScreen(resume: () => void, quit: () => void): HTMLElement {
  return el(
    'div',
    { class: 'scrim', style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px' },
    el(
      'div',
      { class: 'panel', role: 'dialog', 'aria-label': t('paused') },
      el('div', { class: 'panel-head' }, el('h2', {}, t('paused')), closeButton(resume)),
      el(
        'div',
        { class: 'row' },
        button('btn btn-secondary', [t('quit')], quit, { 'data-testid': 'quit' }),
        button('btn btn-primary', [t('resume')], resume, { 'data-testid': 'resume' }),
      ),
    ),
  )
}

export function holdHint(scheme: Settings['control']): HTMLElement {
  if (scheme === 'two-halves') {
    return el('div', { class: 'halves' }, el('div', {}, `← ${t('holdLeft')}`), el('div', {}, `${t('holdRight')} →`))
  }
  return el('div', { class: 'hold-hint' }, icon('hand'), t('hold'))
}

export { el, icon, coinDot, button }
