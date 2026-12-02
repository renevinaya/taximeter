import * as z from "zod/mini"

// The ten most traded currencies (BIS Triennial Central Bank Survey 2022),
// in alphabetical order for the currency menu.
export const currencies = ["AUD", "CAD", "CHF", "CNY", "EUR", "GBP", "HKD", "JPY", "SGD", "USD"] as const
type Currency = (typeof currencies)[number]

// The regions (ISO 3166-1) that pay with each of these currencies.
const regions: Record<Currency, string> = {
    AUD: "AU CC CX KI NF NR TV",
    CAD: "CA",
    CHF: "CH LI",
    CNY: "CN",
    EUR: "AD AT AX BE BG BL CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC ME MF MQ MT NL PM PT RE SI SK SM VA XK YT",
    GBP: "GB GG IM JE",
    HKD: "HK",
    JPY: "JP",
    SGD: "SG",
    USD: "AS BQ EC FM GU IO MH MP PR PW SV TC TL UM US VG VI"
}
const currencyByRegion = new Map(currencies.flatMap((c) => regions[c].split(" ").map((r) => [r, c] as const)))

// The browser doesn't know the user's currency, but its languages usually name
// a region ("de-CH"). A region named in any language wins over the region
// guessed from a bare language ("de" → DE). Falls back to EUR.
export function localCurrency(): Currency {
    const tags = navigator.languages?.length ? navigator.languages : [navigator.language]
    for (const guess of [false, true]) {
        for (const tag of tags) {
            try {
                const locale = new Intl.Locale(tag)
                const region = guess ? locale.maximize().region : locale.region
                const currency = region && currencyByRegion.get(region)
                if (currency) {
                    return currency
                }
            } catch {
                // Not a valid language tag.
            }
        }
    }
    return "EUR"
}

const defaultSettings = {
    currency: localCurrency(),
    hourly_rate: 95,
    use_rate: false
}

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
