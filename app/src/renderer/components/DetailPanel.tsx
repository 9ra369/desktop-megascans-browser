import type { AssetDetail } from '../../shared/types'
import { Thumbnail } from './Thumbnail'
import { CloseIcon, FolderIcon } from './icons'

interface Props {
  asset: AssetDetail
  thumbnailUrl: (id: string) => string
  onOpenFolder: (relDir: string) => void
  onClose: () => void
}

function metaText(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(metaText).join(', ')
  }
  if (typeof value === 'object' && value !== null) {
    return JSON.stringify(value)
  }
  return String(value)
}

export function DetailPanel({
  asset,
  thumbnailUrl,
  onOpenFolder,
  onClose,
}: Props): React.JSX.Element {
  return (
    <aside className="detail" aria-label="Details">
      <div className="detail__scroll">
        <div className="detail__media">
          <Thumbnail
            assetId={asset.id}
            averageColor={asset.average_color}
            thumbnailUrl={thumbnailUrl}
            className="detail__image"
          />
          <button
            type="button"
            className="icon-button detail__close"
            onClick={onClose}
            aria-label="Close"
            title="Close"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        <div className="detail__head">
          <h2 className="detail__name">{asset.name}</h2>
          <p className="detail__sub">
            <span>{asset.type}</span>
            <span className="detail__id">{asset.id}</span>
          </p>
        </div>

        <section className="detail__section">
          <h3 className="detail__heading">Details</h3>
          <dl>
            <dt>Resolutions</dt>
            <dd>{asset.resolutions.length > 0 ? asset.resolutions.join(', ') : '—'}</dd>
            {Object.entries(asset.meta).map(([key, value]) => (
              <div key={key} style={{ display: 'contents' }}>
                <dt>{key}</dt>
                <dd>{metaText(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <footer className="detail__actions">
        <button
          type="button"
          className="primary-button"
          onClick={() => onOpenFolder(asset.rel_dir)}
        >
          <FolderIcon size={15} />
          Open folder
        </button>
      </footer>
    </aside>
  )
}
