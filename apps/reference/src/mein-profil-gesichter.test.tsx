// @vitest-environment jsdom
/**
 * Ein Mensch, ein Profil, viele Gesichter (DEFINITION 9.3): Reiter im eigenen
 * Profil; der Reiter Blind Date legt beim ersten Speichern den Eintrag im
 * Space mit der Komponente an und ändert ihn danach, statt einen zweiten
 * anzulegen.
 */
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { DataInterface, Group, Item } from "@real-life-stack/data-interface"
import { MeinProfil } from "./views/mein-profil"
// Vorab geladen: Das Panel lädt sie nach, im Test dauert das erste Laden lange.
import "@trustdonation/ui/person-profil"
import "@trustdonation/ui/blind-date"
import "./views/mein-profil-ansicht"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const wurzeln: Root[] = []
afterEach(() => { act(() => { wurzeln.forEach((w) => w.unmount()) }); wurzeln.length = 0; document.body.innerHTML = "" })

function beobachtbar<T>(wert: T) {
  const hoerer = new Set<(w: T) => void>()
  return { current: wert, subscribe: (f: (w: T) => void) => { hoerer.add(f); return () => hoerer.delete(f) }, setzen(w: T) { this.current = w; hoerer.forEach((f) => f(w)) } }
}

function fakeConnector(groups: Group[]) {
  const personen = beobachtbar<Item[]>([])
  const c = {
    groupScope: true as const,
    getPersonalGroupId: () => "persoenlich",
    observeGroups: () => beobachtbar(groups),
    getGroups: async () => groups,
    getMembers: async () => [],
    getCurrentGroup: () => null,
    observeCurrentGroup: () => beobachtbar(null),
    setCurrentGroup: () => {},
    createGroup: async () => groups[0]!,
    observeItem: () => beobachtbar<Item | null>(null),
    observe: vi.fn(() => personen),
    createItem: vi.fn(async (i: Partial<Item>) => {
      const neu = { ...i, id: "bd-1", createdAt: "2026-10-04T00:00:00.000Z" } as Item
      return neu
    }),
    updateItem: vi.fn(async () => ({})),
  }
  return { c: c as unknown as DataInterface, roh: c }
}

const knopf = (name: string) => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === name || b.getAttribute("aria-label") === name)

async function zeigen(connector: DataInterface) {
  const ort = document.createElement("div")
  document.body.appendChild(ort)
  const w = createRoot(ort)
  wurzeln.push(w)
  await act(async () => {
    w.render(<MeinProfil connector={connector} persoenlich="persoenlich" ich={{ id: "mensch-ich", displayName: "Timo Martin" }} bio="" offen onOffen={() => {}} profilLink="https://x.org" />)
  })
  // Nachgeladene Ansichten: warten, bis das Profil steht.
  for (let i = 0; i < 200 && !knopf("Schließen"); i++) await act(async () => { await new Promise((r) => setTimeout(r, 50)) })
  for (let i = 0; i < 40 && !knopf("Blind Date"); i++) await act(async () => { await new Promise((r) => setTimeout(r, 50)) })
}

describe("Profil-Gesichter (DEFINITION 9.3)", { timeout: 30_000 }, () => {
  it("ohne Space mit Blind Date gibt es keinen Reiter", async () => {
    const { c } = fakeConnector([{ id: "g1", name: "trustdonation", data: { komponenten: ["real-life-profil"] } } as unknown as Group])
    await zeigen(c)
    expect(knopf("Schließen")).toBeDefined()
    expect(knopf("Blind Date")).toBeUndefined()
  })

  it("Reiter Blind Date: erstes Speichern legt im Space an, das zweite ändert", async () => {
    const { c, roh } = fakeConnector([{ id: "bd-space", name: "Blind Date", data: { komponenten: ["blind-date"] } } as unknown as Group])
    await zeigen(c)
    await act(async () => { knopf("Blind Date")!.click() })
    for (let i = 0; i < 200 && !knopf("Profil bearbeiten"); i++) await act(async () => { await new Promise((r) => setTimeout(r, 50)) })
    expect(document.body.textContent).toContain("Timo")
    await act(async () => { knopf("Profil bearbeiten")!.click() })
    await act(async () => { knopf("Kopf bearbeiten")!.click() })
    await act(async () => { knopf("Speichern")!.click() })
    await act(async () => { await new Promise((r) => setTimeout(r, 10)) })
    expect(roh.createItem).toHaveBeenCalledTimes(1)
    const [eingabe, ziel] = roh.createItem.mock.calls[0] as unknown as [Partial<Item>, { group: string }]
    expect(ziel.group).toBe("bd-space")
    expect(eingabe.type).toBe("person")
    expect((eingabe.data as Record<string, unknown>).rufname).toBe("Timo")
    await act(async () => { knopf("Kopf bearbeiten")!.click() })
    await act(async () => { knopf("Speichern")!.click() })
    await act(async () => { await new Promise((r) => setTimeout(r, 10)) })
    expect(roh.createItem).toHaveBeenCalledTimes(1)
    expect(roh.updateItem).toHaveBeenCalledTimes(1)
    expect((roh.updateItem.mock.calls[0] as unknown as [string])[0]).toBe("bd-1")
  })
})
