import { useCallback, useEffect, useRef, useState } from 'react'

import { ASSET_TYPES, type AssetDetail, type AssetListItem, type CategoryItem, type SyncStatus } from '../shared/types'
import { ApiClient } from './api'
import { AssetGrid } from './components/AssetGrid'
import { CategoryPanel } from './components/CategoryPanel'
import { DetailPanel } from './components/DetailPanel'
import { SetupScreen } from './components/SetupScreen'
import { BrandIcon, RefreshIcon, SearchIcon } from './components/icons'
import { syncLabel } from './syncLabel'

/** 検索の打鍵をまとめる待ち時間。 */
const SEARCH_DEBOUNCE_MS = 200
/** `/sync/status` を見にいく間隔。 */
const SYNC_POLL_MS = 700
/** 一覧の取得件数。APIの上限と同じ。これを超える分は表示しない。 */
const PAGE_SIZE = 2000

type Phase = 'connecting' | 'setup' | 'ready' | 'failed'

export function App(): React.JSX.Element {
  const [client, setClient] = useState<ApiClient | null>(null)
  const [phase, setPhase] = useState<Phase>('connecting')
  const [fatal, setFatal] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [assetType, setAssetType] = useState('')
  const [category, setCategory] = useState<string | null>(null)

  const [assets, setAssets] = useState<readonly AssetListItem[]>([])
  const [total, setTotal] = useState(0)
  const [categories, setCategories] = useState<readonly CategoryItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<AssetDetail | null>(null)
  const [sync, setSync] = useState<SyncStatus | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  /** 同期でアセットが追加・更新されるたびに上げ、サムネイルを読み直させる。 */
  const [thumbnailVersion, setThumbnailVersion] = useState(0)

  const syncedOnce = useRef(false)

  // 起動：接続情報を受け取り、Downloadedの場所が未設定なら初回設定を出す。
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const connection = await window.desktop.getConnection()
        const api = new ApiClient(connection)
        const settings = await api.getSettings()
        if (cancelled) {
          return
        }
        setClient(api)
        setPhase(settings.configured ? 'ready' : 'setup')
      } catch (error) {
        if (!cancelled) {
          setFatal(error instanceof Error ? error.message : String(error))
          setPhase('failed')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  const reload = useCallback(async (): Promise<void> => {
    if (client === null) {
      return
    }
    try {
      const [list, tree] = await Promise.all([
        client.listAssets({
          q: debounced,
          type: assetType,
          category: category ?? '',
          limit: PAGE_SIZE,
        }),
        client.listCategories(),
      ])
      setAssets(list.items)
      setTotal(list.total)
      setCategories(tree.items)
      setListError(null)
    } catch (error) {
      setListError(error instanceof Error ? error.message : String(error))
    }
  }, [client, debounced, assetType, category])

  // DBの一覧を先に表示する。
  useEffect(() => {
    if (phase === 'ready') {
      void reload()
    }
  }, [phase, reload])

  const startSync = useCallback(async (): Promise<void> => {
    if (client === null) {
      return
    }
    try {
      await client.startSync()
      setSync(await client.getSyncStatus())
    } catch (error) {
      setListError(error instanceof Error ? error.message : String(error))
    }
  }, [client])

  // 表示したあとに裏で同期を始める。
  useEffect(() => {
    if (phase === 'ready' && client !== null && !syncedOnce.current) {
      syncedOnce.current = true
      void startSync()
    }
  }, [phase, client, startSync])

  // 同期中は状態をポーリングし、終わったら一覧を取り直す。
  useEffect(() => {
    if (client === null || sync === null || !sync.running) {
      return
    }
    const timer = setInterval(() => {
      void (async () => {
        const next = await client.getSyncStatus()
        setSync(next)
        if (!next.running) {
          if (next.added + next.updated > 0) {
            setThumbnailVersion((version) => version + 1)
          }
          await reload()
        }
      })()
    }, SYNC_POLL_MS)
    return () => clearInterval(timer)
  }, [client, sync, reload])

  // 選んだアセットの詳細を取る。
  useEffect(() => {
    if (client === null || selectedId === null) {
      setDetail(null)
      return
    }
    let cancelled = false
    void client
      .getAsset(selectedId)
      .then((asset) => {
        if (!cancelled) {
          setDetail(asset)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetail(null)
        }
      })
    return () => {
      cancelled = true
    }
  }, [client, selectedId])

  const openFolder = useCallback((relDir: string): void => {
    void window.desktop.openAssetFolder(relDir)
  }, [])

  if (phase === 'connecting') {
    return (
      <div className="center">
        <p className="muted">Connecting to the local server…</p>
      </div>
    )
  }

  if (phase === 'failed') {
    return (
      <div className="center">
        <div className="setup">
          <h1>Could not start</h1>
          <p className="error">{fatal}</p>
        </div>
      </div>
    )
  }

  if (phase === 'setup' || client === null) {
    return (
      <SetupScreen
        initialPath={null}
        onSave={async (downloadedPath) => {
          if (client === null) {
            return
          }
          await client.setDownloadedPath(downloadedPath)
          setPhase('ready')
        }}
      />
    )
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="brand">
          <span className="brand__mark">
            <BrandIcon size={18} />
          </span>
          <span className="brand__name">
            Megascans
            <br />
            Browser
          </span>
        </h1>
        <CategoryPanel
          items={categories}
          total={total}
          selected={category}
          onSelect={setCategory}
        />
      </aside>

      <div className="workspace">
        <header className="topbar">
          <label className="search">
            <SearchIcon size={16} />
            <input
              className="search__input"
              type="search"
              placeholder="Search by name, tag or category"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search"
            />
          </label>
          <button
            type="button"
            className={`icon-button${sync?.running === true ? ' icon-button--spinning' : ''}`}
            onClick={() => void startSync()}
            disabled={sync?.running === true}
            aria-label="Rescan"
            title="Rescan"
          >
            <RefreshIcon size={18} />
          </button>
        </header>

        <div className="filters">
          <select
            className="filter"
            value={assetType}
            onChange={(event) => setAssetType(event.target.value)}
            aria-label="Type"
          >
            <option value="">All Types</option>
            {ASSET_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <span className="filters__status">{syncLabel(sync, total)}</span>
        </div>

        <div className={`workspace__body${detail === null ? '' : ' workspace__body--with-detail'}`}>
          <main style={{ minHeight: 0, display: 'grid', gridTemplateRows: 'auto 1fr' }}>
            {listError === null ? null : <p className="error" style={{ margin: '8px 14px' }}>{listError}</p>}
            {sync?.state === 'error' && sync.error !== null ? (
              <p className="error" style={{ margin: '8px 14px' }}>
                Sync failed: {sync.error}
              </p>
            ) : null}
            <AssetGrid
              items={assets}
              selectedId={selectedId}
              thumbnailUrl={(id) => client.thumbnailUrl(id, thumbnailVersion)}
              onSelect={setSelectedId}
              onOpenFolder={openFolder}
            />
          </main>
          {detail === null ? null : (
            <DetailPanel
              asset={detail}
              thumbnailUrl={(id) => client.thumbnailUrl(id, thumbnailVersion)}
              onOpenFolder={openFolder}
              onClose={() => setSelectedId(null)}
            />
          )}
        </div>
      </div>
    </div>
  )
}
