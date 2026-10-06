/** Die KI füllt das offene Profil aus (DEFINITION 13.12): Lesen, Vorschlagen, Speichern, die Ablage. */
import { describe, expect, it } from "vitest"
import { kiProfilLesen, kiProfilVorschlag, vorschlagSpeichern } from "../src/ki-profil"
import { PERSON_PROFIL_FELDER, NIE_OEFFENTLICH, sichtbarkeit } from "../src/person-profil"
import { BLIND_DATE_FELDER } from "../src/blind-date-profil"
import { PROJEKT_PROFIL_FELDER } from "../src/projekt-entwurf"
import { STIFTUNGS_PROFIL_FELDER } from "../src/profil-felder"
import {
  kiAngebotFuer, kiAngebotSetzen, kiAngeboteAbonnieren, kiArbeitSetzen, kiArbeiten, kiPlatz, kiPlatzSetzen,
  kiRufAbonnieren, kiRufen, kiWidgetBereit, kiWidgetBereitSetzen,
} from "../src/ki-angebot"

const LISTEN = { PERSON_PROFIL_FELDER, BLIND_DATE_FELDER, PROJEKT_PROFIL_FELDER, STIFTUNGS_PROFIL_FELDER }

describe("profil_lesen", () => {
  it("nennt jedes Feld der Liste, die das Profil seinem Haken gibt (Regel 1)", () => {
    for (const [name, felder] of Object.entries(LISTEN)) {
      expect(kiProfilLesen(felder, {}).map((f) => f.id), name).toEqual(felder.map((f) => f.id))
    }
  })

  it("gibt Privates ohne Wert hinaus und eingebettete Bilder nie (Regel 4)", () => {
    const daten = {
      displayName: "Ada", bio: "Geheim", telefon: "0170",
      avatarUrl: "data:image/png;base64,AAAA", sichtbar: { bio: "privat", telefon: "kontakte", avatarUrl: "oeffentlich" },
    }
    const f = Object.fromEntries(kiProfilLesen(PERSON_PROFIL_FELDER, daten, { sichtbarkeit }).map((x) => [x.id, x]))
    expect(f.displayName).toMatchObject({ zustand: "belegt", wert: "Ada", sichtbar: "oeffentlich" })
    expect(f.bio.zustand).toBe("privat")
    expect(f.bio).not.toHaveProperty("wert")
    expect(f.telefon).toMatchObject({ zustand: "belegt", wert: "0170" })
    expect(f.avatarUrl.wert).toBe("(eingebettetes Bild)")
    expect(f.kann.zustand).toBe("leer")
    // Ohne Angabe gilt die Vorgabe des Profils: beim Menschen ist alles außer dem Namen nur für ihn.
    expect(kiProfilLesen(PERSON_PROFIL_FELDER, { mail: "a@b.de" }, { sichtbarkeit }).find((x) => x.id === "mail")?.zustand).toBe("privat")
  })

  it("kennzeichnet, was schon vorgeschlagen ist", () => {
    const f = kiProfilLesen(PROJEKT_PROFIL_FELDER, { title: "Werkstatt" }, { vorgeschlagen: new Set(["title"]) })
    expect(f.find((x) => x.id === "title")?.zustand).toBe("vorgeschlagen")
  })
})

describe("profil_ausfuellen", () => {
  it("nimmt bekannte Felder durch die Schleuse, verwirft Unbekanntes sichtbar (Regel 6)", () => {
    const r = kiProfilVorschlag(PROJEKT_PROFIL_FELDER, { title: "Alt", bleibt: 1 }, {
      felder: { title: "  Fahrradwerkstatt  ", gibtsnicht: "x", __proto__: "x", kurz: "" },
    })
    expect(r.arbeit.title).toBe("Fahrradwerkstatt")
    expect(r.arbeit.bleibt).toBe(1)
    expect(r.felder).toEqual(["title"])
    expect(r.bericht.uebernommen).toEqual(["title"])
    expect(r.bericht.verworfen.join(" ")).toContain("gibtsnicht")
    expect(r.bericht.verworfen.join(" ")).toContain("leer")
  })

  it("überschreibt, was der Mensch angefasst hat, nur nach Rückfrage (Regel 3)", () => {
    const angefasst = new Set(["title"])
    const nein = kiProfilVorschlag(PROJEKT_PROFIL_FELDER, { title: "Meins" }, { felder: { title: "KI" } }, { angefasst })
    expect(nein.arbeit.title).toBe("Meins")
    expect(nein.bericht.verworfen[0]).toContain("selbst geändert")
    const ja = kiProfilVorschlag(PROJEKT_PROFIL_FELDER, { title: "Meins" }, { felder: { title: "KI" }, ueberschreiben: ["title"] }, { angefasst })
    expect(ja.arbeit.title).toBe("KI")
  })

  it("leert mit null, nimmt Orte als Punkt, lehnt eingebettete Bilder ab", () => {
    const ortFeld = PROJEKT_PROFIL_FELDER.find((f) => f.form === "ort")
    const bildFeld = PROJEKT_PROFIL_FELDER.find((f) => f.pruefung === "bild")
    const felder: Record<string, unknown> = { title: null }
    if (ortFeld) felder[ortFeld.id] = { lat: 51.3, lng: 9.5 }
    if (bildFeld) felder[bildFeld.id] = "data:image/png;base64,AAAA"
    const r = kiProfilVorschlag(PROJEKT_PROFIL_FELDER, { title: "Weg damit" }, { felder })
    expect("title" in r.arbeit).toBe(false)
    if (ortFeld) expect(r.arbeit[ortFeld.id]).toEqual({ type: "Point", coordinates: [9.5, 51.3] })
    if (bildFeld) expect(r.bericht.verworfen.join(" ")).toContain("nie eingebettet")
  })

  it("setzt Sichtbarkeit nur, wo das Profil sie trägt, das Telefon nie öffentlich", () => {
    const r = kiProfilVorschlag(PERSON_PROFIL_FELDER, {}, { felder: { telefon: "0170" }, sichtbar: { telefon: "oeffentlich", bio: "kontakte", quatsch: "oeffentlich" } }, { sichtbarkeit, nieOeffentlich: NIE_OEFFENTLICH })
    expect(r.arbeit.sichtbar).toEqual({ telefon: "kontakte", bio: "kontakte" })
    expect(r.felder.sort()).toEqual(["bio", "telefon"])
    expect(r.bericht.verworfen.join(" ")).toContain("quatsch")
    const ohne = kiProfilVorschlag(PROJEKT_PROFIL_FELDER, {}, { felder: {}, sichtbar: { title: "privat" } })
    expect(ohne.arbeit.sichtbar).toBeUndefined()
  })

  it("nennt die Kernfelder, die noch leer sind", () => {
    const r = kiProfilVorschlag(PROJEKT_PROFIL_FELDER, {}, { felder: {} })
    expect(r.bericht.noch_leer).toEqual(PROJEKT_PROFIL_FELDER.filter((f) => f.kern).map((f) => f.id))
  })
})

describe("vorschlagSpeichern", () => {
  it("schreibt nur die vorgeschlagenen Felder, alles andere bleibt wie zuletzt gespeichert", () => {
    const basis = { title: "Alt", kurz: "Anderswo geschrieben", eigen: true }
    const arbeit = { title: "Neu", kurz: "Alter Stand der Arbeitskopie" }
    const { data, eintrag } = vorschlagSpeichern(PROJEKT_PROFIL_FELDER, basis, arbeit, ["title"])
    expect(data).toEqual({ title: "Neu", kurz: "Anderswo geschrieben", eigen: true })
    expect(eintrag).toEqual({})
  })

  it("trägt Schlagworte an den Eintrag und Stufen in die Sichtbarkeit", () => {
    const amEintrag = [...PROJEKT_PROFIL_FELDER, ...STIFTUNGS_PROFIL_FELDER].find((f) => f.amEintrag)
    if (amEintrag) {
      const felder = PROJEKT_PROFIL_FELDER.includes(amEintrag) ? PROJEKT_PROFIL_FELDER : STIFTUNGS_PROFIL_FELDER
      const { data, eintrag } = vorschlagSpeichern(felder, { [amEintrag.id]: ["alt"] }, { [amEintrag.id]: ["Holz", "Rad"] }, [amEintrag.id])
      expect(eintrag[amEintrag.id]).toEqual(["Holz", "Rad"])
      expect(amEintrag.id in data).toBe(false)
    }
    const p = vorschlagSpeichern(PERSON_PROFIL_FELDER, { sichtbar: { mail: "privat" } }, { bio: "Hallo", sichtbar: { mail: "privat", bio: "kontakte" } }, ["bio"])
    expect(p.data).toEqual({ bio: "Hallo", sichtbar: { mail: "privat", bio: "kontakte" } })
  })
})

describe("Die Ablage im Browser", () => {
  it("hält Arbeiten, Platz, Bereitschaft und Ruf, und meldet jede Änderung", () => {
    let zaehler = 0
    const ab = kiAngeboteAbonnieren(() => { zaehler++ })
    kiArbeitSetzen("trackforge", { text: "Räumt auf", nr: 1, gesamt: 5 })
    const liste = kiArbeiten()
    expect(liste).toEqual([{ modul: "trackforge", arbeit: { text: "Räumt auf", nr: 1, gesamt: 5 } }])
    kiArbeitSetzen("trackforge", { text: "Räumt auf", nr: 1, gesamt: 5 })
    expect(kiArbeiten()).toBe(liste)
    kiArbeitSetzen("trackforge", null)
    expect(kiArbeiten()).toEqual([])
    const el = {}
    kiPlatzSetzen(el)
    expect(kiPlatz()).toBe(el)
    kiPlatzSetzen(null)
    kiWidgetBereitSetzen(true)
    expect(kiWidgetBereit()).toBe(true)
    kiWidgetBereitSetzen(false)
    expect(zaehler).toBe(6)
    ab()
    let gerufen = 0
    const r = kiRufAbonnieren(() => { gerufen++ })
    kiRufen()
    r()
    kiRufen()
    expect(gerufen).toBe(1)
  })

  it("legt das Profil-Angebot neben das des Moduls", () => {
    const a = { modul: "Profil", kontext: "", beispiele: [], werkzeuge: [] }
    kiAngebotSetzen("profil", a)
    expect(kiAngebotFuer("profil")).toBe(a)
    kiAngebotSetzen("profil", null)
    expect(kiAngebotFuer("profil")).toBeNull()
  })
})
