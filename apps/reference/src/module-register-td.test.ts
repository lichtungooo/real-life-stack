/**
 * Unsere Schicht im Modul-Register, in unserer eigenen Datei.
 *
 * Antons `module-register.test.ts` prueft seine Regeln. Unsere Regeln stehen
 * hier, weil eine Erwartung von uns in seiner Datei bei jedem Update seiner
 * Tests kollidiert. Das ist der Weg, den `docs/NAEHTE.md` unter D1 als
 * Loesung nennt: zwei getrennte Dateien, eine Quelle je Verantwortung.
 *
 * Geprueft wird die Schicht `trustdonation` aus `module-register.tsx`.
 */

import { describe, it, expect } from "vitest"
import { defaultModuleIds, getModules, resolveSpaceModules } from "@real-life-stack/toolkit"
import "./module-register"

describe("Die Schicht trustdonation", () => {
  /**
   * ⚠ Die Begleitung traegt mit Absicht kein `presents`.
   *
   * `presents` sagt, welches Item-Feld in diese Sicht fuehrt: die Karte
   * nennt `position`, der Kalender `start`. Die Begleitung ist keine Sicht
   * auf ein Feld — sie liest die Items, sie zeigt sie nicht. Wer ihr ein
   * Feld gibt, macht sie zur Karte fuer etwas, das es nicht gibt, und ein
   * Item mit diesem Feld landete dann dort statt in seiner Sicht.
   *
   * Steht als Test, weil `presents` das Feld ist, das am haeufigsten
   * nachtraeglich "zur Sicherheit" ergaenzt wird (DEFINITION Teil 13.2).
   */
  it("⚠ gibt der Begleitung kein presents", () => {
    const begleitung = getModules().find((m) => m.id === "companion")
    expect(begleitung, "das Modul companion fehlt im Register").toBeTruthy()
    expect(begleitung?.presents ?? []).toEqual([])
  })

  it("bringt die Begleitung mit, den Baukasten nicht mehr (01.10.2026)", () => {
    const ids = getModules().map((m) => m.id)
    expect(ids, "companion fehlt im Register").toContain("companion")
    expect(ids).not.toContain("baukasten")
  })

  /**
   * Das Gamification Dashboard des Real Life Game (DEFINITION 14.12): ein Modul, das der
   * Space unter Erweiterungen dazunimmt. Nicht von selbst an, ohne
   * `presents` (es liest Quests, es ist keine Sicht auf ein Feld), mit
   * Fläche und mit Eintrag im Verzeichnis.
   */
  it("bringt das Gamification Dashboard mit: nicht von selbst an, ohne presents, mit Fläche", () => {
    const dashboard = getModules().find((m) => m.id === "gamification-dashboard")
    expect(dashboard, "das Modul gamification-dashboard fehlt im Register").toBeTruthy()
    // Es gibt verschiedene Dashboards; dieses heißt nie nur „Dashboard“ (Timo, 04.10.2026).
    expect(dashboard?.label).toBe("Gamification Dashboard")
    expect(getModules().map((m) => m.id)).not.toContain("dashboard")
    expect(dashboard?.enabledByDefault ?? false).toBe(false)
    expect(dashboard?.presents ?? []).toEqual([])
    expect(dashboard?.view).toBeTruthy()
    expect(defaultModuleIds()).not.toContain("gamification-dashboard")
  })

  /**
   * TrackForge (DEFINITION 15.1, Name von Timo am 05.10.2026): randlos, nicht von selbst an,
   * ohne `presents` (sie ist keine Sicht auf Items), mit Fläche.
   */
  it("bringt TrackForge mit: randlos, nicht von selbst an, ohne presents, mit Fläche", () => {
    const werkstatt = getModules().find((m) => m.id === "trackforge")
    expect(werkstatt, "das Modul trackforge fehlt im Register").toBeTruthy()
    expect(werkstatt?.label).toBe("TrackForge")
    expect(werkstatt?.enabledByDefault ?? false).toBe(false)
    expect(werkstatt?.fill).toBe("bleed")
    expect(werkstatt?.presents ?? []).toEqual([])
    expect(werkstatt?.view).toBeTruthy()
    expect(defaultModuleIds()).not.toContain("trackforge")
  })

  /**
   * TaxForge (DEFINITION 16.1, Name von Timo am 07.10.2026): randlos, nicht von selbst an,
   * ohne `presents` (in der ersten Fassung keine Sicht auf Items), mit Fläche.
   */
  it("bringt TaxForge mit: randlos, nicht von selbst an, ohne presents, mit Fläche", () => {
    const steuer = getModules().find((m) => m.id === "taxforge")
    expect(steuer, "das Modul taxforge fehlt im Register").toBeTruthy()
    expect(steuer?.label).toBe("TaxForge")
    expect(steuer?.enabledByDefault ?? false).toBe(false)
    expect(steuer?.fill).toBe("bleed")
    expect(steuer?.presents ?? []).toEqual([])
    expect(steuer?.view).toBeTruthy()
    expect(defaultModuleIds()).not.toContain("taxforge")
  })

  /**
   * ⚠ Das Profil ist eine Komponente, kein Modul.
   *
   * Timo am 20.09.2026: *"Es sollte nicht oben in diesem Header-Bereich
   * auftauchen als Profil, sondern rechts."* Ein Reiter ist eine
   * Arbeitsflaeche; ein Profil ist die Identitaetskarte dessen, mit dem man
   * es zu tun hat. Es erscheint im Panel (`views/profil-panel.tsx`), auf der
   * Karte, auf einer Landingpage und in einer Liste (docs/13-profil.md).
   *
   * Steht als Test, weil ein Eintrag im Register zwei Zeilen kostet und die
   * Einordnung still umdreht.
   */
  it("⚠ fuehrt das Profil nicht als Modul", () => {
    const ids = getModules().map((m) => m.id)
    expect(ids, "das Profil gehoert ins Panel, nicht in die Reiterleiste").not.toContain("profil")
  })
})

describe("Die Grundausstattung eines Space", () => {
  /**
   * Timo, 30.09.2026: Im Login trug jeder Space ohne eigene Liste alle zehn
   * Module. Die Grundausstattung ist Feed, Kalender, Karte, dazu das Video;
   * alles andere waehlt man im Zahnrad dazu. Zusammen mit der Naht
   * A-Grundausstattung (`resolveSpaceModules`) gilt sie auch fuer die
   * Uebersicht.
   */
  it("ist Feed, Kalender, Karte und Video", () => {
    expect(defaultModuleIds()).toEqual(["feed", "calendar", "map", "video"])
    expect(resolveSpaceModules(undefined)).toEqual(["feed", "calendar", "map", "video"])
  })

  it("Kanban bleibt im Register und laesst sich dazunehmen", () => {
    expect(getModules().map((m) => m.id)).toContain("kanban")
  })
})
