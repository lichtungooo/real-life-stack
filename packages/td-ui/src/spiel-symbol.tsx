// Ein Symbol des Real Life Game (Abzeichen, Items) aus Antons Symbol-Register.
// Namen und Emoji gehen beide; ein unbekanntes Symbol zeigt den Rückfall.
// Gerendert als <img> über `iconToDataUrl`, nie als eingebettetes SVG.

import { DEFAULT_ICON, iconToDataUrl, resolveIcon } from "@real-life-stack/toolkit"
import { itemStufe, type Item } from "@trustdonation/core"

export function SpielSymbol({ symbol, rueckfall, farbe, className }: { symbol: string; rueckfall: string; farbe: string; className?: string }) {
  const icon = resolveIcon(symbol) ?? resolveIcon(rueckfall) ?? DEFAULT_ICON
  return <img src={iconToDataUrl(icon, farbe)} alt="" className={className} />
}

/** Ein Item im Rahmen in der Farbe seiner Stufe (DEFINITION 14.11). */
export function ItemZeichen({ item, gross }: { item: Item; gross?: boolean }) {
  const stufe = itemStufe(item)
  return (
    <span title={stufe.name} style={{ boxShadow: `0 0 0 2px ${stufe.farbe}` }}
      className={`flex shrink-0 items-center justify-center rounded-xl bg-muted ${gross ? "h-14 w-14" : "h-6 w-6"}`}>
      <SpielSymbol symbol={item.symbol} rueckfall="🎁" farbe="#57534e" className={gross ? "h-8 w-8" : "h-4 w-4"} />
    </span>
  )
}
