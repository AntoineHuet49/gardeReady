import { HttpCode } from "~~/Helpers/HttpCode";
import { OperationResult } from "~~/Helpers/OperationResult";
import { VehiculeKilometragesRepository } from "~~/Repositories/VehiculeKilometragesRepository";

export class VehiculeKilometragesService {
    public static async getHistory(vehiculeId: number) {
        if (!(await VehiculeKilometragesRepository.VehiculeExists(vehiculeId))) {
            return OperationResult.fail("Véhicule introuvable", HttpCode.NotFound);
        }
        return OperationResult.ok(await VehiculeKilometragesRepository.GetByVehicule(vehiculeId));
    }

    public static async add(vehiculeId: number, userId: number, kilometrage: number, motif?: string) {
        if (!(await VehiculeKilometragesRepository.VehiculeExists(vehiculeId))) {
            return OperationResult.fail("Véhicule introuvable", HttpCode.NotFound);
        }
        // Le compteur ne recule pas : une erreur se corrige par un admin (modifier / supprimer le relevé)
        const max = await VehiculeKilometragesRepository.GetMax(vehiculeId);
        if (max !== null && kilometrage < max) {
            return OperationResult.fail(
                `Le kilométrage ne peut pas être inférieur au dernier relevé (${max.toLocaleString("fr-FR")} km)`,
                HttpCode.BadRequest,
            );
        }
        const row = await VehiculeKilometragesRepository.Create({
            vehicule_id: vehiculeId, user_id: userId, kilometrage, motif: motif?.trim() || null,
        });
        return OperationResult.ok(row);
    }

    /** Correction par un admin : pas de contrôle de cohérence avec les autres relevés. */
    public static async update(id: number, kilometrage: number, motif?: string) {
        const updated = await VehiculeKilometragesRepository.Update(id, { kilometrage, motif: motif?.trim() || null });
        return updated ? OperationResult.ok() : OperationResult.fail("Relevé introuvable", HttpCode.NotFound);
    }

    public static async remove(id: number) {
        return (await VehiculeKilometragesRepository.Delete(id))
            ? OperationResult.ok()
            : OperationResult.fail("Relevé introuvable", HttpCode.NotFound);
    }
}
