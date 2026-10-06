// Die KI als Widget (DEFINITION 13.11, docs/TESTPLAN.md F7): über TrackForge
// geöffnet, arbeitet sie mit deren Werkzeugen. Der Browser führt sie aus; vor dem
// Aufräumen fragt das Fenster. KI-Dienst und Werkstatt sind nachgebildet.
import { test, expect, type Page } from "@playwright/test"

const NETZ = "30455be1-a5f9-465d-8d19-a72dd8da2d83"

async function dazunehmen(page: Page, reiter: "Module" | "Widgets", name: string) {
  await page.locator('header button[aria-haspopup="menu"], nav button[aria-haspopup="menu"]').first().click()
  await page.getByRole("menu").first().getByRole("button", { name: "trustdonation bearbeiten" }).click()
  await page.getByRole("dialog").getByText("Erweiterungen", { exact: true }).first().click()
  await page.getByRole("button", { name: "Alle Erweiterungen ansehen" }).click()
  await page.getByRole("button", { name: reiter, exact: true }).click()
  await page.getByRole("tab", { name: /^Beta/ }).click()
  await page.getByRole("button", { name: `${name} in den Space nehmen` }).click()
  await expect(page.getByRole("button", { name: `${name} aus dem Space nehmen` })).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Schliessen", exact: true }).click()
}

const zeile = (e: unknown) => `data: ${JSON.stringify(e)}\n\n`

test.describe("F7. Die KI als Widget", () => {
  test("arbeitet mit den Werkzeugen von TrackForge und fragt vor dem Aufräumen", async ({ page }) => {
    const ergebnisse: Record<string, unknown>[] = []
    let laufGestartet = ""
    let angebot: { modul?: string; werkzeuge?: { name: string }[] } = {}

    await page.route("http://127.0.0.1:8765/**", async (route) => {
      const url = route.request().url()
      const angaben = route.request().postDataJSON?.() ?? {}
      const kopf = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: kopf })
      if (url.endsWith("/gesundheit")) return route.fulfill({ headers: kopf, json: { name: "Werkstatt", version: "0.1.0", werkzeuge: [] } })
      if (url.endsWith("/werkzeug/ordner")) return route.fulfill({ headers: kopf, json: { pfad: "", tracks: 0, unterordner: [] } })
      if (url.endsWith("/werkzeug/bestand")) return route.fulfill({ headers: kopf, json: { pfad: angaben.pfad, tracks: 55, ohne_cover: 2 } })
      if (url.endsWith("/werkzeug/lauf/strom")) {
        laufGestartet = angaben.pfad
        return route.fulfill({ headers: kopf, body: JSON.stringify({ ergebnis: { pfad: angaben.pfad, ziel: "D:\\Beat (432 Hz)", tracks: 55, doppel: 0, pruefung: { pfad: "", tracks: [], luecken: {} } } }) + "\n" })
      }
      return route.fulfill({ status: 422, headers: kopf, body: "?" })
    })
    await page.route("https://trustdonation.org/ki**", async (route) => {
      const kopf = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: kopf })
      if (route.request().url().endsWith("/ergebnis")) {
        ergebnisse.push(route.request().postDataJSON())
        return route.fulfill({ status: 204, headers: kopf })
      }
      angebot = route.request().postDataJSON().angebot
      return route.fulfill({
        headers: { ...kopf, "Content-Type": "text/event-stream" },
        body: [
          { typ: "gespraech", id: "g1" },
          { typ: "schritt", werkzeug: "bestand", titel: "Zählt die Tracks" },
          { typ: "aufruf", id: "a1", werkzeug: "bestand", angaben: { pfad: "D:\\Beat" } },
          { typ: "schritt", werkzeug: "lauf", titel: "Startet das Aufräumen" },
          { typ: "aufruf", id: "a2", werkzeug: "lauf", angaben: { pfad: "D:\\Beat" } },
          { typ: "text", text: "Beat hat 55 Tracks, zwei ohne Cover. Ich räume auf." },
          { typ: "fertig" },
        ].map(zeile).join(""),
      })
    })

    await page.goto(`/${NETZ}/feed?connector=local`)
    await expect(page.getByRole("button", { expanded: false }).first()).toBeVisible({ timeout: 30_000 })
    await page.evaluate(() => localStorage.setItem("td-ki-zugang", "probe"))
    const beispiele = page.getByRole("complementary", { name: "Beispielwelt" }).getByRole("button", { name: "Beispiele ansehen" })
    await beispiele.waitFor({ state: "visible", timeout: 5_000 }).then(() => beispiele.click(), () => undefined)
    await dazunehmen(page, "Module", "TrackForge")
    await dazunehmen(page, "Widgets", "KI")

    await page.goto(`/${NETZ}/trackforge?connector=local`)
    await page.getByRole("button", { name: "KI öffnen" }).click()
    const fenster = page.getByRole("region", { name: "KI" })
    await expect(fenster.getByText("Arbeitet mit: TrackForge")).toBeVisible()
    await fenster.getByRole("textbox", { name: "Nachricht an die KI" }).fill("Räum mir Beat auf.")
    await fenster.getByRole("button", { name: "Senden" }).click()

    const frage = fenster.getByRole("alertdialog", { name: "Die KI fragt" })
    await expect(frage).toContainText("„Beat (432 Hz)“")
    expect(laufGestartet).toBe("")
    await frage.getByRole("button", { name: "Erlauben" }).click()
    await expect(fenster.getByText("Beat hat 55 Tracks, zwei ohne Cover.")).toBeVisible()

    expect(angebot.modul).toBe("TrackForge")
    expect(angebot.werkzeuge?.map((w) => w.name)).toContain("lauf")
    expect(ergebnisse[0]).toEqual({ gespraech: "g1", id: "a1", ergebnis: { pfad: "D:\\Beat", tracks: 55, ohne_cover: 2 } })
    expect(ergebnisse[1]).toMatchObject({ gespraech: "g1", id: "a2", ergebnis: { gestartet: "D:\\Beat" } })
    await expect.poll(() => laufGestartet).toBe("D:\\Beat")
  })

  test("füllt das offene Profil aus; gespeichert wird erst mit dem Klick (DEFINITION 13.12)", async ({ page }) => {
    let angebot: { modul?: string; werkzeuge?: { name: string }[] } = {}
    const ergebnisse: Record<string, unknown>[] = []
    await page.route("https://trustdonation.org/ki**", async (route) => {
      const kopf = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: kopf })
      if (route.request().url().endsWith("/ergebnis")) {
        ergebnisse.push(route.request().postDataJSON())
        return route.fulfill({ status: 204, headers: kopf })
      }
      angebot = route.request().postDataJSON().angebot
      return route.fulfill({
        headers: { ...kopf, "Content-Type": "text/event-stream" },
        body: [
          { typ: "gespraech", id: "g2" },
          { typ: "aufruf", id: "b1", werkzeug: "profil_lesen", angaben: {} },
          { typ: "aufruf", id: "b2", werkzeug: "profil_ausfuellen", angaben: { felder: { kurz: "Draußen lernen, mitten in der Nordstadt." } } },
          { typ: "text", text: "Ich habe den Satz eingetragen. Speichern kannst du unten." },
          { typ: "fertig" },
        ].map(zeile).join(""),
      })
    })

    await page.goto(`/${NETZ}/feed?connector=local`)
    await expect(page.getByRole("button", { expanded: false }).first()).toBeVisible({ timeout: 30_000 })
    await page.evaluate(() => localStorage.setItem("td-ki-zugang", "probe"))
    const beispiele = page.getByRole("complementary", { name: "Beispielwelt" }).getByRole("button", { name: "Beispiele ansehen" })
    await beispiele.waitFor({ state: "visible", timeout: 5_000 }).then(() => beispiele.click(), () => undefined)
    await dazunehmen(page, "Widgets", "KI")

    await page.getByText("Grünes Klassenzimmer Nordstadt").first().click()
    await page.getByRole("button", { name: "Ganzes Profil öffnen" }).first().click()
    const profil = page.getByRole("dialog").filter({ has: page.getByRole("button", { name: "Mit KI ausfüllen" }) })
    await profil.getByRole("button", { name: "Mit KI ausfüllen" }).click()

    // Das Fenster dockt im Profil an und nimmt dort Eingaben an.
    const fenster = profil.getByRole("region", { name: "KI" })
    await expect(fenster.getByText("Arbeitet mit: Profil „Grünes Klassenzimmer Nordstadt“")).toBeVisible()
    await fenster.getByRole("textbox", { name: "Nachricht an die KI" }).fill("Schreib den ersten Satz neu.")
    await fenster.getByRole("button", { name: "Senden" }).click()
    await expect(fenster.getByText("Ich habe den Satz eingetragen.")).toBeVisible()

    expect(angebot.werkzeuge?.map((w) => w.name)).toEqual(["profil_lesen", "profil_ausfuellen"])
    const leiste = profil.getByRole("region", { name: "Vorschlag der KI" })
    await expect(leiste).toContainText("1 Angabe von der KI")
    await expect(profil.getByText("Draußen lernen, mitten in der Nordstadt.").first()).toBeVisible()
    await leiste.getByRole("button", { name: "Speichern" }).click()
    await expect(leiste).toHaveCount(0)
    await expect(profil.getByText("Draußen lernen, mitten in der Nordstadt.").first()).toBeVisible()
    expect(ergebnisse.map((e) => e.id)).toEqual(["b1", "b2"])
  })
})
