// Die Quest (DEFINITION 14.7, docs/TESTPLAN.md F2): anlegen über das Plus,
// öffnen, annehmen, melden, in der Beispielwelt bestätigen.
import { test, expect } from "@playwright/test"

const NETZ = "30455be1-a5f9-465d-8d19-a72dd8da2d83"

test.describe("F2. Die Quest", () => {
  test("anlegen, annehmen, melden, bestätigen", async ({ page }) => {
    const titel = `Bogenschießen für Einsteiger ${Date.now()}`
    await page.goto(`/${NETZ}/map?connector=local`)
    await expect(page.getByRole("button", { name: "Erstellen" })).toBeVisible({ timeout: 30_000 })

    await page.getByRole("button", { name: "Erstellen" }).click()
    await page.getByRole("button", { name: /Typ wählen/ }).click()
    await page.getByRole("menu").getByText("Quest", { exact: true }).click()
    await page.getByPlaceholder("Titel").fill(titel)
    await page.getByRole("button", { name: "+ Ablauf" }).click()
    await page.locator("[contenteditable=true]").first().click()
    await page.keyboard.type("Ankommen, Bogen halten, zehn Pfeile auf die Scheibe.")
    await page.getByLabel("Tätigkeit").selectOption({ label: "Bogenschießen" })
    await page.getByLabel("Aktive Stunden (h)").fill("2")
    await page.getByRole("button", { name: "Quest anlegen" }).click()
    // Erst weiter, wenn gespeichert ist: Ein Seitenwechsel bricht das Speichern sonst ab.
    await expect(page.getByRole("button", { name: "Quest anlegen" })).toBeHidden({ timeout: 15_000 })

    await page.goto(`/${NETZ}/feed?connector=local`)
    await page.getByText(titel).first().click()
    const quest = page.locator("article[aria-label^='Quest']")
    await expect(quest.getByText("100 XP", { exact: true })).toBeVisible({ timeout: 15_000 })
    await expect(quest.getByText("2 h × (Körper 2 + Geist 1 + Sozial 1 + Innen 1) = 10 Punkte → 100 XP")).toBeVisible()
    await expect(quest.getByText("Ankommen, Bogen halten, zehn Pfeile auf die Scheibe.")).toBeVisible()

    await quest.getByRole("button", { name: "Quest annehmen" }).click()
    await expect(quest.getByText("Du hast die Quest angenommen", { exact: false })).toBeVisible({ timeout: 10_000 })
    await quest.getByLabel("mit anderen").check()
    await quest.getByRole("button", { name: "Als getan melden" }).click()
    await expect(quest.getByText("Gemeldet. Der Gastgeber bestätigt.")).toBeVisible({ timeout: 10_000 })

    await quest.getByRole("button", { name: /Beispiel-Bestätigung/ }).click()
    await expect(quest.getByText("Bestätigt. Die Erfahrung zählt.")).toBeVisible({ timeout: 10_000 })
    await expect(quest.getByText("1 Mensch ist dabei.")).toBeVisible()
  })
})
