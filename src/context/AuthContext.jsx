import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../supabase/client'

const AuthContext = createContext()

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Check active session
        supabase.auth.getSession().then(async ({ data: { session } }) => {
            try {
                if (session?.user) {
                    // Fetch user role
                    const { data: roleData } = await supabase
                        .from('dashboard_users')
                        .select('role')
                        .eq('id', session.user.id)
                        .single()

                    const userWithRole = {
                        ...session.user,
                        role: roleData?.role || 'user'
                    }
                    setUser(userWithRole)
                } else {
                    setUser(null)
                }
            } catch (error) {
                console.error('Error fetching session:', error)
                setUser(null)
            } finally {
                setLoading(false)
            }
        }).catch(err => {
            console.error('Session error:', err)
            setLoading(false)
        })

        // Listen for auth changes.
        // IMPORTANT: this callback must stay synchronous. Awaiting a Supabase query
        // inside it holds the auth lock and deadlocks every later request
        // (saves, checkout, etc. hang forever). Defer the role lookup instead.
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!session?.user) {
                setUser(null)
                return
            }

            const sessionUser = session.user
            setUser(prev => ({ ...sessionUser, role: prev?.id === sessionUser.id ? prev.role : 'user' }))

            setTimeout(async () => {
                try {
                    const { data: roleData, error: roleError } = await supabase
                        .from('dashboard_users')
                        .select('role')
                        .eq('id', sessionUser.id)
                        .single()

                    if (roleError) {
                        console.warn('Role fetch error:', roleError)
                    }

                    setUser(prev => (prev?.id === sessionUser.id
                        ? { ...prev, role: roleData?.role || prev.role || 'user' }
                        : prev))
                } catch (error) {
                    console.error('Auth state change error:', error)
                }
            }, 0)
        })

        return () => subscription.unsubscribe()
    }, [])

    const signUp = async (email, password, metadata = {}) => {
        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: metadata
                }
            })
            if (error) throw error
            return { data, error: null }
        } catch (error) {
            return { data: null, error }
        }
    }

    const signIn = async (email, password) => {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            })
            if (error) throw error

            let userRole = 'user'
            if (data?.user) {
                try {
                    const { data: roleData } = await supabase
                        .from('dashboard_users')
                        .select('role')
                        .eq('id', data.user.id)
                        .single()
                    userRole = roleData?.role || 'user'
                } catch {
                    userRole = 'user'
                }
                const signedInUser = { ...data.user, role: userRole }
                setUser(signedInUser)
                return { data: { ...data, user: signedInUser }, error: null }
            }

            return { data, error: null }
        } catch (error) {
            return { data: null, error }
        }
    }

    const signOut = async () => {
        try {
            const { error } = await supabase.auth.signOut()
            if (error) throw error
            return { error: null }
        } catch (error) {
            return { error }
        }
    }

    const isAdmin = () => {
        return user?.role === 'admin' || user?.role === 'superadmin' || user?.email === 'handsnfoot@gmail.com'
    }

    const value = {
        user,
        loading,
        signUp,
        signIn,
        signOut,
        isAdmin,
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
