"use client";

import Link from "next/link";
import { useState } from "react";

const steps = ["Compte responsable", "Entreprise", "Établissement", "Vérification"];
const initial = {
  ownerName: "", email: "", phone: "", password: "", country: "",
  companyName: "", legalName: "", businessType: "", companyAddress: "", companyCity: "",
  establishmentName: "", category: "", description: "", address: "", city: "",
  openingHours: "", website: "",
};

type FormValues = typeof initial;

export default function ProfessionalRegistration() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormValues>(initial);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState("");

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setError("");
    setReviewed(false);
  }

  function next() {
    const required: (keyof FormValues)[][] = [
      ["ownerName", "email", "phone", "password", "country"],
      ["companyName", "businessType", "companyAddress", "companyCity"],
      ["establishmentName", "category", "description", "address", "city"],
    ];
    const missing = required[step]?.some((key) => !String(values[key]).trim());
    if (missing) {
      setError("Veuillez compléter tous les champs obligatoires avant de continuer.");
      return;
    }
    setError("");
    setStep((current) => Math.min(current + 1, 3));
  }

  const field = (key: keyof FormValues, label: string, placeholder: string, type = "text") => (
    <label className="reg-field">
      <span>{label} <b>*</b></span>
      <input type={type} value={values[key]} placeholder={placeholder}
        onChange={(event) => update(key, event.target.value)} />
    </label>
  );

  const select = (key: keyof FormValues, label: string, options: string[]) => (
    <label className="reg-field">
      <span>{label} <b>*</b></span>
      <select value={values[key]} onChange={(event) => update(key, event.target.value)}>
        <option value="">Sélectionner</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );

  return (
    <main className="registration-page">
      <header className="registration-nav">
        <Link className="brand" href="/">DOLOKALO<small>PARTNERS</small></Link>
        <Link href="/connexion" className="registration-login">Déjà inscrit ? Se connecter</Link>
      </header>
      <section className="registration-shell">
        <div className="registration-heading">
          <span className="eyebrow">REJOINDRE DOLOKALO PARTNERS</span>
          <h1>Créons votre espace professionnel.</h1>
          <p>Un parcours guidé pour enregistrer votre entreprise et présenter votre premier établissement.</p>
        </div>
        <div className="registration-card">
          <div className="registration-steps">
            {steps.map((label, index) => (
              <div className={index === step ? "registration-step current" : index < step ? "registration-step done" : "registration-step"} key={label}>
                <span>{index < step ? "✓" : String(index + 1).padStart(2, "0")}</span>
                <small>{label}</small>
              </div>
            ))}
          </div>
          <div className="registration-progress"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>

          {step === 0 && <>
            <div className="registration-section-title"><span>ÉTAPE 01</span><h2>Compte du responsable</h2><p>Ces informations permettront au responsable de gérer l’espace professionnel.</p></div>
            <div className="registration-fields">
              {field("ownerName", "Nom complet du responsable", "Votre nom et prénom")}
              {field("email", "Adresse e-mail professionnelle", "nom@entreprise.com", "email")}
              {field("phone", "Téléphone", "+223")}
              {field("password", "Mot de passe", "Créer un mot de passe", "password")}
              {field("country", "Pays", "Ex. Mali")}
            </div>
          </>}

          {step === 1 && <>
            <div className="registration-section-title"><span>ÉTAPE 02</span><h2>Identification de l’entreprise</h2><p>Indiquez les informations de la structure qui exploitera les établissements.</p></div>
            <div className="registration-fields">
              {field("companyName", "Nom commercial", "Nom connu de vos clients")}
              {field("legalName", "Raison sociale", "Nom légal (si différent)")}
              {select("businessType", "Type d’activité", ["Hôtel / Hébergement", "Restaurant", "Activités et loisirs", "Prestataire de services", "Plusieurs activités"])}
              {field("companyAddress", "Adresse de l’entreprise", "Rue, quartier, repère")}
              {field("companyCity", "Ville", "Ville")}
            </div>
            <p className="registration-note">Les justificatifs légaux et leur vérification seront ajoutés au dossier documentaire avant l’activation réelle.</p>
          </>}

          {step === 2 && <>
            <div className="registration-section-title"><span>ÉTAPE 03</span><h2>Premier établissement</h2><p>Vous pourrez ajouter d’autres établissements depuis votre tableau de bord.</p></div>
            <div className="registration-fields">
              {field("establishmentName", "Nom de l’établissement", "Nom affiché aux voyageurs")}
              {select("category", "Catégorie", ["Hôtel", "Maison d’hôtes", "Appartement / Résidence", "Restaurant", "Café", "Activité / Expérience", "Autre"])}
              {field("address", "Adresse de l’établissement", "Adresse complète")}
              {field("city", "Ville", "Ville")}
              {field("openingHours", "Horaires", "Ex. tous les jours, 08 h – 22 h")}
              {field("website", "Site web (facultatif)", "https://")}
              <label className="reg-field full"><span>Description <b>*</b></span><textarea value={values.description} onChange={(event) => update("description", event.target.value)} placeholder="Présentez votre établissement, ses services et ce qui le distingue." rows={4} /></label>
            </div>
            <div className="registration-note">Les photos, vidéos, tarifs, chambres, menus et disponibilités seront configurés dans les modules dédiés après la création du dossier.</div>
          </>}

          {step === 3 && <>
            <div className="registration-section-title"><span>ÉTAPE 04</span><h2>Vérifiez vos informations</h2><p>Relisez les informations saisies avant de préparer la transmission du dossier.</p></div>
            <div className="registration-review">
              <section><h3>Responsable</h3><p>{values.ownerName || "—"} · {values.email || "—"} · {values.phone || "—"}</p><button type="button" onClick={() => setStep(0)}>Modifier</button></section>
              <section><h3>Entreprise</h3><p>{values.companyName || "—"} · {values.businessType || "—"}<br />{values.companyAddress}, {values.companyCity}</p><button type="button" onClick={() => setStep(1)}>Modifier</button></section>
              <section><h3>Établissement</h3><p>{values.establishmentName || "—"} · {values.category || "—"}<br />{values.address}, {values.city}<br />{values.description || "—"}</p><button type="button" onClick={() => setStep(2)}>Modifier</button></section>
            </div>
            <div className="registration-note">À ce stade, les informations restent dans cette interface de démonstration. La création de compte, l’enregistrement du dossier, le dépôt des documents et la validation par DOLOKALO nécessitent encore le raccordement à Supabase.</div>
            {reviewed && <div className="registration-success">Vérification visuelle terminée. Le parcours est prêt pour le raccordement sécurisé au backend.</div>}
          </>}

          {error && <p className="registration-error">{error}</p>}
          <div className="registration-actions">
            {step > 0 ? <button className="registration-back" type="button" onClick={() => { setStep((current) => current - 1); setError(""); }}>Retour</button> : <span />}
            {step < 3
              ? <button className="registration-next" type="button" onClick={next}>Continuer <span>→</span></button>
              : <button className="registration-next" type="button" onClick={() => setReviewed(true)}>Vérifier le dossier <span>→</span></button>}
          </div>
        </div>
        <p className="registration-foot">DOLOKALO PARTNERS · Inscription professionnelle sécurisée à connecter</p>
      </section>
    </main>
  );
}
