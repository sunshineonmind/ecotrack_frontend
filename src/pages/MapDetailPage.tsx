import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  mapService,
  type StorageMap,
} from "../services/mapService";

type Bag = {
  id: number;
  code: string;
  wasteCode: string;
  description: string;
  color: string;
  x: number;
  y: number;
};

const GRID_COLS = 10;
const GRID_ROWS = 6;

const BAG_COLORS = [
  { name: "Verde", value: "#2F855A" },
  { name: "Verde chiaro", value: "#68A357" },
  { name: "Lime", value: "#84CC16" },
  { name: "Giallo", value: "#EAB308" },
  { name: "Ambra", value: "#F59E0B" },
  { name: "Arancione", value: "#EA580C" },
  { name: "Rosso", value: "#DC2626" },
  { name: "Bordeaux", value: "#991B1B" },
  { name: "Rosa", value: "#DB2777" },
  { name: "Fucsia", value: "#C026D3" },
  { name: "Viola", value: "#7C3AED" },
  { name: "Indaco", value: "#4F46E5" },
  { name: "Blu", value: "#2563EB" },
  { name: "Azzurro", value: "#0284C7" },
  { name: "Ciano", value: "#0891B2" },
  { name: "Turchese", value: "#0D9488" },
  { name: "Marrone", value: "#92400E" },
  { name: "Grigio", value: "#64748B" },
  { name: "Grigio scuro", value: "#374151" },
  { name: "Nero", value: "#18181B" },
];

const WASTE_CODES = [
  "RIF-001",
  "RIF-002",
  "RIF-003",
  "RIF-004",
  "RIF-005",
  "RIF-006",
  "RIF-007",
  "RIF-008",
  "RIF-009",
  "RIF-010",
  "RIF-011",
  "RIF-012",
  "RIF-013",
  "RIF-014",
  "RIF-015",
  "RIF-016",
  "RIF-017",
  "RIF-018",
  "RIF-019",
  "RIF-020",
];

function getPositionLabel(x: number, y: number) {
  const rowLetter = String.fromCharCode(65 + y);
  return `${rowLetter}${x + 1}`;
}

export function MapDetailPage() {
  const { id } = useParams();

  const [storageMap, setStorageMap] =
    useState<StorageMap | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [bags, setBags] = useState<Bag[]>([]);

  const [selectedCell, setSelectedCell] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const [draggedBagId, setDraggedBagId] =
    useState<number | null>(null);

  const [dragOverCell, setDragOverCell] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const [form, setForm] = useState({
    code: "",
    wasteCode: "",
    description: "",
    color: "#2F855A",
  });

  useEffect(() => {
    async function loadMap() {
      if (!id) {
        setError("Identificativo mappa non valido");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await mapService.getById(id);

        setStorageMap(data);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Errore durante il caricamento della mappa"
        );
      } finally {
        setLoading(false);
      }
    }

    loadMap();
  }, [id]);

  function getBag(x: number, y: number) {
    return bags.find(
      (bag) => bag.x === x && bag.y === y
    );
  }

  function selectCell(x: number, y: number) {
    const existingBag = getBag(x, y);

    if (existingBag) {
      setSelectedCell({ x, y });

      setForm({
        code: existingBag.code,
        wasteCode: existingBag.wasteCode,
        description: existingBag.description,
        color: existingBag.color,
      });

      return;
    }

    setSelectedCell({ x, y });

    setForm({
      code: "",
      wasteCode: "",
      description: "",
      color: "#2F855A",
    });
  }

  function saveBag() {
    if (
      !selectedCell ||
      !form.code.trim() ||
      !form.wasteCode.trim()
    ) {
      return;
    }

    const existing = getBag(
      selectedCell.x,
      selectedCell.y
    );

    if (existing) {
      setBags((current) =>
        current.map((bag) =>
          bag.id === existing.id
            ? {
                ...bag,
                code: form.code.trim(),
                wasteCode: form.wasteCode,
                description:
                  form.description.trim(),
                color: form.color,
              }
            : bag
        )
      );
    } else {
      setBags((current) => [
        ...current,
        {
          id: Date.now(),
          code: form.code.trim(),
          wasteCode: form.wasteCode,
          description:
            form.description.trim(),
          color: form.color,
          x: selectedCell.x,
          y: selectedCell.y,
        },
      ]);
    }

    setSelectedCell(null);
  }

  function deleteBag() {
    if (!selectedCell) {
      return;
    }

    setBags((current) =>
      current.filter(
        (bag) =>
          !(
            bag.x === selectedCell.x &&
            bag.y === selectedCell.y
          )
      )
    );

    setSelectedCell(null);
  }

  function startDragging(bagId: number) {
    setDraggedBagId(bagId);
    setSelectedCell(null);
  }

  function moveBagToCell(x: number, y: number) {
    if (draggedBagId === null) {
      return;
    }

    const destinationBag = getBag(x, y);

    if (
      destinationBag &&
      destinationBag.id !== draggedBagId
    ) {
      setDraggedBagId(null);
      setDragOverCell(null);
      return;
    }

    setBags((current) =>
      current.map((bag) =>
        bag.id === draggedBagId
          ? {
              ...bag,
              x,
              y,
            }
          : bag
      )
    );

    setDraggedBagId(null);
    setDragOverCell(null);
  }

  if (loading) {
    return (
      <div className="page">
        <p>Caricamento mappa...</p>
      </div>
    );
  }

  if (!storageMap) {
    return (
      <div className="page">
        <div className="breadcrumb">
          <Link to="/maps">Mappe</Link>
        </div>

        <h1>Mappa non trovata</h1>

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

        {storageMap.practiceId && (
          <>
            <span>›</span>

            <Link
              to={`/practices/${storageMap.practiceId}`}
            >
              {storageMap.practiceCode ||
                `Pratica #${storageMap.practiceId}`}
            </Link>
          </>
        )}

        <span>›</span>

        <span>{storageMap.name}</span>
      </div>

      <div className="page-header">
        <div>
          <span className="eyebrow">
            MAPPA STOCCAGGIO
          </span>

          <h1>{storageMap.name}</h1>

          <p>
            {storageMap.location} ·{" "}
            {storageMap.customer}
          </p>

          {storageMap.practiceId && (
            <Link
              to={`/practices/${storageMap.practiceId}`}
              className="text-link"
            >
              ← Torna alla pratica
            </Link>
          )}
        </div>

        <div className="status-badge">
          {storageMap.status === "ACTIVE"
            ? "ATTIVA"
            : storageMap.status === "DRAFT"
              ? "BOZZA"
              : "CHIUSA"}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Sacchi presenti</span>
          <strong>{bags.length}</strong>
        </div>

        <div className="stat-card">
          <span>Posizioni libere</span>

          <strong>
            {GRID_COLS * GRID_ROWS - bags.length}
          </strong>
        </div>

        <div className="stat-card">
          <span>Tipologie rifiuto</span>

          <strong>
            {
              new Set(
                bags
                  .map((bag) => bag.wasteCode)
                  .filter(Boolean)
              ).size
            }
          </strong>
        </div>
      </div>

      <div className="content-card">
        <div className="map-editor-header">
          <div>
            <h2>Mappa 2D</h2>

            <p>
              Seleziona una posizione per inserire un
              sacco oppure trascina un sacco per
              spostarlo.
            </p>
          </div>

          <div className="map-legend">
            <span>
              <i className="legend-dot occupied" />
              Occupato
            </span>

            <span>
              <i className="legend-dot free" />
              Libero
            </span>
          </div>
        </div>

        {/* NUMERI COLONNE */}
        <div className="board-column-numbers">
          {Array.from({
            length: GRID_COLS,
          }).map((_, x) => (
            <div
              key={x}
              className="board-column-number"
            >
              {x + 1}
            </div>
          ))}
        </div>

        {/* SCACCHIERA */}
        <div className="warehouse-board">
          <div className="board-corner" />

          {Array.from({
            length: GRID_COLS,
          }).map((_, x) => (
            <div
              key={`column-${x}`}
              className="board-column-label"
            >
              {x + 1}
            </div>
          ))}

          {Array.from({
            length: GRID_ROWS,
          }).map((_, y) => (
            <div
              key={`row-${y}`}
              className="board-row"
            >
              <div className="board-row-label">
                {String.fromCharCode(65 + y)}
              </div>

              <div
                className="board-row-cells"
                style={{
                  gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)`,
                }}
              >
                {Array.from({
                  length: GRID_COLS,
                }).map((_, x) => {
                  const bag = getBag(x, y);

                  const selected =
                    selectedCell?.x === x &&
                    selectedCell?.y === y;

                  const isDragTarget =
                    dragOverCell?.x === x &&
                    dragOverCell?.y === y &&
                    !bag;

                  return (
                    <button
                      key={`${x}-${y}`}
                      type="button"
                      draggable={Boolean(bag)}
                      className={`map-cell ${
                        bag
                          ? "map-cell-occupied"
                          : ""
                      } ${
                        selected
                          ? "map-cell-selected"
                          : ""
                      } ${
                        isDragTarget
                          ? "map-cell-drag-target"
                          : ""
                      }`}
                      style={
                        bag
                          ? {
                              backgroundColor:
                                bag.color,
                            }
                          : undefined
                      }
                      onClick={() =>
                        selectCell(x, y)
                      }
                      onDragStart={(event) => {
                        if (!bag) {
                          event.preventDefault();
                          return;
                        }

                        startDragging(bag.id);

                        event.dataTransfer.effectAllowed =
                          "move";

                        event.dataTransfer.setData(
                          "text/plain",
                          String(bag.id)
                        );
                      }}
                      onDragOver={(event) => {
                        event.preventDefault();

                        if (!bag) {
                          event.dataTransfer.dropEffect =
                            "move";

                          setDragOverCell({
                            x,
                            y,
                          });
                        }
                      }}
                      onDragLeave={() => {
                        if (
                          dragOverCell?.x === x &&
                          dragOverCell?.y === y
                        ) {
                          setDragOverCell(null);
                        }
                      }}
                      onDrop={(event) => {
                        event.preventDefault();

                        moveBagToCell(x, y);
                      }}
                      onDragEnd={() => {
                        setDraggedBagId(null);
                        setDragOverCell(null);
                      }}
                    >
                      <span className="cell-position">
                        {getPositionLabel(x, y)}
                      </span>

                      {bag ? (
                        <div className="bag-cell-content">
                          <strong>
                            {bag.code}
                          </strong>

                          <small>
                            {bag.wasteCode}
                          </small>

                          <span
                            className="drag-hint"
                            title="Trascina per spostare"
                          >
                            ⋮⋮
                          </span>
                        </div>
                      ) : (
                        <span className="cell-add">
                          +
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* EDITOR SACCO */}
      {selectedCell && (
        <div className="content-card bag-editor">
          <div className="bag-editor-title">
            <div>
              <span className="eyebrow">
                POSIZIONE
              </span>

              <h2>
                {getPositionLabel(
                  selectedCell.x,
                  selectedCell.y
                )}
              </h2>
            </div>

            <button
              type="button"
              className="secondary-button button-reset"
              onClick={() =>
                setSelectedCell(null)
              }
            >
              Chiudi
            </button>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label>Codice sacco *</label>

              <input
                value={form.code}
                onChange={(event) =>
                  setForm({
                    ...form,
                    code: event.target.value,
                  })
                }
                placeholder="Es. SAC-001"
              />
            </div>

            <div className="form-group">
              <label>Codice rifiuto *</label>

              <select
                value={form.wasteCode}
                onChange={(event) =>
                  setForm({
                    ...form,
                    wasteCode:
                      event.target.value,
                  })
                }
              >
                <option value="">
                  Seleziona codice rifiuto
                </option>

                {WASTE_CODES.map((code) => (
                  <option
                    key={code}
                    value={code}
                  >
                    {code}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group form-group-wide">
              <label>Descrizione</label>

              <input
                value={form.description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description:
                      event.target.value,
                  })
                }
                placeholder="Es. Terra e rocce"
              />
            </div>

            {/* SELEZIONE COLORE */}
            <div className="form-group form-group-wide">
              <label>
                Colore identificativo
              </label>

              <div className="color-picker-grid">
                {BAG_COLORS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    className={`color-option ${
                      form.color === color.value
                        ? "selected"
                        : ""
                    }`}
                    style={{
                      backgroundColor:
                        color.value,
                    }}
                    title={color.name}
                    aria-label={color.name}
                    onClick={() =>
                      setForm({
                        ...form,
                        color: color.value,
                      })
                    }
                  >
                    {form.color ===
                      color.value && "✓"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="form-actions">
            {getBag(
              selectedCell.x,
              selectedCell.y
            ) && (
              <button
                type="button"
                className="secondary-button button-reset"
                onClick={deleteBag}
              >
                Rimuovi
              </button>
            )}

            <button
              type="button"
              className="primary-button button-reset"
              onClick={saveBag}
            >
              Salva posizione
            </button>
          </div>
        </div>
      )}
    </div>
  );
}