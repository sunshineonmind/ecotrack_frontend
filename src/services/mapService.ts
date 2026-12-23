import {apiFetch} from "../auth/api";
export interface MapBag {
  id: number;
  code: string;
  description: string;
  eerCode: string | null;
  color: string | null;
  quantity: number | null;
  unit: string | null;
  packagingDate: string | null;
  operatorName: string | null;
  positionX: number;
  positionY: number;
  positionZ: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StorageMap {
  id: number;
  practiceId: number | null;

  practiceCode?: string;
  practiceTitle?: string;

  name: string;
  location: string;
  customer: string;
  responsible: string;

  status: "DRAFT" | "ACTIVE" | "CLOSED";

  notes: string | null;
  createdBy: string | null;

  createdAt?: string;
  updatedAt?: string;

  bags?: MapBag[];
  bagsCount?:number;
}

export interface CreateMapInput {
  practiceId: number;
  name: string;
  location: string;
  responsible: string;
  notes?: string;
  createdBy?: string;
  grid?:{cols:number;rows:number};
  photo?:{mime:string;base64:string};
}

const API_URL = "/api/maps";

async function parseResponse<T>(
  response: Response
): Promise<T> {
  if (!response.ok) {
    let message = "Si è verificato un errore";

    try {
      const body = await response.json();

      if (body?.message) {
        message = body.message;
      }
    } catch {
      // Risposta senza JSON.
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const mapService = {
  async updateMetadata(id:string,input:{name:string;location:string;responsible:string;notes:string}):Promise<void>{
    await parseResponse(await apiFetch(`${API_URL}/${encodeURIComponent(id)}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)}));
  },
  async getAll(): Promise<StorageMap[]> {
    const response = await apiFetch(API_URL);

    return parseResponse<StorageMap[]>(response);
  },

  async getById(
    id: string | number
  ): Promise<StorageMap> {
    const response = await apiFetch(
      `${API_URL}/${id}`
    );

    return parseResponse<StorageMap>(response);
  },

  async getByPracticeId(
    practiceId: string | number
  ): Promise<StorageMap | null> {
    const response = await apiFetch(
      `${API_URL}/practice/${practiceId}`
    );

    /*
     * 404 in questo caso non è un vero errore:
     * significa semplicemente che la pratica
     * non possiede ancora una mappa.
     */
    if (response.status === 404) {
      return null;
    }

    return parseResponse<StorageMap>(response);
  },

  async create(
    input: CreateMapInput
  ): Promise<StorageMap> {
    const response = await apiFetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    return parseResponse<StorageMap>(response);
  },
};