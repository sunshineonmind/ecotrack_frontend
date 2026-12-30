import { useEffect, useState } from "react";
import {useAuth} from "../auth/AuthContext";
import {has} from "../auth/api";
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

export function PracticesPage() {
  const {user}=useAuth();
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

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">GESTIONE</span>
          <h1>Pratiche</h1>
          <p>
            Gestione e tracciabilità delle pratiche di smaltimento.
          </p>
        </div>

        {has(user,"write") && <Link to="/practices/new" className="primary-button">
          + Nuova pratica
        </Link>}
      </header>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h2>Tutte le pratiche</h2>
            <p>
              {practices.length}{" "}
              {practices.length === 1
                ? "pratica presente"
                : "pratiche presenti"}
            </p>
          </div>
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

            {has(user,"write") && <Link
              to="/practices/new"
              className="text-link"
            >
              Crea la prima pratica →
            </Link>}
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
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {practices.map((practice) => (
                  <tr key={practice.id}>
                    <td>
                      <Link
                        to={`/practices/${practice.id}`}
                        className="practice-link"
                      >
                        {practice.code}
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

                    <td>
                      <Link
                        to={`/practices/${practice.id}`}
                        className="text-link"
                      >
                        Apri →
                      </Link>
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