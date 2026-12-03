import { useContext } from 'react'
import { AuthContext } from '../context/auth-context.js'

/** Lấy phiên đăng nhập từ AuthProvider. */
export default function useAuth() {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth phải dùng bên trong AuthProvider')
    return ctx
}
