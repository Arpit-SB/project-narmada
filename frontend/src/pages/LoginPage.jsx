import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Waves } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../services/authContext";

export function LoginPage() {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("authority@riversentry.in");
  const [password, setPassword] = useState("riversentry2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await api.login(email, password);
      loginSuccess(resp);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 min-h-screen flex items-center justify-center bg-transparent px-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-narmada-700 text-white flex items-center justify-center">
            <Waves className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Sign In to RiverSentry AI</h1>
            <p className="text-xs text-slate-500">Project Narmada • Environmental Intelligence</p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-narmada-700 text-white py-2.5 text-sm font-semibold hover:bg-narmada-900 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-slate-800">Exhibition Demo Accounts (password: riversentry2026):</div>
          <div>• Authority: <code>authority@riversentry.in</code></div>
          <div>• Admin: <code>admin@riversentry.in</code></div>
          <div>• Citizen: <code>citizen@riversentry.in</code></div>
        </div>

        <p className="text-xs text-center text-slate-600">
          Need a new account?{" "}
          <Link to="/register" className="font-semibold text-narmada-700 hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
