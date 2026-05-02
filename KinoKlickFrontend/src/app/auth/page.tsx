"use client"

import { useState, useEffect, useCallback } from "react"
import type React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Mail, Lock, User, Eye, EyeOff, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import Image from "next/image"

interface GoogleResponse {
  credential: string
}

interface AuthResponse {
  token: string
  username: string
  message?: string
}

interface GoogleAccounts {
  id: {
    initialize: (config: {
      client_id: string | undefined
      callback: (response: GoogleResponse) => void
      auto_select: boolean
    }) => void
    renderButton: (
      element: HTMLElement | null,
      options: {
        theme: string
        size: string
        width: number
        text: string
        shape: string
      }
    ) => void
  }
}

declare global {
  interface Window {
    google?: {
      accounts: GoogleAccounts
    }
  }
}

export default function AuthPage() {
  const router = useRouter()
  const [isLogin, setIsLogin] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  })

  // Check and clear expired token on mount
  useEffect(() => {
    const token = localStorage.getItem("token")
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        const isExpired = payload.exp * 1000 < Date.now()
        router.push("/")
        
        if (isExpired) {
          localStorage.removeItem("token")
          localStorage.removeItem("username")
        }
      } catch {
        localStorage.removeItem("token")
        localStorage.removeItem("username")
      }
    }
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register"
      const body = isLogin ? { username: formData.username, password: formData.password } : formData

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      const data: AuthResponse = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed")
      }

      // Save token
      localStorage.setItem("token", data.token)
      localStorage.setItem("username", data.username)

      // Redirect to home
      router.push("/")
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Something went wrong"
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleCallback = useCallback(async (response: GoogleResponse) => {
    setLoading(true)
    setError("")

    try {
      // Send Google JWT token to your backend
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/google-callback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
      })

      const data: AuthResponse = await res.json()

      if (!res.ok) {
        throw new Error(data.message || "Google login failed")
      }

      localStorage.setItem("token", data.token)
      localStorage.setItem("username", data.username)
      router.push("/")
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Google login failed"
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }, [router])

  // Load Google Sign-In script and render button
  useEffect(() => {
    const script = document.createElement("script")
    script.src = "https://accounts.google.com/gsi/client"
    script.async = true
    script.defer = true

    script.onload = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
          callback: handleGoogleCallback,
          auto_select: false,
        })

        // Render the Google button
        window.google.accounts.id.renderButton(
          document.getElementById("google-signin-button"),
          {
            theme: "filled_black",
            size: "large",
            width: 400,
            text: "continue_with",
            shape: "rectangular",
          }
        )
      }
    }

    document.body.appendChild(script)

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script)
      }
    }
  }, [handleGoogleCallback])

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-20 left-10 w-72 h-72 bg-cyan-500/60 rounded-full filter blur-[128px] animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-cyan-400/40 rounded-full filter blur-[128px] animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-slate-700/50 rounded-full filter blur-[128px] animate-pulse delay-500" />
      </div>

      {/* Logo/Back Button */}
      <div className="absolute top-6 left-6 z-20">
        <motion.button
          onClick={() => router.push("/")}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex items-center gap-2 text-2xl font-bold"
        >
          <Image
            src="https://lebwork.b-cdn.net/stuff/kinoklickLogo.png"
            alt="KinoKlick logo"
            width={40}
            height={40}
            className="h-10 w-auto"
          />
        </motion.button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Glass Card */}
          <div className="bg-neutral-900/80 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
            <div className="flex gap-2 mb-8 bg-neutral-800/50 p-1 rounded-lg">
              <button
                onClick={() => setIsLogin(true)}
                className={`flex-1 py-2.5 rounded-lg font-semibold transition-all ${
                  isLogin ? "bg-cyan-500 text-black shadow-lg shadow-cyan-500/30" : "text-neutral-400 hover:text-white"
                }`}
              >
                Login
              </button>
              <button
                onClick={() => setIsLogin(false)}
                className={`flex-1 py-2.5 rounded-lg font-semibold transition-all ${
                  !isLogin ? "bg-cyan-500 text-black shadow-lg shadow-cyan-500/30" : "text-neutral-400 hover:text-white"
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Title */}
            <AnimatePresence mode="wait">
              <motion.div
                key={isLogin ? "login" : "signup"}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="mb-6"
              >
                <h2 className="text-3xl font-bold mb-2">{isLogin ? "Welcome Back!" : "Create Account"}</h2>
                <p className="text-neutral-400">
                  {isLogin ? "Enter your credentials to continue" : "Sign up to start watching amazing content"}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-4 p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-sm"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username */}
              <div>
                <label className="block text-sm font-medium mb-2 text-neutral-300">Username</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full bg-neutral-800/50 border border-white/10 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                    placeholder="Enter your username"
                    required
                  />
                </div>
              </div>

              {/* Email (Sign Up Only) */}
              <AnimatePresence>
                {!isLogin && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-sm font-medium mb-2 text-neutral-300">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-neutral-800/50 border border-white/10 rounded-lg pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                        placeholder="Enter your email"
                        required={!isLogin}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium mb-2 text-neutral-300">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full bg-neutral-800/50 border border-white/10 rounded-lg pl-10 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Forgot Password (Login Only) */}
              {isLogin && (
                <div className="text-right">
                  <button type="button" className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors">
                    Forgot Password?
                  </button>
                </div>
              )}

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-cyan-500 hover:bg-cyan-600 text-black font-bold py-3 rounded-lg shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>{isLogin ? "Login" : "Create Account"}</>
                )}
              </motion.button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-4 my-6">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-sm text-neutral-500">OR</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            {/* Google Sign-In Button */}
            <div id="google-signin-button" className="flex justify-center w-full"></div>

            {/* Terms */}
            {!isLogin && (
              <p className="text-xs text-neutral-500 text-center mt-6">
                By signing up, you agree to our{" "}
                <button className="text-cyan-400 hover:underline">Terms of Service</button> and{" "}
                <button className="text-cyan-400 hover:underline">Privacy Policy</button>
              </p>
            )}
          </div>

          {/* Bottom Text */}
          <p className="text-center text-neutral-400 mt-6">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
            >
              {isLogin ? "Sign Up" : "Login"}
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  )
}