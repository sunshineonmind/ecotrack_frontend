import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { mapService } from "../services/mapService";
import { practiceService } from "../services/practiceService";
import type { Practice } from "../types/practice";

export function NewMapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const practiceId = searchParams.get("practiceId");

  const [practice, setPractice] =
    useState<Practice | null>(null);

  const [form, setForm] = useState({
    name: "",
    location: "",
    responsible: "",
    notes: "",
  });

  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPractice() {
      if (!practiceId) {
        setError(
          "Per creare una mappa devi partire da una pratica."
        );
        setLoading(false);
        return;
      }

      try {
        const data =
          await practiceService.getById(practiceId);

        setPractice(data);

        // Verifica se la pratica possiede già una mappa.
        // La relazione prevista è 1 pratica = 1 mappa.
        const existingMap =
          await mapService.getByPracticeId(practiceId);

        if (existingMap) {
          navigate(`/maps/${existingMap.id}`, {
            replace: true,
          });
          return;
        }
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Errore durante il caricamento della pratica"
        );
      } finally {
        setLoading(false);
      }
    }

    loadPractice();
  }, [practiceId, navigate]);

  function updateField(
    field: keyof typeof form,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: React.SyntheticEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!practice) {
      return;
    }

    try {
      setIsSaving(true);
      setError("");

      const map = await mapService.create({
        practiceId: practice.id,
        name: form.name.trim(),
        location: form.location.trim(),
        responsible: form.responsible.trim(),
        notes: form.notes.trim(),
        createdBy: "Amministratore",
      });

      navigate(`/maps/${map.id}`);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Impossibile creare la mappa"
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <p>Caricamento pratica...</p>
      </div>
    );
  }

  if (!practice) {
    return (
      <div className="page">
        <div className="breadcrumb">
          <Link to="/practices">
            Pratiche
          </Link>
        </div>

        <div className="error-message">
          {error ||
            "Pratica necessaria per creare la mappa."}
        </div>

        <Link
          to="/practices"
          className="secondary-button"
        >
          Torna alle pratiche
        </Link>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/practices">
          Pratiche
        </Link>

        <span>›</span>

        <Link to={`/practices/${practice.id}`}>
          {practice.code}
        </Link>

        <span>›</span>

        <span>Nuova mappa</span>
      </div>

      <div className="page-header">
        <div>
          <span className="eyebrow">
            MAPPA DI STOCCAGGIO
          </span>

          <h1>Crea mappa</h1>

          <p>
            Crea la mappa associata alla pratica{" "}
            <strong>{practice.code}</strong>.
          </p>
        </div>
      </div>

      <form
        className="content-card practice-form"
        onSubmit={handleSubmit}
      >
        <div className="section-heading">
          <div>
            <h2>Pratica associata</h2>

            <p>
              La mappa sarà collegata in modo univoco
              a questa pratica.
            </p>
          </div>
        </div>

        <div className="info-grid">
          <div className="info-item">
            <span>Pratica</span>
            <strong>{practice.code}</strong>
          </div>

          <div className="info-item">
            <span>Cliente</span>
            <strong>{practice.customer}</strong>
          </div>

          <div className="info-item">
            <span>Rifiuto</span>
            <strong>
              {practice.wasteDescription || "—"}
            </strong>
          </div>

          <div className="info-item">
            <span>Codice rifiuto</span>
            <strong>
              {practice.wasteCode || "—"}
            </strong>
          </div>
        </div>

        <div className="section-heading">
          <div>
            <h2>Area di stoccaggio</h2>

            <p>
              Definisci dove verranno posizionati
              i sacchi della pratica.
            </p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="mapName">
              Nome mappa *
            </label>

            <input
              id="mapName"
              type="text"
              value={form.name}
              onChange={(event) =>
                updateField(
                  "name",
                  event.target.value
                )
              }
              placeholder="Es. Deposito 01"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="location">
              Luogo *
            </label>

            <input
              id="location"
              type="text"
              value={form.location}
              onChange={(event) =>
                updateField(
                  "location",
                  event.target.value
                )
              }
              placeholder="Es. Area stoccaggio A"
              required
            />
          </div>

          <div className="form-group form-group-wide">
            <label htmlFor="responsible">
              Responsabile *
            </label>

            <input
              id="responsible"
              type="text"
              value={form.responsible}
              onChange={(event) =>
                updateField(
                  "responsible",
                  event.target.value
                )
              }
              placeholder="Nome responsabile"
              required
            />
          </div>

          <div className="form-group form-group-wide">
            <label htmlFor="mapNotes">
              Note
            </label>

            <textarea
              id="mapNotes"
              value={form.notes}
              onChange={(event) =>
                updateField(
                  "notes",
                  event.target.value
                )
              }
              placeholder="Eventuali note sulla mappa"
              rows={5}
            />
          </div>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="form-actions">
          <Link
            to={`/practices/${practice.id}`}
            className="secondary-button"
          >
            Annulla
          </Link>

          <button
            type="submit"
            className="primary-button button-reset"
            disabled={isSaving}
          >
            {isSaving
              ? "Creazione..."
              : "Crea mappa"}
          </button>
        </div>
      </form>
    </div>
  );
}