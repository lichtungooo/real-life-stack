// Das HUD als Widget (DEFINITION 14.8 und 14.9, docs/TESTPLAN.md F3): einschalten unter
// Erweiterungen, eine Quest abschließen, Stufe und Quest-Log folgen.
import { test, expect, type Page } from "@playwright/test"

const NETZ = "30455be1-a5f9-465d-8d19-a72dd8da2d83"

async function widgetEinschalten(page: Page) {
  await page.locator('header button[aria-haspopup="menu"], nav button[aria-haspopup="menu"]').first().click()
  await page.getByRole("menu").first().getByRole("button", { name: "trustdonation bearbeiten" }).click()
  await page.getByRole("dialog").getByText("Erweiterungen", { exact: true }).first().click()
  await page.getByRole("button", { name: "Alle Erweiterungen ansehen" }).click()
  await page.getByRole("button", { name: "Widgets" }).click()
  await page.getByRole("tab", { name: /^Beta/ }).click()
  await page.getByRole("button", { name: "HUD in den Space nehmen" }).click()
  await expect(page.getByRole("button", { name: "HUD aus dem Space nehmen" })).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Schliessen", exact: true }).click()
}

test.describe("F3. Das HUD", () => {
  test("ein Widget, das mit der bestätigten Quest wächst", async ({ page }) => {
    const titel = `Hochbeet ${Date.now()}`
    await page.goto(`/${NETZ}/feed?connector=local`)
    await expect(page.getByRole("button", { expanded: false }).first()).toBeVisible({ timeout: 30_000 })
    // Der Hinweis zur Beispielwelt steht einmal je Besuch unten mittig, über dem HUD (DEFINITION 12.1).
    const beispiele = page.getByRole("complementary", { name: "Beispielwelt" }).getByRole("button", { name: "Beispiele ansehen" })
    await beispiele.waitFor({ state: "visible", timeout: 5_000 }).then(() => beispiele.click(), () => undefined)
    await expect(page.getByRole("button", { name: /Spielstand öffnen/ })).toHaveCount(0)

    await widgetEinschalten(page)
    await expect(page.getByRole("button", { name: "Spielstand öffnen: Stufe 1" })).toBeVisible()

    await page.goto(`/${NETZ}/map?connector=local`)
    await page.getByRole("button", { name: "Erstellen" }).click()
    await page.getByRole("button", { name: /Typ wählen/ }).click()
    await page.getByRole("menu").getByText("Quest", { exact: true }).click()
    await page.getByPlaceholder("Titel").fill(titel)
    await page.getByLabel("Tätigkeit").selectOption({ label: "Hochbeet bauen" })
    await page.getByLabel("Aktive Stunden (h)").fill("12")
    await page.getByLabel("Tage").fill("2")
    await page.getByRole("button", { name: "Quest anlegen" }).click()
    await expect(page.getByRole("button", { name: "Quest anlegen" })).toBeHidden({ timeout: 15_000 })

    await page.goto(`/${NETZ}/feed?connector=local`)
    await page.getByText(titel).first().click()
    const quest = page.locator("article[aria-label^='Quest']")
    await quest.getByRole("button", { name: "Quest annehmen" }).click()
    await quest.getByLabel("allein").check()
    await quest.getByRole("button", { name: "Als getan melden" }).click()
    await quest.getByRole("button", { name: /Beispiel-Bestätigung/ }).click()
    await expect(quest.getByText("Bestätigt. Die Erfahrung zählt.")).toBeVisible({ timeout: 10_000 })

    // 12 h × (Körper 3 + Geist 2) = 600 XP, Stufe 4 beginnt bei 580.
    const hud = page.getByRole("button", { name: "Spielstand öffnen: Stufe 4" })
    await expect(hud).toBeVisible({ timeout: 10_000 })
    // Neu bestätigt: Die Kapsel sagt es und führt gleich in die Welt, wo die Tat fließt (14.14, Schritt 4).
    await expect(hud).toContainText("Neu: ")
    await hud.click()
    const kaskade = page.getByRole("complementary", { name: "Neu bestätigt" })
    await expect(kaskade).toContainText(titel)
    await expect(kaskade).toContainText("12 h × (Körper 3 + Geist 2")
    await kaskade.getByRole("button", { name: "Alles zeigen" }).click()
    await expect(kaskade).toContainText("Körper +360")
    await expect(kaskade).toContainText("Geist +240")
    await expect(kaskade).toContainText("Stufe 4 im Leben")
    await kaskade.getByRole("button", { name: "Weiter" }).click()
    await expect(kaskade).toHaveCount(0)
    await page.getByRole("dialog").getByRole("button", { name: "Schließen" }).click()
    // Gesehen ist gesehen: Die Kapsel zeigt wieder den Alltag.
    await expect(hud).not.toContainText("Neu: ")

    await hud.click()
    // Die Kapsel öffnet das Blatt „Heute für dich“ mit den fünf Räumen (14.14).
    const blatt = page.getByRole("dialog", { name: "Heute für dich" })
    await expect(blatt).toBeVisible()
    await expect(blatt.getByRole("navigation", { name: "Räume" }).getByRole("button")).toHaveText(["Weg", "Tagebuch", "Ich", "Netz", "Gefährten"])
    await blatt.getByRole("button", { name: "Ich", exact: true }).click()
    const fenster = page.getByRole("dialog", { name: "Stufe 4 im Leben" })
    await expect(fenster).toBeVisible()
    // Der Raum „Ich“: die Welt mit den sechs Attributen und den Bereichen.
    await expect(fenster.getByRole("button", { name: /^Körper: \S+, Stufe 3,/ })).toBeVisible()
    // Holz trägt die Hälfte: 300 XP, Stufe 3 beginnt erst bei 304.
    await expect(fenster.getByRole("button", { name: /^Holz, Stufe 2, 300 XP/ })).toBeVisible()
    await fenster.getByRole("button", { name: /^Körper: / }).click()
    await expect(fenster.getByRole("complementary")).toContainText("Stufe 4 beginnt bei")

    // Weg: die Quest und die Erfolge (14.9): erreicht oben, offen darunter mit Weg.
    await fenster.getByRole("tab", { name: "Weg" }).click()
    await expect(fenster.getByRole("button", { name: new RegExp(titel) })).toBeVisible()
    const erster = fenster.getByRole("listitem").filter({ hasText: "Erster Schritt" })
    await expect(erster.getByText("erreicht")).toBeVisible()
    await expect(fenster.getByRole("listitem").filter({ hasText: "Zehn Taten" }).getByText(/von 10/)).toBeVisible()
    // Ein offener Erfolg zeigt schon, welches Item er bringt (14.11).
    await expect(fenster.getByRole("listitem").filter({ hasText: "Bogenschütze" }).getByText("Goldener Bogen")).toBeVisible()

    // Tagebuch: die Tat als Seite mit ihrem Rechenweg, Abzeichen und Items.
    await fenster.getByRole("tab", { name: "Tagebuch" }).click()
    await fenster.getByRole("button", { name: "600 XP" }).click()
    await expect(fenster.getByText(/12 h × \(Körper 3 \+ Geist 2/)).toBeVisible()
    await expect(fenster.getByRole("region", { name: "Abzeichen" }).getByText("Erster Schritt")).toBeVisible()
    await expect(fenster.getByRole("region", { name: "Items" }).getByText("Items bringen Erfolge und abgeschlossene Reihen.")).toBeVisible()

    // Netz: die Bereiche groß, ohne die Attribute.
    await fenster.getByRole("tab", { name: "Netz" }).click()
    await expect(fenster.getByRole("button", { name: /^Holz, Stufe 2, 300 XP/ })).toBeVisible()
    await expect(fenster.getByRole("button", { name: /^Körper: / })).toHaveCount(0)

    // Gefährten: in der Beispielwelt bestätigt die Beispielwelt.
    await fenster.getByRole("tab", { name: "Gefährten" }).click()
    await expect(fenster.getByText("Beispielwelt")).toBeVisible()

    await fenster.getByRole("tab", { name: "Weg" }).click()
    await fenster.getByRole("button", { name: new RegExp(titel) }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.locator("article[aria-label^='Quest']").getByText("Bestätigt. Die Erfahrung zählt.")).toBeVisible()
  })
})
