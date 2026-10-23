import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { practiceService } from "../services/practiceService";

export function NewPracticePage() {
  const navigate = useNavigate();

  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [customer, setCustomer] = useState("");
  const [producer, setProducer] = useState("");
  const [transporter, setTransporter] = useState("");
  const [disposalCompany, setDisposalCompany] = useState("");
  const [wasteCode, setWasteCode] = useState("");
  const [wasteDescription, setWasteDescription] = useState("");
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: React.SyntheticEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");

    try {
      const practice = await practiceService.create({
        code: code.trim(),
        title: title.trim(),
        customer: customer.trim(),
        producer: producer.trim(),
        transporter: transporter.trim(),
        disposalCompany: disposalCompany.trim(),
        wasteCode: wasteCode.trim(),
        wasteDescription: wasteDescription.trim(),
        notes: notes.trim(),
      });

      navigate(`/practices/${practice.id}`);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Errore durante la creazione della pratica"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/practices">Pratiche</Link>
        <span>›</span>
        <span>Nuova pratica</span>
      </div>

      <header className="page-header">
        <div>
          <span className="eyebrow">NUOVA PRATICA</span>
          <h1>Apri una nuova pratica</h1>
          <p>
            Inserisci le informazioni principali della pratica
            di gestione del rifiuto.
          </p>
        </div>
      </header>

      <form
        className="practice-form"
        onSubmit={handleSubmit}
      >
        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Dati pratica</h2>
              <p>
                Informazioni identificative della pratica.
              </p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="code">
                Codice pratica *
              </label>

              <input
                id="code"
                type="text"
                value={code}
                onChange={(event) =>
                  setCode(event.target.value)
                }
                placeholder="Es. TW-2026-000001"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="title">
                Titolo *
              </label>

              <input
                id="title"
                type="text"
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                placeholder="Es. Smaltimento solventi"
                required
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="customer">
                Cliente *
              </label>

              <input
                id="customer"
                type="text"
                value={customer}
                onChange={(event) =>
                  setCustomer(event.target.value)
                }
                placeholder="Es. Cliente Demo S.p.A."
                required
              />
            </div>
          </div>
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Soggetti coinvolti</h2>
              <p>
                Aziende coinvolte nella gestione e nello
                smaltimento del rifiuto.
              </p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="producer">
                Produttore
              </label>

              <input
                id="producer"
                type="text"
                value={producer}
                onChange={(event) =>
                  setProducer(event.target.value)
                }
                placeholder="Es. Industria Rossi S.r.l."
              />
            </div>

            <div className="form-group">
              <label htmlFor="transporter">
                Trasportatore
              </label>

              <input
                id="transporter"
                type="text"
                value={transporter}
                onChange={(event) =>
                  setTransporter(event.target.value)
                }
                placeholder="Es. Trasporti Verdi S.r.l."
              />
            </div>

            <div className="form-group form-group-wide">
              <label htmlFor="disposalCompany">
                Impianto / azienda di smaltimento
              </label>

              <input
                id="disposalCompany"
                type="text"
                value={disposalCompany}
                onChange={(event) =>
                  setDisposalCompany(event.target.value)
                }
                placeholder="Es. EcoSmaltimenti S.p.A."
              />
            </div>
          </div>
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Rifiuto</h2>
              <p>
                Informazioni relative al rifiuto associato
                alla pratica.
              </p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="wasteCode">
                Codice rifiuto
              </label>

              <input
                id="wasteCode"
                type="text"
                value={wasteCode}
                onChange={(event) =>
                  setWasteCode(event.target.value)
                }
                placeholder="Es. RIF-001"
              />
            </div>

            <div className="form-group">
              <label htmlFor="wasteDescription">
                Descrizione rifiuto
              </label>

              <input
                id="wasteDescription"
                type="text"
                value={wasteDescription}
                onChange={(event) =>
                  setWasteDescription(event.target.value)
                }
                placeholder="Es. Solventi organici"
              />
            </div>
          </div>
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Note</h2>
              <p>
                Eventuali informazioni aggiuntive sulla
                pratica.
              </p>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="notes">
              Note operative
            </label>

            <textarea
              id="notes"
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              placeholder="Inserisci eventuali note..."
              rows={5}
            />
          </div>
        </section>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="form-actions">
          <Link
            to="/practices"
            className="secondary-button"
          >
            Annulla
          </Link>

          <button
            type="submit"
            className="primary-button button-reset"
            disabled={saving}
          >
            {saving
              ? "Creazione..."
              : "Crea pratica"}
          </button>
        </div>
      </form>
    </div>
  );
}