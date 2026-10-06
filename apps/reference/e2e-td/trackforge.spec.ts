// TrackForge (DEFINITION Teil 15, Maske nach 15.2 in der zweiten Fassung, docs/TESTPLAN.md F6):
// unter Erweiterungen dazunehmen; ohne Dienst steht der Weg zum Start, mit Dienst öffnet die
// Maske den Musikordner, das Rezept steht als Häkchen, die Liste zeigt alt und neu, der Knopf
// schreibt und führt ins Ergebnis. Der Dienst ist nachgebildet, damit der Durchgang auf jedem
// Rechner läuft.
import { test, expect, type Page, type Route } from "@playwright/test"

const NETZ = "30455be1-a5f9-465d-8d19-a72dd8da2d83"
const DIENST = "http://127.0.0.1:8765"

async function dazunehmen(page: Page) {
  await page.locator('header button[aria-haspopup="menu"], nav button[aria-haspopup="menu"]').first().click()
  await page.getByRole("menu").first().getByRole("button", { name: "trustdonation bearbeiten" }).click()
  await page.getByRole("dialog").getByText("Erweiterungen", { exact: true }).first().click()
  await page.getByRole("button", { name: "Alle Erweiterungen ansehen" }).click()
  await page.getByRole("button", { name: "Module", exact: true }).click()
  await page.getByRole("tab", { name: /^Beta/ }).click()
  await page.getByRole("button", { name: "TrackForge in den Space nehmen" }).click()
  await expect(page.getByRole("button", { name: "TrackForge aus dem Space nehmen" })).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Schliessen", exact: true }).click()
}

const REZEPT = [
  { id: "klarnamen", titel: "Klarnamen", satz: "„Interpret - Titel“.", immer: true },
  { id: "hz432", titel: "432 Hz", satz: "Tonhöhe und Tempo auf 432 Hz.", vorgabe: true },
  { id: "cover", titel: "Cover", satz: "Das richtige Cover.", vorgabe: true },
  { id: "stil_jahr", titel: "Stil und Jahr", satz: "Stil als „Stil / Stil“.", vorgabe: true },
  { id: "bpm", titel: "BPM", satz: "Tempo messen.", vorgabe: false },
]
const ZIEL = {
  pfad: "D:\\Beat (432 Hz)", luecken: {},
  tracks: [{ datei: "Moby - Porcelain.mp3", interpret: "Moby", titel: "Porcelain", jahr: 1999, stil: "Downtempo / Ambient", cover_px: 1400, in_432: true }],
}

async function nachgebildeterDienst(route: Route) {
  const url = route.request().url()
  const a = route.request().postDataJSON?.() ?? {}
  const kopf = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST" }
  const json = (body: unknown) => route.fulfill({ status: 200, contentType: "application/json", headers: kopf, body: JSON.stringify(body) })
  if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: kopf })
  if (url.endsWith("/gesundheit")) return json({ name: "Track-Forge Werkstatt", version: "0.1.0", werkzeuge: [] })
  if (url.endsWith("/werkzeug/zustand")) return json({ version: "0.1.0", rezept: REZEPT, discogs: true, soulseek: false, ffmpeg: true, bpm_messung: true, korrekturliste: "D:\\k.csv", musikordner: "D:\\Beat" })
  if (url.endsWith("/werkzeug/ordner")) return json({ pfad: a.pfad, tracks: a.pfad ? 1 : 0, unterordner: a.pfad ? [] : [{ name: "D:", pfad: "D:\\", hat_unterordner: true, tracks: 0 }] })
  if (url.endsWith("/werkzeug/pruefung")) {
    if (String(a.pfad).endsWith("(432 Hz)")) return json(ZIEL)
    return json({ pfad: a.pfad, luecken: {}, tracks: [{ datei: "01_moby_porcelain.mp3", interpret: "", titel: "", jahr: 0, stil: "", cover_px: 0, in_432: false }] })
  }
  if (url.endsWith("/werkzeug/vorschau")) {
    return json({ pfad: a.pfad, ziel: "D:\\Beat (432 Hz)", tracks: [{ alt: "01_moby_porcelain.mp3", neu: "Moby - Porcelain.mp3", ordner: ".", interpret: "Moby", titel: "Porcelain", album: false, laenge: 1, doppel_von: "", cover_schrott: true }] })
  }
  if (url.endsWith("/werkzeug/lauf/strom")) {
    const zeilen = [
      { fortschritt: { schritt: "klartext", nr: 1, gesamt: 1, datei: "Moby - Porcelain.mp3", status: "ok", cover: "Discogs" } },
      { ergebnis: { pfad: a.pfad, ziel: "D:\\Beat (432 Hz)", tracks: 1, doppel: 0, pruefung: ZIEL } },
    ]
    return route.fulfill({ status: 200, headers: kopf, body: zeilen.map((z) => JSON.stringify(z)).join("\n") + "\n" })
  }
  return route.fulfill({ status: 422, headers: kopf, body: "unbekannt" })
}

test.describe("F6. TrackForge", () => {
  test("ohne Dienst der Weg zum Start, mit Dienst eine Maske vom Ordner bis zum Ergebnis", async ({ page }) => {
    let dienstDa = false
    await page.route(`${DIENST}/**`, (route) => (dienstDa ? nachgebildeterDienst(route) : route.abort("connectionrefused")))

    await page.goto(`/${NETZ}/feed?connector=local`)
    await expect(page.getByRole("button", { expanded: false }).first()).toBeVisible({ timeout: 30_000 })
    const beispiele = page.getByRole("complementary", { name: "Beispielwelt" }).getByRole("button", { name: "Beispiele ansehen" })
    await beispiele.waitFor({ state: "visible", timeout: 5_000 }).then(() => beispiele.click(), () => undefined)

    await dazunehmen(page)
    await page.goto(`/${NETZ}/trackforge?connector=local`)
    await expect(page.getByText("TrackForge läuft auf deinem Rechner")).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole("link", { name: /TrackForge für Windows/ })).toHaveAttribute("href", "https://trustdonation.org/downloads/trackforge-werkstatt-windows.exe")

    dienstDa = true
    await page.getByRole("button", { name: "Erneut verbinden" }).click()
    await expect(page.getByRole("navigation", { name: "Quelle" }).getByRole("button", { name: "Beat" })).toHaveAttribute("aria-current", "location")
    const rezept = page.getByRole("region", { name: "Rezept" })
    await expect(rezept.getByText("Klarnamen")).toBeVisible()
    await expect(rezept.getByRole("button", { name: "BPM" })).toHaveAttribute("aria-pressed", "false")
    await expect(page.getByText("Moby - Porcelain.mp3")).toBeVisible()
    await expect(page.getByText("01_moby_porcelain.mp3")).toBeVisible()
    await expect(page.getByText("Logo-Cover")).toBeVisible()
    await page.getByRole("button", { name: "Werkstatt-Einstellungen" }).click()
    await expect(page.getByRole("complementary", { name: "Werkstatt-Einstellungen" })).toContainText("Discogs-Schlüssel hinterlegt")
    await page.getByRole("button", { name: "Schließen", exact: true }).click()

    await page.getByRole("button", { name: "1 Tracks schreiben" }).click()
    await expect(page.getByRole("button", { name: "Ergebnis öffnen" })).toBeVisible()
    await page.getByRole("button", { name: "Ergebnis öffnen" }).click()
    await expect(page.getByRole("navigation", { name: "Quelle" }).getByRole("button", { name: "Beat (432 Hz)" })).toHaveAttribute("aria-current", "location")
    await expect(page.getByText("fertiger Ordner")).toBeVisible()
    await expect(page.getByText("Downtempo / Ambient").filter({ visible: true })).toBeVisible()
  })
})
