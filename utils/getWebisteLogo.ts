"use client"

export const websiteIcon = (siteDomain: string): string => {
    const trimmedSiteDomain = siteDomain.trim()
    if (!trimmedSiteDomain) throw new TypeError("siteDomain must not be empty")

    const hasProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmedSiteDomain)
    const url = new URL(
        hasProtocol
            ? trimmedSiteDomain
            : `https://${trimmedSiteDomain}`
    )
    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new TypeError("siteDomain must use HTTP or HTTPS")
    }

    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url.hostname)}&sz=64`
}