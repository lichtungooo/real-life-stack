// Der Knopf „Mein Blind Date“ (DEFINITION 9.2.1, freigegeben von Timo am
// 04.10.2026): Im Space, der die Komponente Blind Date führt, legt er das
// eigene Profil an oder öffnet es. Eins je Mensch und Space; das Profil ist
// ein `person`-Eintrag im Space, damit die Mitglieder es sehen.

import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { HeartHandshake, Loader2 } from "lucide-react"
import { Button, useConnector, useCurrentUser, useGroups, useItems } from "@real-life-stack/toolkit"
import { hasGroupScope, isWritable } from "@real-life-stack/data-interface"
import { BLIND_DATE, komponenteAktiv, meinBlindDate, neuesBlindDate } from "@trustdonation/core"

/** Der Pfad zum eigenen Profil, gleich zum Bearbeiten geöffnet. */
export function blindDatePfad(spaceId: string, itemId: string): string {
  return `/${spaceId}/map/${itemId}?bd=bearbeiten`
}

export function MeinBlindDateKnopf() {
  const { scope } = useParams()
  const connector = useConnector()
  const navigate = useNavigate()
  const { data: groups } = useGroups()
  const { data: ich } = useCurrentUser()
  // Erst nach dem Laden entscheiden, sonst legt ein früher Klick ein zweites Profil an (Kimi, 04.10.2026).
  const { data: personen, isLoading: laedt } = useItems(ich?.id ? { type: "person", createdBy: ich.id } : { type: "__keins__" })
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const group = scope ? (groups ?? []).find((g) => g.id === scope) : undefined
  if (!group || !ich?.id || !isWritable(connector)) return null
  if (!komponenteAktiv(group.data as Record<string, unknown> | undefined, BLIND_DATE)) return null

  const eigenes = meinBlindDate(personen, ich.id)
  const los = async () => {
    if (laedt) return
    if (eigenes) { navigate(blindDatePfad(group.id, eigenes.id)); return }
    setLaeuft(true)
    setFehler(null)
    try {
      const eingabe = { type: "person", createdBy: ich.id, data: neuesBlindDate(ich.displayName) }
      // Ohne Zusage `groupScope` legt der Connector im geöffneten Space an,
      // und das ist dieser: Der Knopf steht nur hier (Spec 02, Regel 6).
      const neu = hasGroupScope(connector)
        ? await connector.createItem(eingabe, { group: group.id })
        : await connector.createItem(eingabe)
      if (neu?.id) navigate(blindDatePfad(group.id, neu.id))
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Das Profil ließ sich nicht anlegen.")
    } finally {
      setLaeuft(false)
    }
  }
  return (
    <span className="relative inline-flex">
      <Button variant="ghost" size="sm" onClick={() => void los()} disabled={laeuft || laedt}
        title={fehler ?? (eigenes ? "Dein Blind-Date-Profil öffnen" : "Dein Blind-Date-Profil anlegen")}
        className="h-9 gap-1.5 rounded-full px-3 text-rose-700 hover:text-rose-800 dark:text-rose-300">
        {laeuft || laedt ? <Loader2 className="h-4 w-4 animate-spin" /> : <HeartHandshake className="h-4 w-4" />}
        <span className="hidden sm:inline">Mein Blind Date</span>
      </Button>
      {fehler && (
        <span role="alert" className="absolute right-0 top-full z-50 mt-1 w-64 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-900 shadow-lg ring-1 ring-rose-200 dark:bg-rose-950 dark:text-rose-100 dark:ring-rose-800">
          {fehler}
        </span>
      )}
    </span>
  )
}
