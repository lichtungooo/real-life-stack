// Die Musik-Werkstatt (DEFINITION Teil 15, docs/TESTPLAN.md F6): unter Erweiterungen
// dazunehmen; ohne Dienst steht der Weg zum Start, mit Dienst führt der Ordnerbaum zum
// Bestand und der Lauf in die Prüfung. Der Dienst ist nachgebildet, damit der Durchgang
// auf jedem Rechner läuft; die Musik bleibt dabei ohnehin beim Menschen.
import { test, expect, type Page, type Route } from "@playwright/test"

const NETZ = "30455be1-a5f9-465d-8d19-a72dd8da2d83"
const DIENST = "http://127.0.0.1:8765"

async function werkstattDazunehmen(page: Page) {
  await page.locator('header button[aria-haspopup="menu"], nav button[aria-haspopup="menu"]').first().click()
  await page.getByRole("menu").first().getByRole("button", { name: "trustdonation bearbeiten" }).click()
  await page.getByRole("dialog").getByText("Erweiterungen", { exact: true }).first().click()
  await page.getByRole("button", { name: "Alle Erweiterungen ansehen" }).click()
  await page.getByRole("button", { name: "Module", exact: true }).click()
  await page.getByRole("tab", { name: /^Beta/ }).click()
  await page.getByRole("button", { name: "Musik-Werkstatt in den Space nehmen" }).click()
  await expect(page.getByRole("button", { name: "Musik-Werkstatt aus dem Space nehmen" })).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Schliessen", exact: true }).click()
}

const PRUEFUNG = {
  pfad: "D:\\Music\\Beat (432 Hz)",
  tracks: [{ datei: "Moby - Porcelain.mp3", interpret: "Moby", titel: "Porcelain", jahr: 1999, stil: "Downtempo / Ambient", cover_px: 600, in_432: true }],
  luecken: { ohne_jahr: [], ohne_stil: [], ohne_cover: [] },
}

async function nachgebildeterDienst(route: Route) {
  const url = route.request().url()
  const angaben = route.request().postDataJSON?.() ?? {}
  const json = (body: unknown) => route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(body) })
  if (route.request().method() === "OPTIONS") {
    return route.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST" } })
  }
  if (url.endsWith("/gesundheit")) return json({ name: "Track-Forge Werkstatt", version: "0.1.0", werkzeuge: [] })
  if (url.endsWith("/werkzeug/ordner")) {
    if (!angaben.pfad) return json({ pfad: "", tracks: 0, unterordner: [{ name: "D:", pfad: "D:\\", hat_unterordner: true, tracks: 0 }] })
    return json({ pfad: angaben.pfad, tracks: 0, unterordner: [{ name: "Beat", pfad: "D:\\Beat", hat_unterordner: false, tracks: 40 }] })
  }
  if (url.endsWith("/werkzeug/bestand")) {
    return json({ pfad: angaben.pfad, tracks: 40, formate: { mp3: 40 }, in_432: 0, ohne_jahr: 2, ohne_stil: 0, ohne_cover: 0, stil_uneinheitlich: 0, ergebnis_ordner: "" })
  }
  if (url.endsWith("/werkzeug/pruefung")) return json(PRUEFUNG)
  if (url.endsWith("/werkzeug/lauf/strom")) {
    const zeilen = [
      { fortschritt: { schritt: "klartext", nr: 1, gesamt: 1, datei: "Moby - Porcelain.mp3", cover: "Discogs" } },
      { ergebnis: { pfad: angaben.pfad, ziel: "D:\\Beat (432 Hz)", tracks: 1, doppel: 0, pruefung: PRUEFUNG } },
    ]
    return route.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*" }, body: zeilen.map((z) => JSON.stringify(z)).join("\n") + "\n" })
  }
  return route.fulfill({ status: 422, body: "unbekannt" })
}

test.describe("F6. Die Musik-Werkstatt", () => {
  test("ohne Dienst der Weg zum Start, mit Dienst vom Ordner bis zur Prüfung", async ({ page }) => {
    let dienstDa = false
    await page.route(`${DIENST}/**`, (route) => (dienstDa ? nachgebildeterDienst(route) : route.abort("connectionrefused")))

    await page.goto(`/${NETZ}/feed?connector=local`)
    await expect(page.getByRole("button", { expanded: false }).first()).toBeVisible({ timeout: 30_000 })
    const beispiele = page.getByRole("complementary", { name: "Beispielwelt" }).getByRole("button", { name: "Beispiele ansehen" })
    await beispiele.waitFor({ state: "visible", timeout: 5_000 }).then(() => beispiele.click(), () => undefined)

    await werkstattDazunehmen(page)
    await page.goto(`/${NETZ}/musik-werkstatt?connector=local`)
    await expect(page.getByText("Die Musik-Werkstatt läuft auf deinem Rechner")).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText("python forge.py --werkstatt")).toBeVisible()

    dienstDa = true
    await page.getByRole("button", { name: "Erneut verbinden" }).click()
    await page.getByRole("button", { name: "D:", exact: true }).click()
    await page.getByRole("button", { name: /^Beat/ }).click()
    await expect(page.getByText("ohne Jahr")).toBeVisible()
    await expect(page.getByText("40 × MP3")).toBeVisible()

    await page.getByRole("button", { name: "Lauf", exact: true }).click()
    await page.getByRole("button", { name: "Aufräumen starten" }).click()
    await expect(page.getByText("Fertig.")).toBeVisible()
    await page.getByRole("button", { name: "Prüfung ansehen" }).click()
    await expect(page.getByText("Alle 1 Tracks haben Jahr, Stil und Cover.")).toBeVisible()
    await expect(page.getByRole("cell", { name: "Downtempo / Ambient" })).toBeVisible()
  })
})
