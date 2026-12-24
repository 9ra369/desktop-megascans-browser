import { ASSET_TYPES, type AssetListItem } from '../../shared/types'
import { Thumbnail } from './Thumbnail'
import { typeLabel } from '../typeLabels'
import { CheckIcon } from './icons'

interface Props {
  items: readonly AssetListItem[]
  selectedId: string | null
  thumbnailUrl: (id: string) => string
  onSelect: (id: string) => void
  onOpenFolder: (relDir: string) => void
}

export interface TypeGroup {
  type: string
  items: AssetListItem[]
}

/**
 * タイプごとに分ける。順番は `ASSET_TYPES`、知らないタイプは最後に出てきた順で並べる。
 * プレビューのアスペクト比はタイプごとに違うので、同じ列幅に混ぜない。
 */
export function groupByType(items: readonly AssetListItem[]): TypeGroup[] {
  const groups = new Map<string, AssetListItem[]>()
  for (const type of ASSET_TYPES) {
    groups.set(type, [])
  }
  for (const asset of items) {
    const group = groups.get(asset.type)
    if (group === undefined) {
      groups.set(asset.type, [asset])
    } else {
      group.push(asset)
    }
  }
  return [...groups]
    .filter(([, group]) => group.length > 0)
    .map(([type, group]) => ({ type, items: group }))
}

export function AssetGrid({
  items,
  selectedId,
  thumbnailUrl,
  onSelect,
  onOpenFolder,
}: Props): React.JSX.Element {
  if (items.length === 0) {
    return (
      <div className="grid">
        <p className="muted">No assets match.</p>
      </div>
    )
  }

  return (
    <div className="grid">
      {groupByType(items).map((group) => (
        <section key={group.type} className={`grid__section grid__section--${group.type}`}>
          <h2 className="grid__heading">
            {typeLabel(group.type)}
            <span className="grid__count">{group.items.length}</span>
          </h2>
          <div className="grid__cards">
            {group.items.map((asset) => (
              <button
                key={asset.id}
                type="button"
                className={`card${asset.id === selectedId ? ' card--active' : ''}`}
                onClick={() => onSelect(asset.id)}
                onDoubleClick={() => onOpenFolder(asset.rel_dir)}
                title={asset.name}
                aria-pressed={asset.id === selectedId}
              >
                {asset.id === selectedId ? (
                  <span className="card__check">
                    <CheckIcon size={10} />
                  </span>
                ) : null}
                <Thumbnail
                  assetId={asset.id}
                  averageColor={asset.average_color}
                  thumbnailUrl={thumbnailUrl}
                />
                <span className="card__body">
                  <span className="card__name">{asset.name}</span>
                  <br />
                  <span className="card__meta">
                    {asset.type}
                    {asset.resolutions.length > 0 ? ` · ${asset.resolutions.join(', ')}` : ''}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
