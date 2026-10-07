// TaxForge (DEFINITION Teil 16, Stufe 1, docs/TESTPLAN.md F9): unter Erweiterungen dazunehmen;
// ohne Dienst steht der Weg zum Start, mit Dienst führt „Der Weg“ mit einer Frage in klarer
// Sprache, eine Antwort geht an den Dienst, danach stehen die Summen und der Ausfüllzettel;
// „Die Buchungen“ filtert und zeigt im Inspektor den Grund. Der Dienst ist nachgebildet,
// damit der Durchgang auf jedem Rechner läuft.
import { test, expect, type Page, type Route } from "@playwright/test"

const NETZ = "30455be1-a5f9-465d-8d19-a72dd8da2d83"
const DIENST = "http://127.0.0.1:8766"

async function dazunehmen(page: Page) {
  await page.locator('header button[aria-haspopup="menu"], nav button[aria-haspopup="menu"]').first().click()
  await page.getByRole("menu").first().getByRole("button", { name: "trustdonation bearbeiten" }).click()
  await page.getByRole("dialog").getByText("Erweiterungen", { exact: true }).first().click()
  await page.getByRole("button", { name: "Alle Erweiterungen ansehen" }).click()
  await page.getByRole("button", { name: "Module", exact: true }).click()
  await page.getByRole("tab", { name: /^Beta/ }).click()
  await page.getByRole("button", { name: "TaxForge in den Space nehmen" }).click()
  await expect(page.getByRole("button", { name: "TaxForge aus dem Space nehmen" })).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Schliessen", exact: true }).click()
}

const KATEGORIEN = [
  { id: "spenden", name: "Spenden", art: "einnahme", bereich: "ideell", erklaerung: "" },
  { id: "it_hosting", name: "Website, Server, Domains", art: "ausgabe", bereich: "ideell", erklaerung: "" },
  { id: "privat", name: "Private Zahlung über das Konto", art: "neutral", bereich: "keiner", erklaerung: "" },
]
const ZEILEN = [
  { id: "a", datum: "2025-02-24", art: "Lastschrift", text: "Hetzner Online GmbH", betrag: "-153.05", auszug: "x.pdf", kategorie: "it_hosting", beschreibung: "Hosting Hetzner", grund: "Regel „hetzner“", quelle: "regel" },
  { id: "b", datum: "2025-04-08", art: "Überweisung", text: "Gerichtskasse X1", betrag: "-71.67", auszug: "y.pdf", kategorie: "", beschreibung: "Gerichtskasse X1", grund: "Keine Regel passt.", quelle: "offen" },
]

function dienstNachbilden() {
  let beantwortet = false
  return async (route: Route) => {
    const url = route.request().url()
    const kopf = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST" }
    const json = (body: unknown) => route.fulfill({ status: 200, contentType: "application/json", headers: kopf, body: JSON.stringify(body) })
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: kopf })
    if (url.endsWith("/gesundheit")) return json({ name: "TaxForge Werkstatt", version: "0.1.0", werkzeuge: [] })
    const name = url.split("/werkzeug/")[1]
    if (name === "zustand") return json({ name: "TaxForge", version: "0.1.0", mandanten: ["verein"], kategorien: KATEGORIEN, schritte: [] })
    if (name === "mandanten") return json([{ id: "verein", name: "Muster e.V.", art: "verein", steuernummer: "", finanzamt: "", konten: [] }])
    if (name === "bestand") return json({ mandant: "verein", jahr: "2025", auszuege: 12, monate_mit_buchungen: [], monate_ohne_auszug: [], kette: "geht auf den Cent auf", fremde_auszuege: [], buchungen: 2, offen: beantwortet ? 0 : 1 })
    if (name === "fragen") return json(beantwortet ? [] : [{ id: "b", datum: "2025-04-08", betrag: "-71.67", frage: "Am 08.04.2025 ging hinaus: 71,67 € (Gerichtskasse X1). Wozu gehört das?", grund: "Keine Regel und keine frühere Antwort passt zu dieser Buchung.", vorschlaege: ["it_hosting", "privat"] }])
    if (name === "zuordnen") return json(beantwortet ? ZEILEN.map((z) => (z.id === "b" ? { ...z, kategorie: "privat", quelle: "antwort", grund: "Antwort" } : z)) : ZEILEN)
    if (name === "rechnen") return json(beantwortet
      ? { gerechnet: true, entwurf: false, einnahmen: "534.22", ausgaben: "643.38", ergebnis: "-109.16", neutral: "0", bestand_ende: "17.36" }
      : { gerechnet: true, entwurf: true, einnahmen: "0", ausgaben: "153.05", ergebnis: "-153.05", neutral: "0", offen: ["b"] })
    if (name === "ausfuellzettel") return json({ jahr: "2025", bereiche: { ideell: { einnahmen: "534.22", ausgaben: "643.38" } }, je_kategorie: {}, hinweis: "Kennzahlen folgen." })
    if (name === "antworten") { beantwortet = true; return json({ gespeichert: true }) }
    return route.fulfill({ status: 404, headers: kopf, body: "unbekannt" })
  }
}

test.describe("F9. TaxForge", () => {
  test("ohne Dienst der Weg zum Start, mit Dienst eine Frage, die Summen und die Buchungen", async ({ page }) => {
    let dienstDa = false
    const nachgebildet = dienstNachbilden()
    await page.route(`${DIENST}/**`, (route) => (dienstDa ? nachgebildet(route) : route.abort("connectionrefused")))

    await page.goto(`/${NETZ}/feed?connector=local`)
    await expect(page.getByRole("button", { expanded: false }).first()).toBeVisible({ timeout: 30_000 })
    const beispiele = page.getByRole("complementary", { name: "Beispielwelt" }).getByRole("button", { name: "Beispiele ansehen" })
    await beispiele.waitFor({ state: "visible", timeout: 5_000 }).then(() => beispiele.click(), () => undefined)

    await dazunehmen(page)
    await page.goto(`/${NETZ}/taxforge?connector=local`)
    await expect(page.getByText("TaxForge läuft auf deinem Rechner")).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText("python -m taxforge")).toBeVisible()

    dienstDa = true
    await page.getByRole("button", { name: "Noch einmal verbinden" }).click()
    await expect(page.getByText("Frage 1 von 1")).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText(/Gerichtskasse X1\)\. Wozu gehört das\?/)).toBeVisible()
    await page.getByRole("button", { name: "Private Zahlung über das Konto" }).click()
    await expect(page.getByText("534,22 €").first()).toBeVisible()
    await expect(page.getByText("Ideeller Bereich")).toBeVisible()

    await page.getByRole("tab", { name: "Die Buchungen" }).click()
    await page.getByRole("row").filter({ hasText: "Hosting Hetzner" }).click()
    await expect(page.getByRole("complementary", { name: "Buchung" })).toContainText("Regel „hetzner“")
  })
})
