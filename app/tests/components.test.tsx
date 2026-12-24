import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AssetGrid } from '../src/renderer/components/AssetGrid'
import { CategoryPanel } from '../src/renderer/components/CategoryPanel'
import { DetailPanel } from '../src/renderer/components/DetailPanel'
import type { AssetDetail, AssetListItem, CategoryItem } from '../src/shared/types'

afterEach(cleanup)

const thumbnailUrl = (id: string): string => `http://127.0.0.1:1/thumbnails/${id}?token=t`

function asset(overrides: Partial<AssetListItem> = {}): AssetListItem {
  return {
    id: 'wlrvaf3',
    name: 'Concrete Pavement',
    type: 'surface',
    rel_dir: 'surface/Concrete Pavement_wlrvaf3',
    average_color: '#112233',
    resolutions: ['2K', '4K'],
    ...overrides,
  }
}

function category(path: string, count = 1): CategoryItem {
  const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : null
  return {
    path,
    name: path.slice(path.lastIndexOf('/') + 1),
    parent,
    depth: path.split('/').length - 1,
    count,
  }
}

describe('AssetGrid', () => {
  it('shows a card per asset with its type and resolutions', () => {
    render(
      <AssetGrid
        items={[asset()]}
        selectedId={null}
        thumbnailUrl={thumbnailUrl}
        onSelect={vi.fn()}
        onOpenFolder={vi.fn()}
      />,
    )

    expect(screen.getByText('Concrete Pavement')).toBeDefined()
    expect(screen.getByText('surface · 2K, 4K')).toBeDefined()
  })

  it('loads the thumbnail lazily from the api', () => {
    render(
      <AssetGrid
        items={[asset()]}
        selectedId={null}
        thumbnailUrl={thumbnailUrl}
        onSelect={vi.fn()}
        onOpenFolder={vi.fn()}
      />,
    )

    const image = document.querySelector('img')
    expect(image?.getAttribute('loading')).toBe('lazy')
    expect(image?.getAttribute('src')).toContain('/thumbnails/wlrvaf3?token=t')
  })

  it('falls back to a placeholder tinted with the average color', () => {
    render(
      <AssetGrid
        items={[asset()]}
        selectedId={null}
        thumbnailUrl={thumbnailUrl}
        onSelect={vi.fn()}
        onOpenFolder={vi.fn()}
      />,
    )

    fireEvent.error(document.querySelector('img') as HTMLImageElement)

    const placeholder = document.querySelector('.card__placeholder')
    expect(placeholder).not.toBeNull()
    expect((placeholder as HTMLElement).style.background).toContain('rgb(17, 34, 51)')
  })

  it('splits the assets into a section per type, in a fixed order', () => {
    render(
      <AssetGrid
        items={[
          asset({ id: 's1', name: 'Concrete', type: 'surface' }),
          asset({ id: 'p1', name: 'Dragon Tree', type: '3dplant' }),
          asset({ id: 'd1', name: 'Pallet', type: '3d' }),
          asset({ id: 's2', name: 'Pavement', type: 'surface' }),
        ]}
        selectedId={null}
        thumbnailUrl={thumbnailUrl}
        onSelect={vi.fn()}
        onOpenFolder={vi.fn()}
      />,
    )

    const sections = [...document.querySelectorAll('section')]
    expect(sections.map((section) => section.className)).toEqual([
      'grid__section grid__section--3d',
      'grid__section grid__section--3dplant',
      'grid__section grid__section--surface',
    ])
    expect(sections.map((section) => section.querySelector('h2')?.textContent)).toEqual([
      '3D Assets1',
      '3D Plants1',
      'Surfaces2',
    ])
    const surface = sections[2] as HTMLElement
    const surfaceNames = [...surface.querySelectorAll('.card__name')].map((n) => n.textContent)
    expect(surfaceNames).toEqual(['Concrete', 'Pavement'])
  })

  it('leaves out types with no assets', () => {
    render(
      <AssetGrid
        items={[asset({ type: '3d' })]}
        selectedId={null}
        thumbnailUrl={thumbnailUrl}
        onSelect={vi.fn()}
        onOpenFolder={vi.fn()}
      />,
    )

    expect(document.querySelectorAll('section')).toHaveLength(1)
  })

  it('says so when nothing matches', () => {
    render(
      <AssetGrid
        items={[]}
        selectedId={null}
        thumbnailUrl={thumbnailUrl}
        onSelect={vi.fn()}
        onOpenFolder={vi.fn()}
      />,
    )

    expect(screen.getByText('No assets match.')).toBeDefined()
  })

  it('reports a click and a double click', () => {
    const onSelect = vi.fn()
    const onOpenFolder = vi.fn()
    render(
      <AssetGrid
        items={[asset()]}
        selectedId={null}
        thumbnailUrl={thumbnailUrl}
        onSelect={onSelect}
        onOpenFolder={onOpenFolder}
      />,
    )

    const card = screen.getByTitle('Concrete Pavement')
    card.click()
    card.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))

    expect(onSelect).toHaveBeenCalledWith('wlrvaf3')
    expect(onOpenFolder).toHaveBeenCalledWith('surface/Concrete Pavement_wlrvaf3')
  })
})

describe('CategoryPanel', () => {
  it('shows every level with its count', () => {
    render(
      <CategoryPanel
        items={[category('surface', 8), category('surface/concrete', 3)]}
        total={37}
        selected={null}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.getByText('All')).toBeDefined()
    expect(screen.getByText('37')).toBeDefined()
    expect(screen.getByText('Surfaces')).toBeDefined()
    expect(screen.getByText('concrete')).toBeDefined()
  })

  it('selects a category and clears it when clicked again', () => {
    const onSelect = vi.fn()
    render(
      <CategoryPanel
        items={[category('surface')]}
        total={1}
        selected={null}
        onSelect={onSelect}
      />,
    )
    screen.getByText('Surfaces').click()
    expect(onSelect).toHaveBeenCalledWith('surface')

    cleanup()
    render(
      <CategoryPanel
        items={[category('surface')]}
        total={1}
        selected="surface"
        onSelect={onSelect}
      />,
    )
    screen.getByText('Surfaces').click()
    expect(onSelect).toHaveBeenCalledWith(null)
  })
})

describe('DetailPanel', () => {
  const detail: AssetDetail = {
    ...asset(),
    meta: { scanArea: '2x2 m', tiling_directions: ['x', 'y'] },
  }

  it('shows the resolutions and the meta', () => {
    render(
      <DetailPanel
        asset={detail}
        thumbnailUrl={thumbnailUrl}
        onOpenFolder={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByText('2K, 4K')).toBeDefined()
    expect(screen.getByText('2x2 m')).toBeDefined()
    expect(screen.getByText('x, y')).toBeDefined()
  })

  it('shows exactly the meta keys it was given', () => {
    // Billboardの有無とLODを出さないのは、meta に入れない側（manifest.py）の責任。
    // ここでは渡されたキー以外を足さないことを確認する。
    render(
      <DetailPanel
        asset={detail}
        thumbnailUrl={thumbnailUrl}
        onOpenFolder={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    const terms = [...document.querySelectorAll('dt')].map((node) => node.textContent)
    expect(terms).toEqual(['Resolutions', 'scanArea', 'tiling_directions'])
  })

  it('shows the size, the region and the environment from the api', () => {
    render(
      <DetailPanel
        asset={{
          ...detail,
          meta: {
            size: '0.27〜1.1 m',
            region: 'Asia / Pakistan',
            environment: ['rural', 'urban', 'forest biome'],
          },
        }}
        thumbnailUrl={thumbnailUrl}
        onOpenFolder={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    const terms = [...document.querySelectorAll('dt')].map((node) => node.textContent)
    expect(terms).toEqual(['Resolutions', 'size', 'region', 'environment'])
    expect(screen.getByText('0.27〜1.1 m')).toBeDefined()
    expect(screen.getByText('Asia / Pakistan')).toBeDefined()
    expect(screen.getByText('rural, urban, forest biome')).toBeDefined()
  })

  it('leaves out an item the api did not send', () => {
    // 値がない項目は行ごと出さない。「不明」の行は作らない。
    render(
      <DetailPanel
        asset={{ ...detail, meta: { region: 'Asia' } }}
        thumbnailUrl={thumbnailUrl}
        onOpenFolder={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    const terms = [...document.querySelectorAll('dt')].map((node) => node.textContent)
    expect(terms).toEqual(['Resolutions', 'region'])
  })

  it('renders a billboard key if the api ever sent one', () => {
    // 逆向きの確認。空振りしていないことを示すため。
    render(
      <DetailPanel
        asset={{ ...detail, meta: { useBillboardMaterial: true } }}
        thumbnailUrl={thumbnailUrl}
        onOpenFolder={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByText('useBillboardMaterial')).toBeDefined()
  })

  it('opens the folder with the relative path', () => {
    const onOpenFolder = vi.fn()
    render(
      <DetailPanel
        asset={detail}
        thumbnailUrl={thumbnailUrl}
        onOpenFolder={onOpenFolder}
        onClose={vi.fn()}
      />,
    )

    screen.getByText('Open folder').click()

    expect(onOpenFolder).toHaveBeenCalledWith('surface/Concrete Pavement_wlrvaf3')
  })

  it('falls back to a placeholder when the thumbnail fails to load', () => {
    render(
      <DetailPanel
        asset={detail}
        thumbnailUrl={thumbnailUrl}
        onOpenFolder={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    const image = document.querySelector('img')
    expect(image).not.toBeNull()
    fireEvent.error(image as HTMLImageElement)

    expect(document.querySelector('img')).toBeNull()
    expect(screen.getByText('no preview')).toBeDefined()
  })

  it('tries the thumbnail again when its url changes', () => {
    const { rerender } = render(
      <DetailPanel
        asset={detail}
        thumbnailUrl={thumbnailUrl}
        onOpenFolder={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    fireEvent.error(document.querySelector('img') as HTMLImageElement)

    rerender(
      <DetailPanel
        asset={detail}
        thumbnailUrl={(id) => `${thumbnailUrl(id)}&v=1`}
        onOpenFolder={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(document.querySelector('img')?.getAttribute('src')).toBe(
      'http://127.0.0.1:1/thumbnails/wlrvaf3?token=t&v=1',
    )
  })
})
