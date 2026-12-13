import { Kilometrage } from "../../../Types/Kilometrage";
import { apiUrl } from "../constants";
import { instance } from "./axios";

/** Historique des relevés d'un véhicule (admin), du plus récent au plus ancien. */
export function getKilometrages(vehiculeId: number) {
    return instance.get<Kilometrage[]>(`${apiUrl.vehicule}/${vehiculeId}/kilometrages`).then((response) => response.data);
}

export function addKilometrage(vehiculeId: number, data: { kilometrage: number; motif?: string }) {
    return instance.post<Kilometrage>(`${apiUrl.vehicule}/${vehiculeId}/kilometrages`, data).then((response) => response.data);
}

/** Admin : corriger un relevé. */
export function updateKilometrage(id: number, data: { kilometrage: number; motif?: string }) {
    return instance.put(`${apiUrl.kilometrages}/${id}`, data);
}

/** Admin : supprimer un relevé. */
export function deleteKilometrage(id: number) {
    return instance.delete(`${apiUrl.kilometrages}/${id}`);
}
