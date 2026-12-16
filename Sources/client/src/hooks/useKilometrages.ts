import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { addKilometrage, deleteKilometrage, getKilometrages, updateKilometrage } from "../App/utils/Api/Kilometrages";

export const useKilometrages = (vehiculeId: number | null, enabled: boolean) =>
    useQuery({
        queryKey: ["kilometrages", vehiculeId],
        queryFn: () => getKilometrages(vehiculeId!),
        enabled: enabled && vehiculeId !== null,
    });

export const useAddKilometrage = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ vehiculeId, ...data }: { vehiculeId: number; kilometrage: number; motif?: string }) =>
            addKilometrage(vehiculeId, data),
        onSuccess: () => {
            toast.success("Kilométrage enregistré !");
            queryClient.invalidateQueries({ queryKey: ["kilometrages"] });
        },
        onError: (error: Error & { response?: { data?: { message?: string } } }) => {
            toast.error(error.response?.data?.message || "Erreur lors de l'enregistrement du kilométrage");
        },
    });
};

type ApiError = Error & { response?: { data?: { message?: string } } };

// Admin : corriger ou supprimer un relevé erroné
export const useKilometrageAdminMutations = () => {
    const queryClient = useQueryClient();
    const onError = (fallback: string) => (error: ApiError) => toast.error(error.response?.data?.message || fallback);
    const invalidate = () => queryClient.invalidateQueries({ queryKey: ["kilometrages"] });

    const updateMutation = useMutation({
        mutationFn: ({ id, ...data }: { id: number; kilometrage: number; motif?: string }) => updateKilometrage(id, data),
        onSuccess: () => { toast.success("Relevé modifié"); invalidate(); },
        onError: onError("Erreur lors de la modification du relevé"),
    });
    const deleteMutation = useMutation({
        mutationFn: (id: number) => deleteKilometrage(id),
        onSuccess: () => { toast.success("Relevé supprimé"); invalidate(); },
        onError: onError("Erreur lors de la suppression du relevé"),
    });
    return { updateMutation, deleteMutation };
};
