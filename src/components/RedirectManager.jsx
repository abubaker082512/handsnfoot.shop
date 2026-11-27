import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabase/client'
import {
    REDIRECT_ENABLED_KEY,
    REDIRECT_URL_KEY,
    validateAndNormalizeRedirectUrl
} from '../utils/redirectUtils'

const RedirectManager = ({ onRedirectStateChange }) => {
    const [enabled, setEnabled] = useState(false)
    const [url, setUrl] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [feedback, setFeedback] = useState(null)
    const urlInputRef = useRef(null)

    useEffect(() => {
        fetchRedirectSettings()
    }, [])

    const fetchRedirectSettings = async () => {
        try {
            const { data, error } = await supabase
                .from('site_settings')
                .select('key, value')
                .in('key', [REDIRECT_ENABLED_KEY, REDIRECT_URL_KEY])

            if (error) throw error

            let isEnabled = false
            let savedUrl = ''

            ;(data || []).forEach((row) => {
                if (row.key === REDIRECT_ENABLED_KEY) {
                    isEnabled = row.value === 'true'
                }
                if (row.key === REDIRECT_URL_KEY) {
                    savedUrl = row.value || ''
                }
            })

            setEnabled(isEnabled)
            setUrl(savedUrl)
            onRedirectStateChange?.({ enabled: isEnabled, url: savedUrl })
        } catch (err) {
            console.error('Error loading redirect settings:', err)
            setFeedback({
                type: 'error',
                text: 'Could not load current redirect settings. Please check your connection.'
            })
        } finally {
            setLoading(false)
        }
    }

    const persistSettings = async (nextEnabled, nextUrl) => {
        setSaving(true)
        setFeedback(null)

        try {
            const payload = [
                { key: REDIRECT_ENABLED_KEY, value: nextEnabled ? 'true' : 'false', type: 'boolean' },
                { key: REDIRECT_URL_KEY, value: nextUrl, type: 'text' }
            ]

            const savePromise = supabase
                .from('site_settings')
                .upsert(payload, { onConflict: 'key' })

            const timeoutPromise = new Promise((resolve) =>
                setTimeout(() => resolve({ timeout: true }), 10000)
            )

            const result = await Promise.race([savePromise, timeoutPromise])

            if (result?.timeout) {
                throw new Error('Save timed out. Please refresh the page and try again.')
            }
            if (result?.error) throw result.error

            setEnabled(nextEnabled)
            setUrl(nextUrl)
            onRedirectStateChange?.({ enabled: nextEnabled, url: nextUrl })

            setFeedback({
                type: 'success',
                text: nextEnabled
                    ? `Redirect is now LIVE! Visitors are being sent to ${nextUrl}`
                    : 'Redirect turned OFF. Your HandsnFoot store is operating normally.'
            })
        } catch (err) {
            console.error('Error saving redirect settings:', err)
            setFeedback({
                type: 'error',
                text: err?.message || 'Failed to save redirect settings.'
            })
        } finally {
            setSaving(false)
        }
    }

    const handleToggle = async () => {
        const nextEnabled = !enabled

        if (nextEnabled) {
            const check = validateAndNormalizeRedirectUrl(url)
            if (!check.valid) {
                setFeedback({ type: 'error', text: check.error })
                urlInputRef.current?.focus()
                return
            }
            await persistSettings(true, check.url)
        } else {
            const trimmedUrl = url.trim()
            const check = trimmedUrl ? validateAndNormalizeRedirectUrl(trimmedUrl) : { valid: true, url: '' }
            await persistSettings(false, check.valid ? check.url : trimmedUrl)
        }
    }

    const handleSaveForm = async (e) => {
        e.preventDefault()
        const trimmed = url.trim()

        if (!trimmed && !enabled) {
            await persistSettings(false, '')
            return
        }

        const check = validateAndNormalizeRedirectUrl(trimmed)
        if (!check.valid) {
            setFeedback({ type: 'error', text: check.error })
            urlInputRef.current?.focus()
            return
        }

        await persistSettings(enabled, check.url)
    }

    if (loading) {
        return (
            <div className="bg-white rounded-xl shadow-md p-8 text-center">
                <div className="spinner mx-auto mb-3"></div>
                <p className="text-gray-500 text-sm">Loading redirect configuration...</p>
            </div>
        )
    }

    const urlCheck = url.trim() ? validateAndNormalizeRedirectUrl(url) : null

    return (
        <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
            {/* Top Status Banner */}
            <div
                className={`px-6 py-5 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-colors ${
                    enabled
                        ? 'bg-amber-50 border-amber-200'
                        : 'bg-gray-50 border-gray-200'
                }`}
            >
                <div className="flex items-center gap-3">
                    <span
                        className={`w-3.5 h-3.5 rounded-full flex-shrink-0 ${
                            enabled ? 'bg-emerald-500 animate-pulse ring-4 ring-emerald-500/20' : 'bg-gray-400'
                        }`}
                    />
                    <div>
                        <h2 className="text-xl font-display font-bold text-gray-900">
                            Website Traffic Redirect
                        </h2>
                        <p className="text-sm text-gray-600">
                            {enabled
                                ? `ACTIVE — All public visitors are immediately redirected to ${url}`
                                : 'INACTIVE — Visitors see your normal HandsnFoot store'}
                        </p>
                    </div>
                </div>

                {/* Instant Toggle Switch */}
                <div className="flex items-center gap-3 self-start sm:self-auto">
                    <span className={`text-xs font-bold uppercase tracking-wider ${enabled ? 'text-emerald-700' : 'text-gray-500'}`}>
                        {enabled ? 'Redirect ON' : 'Redirect OFF'}
                    </span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        disabled={saving}
                        onClick={handleToggle}
                        className={`relative inline-flex h-8 w-16 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 ${
                            enabled ? 'bg-emerald-600' : 'bg-gray-300'
                        }`}
                    >
                        <span
                            className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                enabled ? 'translate-x-8' : 'translate-x-0'
                            }`}
                        />
                    </button>
                </div>
            </div>

            <div className="p-6 space-y-6">
                {feedback && (
                    <div
                        className={`p-4 rounded-lg border text-sm font-medium ${
                            feedback.type === 'success'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-red-50 border-red-200 text-red-800'
                        }`}
                    >
                        {feedback.text}
                    </div>
                )}

                <form onSubmit={handleSaveForm} className="space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-gray-800 mb-2">
                            Destination Website Link (URL) *
                        </label>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <input
                                ref={urlInputRef}
                                type="text"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://your-other-website.com"
                                className="input flex-1 font-mono text-sm"
                            />
                            {urlCheck?.valid && (
                                <a
                                    href={urlCheck.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-outline whitespace-nowrap text-center text-sm"
                                >
                                    Test Link ↗
                                </a>
                            )}
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                            Enter any full URL or domain (e.g. <code className="bg-gray-100 px-1.5 py-0.5 rounded">https://mynewstore.com</code>). When the toggle is ON, anyone opening <code className="bg-gray-100 px-1.5 py-0.5 rounded">handsnfoot.shop</code> will immediately be redirected there.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                            type="submit"
                            disabled={saving}
                            className="btn btn-primary"
                        >
                            {saving ? 'Saving...' : 'Save Destination URL'}
                        </button>

                        <button
                            type="button"
                            disabled={saving}
                            onClick={handleToggle}
                            className={`px-5 py-2.5 rounded-lg font-semibold text-sm transition-all ${
                                enabled
                                    ? 'bg-red-600 hover:bg-red-700 text-white'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                        >
                            {enabled ? 'Turn Redirect OFF' : 'Turn Redirect ON Now'}
                        </button>
                    </div>
                </form>

                {/* Admin Lockout Protection Notice */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900">
                    <p className="font-semibold mb-1">Admin Access Protection</p>
                    <p className="text-blue-800 text-xs leading-relaxed">
                        Even when redirection is turned <strong>ON</strong>, <code className="bg-blue-100 px-1.5 py-0.5 rounded font-mono">/admin</code> and <code className="bg-blue-100 px-1.5 py-0.5 rounded font-mono">/login</code> always stay accessible so you are never locked out. You can return to <code className="bg-blue-100 px-1.5 py-0.5 rounded font-mono">handsnfoot.shop/admin</code> anytime to turn the redirect off or update the link.
                    </p>
                </div>
            </div>
        </div>
    )
}

export default RedirectManager
