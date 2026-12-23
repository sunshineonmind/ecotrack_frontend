import {useAuth} from "../auth/AuthContext";
import {has} from "../auth/api";
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";
import { practiceService } from "../services/practiceService";
import {
  mapService,
  type StorageMap,
} from "../services/mapService";
import type {
  Practice,
  PracticeStatus,
  UpdatePracticeInput,
} from "../types/practice";

const statusLabels: Record<PracticeStatus, string> = {
  DRAFT: "Bozza",
  OPEN: "Aperta",
  IN_PROGRESS: "In lavorazione",
  COMPLETED: "Completata",
  CLOSED: "Chiusa",
  CANCELLED: "Annullata",
};

const statuses: PracticeStatus[] = [
  "DRAFT",
  "OPEN",
  "IN_PROGRESS",
  "COMPLETED",
  "CLOSED",
  "CANCELLED",
];

const mapStatusLabels: Record<
  StorageMap["status"],
  string
> = {
  DRAFT: "Bozza",
  ACTIVE: "Attiva",
  CLOSED: "Chiusa",
};

export function PracticeDetailPage() {
  const {user}=useAuth();
  const { id } = useParams();
  const navigate = useNavigate();

  const [practice, setPractice] =
    useState<Practice | null>(null);

  const [storageMap, setStorageMap] =
    useState<StorageMap | null>(null);

  const [loading, setLoading] = useState(true);
  const [savingStatus, setSavingStatus] =
    useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [editData,setEditData] = useState<UpdatePracticeInput|null>(null);
  const [savingDetails,setSavingDetails] = useState(false);
  const [notice,setNotice] = useState("");
  function startEdit() {
    if(!practice || !has(user,"update")) return;
    const {code,title,customer,producer,transporter,disposalCompany,wasteCode,wasteDescription,notes}=practice;
    setEditData({code,title,customer,producer:producer??"",transporter:transporter??"",disposalCompany:disposalCompany??"",wasteCode:wasteCode??"",wasteDescription:wasteDescription??"",notes:notes??""});
    setError("");setNotice("");
  }
  async function saveDetails(e:React.FormEvent) {
    e.preventDefault(); if(!editData||!practice||!has(user,"update"))return;
    setSavingDetails(true);setError("");setNotice("");
    try {
      await practiceService.update(practice.id,editData);
      const refreshed=await practiceService.getById(practice.id);
      setPractice(refreshed);setStorageMap(await mapService.getByPracticeId(practice.id));
      setEditData(null);setNotice("Pratica aggiornata.");
    } catch(e){setError(e instanceof Error?e.message:"Salvataggio non riuscito.");}
    finally{setSavingDetails(false);}
  }

  useEffect(() => {
    async function loadData() {
      if (!id) {
        setError("Identificativo pratica non valido");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const practiceData =
          await practiceService.getById(id);

        setPractice(practiceData);

        const mapData =
          await mapService.getByPracticeId(id);

        setStorageMap(mapData);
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

    loadData();
  }, [id]);

  async function handleStatusChange(
    event: React.ChangeEvent<HTMLSelectElement>
  ) {
    if (!practice) {
      return;
    }

    const newStatus =
      event.target.value as PracticeStatus;

    if (newStatus === practice.status) {
      return;
    }

    setSavingStatus(true);
    setError("");

    try {
      await practiceService.updateStatus(
        practice.id,
        newStatus
      );

      setPractice({
        ...practice,
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Errore durante il cambio stato"
      );
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleDelete() {
    if (!practice) {
      return;
    }

    const confirmed = window.confirm(
      `Vuoi eliminare la pratica ${practice.code}?`
    );

    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      await practiceService.delete(practice.id);
      navigate("/practices");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Errore durante l'eliminazione della pratica"
      );

      setDeleting(false);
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

        <h1>Pratica non trovata</h1>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}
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

        <span>{practice.code}</span>
      </div>

      <header className="page-header detail-header">
        <div>
          <span className="eyebrow">
            DETTAGLIO PRATICA
          </span>

          <h1>{practice.code}</h1>

          <p>{practice.title}</p>
        </div>

        <span
          className={`status detail-status status-${practice.status.toLowerCase()}`}
        >
          {statusLabels[practice.status]}
        </span>
      </header>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {notice&&<p className="storage-success" role="status">{notice}</p>}
      {editData&&<form className="content-card" onSubmit={saveDetails}><div className="map-editor-header"><h2>Modifica dati pratica</h2><button className="secondary-button button-reset" type="button" disabled={savingDetails} onClick={()=>setEditData(null)}>Annulla</button></div><div className="form-grid">
        {([["code","Codice",50],["title","Titolo",255],["customer","Cliente",255],["producer","Produttore",255],["transporter","Trasportatore",255],["disposalCompany","Impianto di smaltimento",255],["wasteCode","Codice rifiuto",100],["wasteDescription","Descrizione rifiuto",500]] as const).map(([field,label,max])=><div className="form-group" key={field}><label htmlFor={"edit-"+field}>{label}{["code","title","customer"].includes(field)?" *":""}</label><input id={"edit-"+field} value={editData[field]??""} maxLength={max} required={["code","title","customer"].includes(field)} onChange={e=>setEditData({...editData,[field]:e.target.value})}/></div>)}
        <div className="form-group form-group-wide"><label htmlFor="edit-notes">Note</label><textarea id="edit-notes" value={editData.notes??""} maxLength={5000} onChange={e=>setEditData({...editData,notes:e.target.value})}/></div></div><button className="primary-button button-reset" disabled={savingDetails}>{savingDetails?"Salvataggio…":"Salva pratica"}</button></form>}
      <div className="detail-grid">
        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Informazioni pratica</h2>

              <p>
                Dati principali associati alla pratica.
              </p>
            </div>
          </div>

          <div className="info-grid">
            <div className="info-item">
              <span>Cliente</span>
              <strong>{practice.customer}</strong>
            </div>

            <div className="info-item">
              <span>Produttore</span>

              <strong>
                {practice.producer || "—"}
              </strong>
            </div>

            <div className="info-item">
              <span>Trasportatore</span>

              <strong>
                {practice.transporter || "—"}
              </strong>
            </div>

            <div className="info-item">
              <span>
                Impianto di smaltimento
              </span>

              <strong>
                {practice.disposalCompany || "—"}
              </strong>
            </div>
          </div>
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Rifiuto</h2>

              <p>
                Informazioni sul rifiuto associato.
              </p>
            </div>
          </div>

          <div className="info-grid">
            <div className="info-item">
              <span>Codice rifiuto</span>

              <strong>
                {practice.wasteCode || "—"}
              </strong>
            </div>

            <div className="info-item">
              <span>Descrizione</span>

              <strong>
                {practice.wasteDescription || "—"}
              </strong>
            </div>
          </div>
        </section>

        {/* MAPPA DI STOCCAGGIO */}
        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Mappa di stoccaggio</h2>

              <p>
                Gestisci la disposizione fisica dei
                rifiuti associati alla pratica.
              </p>
            </div>
          </div>

          {storageMap ? (
            <>
              <div className="info-grid">
                <div className="info-item">
                  <span>Mappa</span>
                  <strong>
                    {storageMap.name}
                  </strong>
                </div>

                <div className="info-item">
                  <span>Luogo</span>
                  <strong>
                    {storageMap.location}
                  </strong>
                </div>

                <div className="info-item">
                  <span>Responsabile</span>
                  <strong>
                    {storageMap.responsible}
                  </strong>
                </div>

                <div className="info-item">
                  <span>Stato</span>
                  <strong>
                    {
                      mapStatusLabels[
                        storageMap.status
                      ]
                    }
                  </strong>
                </div>
              </div>

              <div className="form-actions">
                <Link
                  to={`/maps/${storageMap.id}`}
                  className="primary-button"
                >
                  Apri mappa
                </Link>
              </div>
            </>
          ) : (
            <>
              <p>
                Non è ancora presente una mappa di
                stoccaggio associata a questa pratica.
              </p>

              <div className="form-actions">
                {has(user,"write") && <Link
                  to={`/maps/new?practiceId=${practice.id}`}
                  className="primary-button"
                >
                  Crea / associa mappa
                </Link>}
              </div>
            </>
          )}
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Stato della pratica</h2>

              <p>
                Gestisci l'avanzamento della pratica.
              </p>
            </div>
          </div>

          <div className="current-status">
            <span>Stato corrente</span>

            <strong>
              {statusLabels[practice.status]}
            </strong>
          </div>

          <div className="form-group">
            <label htmlFor="practiceStatus">
              Cambia stato
            </label>

            <select
              id="practiceStatus"
              value={practice.status}
              onChange={handleStatusChange}
              disabled={savingStatus || !has(user,"update")}
            >
              {statuses.map((status) => (
                <option
                  key={status}
                  value={status}
                >
                  {statusLabels[status]}
                </option>
              ))}
            </select>

            {savingStatus && (
              <small>
                Aggiornamento stato...
              </small>
            )}
          </div>

          <div className="detail-dates">
            <div>
              <span>Creata</span>

              <strong>
                {new Date(
                  practice.createdAt
                ).toLocaleDateString("it-IT")}
              </strong>
            </div>

            <div>
              <span>
                Ultimo aggiornamento
              </span>

              <strong>
                {new Date(
                  practice.updatedAt
                ).toLocaleDateString("it-IT")}
              </strong>
            </div>
          </div>
        </section>

        {practice.notes && (
          <section className="content-card">
            <div className="section-heading">
              <div>
                <h2>Note</h2>

                <p>
                  Informazioni aggiuntive sulla
                  pratica.
                </p>
              </div>
            </div>

            <p>{practice.notes}</p>
          </section>
        )}

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Gestione pratica</h2>

              <p>
                Operazioni disponibili sulla pratica.
              </p>
            </div>
          </div>

          <div className="form-actions">
            {has(user,"update")&&<button type="button" className="primary-button button-reset" disabled={Boolean(editData)||savingDetails} onClick={startEdit}>Modifica pratica</button>}
            <button
              type="button"
              className="secondary-button button-reset"
              onClick={handleDelete}
              disabled={deleting || !has(user,"delete") || Boolean(storageMap)}
            >
              {deleting
                ? "Eliminazione..."
                : "Elimina pratica"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}