import {
  ALL_RELICS,
  LAKES,
  OUTFITS,
  RELICS,
  TRAILS,
  UPGRADES,
  lakeById,
  lakeMissions,
  missionById,
  type LakeId,
  type MissionConfig,
  type OutfitConfig,
  type OutfitId,
  type TrailId,
  type UpgradeId,
} from '../game/logic/config.ts'
import { dailyReward, previousDay, type DailyChallenge } from '../game/logic/daily.ts'
import {
  completedOn,
  dailySettled,
  isLakeUnlocked,
  lakeScore,
  lakeStars,
  missionValue,
  nextUpgrade,
  outfitAvailable,
  upgradeCost,
  type Progress,
  type RunOutcome,
  type RunSummary,
  type Settings,
} from '../game/logic/progress.ts'
import { RELIC_GLYPHS } from '../game/render/glyphs.ts'
import { LAKE_LOOKS } from '../game/render3d/looks.ts'
import { formatNumber, t, type StringKey } from '../i18n/strings.ts'
import { ICONS, type IconName } from './icons.ts'

type Child = Node | string | null | false | undefined

export function el(tag: string, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  for (const child of children) if (child) node.append(child)
  return node
}

export function icon(name: IconName): HTMLElement {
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

export function coinDot(): HTMLElement {
  return el('span', { class: 'coin-dot', 'aria-hidden': 'true' })
}

function coinPill(coins: number, testid: string): HTMLElement {
  return el('span', { class: 'pill', 'data-testid': testid }, coinDot(), formatNumber(coins))
}

function lakeName(id: LakeId): string {
  return t(`lake.${id}` as StringKey)
}

function upgradeName(id: UpgradeId): string {
  return t(`upgrade.${id}` as StringKey)
}

export function missionText(m: MissionConfig): string {
  const key = (m.kind === 'catch' ? `mission.catch.${m.item}` : `mission.${m.kind}`) as StringKey
  return t(key, { n: m.target })
}

function sheet(label: string, testid: string, ...content: Child[]): HTMLElement {
  return el('div', { class: 'scrim' }, el('div', { class: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, 'data-testid': testid }, ...content))
}

function head(title: string, onClose: () => void, ...extra: Child[]): HTMLElement {
  return el('div', { class: 'panel-head' }, el('h2', {}, title), ...extra, closeButton(onClose))
}

/** A dot per lake: gold when finished (2+ missions), ring for the current one, dim when locked. */
function lakeTrack(progress: Progress): HTMLElement {
  return el(
    'div',
    { class: 'track', 'aria-hidden': 'true' },
    ...LAKES.map((lake) => {
      const state = completedOn(progress, lake.id) >= 2 ? 'done' : isLakeUnlocked(progress, lake.id) ? 'open' : ''
      return el('i', { class: `${state}${lake.id === progress.lake ? ' here' : ''}` })
    }),
  )
}

export interface TitleActions {
  play: () => void
  shop: () => void
  lakes: () => void
  album: () => void
  daily: () => void
  settings: () => void
  toggleMusic: () => void
}

export interface TitleInfo {
  dailyOpen: boolean
  dailyDoneToday: boolean
  saveFailed: boolean
}

export function titleScreen(progress: Progress, info: TitleInfo, actions: TitleActions): HTMLElement {
  const affordable = nextUpgrade(progress)
  const canBuy = affordable !== null && affordable.cost <= progress.coins
  const tile = (iconName: IconName, label: string, onClick: () => void, testid: string, badge = false, extra?: string) =>
    button('tile', [icon(iconName), el('span', {}, label), extra ? el('small', {}, extra) : null, badge ? el('b', { class: 'badge', 'aria-hidden': 'true' }) : null], onClick, {
      'data-testid': testid,
    })
  return el(
    'div',
    { class: 'title-screen' },
    el(
      'div',
      { class: 'title-top' },
      coinPill(progress.coins, 'title-coins'),
      el(
        'div',
        { class: 'row' },
        button('icon-btn', [icon(progress.settings.music ? 'music' : 'volumeX')], actions.toggleMusic, {
          'aria-label': t('musicToggle'),
          'aria-pressed': String(progress.settings.music),
          'data-testid': 'music-toggle',
        }),
        button('icon-btn', [icon('settings')], actions.settings, { 'aria-label': t('settings'), 'data-testid': 'open-settings' }),
      ),
    ),
    el('div', { class: 'logo' }, el('h1', {}, 'Frost', el('span', {}, 'loop')), el('p', {}, t('tagline'))),
    el(
      'div',
      { class: 'title-actions' },
      el('div', { class: 'progress-line' }, el('span', {}, lakeName(progress.lake)), lakeTrack(progress)),
      button('btn btn-primary', [icon('play'), t('play'), el('small', {}, `· ${lakeName(progress.lake)}`)], actions.play, { 'data-testid': 'play' }),
      el(
        'div',
        { class: 'tiles' },
        tile('arrowUpCircle', t('upgrades'), actions.shop, 'open-shop', canBuy),
        tile('map', t('lakes'), actions.lakes, 'open-lakes'),
        tile('bookOpen', t('album'), actions.album, 'open-album', false, `${progress.relics.length}/${ALL_RELICS.length}`),
        info.dailyOpen
          ? tile('calendar', t('daily'), actions.daily, 'open-daily', !info.dailyDoneToday, progress.daily.streak > 0 ? `${progress.daily.streak}×` : undefined)
          : null,
      ),
      info.saveFailed ? el('p', { class: 'note' }, t('saveFailed')) : null,
    ),
  )
}

function missionRow(m: MissionConfig, done: boolean, value: number | null): HTMLElement {
  const progressText = done ? `+${m.reward}` : value === null ? `0/${m.target}` : `${Math.min(value, m.target)}/${m.target}`
  return el(
    'div',
    { class: `mission${done ? ' done' : ''}` },
    icon(done ? 'check' : 'target'),
    el('span', {}, missionText(m)),
    el('span', { class: 'muted num' }, progressText),
  )
}

/** Blocks the result buttons briefly so taps still landing from the run cannot skip the results. */
export const RESULTS_TAP_GUARD_MS = 700

export interface ResultActions {
  again: () => void
  shop: () => void
  home: () => void
  /** Present only when rewarded ads are available. */
  doubleCoins?: () => Promise<boolean>
}

/** Three stars for a lake, with how far the next one is. */
export function starsRow(progress: Progress, lake: LakeId, compact = false): HTMLElement {
  const stars = lakeStars(progress, lake)
  const score = lakeScore(progress, lake)
  const next = lakeById(lake).stars[stars]
  const icons = el('span', { class: 'stars', role: 'img', 'aria-label': `${stars}/3` }, ...[0, 1, 2].map((i) => el('span', { class: i < stars ? 'on' : '' }, icon('star'))))
  if (compact) return icons
  const ratio = next === undefined ? 1 : Math.min(1, score / next)
  return el(
    'div',
    { class: 'star-line', 'data-testid': 'stars' },
    icons,
    el('span', { class: 'muted small' }, next === undefined ? t('starsAll') : t('starNext', { n: formatNumber(next - score) })),
    el('i', { style: `--k:${ratio.toFixed(3)}`, title: t('starsHint') }),
  )
}

export function resultsScreen(summary: RunSummary, outcome: RunOutcome, actions: ResultActions): HTMLElement {
  const after = outcome.progress
  const nextLake = outcome.unlocked[outcome.unlocked.length - 1]
  const counter = el('span', { 'data-testid': 'earned' }, '0')
  const lines: HTMLElement[] = []
  for (const id of outcome.completed) {
    const m = missionById(id)
    lines.push(el('div', { class: 'reward' }, icon('check'), el('span', {}, `${t('missionDone')}: ${missionText(m)}`), el('b', { class: 'num' }, `+${m.reward}`)))
  }
  if (outcome.dailyDone) lines.push(el('div', { class: 'reward' }, icon('flame'), el('span', {}, t('dailyStreak', { n: after.daily.streak })), el('b', { class: 'num' }, `+${outcome.bonus}`)))
  for (const relic of outcome.newRelics) lines.push(relicCard(relic))
  for (const outfit of outcome.outfits) lines.push(el('div', { class: 'reward' }, icon('shirt'), el('span', {}, `${t('outfitUnlocked')}: ${t(`outfit.${outfit}` as StringKey)}`)))
  if (outcome.starsAfter > outcome.starsBefore) lines.push(el('div', { class: 'reward star-won' }, icon('star'), el('span', {}, `${t('newStar')}: ${lakeName(summary.lake)}`), starsRow(after, summary.lake, true)))
  for (const id of outcome.unlocked) lines.push(el('div', { class: 'banner' }, icon('snowflake'), `${t('newLake')}: ${lakeName(id)}`))

  // The hook to come back for one more run: how close the next upgrade is.
  const next = nextUpgrade(after)
  let hook: HTMLElement
  if (next === null) hook = el('div', { class: 'hook' }, t('allUpgrades'))
  else {
    const level = after.upgrades[next.id] + 2
    const ready = after.coins >= next.cost
    const ratio = Math.min(1, after.coins / next.cost)
    hook = el(
      'div',
      { class: `hook${ready ? ' ready' : ''}`, 'data-testid': 'next-upgrade' },
      el('span', {}, ready ? t('upgradeReady', { upgrade: upgradeName(next.id), level }) : t('toNext', { n: next.cost - after.coins, upgrade: upgradeName(next.id), level })),
      el('i', { style: `--k:${ratio.toFixed(3)}` }),
    )
  }

  const missionList = summary.daily
    ? null
    : el(
        'div',
        { class: 'list compact' },
        ...lakeMissions(summary.lake).map((m) => missionRow(m, after.missions.includes(m.id), missionValue(m.id, summary))),
      )

  const lead = button('btn btn-primary', nextLake ? [icon('play'), lakeName(nextLake)] : [icon('play'), t('again')], actions.again, { 'data-testid': 'again' })
  const shopButton = button('btn btn-secondary', [icon('arrowUpCircle'), t('upgrades')], actions.shop, { 'data-testid': 'results-shop' })
  let rows: HTMLElement[] = [el('div', { class: 'row lead' }, shopButton, lead)]
  if (actions.doubleCoins && summary.coins > 0) {
    // Rewarded offer sits beside the equally large plain "skate again", never instead of it.
    const offer = actions.doubleCoins
    const doubleButton: HTMLButtonElement = button('btn btn-offer', [icon('film'), t('doubleCoins')], async () => {
      doubleButton.disabled = true
      let paid = false
      try {
        paid = await offer()
      } finally {
        if (paid) {
          counter.textContent = formatNumber(summary.coins * 2)
          doubleButton.remove()
        } else doubleButton.disabled = false
      }
    }, { 'data-testid': 'double-coins' })
    rows = [el('div', { class: 'row lead' }, doubleButton, lead), el('div', { class: 'row lead' }, shopButton)]
  }

  const panel = el(
    'div',
    { class: 'panel results', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('runComplete'), 'data-testid': 'results' },
    head(summary.daily ? t('dailyComplete') : t('runComplete'), actions.home),
    el('div', { class: 'big-number' }, coinDot(), counter),
    el('div', { class: 'muted center' }, outcome.personalBest ? el('span', { class: 'best' }, icon('star'), t('personalBest')) : t('coinsEarned')),
    el(
      'div',
      { class: 'stats' },
      el('div', { class: 'stat' }, el('b', {}, String(summary.loops)), el('span', {}, t('loops'))),
      el('div', { class: 'stat' }, el('b', {}, String(summary.bestLoop)), el('span', {}, t('bestLoop'))),
      el('div', { class: 'stat' }, el('b', {}, String(summary.breaks + summary.collapses)), el('span', {}, t('breaks'))),
    ),
    ...lines,
    summary.daily ? null : starsRow(after, summary.lake),
    missionList,
    hook,
    ...rows,
  )
  const guarded = [...panel.querySelectorAll('button')]
  for (const b of guarded) b.disabled = true
  setTimeout(() => {
    for (const b of guarded) b.disabled = false
  }, RESULTS_TAP_GUARD_MS)
  // Count up so the reward lands with some weight.
  const start = performance.now()
  const duration = Math.min(1200, 300 + summary.coins * 6)
  const tick = (now: number) => {
    const k = Math.min(1, (now - start) / duration)
    counter.textContent = formatNumber(summary.coins * (1 - (1 - k) ** 3))
    if (k < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  return el('div', { class: 'scrim' }, panel)
}

function glyph(id: string): HTMLElement {
  const span = el('span', { class: 'glyph', 'aria-hidden': 'true' })
  span.innerHTML = RELIC_GLYPHS[id] ?? ''
  return span
}

function relicCard(id: string): HTMLElement {
  return el('div', { class: 'reward relic-found' }, el('span', { class: 'relic-tile found' }, glyph(id)), el('span', {}, `${t('relicFound')}: ${t(`relic.${id}` as StringKey)}`))
}

const UPGRADE_ICON: Record<UpgradeId, IconName> = { blade: 'ruler', speed: 'gauge', stamina: 'hourglass' }

type OutfitPainter = (outfit: OutfitConfig, px: number) => HTMLCanvasElement

let paintOutfit: OutfitPainter | null = null
const portraits = new Map<OutfitId, HTMLCanvasElement>()

/** The 3D lake renders the skater portraits for the shop once it is up. */
export function useOutfitPainter(painter: OutfitPainter): void {
  paintOutfit = painter
  portraits.clear()
}

function outfitPreview(id: OutfitId): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const size = 64
  const dpr = Math.min(2, devicePixelRatio || 1)
  canvas.width = size * dpr
  canvas.height = size * dpr
  canvas.className = 'outfit-preview'
  const outfit = OUTFITS.find((o) => o.id === id)
  if (!outfit || !paintOutfit) return canvas
  let portrait = portraits.get(id)
  if (!portrait) {
    portrait = paintOutfit(outfit, size * 2)
    portraits.set(id, portrait)
  }
  canvas.getContext('2d')?.drawImage(portrait, 0, 0, canvas.width, canvas.height)
  return canvas
}

export type ShopTab = 'upgrades' | 'skater' | 'trails'

export function shopScreen(
  progress: Progress,
  tab: ShopTab,
  actions: { buy: (id: UpgradeId) => void; outfit: (id: OutfitId) => void; trail: (id: TrailId) => void; tab: (tab: ShopTab) => void; close: () => void },
): HTMLElement {
  const tabs = el(
    'div',
    { class: 'segmented tabs', role: 'tablist' },
    button('', [t('upgrades')], () => actions.tab('upgrades'), { role: 'tab', 'aria-selected': String(tab === 'upgrades'), 'aria-pressed': String(tab === 'upgrades'), 'data-testid': 'tab-upgrades' }),
    button('', [t('skater')], () => actions.tab('skater'), { role: 'tab', 'aria-selected': String(tab === 'skater'), 'aria-pressed': String(tab === 'skater'), 'data-testid': 'tab-skater' }),
    button('', [t('trails')], () => actions.tab('trails'), { role: 'tab', 'aria-selected': String(tab === 'trails'), 'aria-pressed': String(tab === 'trails'), 'data-testid': 'tab-trails' }),
  )
  const upgrades = el(
    'div',
    { class: 'list' },
    ...UPGRADES.map((upgrade) => {
      const level = progress.upgrades[upgrade.id]
      const cost = upgradeCost(progress, upgrade.id)
      const pips = el('div', { class: 'pips' }, ...upgrade.costs.map((_, i) => el('i', { class: i < level ? 'on' : '' })))
      const buyButton =
        cost === null
          ? el('span', { class: 'muted' }, t('max'))
          : button(`buy${progress.coins >= cost ? ' ready' : ''}`, [coinDot(), formatNumber(cost)], () => actions.buy(upgrade.id), {
              'data-testid': `buy-${upgrade.id}`,
              'aria-label': `${upgradeName(upgrade.id)} ${t('level', { n: level + 2 })}, ${cost}`,
              ...(progress.coins < cost ? { disabled: '' } : {}),
            })
      return el(
        'div',
        { class: 'card' },
        icon(UPGRADE_ICON[upgrade.id]),
        el('div', {}, el('h3', {}, upgradeName(upgrade.id)), el('div', { class: 'muted' }, t(`upgrade.${upgrade.id}.desc` as StringKey)), pips),
        buyButton,
      )
    }),
  )
  const outfits = el(
    'div',
    { class: 'grid outfits' },
    ...OUTFITS.map((outfit) => {
      const owned = progress.outfits.includes(outfit.id)
      const wearing = progress.outfit === outfit.id
      const unlock = outfit.unlock
      let status: Child
      let enabled = true
      if (wearing) status = el('span', { class: 'muted' }, t('wearing'))
      else if (owned) status = el('span', {}, t('wear'))
      else if ('coins' in unlock) {
        status = el('span', { class: 'price' }, coinDot(), formatNumber(unlock.coins))
        enabled = progress.coins >= unlock.coins
      } else {
        status = el('span', { class: 'muted small' }, icon('lock'), 'lake' in unlock ? t('outfitLake', { lake: lakeName(unlock.lake) }) : t('outfitAlbum'))
        enabled = outfitAvailable(progress, outfit.id)
      }
      return button(
        `outfit${wearing ? ' selected' : ''}${owned ? '' : ' locked'}`,
        [outfitPreview(outfit.id), el('b', {}, t(`outfit.${outfit.id}` as StringKey)), status],
        () => actions.outfit(outfit.id),
        { 'data-testid': `outfit-${outfit.id}`, ...(enabled && !wearing ? {} : { disabled: '' }) },
      )
    }),
  )
  const trails = el(
    'div',
    { class: 'grid outfits trails' },
    ...TRAILS.map((trail) => {
      const owned = progress.trails.includes(trail.id)
      const wearing = progress.trail === trail.id
      const status: Child = wearing
        ? el('span', { class: 'muted' }, t('wearing'))
        : owned
          ? el('span', {}, t('wear'))
          : el('span', { class: 'price' }, coinDot(), formatNumber(trail.cost))
      const enabled = !wearing && (owned || progress.coins >= trail.cost)
      const swatch = el('span', { class: 'trail-swatch', style: `--t0:${trail.colors[0]};--t1:${trail.colors[1]};--t2:${trail.colors[2]}`, 'aria-hidden': 'true' })
      return button(`outfit${wearing ? ' selected' : ''}${owned ? '' : ' locked'}`, [swatch, el('b', {}, t(`trail.${trail.id}` as StringKey)), status], () => actions.trail(trail.id), {
        'data-testid': `trail-${trail.id}`,
        ...(enabled ? {} : { disabled: '' }),
      })
    }),
  )
  return sheet(t('upgrades'), 'shop', head(t('upgrades'), actions.close, coinPill(progress.coins, 'shop-coins')), tabs, tab === 'upgrades' ? upgrades : tab === 'skater' ? outfits : trails)
}

function lakeThumb(id: LakeId): HTMLElement {
  const look = LAKE_LOOKS[id]
  return el('span', { class: 'lake-thumb', style: `--a:${look.iceCentre};--b:${look.iceEdge};--c:${look.accent}`, 'aria-hidden': 'true' })
}

export function lakesScreen(progress: Progress, pick: (id: LakeId) => void, close: () => void): HTMLElement {
  return sheet(
    t('lakes'),
    'lakes',
    head(t('lakes'), close),
    el(
      'div',
      { class: 'list' },
      ...LAKES.map((lake, index) => {
        const unlocked = isLakeUnlocked(progress, lake.id)
        const done = completedOn(progress, lake.id)
        const classes = ['lake-card', progress.lake === lake.id ? 'selected' : '', unlocked ? '' : 'locked'].join(' ')
        const body = unlocked
          ? el(
              'div',
              { class: 'lake-body' },
              el('div', { class: 'muted' }, t(`lakeDesc.${lake.id}` as StringKey)),
              el('div', { class: 'list compact' }, ...lakeMissions(lake.id).map((m) => missionRow(m, progress.missions.includes(m.id), null))),
            )
          : el('div', { class: 'muted' }, t('completeToUnlock', { lake: lakeName(LAKES[index - 1].id) }))
        return button(
          classes,
          [
            lakeThumb(lake.id),
            el(
              'div',
              { class: 'lake-text' },
              el('h3', {}, unlocked ? null : icon('lock'), `${index + 1}. ${lakeName(lake.id)}`, unlocked ? el('small', { class: 'muted' }, t('missionsOf', { n: done })) : null),
              unlocked ? starsRow(progress, lake.id) : null,
              body,
            ),
          ],
          () => {
            if (unlocked) pick(lake.id)
          },
          { 'data-testid': `lake-${lake.id}`, ...(unlocked ? {} : { 'aria-disabled': 'true' }) },
        )
      }),
    ),
  )
}

export function albumScreen(progress: Progress, close: () => void): HTMLElement {
  return sheet(
    t('album'),
    'album',
    head(t('album'), close, el('span', { class: 'pill' }, `${progress.relics.length}/${ALL_RELICS.length}`)),
    el('p', { class: 'muted' }, t('albumHint')),
    el(
      'div',
      { class: 'album' },
      ...LAKES.map((lake) =>
        el(
          'div',
          { class: 'album-row' },
          el('span', { class: 'album-lake' }, lakeThumb(lake.id), lakeName(lake.id)),
          ...RELICS[lake.id].map((relic) => {
            const found = progress.relics.includes(relic)
            return el(
              'span',
              { class: `relic-tile${found ? ' found' : ''}`, title: found ? t(`relic.${relic}` as StringKey) : t('notFound'), 'aria-label': found ? t(`relic.${relic}` as StringKey) : t('notFound'), role: 'img' },
              found ? glyph(relic) : icon('snowflake'),
            )
          }),
        ),
      ),
    ),
  )
}

export function dailyScreen(progress: Progress, challenge: DailyChallenge, msToNext: number, actions: { play: () => void; close: () => void }): HTMLElement {
  const today = progress.daily
  const done = dailySettled(today, challenge.day)
  const best = today.day === challenge.day ? today.best : 0
  const hours = Math.floor(msToNext / 3_600_000)
  const minutes = Math.floor((msToNext % 3_600_000) / 60_000)
  return sheet(
    t('dailyTitle'),
    'daily',
    head(t('dailyTitle'), actions.close, today.streak > 0 ? el('span', { class: 'pill streak-pill' }, icon('flame'), t('dailyStreak', { n: today.streak })) : null),
    el(
      'div',
      { class: 'daily-card' },
      lakeThumb(challenge.lake),
      el(
        'div',
        {},
        el('h3', {}, lakeName(challenge.lake)),
        el('div', { class: 'twist' }, icon('star'), el('b', {}, t(`twist.${challenge.twist}` as StringKey)), el('span', { class: 'muted' }, t(`twistDesc.${challenge.twist}` as StringKey))),
      ),
    ),
    el(
      'div',
      { class: 'stats' },
      el('div', { class: 'stat' }, el('b', {}, formatNumber(challenge.target)), el('span', {}, t('targetLabel'))),
      el('div', { class: 'stat' }, el('b', {}, formatNumber(best)), el('span', {}, t('bestLabel'))),
    ),
    el('p', { class: 'muted' }, t('dailyHint')),
    el('p', { class: 'muted small' }, done ? t('dailyDoneToday') : t('dailyReward', { n: dailyReward(today.lastDone === previousDay(challenge.day) ? today.streak + 1 : 1) }), ' · ', t('dailyNext', { h: hours, m: minutes })),
    button('btn btn-primary', [icon('play'), t('dailyPlay')], actions.play, { 'data-testid': 'daily-play' }),
  )
}

export function settingsScreen(settings: Settings, change: (next: Settings) => void, close: () => void): HTMLElement {
  const segmented = <T extends string>(value: T, options: [T, string][], onPick: (v: T) => void) =>
    el(
      'div',
      { class: 'segmented', role: 'group' },
      ...options.map(([v, label]) => button('', [label], () => onPick(v), { 'aria-pressed': String(v === value), 'data-testid': `opt-${v}` })),
    )
  const onOff = (value: boolean, onPick: (v: boolean) => void) =>
    segmented(value ? 'on' : 'off', [
      ['on', t('on')],
      ['off', t('off')],
    ], (v) => onPick(v === 'on'))
  const shake = el('input', { type: 'range', min: '0', max: '100', value: String(Math.round(settings.shake * 100)), 'aria-label': t('shake') }) as HTMLInputElement
  shake.addEventListener('change', () => change({ ...settings, shake: Number(shake.value) / 100 }))
  return sheet(
    t('settings'),
    'settings',
    head(t('settings'), close),
    el(
      'div',
      { class: 'setting' },
      el('span', {}, t('control')),
    ),
    el(
      'div',
      { class: 'segmented controls' },
      ...(
        [
          ['follow', t('controlFollow')],
          ['drag', t('controlDrag')],
          ['joystick', t('controlStick')],
          ['two-halves', t('controlHalves')],
          ['one-button', t('controlOne')],
        ] as const
      ).map(([v, label]) => button('', [label], () => change({ ...settings, control: v }), { 'aria-pressed': String(v === settings.control), 'data-testid': `opt-${v}` })),
    ),
    el('p', { class: 'muted small' }, t(`controlHelp.${settings.control}`)),
    el('div', { class: 'setting' }, el('span', {}, t('music')), onOff(settings.music, (music) => change({ ...settings, music }))),
    el('div', { class: 'setting' }, el('span', {}, t('sound')), onOff(settings.sound, (sound) => change({ ...settings, sound }))),
    el('div', { class: 'setting' }, el('span', {}, t('shake')), shake),
    el('div', { class: 'setting' }, el('span', {}, t('reduceFlash')), onOff(settings.reduceFlash, (reduceFlash) => change({ ...settings, reduceFlash }))),
  )
}

/** Shown instead of the title when WebGL is unavailable. */
export function noWebglScreen(): HTMLElement {
  return el('div', { class: 'scrim' }, el('div', { class: 'panel', role: 'alert', 'data-testid': 'no-webgl' }, el('h2', {}, t('title')), el('p', { class: 'muted' }, t('noWebgl'))))
}

export function pauseScreen(resume: () => void, quit: () => void): HTMLElement {
  return sheet(
    t('paused'),
    'pause-menu',
    head(t('paused'), resume),
    el('div', { class: 'row lead' }, button('btn btn-secondary', [t('quit')], quit, { 'data-testid': 'quit' }), button('btn btn-primary', [icon('play'), t('resume')], resume, { 'data-testid': 'resume' })),
  )
}

/** Pictogram of the hold-to-steer cue: skater, dotted arrow, fingertip. */
function steerCueIcon(): HTMLElement {
  const node = el('span', { class: 'cue-icon', 'aria-hidden': 'true' })
  node.innerHTML =
    '<svg viewBox="0 0 52 22" width="52" height="22"><circle cx="6" cy="11" r="4.5" fill="currentColor"/>' +
    '<g fill="currentColor" opacity="0.7"><circle cx="15" cy="11" r="1.7"/><circle cx="21" cy="11" r="1.7"/><circle cx="27" cy="11" r="1.7"/></g>' +
    '<path d="M31 6.5 35.5 11 31 15.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="45" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="45" cy="11" r="2.2" fill="currentColor"/></svg>'
  return node
}

/** Start-of-run hint for the chosen steering, on touch or with a mouse and keyboard. */
/** `solo`: the orbit help has faded, so the hint says the player now draws the loop. */
export function steerHint(scheme: Settings['control'], keyboard: boolean, solo = false): HTMLElement {
  if ((scheme === 'follow' || scheme === 'drag') && keyboard) {
    return el('div', { class: 'hold-hint stacked' }, icon('mousePointer'), el('span', {}, el('b', {}, t('mouseHint')), el('small', {}, t(solo ? 'mouseSubSolo' : 'mouseSub'))))
  }
  if (scheme === 'follow') {
    // One line, with the same dotted arrow the player then sees on the ice between the skater and the finger.
    const line = el('b', {}, t('steerHint'))
    return solo
      ? el('div', { class: 'hold-hint stacked steer' }, steerCueIcon(), el('span', {}, line, el('small', {}, t('followSubSolo'))))
      : el('div', { class: 'hold-hint steer', 'data-testid': 'steer-hint' }, steerCueIcon(), line)
  }
  if (scheme === 'drag') {
    return el('div', { class: 'hold-hint stacked' }, icon('joystick'), el('span', {}, el('b', {}, t('followHint')), el('small', {}, t(solo ? 'followSubSolo' : 'followSub'))))
  }
  if (keyboard) return el('div', { class: 'key-hint' }, scheme === 'one-button' ? t('hold') : t('keysHint'))
  if (scheme === 'joystick') return el('div', { class: 'hold-hint' }, icon('hand'), t('fingerHint'))
  if (scheme === 'two-halves') {
    return el('div', { class: 'halves' }, el('div', {}, el('span', {}, '←'), t('holdLeft')), el('div', {}, t('holdRight'), el('span', {}, '→')))
  }
  return el('div', { class: 'hold-hint' }, icon('hand'), t('hold'))
}

/** Live mission chip at the bottom of the lake during a run. */
export function missionChip(): { node: HTMLElement; update: (text: string, value: string, done: boolean) => void } {
  const label = el('span', {})
  const value = el('b', { class: 'num' })
  const node = el('div', { class: 'pill mission-chip', 'data-testid': 'mission-chip' }, icon('target'), label, value)
  return {
    node,
    update: (text, v, done) => {
      if (label.textContent !== text) label.textContent = text
      if (value.textContent !== v) value.textContent = v
      node.classList.toggle('done', done)
    },
  }
}
