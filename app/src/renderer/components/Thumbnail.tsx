import { useState } from 'react'

interface Props {
  assetId: string
  /** プレースホルダーの地色に使う平均色。 */
  averageColor: string
  thumbnailUrl: (id: string) => string
  className?: string
}

/**
 * サムネイル。無ければプレースホルダーを出す。
 *
 * サムネイルの有無はAPIに問い合わせず、`<img>` の読み込み失敗で判断する。
 * 失敗はURLごとに覚える。同期でURLが変わったら、作られたサムネイルを読み直す。
 */
export function Thumbnail({
  assetId,
  averageColor,
  thumbnailUrl,
  className = 'card__image',
}: Props): React.JSX.Element {
  const src = thumbnailUrl(assetId)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (failedSrc === src) {
    return (
      <div
        className="card__placeholder"
        style={{ background: averageColor || 'var(--panel-2)' }}
        aria-hidden="true"
      >
        no preview
      </div>
    )
  }
  return (
    <img
      className={className}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  )
}
