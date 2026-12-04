import { Camera, Check, ImageUp, Save, Store, ToggleLeft, ToggleRight } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { adminApi } from "../../api/user";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { initials, imageFallback } from "../../utils/helpers";

export default function KitchenProfile() {
  const { profile, updateProfile } = useAuth();
  const [form, setForm] = useState({ mess_name: profile?.mess_name || "", is_open: Boolean(profile?.is_open) });
  const [logoFile, setLogoFile] = useState(null);
  const [preview, setPreview] = useState(profile?.logo_url || "");
  const [saving, setSaving] = useState(false);

  function chooseLogo(file) {
    if (!file) return;
    setLogoFile(file);
    setPreview(URL.createObjectURL(file));
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    try {
      let logoURL = profile?.logo_url || "";
      if (logoFile) {
        const { data } = await adminApi.uploadLogo(logoFile);
        logoURL = data.logo_url;
      }
      const { data } = await adminApi.updateProfile({ mess_name: form.mess_name.trim(), logo_url: logoURL, is_open: form.is_open });
      updateProfile(data);
      setPreview(data.logo_url || "");
      setLogoFile(null);
      toast.success("Your kitchen profile is up to date.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-page profile-page">
      <div className="admin-page-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> THE FRONT DOOR</span><h1>Tell your kitchen’s story.</h1><p>Keep your public profile warm, welcoming, and up to date.</p></div></div>
      <section className="profile-hero-card">
        <div className="profile-cover"><div className="profile-cover-pattern" /><span className={`kitchen-pill ${form.is_open ? "kitchen-open" : "kitchen-closed"}`}><i />{form.is_open ? "Open for orders" : "Not accepting orders"}</span></div>
        <div className="profile-card-info"><div className="profile-logo-wrap">{preview ? <img src={preview} alt="Kitchen logo" onError={imageFallback} /> : <span className="profile-logo-fallback">{initials(form.mess_name)}</span>}<label className="logo-camera" aria-label="Upload kitchen logo"><Camera size={16} /><input type="file" accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif" onChange={(event) => chooseLogo(event.target.files?.[0])} /></label></div><div><h2>{form.mess_name || "Your kitchen"}</h2><p>Neighborhood kitchen · Owner</p></div><div className="profile-card-id"><span>KITCHEN ID</span><b>#{profile?.ID ?? profile?.id ?? "—"}</b></div></div>
      </section>
      <div className="profile-edit-layout">
        <form className="panel profile-form" onSubmit={saveProfile}>
          <div className="panel-heading"><div><span className="eyebrow">KITCHEN DETAILS</span><h2>The essentials.</h2></div><span className="panel-icon"><Store size={18} /></span></div>
          <label className="field-label">Name your kitchen<input required maxLength="120" value={form.mess_name} onChange={(event) => setForm({ ...form, mess_name: event.target.value })} placeholder="e.g. Amma’s Kitchen" /></label>
          <div className="readonly-fields"><div><span>Owner name</span><b>{profile?.name || "—"}</b></div><div><span>Login email</span><b>{profile?.email || "—"}</b></div><div><span>Phone number</span><b>{profile?.phone || "—"}</b></div></div>
          <p className="form-note">The available profile API only updates your kitchen name, logo, and open/closed state. Owner name and login details are read-only.</p>
          <div className="profile-open-toggle"><span className="toggle-icon">{form.is_open ? <ToggleRight size={25} /> : <ToggleLeft size={25} />}</span><span><b>Accepting orders</b><small>{form.is_open ? "Customers can place orders from your kitchen." : "Your kitchen is hidden from new orders."}</small></span><button className={`switch ${form.is_open ? "switch-on" : ""}`} role="switch" aria-checked={form.is_open} type="button" aria-label="Toggle order availability" onClick={() => setForm({ ...form, is_open: !form.is_open })}><i /></button></div>
          <div className="profile-save-row"><span>{logoFile && <><ImageUp size={15} /> New logo selected</>}{!logoFile && <><Check size={15} /> Changes save to your live profile</>}</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : <><Save size={16} /> Save changes</>}</button></div>
        </form>
        <aside className="profile-side-note"><span className="profile-side-icon"><Store size={20} /></span><span className="eyebrow">A NOTE FOR OWNERS</span><h3>Small details make a big welcome.</h3><p>Your kitchen name and logo show up when neighbors browse local kitchens. A clear photo helps them recognize you.</p><div className="profile-side-tip"><b>Want to change owner information?</b><span>That update isn’t available through the current backend APIs.</span></div></aside>
      </div>
    </div>
  );
}
