import { ImagePlus, Pencil, Plus, Search, Trash2, UploadCloud, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { adminApi, publicApi } from "../../api/user";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency, imageFallback } from "../../utils/helpers";

const blankItem = { name: "", description: "", price: "", image_url: "", category: "both", is_available: true };

function itemID(item) {
  return item.ID ?? item.id;
}

export default function MenuManagement() {
  const { profile } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingID, setEditingID] = useState(null);
  const [form, setForm] = useState(blankItem);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [mealType, setMealType] = useState("lunch");
  const [selectedIDs, setSelectedIDs] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const [menuLoading, setMenuLoading] = useState(false);
  const [dailyError, setDailyError] = useState("");

  async function loadItems() {
    setLoading(true);
    setCatalogError("");
    try {
      const { data } = await adminApi.menuItems();
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      setCatalogError(getErrorMessage(error));
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function loadPublished(meal = mealType) {
    if (!profile?.ID && !profile?.id) return;
    setMenuLoading(true);
    setDailyError("");
    try {
      const { data } = await publicApi.menu(profile.ID ?? profile.id, meal);
      setSelectedIDs((Array.isArray(data) ? data : []).map((entry) => String(itemID(entry.menu_item || entry))));
    } catch (error) {
      setDailyError(getErrorMessage(error));
      toast.error(getErrorMessage(error));
    } finally {
      setMenuLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);
  useEffect(() => { loadPublished(mealType); }, [mealType, profile?.ID, profile?.id]);

  const filtered = useMemo(() => items.filter((item) => `${item.name} ${item.description || ""} ${item.category || ""}`.toLowerCase().includes(query.trim().toLowerCase())), [items, query]);
  const eligible = items.filter((item) => item.category === "both" || item.category === mealType);

  function openCreate() {
    setEditingID(null);
    setForm(blankItem);
    setImageFile(null);
    setModalOpen(true);
  }

  async function openEdit(id) {
    setSaving(true);
    try {
      const { data } = await adminApi.menuItem(id);
      setEditingID(id);
      setForm({
        name: data.name || "",
        description: data.description || "",
        price: data.price ?? "",
        image_url: data.image_url || "",
        category: data.category || "both",
        is_available: Boolean(data.is_available),
      });
      setImageFile(null);
      setModalOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function saveItem(event) {
    event.preventDefault();
    setSaving(true);
    try {
      let imageURL = form.image_url;
      if (imageFile) {
        const { data } = await adminApi.uploadMenuImage(imageFile);
        imageURL = data.image_url;
      }
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        image_url: imageURL,
        category: form.category,
        is_available: form.is_available,
      };
      if (editingID) await adminApi.updateMenuItem(editingID, payload);
      else await adminApi.createMenuItem(payload);
      toast.success(editingID ? "Dish updated." : "Dish added to your catalogue.");
      setModalOpen(false);
      await loadItems();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item) {
    if (!window.confirm(`Remove "${item.name}" from your catalogue? Past orders will remain intact.`)) return;
    try {
      await adminApi.deleteMenuItem(itemID(item));
      setItems((current) => current.filter((entry) => itemID(entry) !== itemID(item)));
      setSelectedIDs((current) => current.filter((id) => id !== String(itemID(item))));
      toast.success("Dish removed from your catalogue.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  function togglePublished(id) {
    const value = String(id);
    setSelectedIDs((current) => current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value]);
  }

  async function publishMenu() {
    if (!selectedIDs.length) {
      toast.error("Choose at least one dish to publish.");
      return;
    }
    setPublishing(true);
    try {
      await adminApi.publishDailyMenu({ menu_item_ids: selectedIDs.map(Number), meal_type: mealType });
      toast.success(`Today's ${mealType} menu is live.`);
      await loadPublished(mealType);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-heading"><div><span className="eyebrow"><span className="eyebrow-dot" /> THE KITCHEN BOARD</span><h1>Your menu, your way.</h1><p>Add your signature dishes, then choose what’s cooking today.</p></div><button className="button button-primary" onClick={openCreate}><Plus size={17} /> Add a dish</button></div>
      <section className="panel daily-menu-panel">
        <div className="panel-heading daily-heading"><div><span className="eyebrow">TODAY’S SPECIALS</span><h2>Publish a daily menu</h2><p>Choose the dishes customers can order for each meal.</p></div><div className="meal-switch"><button className={mealType === "lunch" ? "active" : ""} onClick={() => setMealType("lunch")}>Lunch</button><button className={mealType === "dinner" ? "active" : ""} onClick={() => setMealType("dinner")}>Dinner</button></div></div>
        {dailyError ? <div className="daily-empty"><span>{dailyError}</span><button className="button button-outline button-small" onClick={() => loadPublished(mealType)}>Try again</button></div> : menuLoading ? <div className="daily-loading"><span className="spinner" /> Finding your published {mealType}…</div> : eligible.length ? <div className="daily-menu-options">{eligible.map((item) => {
          const id = String(itemID(item));
          const checked = selectedIDs.includes(id);
          return <label className={`daily-option ${checked ? "selected" : ""}`} key={id}><input type="checkbox" checked={checked} onChange={() => togglePublished(id)} /><img src={item.image_url || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=140&q=65"} alt="" onError={imageFallback} /><span><b>{item.name}</b><small>{item.category === "both" ? "Lunch & dinner" : item.category}</small></span><strong>{formatCurrency(item.price)}</strong></label>;
        })}</div> : <div className="daily-empty"><ImagePlus size={21} /><span>Add dishes to your catalogue that are marked for {mealType}, then choose them here.</span></div>}
        <div className="daily-publish-row"><span>{selectedIDs.length} {selectedIDs.length === 1 ? "dish" : "dishes"} selected · only active catalogue dishes are shown</span><button className="button button-primary" disabled={publishing || menuLoading || !eligible.length || !selectedIDs.length} onClick={publishMenu}>{publishing ? "Publishing…" : `Publish ${mealType} menu`}</button></div>
      </section>

      <div className="catalogue-heading"><div><span className="eyebrow">YOUR CATALOGUE</span><h2>Every good thing starts here.</h2></div><label className="search-field catalogue-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a dish" aria-label="Search dishes" /></label></div>
      {loading ? <div className="catalogue-grid">{[1, 2, 3].map((n) => <div className="catalogue-skeleton" key={n} />)}</div> : catalogError ? <div className="empty-state catalogue-empty"><span className="empty-illustration"><ImagePlus size={27} /></span><h3>Your catalogue couldn’t be loaded</h3><p>{catalogError}</p><button className="button button-outline" onClick={loadItems}>Try again</button></div> : filtered.length ? <div className="catalogue-grid">{filtered.map((item) => <article className={`catalogue-card ${!item.is_available ? "unavailable" : ""}`} key={itemID(item)}>
        <div className="catalogue-photo"><img src={item.image_url || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=650&q=80"} alt={item.name} onError={imageFallback} /><span className={`availability-pill ${item.is_available ? "available" : "unavailable-pill"}`}><i />{item.is_available ? "Available" : "Unavailable"}</span><span className="category-pill">{item.category || "both"}</span></div>
        <div className="catalogue-body"><div><h3>{item.name}</h3><p>{item.description || "A little taste of home."}</p></div><div className="catalogue-card-foot"><strong>{formatCurrency(item.price)}</strong><div><button className="icon-button" aria-label={`Edit ${item.name}`} onClick={() => openEdit(itemID(item))} disabled={saving}><Pencil size={16} /></button><button className="icon-button icon-danger" aria-label={`Delete ${item.name}`} onClick={() => deleteItem(item)}><Trash2 size={16} /></button></div></div></div>
      </article>)}</div> : <div className="empty-state catalogue-empty"><span className="empty-illustration"><ImagePlus size={27} /></span><h3>{items.length ? "No dishes match your search" : "Your catalogue is ready for its first dish"}</h3><p>{items.length ? "Try a different search." : "Add a dish with its price and a photo to start building your menu."}</p>{!items.length && <button className="button button-primary" onClick={openCreate}><Plus size={16} /> Add your first dish</button>}</div>}

      {modalOpen && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setModalOpen(false)}><section className="edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-item-title">
        <div className="modal-heading"><div><span className="eyebrow">{editingID ? "MAKE IT JUST RIGHT" : "ADD SOMETHING DELICIOUS"}</span><h2 id="edit-item-title">{editingID ? "Edit this dish." : "A new favorite."}</h2></div><button className="icon-button" aria-label="Close form" onClick={() => setModalOpen(false)}><X size={20} /></button></div>
        <form className="edit-form" onSubmit={saveItem}>
          <label className="field-label">Dish name<input required maxLength="100" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Sunday dal tadka" /></label>
          <label className="field-label">Description<textarea rows="2" maxLength="500" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What makes it special?" /></label>
          <div className="edit-form-row"><label className="field-label">Price (₹)<input required type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="120" /></label><label className="field-label">Available for<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option value="both">Lunch & dinner</option><option value="lunch">Lunch</option><option value="dinner">Dinner</option></select></label></div>
          <label className="upload-field"><UploadCloud size={19} /><span><b>{imageFile?.name || "Choose a food photo"}</b><small>JPG, PNG, WEBP or GIF · upload to your kitchen</small><input type="file" accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setImageFile(event.target.files?.[0] || null)} /></span></label>
          {form.image_url && !imageFile && <img className="edit-image-preview" src={form.image_url} alt="Current dish" onError={imageFallback} />}
          <label className="checkbox-line"><input type="checkbox" checked={form.is_available} onChange={(event) => setForm({ ...form, is_available: event.target.checked })} /><span><b>Available to order</b><small>Turn this off when the dish runs out.</small></span></label>
          <div className="edit-form-actions"><button className="button button-quiet" type="button" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : editingID ? "Save changes" : "Add to catalogue"}</button></div>
        </form>
      </section></div>}
    </div>
  );
}
