import { create } from 'zustand'

/** The "Welcome back" screen shown over the page after a sign-in. It lives above the routes, so it keeps playing while the home page loads underneath. */
interface WelcomeState { name: string | null; show: (name: string) => void; hide: () => void }
export const useWelcome = create<WelcomeState>((set) => ({ name: null, show: (name) => set({ name }), hide: () => set({ name: null }) }))
