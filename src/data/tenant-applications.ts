import { File } from "expo-file-system";
import { Platform } from "react-native";

import { get, postForm } from "@/lib/api";
import type { IdPhoto } from "@/lib/pick-id-photo";

export type TenantApplicationStatus = "pending" | "approved" | "rejected";

export type TenantApplication = {
  id: string;
  status: TenantApplicationStatus;
  fullName: string;
  email: string;
  unitNo: string;
  requestedAt: string;
  respondedAt: string | null;
  reviewNote: string | null;
};

export type NewTenantApplication = {
  fullName: string;
  email: string;
  unitNo: string;
  idImage: IdPhoto;
};

/** The signed-in visitor's own applications, newest first. */
export const fetchMyTenantApplications = (): Promise<TenantApplication[]> =>
  get<TenantApplication[]>("/api/tenant-applications");

export async function createTenantApplication(
  input: NewTenantApplication,
): Promise<TenantApplication> {
  const form = new FormData();
  form.append("fullName", input.fullName);
  form.append("email", input.email);
  form.append("unitNo", input.unitNo);

  const { uri, name } = input.idImage;
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    form.append("idImage", blob, name);
  } else {
    form.append("idImage", new File(uri) as unknown as Blob);
  }

  return postForm<TenantApplication>("/api/tenant-applications", form);
}
