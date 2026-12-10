import { animate as anime, stagger } from "animejs";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CTA, Segmented, TextField } from "../components/Controls";
import { Bolt, Check } from "../components/Icons";
import { useToast } from "../components/Toast";
import { ApiError, api, errorText } from "../lib/api";
import { passwordStrength, validateRegister } from "../lib/auth";
import { cn } from "../lib/cn";
import { readInvite } from "../lib/invite";
import { PLANS, money } from "../lib/gym";
import type { PlanId } from "../lib/types";
import { useStore } from "../store/AppStore";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../store/initial";

type Mode = "login" | "register";

export function AuthScreen() {
  const [invitedBy] = useState(() => readInvite());
  const [mode, setMode] = useState<Mode>(invitedBy ? "register" : "login");
  const hero = useRef<HTMLDivElement>(null);

  // Anime.js: las letras del título caen una por una
  useEffect(() => {
    if (!hero.current) return;
    const a = anime(hero.current.querySelectorAll("[data-l]"), {
      y: [{ from: 60 }],
      opacity: [{ from: 0 }],
      rotate: [{ from: 8 }],
      delay: stagger(45),
      duration: 700,
      ease: "outBack",
    });
    return () => {
      a.revert();
    };
  }, []);

  return (
    <div className="relative min-h-full overflow-hidden px-[18px] pt-[calc(var(--st)+18px)] pb-[calc(var(--sb)+28px)]">
      {/* formas de fondo, como la tarjeta de socio */}
      <motion.div
        aria-hidden
        className="absolute -top-24 -right-28 size-[300px] rounded-full bg-blue"
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute top-[150px] -right-10 size-[130px] rounded-full bg-coral"
        animate={{ y: [0, 12, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative flex items-center gap-2">
        <span className="grid size-[34px] place-items-center rounded-[11px] bg-ink text-sun">
          <Bolt size={18} />
        </span>
        <b className="text-[17px] tracking-tight">Fierro Gym</b>
      </div>

      <div
        ref={hero}
        className="display relative mt-10 text-[78px]"
        aria-label="Entrená en serio"
      >
        {"ENTRENÁ".split("").map((c, i) => (
          <span key={i} data-l className="inline-block">
            {c}
          </span>
        ))}
        <br />
        {"EN SERIO.".split("").map((c, i) => (
          <span
            key={i}
            data-l
            className={cn("inline-block text-blue", c === " " && "w-4")}
          >
            {c}
          </span>
        ))}
      </div>
      <p className="relative mt-3 max-w-[270px] text-[15px] text-mute">
        Tu pase con QR, tus clases y tu cuota en un solo lugar.
      </p>

      {invitedBy && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 20 }}
          className="relative mt-5 flex items-center gap-3 rounded-[20px] bg-sun px-4 py-3"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-[15px] font-bold text-sun">
            {invitedBy[0]}
          </span>
          <span className="text-[14px] leading-snug">
            <b>{invitedBy} te invitó a Fierro.</b>
            <br />
            Tu primera semana es gratis 💪
          </span>
        </motion.div>
      )}

      <div className={cn("relative", invitedBy ? "mt-4" : "mt-7")}>
        <Segmented<Mode>
          value={mode}
          onChange={setMode}
          options={[
            { value: "login", label: "Ingresar" },
            { value: "register", label: "Crear cuenta" },
          ]}
        />
      </div>
      <div className="relative mt-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode}
            initial={{ opacity: 0, x: mode === "login" ? -16 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: mode === "login" ? 16 : -16 }}
            transition={{ duration: 0.2 }}
          >
            {mode === "login" ? (
              <Login onRegister={() => setMode("register")} />
            ) : (
              <Register />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Login({ onRegister }: { onRegister: () => void }) {
  const { signIn } = useStore();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const edit = (f: (v: string) => void) => (v: string) => {
    f(v);
    setError("");
  };
  const [busy, setBusy] = useState(false);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    setError("");
    if (!email.trim() || !password) return setError("Completá email y contraseña");
    setBusy(true);
    try {
      const { token, account } = await api.login(email.trim(), password);
      signIn(token, account);
      toast(`¡Hola de nuevo, ${account.name}!`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <TextField
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={edit(setEmail)}
      />
      <TextField
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={edit(setPassword)}
        error={error || undefined}
      />
      <CTA type="submit" disabled={busy}>
        <span>{busy ? "Entrando…" : "Ingresar"}</span>
        <span aria-hidden>→</span>
      </CTA>
      <button
        type="button"
        onClick={() => {
          setEmail(DEMO_EMAIL);
          setPassword(DEMO_PASSWORD);
        }}
        className="w-full rounded-[16px] border-2 border-dashed border-line py-3 text-[13.5px] font-semibold text-mute"
      >
        Probar con la cuenta de Sofi
      </button>
      <p className="text-center text-[14px] text-mute">
        ¿Primera vez?{" "}
        <button
          type="button"
          onClick={onRegister}
          className="font-bold text-blue"
        >
          Creá tu cuenta
        </button>
      </p>
    </form>
  );
}

function Register() {
  const { signIn } = useStore();
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [plan, setPlan] = useState<PlanId>("free");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const strength = passwordStrength(password);
  const clear = (k: string) => setErrors(({ [k]: _drop, ...rest }) => rest);

  const next = (e?: FormEvent) => {
    e?.preventDefault();
    const errs = validateRegister({ name, email, password }, []);
    setErrors(errs as Record<string, string>);
    if (!Object.keys(errs).length) setStep(2);
  };
  const create = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const ref = new URLSearchParams(location.search).get("ref") ?? undefined;
      const { token, account } = await api.register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        planId: plan,
        ...(ref ? { ref } : {}),
      });
      signIn(token, account);
      toast("¡Bienvenido a Fierro! Tenés 7 días de prueba");
    } catch (err) {
      if (err instanceof ApiError && err.code === "email_taken") {
        setErrors({ email: errorText(err) });
        setStep(1);
      } else toast(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (step === 2)
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <b className="text-[16px]">Elegí tu plan</b>
          <button
            type="button"
            className="text-[13.5px] font-semibold text-mute"
            onClick={() => setStep(1)}
          >
            ← Volver
          </button>
        </div>
        {PLANS.map((p, i) => {
          const on = p.id === plan;
          return (
            <motion.button
              key={p.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setPlan(p.id)}
              aria-pressed={on}
              className={cn(
                "flex w-full items-center gap-3.5 rounded-[22px] border-2 p-4 text-left transition-colors",
                on ? "border-blue bg-sky" : "border-transparent bg-white",
              )}
            >
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border-2",
                  on ? "border-blue bg-blue text-white" : "border-line",
                )}
              >
                {on && <Check size={15} />}
              </span>
              <span className="flex-1">
                <span className="display block text-[22px]">{p.name}</span>
                <span className="cap">{p.desc}</span>
              </span>
              <span className="display text-[22px]">{money(p.price)}</span>
            </motion.button>
          );
        })}
        <CTA tone="coral" onClick={create} className="mt-2">
          <span>Empezar · 7 días gratis</span>
          <span aria-hidden>→</span>
        </CTA>
      </div>
    );

  return (
    <form onSubmit={next} className="space-y-3" noValidate>
      <TextField
        label="Nombre"
        autoComplete="given-name"
        value={name}
        onChange={(v) => {
          setName(v);
          clear("name");
        }}
        error={errors.name}
      />
      <TextField
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={(v) => {
          setEmail(v);
          clear("email");
        }}
        error={errors.email}
      />
      <div>
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(v) => {
            setPassword(v);
            clear("password");
          }}
          error={errors.password}
        />
        {password && (
          <div className="mt-2 flex items-center gap-2 px-1">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="h-1.5 flex-1 rounded-full"
                animate={{
                  backgroundColor:
                    i < strength
                      ? ["#FF5B3A", "#FFB020", "#13854A"][strength - 1]
                      : "#E2E0D8",
                }}
              />
            ))}
            <span className="cap w-14 text-right">
              {["Débil", "Débil", "Buena", "Fuerte"][strength]}
            </span>
          </div>
        )}
      </div>
      <CTA type="submit">
        <span>Seguir</span>
        <span aria-hidden>→</span>
      </CTA>
      <p className="px-2 text-center text-[11.5px] leading-snug text-mute">
        Tus datos quedan guardados en el gimnasio. Podés entrar desde cualquier celu.
      </p>
    </form>
  );
}
