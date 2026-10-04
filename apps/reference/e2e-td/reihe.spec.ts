// Folgequests und Reihen (DEFINITION 14.10 und 14.11, docs/TESTPLAN.md F4): aus der
// Quest eine Folgequest anlegen, beide Teile sehen ihre Reihe, der Erfolg der
// Reihe steht im Quest-Log, sobald man hineingeht.
import { test, expect, type Page } from "@playwright/test"

const NETZ = "30455be1-a5f9-465d-8d19-a72dd8da2d83"

async function questAnlegen(page: Page, titel: string, item?: string) {
  await page.getByPlaceholder("Titel").fill(titel)
  if (item) await page.getByRole("radiogroup", { name: "Item für die Reihe" }).getByRole("radio", { name: item }).click()
  await page.getByLabel("Tätigkeit").selectOption({ label: "Hochbeet bauen" })
  await page.getByLabel("Aktive Stunden (h)").fill("4")
  await page.getByRole("button", { name: "Quest anlegen" }).click()
  await expect(page.getByRole("button", { name: "Quest anlegen" })).toBeHidden({ timeout: 15_000 })
}

test.describe("F4. Folgequests und Reihen", () => {
  test("Folgequest anlegen, Reihe in beiden Teilen", async ({ page }) => {
    const n = Date.now()
    const rahmen = `Hochbeet Rahmen ${n}`
    const fuellen = `Hochbeet füllen ${n}`
    await page.goto(`/${NETZ}/map?connector=local`)
    await expect(page.getByRole("button", { name: "Erstellen" })).toBeVisible({ timeout: 30_000 })
    await page.getByRole("button", { name: "Erstellen" }).click()
    await page.getByRole("button", { name: /Typ wählen/ }).click()
    await page.getByRole("menu").getByText("Quest", { exact: true }).click()
    await questAnlegen(page, rahmen, "Gärtnerhut")

    await page.goto(`/${NETZ}/feed?connector=local`)
    await page.getByText(rahmen).first().click()
    const quest = page.locator("article[aria-label^='Quest']")
    const reihe = quest.getByRole("region", { name: "Reihe" })
    await expect(reihe.getByText("Diese Quest steht allein.")).toBeVisible({ timeout: 15_000 })
    await reihe.getByRole("button", { name: "Folgequest anlegen" }).click()
    // Das Formular kommt mit vorbelegtem „Kommt nach“.
    await expect(page.getByText(rahmen).last()).toBeVisible({ timeout: 10_000 })
    await questAnlegen(page, fuellen)

    await page.goto(`/${NETZ}/feed?connector=local`)
    await page.getByText(fuellen).first().click()
    const zwei = page.locator("article[aria-label^='Quest']").getByRole("region", { name: "Reihe" })
    await expect(zwei.getByText("Reihe · Teil 2 von 2")).toBeVisible({ timeout: 15_000 })
    await expect(zwei.getByRole("listitem").nth(1)).toContainText("diese")
    // Der Lohn der Reihe steht an ihrer ersten Quest (14.11).
    await expect(zwei.getByText("Lohn der Reihe:")).toContainText("Gärtnerhut")
    // Wer anlegt, darf immer annehmen (Regel 2).
    await expect(page.locator("article[aria-label^='Quest']").getByRole("button", { name: "Quest annehmen" })).toBeVisible()

    await zwei.getByRole("button", { name: new RegExp(rahmen) }).click()
    await expect(page.locator("article[aria-label^='Quest']").getByRole("region", { name: "Reihe" }).getByText("Reihe · Teil 1 von 2")).toBeVisible({ timeout: 10_000 })
  })
})
