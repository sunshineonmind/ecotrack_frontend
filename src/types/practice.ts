export type PracticeStatus =
  | "DRAFT"
  | "OPEN"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CLOSED"
  | "CANCELLED";

export interface Practice {
  id: number;

  code: string;
  title: string;

  customer: string;
  producer: string | null;
  transporter: string | null;
  disposalCompany: string | null;

  wasteCode: string | null;
  wasteDescription: string | null;

  status: PracticeStatus;

  notes: string | null;

  createdBy: string | null;
  updatedBy: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface CreatePracticeInput {
  code: string;
  title: string;
  customer: string;

  producer?: string;
  transporter?: string;
  disposalCompany?: string;

  wasteCode?: string;
  wasteDescription?: string;

  notes?: string;
  createdBy?: string;
}

export interface UpdatePracticeInput {
  code: string;
  title: string;
  customer: string;

  producer?: string;
  transporter?: string;
  disposalCompany?: string;

  wasteCode?: string;
  wasteDescription?: string;

  notes?: string;
  updatedBy?: string;
}