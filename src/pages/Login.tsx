import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { authApi } from "@/api/authApi";

export function Login({ onSuccess }: { onSuccess: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const formData = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      await authApi.login({
        username: formData.get("username"),
        password: formData.get("password"),
      });
      onSuccess();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401)
        setError("Nama pengguna atau kata sandi salah.");
      else if (err instanceof ApiError && err.status === 429) {
        setError(
          `Terlalu banyak percobaan. Coba lagi dalam ${Math.max(1, Math.ceil(err.retryAfter / 60))} menit.`,
        );
      } else if (err instanceof ApiError && err.status === 403) {
        setError("Alamat dashboard ini belum diizinkan oleh server.");
      } else
        setError(
          "Server tidak dapat dihubungi. Periksa koneksi dan coba lagi.",
        );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-muted/40 px-5 py-10">
      <section
        className="w-full max-w-sm rounded-2xl border bg-card p-7 sm:p-8"
        aria-labelledby="login-title"
      >
        <div className="mb-8 flex items-center gap-2.5 text-xl font-semibold tracking-tight">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-700 text-white">
            <Sprout className="size-5" />
          </span>
          Smart Pot
        </div>
        <h1 id="login-title" className="text-2xl font-semibold tracking-tight">
          Masuk ke dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Gunakan akun admin untuk melanjutkan.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-5">
          <div className="space-y-2">
            <label htmlFor="username" className="text-sm font-medium">
              Nama pengguna
            </label>
            <Input
              className="h-10"
              id="username"
              name="username"
              autoComplete="username"
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">
              Kata sandi
            </label>
            <div className="relative">
              <Input
                className="h-10 pr-11"
                id="password"
                name="password"
                autoComplete="current-password"
                type={showPassword ? "text" : "password"}
                required
              />
              <button
                className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-muted-foreground hover:text-foreground"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button
            className="h-10 w-full bg-emerald-700 text-white hover:bg-emerald-800"
            type="submit"
            disabled={busy}
          >
            {busy && <Loader2 className="animate-spin" />}
            {busy ? "Memeriksa…" : "Masuk"}
          </Button>
        </form>
      </section>
    </main>
  );
}
