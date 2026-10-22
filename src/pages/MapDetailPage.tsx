import { Link, useParams } from "react-router-dom";

const bags = [
  {
    id: 1,
    code: "A01",
    description: "Materiale assorbente contaminato",
    eer: "15 02 02*",
    weight: 18,
    color: "Rosso",
    operator: "Mario Rossi",
    date: "22/10/2026",
    x: 1,
    y: 1,
  },
  {
    id: 2,
    code: "A02",
    description: "Materiale assorbente contaminato",
    eer: "15 02 02*",
    weight: 21,
    color: "Rosso",
    operator: "Mario Rossi",
    date: "22/10/2026",
    x: 2,
    y: 1,
  },
  {
    id: 3,
    code: "B01",
    description: "Imballaggi contaminati",
    eer: "15 01 10*",
    weight: 15,
    color: "Giallo",
    operator: "Luca Bianchi",
    date: "21/10/2026",
    x: 1,
    y: 2,
  },
  {
    id: 4,
    code: "C01",
    description: "Stracci contaminati",
    eer: "15 02 02*",
    weight: 19,
    color: "Blu",
    operator: "Luca Bianchi",
    date: "21/10/2026",
    x: 3,
    y: 2,
  },
];

export function MapDetailPage() {
  const { id } = useParams();

  const totalWeight = bags.reduce((sum, bag) => sum + bag.weight, 0);
  const wasteTypes = new Set(bags.map((bag) => bag.description)).size;

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/maps">Mappe</Link>
        <span>/</span>
        <span>Deposito 01</span>
      </div>

      <div className="page-header map-detail-header">
        <div>
          <span className="eyebrow">MAPPA #{id}</span>
          <h1>Deposito 01</h1>
          <p>Area di stoccaggio principale</p>
        </div>

        <div className="map-header-actions">
          <span className="map-status map-status-active">Attiva</span>

          <button className="primary-button">
            Modifica mappa
          </button>
        </div>
      </div>

      <div className="map-info-card">
        <div>
          <span>Luogo</span>
          <strong>Area stoccaggio A</strong>
        </div>

        <div>
          <span>Cliente</span>
          <strong>Cliente Demo</strong>
        </div>

        <div>
          <span>Responsabile</span>
          <strong>Mario Rossi</strong>
        </div>

        <div>
          <span>Ultimo aggiornamento</span>
          <strong>22/10/2026 18:30</strong>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Sacchi presenti</span>
          <strong>{bags.length}</strong>
          <small>Totale nella mappa</small>
        </div>

        <div className="stat-card">
          <span>Peso totale</span>
          <strong>{totalWeight} kg</strong>
          <small>Peso complessivo</small>
        </div>

        <div className="stat-card">
          <span>Tipi di rifiuto</span>
          <strong>{wasteTypes}</strong>
          <small>Descrizioni differenti</small>
        </div>

        <div className="stat-card">
          <span>Ultima modifica</span>
          <strong className="map-date-stat">Oggi</strong>
          <small>Mario Rossi · 18:30</small>
        </div>
      </div>

      <div className="content-card map-view-card">
        <div className="map-tabs">
          <button className="map-tab active">Vista 2D</button>
          <button className="map-tab">Vista 3D</button>
          <button className="map-tab">Foto reale</button>
        </div>

        <div className="map-workspace">
          <div className="map-grid">
            {bags.map((bag) => (
              <div
                key={bag.id}
                className={`map-bag map-bag-${bag.color.toLowerCase()}`}
                style={{
                  gridColumn: bag.x,
                  gridRow: bag.y,
                }}
              >
                <strong>{bag.code}</strong>
                <span>{bag.weight} kg</span>
              </div>
            ))}
          </div>

          <div className="map-summary">
            <span className="eyebrow">RIEPILOGO</span>
            <h3>Deposito 01</h3>

            <div className="map-summary-row">
              <span>Sacchi</span>
              <strong>{bags.length}</strong>
            </div>

            <div className="map-summary-row">
              <span>Peso</span>
              <strong>{totalWeight} kg</strong>
            </div>

            <div className="map-summary-row">
              <span>Stato</span>
              <strong>Attiva</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="content-card map-bags-card">
        <div className="section-heading">
          <div>
            <h2>Sacchi presenti</h2>
            <p>Riepilogo della disposizione attuale.</p>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Codice</th>
                <th>Descrizione</th>
                <th>EER</th>
                <th>Peso</th>
                <th>Posizione</th>
                <th>Colore</th>
                <th>Operatore</th>
                <th>Data</th>
              </tr>
            </thead>

            <tbody>
              {bags.map((bag) => (
                <tr key={bag.id}>
                  <td>
                    <strong>{bag.code}</strong>
                  </td>
                  <td>{bag.description}</td>
                  <td>{bag.eer}</td>
                  <td>{bag.weight} kg</td>
                  <td>
                    {bag.x}-{bag.y}
                  </td>
                  <td>{bag.color}</td>
                  <td>{bag.operator}</td>
                  <td>{bag.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}