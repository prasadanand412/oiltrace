import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Logo } from "../components/Common/Logo";

export function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <div className="auth-form-wrap">
        <Logo dark />
        <AnimatePresence mode="wait">
          <motion.div
            className="auth-form"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
export function Input({ label, placeholder, type = "text", value, onChange }) {
  return (
    <label className="input-label">
      {label}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
      />
    </label>
  );
}
export function AuthFooter({ children, to }) {
  return (
    <p className="auth-foot">
      {children}{" "}
      <Link to={to}>{to === "/signup" ? "Create an account" : "Sign in"}</Link>
    </p>
  );
}
