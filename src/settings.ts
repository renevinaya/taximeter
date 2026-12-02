import * as z from "zod/mini"

// The ten most traded currencies (BIS Triennial Central Bank Survey 2022),
// in alphabetical order for the currency menu.
export const currencies = ["AUD", "CAD", "CHF", "CNY", "EUR", "GBP", "HKD", "JPY", "SGD", "USD"] as const

const defaultSettings = {
    currency: "EUR",
    hourly_rate: 95,
    use_rate: false
} as const

// Each field falls back to its default on its own, so one invalid value
// (such as a currency that is no longer offered) keeps the others.
const settingsParser = z.object({
    currency: z.catch(z.enum(currencies), defaultSettings.currency),
    hourly_rate: z.catch(z.number().check(z.nonnegative()), defaultSettings.hourly_rate),
    use_rate: z.catch(z.boolean(), defaultSettings.use_rate)
})

export type settings = z.infer<typeof settingsParser>

export function loadSettings(): settings {
    const loaded = localStorage.getItem("taximeter")
    if (loaded) {
        try {
            return settingsParser.parse(JSON.parse(loaded))
        } catch {
            // Not JSON, or not an object: use the defaults.
        }
    }
    return { ...defaultSettings }
}

export function saveSettings(settings: settings): void {
    localStorage.setItem("taximeter", JSON.stringify(settings))
}
