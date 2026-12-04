import { ArrowLeft, ArrowRight, Check, ChefHat, Eye, EyeOff, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "../../api/user";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

export default function AuthCard() {
  const [params, setParams] = useSearchParams();
  const [role, setRole] = useState(params.get("role") === "admin" ? "admin" : "user");
  const [mode, setMode] = useState(params.get("mode") === "register" ? "register" : "login");
  const [values, setValues] = useState({ name: "", email: "", phone: "", password: "", mess_name: "", address: "", otp: "" });
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();

  function change(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    if (field === "phone" || field === "otp") setVerified(false);
  }

  function changeMode(next) {
    setMode(next);
    setParams({ role, mode: next });
    setVerified(false);
  }

  function changeRole(next) {
    setRole(next);
    setParams({ role: next, mode });
    setVerified(false);
  }

  async function sendCode() {
    setBusy(true);
    try {
      await authApi.sendOTP({ phone: values.phone.trim(), purpose: `${role}_register` });
      toast.success("OTP request saved.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setBusy(true);
    try {
      await authApi.verifyOTP({ phone: values.phone.trim(), purpose: `${role}_register`, otp: values.otp.trim() });
      setVerified(true);
      toast.success("Phone number verified.");
    } catch (error) {
      setVerified(false);
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const { data } = role === "admin"
          ? await authApi.loginAdmin({ email: values.email.trim(), password: values.password })
          : await authApi.loginUser({ phone: values.phone.trim(), password: values.password });
        signIn(role, data);
        toast.success(`Welcome ${role === "admin" ? (data.admin?.name || "back") : (data.user?.name || "back")}!`);
        const intendedPath = location.state?.from?.pathname;
        navigate(intendedPath || (role === "admin" ? "/admin" : "/"), { replace: true });
        return;
      }
      if (!verified) {
        toast.error("Verify your phone number before creating an account.");
        return;
      }
      const payload = role === "admin"
        ? { name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(), password: values.password, mess_name: values.mess_name.trim(), otp: values.otp.trim() }
        : { name: values.name.trim(), phone: values.phone.trim(), address: values.address.trim(), password: values.password, otp: values.otp.trim() };
      if (role === "admin") await authApi.registerAdmin(payload);
      else await authApi.registerUser(payload);
      toast.success("Account created. Sign in to continue.");
      changeMode("login");
      setValues((current) => ({ ...current, password: "", otp: "" }));
      setVerified(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-aside">
        <Link className="brand brand-light" to="/"><span className="brand-mark"><ChefHat size={20} /></span><span>messmate<span className="brand-dot">.</span></span></Link>
        <div className="auth-aside-copy">
          <span className="eyebrow eyebrow-light"><span className="eyebrow-dot" /> GOOD FOOD BRINGS US TOGETHER</span>
          <h1>A seat at the table, <em>just for you.</em></h1>
          <p>Discover kitchens that cook like home. Or bring your own kitchen to the neighborhood.</p>
        </div>
        <div className="auth-quote"><span>“</span><p>The best meals aren’t just made with ingredients. They’re made with a little bit of heart.</p><small>THE MESSMATE TABLE</small></div>
        <span className="auth-aside-sun" aria-hidden="true">✳</span>
      </div>
      <section className="auth-main">
        <div className="auth-mobile-brand"><Link className="brand" to="/"><span className="brand-mark"><ChefHat size={20} /></span><span>messmate<span className="brand-dot">.</span></span></Link></div>
        <div className="auth-card">
          <Link className="back-link" to="/"><ArrowLeft size={16} /> Back to discovery</Link>
          <span className="eyebrow auth-eyebrow">{mode === "login" ? "YOUR TABLE IS WAITING" : "A PLACE AT THE TABLE"}</span>
          <h2>{mode === "login" ? "Welcome back." : "Let’s get started."}</h2>
          <p className="auth-intro">{mode === "login" ? "Sign in to find your next favorite meal." : "A few details and you’re part of the neighborhood."}</p>

          <div className="role-switch" aria-label="Account type">
            <button type="button" className={role === "user" ? "active" : ""} onClick={() => changeRole("user")}><UserRound size={16} /> Customer</button>
            <button type="button" className={role === "admin" ? "active" : ""} onClick={() => changeRole("admin")}><ChefHat size={16} /> Kitchen owner</button>
          </div>
          <div className="auth-mode-line">
            <span>{mode === "login" ? "New to MessMate?" : "Already have an account?"}</span>
            <button type="button" onClick={() => changeMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "Sign in"}</button>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {mode === "register" && (
              <>
                <label className="field-label">Your name
                  <input required autoComplete="name" value={values.name} onChange={(event) => change("name", event.target.value)} placeholder="How should we call you?" />
                </label>
                {role === "admin" && <label className="field-label">Kitchen name
                  <input required value={values.mess_name} onChange={(event) => change("mess_name", event.target.value)} placeholder="The name on your kitchen door" />
                </label>}
              </>
            )}
            {role === "admin" && <label className="field-label">Email address
              <input required type="email" autoComplete="email" value={values.email} onChange={(event) => change("email", event.target.value)} placeholder="you@example.com" />
            </label>}
            <label className="field-label">{role === "admin" ? "Phone number" : "Phone number"}
              <div className="phone-input"><span>+91</span><input required type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(event) => change("phone", event.target.value)} placeholder="98765 43210" /></div>
            </label>
            {mode === "register" && role === "user" && <label className="field-label">Delivery address
              <textarea required rows="2" autoComplete="street-address" value={values.address} onChange={(event) => change("address", event.target.value)} placeholder="Where should your meal find you?" />
            </label>}
            <label className="field-label">Password
              <span className="password-wrap"><input required type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={values.password} onChange={(event) => change("password", event.target.value)} placeholder="At least 8 characters" /><button className="password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
              {mode === "register" && <small className="field-hint">Use 8+ characters with uppercase, lowercase, and a number.</small>}
            </label>

            {mode === "register" && (
              <div className="otp-area">
                <div className="otp-label-row"><span className="field-label-title">Phone verification</span><span className={verified ? "verify-state verified" : "verify-state"}>{verified && <Check size={13} />}{verified ? "Verified" : "Required"}</span></div>
                <div className="otp-controls"><input required inputMode="numeric" autoComplete="one-time-code" maxLength="6" value={values.otp} onChange={(event) => change("otp", event.target.value.replace(/\D/g, ""))} placeholder="6-digit OTP" /><button className="button button-outline button-small" type="button" onClick={sendCode} disabled={busy || !values.phone.trim()}>{busy ? "Please wait…" : "Send OTP"}</button><button className="button button-quiet button-small verify-button" type="button" onClick={verifyCode} disabled={busy || !values.phone.trim() || values.otp.length < 4}><ShieldCheck size={15} /> Verify</button></div>
                <p className="otp-notice"><KeyRound size={14} /> OTP delivery is not configured in this backend yet: the send endpoint stores a code but does not send SMS. Registration requires a code delivered by your configured provider.</p>
              </div>
            )}
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "One moment…" : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={17} /></button>
          </form>
          <div className="auth-security"><ShieldCheck size={15} /><span>Your account details are protected and only used for your MessMate experience.</span></div>
        </div>
        <div className="auth-footer"><span>MessMate · Good food, close to home</span><span>Need help? Contact your kitchen directly.</span></div>
      </section>
    </main>
  );
}