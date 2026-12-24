/** タイプの表示名。カテゴリツリーのルートとグリッドの見出しで共通に使う。表示専用。 */
const TYPE_LABELS: Record<string, string> = {
  '3d': '3D Assets',
  '3dplant': '3D Plants',
  surface: 'Surfaces',
}

/** 表示名。知らないタイプはそのまま返す。 */
export function typeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type
}
