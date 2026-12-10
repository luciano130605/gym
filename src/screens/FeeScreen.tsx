import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { CTA } from "../components/Controls";
import { Bolt, Check, Clock } from "../components/Icons";
import { Qr } from "../components/Qr";
import { useToast } from "../components/Toast";
import { cn } from "../lib/cn";
import { MONTHS, daysLeft, fmtDate, memberNo, money, planOf } from "../lib/gym";
import type { PayMethod, Payment } from "../lib/types";
import { isDone } from "../store/reducer";
import { useStore } from "../store/AppStore";
import { PaySheet } from "./PaySheet";

const METHOD: Record<PayMethod, string> = {
  transfer: "Transferencia",
  card: "Tarjeta",
  mp: "Mercado Pago",
  cash: "Efectivo",
};

export function FeeScreen() {
  const { user, now, dispatch } = useStore();
  const toast = useToast();
  const [paying, setPaying] = useState(false);
  const [demo, setDemo] = useState(false);
  if (!user) return null;
  const plan = planOf(user.planId);
  const left = daysLeft(user, now);
  const expired = left < 0;
  const pct = Math.max(0, Math.min(1, left / 30));
  const pending = user.payments.find((p) => !isDone(p));
  const nextMonth = MONTHS[new Date(Math.max(user.dueAt, now)).getMonth()];

  return (
    <div className="px-[18px] pt-1.5">
      <div className="flex items-end justify-between">
        <h1 className="display text-[50px]">Mi cuota</h1>
        <button
          type="button"
          onClick={() => setDemo((v) => !v)}
          className={cn(
            "mb-2 rounded-full px-3 py-1.5 text-[12px] font-semibold",
            demo ? "bg-ink text-white" : "bg-white text-mute",
          )}
        >
          {demo ? "Listo" : "Probar vencimiento"}
        </button>
      </div>
      {/* demo: mover el vencimiento para ver cómo reacciona la app */}
      <AnimatePresence initial={false}>
        {demo && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 flex gap-2">
              {(
                [
                  [26, "Al día"],
                  [3, "Vence en 3 días"],
                  [0, "Vence hoy"],
                  [-3, "Vencida"],
                ] as const
              ).map(([d, label]) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    dispatch({ type: "demo/due", now: Date.now(), days: d });
                    toast(d < 0 ? "Simulado: la cuota venció hace 3 días" : d === 0 ? "Simulado: la cuota vence hoy" : `Simulado: ${label.toLowerCase()}`);
                  }}
                  className={cn(
                    "flex-1 rounded-[14px] px-1 py-2 text-[12px] leading-tight font-bold",
                    left === d ? "bg-ink text-white" : "bg-white",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="cap mt-1.5 ml-1">Demo: mirá también el pase en Inicio y el modo puerta.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* tarjeta de socio */}
      <motion.div
        initial={{ rotateX: 18, opacity: 0 }}
        animate={{ rotateX: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 16 }}
        style={{ transformPerspective: 900 }}
        className="relative mt-3.5 h-[206px] overflow-hidden rounded-[30px] bg-ink p-5 text-white"
      >
        <motion.div
          aria-hidden
          className="absolute -top-12 -right-10 size-[220px] rounded-full bg-blue"
          animate={{ x: [0, -12, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden
          className="absolute right-[30px] -bottom-[60px] size-[150px] rounded-full bg-coral"
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative flex justify-between">
          <b className="flex items-center gap-1.5 text-[15px]">
            <Bolt size={16} className="text-sun" />
            Fierro Gym
          </b>
          <span className="font-mono text-[12px] opacity-70">
            #{memberNo(user.id)}
          </span>
        </div>
        <div className="display relative mt-6 text-[40px]">{plan.name}</div>
        <div className="relative mt-1 text-[13px] opacity-75">{plan.desc}</div>
        <div className="relative mt-4 flex items-end justify-between">
          <div>
            <div className="text-[11.5px] opacity-60">
              {expired ? "Venció" : "Vence"}
            </div>
            <b className="text-[16px]">{fmtDate(user.dueAt)}</b>
          </div>
          <div className="display text-[30px]">
            {money(plan.price)}
            <span className="font-sans text-[12px] font-medium normal-case opacity-60">
              /mes
            </span>
          </div>
        </div>
      </motion.div>

      {/* días que quedan */}
      <DaysLeft left={left} expired={expired} pct={pct} />

      {/* el día que vence o ya venció */}
      <AnimatePresence initial={false}>
        {!pending && left <= 0 && (
          <motion.div
            key={expired ? "exp" : "today"}
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, height: 0 }}
            className={cn(
              "mt-3 flex items-center gap-3 rounded-[20px] px-4 py-3",
              expired ? "bg-coral text-white" : "bg-[#FFF1D6] text-[#9A5B00]",
            )}
          >
            <motion.span
              aria-hidden
              className="text-[22px]"
              animate={{ rotate: [0, -12, 12, -8, 0] }}
              transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 2.2 }}
            >
              {expired ? "⛔" : "⏰"}
            </motion.span>
            <span className="flex-1 text-[13.5px] leading-snug">
              <b className="block text-[15px]">
                {expired ? "Tu QR no abre la puerta" : "Hoy es el último día"}
              </b>
              {expired
                ? "Pagá y se habilita al instante. En efectivo tenés 10% off."
                : "Si la pagás hoy, mañana entrás sin problema."}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {pending && <Pending p={pending} />}

      {!pending && (
        <CTA
          tone={left <= 0 ? "coral" : "blue"}
          onClick={() => setPaying(true)}
          className="mt-3"
        >
          <span>
            {left <= 0
              ? "Pagar la cuota"
              : `Pagar ${nextMonth?.toLowerCase()} por adelantado`}
          </span>
          <span aria-hidden>→</span>
        </CTA>
      )}

      <div className="mx-1 mt-5 mb-2.5 flex items-baseline justify-between">
        <b className="text-[15px]">Pagos</b>
        <span className="cap">{user.payments.filter(isDone).length}</span>
      </div>
      <ul className="overflow-hidden rounded-[26px] bg-white">
        <AnimatePresence initial={false}>
          {user.payments
            .filter(isDone)
            .slice(0, 6)
            .map((p) => (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="flex items-center gap-3 border-line px-4 py-3 [&+&]:border-t"
              >
                <span className="grid size-[34px] place-items-center rounded-[11px] bg-[#DCF7E6] text-go">
                  <Check size={16} />
                </span>
                <span className="flex-1">
                  <b className="block text-[15px]">{p.label}</b>
                  <span className="cap">
                    {METHOD[p.method]}
                    {p.last4 ? ` ···· ${p.last4}` : ""} ·{" "}
                    {new Date(p.at).toLocaleDateString("es-AR", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </span>
                <b>{money(p.amount)}</b>
              </motion.li>
            ))}
        </AnimatePresence>
        {!user.payments.filter(isDone).length && (
          <li className="p-5 text-center text-[14px] text-mute">
            Todavía no pagaste ninguna cuota.
          </li>
        )}
      </ul>
      <PaySheet open={paying} onClose={() => setPaying(false)} />
    </div>
  );
}

/** Rueda de días que quedan: número grande centrado y "días" abajo. */
function DaysLeft({
  left,
  expired,
  pct,
}: {
  left: number;
  expired: boolean;
  pct: number;
}) {
  const R = 34;
  const C = 2 * Math.PI * R;
  const color = expired ? "#FF5B3A" : left <= 3 ? "#FFB020" : "#2D3BFF";
  const n = Math.abs(left);
  return (
    <div className="mt-3 flex items-center gap-4 rounded-[26px] bg-white p-4">
      <div className="relative size-[84px] shrink-0">
        <svg
          width="84"
          height="84"
          viewBox="0 0 84 84"
          aria-hidden
          className="absolute inset-0 -rotate-90"
        >
          <circle
            cx="42"
            cy="42"
            r={R}
            fill="none"
            stroke="#ECEAE3"
            strokeWidth="8"
          />
          <motion.circle
            cx="42"
            cy="42"
            r={R}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - pct) }}
            transition={{ type: "spring", stiffness: 40, damping: 14 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span
            className="display text-[30px] leading-none tabular-nums"
            style={{ color: expired ? color : undefined }}
          >
            <AnimatedNumber value={n} />
          </span>
          <span className="mt-1 text-[10.5px] font-semibold tracking-wide text-mute uppercase">
            {n === 1 ? "día" : "días"}
          </span>
        </div>
      </div>
      <div className="flex-1">
        <b className="block text-[17px] leading-tight">
          {expired
            ? `Venció hace ${n} ${n === 1 ? "día" : "días"}`
            : left === 0
              ? "Vence hoy"
              : `Te ${n === 1 ? "queda" : "quedan"} ${n} ${n === 1 ? "día" : "días"}`}
        </b>
        <div className="cap mt-1">
          {expired
            ? "Pagala para volver a entrar"
            : left === 0 ? "Pagala hoy para no quedarte afuera" : "Te avisamos 3 días antes de que venza"}
        </div>
      </div>
    </div>
  );
}

/** Un pago esperando: comprobante en revisión o efectivo a pagar en recepción. */
function Pending({ p }: { p: Payment }) {
  const { dispatch } = useStore();
  const toast = useToast();
  const cash = p.status === "cash";
  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "relative mt-3 overflow-hidden rounded-[26px] p-4",
        cash ? "bg-go text-white" : "bg-[#FFF1D6]",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-[14px]",
            cash ? "bg-white/15" : "bg-[#FFB020] text-white",
          )}
        >
          {cash ? (
            <span className="text-[18px] font-bold">$</span>
          ) : (
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            >
              <Clock size={22} />
            </motion.span>
          )}
        </span>
        <div className="flex-1">
          <b className="block text-[16px]">
            {cash
              ? `Pagás ${money(p.amount)} en recepción`
              : "Revisando tu comprobante"}
          </b>
          <span
            className={cn(
              "text-[13px]",
              cash ? "opacity-85" : "text-[#9A5B00]",
            )}
          >
            {cash
              ? "Mostrá este código cuando vengas."
              : `${p.proof === "WhatsApp" ? "Lo mandaste por WhatsApp" : "Lo subiste"}. Te acreditamos ${p.label.toLowerCase()} en el día.`}
          </span>
        </div>
      </div>
      {cash && p.code && (
        <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-[#fff] p-3 text-ink">
          <div className="shrink-0">
            <Qr text={p.code} size={76} />
          </div>
          <div>
            <span className="cap">Código</span>
            <b className="block font-mono text-[18px] tracking-wide">
              {p.code}
            </b>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          dispatch({ type: "fee/cancel", id: p.id });
          toast(
            cash ? "Listo, elegí otra forma de pago" : "Comprobante descartado",
          );
        }}
        className={cn(
          "mt-3 text-[13px] font-semibold underline underline-offset-2",
          cash ? "opacity-85" : "text-[#9A5B00]",
        )}
      >
        {cash ? "Prefiero pagar de otra forma" : "Me equivoqué, subir otro"}
      </button>
    </motion.section>
  );
}
