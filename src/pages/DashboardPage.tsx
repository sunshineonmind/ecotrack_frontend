import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { practiceService } from "../services/practiceService";
import type {
  Practice,
  PracticeStatus,
} from "../types/practice";

const statusLabels: Record<PracticeStatus, string> = {
  DRAFT: "Bozza",
  OPEN: "Aperta",
  IN_PROGRESS: "In lavorazione",
  COMPLETED: "Completata",
  CLOSED: "Chiusa",
  CANCELLED: "Annullata",
};

export function DashboardPage() {
  const [practices, setPractices] = useState<Practice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPractices() {
      try {
        const data = await practiceService.getAll();
        setPractices(data);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Errore durante il caricamento delle pratiche"
        );
      } finally {
        setLoading(false);
      }
    }

    loadPractices();
  }, []);

  const active = practices.filter(
    (practice) =>
      practice.status === "OPEN" ||
      practice.status === "IN_PROGRESS"
  ).length;

  const draft = practices.filter(
    (practice) => practice.status === "DRAFT"
  ).length;

  const inProgress = practices.filter(
    (practice) => practice.status === "IN_PROGRESS"
  ).length;

  const completed = practices.filter(
    (practice) =>
      practice.status === "COMPLETED" ||
      practice.status === "CLOSED"
  ).length;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">PANORAMICA</span>
          <h1>Dashboard</h1>
          <p>
            Monitoraggio delle pratiche e delle attività in corso.
          </p>
        </div>

        <Link to="/practices" className="primary-button">
          Visualizza pratiche
        </Link>
      </header>

      <section className="stats-grid">
        <article className="stat-card">
          <span>Pratiche attive</span>
          <strong>{active}</strong>
          <small>Aperte o attualmente in lavorazione</small>
        </article>

        <article className="stat-card">
          <span>Bozze</span>
          <strong>{draft}</strong>
          <small>Pratiche ancora da aprire</small>
        </article>

        <article className="stat-card">
          <span>In lavorazione</span>
          <strong>{inProgress}</strong>
          <small>Attività attualmente in corso</small>
        </article>

        <article className="stat-card">
          <span>Concluse</span>
          <strong>{completed}</strong>
          <small>Completate o chiuse</small>
        </article>
      </section>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h2>Pratiche recenti</h2>
            <p>
              Ultime pratiche aggiornate sulla piattaforma.
            </p>
          </div>

          <Link to="/practices" className="text-link">
            Vedi tutte →
          </Link>
        </div>

        {loading && <p>Caricamento pratiche...</p>}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {!loading && !error && practices.length === 0 && (
          <div>
            <p>Non sono ancora presenti pratiche.</p>

            <Link
              to="/practices/new"
              className="text-link"
            >
              Crea la prima pratica →
            </Link>
          </div>
        )}

        {!loading && !error && practices.length > 0 && (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Pratica</th>
                  <th>Cliente</th>
                  <th>Produttore</th>
                  <th>Rifiuto</th>
                  <th>Stato</th>
                </tr>
              </thead>

              <tbody>
                {practices.slice(0, 4).map((practice) => (
                  <tr key={practice.id}>
                    <td>
                      <Link
                        to={`/practices/${practice.id}`}
                        className="practice-link"
                      >
                        <strong>{practice.code}</strong>
                      </Link>

                      <small className="table-secondary">
                        {practice.title}
                      </small>
                    </td>

                    <td>{practice.customer}</td>

                    <td>
                      {practice.producer || "—"}
                    </td>

                    <td>
                      {practice.wasteDescription || "—"}

                      {practice.wasteCode && (
                        <small className="table-secondary">
                          {practice.wasteCode}
                        </small>
                      )}
                    </td>

                    <td>
                      <span
                        className={`status status-${practice.status.toLowerCase()}`}
                      >
                        {statusLabels[practice.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}