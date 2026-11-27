import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '../supabase/client'
import {
    REDIRECT_ENABLED_KEY,
    REDIRECT_URL_KEY,
    isRedirectExemptPath,
    validateAndNormalizeRedirectUrl
} from '../utils/redirectUtils'

const SiteRedirectGuard = ({ children }) => {
    const location = useLocation()
    const isExempt = isRedirectExemptPath(location.pathname)

    const [checking, setChecking] = useState(!isExempt)
    const [redirectTarget, setRedirectTarget] = useState(null)

    useEffect(() => {
        if (isExempt) {
            setChecking(false)
            setRedirectTarget(null)
            return
        }

        let cancelled = false

        const checkRedirect = async () => {
            try {
                const queryPromise = supabase
                    .from('site_settings')
                    .select('key, value')
                    .in('key', [REDIRECT_ENABLED_KEY, REDIRECT_URL_KEY])

                const timeoutPromise = new Promise((resolve) =>
                    setTimeout(() => resolve({ timeout: true }), 800)
                )

                const result = await Promise.race([queryPromise, timeoutPromise])

                if (cancelled) return

                if (result && !result.timeout && !result.error && Array.isArray(result.data)) {
                    let isEnabled = false
                    let rawUrl = ''

                    result.data.forEach((row) => {
                        if (row.key === REDIRECT_ENABLED_KEY) {
                            isEnabled = row.value === 'true'
                        }
                        if (row.key === REDIRECT_URL_KEY) {
                            rawUrl = row.value || ''
                        }
                    })

                    if (isEnabled) {
                        const parsed = validateAndNormalizeRedirectUrl(rawUrl)
                        if (parsed.valid) {
                            setRedirectTarget(parsed.url)
                            window.location.replace(parsed.url)
                            return
                        }
                    }
                }
            } catch (err) {
                console.error('Redirect check failed:', err)
            }

            if (!cancelled) {
                setChecking(false)
            }
        }

        checkRedirect()

        return () => {
            cancelled = true
        }
    }, [isExempt, location.pathname])

    if (!isExempt && (checking || redirectTarget)) {
        return <div className="min-h-screen bg-white" />
    }

    return children
}

export default SiteRedirectGuard
