import {apiFetch} from "../auth/api";
import type {
  CreatePracticeInput,
  Practice,
  PracticeStatus,
  UpdatePracticeInput,
} from "../types/practice";

const API_URL = "/api/practices";

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = "Si è verificato un errore";

    try {
      const body = await response.json();

      if (body?.message) {
        message = body.message;
      }
    } catch {
      // La risposta non contiene JSON.
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const practiceService = {
  async getAll(): Promise<Practice[]> {
    const response = await apiFetch(API_URL);

    return parseResponse<Practice[]>(response);
  },

  async getById(id: string | number): Promise<Practice> {
    const response = await apiFetch(`${API_URL}/${id}`);

    return parseResponse<Practice>(response);
  },

  async create(
    input: CreatePracticeInput
  ): Promise<Practice> {
    const response = await apiFetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    return parseResponse<Practice>(response);
  },

  async update(
    id: string | number,
    input: UpdatePracticeInput
  ): Promise<void> {
    const response = await apiFetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    await parseResponse(response);
  },

  async updateStatus(
    id: string | number,
    status: PracticeStatus,
    updatedBy?: string
  ): Promise<void> {
    const response = await apiFetch(
      `${API_URL}/${id}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status,
          updatedBy,
        }),
      }
    );

    await parseResponse(response);
  },

  async delete(id: string | number): Promise<void> {
    const response = await apiFetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });

    await parseResponse(response);
  },
};