export const REDIRECT_ENABLED_KEY = 'site_redirect_enabled'
export const REDIRECT_URL_KEY = 'site_redirect_url'

/**
 * Normalizes and validates an external redirect URL.
 * Automatically prepends https:// if protocol is omitted.
 * Returns { valid: boolean, url: string, error?: string }
 */
export const validateAndNormalizeRedirectUrl = (rawUrl) => {
    const trimmed = (rawUrl || '').trim()
    if (!trimmed) {
        return { valid: false, url: '', error: 'Please enter a destination website URL.' }
    }

    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`

    try {
        const parsed = new URL(withProtocol)
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return { valid: false, url: withProtocol, error: 'URL must use http:// or https://.' }
        }

        if (!parsed.hostname || !parsed.hostname.includes('.')) {
            return { valid: false, url: withProtocol, error: 'Please enter a valid domain (e.g. https://example.com).' }
        }

        const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
        const currentHost =
            typeof window !== 'undefined'
                ? window.location.hostname.toLowerCase().replace(/^www\./, '')
                : ''

        if (host === 'handsnfoot.shop' || (currentHost && host === currentHost && currentHost !== 'localhost')) {
            return {
                valid: false,
                url: parsed.toString(),
                error: 'Destination URL cannot be handsnfoot.shop itself (this would cause a redirect loop).'
            }
        }

        return { valid: true, url: parsed.toString() }
    } catch {
        return { valid: false, url: withProtocol, error: 'Invalid URL format. Example: https://yourwebsite.com' }
    }
}

export const isRedirectExemptPath = (pathname = '') => {
    const clean = pathname.toLowerCase()
    return (
        clean === '/admin' ||
        clean.startsWith('/admin/') ||
        clean === '/login' ||
        clean.startsWith('/login/')
    )
}
