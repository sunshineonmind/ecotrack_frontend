import { Link } from "react-router-dom";

type WasteMap = {
  id: number;
  name: string;
  location: string;
  responsible: string;
  customer: string;
  bagsCount: number;
  status: "DRAFT" | "ACTIVE" | "CLOSED";
  updatedAt: string;
};

const maps: WasteMap[] = [
  {
    id: 1,
    name: "Deposito 01",
    location: "Area stoccaggio A",
    responsible: "Mario Rossi",
    customer: "Cliente Demo",
    bagsCount: 24,
    status: "ACTIVE",
    updatedAt: "22/10/2026 18:30",
  },
];

export function MapsPage() {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Mappe</h1>
          <p>
            Gestisci la disposizione fisica dei rifiuti nelle aree di
            stoccaggio.
          </p>
        </div>

        <Link to="/maps/new" className="primary-button">
          + Crea mappa
        </Link>
      </div>

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Mappa</th>
              <th>Luogo</th>
              <th>Responsabile</th>
              <th>Cliente</th>
              <th>Sacchi</th>
              <th>Stato</th>
              <th>Ultimo aggiornamento</th>
              <th>Azioni</th>
            </tr>
          </thead>

          <tbody>
            {maps.map((map) => (
              <tr key={map.id}>
                <td>
                  <strong>{map.name}</strong>
                </td>

                <td>{map.location}</td>
                <td>{map.responsible}</td>
                <td>{map.customer}</td>
                <td>{map.bagsCount}</td>

                <td>
                  {map.status === "ACTIVE"
                    ? "Attiva"
                    : map.status === "DRAFT"
                      ? "Bozza"
                      : "Chiusa"}
                </td>

                <td>{map.updatedAt}</td>

                <td>
                  <Link
                    to={`/maps/${map.id}`}
                    className="secondary-button"
                  >
                    Apri
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}